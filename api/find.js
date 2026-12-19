// Vercel serverless function: keeps your Anthropic API key on the server.
// Set ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables.
const MODEL = process.env.TIPWORD_MODEL || 'claude-haiku-5-5';

const prompt = clue => `You are a reverse dictionary. Someone is trying to remember a word or short phrase. Their description:
"""${clue}"""

Reply with ONLY JSON (no prose, no code fences) in exactly this shape:
{"best":{"word":"","pos":"noun|verb|adjective|adverb|phrase|idiom","meaning":"plain definition, at most 14 words","why":"one short, warm line linking it to their description, at most 16 words, lowercase"},"more":[{"word":"","pos":"","meaning":"at most 12 words"}]}
Give 7 items in "more", most likely first. Prefer real, commonly used English words; include set phrases or industry jargon when that's what people actually say. Never repeat the best word. If the description is a single word, give close synonyms and neighbours instead.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'missing ANTHROPIC_API_KEY' });
  const clue = String(req.body?.clue || '').trim().slice(0, 300);
  if (!clue) return res.status(400).json({ error: 'empty clue' });
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 700, messages: [{ role: 'user', content: prompt(clue) }] })
    });
    if (!r.ok) return res.status(502).json({ error: 'claude error', status: r.status });
    const data = await r.json();
    const text = (data.content || []).map(c => c.text || '').join('').replace(/^\s*```(json)?|```\s*$/g, '');
    const v = JSON.parse(text);
    if (!v?.best?.word) throw new Error('no word');
    res.setHeader('Cache-Control', 's-maxage=86400');
    return res.status(200).json({ best: v.best, more: (Array.isArray(v.more) ? v.more : []).filter(m => m && m.word).slice(0, 7) });
  } catch (e) {
    return res.status(502).json({ error: 'could not read answer' });
  }
}
