export class ApiError extends Error {
  constructor(statusCode, message, errors = [], data = null) {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors;
    this.data = data;
    Error.captureStackTrace(this, this.constructor);
  }
}