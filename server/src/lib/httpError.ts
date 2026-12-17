/** An error whose message is safe to send, answered with its own status by the tail error handler. */
export class HttpError extends Error {
  readonly status: number;
  readonly isPublic = true;

  /**
   * Make an error the tail handler sends as it is.
   * @param status - The status to answer with
   * @param message - The answer's `error`
   * @param cause - The failure behind it, which the tail handler logs and never sends
   */
  constructor(status: number, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'HttpError';
    this.status = status;
  }
}
