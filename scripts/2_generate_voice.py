import asyncio
import json
import os
import re
import subprocess
import edge_tts

# Cleaner default voice for finance/tech Reels (override anytime via TTS_VOICE env var)
VOICE = os.environ.get("TTS_VOICE", "en-IN-PrabhatNeural")
FALLBACK_VOICE = "en-IN-NeerjaNeural"
RATE = os.environ.get("TTS_RATE", "+10%")
PITCH = os.environ.get("TTS_PITCH", "+0Hz")

# Spoken-only fixes so TTS pronounces tricky words right while captions keep original spelling
SPOKEN_REPLACEMENTS = {
    r"\boil\b": "oyl",
    r"\bRBI\b": "R B I",
    r"\bSIP\b": "S I P",
    r"\bEMI\b": "E M I",
    r"\bFOMC\b": "F O M C",
    r"\bCPI\b": "C P I",
    r"\bGDP\b": "G D P",
}


def to_spoken_text(text: str) -> str:
    spoken = text
    for pattern, repl in SPOKEN_REPLACEMENTS.items():
        spoken = re.sub(pattern, repl, spoken, flags=re.IGNORECASE)
    return spoken


def get_duration(audio_path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", audio_path,
    ]).decode().strip()
    return float(out)


def detect_leading_silence(audio_path: str, threshold_db: int = -38) -> float:
    """Returns leading silence in seconds (capped safely so we never clip speech)."""
    res = subprocess.run([
        "ffmpeg", "-i", audio_path,
        "-af", f"silencedetect=noise={threshold_db}dB:d=0.05",
        "-f", "null", "-",
    ], capture_output=True, text=True)
    match = re.search(r"silence_start:\s*0(?:\.0+)?\s*.*?silence_end:\s*([0-9.]+)", res.stderr, re.S)
    if match:
        return min(float(match.group(1)), 0.35)
    return 0.0


def trim_and_polish(raw_path: str, clean_path: str, lead_trim: float) -> None:
    """Trim dead lead/tail silence without shifting captions unexpectedly, and add crisp voice polish."""
    af_chain = (
        f"atrim=start={max(0.0, lead_trim - 0.03):.3f},asetpts=PTS-STARTPTS,"
        "areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.04,areverse,"
        "highpass=f=85,acompressor=threshold=-18dB:ratio=3:attack=8:release=120,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", raw_path,
        "-af", af_chain,
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        clean_path,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


async def synth_scene(text: str, mp3_path: str, voice: str):
    communicate = edge_tts.Communicate(
        text, voice, rate=RATE, pitch=PITCH, boundary="WordBoundary"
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
    return words


def build_caption_chunks(display_text: str, words: list, offset: float, total_dur: float, lead_shift: float):
    """Groups up to 3 words at a time, breaking cleanly at sentence punctuation."""
    display_tokens = display_text.split()
    if not words:
        per_word = total_dur / max(len(display_tokens), 1)
        words = [
            {"text": tok, "start": i * per_word, "end": (i + 1) * per_word}
            for i, tok in enumerate(display_tokens)
        ]

    # Map original display spelling/punctuation back onto TTS word timings when counts match
    use_display = len(display_tokens) == len(words)
    chunks = []
    group = []

    for idx, w in enumerate(words):
        tok_text = display_tokens[idx] if use_display else w["text"]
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


async def main():
    with open("build/script.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    os.makedirs("build/parts", exist_ok=True)
    concat_lines = []
    all_captions = []
    cursor = 0.0
    active_voice = VOICE

    for idx, scene in enumerate(data["scenes"]):
        raw_path = f"build/parts/scene_{idx}_raw.mp3"
        clean_path = f"build/parts/scene_{idx}.mp3"
        display_text = scene["narration"].strip()
        spoken_text = to_spoken_text(display_text)

        try:
            words = await synth_scene(spoken_text, raw_path, active_voice)
        except Exception as e:
            print(f"Voice '{active_voice}' failed ({e}), falling back to {FALLBACK_VOICE}")
            active_voice = FALLBACK_VOICE
            words = await synth_scene(spoken_text, raw_path, active_voice)

        lead_trim = detect_leading_silence(raw_path)
        trim_and_polish(raw_path, clean_path, lead_trim)

        dur = get_duration(clean_path)
        lead_shift = max(0.0, lead_trim - 0.03)

        scene["start"] = round(cursor, 2)
        scene["end"] = round(cursor + dur, 2)

        scene_caps = build_caption_chunks(display_text, words, cursor, dur, lead_shift)
        all_captions.extend(scene_caps)

        concat_lines.append(f"file 'parts/scene_{idx}.mp3'")
        cursor += dur

    with open("build/concat.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(concat_lines))

    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", "build/concat.txt",
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        "build/voice.mp3",
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    final_dur = get_duration("build/voice.mp3")
    data["durationInSeconds"] = round(final_dur + 0.35, 2)
    data["captions"] = all_captions

    with open("build/script.json", "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

    print(
        f"Voice ready ({active_voice}, rate={RATE}): "
        f"{data['durationInSeconds']}s | {len(data['scenes'])} scenes | {len(all_captions)} captions"
    )


asyncio.run(main())