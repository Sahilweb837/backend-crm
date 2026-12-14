const PRODUCTION_API_URL = "https://phplaravel-1264585-6836193.cloudwaysapps.com/api/v1";
const LOCAL_API_URL = "http://127.0.0.1:8000/api/v1";

function resolveApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return LOCAL_API_URL;
    }
  }
  return PRODUCTION_API_URL;
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_STORAGE_KEY = "netcoder_lms_token";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

type QueryParams = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, params?: QueryParams): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${cleanPath}`);
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        url.searchParams.set(key, String(val));
      }
    });
  }
  return url.toString();
}

const GET_CACHE_TTL_MS = 8000;
const getResponseCache = new Map<string, { expiresAt: number; data: unknown }>();
const inFlightGets = new Map<string, Promise<unknown>>();

export function invalidateApiCache(): void {
  getResponseCache.clear();
  inFlightGets.clear();
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { params?: QueryParams; noCache?: boolean } = {}
): Promise<T> {
  const { params, headers, body, noCache, ...rest } = options;
  const method = (rest.method || "GET").toUpperCase();
  const fullUrl = buildUrl(path, params);
  const token = getStoredToken();

  if (method !== "GET") {
    invalidateApiCache();
  } else if (!noCache) {
    const cacheKey = `${token || "anon"}::${fullUrl}`;
    const cached = getResponseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const existing = inFlightGets.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }

    const requestPromise = executeFetch<T>(fullUrl, { ...rest, headers, body }, token)
      .then((data) => {
        getResponseCache.set(cacheKey, { expiresAt: Date.now() + GET_CACHE_TTL_MS, data });
        return data;
      })
      .finally(() => {
        inFlightGets.delete(cacheKey);
      });

    inFlightGets.set(cacheKey, requestPromise);
    return requestPromise;
  }

  return executeFetch<T>(fullUrl, { ...rest, headers, body }, token);
}

async function executeFetch<T>(
  fullUrl: string,
  options: RequestInit,
  token: string | null
): Promise<T> {
  const { headers, body, ...rest } = options;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers as Record<string, string> | undefined),
  };

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      ...rest,
      headers: requestHeaders,
      body,
    });
  } catch {
    throw new ApiError("Unable to reach Laravel API server. Verify it is running at " + API_BASE_URL, 0);
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!res.ok) {
    const obj = (payload && typeof payload === "object" ? payload : {}) as {
      message?: string;
      errors?: Record<string, string[]>;
    };

    if (res.status === 401 && typeof window !== "undefined") {
      setStoredToken(null);
      invalidateApiCache();
      const path = window.location.pathname;
      if (path.startsWith("/employee") || path.startsWith("/netchat") || path.startsWith("/team-chat")) {
        if (!path.startsWith("/employee-login")) {
          window.location.href = "/employee-login";
        }
      } else if (path.startsWith("/student")) {
        if (!path.startsWith("/student-login")) {
          window.location.href = "/student-login";
        }
      } else if (
        !path.startsWith("/admin") &&
        !path.startsWith("/login") &&
        path !== "/"
      ) {
        window.location.href = "/admin";
      }
    }

    const fallbackMsg =
      res.status === 401
        ? "Session expired or invalid credentials."
        : res.status === 403
          ? "Forbidden: You do not have permission for this action."
          : res.status === 404
            ? "Requested record was not found."
            : res.status === 422
              ? "Please correct the highlighted validation errors."
              : "Unexpected server error occurred.";

    throw new ApiError(obj.message || fallbackMsg, res.status, obj.errors);
  }

  return payload as T;
}

export async function apiUpload(file: File, folder = "general"): Promise<{ path: string; url: string; name: string; mime_type: string; size: number }> {
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);

  const res = await apiFetch<{ data: { path: string; url: string; name: string; mime_type: string; size: number } }>("/uploads", {
    method: "POST",
    body: form,
  });

  return res.data;
}

export async function apiDownloadCsv(path: string, filename: string): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(buildUrl(path), {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new ApiError("Failed to export report CSV.", res.status);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
