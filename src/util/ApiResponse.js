export class ApiResponse {
  constructor(message, statusCode, data = null, success = true) {
    this.success = success;
    this.message = message;
    this.statusCode = statusCode;
    if (data) {
      this.data = data;
    }
  }
}
