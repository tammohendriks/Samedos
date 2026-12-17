export const prerender = false;

import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { findSubjectByKey } from '../../data/contactSubjects';
import { buildNotificationHtml } from '../../lib/contactMail';
import { announcement, isAnnouncementActive } from '../../data/announcement';

const resend = new Resend(import.meta.env.RESEND_API_KEY);

// ── Simple in-memory rate limit ─────────────────────────────────────
// 3 submissions per 10 minutes per IP. Map lives on the warm function
// instance; cold starts reset the counters. For a small practice
// website that's adequate — no external KV store needed.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX       = 3;
const rateLimit = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimit.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_MAX) return true;
  entry.count += 1;
  return false;
}

// ── Auto-reply bodies ───────────────────────────────────────────────
const ADDRESS      = 'Timmersloher Straße 82, 28215 Bremen-Findorff';
const PHONE        = '0421 354366';
const MOBILE       = '+49 1575 0376234';

// closureNotice: set during a closure (src/data/announcement.ts) and then
// replaces the "1–2 Werktage" promise.
function autoReplyDE(firstName: string, closureNotice: string | null): string {
  const intro = closureNotice
    ? `vielen Dank für Ihre Nachricht. Wir haben Ihre Anfrage erhalten.

${closureNotice} Bei dringenden Anliegen erreichen Sie uns mobil unter ${MOBILE}.`
    : `vielen Dank für Ihre Nachricht. Wir haben Ihre Anfrage erhalten und melden uns innerhalb von 1–2 Werktagen bei Ihnen zurück.

Da wir oft direkt bei unseren Kunden vor Ort sind, kann es vereinzelt zu kurzen Verzögerungen kommen. Bei dringenden Anliegen erreichen Sie uns mobil unter ${MOBILE}.`;

  return `Hallo ${firstName},

${intro}

Wir freuen uns darauf, mit Ihnen ins Gespräch zu kommen.

Mit freundlichen Grüßen
Dr. Jörg Janssen & das Samedos-Team

———
Samedos Arbeitsmedizin
${ADDRESS}
Telefon: ${PHONE}
Mobil:   ${MOBILE}
E-Mail:  info@samedos.de
Web:     www.samedos.de`;
}

