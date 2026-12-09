import { NextResponse } from "next/server";

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponseEnvelope<T = unknown> {
  success: boolean;
  data: T | null;
  error: ApiErrorPayload | null;
  meta?: Record<string, unknown> | null;
}

export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  const body: ApiResponseEnvelope<T> = {
    success: true,
    data,
    error: null,
    ...(meta ? { meta } : {}),
  };
  return NextResponse.json(body, { status });
}

export function created<T>(data: T, meta?: Record<string, unknown>) {
  return ok(data, meta, 201);
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: unknown
) {
  const body: ApiResponseEnvelope<null> = {
    success: false,
    data: null,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  return NextResponse.json(body, { status });
}

export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof DomainError) {
    return fail(err.code, err.message, err.statusCode, err.details);
  }
  console.error("[PRESTON API Error]", err);
  return fail("INTERNAL_ERROR", "An unexpected server error occurred", 500);
}
