import defaultTheme from 'tailwindcss/defaultTheme';

/** Tailwind's spacing scale in px, like the type, so a larger browser font size can't stretch the gaps around fixed-size text. */
const spacing = Object.fromEntries(
  Object.entries(defaultTheme.spacing).map(([key, value]) => [key, value.endsWith('rem') ? `${parseFloat(value) * 16}px` : value]),
);

/** A role in the type scale: size, then line height, tracking and weight. */
const type = (size, lineHeight, letterSpacing = '0', fontWeight) => [size, { lineHeight, letterSpacing, ...(fontWeight ? { fontWeight } : {}) }];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Hover styles apply only where the pointer can hover, so a tap never leaves one stuck.
  future: { hoverOnlyWhenSupported: true },
  // No shadow takes a color utility, and the inset outlines share names with colors (`shadow-tint`, `shadow-line`), which
  // would otherwise recolor them in the color's own value.
  corePlugins: { boxShadowColor: false },
  theme: {
    // Desktop's layout begins at md: the header on top, and no tab bar.
    screens: { md: '768px' },
    spacing,
    // Every color is a custom property from index.css, and the worn cat's look sets ten of them.
    colors: {
      transparent: 'transparent',
      white: '#FFFFFF',
      page: 'var(--page)',
      surface: 'var(--surface)',
      ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)', 3: 'var(--ink-3)', 4: 'var(--ink-4)' },
      line: { DEFAULT: 'var(--line)', strong: 'var(--line-strong)', soft: 'var(--line-soft)' },
      wash: { DEFAULT: 'var(--wash)', 2: 'var(--wash-2)' },
      err: { DEFAULT: 'var(--err)', box: 'var(--err-box)' },
      rar: { common: 'var(--rar-common)', rare: 'var(--rar-rare)', legendary: 'var(--rar-legendary)' },
      rail: { DEFAULT: 'var(--rail)', line: 'var(--rail-line)', ink: 'var(--rail-ink)', 'ink-2': 'var(--rail-ink-2)' },
      tint: { DEFAULT: 'var(--tint)', line: 'var(--tint-line)' },
      acc: { DEFAULT: 'var(--acc)', t: 'var(--acc-t)' },
      'cat-bg': 'var(--cat-bg)',
      untyped: 'var(--untyped)',
      unmet: { DEFAULT: 'var(--unmet)', floor: 'var(--unmet-floor)' },
      heat: { 2: 'var(--heat-2-bg)', '2-ink': 'var(--heat-2-fg)' },
      room: { wall: 'var(--room-wall)', wainscot: 'var(--room-wainscot)', rail: 'var(--room-rail)', skirting: 'var(--room-skirting)', floor: 'var(--room-floor)' },
      scrim: { DEFAULT: 'var(--scrim)', phone: 'var(--scrim-phone)' },
    },
    fontFamily: {
      sans: ['Lexend', 'system-ui', 'sans-serif'],
      mono: ['"Chivo Mono"', 'ui-monospace', 'monospace'],
    },
    // The type scale. Lexend roles first, then Chivo Mono's figures, which take `font-mono` too.
    fontSize: {
      title: type('26px', '1.15', '-0.03em', '500'),
      headline: type('24px', '1.15', '-0.03em', '500'),
      reveal: type('34px', '1.1', '-0.03em', '500'),
      name: type('24px', '1.1', '-0.025em', '500'),
      section: type('17px', '1.3', '-0.015em', '500'),
      message: type('15.5px', '1.35', '-0.01em', '500'),
      body: type('14px', '1.5'),
      ui: type('13.5px', '1.45'),
      small: type('13px', '1.45'),
      label: type('12.5px', '1.4'),
      caption: type('12px', '1.4'),
      eyebrow: type('12.5px', '1.4', '0.02em', '500'),
      wordmark: type('18px', '1', '-0.035em', '600'),
      result: type('64px', '1', '-0.05em', '300'),
      stat: type('34px', '1', '-0.04em', '300'),
      price: type('36px', '1', '-0.04em', '300'),
      count: type('22px', '1.2', '0', '300'),
      timer: type('20px', '1'),
      figure: type('17px', '1.3'),
      odds: type('18px', '1'),
      axis: type('10.5px', '1'),
    },
    // Corners stop at 8px: 8 for buttons, fields, cards and menus, 6 for segments and rows, 4 for checkboxes and swatches,
    // 2 for thin bars like the meter, and 1 for the caret and the charts' legends.
    borderRadius: {
      px: '1px',
      '2xs': '2px',
      xs: '4px',
      sm: '6px',
      DEFAULT: '8px',
    },
    boxShadow: {
      none: 'none',
      card: 'var(--sh-card)',
      pop: 'var(--sh-pop)',
      modal: 'var(--sh-modal)',
      // A menu or popover: the pop shadow with a hairline ring.
      menu: 'var(--sh-pop), 0 0 0 1px var(--line)',
      // 1px inset outlines that take no room: a tile, a control, a selection.
      line: 'inset 0 0 0 1px var(--line)',
      strong: 'inset 0 0 0 1px var(--line-strong)',
      tint: 'inset 0 0 0 1px var(--tint-line)',
      // The selected tile, while its page is open.
      picked: 'inset 0 0 0 2px var(--acc)',
      // The chosen avatar in the profile picker: a 2px accent ring outside a 2px gap.
      ring: '0 0 0 2px var(--page), 0 0 0 4px var(--acc)',
      // A raised segment in a Settings control.
      raised: '0 1px 2px rgb(30 26 23 / 0.1)',
    },
    extend: {
      // The layers, bottom up.
      zIndex: {
        perch: '2',
        tip: '5',
        dropdown: '10',
        header: '20',
        modal: '40',
        scrim: '45',
        sheet: '50',
      },
      width: {
        col: 'var(--col)',
      },
      height: {
        header: 'var(--header-h)',
        pbar: 'var(--pbar-h)',
      },
    },
  },
  plugins: [],
};
