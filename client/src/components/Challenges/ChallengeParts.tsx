import React from 'react';

import { ChallengeRow } from './ChallengeRow';
import { UnusedLink } from './UnusedLink';
import { FriendName } from '../Challenge/FriendName';
import { ButtonLink } from '../common/Button';
import { SettingsSection } from '../Settings/SettingsSection';

import { shownName } from '../../lib/format';

import type { ChallengeLists, FinishedChallenge } from '../../types/challenge';

function score({ you, them }: FinishedChallenge['wpm']): string {
  if (you === them) return `Tied at ${you}`;
  return you > them ? `You won ${you} to ${them}` : `Won ${them} to ${you}`;
}

interface OpenLinkProps {
  id: string;
  label: string;
  children: string;
}

const OpenLink: React.FC<OpenLinkProps> = ({ id, label, children }) => (
  <ButtonLink to={`/c/${id}`} variant="secondary" size="sm" aria-label={label}>
    {children}
  </ButtonLink>
);

interface PartProps {
  id: string;
  title: string;
  children: React.ReactNode[];
}

const Part: React.FC<PartProps> = ({ id, title, children }) => {
  if (children.length === 0) return null;
  return (
    <SettingsSection id={id} title={title}>
      <ul>{children}</ul>
    </SettingsSection>
  );
};

interface ChallengePartsProps {
  lists: ChallengeLists;
}

export const ChallengeParts: React.FC<ChallengePartsProps> = ({ lists: { yourTurn, waiting, finished } }) => (
  <div className="grid gap-x-12 gap-y-7 md:grid-cols-2">
    <div className="min-w-0 empty:hidden">
      <Part id="challenges-turn" title="Your turn">
        {yourTurn.map(({ id, name, catId }) => (
          <ChallengeRow key={id} catId={catId} title={<FriendName name={name} />} line="Wants a rematch">
            <OpenLink id={id} label={`Start ${shownName(name, true)}'s rematch`}>
              Start
            </OpenLink>
          </ChallengeRow>
        ))}
      </Part>
      <Part id="challenges-waiting" title="Waiting">
        {waiting.map(({ id, name, catId, rematch, expiresAt }) =>
          rematch ? (
            <ChallengeRow key={id} catId={catId} title={<FriendName name={name} />} line="Hasn't typed your rematch yet" />
          ) : (
            <UnusedLink key={id} id={id} expiresAt={expiresAt} />
          ),
        )}
      </Part>
    </div>
    <Part id="challenges-finished" title="Finished">
      {finished.map(({ id, name, catId, wpm }) => (
        <ChallengeRow key={id} catId={catId} title={<FriendName name={name} />} line={score(wpm)}>
          <OpenLink id={id} label={`See result with ${shownName(name, true)}`}>
            See result
          </OpenLink>
        </ChallengeRow>
      ))}
    </Part>
  </div>
);
