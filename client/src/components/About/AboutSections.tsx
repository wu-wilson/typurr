import React from 'react';

import { BOX_COST, KIBBLE_PER_TEST } from '../../constants/economy';

/** About's four sections, each a head and a few short paragraphs. A bold lead names a step, and a quiet line closes. */
const SECTIONS: { head: string; lines: { lead?: string; text: string; quiet?: boolean }[] }[] = [
  {
    head: 'How it works',
    lines: [
      { lead: 'Type.', text: 'Any mode counts. The words are the point.' },
      { lead: 'Earn kibble.', text: `Signed in, your first five tests each day earn ${KIBBLE_PER_TEST} kibble each.` },
      { lead: 'Unlock a cat.', text: `${BOX_COST} kibble opens a box in the shop. Every box holds a cat you haven't unlocked.` },
      { lead: 'Wear one.', text: 'Pick any cat in your cafe and the whole site takes its colors.' },
    ],
  },
  {
    head: 'Your data',
    lines: [
      { text: 'As a guest, nothing you do is kept, in this browser or anywhere else.' },
      {
        text: 'Signed in, we keep your Google account ID, name and email, plus the date you joined, your time zone, tests, cats, settings and any kibble gifts with their messages, so they follow you to any device. All of it sits on Railway, which runs Typurr. One cookie keeps you signed in, and a second lasts only while you sign in. This browser remembers only Reduce motion and Sound, if you change them.',
      },
      { text: 'No ads, no selling, and nothing posted for you.' },
      { text: 'Download all of it or delete all of it any time, from Account.' },
    ],
  },
  {
    head: 'Terms, the short version',
    lines: [
      { text: "Typurr is free. Kibble and cats can't be bought and have no cash value." },
      { text: "Please don't script the tests (the cats can tell)." },
      { text: "If something breaks, your data stays yours and we'll say plainly what happened." },
    ],
  },
  {
    head: 'Credits',
    lines: [
      { text: 'Lexend, Chivo Mono and Google Sans Flex, from Google Fonts.' },
      { text: 'Every cat, box and plant was drawn for Typurr.' },
      { text: 'Naru and Sasu are real cats (and very much in charge).' },
      { text: 'Version 1.0', quiet: true },
    ],
  },
];

/**
 * About's four sections in plain sentences: how it works, your data, the terms and the credits.
 * @returns The sections, two by two from desktop up, and the version line. Google sign in points to them as the
 *   privacy policy
 */
export const AboutSections: React.FC = () => (
  <div className="mt-2 grid gap-x-16 gap-y-2 md:grid-cols-2">
    {SECTIONS.map((section) => (
      <section key={section.head}>
        <h2 className="mb-2 mt-6 text-section">{section.head}</h2>
        {section.lines.map((line) => (
          <p key={line.text} className={`mt-1.5 text-pretty text-body leading-[1.6] ${line.quiet ? 'text-ink-3' : 'text-ink-2'}`}>
            {line.lead && <b className="font-medium text-ink">{line.lead} </b>}
            {line.text}
          </p>
        ))}
      </section>
    ))}
  </div>
);
