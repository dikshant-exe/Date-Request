import { timingSafeEqual } from 'node:crypto';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function isAuthorized(req) {
  const expected = process.env.ADMIN_TOKEN;
  const authorization = req.headers.authorization || '';
  const supplied = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';

  if (!expected || supplied.length !== expected.length) return false;

  return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') return res.status(405).end();

  // Never expose stored responses unless an administrator token is configured
  // and supplied. Missing configuration fails closed.
  if (!isAuthorized(req)) return res.status(404).end();

  const BIN_ID = process.env.JSONBIN_ID;
  const API_KEY = process.env.JSONBIN_KEY;

  if (!BIN_ID || !API_KEY) {
    return res.status(503).send('Response storage is not configured.');
  }

  try {
    const getRes = await fetch(`https://api.jsonbin.io/v3/b/${encodeURIComponent(BIN_ID)}/latest`, {
      headers: { 'X-Master-Key': API_KEY },
    });

    if (!getRes.ok) {
      return res.status(502).send('Could not load stored responses.');
    }

    const getData = await getRes.json();
    const stored = getData.record?.responses;
    const responses = Array.isArray(stored) ? [...stored].reverse() : [];

    const rows = responses.length === 0
      ? '<p class="empty">No responses yet.</p>'
      : responses.map((response) => {
          const answer = response.answer === 'yes' ? 'yes' : 'no';
          const details = answer === 'yes'
            ? `
              <div class="row"><span>Date</span><strong>${escapeHtml(response.date)}</strong></div>
              <div class="row"><span>Time</span><strong>${escapeHtml(response.time)}</strong></div>
              <div class="row"><span>Food</span><strong>${escapeHtml(response.food)}</strong></div>
              <div class="row"><span>Activity</span><strong>${escapeHtml(response.activity)}</strong></div>
            `
            : '';

          return `
            <div class="card">
              <div class="badge ${answer}">${answer === 'yes' ? 'Accepted' : 'Declined / maybe later'}</div>
              <div class="time">${escapeHtml(response.receivedAt)}</div>
              ${details}
            </div>
          `;
        }).join('');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Private response dashboard</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,sans-serif}
    body{background:#fce4ec;min-height:100vh;padding:2rem 1rem}
    h1{text-align:center;color:#c2185b;font-size:1.5rem;margin-bottom:.4rem}
    .sub,.count{text-align:center;color:#ad4773;font-size:.9rem;margin-bottom:.5rem}
    .count{font-size:.8rem;margin-bottom:1.5rem}
    .card{background:white;border-radius:18px;padding:1.2rem 1.4rem;max-width:440px;margin:0 auto 1rem;border:1px solid #f2bfd0}
    .badge{display:inline-block;border-radius:50px;padding:.3rem .9rem;font-size:.85rem;font-weight:700;margin-bottom:.6rem}
    .badge.yes{background:#fce4ec;color:#9c174d}
    .badge.no{background:#f3f4f6;color:#555}
    .time{font-size:.75rem;color:#777;margin-bottom:.8rem}
    .row{display:flex;justify-content:space-between;gap:1rem;padding:.45rem 0;border-bottom:1px solid #f4e1e8;font-size:.88rem;color:#63304a}
    .row:last-child{border-bottom:0}
    .row span{color:#8b5870}
    .empty{text-align:center;color:#8b5870;margin-top:3rem}
  </style>
</head>
<body>
  <h1>Private response dashboard</h1>
  <div class="sub">Administrator access verified</div>
  <div class="count">${responses.length} response${responses.length === 1 ? '' : 's'}</div>
  ${rows}
</body>
</html>`);
  } catch {
    return res.status(502).send('Could not load stored responses.');
  }
}
