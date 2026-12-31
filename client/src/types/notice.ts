export type NoticeKind = 'sessionEnded' | 'accountSwitched' | 'accountGone' | 'signOutFailed' | 'changeFailed';

export interface Notice {
  kind: NoticeKind;
  id: number;
  retrying?: boolean;
}
