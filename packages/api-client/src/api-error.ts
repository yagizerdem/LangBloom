import type { ApiResponse } from "@langbloom/contracts";

// Thrown for any non-2xx response; carries the backend's ApiResponse body when there is one.
export class ApiError extends Error {
  public readonly httpStatusCode?: number;
  public readonly formErrors?: Record<string, string[]>;

  constructor(message: string, response?: ApiResponse<unknown>, httpStatusCode?: number) {
    super(response?.message ?? message);
    this.name = "ApiError";
    this.httpStatusCode = response?.httpStatusCode ?? httpStatusCode;
    this.formErrors = response?.formErrors;
  }
}
