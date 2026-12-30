import asyncio
import json
import os
import re
import subprocess
import edge_tts

VOICE_CANDIDATES = [
    os.environ.get("TTS_VOICE", "en-IN-PrabhatNeural"),
    "en-IN-NeerjaNeural",
]
RATE = os.environ.get("TTS_RATE", "+12%")
PITCH = os.environ.get("TTS_PITCH", "+0Hz")

SPOKEN_REPLACEMENTS = {
    r"\bRBI\b": "R B I",
    r"\bBSE\b": "B S E",
    r"\bNSE\b": "N S E",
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
    display_tokens = display_text.split()
    if not words:
        per_word = total_dur / max(len(display_tokens), 1)
        words = [
            {"text": tok, "start": i * per_word, "end": (i + 1) * per_word}
            for i, tok in enumerate(display_tokens)
        ]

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


async def render_all_scenes_with_voice(data, voice: str):
    """Renders ALL scenes with one consistent voice so it never switches mid-video."""
    concat_lines = []
    all_captions = []
    scene_timings = []
    cursor = 0.0

    for idx, scene in enumerate(data["scenes"]):
        if idx > 0:
            # Short spacing to avoid Edge TTS rate-limiting (close code 1006)
            await asyncio.sleep(4.0)

        raw_path = f"build/parts/scene_{idx}_raw.mp3"
        clean_path = f"build/parts/scene_{idx}.mp3"
        display_text = scene["narration"].strip()
        spoken_text = to_spoken_text(display_text)

        words = None
        for attempt in range(4):
            try:
                words = await synth_scene(spoken_text, raw_path, voice)
                break
            except Exception as e:
                wait_s = 3.0 * (attempt + 1)
                print(f"[{voice}] scene {idx} attempt {attempt + 1} failed ({e}); retrying in {wait_s:.0f}s")
                await asyncio.sleep(wait_s)

        if words is None:
            raise RuntimeError(f"TTS failed on scene {idx} with {voice}")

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
    used_voice = None
    last_err = None

    for voice in VOICE_CANDIDATES:
        try:
            print(f"Synthesizing all scenes with consistent voice: {voice}")
            concat_lines, all_captions, scene_timings = await render_all_scenes_with_voice(data, voice)
            used_voice = voice
            break
        except Exception as e:
            last_err = e
            print(f"Voice {voice} blocked/failed ({e}). Trying next voice for the ENTIRE video...")
            await asyncio.sleep(5.0)

    if not used_voice:
        raise RuntimeError(f"All TTS voices failed. Last error: {last_err}")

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
        json.dump(data, f, indent=2)

    print(
        f"Voice ready ({used_voice}, rate={RATE}): "
        f"{data['durationInSeconds']}s | {len(data['scenes'])} scenes | {len(all_captions)} captions"
    )


asyncio.run(main())