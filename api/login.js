// Sign-in for the testimonials page. GET = am I signed in?  POST = sign in.  DELETE = sign out.
import { tooMany, isJson, configured, passwordMatches, sessionCookie, signedIn } from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ signedIn: signedIn(req) });
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookie(req, true));
    return res.status(200).json({ ok: true });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!isJson(req)) return res.status(400).json({ error: 'Invalid request' });
  if (!configured()) return res.status(500).json({ error: 'ADMIN_PASSWORD is not set up yet (it needs at least 12 characters).' });
  try {
    if (await tooMany(req, 'login', 10, 15)) return res.status(429).json({ error: 'Too many tries. Please wait 15 minutes.' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'The database is not reachable.' });
  }
  if (!passwordMatches(req.body.password)) return res.status(401).json({ error: 'Wrong password.' });
  res.setHeader('Set-Cookie', sessionCookie(req));
  return res.status(200).json({ ok: true });
}
