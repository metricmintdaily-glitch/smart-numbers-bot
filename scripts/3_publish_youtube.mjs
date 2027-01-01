import fs from 'fs';
import { google } from 'googleapis';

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

const data = JSON.parse(fs.readFileSync('build/script.json', 'utf8'));
const oauth2 = new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET
);
oauth2.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });

const youtube = google.youtube({ version: 'v3', auth: oauth2 });

try {
  const res = await withRetry(
    () =>
      youtube.videos.insert({
        part: ['snippet', 'status'],
        requestBody: {
          snippet: {
            title: data.title,
            description: `${data.caption}\n\n${data.pinned_comment}`,
            categoryId: '27',
          },
          status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
        },
        media: { body: fs.createReadStream('build/output.mp4') },
      }),
    'YouTube upload',
    2,
    15000
  );

  const videoId = res.data.id;
  console.log('✅ YouTube uploaded:', videoId);

  let thumbnailStatus = 'skipped';
  if (fs.existsSync('build/thumbnail.jpg')) {
    try {
      await new Promise((r) => setTimeout(r, 5000));
      await withRetry(
        () =>
          youtube.thumbnails.set({
            videoId,
            media: {
              mimeType: 'image/jpeg',
              body: fs.createReadStream('build/thumbnail.jpg'),
            },
          }),
        'YouTube thumbnail',
        2,
        10000
      );
      thumbnailStatus = 'uploaded';
      console.log('✅ YouTube thumbnail uploaded:', videoId);
    } catch (err) {
      thumbnailStatus = `failed: ${err.message}`;
      console.warn('⚠️ YouTube thumbnail upload skipped:', err.message);
    }
  } else {
    console.warn('⚠️ build/thumbnail.jpg not found, skipping YouTube thumbnail');
  }

  updateStatus('youtube', { status: 'success', id: videoId, thumbnail: thumbnailStatus });
} catch (err) {
  console.error('❌ YouTube publish failed after 3 attempts:', err.message);
  updateStatus('youtube', { status: 'failed', error: err.message });
  process.exitCode = 1;
}