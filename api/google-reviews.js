// Live rating and reviews from Google (Places API). Google does not allow reviews to be stored,
// so they are fetched once per homepage visit and never saved.
const PLACE = 'ChIJVVVl0m4WrjsRVdtV27GkqOA';
const FIELDS = 'rating,userRatingCount,reviews,googleMapsUri';
const link = u => (/^https:\/\//.test(u || '') ? u : '');

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  res.setHeader('Cache-Control', 'no-store');
  const key = process.env.GOOGLE_PLACES_API_KEY;
  try {
    let place = globalThis.__googlePreview; // only set by the local test server
    if (key) {
      const r = await fetch(`https://places.googleapis.com/v1/places/${PLACE}?languageCode=en`, {
        headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELDS }, signal: AbortSignal.timeout(6000)
      });
      if (!r.ok) throw new Error('Google Places answered ' + r.status);
      place = await r.json();
    }
    if (!place?.rating) return res.status(200).json({ reviews: [] });
    return res.status(200).json({
      rating: place.rating,
      count: place.userRatingCount || 0,
      url: link(place.googleMapsUri),
      reviews: (place.reviews || []).map(v => ({
        name: v.authorAttribution?.displayName || 'Google user',
        profile: link(v.authorAttribution?.uri),
        photo: link(v.authorAttribution?.photoUri),
        stars: v.rating,
        when: v.relativePublishTimeDescription || '',
        text: v.text?.text || v.originalText?.text || '',
        url: link(v.googleMapsUri)
      }))
    });
  } catch (err) {
    console.error(err);
    return res.status(200).json({ reviews: [] }); // the section then shows only its links to Google
  }
}
