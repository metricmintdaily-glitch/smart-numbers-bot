import asyncio, json, subprocess, os, edge_tts

# More expressive Indian English voice (fallback to en-IN-PrabhatNeural if needed)
VOICE = "en-IN-NeerjaExpressiveNeural"
RATE = "+14%"

async def synth_scene(text, mp3_path):
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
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

def get_duration(mp3_path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", mp3_path
    ]).decode().strip()
    return float(out)

async def main():
    with open("build/script.json") as f:
        data = json.load(f)

    os.makedirs("build/parts", exist_ok=True)
    concat_lines = []
    all_captions = []
    cursor = 0.0
    gap = 0.08

    for idx, scene in enumerate(data["scenes"]):
        part_path = f"build/parts/scene_{idx}.mp3"
        try:
            words = await synth_scene(scene["narration"], part_path)
        except Exception as e:
            print(f"Expressive voice failed ({e}), falling back to en-IN-PrabhatNeural")
            globals()["VOICE"] = "en-IN-PrabhatNeural"
            words = await synth_scene(scene["narration"], part_path)

        dur = get_duration(part_path)
        scene["start"] = round(cursor, 2)
        scene["end"] = round(cursor + dur + gap, 2)

        # Fallback chunking if WordBoundary events are empty
        if not words:
            tokens = scene["narration"].split()
            per_word = dur / max(len(tokens), 1)
            for wi, tok in enumerate(tokens):
                words.append({"text": tok, "start": wi * per_word, "end": (wi + 1) * per_word})

        for i in range(0, len(words), 3):
            group = words[i:i + 3]
            all_captions.append({
                "text": " ".join(w["text"] for w in group),
                "start": round(cursor + group[0]["start"], 2),
                "end": round(cursor + group[-1]["end"], 2),
            })

        concat_lines.append(f"file 'parts/scene_{idx}.mp3'")
        cursor += dur

    with open("build/concat.txt", "w") as f:
        f.write("\n".join(concat_lines))

    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", "build/concat.txt", "-c", "copy", "build/voice.mp3"
    ], check=True)

    data["durationInSeconds"] = round(get_duration("build/voice.mp3") + 0.8, 2)
    data["captions"] = all_captions

    with open("build/script.json", "w") as f:
        json.dump(data, f, indent=2)

    print(f"Voice ready ({VOICE}): {data['durationInSeconds']}s | {len(data['scenes'])} scenes | {len(all_captions)} captions")

asyncio.run(main())
