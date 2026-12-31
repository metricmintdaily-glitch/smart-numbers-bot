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
    series: 'MARKET EXPLAINER',
    defaultAccent: '#EA580C',
    urls: [
      'https://news.google.com/rss/search?q=(war+OR+oil+OR+crude+OR+Iran+OR+middle+east)+stock+market+gold+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/markets',
      'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
    ],
  },
  {
    name: 'Gold & Silver',
    series: 'COMMODITY CHECK',
    defaultAccent: '#D97706',
    urls: [
      'https://news.google.com/rss/search?q=(gold+rate+OR+silver+rate+OR+gold+price)+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/money',
      'https://economictimes.indiatimes.com/markets/commodities/rssfeeds/1808152121.cms',
    ],
  },
  {
    name: 'New AI Tools',
    series: 'AI PLAYBOOK',
    defaultAccent: '#2563EB',
    urls: [
      'https://news.google.com/rss/search?q=(OpenAI+OR+Gemini+OR+Claude+OR+"AI+tool")+launch+OR+update&hl=en-IN&gl=IN&ceid=IN:en',
      'https://feeds.feedburner.com/TechCrunch/',
      'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    ],
  },
  {
    name: 'Stocks & Economy',
    series: 'MARKET CLOSE',
    defaultAccent: '#059669',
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
        console.log(`Loaded ${collected.length} fresh stories from: ${url}`);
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

const prompt = `You are a creative Hinglish short-video writer for an Indian retail investor finance & tech Reel channel (IG: @metricmint.daily, YT: @metricmintdaily).
Today's date (IST): ${todayIST}.

Format: 2D Whiteboard + Character Duo dialogue between:
- "rohan": curious young Indian investor asking sharp, relatable questions
- "priya": calm, smart friend who explains using ONE simple everyday Indian analogy (like chai, kirana khaata, petrol tank, salary budget, EMI, Swiggy order)

CRITICAL — TWO NARRATION FIELDS PER SCENE:
1. "narration": Natural spoken HINGLISH in Roman letters ONLY (for on-screen captions). NO Devanagari here.
2. "spoken_narration": The EXACT same sentence word-for-word, written with **Devanagari script for Hindi words** and **English script for English/finance words, numbers, and brand names** so TTS pronounces Hinglish naturally.
   Example:
   - "narration": "Sensex 636 points gir gaya, lekin Nifty mein kya hua?"
   - "spoken_narration": "Sensex 636 points गिर गया, लेकिन Nifty में क्या हुआ?"
   - Keep the SAME word count between "narration" and "spoken_narration" so caption timing stays synced.
   - For outro handles in "spoken_narration", write "Metric Mint dot daily" and "Metric Mint daily".

TASK 1 — Pick the SINGLE best story scored on wallet_impact, surprise, debate, visual_potential, freshness.
Prefer stories with FINAL closing numbers and concrete drivers.

TASK 2 — Return ONLY valid JSON:
{
  "source_url": "exact link of chosen story",
  "category": "${pick.name}",
  "series_tag": "${pick.series}",
  "overall_direction": "down | up | neutral",
  "accent_color": "#DC2626 if down, #059669 if up, ${pick.defaultAccent} if neutral",
  "story_score": {
    "wallet_impact": 8,
    "surprise": 7,
    "debate": 8,
    "visual_potential": 9,
    "freshness": 9,
    "total": 41,
    "why_picked": "1 short sentence"
  },
  "visual_metaphor": "One simple everyday Indian metaphor used in the script (e.g. 'chai ki dukaan ka bill', 'kirana khaata', 'petrol tank budget')",
  "has_real_data": false,
  "title": "Catchy Hinglish YouTube Shorts title under 55 chars #Shorts",
  "caption": "2 crisp Hinglish lines + 5 relevant hashtags",
  "pinned_comment": "1 sharp Hinglish question asking viewers' opinion",
  "scenes": [
    {
      "id": "hook",
      "tab_label": "HOOK",
      "speaker": "rohan",
      "rohan_mood": "shocked",
      "priya_mood": "explaining",
      "kicker": "SHORT 2-WORD TAG",
      "headline": "Max 6 punchy words (do NOT repeat big_stat number)",
      "big_stat": "Exact sourced number (e.g. -636 PTS, ₹78,400, +2.4%) OR short 2-word signal",
      "subtext": "1 short line in Hinglish with the twist/contradiction",
      "analogy_line": "Short 4-6 word Indian analogy label",
      "chart_trend": "up | down | volatile | none",
      "narration": "Max 12 words in Romanized Hinglish. Rohan opens with the surprise/contradiction.",
      "spoken_narration": "Exact same sentence with Hindi words in Devanagari and English words in Latin."
    },
    {
      "id": "process",
      "tab_label": "SAMJHO",
      "speaker": "priya",
      "rohan_mood": "thinking",
      "priya_mood": "explaining",
      "kicker": "SIMPLE EXAMPLE",
      "headline": "Max 5 words",
      "steps": [
        { "code": "01", "label": "Analogy / Trigger", "detail": "Max 5 words in Hinglish" },
        { "code": "02", "label": "Real Driver", "detail": "Max 5 words sourced from report" },
        { "code": "03", "label": "Result", "detail": "Max 5 words sourced from report" }
      ],
      "narration": "22-28 words in Romanized Hinglish. Priya explains the real catalyst using the everyday Indian analogy.",
      "spoken_narration": "Exact same sentence with Hindi words in Devanagari and English words in Latin."
    },
    {
      "id": "impact",
      "tab_label": "ASAR",
      "speaker": "priya",
      "rohan_mood": "thinking",
      "priya_mood": "explaining",
      "kicker": "KIS PAR ASAR",
      "headline": "Max 5 words",
      "items": [
        { "asset": "Specific sector/index/group", "direction": "up | down | neutral", "move": "Exact % or pts if in source else ''", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific sector/index/group", "direction": "up | down | neutral", "move": "Exact % or pts if in source else ''", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" },
        { "asset": "Specific sector/index/group", "direction": "up | down | neutral", "move": "Exact % or pts if in source else ''", "tag": "GAINED | FELL | WATCH", "note": "Max 4 words" }
      ],
      "narration": "20-26 words in Romanized Hinglish covering who moved and why—do NOT repeat the exact hook stat again.",
      "spoken_narration": "Exact same sentence with Hindi words in Devanagari and English words in Latin."
    },
    {
      "id": "takeaway",
      "tab_label": "YAAD RAKHO",
      "speaker": "rohan",
      "rohan_mood": "happy",
      "priya_mood": "happy",
      "kicker": "AAJ KA POINT",
      "headline": "Max 5 words",
      "action_point": "1 clear factual thing to watch OR sharp Hinglish question (NO buy/sell/rebalance advice)",
      "part_two_hook": "IG @metricmint.daily • YT @metricmintdaily",
      "narration": "12-18 words in Romanized Hinglish wrapping up + asking the viewer question + 'Follow @metricmint.daily aur subscribe karo @metricmintdaily.'",
      "spoken_narration": "Exact same sentence with Hindi words in Devanagari, using 'Metric Mint dot daily' and 'Metric Mint daily'."
    }
  ]
}

STRICT RULES:
- ZERO invented numbers, percentages, prices, or dates. If not in the source snippet, leave "move": "" and "has_real_data": false.
- NO financial advice: never say "buy", "sell", "kharido", "becho", "rebalance", or "invest in".
- Avoid vague filler ("selling pressure", "global cues", "track institutional flows", "game-changer", "buckle up").
- Do NOT say "BSE Sensex" in narration—just say "Sensex".
- In the takeaway narration, ALWAYS name @metricmint.daily (Instagram) or @metricmintdaily (YouTube)—never end with just "like aur subscribe karo".
- Overall direction must match colour: #DC2626 (red) for falls, #059669 (green) for gains.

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
  data.accent_color = '#DC2626';
} else if (isGain && !isFall) {
  data.overall_direction = 'up';
  data.accent_color = '#059669';
} else {
  data.overall_direction = 'neutral';
  data.accent_color = pick.defaultAccent;
}

fs.mkdirSync('build', { recursive: true });
fs.writeFileSync('build/script.json', JSON.stringify(data, null, 2));

seen.push(data.source_url);
fs.writeFileSync(seenPath, JSON.stringify(seen.slice(-500), null, 2));

console.log('Hinglish Duo script ready:', data.title);
console.log('Hook (Caption):', hookScene?.narration);
console.log('Hook (Spoken): ', hookScene?.spoken_narration);