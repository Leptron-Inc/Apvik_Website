# Apvik Abroad Studies website

- Website pages: `*.html`. One version of each page adapts to every screen size (`assets/css/site.css`). The earlier fixed-width pages are kept in `dev/old-site/` and are not published.
- Forms: `api/enquiry.js` saves each enquiry and emails it to the office
- Testimonials: add, edit and delete them at `/manage.html`

## Try it on this computer

    npm install
    npm run dev

Open http://localhost:3000. The testimonials page is http://localhost:3000/manage.html
and the local test password is `apvik-local-test`. Local data stays in `dev/data`.
No email is sent locally unless RESEND_API_KEY is set in `.env.local`.

## Put it on Vercel

1. Import the project into Vercel. Framework preset: Other. No build command.
2. Storage tab: create a Neon Postgres database and connect it to the project. This adds `DATABASE_URL`.
3. Create a Resend account and an API key.
4. Settings > Environment Variables, add:

| Name | Value |
|---|---|
| `ADMIN_PASSWORD` | Your own password for `/manage.html`, at least 12 characters |
| `RESEND_API_KEY` | The key from Resend |
| `ENQUIRY_TO` | Where enquiries go. Separate several addresses with commas |
| `ENQUIRY_FROM` | For example `Apvik Website <website@apvikabroadstudies.com>` |
| `GOOGLE_PLACES_API_KEY` | Key for the live Google rating and reviews on the homepage |

For the Google key: in Google Cloud turn on billing and "Places API (New)", create an API key and restrict it to that API.
Each homepage visit uses one request (it fills both the banner badge and the reviews section). Set a daily quota there to control the cost;
when it is used up, or without a key, the badge and the section show only their links to Google.

5. Redeploy, then send one test enquiry and add one test testimonial.

`ENQUIRY_FROM` only works after the domain is verified in Resend. Until then leave it out:
Resend then only delivers to the email address of the Resend account itself.

The database tables are created automatically. All enquiries are kept in the `enquiries` table,
even if an email fails (`emailed` is then false).
