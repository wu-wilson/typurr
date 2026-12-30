export type NoticeKind = 'sessionEnded' | 'accountGone' | 'signOutFailed' | 'changeFailed';

export interface Notice {
  kind: NoticeKind;
  id: number;
  retrying?: boolean;
}
