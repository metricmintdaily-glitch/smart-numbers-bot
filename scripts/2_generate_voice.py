import asyncio
import base64
import json
import os
import re
import subprocess
import urllib.error
import urllib.request
from datetime import datetime, timezone
import edge_tts

ELEVEN_API_KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
ELEVEN_MODEL_ID = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_flash_v2_5")
STATUS_PATH = "build/pipeline_status.json"

# Separate voice IDs per character
ELEVEN_VOICES = {
    "rohan": os.environ.get("ELEVENLABS_VOICE_ID", "JBFqnCBsd6RMkjVDRZzb").strip(),
    "priya": os.environ.get("ELEVENLABS_FEMALE_VOICE_ID", "EXAVITQu4vr4xnSDxMaL").strip(),
}

EDGE_VOICES = {
    "rohan": os.environ.get("TTS_MALE_VOICE", "en-IN-PrabhatNeural"),
    "priya": os.environ.get("TTS_FEMALE_VOICE", "en-IN-NeerjaNeural"),
}
FALLBACK_RATE = os.environ.get("TTS_RATE", "+10%")

SPOKEN_FIXES = {
    r"@metricmint\.daily": "Metric Mint dot daily",
    r"@metricmintdaily": "Metric Mint daily",
    r"\bkyu\b": "क्यूं",
    r"\bgir\b": "गिर",
    r"\brahe hain\b": "रहे हैं",
    r"\bmein\b": "में",
    r"\bgaadi\b": "गाड़ी",
    r"\bgaade\b": "गाड़ी",
    r"\bka\b": "का",
    r"\bki\b": "की",
    r"\bke\b": "के",
    r"\bpar\b": "पर",
    r"\bse\b": "से",
    r"\baur\b": "और",
    r"\bkhabren\b": "खबरें",
    r"\bkhabrein\b": "खबरें",
    r"\basar\b": "असर",
    r"\bdaalte hain\b": "डालते हैं",
    r"\bdarr\b": "डर",
    r"\bseedha\b": "सीधा",
    r"\bturant\b": "तुरंत",
    r"\bhil jata\b": "हिल जाता",
    r"\bhila deta\b": "हिला देता",
    r"\bbadhti\b": "बढ़ती",
    r"\bbadh raha\b": "बढ़ रहा",
    r"\bbadh rahi\b": "बढ़ रही",
    r"\bdekhkar\b": "देखकर",
    r"\bkyunki\b": "क्योंकि",
    r"\bkaro\b": "करो",
}


def save_status(step: str, entry: dict) -> None:
    current = {}
    if os.path.exists(STATUS_PATH):
        try:
            with open(STATUS_PATH, "r", encoding="utf-8") as f:
                current = json.load(f)
        except Exception:
            current = {}
    current[step] = {**entry, "updated_at": datetime.now(timezone.utc).isoformat()}
    os.makedirs("build", exist_ok=True)
    with open(STATUS_PATH, "w", encoding="utf-8") as f:
        json.dump(current, f, ensure_ascii=False, indent=2)


def to_spoken_text(text: str) -> str:
    spoken = text
    for pattern, repl in SPOKEN_FIXES.items():
        spoken = re.sub(pattern, repl, spoken, flags=re.IGNORECASE)
    return spoken


def get_duration(audio_path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", audio_path,
    ]).decode().strip()
    return float(out)


def detect_leading_silence(audio_path: str, threshold_db: int = -38) -> float:
    res = subprocess.run([
        "ffmpeg", "-i", audio_path,
        "-af", f"silencedetect=noise={threshold_db}dB:d=0.05",
        "-f", "null", "-",
    ], capture_output=True, text=True)
    match = re.search(
        r"silence_start:\s*0(?:\.0+)?\s*.*?silence_end:\s*([0-9.]+)",
        res.stderr,
        re.S,
    )
    if match:
        return min(float(match.group(1)), 0.35)
    return 0.0


