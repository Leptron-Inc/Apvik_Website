// Shared helpers for the API. The leading underscore stops Vercel from publishing this file as a route.
import crypto from 'node:crypto';

const SCHEMA = [
  `create table if not exists enquiries (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    page text not null,
    first_name text not null,
    last_name text not null,
    email text not null,
    phone text not null,
    details jsonb not null,
    emailed boolean not null default false
  )`,
  `create table if not exists testimonials (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    name text not null,
    university text not null default '',
    joining text not null default '',
    course text not null default '',
    consulting text not null default '',
    infrastructure text not null default '',
    support text not null default '',
    overall text not null default '',
    photo text
  )`,
  `create table if not exists attempts (
    kind text not null,
    who text not null,
    at timestamptz not null default now()
  )`,
  `create index if not exists attempts_lookup on attempts (kind, who, at)`
];

let ready;
async function connect() {
  let run;
  if (process.env.DATABASE_URL) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    run = (text, params = []) => sql.query(text, params);
  } else if (globalThis.__localDb) {
    run = async (text, params = []) => (await globalThis.__localDb.query(text, params)).rows;
  } else {
    throw new Error('DATABASE_URL is not set');
  }
  for (const s of SCHEMA) await run(s);
  return run;
}

export async function query(text, params) {
  ready ??= connect();
  let run;
  try { run = await ready; } catch (e) { ready = undefined; throw e; }
  return run(text, params);
}

// Allows `max` tries per visitor per `minutes`. The IP address is only stored as a hash and is cleared after a day.
export async function tooMany(req, kind, max, minutes) {
  const ip = String(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown');
  const who = crypto.createHash('sha256').update('apvik:' + ip).digest('hex').slice(0, 32);
  await query(`delete from attempts where at < now() - interval '1 day'`);
  await query('insert into attempts (kind, who) values ($1, $2)', [kind, who]);
  const [r] = await query(
    `select count(*)::int as n from attempts where kind = $1 and who = $2 and at > now() - make_interval(mins => $3::int)`,
    [kind, who, minutes]
  );
  return r.n > max;
}

export const text = (v, max) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '');

export const isJson = req => String(req.headers['content-type'] || '').startsWith('application/json') && req.body && typeof req.body === 'object';

/* ---- sign-in for the testimonials page ---- */
const HOURS = 12;
const password = () => {
  const p = process.env.ADMIN_PASSWORD || '';
  return p.length >= 12 ? p : null;
};
const sign = (value, pass) => crypto.createHmac('sha256', 'apvik-session:' + pass).update(value).digest('base64url');
const same = (a, b) => {
  const h = s => crypto.createHash('sha256').update(String(s)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};

export const configured = () => password() !== null;
export const passwordMatches = given => { const p = password(); return p !== null && same(given, p); };

export function sessionCookie(req, signOut = false) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  if (signOut) return `apvik_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
  const expires = String(Date.now() + HOURS * 3600e3);
  return `apvik_session=${expires}.${sign(expires, password())}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${HOURS * 3600}${secure}`;
}

export function signedIn(req) {
  const p = password();
  const m = /(?:^|;\s*)apvik_session=(\d+)\.([\w-]+)/.exec(req.headers.cookie || '');
  return Boolean(p && m && Number(m[1]) > Date.now() && same(m[2], sign(m[1], p)));
}
