// Site-wide announcement (holidays, closures, …) — single source of truth.
//
// Used by:
//   - SiteAnnouncement.astro: bar at the top of the sticky header
//   - kontakt.astro / en/contact.astro: notice above the form, and the
//     success message after sending (replaces the "1–2 Werktage" promise,
//     checked at send time)
//   - api/kontakt.ts: auto-reply to the requester (checked per request)
//
// For a new announcement: keep ACTIVE = true, set END, adjust the texts.
// Everything disappears automatically from END on.

export const ANNOUNCEMENT_ACTIVE = true;

// From this moment on, nothing is shown any more (= first day back).
// Explicit German time zone: the Vercel build/functions run in UTC and
// visitors' browsers in their own zone. CET = +01:00 in winter,
// CEST = +02:00 in summer.
export const ANNOUNCEMENT_END = '2027-01-11T00:00:00+01:00';

export function isAnnouncementActive(now: number = Date.now()): boolean {
  return ANNOUNCEMENT_ACTIVE && now < new Date(ANNOUNCEMENT_END).getTime();
}

// Emergency contact during the closure: Dr. Jörg Janssen's mobile
export const URGENT_NAME = 'Dr. Jörg Janssen';
export const URGENT_PHONE = '+49 1575 0376234';
export const URGENT_PHONE_HREF = 'tel:+4915750376234';

export const announcement = {
  de: {
    label: 'Winterpause',
    // Banner: the two sentences (desktop shows both, the mobile bar shows
    // shortDates and the sentences in its expandable panel)
    closed: 'Vom 21.12.2026 bis 08.01.2027 ist unsere Praxis geschlossen.',
    back: 'Ab dem 11.01.2027 sind wir frisch ausgeruht wieder für Sie da.',
    shortDates: '21.12. – 08.01.',
    urgentLabel: 'In dringenden Fällen',
    details: 'Details',
    // Box above the contact form
    contactNotice:
      'Wegen unserer Winterpause vom 21.12.2026 bis 08.01.2027 kann die Antwort auf Ihre Anfrage länger dauern als gewohnt. Ab dem 11.01.2027 sind wir frisch ausgeruht wieder für Sie da.',
    // Form success message + auto-reply, instead of "1–2 Werktage"
    replyNotice:
      'Bitte beachten Sie: Vom 21.12.2026 bis 08.01.2027 ist unsere Praxis geschlossen. Ab dem 11.01.2027 sind wir frisch ausgeruht wieder für Sie da und beantworten Ihre Anfrage so schnell wie möglich.',
    replyUrgent: 'Bei dringenden Anliegen erreichen Sie Dr. Jörg Janssen mobil unter',
  },
  en: {
    label: 'Winter break',
    // \u00a0 = non-breaking space, keeps "8 Jan 2027" together when wrapping
    closed: 'Our practice is closed from 21\u00a0Dec\u00a02026 to 8\u00a0Jan\u00a02027.',
    back: 'We will be back for you, refreshed and rested, from 11\u00a0Jan\u00a02027.',
    shortDates: '21 Dec – 8 Jan',
    urgentLabel: 'For urgent matters',
    details: 'Details',
    contactNotice:
      'Due to our winter break from 21 Dec 2026 to 8 Jan 2027, replies to your enquiry may take longer than usual. We will be back for you, refreshed and rested, from 11 Jan 2027.',
    replyNotice:
      'Please note: our practice is closed from 21 Dec 2026 to 8 Jan 2027. We will be back for you, refreshed and rested, from 11 Jan 2027 and will reply to your enquiry as soon as possible.',
    replyUrgent: 'For urgent matters you can reach Dr. Jörg Janssen on mobile at',
  },
} as const;
