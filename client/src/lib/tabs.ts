export type TabEvent = { kind: 'signInStarted' } | { kind: 'signInDone'; sub: string | null } | { kind: 'signedOut' } | { kind: 'deleted'; sub: string } | { kind: 'accountChanged' };

export const tabs = openTabs();

function openTabs(): BroadcastChannel | null {
  try {
    return new BroadcastChannel('typurr');
  } catch {
    return null;
  }
}

export function tellTabs(event: TabEvent): void {
  tabs?.postMessage(event);
}
