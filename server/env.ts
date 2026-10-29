import { z } from "zod";
import dotenv from "dotenv";

// Load dotenv for local development; in Vercel, process.env is injected
dotenv.config();

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required for the TalentArc AI engine."),
  GEMINI_PRIMARY_MODEL: z.string().default("gemini-3.8-flash"),
  GEMINI_FALLBACK_MODEL: z.string().default("gemini-2.5-flash"),
  FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional().or(z.literal("")),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().or(z.literal("")),
  ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const errorDetails = result.error.issues
      .map(err => `  - ${err.path.join(".")}: ${err.message}`)
      .join("\n");
    throw new Error(
      `[TalentArc Server Error] Invalid or missing server environment variables:\n${errorDetails}\nPlease check your .env or Vercel Environment Variables.`
    );
  }

  cachedEnv = result.data;
  return cachedEnv;
}
