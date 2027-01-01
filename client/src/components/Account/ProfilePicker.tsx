import React, { useRef, useState } from 'react';

import { ProfileCat } from '../common/ProfileCat';
import { SettingRow } from '../Settings/SettingRow';

import { useChangeLine } from '../../hooks/useChangeLine';
import { useEscape } from '../../hooks/useEscape';
import { usePlayer } from '../../store/player';

import { catName } from '../../constants/cats';

function step(key: string, columns: number): number {
  return { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[key] ?? 0;
}

export const ProfilePicker: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const profile = usePlayer((state) => state.profile);
  const setProfile = usePlayer((state) => state.setProfile);
  const { failed, send } = useChangeLine(undefined, (state) => state.profile ?? '');
  const [picking, setPicking] = useState(false);
  const linkRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useEscape(() => {
    setPicking(false);
    linkRef.current?.focus();
  }, picking);

  if (!profile) return <SettingRow title="No cat yet" help="Your first cat can be your picture." />;

  const pick = (catId: string): void => {
    if (catId !== profile) void send('profile', () => setProfile(catId));
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const columns = getComputedStyle(event.currentTarget.parentElement ?? event.currentTarget).gridTemplateColumns.split(' ').length;
    const next = index + step(event.key, columns);
    if (next === index || next < 0 || next >= cats.length) return;
    event.preventDefault();
    if (event.repeat) return;
    const radio = gridRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next];
    // Safari scrolls to a focused element only after the click, too late for `useIntoView` to note the page's place.
    radio?.focus({ preventScroll: true });
    radio?.scrollIntoView({ block: 'nearest' });
    radio?.click();
  };

  const help = picking ? "Any cat you've unlocked. Picking one changes it at once." : "Any cat you've unlocked.";
  return (
    <SettingRow title={catName(profile)} help={help} status={failed === null ? 'idle' : 'failed'}>
      <button ref={linkRef} type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="lnk tap relative text-ui">
        {picking ? 'Done' : 'Change picture'}
      </button>
      {picking && (
        <div ref={gridRef} role="radiogroup" aria-label="Profile picture" className="grid basis-full grid-cols-[repeat(auto-fill,64px)] gap-2.5 py-1">
          {cats.map((cat, index) => {
            const checked = cat.id === profile;
            return (
              <button
                key={cat.id}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={catName(cat.id)}
                tabIndex={checked ? 0 : -1}
                onClick={() => pick(cat.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="rounded"
              >
                <ProfileCat id={cat.id} size="lg" className={checked ? 'shadow-ring' : ''} />
              </button>
            );
          })}
        </div>
      )}
    </SettingRow>
  );
};
