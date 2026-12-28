// GET is public. Adding (POST), changing (PUT) and deleting (DELETE) need the password.
import { query, text, isJson, signedIn } from './_lib.js';

const FIELDS = ['name', 'university', 'joining', 'course', 'consulting', 'infrastructure', 'support', 'overall'];
const MAX = { name: 120, university: 200, joining: 200, course: 300 };

function readPhoto(v) {
  if (typeof v !== 'string' || !v) return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(v);
  if (!m || m[1].length > 900000 || !m[1].startsWith('/9j/')) throw new Error('photo');
  return m[1];
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const rows = await query(
        `select id::int, ${FIELDS.join(', ')}, photo is not null as has_photo, (extract(epoch from updated_at) * 1000)::bigint::text as v
         from testimonials order by created_at desc, id desc`);
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, max-age=0, s-maxage=30');
      return res.status(200).json(rows.map(({ has_photo, v, ...t }) => ({ ...t, photo: has_photo ? `/api/photo?id=${t.id}&v=${v}` : null })));
    }

    res.setHeader('Cache-Control', 'no-store');
    if (!['POST', 'PUT', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });
    if (!signedIn(req)) return res.status(401).json({ error: 'Please sign in again.' });

    const id = Number(req.query.id);
    if (req.method !== 'POST' && !(Number.isInteger(id) && id > 0)) return res.status(400).json({ error: 'Missing testimonial id' });
    if (req.method === 'DELETE') {
      const gone = await query('delete from testimonials where id = $1 returning id', [id]);
      return gone.length ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Not found' });
    }

    if (!isJson(req)) return res.status(400).json({ error: 'Invalid request' });
    const values = FIELDS.map(f => text(req.body[f], MAX[f] || 6000));
    if (!values[0]) return res.status(400).json({ error: 'Please enter the student name.' });
    if (!values.slice(4).some(Boolean)) return res.status(400).json({ error: 'Please fill in at least one comment.' });
    let photo;
    try { photo = readPhoto(req.body.photo); } catch { return res.status(400).json({ error: 'That photo could not be used. Please try a JPG or PNG.' }); }

    if (req.method === 'POST') {
      const [row] = await query(
        `insert into testimonials (${FIELDS.join(', ')}, photo) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id::int`, [...values, photo]);
      return res.status(201).json(row);
    }
    // On edit, the old photo stays unless a new one is sent or removePhoto is ticked.
    const rows = await query(
      `update testimonials set ${FIELDS.map((f, i) => `${f} = $${i + 1}`).join(', ')},
         photo = case when $10::boolean then null else coalesce($9::text, photo) end, updated_at = now()
       where id = $11 returning id::int`, [...values, photo, req.body.removePhoto === true, id]);
    return rows.length ? res.status(200).json(rows[0]) : res.status(404).json({ error: 'Not found' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
}
