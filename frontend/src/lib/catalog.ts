export type Repository = {
  id: string;
  name: string;
  description: string;
  root: string;
  archived: boolean;
  imported_at: string;
  last_scan_at: string | null;
  branch: string;
  revision: string;
  remote: string;
  files: number;
  scan_state: string;
};
export type Scan = {
  id: string;
  state: string;
  visited: number;
  indexed: number;
  started_at: string;
  finished_at: string | null;
  error: string | null;
  added: number;
  modified: number;
  unchanged: number;
  deleted: number;
};
export type SourceFile = {
  id: string;
  path: string;
  language: string;
  size: number;
  lines: number;
  hash: string;
  modified_at: string;
};
export type Stats = {
  files: number;
  lines: number;
  bytes: number;
  languages: Record<string, number>;
  structure: Record<string, boolean>;
  source_lines: number;
};
export type Detection = { name: string; evidence: string; confidence: string };
export type Git = {
  branch: string;
  revision: string;
  remote: string;
  history: { hash: string; subject: string; date: string }[];
};
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path = "",
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch("/api/v1/repositories" + path, {
    method,
    cache: "no-store",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(
      body.error || "Request failed. Retry from the workspace.",
      response.status,
    );
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
export const size = (bytes: number) =>
  bytes >= 1048576
    ? (bytes / 1048576).toFixed(1) + " MiB"
    : bytes >= 1024
      ? (bytes / 1024).toFixed(1) + " KiB"
      : bytes + " B";
export const date = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "Awaiting scan";
export const active = (state: string) =>
  state === "Scanning" || state === "Pending";
