# Date Request

A small, mobile-friendly date-planning page with a playful yes/no invitation flow. If the invitation is accepted, the visitor can choose a date, time, food preference, and activity. Submissions are stored through a server-side JSONBin integration.

## Features

- Responsive single-page experience in `public/index.html`.
- Yes/no response flow.
- Date selection and optional plan details.
- Serverless submission endpoint.
- Private response dashboard protected by an administrator token.
- Nepal-time submission timestamps.

## Architecture

```text
Date-Request/
├── public/
│   └── index.html
├── api/
│   ├── response.js
│   └── admin.js
├── package.json
└── vercel.json
```

The browser submits to `POST /api/response`. The serverless function uses the JSONBin credentials stored in deployment environment variables; credentials are never required in the browser.

## Deploy

Deploy the repository to Vercel and configure these environment variables in the Vercel project settings:

| Variable | Purpose |
|---|---|
| `JSONBIN_ID` | ID of the JSONBin record used to store responses |
| `JSONBIN_KEY` | JSONBin master key; keep this private |
| `ADMIN_TOKEN` | Long, randomly generated token required to view the private response dashboard |

Do not commit real values, place them in frontend JavaScript, or share the administrator token.

## API

### Submit a response

`POST /api/response`

Example JSON body:

```json
{
  "answer": "yes",
  "date": "2026-12-20",
  "time": "17:00",
  "food": "Cafe",
  "activity": "Walk"
}
```

`answer` must be `yes` or `no`. Optional text fields are length-limited. The endpoint returns `{ "ok": true }` after the storage provider confirms the write.

### View stored responses

`GET /api/admin`

This endpoint requires an HTTP header:

```text
Authorization: Bearer YOUR_ADMIN_TOKEN
```

For example, use an API client or terminal request that can set the Authorization header. Requests without a configured token or a valid token are denied. The dashboard escapes stored values before rendering them as HTML and sends a no-store cache policy.

## Local preview

To preview only the static interface:

```bash
python -m http.server 8000 --directory public
```

Open [http://localhost:8000](http://localhost:8000). The serverless API and JSONBin storage require a Vercel-compatible local environment and the environment variables above.

## Privacy and limitations

- Submissions are stored by the configured JSONBin account; review that provider's data handling before collecting responses.
- Do not collect or submit passwords, financial details, private addresses, or other sensitive information.
- The admin dashboard is protected by `ADMIN_TOKEN`; use a strong random value and keep it out of source control.
- The current JSONBin implementation uses a read-then-write update. It is intended for a small personal project, not high-volume concurrent submissions.

---

Built by [Dikshant Shrestha](https://github.com/dikshant-exe).
