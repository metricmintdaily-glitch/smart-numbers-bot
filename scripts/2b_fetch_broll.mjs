import fs from 'fs';
import path from 'path';

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
if (!ACCOUNT_ID || !API_TOKEN) {
  throw new Error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
}

const scriptPath = 'build/script.json';
const data = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const outDir = 'remotion/public';
fs.mkdirSync(outDir, { recursive: true });

const ENDPOINT = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
const FALLBACK_QUERIES = [
  'aerial view of Indian city skyline at dusk',
  'industrial cargo port and shipping containers',
  'modern retail bank architecture glass facade',
  'minimalist office desk with warm morning light',
];

async function generateImage(prompt, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, steps: 4 }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.result?.image || null;
  } catch (err) {
    console.log(`Image request failed/timed out: ${err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

for (let i = 0; i < data.scenes.length; i++) {
  const scene = data.scenes[i];
  const rawQuery = (scene.bg_query || '').trim();
  const query = rawQuery && !/stock market|trading floor|chart/i.test(rawQuery)
    ? rawQuery
    : FALLBACK_QUERIES[i % FALLBACK_QUERIES.length];

  const prompt = `${query}, documentary editorial photography, natural cinematic lighting, shallow depth of field bokeh background, vertical 9:16 composition, realistic textures, strictly no text, no letters, no numbers, no logos, no screens, no watermarks`;

  console.log(`Scene ${i} (${scene.id}) visual: "${query}"`);
  const base64 = await generateImage(prompt);

  if (!base64) {
    console.log(`Scene ${i} skipped (using clean gradient fallback)`);
    scene.bg_image = null;
    continue;
  }

  const filename = `bg_${i}.png`;
  fs.writeFileSync(path.join(outDir, filename), Buffer.from(base64, 'base64'));
  scene.bg_image = filename;
}

fs.writeFileSync(scriptPath, JSON.stringify(data, null, 2));
console.log('B-roll complete.');