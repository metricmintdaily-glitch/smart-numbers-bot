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

// Uses Cloudflare's free-tier Flux Schnell model for crisp editorial visuals
const ENDPOINT = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`;

for (let i = 0; i < data.scenes.length; i++) {
  const scene = data.scenes[i];
  const baseQuery = scene.bg_query || 'global financial market trading screens';
  const prompt = `${baseQuery}, cinematic editorial news photography, moody dark blue and amber lighting, ultra sharp, depth of field, vertical framing, no text, no logos, no watermarks`;

  console.log(`Generating scene ${i} visual: "${baseQuery}"`);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt, steps: 4 }),
  });

  if (!res.ok) {
    console.log(`Scene ${i} image failed (${res.status}), falling back to gradient`);
    scene.bg_image = null;
    continue;
  }

  const json = await res.json();
  const base64 = json?.result?.image;
  if (!base64) {
    scene.bg_image = null;
    continue;
  }

  const filename = `bg_${i}.png`;
  fs.writeFileSync(path.join(outDir, filename), Buffer.from(base64, 'base64'));
  scene.bg_image = filename;
}

fs.writeFileSync(scriptPath, JSON.stringify(data, null, 2));
console.log('All custom scene visuals saved to remotion/public/');