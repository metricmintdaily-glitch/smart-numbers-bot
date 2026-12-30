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
  'minimalist aerial view of Mumbai coastline and glass towers at dusk',
  'abstract dark architectural concrete and glass geometry with soft light',
  'subtle dark slate minimalist geometric background texture',
  'clean sunrise view over calm Arabian Sea horizon from Mumbai',
];

async function generateImageOnce(prompt, timeoutMs = 45000) {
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
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function generateWithRetry(prompt) {
  const first = await generateImageOnce(prompt);
  if (first) return first;
  await new Promise((r) => setTimeout(r, 2000));
  return generateImageOnce(prompt);
}

for (let i = 0; i < data.scenes.length; i++) {
  const scene = data.scenes[i];
  const rawQuery = (scene.bg_query || '').trim();
  const isRisky = /sign|board|street|booth|exchange|neon|storefront|screen|chart|chain|weight|chinese|text|logo/i.test(rawQuery);
  const query = rawQuery && !isRisky ? rawQuery : FALLBACK_QUERIES[i % FALLBACK_QUERIES.length];

  const prompt = `${query}, minimal clean editorial photography, moody dark dusk tone, vertical 9:16 composition, strictly no text, no signboards, no neon, no foreign streets, no letters, no numbers, no logos, no chains, no watermarks`;

  console.log(`Scene ${i} (${scene.id}) visual: "${query}"`);
  const base64 = await generateWithRetry(prompt);

  if (!base64) {
    scene.bg_image = null;
    continue;
  }

  const filename = `bg_${i}.png`;
  fs.writeFileSync(path.join(outDir, filename), Buffer.from(base64, 'base64'));
  scene.bg_image = filename;
}

fs.writeFileSync(scriptPath, JSON.stringify(data, null, 2));
console.log('B-roll complete.');