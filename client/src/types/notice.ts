/** The in-place lines the data layer raises, whose words `Notices/copy.ts` holds. */
export type NoticeKind =
  /** A session ended without a sign out, by expiry or a delete on another device. Its one step is Sign in. */
  | 'sessionEnded'
  /** A sign out didn't finish on the server, so the browser may still hold the session. Its one step is Try again. */
  | 'signOutFailed'
  /** A change to the coat, the picture, the seats or a setting didn't save, so it was put back. */
  | 'changeFailed';

/** A raised notice, with an id to dismiss or claim it by. */
export interface Notice {
  kind: NoticeKind;
  id: number;
  /** Its Try again is on its way. */
  retrying?: boolean;
}
