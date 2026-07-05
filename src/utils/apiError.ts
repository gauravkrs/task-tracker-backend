export class ApiError extends Error {
  statusCode: number;
  code: string;
  details: unknown;

  constructor(statusCode, message, code = "API_ERROR", details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
