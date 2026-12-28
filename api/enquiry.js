// Receives every website form: saves it to the database and emails it to the office.
import { query, tooMany, text, isJson } from './_lib.js';

async function sendEmail(e) {
  const { RESEND_API_KEY, ENQUIRY_TO, ENQUIRY_FROM } = process.env;
  if (!RESEND_API_KEY || !ENQUIRY_TO) return false;
  const oneLine = s => s.replace(/[\r\n]+/g, ' ');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      from: ENQUIRY_FROM || 'Apvik Website <onboarding@resend.dev>',
      to: ENQUIRY_TO.split(',').map(s => s.trim()),
      reply_to: e.email,
      subject: oneLine(`New enquiry: ${e.first} ${e.last}`),
      text: [
        `Name: ${e.first} ${e.last}`, `Email: ${e.email}`, `Phone: ${e.phone}`,
        ...e.details.map(d => `${d.label}: ${d.value}`),
        '', `Sent from the "${e.page}" page of the website.`
      ].join('\n')
    })
  });
  if (!r.ok) console.error('Resend error', r.status, await r.text());
  return r.ok;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isJson(req)) return res.status(400).json({ error: 'Invalid request' });
  const b = req.body;
  if (b.website) return res.status(200).json({ ok: true }); // hidden field that only bots fill in

  const e = {
    page: text(b.page, 100) || 'Website',
    first: text(b.first, 100), last: text(b.last, 100),
    email: text(b.email, 250), phone: text(b.phone, 50),
    details: (Array.isArray(b.details) ? b.details : []).slice(0, 20)
      .map(d => ({ label: text(d?.label, 120), value: text(d?.value, 3000) })).filter(d => d.label && d.value)
  };
  if (!e.first || !e.last || !/^[^\s@,<>]+@[^\s@,<>]+\.[a-z]{2,}$/i.test(e.email) || !/^[+()\d\s-]{5,50}$/.test(e.phone))
    return res.status(400).json({ error: 'Please check your name, email and phone number.' });

  let id = null, emailed = false;
  try {
    if (await tooMany(req, 'enquiry', 8, 10)) return res.status(429).json({ error: 'Too many enquiries. Please try again in a few minutes.' });
    [{ id }] = await query(
      'insert into enquiries (page, first_name, last_name, email, phone, details) values ($1,$2,$3,$4,$5,$6::jsonb) returning id',
      [e.page, e.first, e.last, e.email, e.phone, JSON.stringify(e.details)]
    );
  } catch (err) { console.error('Enquiry not saved', err); }
  try { emailed = await sendEmail(e); } catch (err) { console.error('Enquiry not emailed', err); }
  if (id && emailed) await query('update enquiries set emailed = true where id = $1', [id]).catch(err => console.error(err));

  // Only report success if the enquiry really reached at least one place.
  if (!id && !emailed) return res.status(500).json({ error: 'Sorry, your enquiry could not be sent.' });
  return res.status(200).json({ ok: true });
}
