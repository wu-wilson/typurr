/** An in-place line the data layer raises, as data: the names and numbers its copy needs, never the sentence. */
export type NoticeData =
  /** A session ended without a sign out, by expiry or a delete on another device. Its one step is Sign in. */
  | { kind: 'sessionEnded' }
  /** Signing out worked. */
  | { kind: 'signedOut' }
  /** The first line after signing in, with the name Google gave. */
  | { kind: 'welcome'; name: string | null }
  /** A change to the coat, the picture, the seats or a setting didn't save, so it was put back. */
  | { kind: 'changeFailed' };

/** A raised notice, with an id to dismiss or claim it by. */
export type Notice = NoticeData & { id: number };
