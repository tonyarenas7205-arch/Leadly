import { ConfigError, configErrorDetails } from "@/lib/env";

type ErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  const body: ErrorBody = {
    success: false,
    error: { code, message, details },
  };

  return Response.json(body, { status });
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return jsonError(error.status, error.code, error.message, error.details);
  }

  if (error instanceof ConfigError) {
    return jsonError(
      503,
      "configuration_error",
      "Server configuration is incomplete.",
      configErrorDetails(error),
    );
  }

  console.error(error);
  return jsonError(500, "server_error", "Unexpected server error.");
}
