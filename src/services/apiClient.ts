import { auth } from "../firebase";

export interface ApiClientOptions extends RequestInit {
  retryOn401?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function apiClient<T = any>(
  endpoint: string,
  options: ApiClientOptions = {}
): Promise<T> {
  const { retryOn401 = true, headers = {}, ...rest } = options;

  // Retrieve current Firebase token if user is signed in
  let token: string | null = null;
  if (auth.currentUser) {
    try {
      token = await auth.currentUser.getIdToken();
    } catch (err) {
      console.warn("[ApiClient] Failed to get initial ID token:", err);
    }
  }

  // Fallback to active local user or demo candidate session
  if (!token) {
    try {
      const activeLocalRaw = localStorage.getItem("talentarc_active_local_user");
      if (activeLocalRaw) {
        const parsed = JSON.parse(activeLocalRaw);
        if (parsed?.user?.uid) {
          token = `local-candidate-token:${parsed.user.uid}`;
        }
      }
      if (!token) {
        const sandboxRecruiter = localStorage.getItem("sandbox_recruiter_user");
        if (sandboxRecruiter) {
          const parsed = JSON.parse(sandboxRecruiter);
          if (parsed?.uid) {
            token = `local-candidate-token:${parsed.uid}`;
          }
        }
      }
    } catch (e) {
      // ignore
    }
  }

  if (!token) {
    token = "guest-candidate-token";
  }

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Content-Type") && !(rest.body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  requestHeaders.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...rest,
      headers: requestHeaders,
    });
  } catch (netErr: any) {
    throw new ApiError(
      "Network connection error. Please check your internet connection.",
      0,
      netErr
    );
  }

  // Handle 401 Unauthorized with forced token refresh and one retry
  if (response.status === 401 && retryOn401 && auth.currentUser) {
    try {
      const refreshedToken = await auth.currentUser.getIdToken(true);
      requestHeaders.set("Authorization", `Bearer ${refreshedToken}`);

      response = await fetch(endpoint, {
        ...rest,
        headers: requestHeaders,
      });
    } catch (refreshErr) {
      console.warn("[ApiClient] Token refresh retry failed:", refreshErr);
    }
  }

  // Handle Rate Limiting (429)
  if (response.status === 429) {
    const errorBody = await response.json().catch(() => ({}));
    throw new ApiError(
      errorBody.error || "Hourly AI rate limit reached. Please wait before retrying.",
      429,
      errorBody
    );
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new ApiError(
      errorBody.error || `Request failed with status ${response.status}`,
      response.status,
      errorBody
    );
  }

  return response.json();
}
