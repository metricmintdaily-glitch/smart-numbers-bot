import 'dotenv/config';
import fs from 'fs';
import Parser from 'rss-parser';
import { GoogleGenAI } from '@google/genai';

const parser = new Parser({
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
  },
  timeout: 15000,
});

if (!process.env.GEMINI_API_KEY) {
  throw new Error('Missing GEMINI_API_KEY environment variable.');
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const TOPICS = [
  {
    name: 'Global Markets & War',
    series: 'MARKET ALERT',
    defaultAccent: '#F59E0B',
    urls: [
      'https://news.google.com/rss/search?q=(war+OR+oil+OR+crude+OR+Iran+OR+middle+east)+stock+market+gold+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/markets',
      'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
    ],
  },
  {
    name: 'Gold & Silver',
    series: 'COMMODITY RADAR',
    defaultAccent: '#F59E0B',
    urls: [
      'https://news.google.com/rss/search?q=(gold+rate+OR+silver+rate+OR+gold+price)+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/money',
      'https://economictimes.indiatimes.com/markets/commodities/rssfeeds/1808152121.cms',
    ],
  },
  {
    name: 'New AI Tools',
    series: 'AI PLAYBOOK',
    defaultAccent: '#38BDF8',
    urls: [
      'https://news.google.com/rss/search?q=(OpenAI+OR+Gemini+OR+Claude+OR+"AI+tool")+launch+OR+update&hl=en-IN&gl=IN&ceid=IN:en',
      'https://feeds.feedburner.com/TechCrunch/',
      'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    ],
  },
  {
    name: 'Stocks & Economy',
    series: 'MARKET CLOSE',
    defaultAccent: '#F59E0B',
    urls: [
      'https://news.google.com/rss/search?q=(Sensex+OR+Nifty)+(close+OR+closes+OR+ends+OR+settled)+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/markets',
      'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
    ],
  },
];

const INTRADAY_BLOCKLIST = /\b(opening bell|early trade|pre-market|mid-day|midday|morning trade|intraday|live updates|opens higher|opens lower)\b/i;

function normalizeTitle(str = '') {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

async function fetchFreshStories(urls, seen) {
  const seenSet = new Set(seen);
  const titleSet = new Set();
  const collected = [];

  for (const url of urls) {
    try {
      const feed = await parser.parseURL(url);
      for (const item of feed.items || []) {
        if (!item.link || !item.title || seenSet.has(item.link)) continue;
        // Skip provisional intraday/opening-bell stories
        if (INTRADAY_BLOCKLIST.test(item.title)) continue;
        const norm = normalizeTitle(item.title);
        if (!norm || titleSet.has(norm)) continue;
        titleSet.add(norm);
        collected.push({
          title: item.title.trim(),
          link: item.link.trim(),
          pubDate: item.pubDate || '',
          snippet: (item.contentSnippet || item.content || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 380),
        });
      }
      if (collected.length >= 12) {
        console.log(`Loaded ${collected.length} fresh final-report stories (latest from: ${url})`);
        return collected.slice(0, 18);
      }
    } catch (err) {
      console.log(`Feed failed (${err.message}), trying backup: ${url}`);
    }
  }

  return collected.slice(0, 18);
}

const pick = TOPICS[new Date().getDay() % TOPICS.length];
const seenPath = 'data/seen_topics.json';
const seen = fs.existsSync(seenPath) ? JSON.parse(fs.readFileSync(seenPath, 'utf8')) : [];
const fresh = await fetchFreshStories(pick.urls, seen);

if (!fresh.length) {
  throw new Error('No fresh post-close stories found from any feed today.');
}

const todayIST = new Date().toLocaleDateString('en-IN', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const prompt = `You are a senior short-video editor for an Indian retail investor finance & tech Reel channel (IG: @metricmint.daily, YT: @metricmintdaily).
Today's date (IST): ${todayIST}.

TASK 1 — SCORE & PICK THE BEST FINAL/VERIFIED STORY
Evaluate the stories below and score the strongest candidates from 1 to 10 on:
1. wallet_impact
2. surprise
3. debate
4. visual_potential
5. freshness

Pick the SINGLE highest-scoring story. Prefer stories with FINAL closing figures and specific company/index names over provisional updates.

TASK 2 — WRITE THE SCRIPT JSON
Return ONLY valid JSON:
{
  "source_url": "exact link of chosen story",
  "category": "${pick.name}",
  "series_tag": "${pick.series}",
  "overall_direction": "down | up | neutral",
  "accent_color": "#EF4444 if down, #10B981 if up, ${pick.defaultAccent} if neutral",
  "story_score": {
    "wallet_impact": 8,
    "surprise": 7,
    "debate": 8,
    "visual_potential": 7,
    "freshness": 9,
    "total": 39,
    "why_picked": "1 short sentence"
  },
  "visual_metaphor": "Simple concept matching the story (e.g. 'index chart', 'currency valve', 'gold bar scale', 'AI interface')",
  "has_real_data": false,
  "real_data_points": [
    { "label": "exact metric from source", "value": "exact number from source", "numeric": null }
  ],
  "title": "Sharp YouTube Shorts title under 55 chars #Shorts",
  "caption": "2 crisp lines + 5 relevant hashtags",
  "pinned_comment": "1 sharp question asking viewers what they think",
  "scenes": [
    {
      "id": "hook",
      "kicker": "2-3 WORD TAG",
      "headline": "Max 5 punchy words. DO NOT repeat big_stat number here.",
      "big_stat": "Sharpest verified number/fact (e.g. -311 PTS, -4.2%, ₹78,400) OR 2-word signal if no number",
      "subtext": "One specific sourced reason (NO 'selling pressure' or 'global cues')",
      "chart_trend": "up | down | volatile | none",
      "bg_query": "clean Indian financial district skyline or abstract geometric finance texture",
      "narration": "STRICTLY under 9 words. Open with the sharpest verified fact."
    },
    {
      "id": "process",
      "kicker": "WHY IT MOVED",
      "headline": "Max 5 words",
      "bg_query": "clean minimal dark glass architecture lines",
      "steps": [
        { "code": "01", "label": "Specific trigger", "detail": "Max 5 words, sourced fact" },
        { "code": "02", "label": "Market reaction", "detail": "Max 5 words, sourced fact" },
        { "code": "03", "label": "Final result", "detail": "Max 5 words, sourced fact" }
      ],
      "narration": "20-26 words giving ONE specific sourced reason for the move."
    },
    {
      "id": "impact",
      "kicker": "STOCK MOVERS",
      "headline": "Max 5 words",
      "bg_query": "clean dark minimal slate texture",
      "items": [
        { "asset": "Specific stock/sector", "direction": "up | down | neutral", "move": "exact % if in source else ''", "strength": null, "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific stock/sector", "direction": "up | down | neutral", "move": "exact % if in source else ''", "strength": null, "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific stock/sector", "direction": "up | down | neutral", "move": "exact % if in source else ''", "strength": null, "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" }
      ],
      "narration": "20-26 words naming each mover clearly with its sourced move."
    },
    {
      "id": "takeaway",
      "kicker": "WHAT TO WATCH",
      "headline": "Max 5 words",
      "bg_query": "clean sunrise over Mumbai sea link skyline",
      "action_point": "One specific upcoming event/data point to watch (NO buy/sell/rebalance advice, NO 'track institutional flows')",
      "part_two_hook": "IG @metricmint.daily • YT @metricmintdaily",
      "narration": "10-15 words. Grounded closing line + quick follow cue."
    }
  ]
}

STRICT RULES:
- Never invent numbers, percentages, stock names, or reasons. If a number is not in the source, leave "move": "" and "strength": null.
- Use "GAINED" for up, "FELL" for down, "WATCH" for neutral (never "HELPS" or "HURTS").
- Never use "PART 1" or "PART 2".
- Ban vague phrases: "selling pressure", "global cues", "track institutional flows", "mixed cues", "buckle up", "game-changer", "staggering", "delve".
- Do NOT repeat the exact number from "big_stat" inside "headline".
- Set "overall_direction" accurately: if the main index/stock fell, set "down" and "accent_color": "#EF4444".

Candidate stories:
${JSON.stringify(fresh)}`;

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

// Enforce consistent direction -> colour mapping (prevents green on a fall)
const dir = (data.overall_direction || '').toLowerCase();
const hookScene = data.scenes?.find((s) => s.id === 'hook');
const isFall =
  dir === 'down' ||
  hookScene?.chart_trend === 'down' ||
  /^\s*-\d|▼/.test(hookScene?.big_stat || '');
const isGain =
  dir === 'up' ||
  hookScene?.chart_trend === 'up' ||
  /^\s*\+\d|▲/.test(hookScene?.big_stat || '');

if (isFall && !isGain) {
  data.overall_direction = 'down';
  data.accent_color = '#EF4444';
  if (hookScene) hookScene.chart_trend = data.has_real_data ? 'down' : 'none';
} else if (isGain && !isFall) {
  data.overall_direction = 'up';
  data.accent_color = '#10B981';
  if (hookScene) hookScene.chart_trend = data.has_real_data ? 'up' : 'none';
} else {
  data.overall_direction = 'neutral';
  data.accent_color = pick.defaultAccent;
}

// Never leak fake numbers when has_real_data is false
if (!data.has_real_data) {
  data.real_data_points = [];
  if (hookScene) hookScene.chart_trend = 'none';
  const impactScene = data.scenes?.find((s) => s.id === 'impact');
  if (impactScene?.items) {
    impactScene.items = impactScene.items.map((item) => ({ ...item, strength: null }));
  }
}

fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/script.json', JSON.stringify(data, null, 2));

seen.push(data.source_url);
fs.writeFileSync(seenPath, JSON.stringify(seen.slice(-500), null, 2));

console.log('Script ready:', data.title);
console.log('Direction:', data.overall_direction, '| Accent:', data.accent_color);
console.log('Hook:', hookScene?.narration);
console.log('Score:', data.story_score);