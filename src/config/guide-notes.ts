/**
 * Visitor notes shown in the notebook bookmark.
 * Edit this file to change the panel copy. Keep it brief and factual.
 */
export interface GuideNoteLink {
  href: string;
  label: string;
}

export const guideNotes = {
  kicker: 'Bookmark · How to get around',
  title: 'How to get around',
  closeLabel: 'Close notebook notes',
  openLabel: 'How to get around',
  lines: [
    'On an entry, ← All entries sits at the top of the page and returns to the list.',
    'On the home page, the Menu stamp at the top middle opens that same list of monsters.',
    'Contact is on the About page. Terms sit in the sign-off at the foot of each notebook page.',
  ],
  links: [
    { href: '/', label: 'Home' },
    { href: '/entries/', label: 'All entries' },
    { href: '/about/', label: 'About' },
    { href: '/terms/', label: 'Terms' },
  ] satisfies GuideNoteLink[],
} as const;
