import fs from 'fs';
import Parser from 'rss-parser';
import { GoogleGenAI } from '@google/genai';

const parser = new Parser();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const PILLARS = {
  0: { name: 'Viral Numbers', accent: '#F59E0B', feed: 'https://feeds.feedburner.com/TechCrunch/' },
  1: { name: 'AI & Tech Tools', accent: '#38BDF8', feed: 'https://news.ycombinator.com/rss' },
  2: { name: 'Personal Finance', accent: '#10B981', feed: 'https://www.livemint.com/rss/money' },
  3: { name: 'Business Breakdown', accent: '#A855F7', feed: 'https://www.livemint.com/rss/companies' },
  4: { name: 'Tech Careers', accent: '#3B82F6', feed: 'https://news.ycombinator.com/rss' },
  5: { name: 'Auto & Real Estate', accent: '#F97316', feed: 'https://www.livemint.com/rss/money' },
  6: { name: 'Startups & Global', accent: '#EC4899', feed: 'https://feeds.feedburner.com/TechCrunch/' },
};

const pillar = PILLARS[new Date().getDay()];
const seen = JSON.parse(fs.readFileSync('data/seen_topics.json', 'utf8'));
const feed = await parser.parseURL(pillar.feed);
const fresh = feed.items.filter(i => i.link && !seen.includes(i.link)).slice(0, 10);

if (!fresh.length) throw new Error('No fresh topics found today.');

const prompt = `You are a viral short-form video producer for an Indian English tech & finance page.
Today's pillar: "${pillar.name}".
Pick the single most shareable, number-driven story from the list below and turn it into a tight 35-40 second infographic Reel script.

Return ONLY valid JSON matching this schema:
{
  "source_url": "exact link of chosen story",
  "category": "${pillar.name}",
  "accent_color": "${pillar.accent}",
  "title": "YouTube Shorts title under 55 chars with #Shorts",
  "hook": "Punchy headline under 8 words for the top card",
  "subhook": "1 short clarifying line under 12 words",
  "visual_type": "bar_chart | vs_comparison | stat_counter | timeline",
  "headline_stat": "One big eye-catching stat like ₹12,400 Cr or 3.4x",
  "data_points": [
    { "label": "Max 3 words", "value": 85, "display": "85%" }
  ],
  "takeaway": "One crisp closing lesson under 12 words",
  "voiceover": "80-95 words, natural conversational Indian English, strong opening hook, ends with a quick CTA to follow",
  "caption": "2 punchy lines + 5 targeted hashtags",
  "pinned_comment": "1 short question to spark comments"
}

Rules:
- Provide 3 or 4 items in data_points.
- value must be a relative number from 10 to 100 for bar scaling.
- Only use numbers supported by the snippet; do not invent fake financial figures.

Stories:
${JSON.stringify(fresh.map(i => ({ title: i.title, link: i.link, snippet: (i.contentSnippet || '').slice(0, 260) })))}`;

const res = await ai.models.generateContent({
  model: 'gemini-3.5-flash-lite',
  contents: prompt,
  config: { responseMimeType: 'application/json' },
});

const data = JSON.parse(res.text);
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/script.json', JSON.stringify(data, null, 2));

seen.push(data.source_url);
fs.writeFileSync('data/seen_topics.json', JSON.stringify(seen.slice(-500), null, 2));
console.log('Script generated:', data.title);
