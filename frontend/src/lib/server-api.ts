import { cookies } from "next/headers";

function apiBase(): string {
  if (process.env.API_URL) return process.env.API_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:8000";
}

/** The sign-in cookie, and the passes for password-protected forms. */
function isApiCookie(name: string): boolean {
  return name === "ff_session" || name.startsWith("ff_pf_");
}

export async function serverFetch(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const cookieStore = await cookies();
  const headers = new Headers(init?.headers);
  const cookie = cookieStore
    .getAll()
    .filter(({ name }) => isApiCookie(name))
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  if (cookie) headers.set("Cookie", cookie);
  const url = path.startsWith("http") ? path : `${apiBase()}${path}`;
  return fetch(url, { ...init, headers, cache: "no-store" });
}

export async function serverFetchJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await serverFetch(path, init);
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}
