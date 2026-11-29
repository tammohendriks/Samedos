// Helpers for the contact-form notification mail (/api/kontakt).
//
// Background: the notification must NOT carry a Reply-To header (M365
// spoofing history, see comment in kontakt.ts). Outlook's "Antworten"
// therefore goes to website@samedos.de. As a workaround the mail body
// contains a button with a pre-filled mailto: link — one click opens a
// new Outlook message to the requester with subject, greeting and the
// quoted original already filled in.

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Classic Outlook (Windows) and some browsers choke on very long mailto:
// URLs (~2000 chars). Umlauts encode to 6 chars each, so the quoted
// message is shortened until the whole URL fits.
const MAILTO_MAX = 1900;

interface ReplyInput {
  email: string;
  vorname: string;
  nachname: string;
  betreffLabel: string;
  nachricht: string;
  lang: 'de' | 'en';
}

export function buildReplyMailto(i: ReplyInput): string {
  const isEN = i.lang === 'en';
  const subject = isEN
    ? `Re: Your enquiry – ${i.betreffLabel}`
    : `AW: Ihre Anfrage – ${i.betreffLabel}`;
  const greeting = isEN
    ? `Hello ${i.vorname} ${i.nachname},`
    : `Guten Tag ${i.vorname} ${i.nachname},`;
  const quoteHeader = isEN ? '--- Your message ---' : '--- Ihre Nachricht ---';

  const build = (quoted: string) => {
    const body = [
      greeting,
      '',
      '',
      '',
      quoteHeader,
      ...quoted.split(/\r?\n/).map((line) => `> ${line}`),
    ].join('\r\n');
    return `mailto:${i.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  let href = build(i.nachricht);
  let quoted = i.nachricht;
  while (href.length > MAILTO_MAX && quoted.length > 0) {
    quoted = quoted.slice(0, Math.floor(quoted.length * 0.8));
    href = build(`${quoted.trimEnd()} […]`);
  }
  return href;
}

export interface NotificationInput {
  vorname: string;
  nachname: string;
  email: string;
  telefon: string;
  unternehmen: string;
  /** German subject label, shown in the table for Jörg. */
  betreff: string;
  /** Subject label in the requester's language, used in the reply link. */
  betreffReply: string;
  nachricht: string;
  lang: 'de' | 'en';
}

/** HTML body of the notification to info@. Shared by /api/kontakt and the
 *  deliverability test script, so both send byte-identical mails. */
export function buildNotificationHtml(i: NotificationInput): string {
  const replyHref = buildReplyMailto({
    email: i.email,
    vorname: i.vorname,
    nachname: i.nachname,
    betreffLabel: i.betreffReply,
    nachricht: i.nachricht,
    lang: i.lang,
  });
  const h = {
    name:        escapeHtml(`${i.vorname} ${i.nachname}`),
    email:       escapeHtml(i.email),
    telefon:     escapeHtml(i.telefon),
    unternehmen: escapeHtml(i.unternehmen),
    betreff:     escapeHtml(i.betreff),
    nachricht:   escapeHtml(i.nachricht),
    replyHref:   escapeHtml(replyHref),
  };
  return `
        <h2 style="margin:0 0 16px">Neue Kontaktanfrage</h2>
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 8px">
          <tr><td bgcolor="#142B49" style="background:#142B49;border-radius:6px;padding:10px 18px">
            <a href="${h.replyHref}" style="color:#ffffff;text-decoration:none;font-family:sans-serif;font-size:15px;font-weight:600">&#9993;&nbsp; Antworten an ${h.name}</a>
          </td></tr>
        </table>
        <p style="margin:0 0 20px;font-family:sans-serif;font-size:13px;color:#5B6B82">Bitte diesen Button nutzen. Das normale &bdquo;Antworten&ldquo; in Outlook geht an website@samedos.de und erreicht den Absender nicht.</p>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:15px">
          <tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600;width:160px">Name</td><td style="padding:8px 12px">${h.name}</td></tr>
          <tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600">E-Mail</td><td style="padding:8px 12px"><a href="mailto:${h.email}">${h.email}</a></td></tr>
          ${i.telefon ? `<tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600">Telefon</td><td style="padding:8px 12px">${h.telefon}</td></tr>` : ''}
          ${i.unternehmen ? `<tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600">Unternehmen</td><td style="padding:8px 12px">${h.unternehmen}</td></tr>` : ''}
          <tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600">Betreff</td><td style="padding:8px 12px">${h.betreff}</td></tr>
          <tr><td style="padding:8px 12px;background:#f6f8fb;font-weight:600;vertical-align:top">Nachricht</td><td style="padding:8px 12px;white-space:pre-wrap">${h.nachricht}</td></tr>
        </table>
      `;
}
