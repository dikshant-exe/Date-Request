export default async function handler(req, res) {
  if (req.method !== 'POST') {
    if (req.method === 'OPTIONS') return res.status(204).end();
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const BIN_ID = process.env.JSONBIN_ID;
  const API_KEY = process.env.JSONBIN_KEY;

  if (!BIN_ID || !API_KEY) {
    return res.status(503).json({ error: 'Response storage is not configured.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { answer, date, time, food, activity } = body;

    if (!['yes', 'no'].includes(answer)) {
      return res.status(400).json({ error: 'Answer must be yes or no.' });
    }

    const optionalText = (value, field, maxLength = 120) => {
      if (value === undefined || value === null || value === '') return null;
      if (typeof value !== 'string' || value.length > maxLength) {
        throw new Error(`Invalid ${field} value.`);
      }
      return value.trim();
    };

    const newEntry = {
      id: Date.now(),
      receivedAt: new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }),
      answer,
      date: optionalText(date, 'date', 32),
      time: optionalText(time, 'time', 32),
      food: optionalText(food, 'food'),
      activity: optionalText(activity, 'activity'),
    };

    const binUrl = `https://api.jsonbin.io/v3/b/${encodeURIComponent(BIN_ID)}`;
    const getRes = await fetch(`${binUrl}/latest`, {
      headers: { 'X-Master-Key': API_KEY },
    });

    if (!getRes.ok) {
      return res.status(502).json({ error: 'Could not load response storage.' });
    }

    const getData = await getRes.json();
    const stored = getData.record?.responses;
    const existing = Array.isArray(stored) ? stored : [];
    existing.push(newEntry);

    const saveRes = await fetch(binUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY,
      },
      body: JSON.stringify({ responses: existing }),
    });

    if (!saveRes.ok) {
      return res.status(502).json({ error: 'Could not save the response.' });
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true });
  } catch (error) {
    const message = error instanceof SyntaxError
      ? 'Request body must be valid JSON.'
      : error.message === 'Invalid date value.' ||
        error.message === 'Invalid time value.' ||
        error.message === 'Invalid food value.' ||
        error.message === 'Invalid activity value.'
        ? error.message
        : 'Could not process the response.';

    return res.status(400).json({ error: message });
  }
}