def trim_and_polish(raw_path: str, clean_path: str, lead_trim: float) -> None:
    af_chain = (
        f"atrim=start={max(0.0, lead_trim - 0.02):.3f},asetpts=PTS-STARTPTS,"
        "areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.03,areverse,"
        "silenceremove=stop_periods=-1:stop_duration=0.22:stop_threshold=-38dB:stop_silence=0.18,"
        "highpass=f=85,acompressor=threshold=-16dB:ratio=3:attack=6:release=100,"
        "loudnorm=I=-14:TP=-1.0:LRA=7"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_path,
        "-af", af_chain,
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        clean_path,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def synth_elevenlabs(text: str, mp3_path: str, voice_id: str):
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps"
    payload = json.dumps({
        "text": text,
        "model_id": ELEVEN_MODEL_ID,
        "language_code": "hi",
        "voice_settings": {
            "stability": 0.48,
            "similarity_boost": 0.78,
            "style": 0.30,
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": ELEVEN_API_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        res = json.loads(resp.read().decode("utf-8"))

    with open(mp3_path, "wb") as f:
        f.write(base64.b64decode(res["audio_base64"]))

    align = res.get("alignment") or {}
    chars = align.get("characters", [])
    starts = align.get("character_start_times_seconds", [])
    ends = align.get("character_end_times_seconds", [])

    words = []
    cur = ""
    w_start = None
    w_end = 0.0
    for ch, st, en in zip(chars, starts, ends):
        if ch.isspace():
            if cur:
                words.append({"text": cur, "start": w_start, "end": w_end})
                cur = ""
                w_start = None
        else:
            if w_start is None:
                w_start = st
            cur += ch
            w_end = en
    if cur:
        words.append({"text": cur, "start": w_start, "end": w_end})

    return words


async def synth_edge_tts(text: str, mp3_path: str, voice: str, retries: int = 3):
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            communicate = edge_tts.Communicate(
                text, voice, rate=FALLBACK_RATE, boundary="WordBoundary"
            )
            words = []
            with open(mp3_path, "wb") as f:
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        start = chunk["offset"] / 10_000_000
                        dur = chunk["duration"] / 10_000_000
                        words.append({"text": chunk["text"], "start": start, "end": start + dur})
            if os.path.exists(mp3_path) and os.path.getsize(mp3_path) >= 1000:
                return words
            raise RuntimeError("Edge-TTS produced an empty audio file")
        except Exception as err:
            last_err = err
            print(f"Edge-TTS attempt {attempt}/{retries} failed: {err}")
            if attempt < retries:
                await asyncio.sleep(3 * attempt)
    raise last_err


def build_caption_chunks(display_text: str, words: list, offset: float, total_dur: float, lead_shift: float):
    display_tokens = display_text.split()
    if not words or len(display_tokens) != len(words):
        per_word = total_dur / max(len(display_tokens), 1)
        words = [
            {"text": tok, "start": i * per_word, "end": (i + 1) * per_word}
            for i, tok in enumerate(display_tokens)
        ]

    chunks = []
    group = []

    for idx, w in enumerate(words):
        tok_text = display_tokens[idx]
        s = max(0.0, w["start"] - lead_shift)
        e = max(s + 0.08, min(total_dur, w["end"] - lead_shift))
        group.append({"text": tok_text, "start": s, "end": e})

        ends_sentence = bool(re.search(r"[.?!,:;]$", tok_text))
        if len(group) >= 3 or ends_sentence:
            chunks.append({
                "text": " ".join(x["text"] for x in group),
                "start": round(offset + group[0]["start"], 2),
                "end": round(offset + group[-1]["end"], 2),
            })
            group = []

    if group:
        chunks.append({
            "text": " ".join(x["text"] for x in group),
            "start": round(offset + group[0]["start"], 2),
            "end": round(offset + group[-1]["end"], 2),
        })

    return chunks


async def render_all(data: dict, provider: str):
    concat_lines = []
    all_captions = []
    scene_timings = []
    cursor = 0.0

    for idx, scene in enumerate(data["scenes"]):
        speaker = "priya" if (scene.get("speaker") or "").lower() == "priya" else "rohan"
        if provider == "edge" and idx > 0:
            await asyncio.sleep(3.5)

        raw_path = f"build/parts/scene_{idx}_raw.mp3"
        clean_path = f"build/parts/scene_{idx}.mp3"
        display_text = scene["narration"].strip()
        raw_spoken = (scene.get("spoken_narration") or display_text).strip()
        spoken_text = to_spoken_text(raw_spoken)

        print(f"Scene {idx} ({scene['id']}) -> speaker={speaker} via {provider}")
        if provider == "elevenlabs":
            words = synth_elevenlabs(spoken_text, raw_path, ELEVEN_VOICES[speaker])
        else:
            words = await synth_edge_tts(spoken_text, raw_path, EDGE_VOICES[speaker])

        lead_trim = detect_leading_silence(raw_path)
        trim_and_polish(raw_path, clean_path, lead_trim)

        dur = get_duration(clean_path)
        lead_shift = max(0.0, lead_trim - 0.02)

        scene_timings.append((round(cursor, 2), round(cursor + dur, 2)))
        all_captions.extend(build_caption_chunks(display_text, words, cursor, dur, lead_shift))
        concat_lines.append(f"file 'parts/scene_{idx}.mp3'")
        cursor += dur

    return concat_lines, all_captions, scene_timings


async def main():
    with open("build/script.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    os.makedirs("build/parts", exist_ok=True)
    provider_used = None
    eleven_err = None

    if ELEVEN_API_KEY:
        try:
            print(f"Trying ElevenLabs ({ELEVEN_MODEL_ID}) rohan={ELEVEN_VOICES['rohan']} priya={ELEVEN_VOICES['priya']}")
            concat_lines, all_captions, scene_timings = await render_all(data, "elevenlabs")
            provider_used = f"elevenlabs:{ELEVEN_MODEL_ID}"
            save_status("voice", {"provider": provider_used, "status": "success"})
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", errors="ignore")[:300]
            eleven_err = f"HTTP {e.code}: {body}"
            print(f"ElevenLabs {eleven_err}")
        except Exception as e:
            eleven_err = str(e)
            print(f"ElevenLabs failed: {eleven_err}")
    else:
        eleven_err = "ELEVENLABS_API_KEY not set"

    if not provider_used:
        print("Falling back to edge-tts (Prabhat=Rohan, Neerja=Priya)...")
        try:
            concat_lines, all_captions, scene_timings = await render_all(data, "edge")
            provider_used = "edge-tts:duo"
            save_status("voice", {
                "provider": provider_used,
                "status": "fallback_used",
                "elevenlabs_error": eleven_err,
            })
        except Exception as edge_err:
            save_status("voice", {
                "provider": "none",
                "status": "failed",
                "elevenlabs_error": eleven_err,
                "edge_tts_error": str(edge_err),
            })
            raise

    for idx, (s, e) in enumerate(scene_timings):
        data["scenes"][idx]["start"] = s
        data["scenes"][idx]["end"] = e

    with open("build/concat.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(concat_lines))

    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", "build/concat.txt",
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        "build/voice.mp3",
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    final_dur = get_duration("build/voice.mp3")
    data["durationInSeconds"] = round(final_dur + 0.25, 2)
    data["captions"] = all_captions

    with open("build/script.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(
        f"Voice ready ({provider_used}): "
        f"{data['durationInSeconds']}s | {len(data['scenes'])} scenes | {len(all_captions)} captions"
    )


asyncio.run(main())