import fs from 'fs';
import { google } from 'googleapis';

const data = JSON.parse(fs.readFileSync('build/script.json', 'utf8'));
const oauth2 = new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET
);
oauth2.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });

const youtube = google.youtube({ version: 'v3', auth: oauth2 });
const res = await youtube.videos.insert({
  part: ['snippet', 'status'],
  requestBody: {
    snippet: {
      title: data.title,
      description: `${data.caption}\n\n${data.pinned_comment}`,
      categoryId: '28',
    },
    status: { privacyStatus: 'public', selfDeclaredMadeForKids: false },
  },
  media: { body: fs.createReadStream('build/output.mp4') },
});
console.log('YouTube uploaded:', res.data.id);
