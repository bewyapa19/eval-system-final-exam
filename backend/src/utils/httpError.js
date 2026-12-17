class HttpError extends Error {
  constructor(status, error, message, details) {
    super(message || error);
    this.status = status;
    this.error = error;
    this.details = details;
  }
}

const badRequest = (message, details) => new HttpError(400, 'VALIDATION_ERROR', message, details);
const forbidden = (message = 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้') => new HttpError(403, 'forbidden', message);
const notFound = (what = 'ข้อมูล') => new HttpError(404, 'NOT_FOUND', `ไม่พบ${what}`);
const conflict = (error, message) => new HttpError(409, error, message);

module.exports = { HttpError, badRequest, forbidden, notFound, conflict };
