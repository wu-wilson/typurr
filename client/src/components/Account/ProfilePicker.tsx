import React, { useRef, useState } from 'react';

import { ProfileCat } from '../common/ProfileCat';
import { ChangeLine } from '../Notices/ChangeLine';
import { SettingRow } from '../Settings/SettingRow';

import { useChangeLine } from '../../hooks/useChangeLine';
import { useEscape } from '../../hooks/useEscape';
import { usePlayer } from '../../store/player';

import { CAST_BY_ID } from '../../constants/cats';

/**
 * Says how far an arrow key moves through the picker's grid.
 * @param key - The key pressed
 * @param columns - The grid's columns
 * @returns How many cats it moves, negative for left and up, or 0 for any other key
 */
function step(key: string, columns: number): number {
  return { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[key] ?? 0;
}

/**
 * The profile picture's row, whose Change picture opens a picker of your cats in place under it, like a game's avatars.
 * @returns The row and, while it's open, the picker, your cats in the order you got them, or before the first cat a row
 *   saying there's nothing to pick yet
 */
export const ProfilePicker: React.FC = () => {
  const cats = usePlayer((state) => state.cats);
  const profile = usePlayer((state) => state.profile);
  const setProfile = usePlayer((state) => state.setProfile);
  const { failed, send } = useChangeLine(undefined, (state) => state.profile ?? '');
  const [picking, setPicking] = useState(false);
  const linkRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const name = profile ? CAST_BY_ID.get(profile)?.name : undefined;

  useEscape(() => {
    setPicking(false);
    linkRef.current?.focus();
  }, picking);

  if (cats.length === 0) return <SettingRow title="No cat yet" help="Your first cat can be your picture." />;

  // Picking shows at once, here, in the header and the menu, and goes back with a line under the row if it doesn't save.
  const pick = (catId: string): void => {
    if (catId !== profile) void send('profile', () => setProfile(catId));
  };

  const handleKeyDown = (event: React.KeyboardEvent, index: number): void => {
    const columns = getComputedStyle(event.currentTarget.parentElement ?? event.currentTarget).gridTemplateColumns.split(' ').length;
    const next = index + step(event.key, columns);
    if (next === index || next < 0 || next >= cats.length) return;
    event.preventDefault();
    pick(cats[next].id);
    gridRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  const help = picking ? "Any cat you've unlocked. Picking one changes it at once." : "Any cat you've unlocked.";
  return (
    <>
      <SettingRow title={name ?? 'Profile picture'} help={help}>
        <button ref={linkRef} type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="lnk tap relative text-ui">
          {picking ? 'Done' : 'Change picture'}
        </button>
        {picking && (
          <div ref={gridRef} role="radiogroup" aria-label="Profile picture" className="grid basis-full grid-cols-[repeat(auto-fill,64px)] gap-2.5 pb-1 pt-1">
            {cats.map((cat, index) => {
              const checked = cat.id === profile;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  aria-label={CAST_BY_ID.get(cat.id)?.name ?? cat.id}
                  tabIndex={checked || (!profile && index === 0) ? 0 : -1}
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
      <ChangeLine failed={failed !== null} className="pt-2" />
    </>
  );
};
