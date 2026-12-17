// Site-wide announcement (holidays, closures, …) — single source of truth.
//
// Used by:
//   - SiteAnnouncement.astro: bar above the header on every page
//   - kontakt.astro / en/contact.astro: success message after sending the
//     form (replaces the "1–2 Werktage" promise, checked at send time)
//   - api/kontakt.ts: auto-reply to the requester (checked per request)
//
// For a new announcement: keep ACTIVE = true, set END, adjust the texts.
// Everything disappears automatically from END on.

export const ANNOUNCEMENT_ACTIVE = true;

// From this moment on, nothing is shown any more. Explicit German time
// zone: the Vercel build/functions run in UTC and visitors' browsers in
// their own zone. CET = +01:00 in winter, CEST = +02:00 in summer.
export const ANNOUNCEMENT_END = '2027-01-08T00:00:00+01:00';

export function isAnnouncementActive(now: number = Date.now()): boolean {
  return ANNOUNCEMENT_ACTIVE && now < new Date(ANNOUNCEMENT_END).getTime();
}

export const announcement = {
  de: {
    label: 'Winterpause',
    banner:
      'Unsere Praxis ist vom 19.12.2026 bis einschließlich 07.01.2027 geschlossen. Ab 08.01.2027 sind wir wieder für Sie da.',
    urgent: 'In dringenden Fällen:',
    // Contact form success message + auto-reply, instead of "1–2 Werktage"
    replyNotice:
      'Bitte beachten Sie: Unsere Praxis ist vom 19.12.2026 bis einschließlich 07.01.2027 geschlossen. Anfragen aus dieser Zeit beantworten wir ab dem 08.01.2027.',
  },
  en: {
    label: 'Winter break',
    banner:
      'Our practice is closed from 19 Dec 2026 to 7 Jan 2027 (inclusive). We will be back for you from 8 Jan 2027.',
    urgent: 'For urgent matters:',
    replyNotice:
      'Please note: our practice is closed from 19 Dec 2026 to 7 Jan 2027 (inclusive). We will reply to enquiries received during this time from 8 Jan 2027.',
  },
} as const;
