/** An error whose message is safe to send, answered with its own status by the tail error handler. */
export class HttpError extends Error {
  readonly status: number;
  readonly isPublic = true;

  /**
   * Make an error the tail handler sends as it is.
   * @param status - The status to answer with
   * @param message - The answer's `error`
   */
  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}
