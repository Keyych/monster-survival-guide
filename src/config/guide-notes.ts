/**
 * Visitor notes shown in the notebook bookmark.
 * Edit this file to change the panel copy. Keep it brief and factual.
 */
export interface GuideNoteLink {
  href: string;
  label: string;
}

export interface GuideNoteSection {
  heading: string;
  body: string;
  links?: GuideNoteLink[];
}

export const guideNotes = {
  kicker: 'Bookmark · Navigation',
  title: 'How to use this notebook',
  closeLabel: 'Close notebook notes',
  openLabel: 'How to use this notebook',
  sections: [
    {
      heading: 'Browse',
      body: 'The index lists every published file. Search by monster, place, or lore. Filter by danger band or tag. Random opens one entry.',
      links: [
        { href: '/entries/', label: 'Index' },
        { href: '/', label: 'Home briefing' },
      ],
    },
    {
      heading: 'Danger index',
      body: 'Each entry scores 1–10. The number is the danger to an unprepared person, not how frightening the file is. 1–2 is manageable. 9–10: avoidance is the reliable strategy. The full scale is on the home page.',
      links: [
        { href: '/#understanding-the-danger-index', label: 'Danger scale' },
        { href: '/most-dangerous/', label: 'Ranked by danger' },
      ],
    },
    {
      heading: 'Classifications',
      body: 'An entry marks the record as Reported accounts, Folklore & tradition, or Constructed lore. Each encounter carries a verdict: verified, firsthand, documented, folklore, lore, or cultural.',
    },
    {
      heading: 'Six Rules',
      body: 'Every entry ends with six rules. Jump to Six Rules from the entry heading. The printable pocket guide is the A5 sheet of those rules.',
    },
    {
      heading: 'Comments',
      body: 'No login. A name and a note. Corrections are welcome. Filing waits if this device is offline.',
    },
    {
      heading: 'Paper',
      body: 'Light, Dark, or Device. Device follows this machine and is the default until a choice is stored. The switch sits at the foot of this bookmark.',
    },
    {
      heading: 'Offline',
      body: 'Pages already open stay readable. A banner appears. A failed navigation falls back to the offline page. Comments wait for the line.',
    },
    {
      heading: 'Elsewhere',
      body: 'Sightings, glossary, and the combined bibliography are filed separately. About holds editorial standards and contact. Stallbaumers socials and Terms sit in the sign-off at the foot of each notebook page.',
      links: [
        { href: '/sightings/', label: 'Sightings' },
        { href: '/glossary/', label: 'Glossary' },
        { href: '/bibliography/', label: 'Bibliography' },
        { href: '/about/', label: 'About' },
        { href: '/terms/', label: 'Terms' },
      ],
    },
  ] satisfies GuideNoteSection[],
} as const;
