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
export const URGENT_PHONE = '+49 1575 0376234';
export const URGENT_PHONE_HREF = 'tel:+4915750376234';

export const announcement = {
  de: {
    label: 'Winterpause',
    // Banner, in parts so it can drop the middle part on smaller screens
    bannerDates: '19.12.2026 – 10.01.2027',
    bannerBack: 'ab 11.01.2027 wieder für Sie da',
    urgent: 'In dringenden Fällen: Dr. Jörg Janssen',
    urgentShort: 'Dringend: Dr. Janssen',
    // Box above the contact form
    contactNotice:
      'Wegen unserer Winterpause vom 19.12.2026 bis 10.01.2027 kann die Antwort auf Ihre Anfrage länger dauern als gewohnt. Ab dem 11.01.2027 sind wir wieder für Sie da.',
    // Form success message + auto-reply, instead of "1–2 Werktage"
    replyNotice:
      'Bitte beachten Sie: Unsere Praxis ist vom 19.12.2026 bis einschließlich 10.01.2027 geschlossen. Anfragen aus dieser Zeit beantworten wir ab dem 11.01.2027.',
    replyUrgent: 'Bei dringenden Anliegen erreichen Sie Dr. Jörg Janssen mobil unter',
  },
  en: {
    label: 'Winter break',
    bannerDates: '19 Dec 2026 – 10 Jan 2027',
    bannerBack: 'back for you from 11 Jan 2027',
    urgent: 'For urgent matters: Dr. Jörg Janssen',
    urgentShort: 'Urgent: Dr. Janssen',
    contactNotice:
      'Due to our winter break from 19 Dec 2026 to 10 Jan 2027, replies to your enquiry may take longer than usual. We will be back for you from 11 Jan 2027.',
    replyNotice:
      'Please note: our practice is closed from 19 Dec 2026 to 10 Jan 2027 (inclusive). We will reply to enquiries received during this time from 11 Jan 2027.',
    replyUrgent: 'For urgent matters you can reach Dr. Jörg Janssen on mobile at',
  },
} as const;
