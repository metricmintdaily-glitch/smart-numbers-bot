import fs from 'fs';
import Parser from 'rss-parser';
import { GoogleGenAI } from '@google/genai';

const parser = new Parser();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const FEEDS = [
  { name: 'Market Impact', accent: '#F59E0B', url: 'https://www.livemint.com/rss/markets' },
  { name: 'Global & Crude', accent: '#EF4444', url: 'https://www.livemint.com/rss/news' },
  { name: 'Money & Gold', accent: '#10B981', url: 'https://www.livemint.com/rss/money' },
  { name: 'Tech & AI', accent: '#38BDF8', url: 'https://feeds.feedburner.com/TechCrunch/' },
  { name: 'Business Story', accent: '#A855F7', url: 'https://www.livemint.com/rss/companies' },
];

const pick = FEEDS[new Date().getDay() % FEEDS.length];
const seen = JSON.parse(fs.readFileSync('data/seen_topics.json', 'utf8'));
const feed = await parser.parseURL(pick.url);
const fresh = feed.items.filter(i => i.link && !seen.includes(i.link)).slice(0, 12);

if (!fresh.length) throw new Error('No fresh stories found today.');

const prompt = `You are a sharp Indian finance & news reel director (like a crisp editorial explainer on Instagram Reels / YouTube Shorts).
Pick the single MOST viral, high-stakes story from the list below (prefer stories about war/geopolitics, crude oil, gold, stock market winners/losers, RBI, big tech moves, or major rupee shifts).

Break it into a tight **4-scene visual storyline** (~35–42 seconds total).
Write like a smart Indian creator talking to a friend—NO robotic words like "staggering", "delve", "unlock", "rightful owners", or "Did you know".

Return ONLY valid JSON:
{
  "source_url": "exact link of chosen story",
  "category": "${pick.name}",
  "accent_color": "${pick.accent}",
  "title": "YouTube Shorts title under 55 chars with #Shorts",
  "caption": "2 crisp lines + 5 targeted hashtags",
  "pinned_comment": "1 sharp debate question to spark comments",
  "scenes": [
    {
      "id": "hook",
      "kicker": "BREAKING SHIFT",
      "headline": "Max 7 punchy words",
      "big_stat": "One shocking number/label e.g. $92/bbl or -650 pts",
      "subtext": "Short context under 10 words",
      "narration": "15-20 words. Direct punchy hook. Start with the tension."
    },
    {
      "id": "context",
      "kicker": "WHAT HAPPENED",
      "headline": "Max 6 words",
      "points": [
        { "step": "01", "title": "Trigger", "detail": "Under 7 words" },
        { "step": "02", "title": "Chain Reaction", "detail": "Under 7 words" },
        { "step": "03", "title": "India Link", "detail": "Under 7 words" }
      ],
      "narration": "22-28 words explaining the cause-and-effect clearly."
    },
    {
      "id": "impact",
      "kicker": "WHO WINS & LOSES",
      "headline": "Market Impact",
      "items": [
        { "asset": "Crude Oil / Sector", "direction": "up", "tag": "▲ RISING", "note": "Max 5 words" },
        { "asset": "Gold / Safe Haven", "direction": "up", "tag": "▲ WATCH", "note": "Max 5 words" },
        { "asset": "Sectors / Nifty", "direction": "down", "tag": "▼ PRESSURE", "note": "Max 5 words" }
      ],
      "narration": "22-28 words naming what goes up, what drops, and why Indian investors care."
    },
    {
      "id": "takeaway",
      "kicker": "BOTTOM LINE",
      "headline": "Max 7 words",
      "action_point": "1 clear line under 12 words",
      "cta": "Follow @metricmint.in for daily market breakdowns",
      "narration": "14-18 words wrapping up cleanly with a quick CTA."
    }
  ]
}

Rules:
- Only state numbers present in the story snippet; if a price isn't in the snippet, use directional tags like "HIGH VOLATILITY" or "BULLISH" instead of inventing exact prices.
- direction must be "up", "down", or "neutral".

Stories:
${JSON.stringify(fresh.map(i => ({ title: i.title, link: i.link, snippet: (i.contentSnippet || '').slice(0, 300) })))}`;

let res;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    res = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    break;
  } catch (err) {
    if ((err.status === 503 || err.status === 429) && attempt < 3) {
      console.log(`Gemini busy (${err.status}). Retrying in ${attempt * 10}s...`);
      await new Promise((r) => setTimeout(r, attempt * 10000));
    } else {
      throw err;
    }
  }
}

const data = JSON.parse(res.text);
fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/script.json', JSON.stringify(data, null, 2));

seen.push(data.source_url);
fs.writeFileSync('data/seen_topics.json', JSON.stringify(seen.slice(-500), null, 2));
console.log('4-scene script generated:', data.title);
