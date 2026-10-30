import { Request, Response, NextFunction } from "express";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { getServerEnv } from "../env";
import { getAdminFirestore } from "../firebaseAdmin";

let upstashRatelimitGuest: Ratelimit | null = null;
let upstashRatelimitUser: Ratelimit | null = null;
let upstashInitialized = false;

function getUpstashLimiters(): { guestLimiter: Ratelimit; userLimiter: Ratelimit } | null {
  if (upstashInitialized) {
    if (upstashRatelimitGuest && upstashRatelimitUser) {
      return { guestLimiter: upstashRatelimitGuest, userLimiter: upstashRatelimitUser };
    }
    return null;
  }

  upstashInitialized = true;
  const env = getServerEnv();

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const redis = new Redis({
        url: env.UPSTASH_REDIS_REST_URL,
        token: env.UPSTASH_REDIS_REST_TOKEN,
      });

      upstashRatelimitGuest = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(30, "1 h"),
        analytics: true,
        prefix: "ratelimit:talentarc:guest",
      });

      upstashRatelimitUser = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(120, "1 h"),
        analytics: true,
        prefix: "ratelimit:talentarc:user",
      });

      return { guestLimiter: upstashRatelimitGuest, userLimiter: upstashRatelimitUser };
    } catch (err) {
      console.warn("[RateLimit Warning] Upstash init failed, falling back to Firestore:", err);
    }
  }

  return null;
}

export async function rateLimitAiRequests(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const user = req.user;
  const uid = user?.uid || req.ip || "anonymous";
  const isAnonymous = user?.isAnonymous ?? true;

  const maxRequestsPerHour = isAnonymous ? 30 : 120;
  const limiters = getUpstashLimiters();

  if (limiters) {
    try {
      const limiter = isAnonymous ? limiters.guestLimiter : limiters.userLimiter;
      const { success, limit, remaining, reset } = await limiter.limit(uid);

      res.setHeader("X-RateLimit-Limit", limit);
      res.setHeader("X-RateLimit-Remaining", remaining);

      if (!success) {
        const retryAfterSeconds = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
        res.setHeader("Retry-After", retryAfterSeconds);
        return res.status(429).json({
          error: `Hourly AI rate limit reached (${maxRequestsPerHour} requests/hour). Please upgrade or retry in ${Math.ceil(retryAfterSeconds / 60)} minutes.`,
          retryAfter: retryAfterSeconds,
        });
      }

      return next();
    } catch (err) {
      console.warn("[RateLimit Warning] Upstash execution error, falling back to Firestore:", err);
    }
  }

  // Fallback: Firestore-based hourly rate limit tracking
  try {
    const firestore = getAdminFirestore();
    const currentHourWindow = new Date().toISOString().slice(0, 13); // e.g., '2026-10-18T12'
    const rateLimitDocRef = firestore
      .collection("users")
      .doc(uid)
      .collection("rateLimits")
      .doc(currentHourWindow);

    let allowed = true;
    let currentCount = 0;

    await firestore.runTransaction(async (transaction: any) => {
      const snap = await transaction.get(rateLimitDocRef);
      if (!snap.exists) {
        currentCount = 1;
        transaction.set(rateLimitDocRef, { count: 1, createdAt: new Date() });
      } else {
        const data = snap.data();
        currentCount = (data.count || 0) + 1;
        if (currentCount > maxRequestsPerHour) {
          allowed = false;
        } else {
          transaction.update(rateLimitDocRef, { count: currentCount });
        }
      }
    });

    if (!allowed) {
      res.setHeader("Retry-After", 3600);
      return res.status(429).json({
        error: `Hourly AI limit reached (${maxRequestsPerHour} requests/hour for ${isAnonymous ? "guest accounts" : "registered users"}). Please wait for the next hourly window or register an account.`,
        retryAfter: 3600,
      });
    }

    return next();
  } catch (err) {
    // Fail-open in dev or if firestore transaction has permission issue, log warning
    console.warn("[RateLimit Warning] Rate limiting transaction failed, allowing request:", err);
    return next();
  }
}
