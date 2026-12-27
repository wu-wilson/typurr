export class HttpError extends Error {
  readonly status: number;
  readonly isPublic = true;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
