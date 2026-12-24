/**
 * Centralized API configuration for ElectroMart frontend.
 *
 * Production builds never silently fall back to http://localhost:5000.
 * If NEXT_PUBLIC_API_URL is omitted in production (or points to localhost),
 * requests target same-origin `/api/...` routes so Next.js server rewrites
 * (configured via BACKEND_URL) or a reverse proxy can route them safely.
 */

const LOCAL_DEV_API_URL = "http://localhost:5000";
let hasLoggedMissingProdConfig = false;

function isLocalhostUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1"
    );
  } catch {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(value);
  }
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function getApiConfigError(): string | null {
  if (process.env.NODE_ENV !== "production") {
    return null;
  }

  const publicUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "";
  if (publicUrl && !isLocalhostUrl(publicUrl)) {
    return null;
  }

  if (typeof window === "undefined") {
    const serverProxyUrl = process.env.BACKEND_URL?.trim() || "";
    if (serverProxyUrl && !isLocalhostUrl(serverProxyUrl)) {
      return null;
    }
  }

  return "API configuration error: NEXT_PUBLIC_API_URL is missing or points to localhost in production. Configure NEXT_PUBLIC_API_URL with your deployed backend URL.";
}

export function isApiConfigured(): boolean {
  return getApiConfigError() === null;
}

export function getApiBaseUrl(): string {
  const publicUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "";
  const serverProxyUrl =
    typeof window === "undefined" ? process.env.BACKEND_URL?.trim() || "" : "";
  const configuredUrl = publicUrl || serverProxyUrl;

  if (process.env.NODE_ENV === "production") {
    if (configuredUrl && !isLocalhostUrl(configuredUrl)) {
      return normalizeBaseUrl(configuredUrl);
    }
    if (typeof window !== "undefined" && !hasLoggedMissingProdConfig) {
      hasLoggedMissingProdConfig = true;
      console.error(
        "[ElectroMart API Config Error] NEXT_PUBLIC_API_URL is missing or points to localhost in production."
      );
    }
    return "";
  }

  // In local development, allow same-origin `/api/*` requests when Next.js rewrite proxy is enabled
  if (process.env.NEXT_PUBLIC_USE_API_PROXY === "true") {
    return typeof window === "undefined" && serverProxyUrl
      ? normalizeBaseUrl(serverProxyUrl)
      : "";
  }

  return configuredUrl ? normalizeBaseUrl(configuredUrl) : LOCAL_DEV_API_URL;
}

export const API_BASE_URL = getApiBaseUrl();

export async function parseApiJson<T = Record<string, unknown>>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    const configError = getApiConfigError();
    throw new Error(
      configError ||
        `Unexpected server response (${res.status}). Unable to reach backend JSON API.`
    );
  }
  return (await res.json()) as T;
}

export function buildApiUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  const url = `${base}${cleanPath}`;

  if (!query) {
    return url;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  const queryString = params.toString();
  if (!queryString) {
    return url;
  }

  return `${url}${url.includes("?") ? "&" : "?"}${queryString}`;
}
