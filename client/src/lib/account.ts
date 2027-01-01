import { withDefaults } from './settings';

import { CAST } from '../constants/cats';
import { BOX_COST, STARTER_BOXES } from '../constants/economy';

import type { Me } from '../types/api';
import type { OwnedCat } from '../types/cat';
import type { PlayerState } from '../types/player';

type AccountView = Omit<PlayerState, 'signInStatus' | 'deletion' | 'deleteUnanswered' | 'unsaved' | 'resending' | 'notice'>;

export function startersOf(cats: readonly OwnedCat[]): string[] {
  return cats.filter((cat) => cat.starterSlot !== null).map((cat) => cat.id);
}

export function guestView(): AccountView {
  return {
    auth: 'signedOut',
    sub: null,
    name: null,
    email: null,
    challengeName: null,
    kibble: 0,
    cats: [],
    worn: null,
    profile: null,
    settings: withDefaults({}),
    chosenSettings: {},
    startersLeft: STARTER_BOXES,
    earnsLeftToday: 0,
    bests: [],
    testCount: 0,
    timeTypedMs: 0,
    gifts: [],
    challengeNews: [],
    challengeTurns: 0,
  };
}

export function accountView(me: Me, current: PlayerState): AccountView {
  const catsNotMet = CAST.length - me.cats.length;
  return {
    ...me,
    auth: 'signedIn',
    profile: me.profile ?? me.worn,
    settings: me.settings === current.chosenSettings ? current.settings : withDefaults(me.settings),
    chosenSettings: me.settings,
    startersLeft: Math.min(me.startersLeft, catsNotMet),
  };
}

export function beforeBox(me: Me, catId: string): Me {
  const cat = me.cats.find((owned) => owned.id === catId);
  if (!cat) return me;
  const shop = cat.starterSlot === null;
  return {
    ...me,
    kibble: shop ? me.kibble + BOX_COST : me.kibble,
    cats: me.cats.filter((owned) => owned !== cat),
    worn: me.worn === catId ? null : me.worn,
    startersLeft: shop ? me.startersLeft : me.startersLeft + 1,
  };
}

export function seatCats(cats: OwnedCat[], out: readonly string[]): OwnedCat[] {
  return cats.map((cat) => {
    const index = out.indexOf(cat.id);
    return { ...cat, out: index >= 0 ? index + 1 : null };
  });
}
