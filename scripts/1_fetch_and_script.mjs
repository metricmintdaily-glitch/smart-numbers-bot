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

const INTRADAY_BLOCKLIST =
  /\b(opening bell|early trade|pre-market|mid-day|midday|morning trade|intraday|live updates|opens higher|opens lower)\b/i;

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
            .slice(0, 480),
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
Score candidates from 1 to 10 on wallet_impact, surprise, debate, visual_potential, freshness.
Pick the SINGLE highest-scoring story with specific closing figures and clear reasons.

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
  "visual_metaphor": "Simple physical concept (no buildings/signboards)",
  "has_real_data": false,
  "title": "Sharp YouTube Shorts title under 55 chars #Shorts",
  "caption": "2 crisp lines + 5 relevant hashtags",
  "pinned_comment": "1 sharp question asking viewers what they think",
  "scenes": [
    {
      "id": "hook",
      "kicker": "2-3 WORD TAG",
      "headline": "Max 5 punchy words. Do NOT repeat the exact number from big_stat.",
      "big_stat": "Exact closing change ONLY (e.g. -636 PTS, +1.8%, ₹78,400)",
      "subtext": "Exact closing index level or key context (e.g. Nifty closed at 25,078.65)",
      "chart_trend": "up | down | volatile | none",
      "chart_points": [
        { "label": "Open/High/Close ONLY if exact values are in source", "value": 0 }
      ],
      "bg_query": "minimalist dark abstract wave texture blue and slate",
      "narration": "Max 10 words. Say 'Sensex' (never 'BSE Sensex'). Open with the sharpest verified fact."
    },
    {
      "id": "process",
      "kicker": "WHY IT MOVED",
      "headline": "Max 5 words",
      "bg_query": "abstract geometric glass light reflection dark background",
      "steps": [
        { "code": "01", "label": "Exact opening/reversal fact", "detail": "Max 6 words sourced from report (e.g. Started strong, then reversed)" },
        { "code": "02", "label": "Real catalyst", "detail": "Max 6 words naming the actual driver (rupee, yields, oil, policy, earnings)" },
        { "code": "03", "label": "Closing level", "detail": "Max 6 words with exact sourced close" }
      ],
      "narration": "20-26 words giving the REAL catalyst (e.g. rupee weakness, yields, policy) and accurate intraday direction. Do NOT repeat the hook stat verbatim."
    },
    {
      "id": "impact",
      "kicker": "SECTORS & INDICES",
      "headline": "Max 5 words",
      "bg_query": "subtle dark brushed metal minimalist gradient background",
      "items": [
        { "asset": "Specific index/sector (NOT repeating hook headline)", "direction": "up | down | neutral", "move": "Exact % or pts from source (e.g. -0.87%)", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific index/sector", "direction": "up | down | neutral", "move": "Exact % or pts from source", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific index/sector", "direction": "up | down | neutral", "move": "Exact % or pts from source", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" }
      ],
      "narration": "20-26 words highlighting sector moves (e.g. metals, financials, realty) or MidCap/SmallCap %—do NOT repeat the exact hook numbers twice."
    },
    {
      "id": "takeaway",
      "kicker": "YOUR TAKE",
      "headline": "Max 5 words",
      "bg_query": "calm ocean horizon twilight minimal dark gradient",
      "action_point": "Name ONE specific sourced level/event OR ask ONE sharp viewer question (never 'Key support levels ahead')",
      "part_two_hook": "IG @metricmint.daily • YT @metricmintdaily",
      "narration": "10-15 words ending with that specific question or sourced event + quick follow cue."
    }
  ]
}

STRICT RULES:
- ZERO invented numbers, dates, times, or levels. If a figure is not in the source snippet, omit it or leave "move": "" and "chart_points": [].
- ONLY populate "chart_points" if the source snippet contains at least 2 real numeric points (e.g. Open, High, Low, Close). Otherwise return "chart_points": [].
- Never write "Broader Market" as a vague row—use exact names like MidCap 100, SmallCap, Nifty Realty, Nifty Metal, etc. with their sourced % if available.
- Never write "opened weak" if the report says the index rallied/gained intraday before reversing.
- Do NOT say "BSE Sensex" in narration—say "Sensex" so TTS and captions stay crisp.
- Never repeat the exact big_stat number in headline AND again in impact narration.
- Ban vague lines: "Key support levels ahead", "institutional activity", "selling pressure", "global cues", "mixed cues", "buckle up", "game-changer".
- Match "overall_direction" accurately: red (#EF4444) for falls, green (#10B981) for gains.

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

// Enforce consistent direction -> colour mapping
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
} else if (isGain && !isFall) {
  data.overall_direction = 'up';
  data.accent_color = '#10B981';
} else {
  data.overall_direction = 'neutral';
  data.accent_color = pick.defaultAccent;
}

// Keep chart_points only if 2+ real numeric values exist
if (hookScene) {
  const validPts = (hookScene.chart_points || []).filter(
    (p) => p && typeof p.value === 'number' && !Number.isNaN(p.value) && p.label
  );
  hookScene.chart_points = validPts.length >= 2 ? validPts : [];
  if (hookScene.chart_points.length < 2) {
    hookScene.chart_trend = 'none';
  }
}

fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/script.json', JSON.stringify(data, null, 2));

seen.push(data.source_url);
fs.writeFileSync(seenPath, JSON.stringify(seen.slice(-500), null, 2));

console.log('Script ready:', data.title);
console.log('Direction:', data.overall_direction, '| Accent:', data.accent_color);
console.log('Hook:', hookScene?.narration, '| Chart points:', hookScene?.chart_points?.length || 0);
console.log('Score:', data.story_score);