function autoReplyEN(firstName: string, closureNotice: string | null): string {
  const intro = closureNotice
    ? `thank you for your message. We have received your request.

${closureNotice} For urgent matters you can reach us on mobile at ${MOBILE}.`
    : `thank you for your message. We have received your request and will get back to you within 1–2 business days.

Since we are often on site with our clients, brief delays may occur. For urgent matters you can reach us on mobile at ${MOBILE}.`;

  return `Hello ${firstName},

${intro}

We look forward to speaking with you.

Kind regards
Dr. Jörg Janssen & the Samedos team

———
Samedos Occupational Medicine
${ADDRESS}
Phone:  ${PHONE}
Mobile: ${MOBILE}
Email:  info@samedos.de
Web:    www.samedos.de`;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Rate limit per IP
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    clientAddress ??
    'unknown';

  if (isRateLimited(ip)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Zu viele Anfragen in kurzer Zeit. Bitte versuchen Sie es in ein paar Minuten erneut.',
      }),
      { status: 429, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const data = await request.formData();

  const vorname     = data.get('vorname')?.toString().trim() ?? '';
  const nachname    = data.get('nachname')?.toString().trim() ?? '';
  const email       = data.get('email')?.toString().trim() ?? '';
  const unternehmen = data.get('unternehmen')?.toString().trim() ?? '';
  const telefon     = data.get('telefon')?.toString().trim() ?? '';
  const betreffKey  = data.get('betreff')?.toString().trim() ?? '';
  // Form posts the subject KEY (e.g. "bgm"); resolve to the readable German
  // label for Jörg's notification. Falls back to the raw value for unknown
  // keys (defensive against direct form posts).
  const betreff     = findSubjectByKey(betreffKey)?.labelDE ?? betreffKey;
  const nachricht   = data.get('nachricht')?.toString().trim() ?? '';
  const honeypot    = data.get('_honeypot')?.toString() ?? '';
  const lang        = data.get('_lang')?.toString() === 'en' ? 'en' : 'de';

  // Honeypot: silently succeed if a bot filled the trap field
  if (honeypot) {
    console.log('[kontakt] honeypot triggered, ignoring submission');
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }

  if (!vorname || !nachname || !email || !unternehmen || !betreff || !nachricht) {
    return new Response(JSON.stringify({ ok: false, error: 'Pflichtfelder fehlen.' }), { status: 400 });
  }

  // ── 1. Notification an Jörg ──────────────────────────────────────
  // ZWINGEND unverändert lassen (M365 hat Mails im Juni 2026 still
  // geschluckt, als mehrere davon gleichzeitig geändert wurden):
  //   - from: 'Samedos Website <website@samedos.de>'
  //   - to:   'info@samedos.de'
  //   - HTML-Body, bestehendes Subject-Format
  // replyTo = Anfragende:r ist seit Dez. 2026 drin, damit Outlooks
  // "Antworten" funktioniert. Vorher per A/B-Test (gleiche Mail mit und
  // ohne replyTo) geprüft: beide kamen an, Antworten ging an die
  // richtige Adresse. Falls Mails wieder ausbleiben: replyTo zuerst
  // verdächtigen; der Antworten-Button im Body funktioniert auch ohne.
  const notificationHtml = buildNotificationHtml({
    vorname,
    nachname,
    email,
    telefon,
    unternehmen,
    betreff,
    betreffReply:
      (lang === 'en' ? findSubjectByKey(betreffKey)?.labelEN : undefined) ?? betreff,
    nachricht,
    lang,
  });

  const notification = {
    from: 'Samedos Website <website@samedos.de>',
    to: 'info@samedos.de',
    subject: `[Kontaktformular] ${betreff} — ${vorname} ${nachname}`,
    html: notificationHtml,
  };

  try {
    let { error } = await resend.emails.send({ ...notification, replyTo: email });

    // The browser's type="email" check is looser than Resend's (it accepts
    // e.g. "name@host"). Never lose an enquiry over a rejected Reply-To:
    // send once more without it — the reply button still has the address.
    if (error && (error.name === 'validation_error' || error.name === 'invalid_parameter')) {
      console.warn('[Resend notification] rejected with replyTo, retrying without', error);
      ({ error } = await resend.emails.send(notification));
    }

    if (error) {
      console.error('[Resend notification error]', error);
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'E-Mail konnte nicht gesendet werden. Bitte versuchen Sie es später erneut oder rufen Sie uns unter 0421 354366 an.',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } },
      );
    }
  } catch (err) {
    console.error('[Resend notification exception]', err);
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es später erneut oder rufen Sie uns unter 0421 354366 an.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }

  // ── 2. Auto-Reply an Anfragenden ────────────────────────────────
  // Best-effort: an externe Adresse, daher M365-unkritisch.
  // replyTo info@: website@ ist kein echtes Postfach, Antworten auf die
  // Bestätigung kämen sonst als Unzustellbar zurück. Gleiche Domain wie
  // From, also kein Spoofing-Muster.
  try {
    const isEN = lang === 'en';
    const closureNotice = isAnnouncementActive() ? announcement[lang].replyNotice : null;
    await resend.emails.send({
      from: isEN
        ? 'Samedos Occupational Medicine <website@samedos.de>'
        : 'Samedos Arbeitsmedizin <website@samedos.de>',
      to: email,
      replyTo: 'info@samedos.de',
      subject: isEN
        ? 'Thank you for your enquiry – Samedos'
        : 'Vielen Dank für Ihre Anfrage – Samedos',
      text: isEN ? autoReplyEN(vorname, closureNotice) : autoReplyDE(vorname, closureNotice),
    });
  } catch (replyErr) {
    console.error('[Auto-Reply failed (non-fatal)]', replyErr);
    // Notification an Jörg lief schon durch — Auto-Reply ist Nice-to-have.
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 });
};
