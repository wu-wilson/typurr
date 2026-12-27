export type NoticeKind =
  | 'sessionEnded'
  | 'signOutFailed'
  | 'changeFailed';

export interface Notice {
  kind: NoticeKind;
  id: number;
  retrying?: boolean;
}
