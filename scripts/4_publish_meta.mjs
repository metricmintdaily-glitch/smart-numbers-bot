import fs from 'fs';

const META_PAGE_TOKEN = process.env.META_PAGE_TOKEN;
const IG_USER_ID = process.env.IG_USER_ID;
const FB_PAGE_ID = process.env.FB_PAGE_ID || '1457140520825368';
const PUBLIC_VIDEO_URL = process.env.PUBLIC_VIDEO_URL;
const PUBLIC_THUMB_URL = process.env.PUBLIC_THUMB_URL;

if (!META_PAGE_TOKEN || !IG_USER_ID || !FB_PAGE_ID || !PUBLIC_VIDEO_URL) {
  throw new Error('Missing META_PAGE_TOKEN, IG_USER_ID, FB_PAGE_ID, or PUBLIC_VIDEO_URL');
}

const script = JSON.parse(fs.readFileSync('build/script.json', 'utf8'));
const cleanTitle = (script.title || 'Metric Mint Daily Update').replace(/#Shorts/gi, '').trim();
const baseCaption = (script.caption || cleanTitle).trim();
const pinnedQuestion = script.pinned_comment ? `\n\n💬 ${script.pinned_comment.trim()}` : '';
const sourceLine = script.source_url ? `\n\n📰 Source: ${script.source_url}` : '';

const igCaption = `${baseCaption}${pinnedQuestion}\n\nFollow @metricmint.daily for daily 30-sec Hinglish finance explainers.\n#metricmintdaily #personalfinanceindia #hindifinance`.trim();
const fbDescription = `${cleanTitle}\n\n${baseCaption}${pinnedQuestion}${sourceLine}\n\nFollow Metric Mint Daily for daily Hinglish finance & market updates.\n#MetricMintDaily #FinanceIndia #StockMarketIndia #Hinglish`.trim();

const BASE = 'https://graph.facebook.com/v27.0';

// --- 1) Publish to Instagram Reels (with cover_url thumbnail) ---
async function createIgReelContainer() {
  const params = new URLSearchParams({
    media_type: 'REELS',
    video_url: PUBLIC_VIDEO_URL,
    caption: igCaption,
    share_to_feed: 'true',
    access_token: META_PAGE_TOKEN,
  });
  if (PUBLIC_THUMB_URL) {
    params.set('cover_url', PUBLIC_THUMB_URL);
  }
  const res = await fetch(`${BASE}/${IG_USER_ID}/media`, { method: 'POST', body: params });
  const json = await res.json();
  if (!res.ok || !json.id) {
    throw new Error(`IG container creation failed: ${JSON.stringify(json)}`);
  }
  return json.id;
}

async function waitForIgReady(creationId) {
  for (let i = 0; i < 20; i++) {
    const res = await fetch(
      `${BASE}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(META_PAGE_TOKEN)}`
    );
    const json = await res.json();
    console.log(`IG processing status (${i + 1}/20):`, json.status_code || json);
    if (json.status_code === 'FINISHED') return;
    if (json.status_code === 'ERROR' || json.status_code === 'EXPIRED') {
      throw new Error(`IG video processing failed: ${JSON.stringify(json)}`);
    }
    await new Promise((r) => setTimeout(r, 8000));
  }
  throw new Error('Timed out waiting for Instagram to process the Reel.');
}

async function publishIgReel() {
  console.log('--- Publishing to Instagram Reels (@metricmint.daily) ---');
  const creationId = await createIgReelContainer();
  await waitForIgReady(creationId);
  const params = new URLSearchParams({
    creation_id: creationId,
    access_token: META_PAGE_TOKEN,
  });
  const res = await fetch(`${BASE}/${IG_USER_ID}/media_publish`, { method: 'POST', body: params });
  const json = await res.json();
  if (!res.ok || !json.id) {
    throw new Error(`IG publish failed: ${JSON.stringify(json)}`);
  }
  console.log('✅ Published to Instagram Reels! Media ID:', json.id);
}

// --- 2) Publish to Facebook Page + upload preferred thumbnail ---
async function uploadFacebookThumbnail(videoId) {
  if (!fs.existsSync('build/thumbnail.jpg')) return;
  try {
    const form = new FormData();
    form.append('access_token', META_PAGE_TOKEN);
    form.append('is_preferred', 'true');
    const fileBytes = fs.readFileSync('build/thumbnail.jpg');
    form.append('source', new Blob([fileBytes], { type: 'image/jpeg' }), 'thumbnail.jpg');

    const res = await fetch(`${BASE}/${videoId}/thumbnails`, { method: 'POST', body: form });
    const json = await res.json();
    if (!res.ok || !json.success) {
      console.warn('⚠️ Facebook thumbnail upload warning:', JSON.stringify(json));
    } else {
      console.log('✅ Facebook Page thumbnail uploaded for:', videoId);
    }
  } catch (err) {
    console.warn('⚠️ Facebook thumbnail upload skipped:', err.message);
  }
}

async function publishFacebookPageVideo() {
  console.log('--- Publishing to Facebook Page (Metric Mint Daily) ---');
  const params = new URLSearchParams({
    file_url: PUBLIC_VIDEO_URL,
    title: cleanTitle,
    description: fbDescription,
    access_token: META_PAGE_TOKEN,
  });
  const res = await fetch(`${BASE}/${FB_PAGE_ID}/videos`, { method: 'POST', body: params });
  const json = await res.json();
  if (!res.ok || !json.id) {
    throw new Error(`Facebook Page publish failed: ${JSON.stringify(json)}`);
  }
  console.log('✅ Published to Facebook Page! Video ID:', json.id);
  await uploadFacebookThumbnail(json.id);
}

const results = await Promise.allSettled([publishIgReel(), publishFacebookPageVideo()]);

let failed = false;
for (const r of results) {
  if (r.status === 'rejected') {
    console.error('❌ Publish error:', r.reason?.message || r.reason);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}