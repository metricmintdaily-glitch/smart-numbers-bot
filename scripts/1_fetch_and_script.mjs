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
    series: 'MARKET ALERT • PART 1',
    accent: '#EF4444',
    urls: [
      'https://news.google.com/rss/search?q=(war+OR+oil+OR+crude+OR+Iran+OR+middle+east)+stock+market+gold+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/markets',
      'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms',
    ],
  },
  {
    name: 'Gold & Silver',
    series: 'COMMODITY RADAR',
    accent: '#F59E0B',
    urls: [
      'https://news.google.com/rss/search?q=(gold+rate+OR+silver+rate+OR+gold+price)+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/money',
      'https://economictimes.indiatimes.com/markets/commodities/rssfeeds/1808152121.cms',
    ],
  },
  {
    name: 'New AI Tools',
    series: 'AI PLAYBOOK',
    accent: '#38BDF8',
    urls: [
      'https://news.google.com/rss/search?q=(OpenAI+OR+Gemini+OR+Claude+OR+"AI+tool")+launch+OR+update&hl=en-IN&gl=IN&ceid=IN:en',
      'https://feeds.feedburner.com/TechCrunch/',
      'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    ],
  },
  {
    name: 'Stocks & Economy',
    series: 'MONEY STORY • PART 1',
    accent: '#10B981',
    urls: [
      'https://news.google.com/rss/search?q=(Nifty+OR+Sensex+OR+RBI+OR+Fed+rate+OR+SIP+OR+rupee)+India&hl=en-IN&gl=IN&ceid=IN:en',
      'https://www.livemint.com/rss/markets',
      'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms',
    ],
  },
];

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
        const norm = normalizeTitle(item.title);
        if (!norm || titleSet.has(norm)) continue;
        titleSet.add(norm);
        collected.push({
          title: item.title.trim(),
          link: item.link.trim(),
          pubDate: item.pubDate || '',
          snippet: (item.contentSnippet || item.content || '').replace(/\s+/g, ' ').trim().slice(0, 320),
        });
      }
      if (collected.length >= 12) {
        console.log(`Loaded ${collected.length} fresh unique stories (latest from: ${url})`);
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
  throw new Error('No fresh stories found from any feed today.');
}

const todayIST = new Date().toLocaleDateString('en-IN', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
});

