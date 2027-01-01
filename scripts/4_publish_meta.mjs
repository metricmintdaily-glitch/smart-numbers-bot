import fs from 'fs';

const META_PAGE_TOKEN = process.env.META_PAGE_TOKEN;
const IG_USER_ID = process.env.IG_USER_ID;
const FB_PAGE_ID = process.env.FB_PAGE_ID || '1457140520825368';
const PUBLIC_VIDEO_URL = process.env.PUBLIC_VIDEO_URL;
const PUBLIC_THUMB_URL = process.env.PUBLIC_THUMB_URL;

const STATUS_FILE = 'build/publish_status.json';

function updateStatus(platform, entry) {
  let current = {};
  if (fs.existsSync(STATUS_FILE)) {
    try {
      current = JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8'));
    } catch {
      current = {};
    }
  }
  current[platform] = { ...entry, updated_at: new Date().toISOString() };
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync(STATUS_FILE, JSON.stringify(current, null, 2));
}

async function withRetry(fn, label, retries = 2, delayMs = 15000) {
  let lastErr;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      console.warn(`⚠️ ${label} attempt ${attempt}/${retries + 1} failed:`, err.message);
      if (attempt <= retries) {
        const wait = delayMs * attempt;
        console.log(`Waiting ${wait / 1000}s before retry...`);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }
  throw lastErr;
}

if (!META_PAGE_TOKEN || !IG_USER_ID || !FB_PAGE_ID || !PUBLIC_VIDEO_URL) {
  const msg = 'Missing META_PAGE_TOKEN, IG_USER_ID, FB_PAGE_ID, or PUBLIC_VIDEO_URL';
  updateStatus('instagram', { status: 'failed', error: msg });
  updateStatus('facebook', { status: 'failed', error: msg });
  throw new Error(msg);
}

const script = JSON.parse(fs.readFileSync('build/script.json', 'utf8'));
const cleanTitle = (script.title || 'Metric Mint Daily Update').replace(/#Shorts/gi, '').trim();
const baseCaption = (script.caption || cleanTitle).trim();
const pinnedQuestion = script.pinned_comment ? `\n\n💬 ${script.pinned_comment.trim()}` : '';
const sourceLine = script.source_url ? `\n\n📰 Source: ${script.source_url}` : '';

const igCaption = `${baseCaption}${pinnedQuestion}\n\nFollow @metricmint.daily for daily 30-sec Hinglish finance explainers.\n#metricmintdaily #personalfinanceindia #hindifinance`.trim();
const fbDescription = `${cleanTitle}\n\n${baseCaption}${pinnedQuestion}${sourceLine}\n\nFollow Metric Mint Daily for daily Hinglish finance & market updates.\n#MetricMintDaily #FinanceIndia #StockMarketIndia #Hinglish`.trim();

const BASE = 'https://graph.facebook.com/v27.0';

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
  const id = await withRetry(async () => {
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
    return json.id;
  }, 'Instagram Reels', 2, 15000);

  console.log('✅ Published to Instagram Reels! Media ID:', id);
  updateStatus('instagram', { status: 'success', id });
}

async function waitForFbVideoReady(videoId) {
  for (let i = 0; i < 12; i++) {
    const res = await fetch(
      `${BASE}/${videoId}?fields=status&access_token=${encodeURIComponent(META_PAGE_TOKEN)}`
    );
    const json = await res.json();
    const state = json?.status?.video_status;
    console.log(`FB video status (${i + 1}/12):`, state || json);
    if (state === 'ready') return;
    if (state === 'error') {
      throw new Error(`FB video processing error: ${JSON.stringify(json)}`);
    }
    await new Promise((r) => setTimeout(r, 8000));
  }
}

async function uploadFacebookThumbnail(videoId) {
  if (!fs.existsSync('build/thumbnail.jpg')) {
    console.warn('⚠️ build/thumbnail.jpg not found, skipping FB thumbnail');
    return 'skipped';
  }
  try {
    await waitForFbVideoReady(videoId);
    await withRetry(async () => {
      const form = new FormData();
      form.append('access_token', META_PAGE_TOKEN);
      form.append('is_preferred', 'true');
      const fileBytes = fs.readFileSync('build/thumbnail.jpg');
      form.append('source', new Blob([fileBytes], { type: 'image/jpeg' }), 'thumbnail.jpg');

      const res = await fetch(`${BASE}/${videoId}/thumbnails`, { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(JSON.stringify(json));
      }
    }, 'Facebook thumbnail', 2, 10000);

    console.log('✅ Facebook Page thumbnail uploaded for:', videoId);
    return 'uploaded';
  } catch (err) {
    console.warn('⚠️ Facebook thumbnail upload skipped:', err.message);
    return `failed: ${err.message}`;
  }
}

async function publishFacebookPageVideo() {
  console.log('--- Publishing to Facebook Page (Metric Mint Daily) ---');
  const videoId = await withRetry(async () => {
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
    return json.id;
  }, 'Facebook Page', 2, 15000);

  console.log('✅ Published to Facebook Page! Video ID:', videoId);
  const thumbnailStatus = await uploadFacebookThumbnail(videoId);
  updateStatus('facebook', { status: 'success', id: videoId, thumbnail: thumbnailStatus });
}

const results = await Promise.allSettled([publishIgReel(), publishFacebookPageVideo()]);

let failed = false;
if (results[0].status === 'rejected') {
  console.error('❌ Instagram error after 3 attempts:', results[0].reason?.message || results[0].reason);
  updateStatus('instagram', { status: 'failed', error: results[0].reason?.message || String(results[0].reason) });
  failed = true;
}
if (results[1].status === 'rejected') {
  console.error('❌ Facebook error after 3 attempts:', results[1].reason?.message || results[1].reason);
  updateStatus('facebook', { status: 'failed', error: results[1].reason?.message || String(results[1].reason) });
  failed = true;
}

if (failed) {
  process.exit(1);
}