import fs from 'fs';
import Parser from 'rss-parser';
import { GoogleGenAI } from '@google/genai';

const parser = new Parser();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const TOPICS = [
  {
    name: 'Global Markets & War',
    series: 'MARKET ALERT • PART 1',
    accent: '#EF4444',
    url: 'https://news.google.com/rss/search?q=(war+OR+oil+OR+crude+OR+Iran+OR+middle+east)+stock+market+gold&hl=en-IN&gl=IN&ceid=IN:en',
  },
  {
    name: 'Gold & Silver',
    series: 'COMMODITY RADAR',
    accent: '#F59E0B',
    url: 'https://news.google.com/rss/search?q=(gold+rate+OR+silver+rate+OR+gold+price)+India+global&hl=en-IN&gl=IN&ceid=IN:en',
  },
  {
    name: 'New AI Tools',
    series: 'AI PLAYBOOK',
    accent: '#38BDF8',
    url: 'https://news.google.com/rss/search?q=(OpenAI+OR+Gemini+OR+Claude+OR+"AI+tool")+launch+OR+update&hl=en-IN&gl=IN&ceid=IN:en',
  },
  {
    name: 'Stocks & Economy',
    series: 'MONEY STORY • PART 1',
    accent: '#10B981',
    url: 'https://news.google.com/rss/search?q=(Nifty+OR+Sensex+OR+RBI+OR+Fed+rate)+impact+investors&hl=en-IN&gl=IN&ceid=IN:en',
  },
];

const pick = TOPICS[new Date().getDay() % TOPICS.length];
const seen = JSON.parse(fs.readFileSync('data/seen_topics.json', 'utf8'));
const feed = await parser.parseURL(pick.url);
const fresh = feed.items.filter(i => i.link && !seen.includes(i.link)).slice(0, 15);

if (!fresh.length) throw new Error('No fresh stories found today.');

const prompt = `You are a creative visual storyteller for a high-retention finance & tech infographic Reel channel.
Pick the single most urgent, debate-worthy, helpful story from the list below.
Think like a real editor explaining a chain reaction visually—NOT a generic AI summary.

Return ONLY valid JSON:
{
  "source_url": "exact link of chosen story",
  "category": "${pick.name}",
  "series_tag": "${pick.series}",
  "accent_color": "${pick.accent}",
  "title": "Sharp YouTube Shorts title under 55 chars #Shorts",
  "caption": "2 crisp lines + 5 hashtags",
  "pinned_comment": "1 sharp question asking viewer's opinion",
  "scenes": [
    {
      "id": "hook",
      "kicker": "WHAT CHANGED",
      "headline": "Max 7 punchy words",
      "big_stat": "Short metric/signal e.g. GOLD ▲ or +3.2% or OIL WATCH",
      "subtext": "One tight line explaining why it matters to you",
      "chart_trend": "up | down | volatile",
      "narration": "15-20 words. Open straight with the stake or surprise."
    },
    {
      "id": "process",
      "kicker": "THE CHAIN REACTION",
      "headline": "How It Plays Out",
      "steps": [
        { "code": "01", "label": "Trigger", "detail": "Max 5 words" },
        { "code": "02", "label": "Shift", "detail": "Max 5 words" },
        { "code": "03", "label": "Outcome", "detail": "Max 5 words" }
      ],
      "narration": "24-30 words tracing the exact step-by-step flow from cause to effect."
    },
    {
      "id": "impact",
      "kicker": "WHO MOVES",
      "headline": "Winners vs Losers",
      "items": [
        { "asset": "Name (e.g. Gold / Defence)", "direction": "up", "strength": 85, "tag": "BULLISH", "note": "Max 4 words" },
        { "asset": "Name (e.g. Oil / Airlines)", "direction": "down", "strength": 70, "tag": "PRESSURE", "note": "Max 4 words" },
        { "asset": "Name (e.g. Retail Investors)", "direction": "neutral", "strength": 55, "tag": "WATCH", "note": "Max 4 words" }
      ],
      "narration": "24-30 words naming what benefits, what takes a hit, and the practical takeaway."
    },
    {
      "id": "takeaway",
      "kicker": "YOUR NEXT MOVE",
      "headline": "Max 7 words",
      "action_point": "Practical 1-line insight for the viewer under 13 words",
      "part_two_hook": "Follow for Part 2 & daily breakdowns • @metricmint.in",
      "narration": "14-18 words giving one clear closing thought and a reason to follow."
    }
  ]
}

Rules:
- Use only facts supported by the story title/snippet. Do NOT invent fake prices or percentages; use directional labels like "SAFE HAVEN" or "HIGH RISK" if no exact number is given.
- strength is 30 to 95 for animated bar scaling.
- Write naturally—no words like "staggering", "delve", "unlock", or "game-changer".

Stories:
${JSON.stringify(fresh.map(i => ({ title: i.title, link: i.link, snippet: (i.contentSnippet || '').slice(0, 260) })))}`;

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
console.log('V3 script ready:', data.title);
