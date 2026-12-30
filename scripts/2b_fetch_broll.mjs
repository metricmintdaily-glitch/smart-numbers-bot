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
const SAFE_BACKGROUNDS = [
  'minimalist abstract dark navy and crimson flowing glass waves with soft studio light',
  'smooth dark slate architectural curves with warm subtle rim lighting',
  'abstract brushed dark titanium surface with gentle diagonal light rays',
  'calm twilight ocean horizon silhouette with deep indigo and amber sky gradient',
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
  // Use clean abstract/landscape textures so Flux never invents gibberish building signs
  const query = SAFE_BACKGROUNDS[i % SAFE_BACKGROUNDS.length];
  const prompt = `${query}, vertical 9:16 editorial background, high contrast, crisp studio lighting, strictly zero text, no buildings, no streets, no signboards, no logos, no letters, no numbers, no people, no screens`;

  console.log(`Scene ${i} (${scene.id}) bg: "${query}"`);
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