import fs from 'fs';

const data = JSON.parse(fs.readFileSync('build/script.json', 'utf8'));
const TOKEN = process.env.META_PAGE_TOKEN;
const IG_ID = process.env.IG_USER_ID;
const VIDEO_URL = process.env.PUBLIC_VIDEO_URL;

const post = async (url, params) => {
  const res = await fetch(url, { method: 'POST', body: new URLSearchParams(params) });
  const json = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
};

const container = await post(`https://graph.facebook.com/v21.0/${IG_ID}/media`, {
  media_type: 'REELS',
  video_url: VIDEO_URL,
  caption: data.caption,
  access_token: TOKEN,
});

let status = '';
for (let i = 0; i < 15; i++) {
  await new Promise((r) => setTimeout(r, 8000));
  const statusRes = await fetch(
    `https://graph.facebook.com/v21.0/${container.id}?fields=status_code&access_token=${TOKEN}`
  );
  const json = await statusRes.json();
  status = json.status_code;
  if (status === 'FINISHED') break;
  if (status === 'ERROR') throw new Error('IG video processing failed');
}

if (status !== 'FINISHED') {
  throw new Error(`IG video processing timed out with status: ${status}`);
}

const published = await post(`https://graph.facebook.com/v21.0/${IG_ID}/media_publish`, {
  creation_id: container.id,
  access_token: TOKEN,
});
console.log('Instagram Reel published:', published.id);