const prompt = `You are a senior short-video editor for an Indian retail investor finance & tech Reel channel (IG: @metricmint.daily, YT: @metricmintdaily).
Today's date (IST): ${todayIST}.

TASK 1 — SCORE & PICK THE BEST STORY
Evaluate the stories below and score the strongest candidates from 1 to 10 on:
1. wallet_impact: Does it directly affect an Indian viewer's money, EMI, SIP, taxes, bills, gold, salary, or daily costs?
2. surprise: Is there a counter-intuitive twist or specific tension?
3. debate: Will people argue or share an opinion in the comments?
4. visual_potential: Can we show one clear, physical real-world metaphor (not just generic trading screens)?
5. freshness: Is it timely and specific (not an old evergreen guide)?

Pick the SINGLE highest-scoring story. Prefer stories that name a real company, bank, regulator, or concrete event.

TASK 2 — WRITE THE SCRIPT JSON
Write like a sharp human creator talking to one smart friend in plain spoken English (natural Indian context, zero jargon, zero hype).

Return ONLY valid JSON matching this exact structure:
{
  "source_url": "exact link of chosen story",
  "category": "${pick.name}",
  "series_tag": "${pick.series}",
  "accent_color": "${pick.accent}",
  "story_score": {
    "wallet_impact": 8,
    "surprise": 7,
    "debate": 8,
    "visual_potential": 7,
    "freshness": 9,
    "total": 39,
    "why_picked": "1 short sentence explaining why this beats the other stories"
  },
  "visual_metaphor": "One simple physical metaphor for the whole Reel (e.g., 'water pipe pressure', 'seesaw', 'fuel tank gauge', 'locked vault')",
  "has_real_data": false,
  "real_data_points": [
    { "label": "exact metric name from source only", "value": "exact number/unit from source only" }
  ],
  "title": "Sharp YouTube Shorts title under 55 chars #Shorts",
  "caption": "2 crisp lines + 5 relevant hashtags",
  "pinned_comment": "1 sharp question asking viewers what they think",
  "scenes": [
    {
      "id": "hook",
      "kicker": "SHORT 2-3 WORD TAG",
      "headline": "Max 7 punchy words",
      "big_stat": "Exact number from source ONLY if present; otherwise a short 1-2 word signal like 'KEY SHIFT' or 'RATE WATCH'",
      "subtext": "One tight line saying why an Indian viewer should care",
      "chart_trend": "none",
      "bg_query": "2-4 word concrete real-world visual for this line (NOT 'stock market screen')",
      "narration": "STRICTLY under 9 words. Plain spoken English. Start with the tension or real name."
    },
    {
      "id": "process",
      "kicker": "HOW IT WORKS",
      "headline": "Max 6 words",
      "bg_query": "2-4 word distinct real-world visual showing movement or cause/effect",
      "steps": [
        { "code": "01", "label": "Cause", "detail": "Max 5 words" },
        { "code": "02", "label": "Effect", "detail": "Max 5 words" },
        { "code": "03", "label": "Result", "detail": "Max 5 words" }
      ],
      "narration": "20-26 words. Plain spoken cause-and-effect using only facts from the source."
    },
    {
      "id": "impact",
      "kicker": "WHO FEELS IT",
      "headline": "Max 6 words",
      "bg_query": "2-4 word distinct real-world visual matching the affected people/sector",
      "items": [
        { "asset": "Specific group or sector", "direction": "up | down | neutral", "strength": null, "tag": "HELPS | HURTS | WATCH", "note": "Max 4 words" },
        { "asset": "Specific group or sector", "direction": "up | down | neutral", "strength": null, "tag": "HELPS | HURTS | WATCH", "note": "Max 4 words" },
        { "asset": "Specific group or sector", "direction": "up | down | neutral", "strength": null, "tag": "HELPS | HURTS | WATCH", "note": "Max 4 words" }
      ],
      "narration": "20-26 words naming who benefits, who feels pressure, and why it matters."
    },
    {
      "id": "takeaway",
      "kicker": "WHAT TO WATCH",
      "headline": "Max 6 words",
      "bg_query": "2-4 word distinct real-world visual for the closing thought",
      "action_point": "1 clear factual thing to watch next (NO buy/sell/rebalance advice), under 12 words",
      "part_two_hook": "IG @metricmint.daily • YT @metricmintdaily",
      "narration": "12-16 words. One grounded closing thought and a quick reason to follow."
    }
  ]
}

STRICT RULES:
- ZERO invented numbers, percentages, prices, or dates. If the source snippet has NO number, set "has_real_data": false, "real_data_points": [], "chart_trend": "none", and every item's "strength": null.
- Only set "chart_trend" to "up", "down", or "volatile" when the source snippet explicitly mentions a real price/percentage/index move.
- NO financial advice: never say "buy", "sell", "rebalance", "invest in", "book profits", or "hedge your portfolio". Frame everything as "what to watch" or "how this works".
- Hook narration MUST be under 9 words.
- Every scene's "bg_query" MUST be visually different from the other 3 scenes and avoid cliché phrases like "stock market screen", "trading floor", or "glowing chart".
- Ban AI clichés: never use "staggering", "delve", "unlock", "game-changer", "navigating", "landscape", "crucial", or "buckle up".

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

// Safety guardrails: verify hook word count & ensure no fake strength values when has_real_data is false
const hookScene = data.scenes?.find((s) => s.id === 'hook');
if (hookScene) {
  const hookWords = (hookScene.narration || '').trim().split(/\s+/).filter(Boolean).length;
  console.log(`Hook word count: ${hookWords} ("${hookScene.narration}")`);
}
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
console.log('Score:', data.story_score);
console.log('Metaphor:', data.visual_metaphor, '| Real data:', data.has_real_data);