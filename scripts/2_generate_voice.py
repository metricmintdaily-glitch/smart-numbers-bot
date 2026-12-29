import asyncio, json, subprocess, edge_tts

VOICE = "en-IN-PrabhatNeural"  # Change to "en-IN-NeerjaNeural" for female voice

async def main():
    with open("build/script.json") as f:
        data = json.load(f)

    communicate = edge_tts.Communicate(data["voiceover"], VOICE, rate="+10%")
    words = []

    with open("build/voice.mp3", "wb") as audio_file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 10_000_000
                dur = chunk["duration"] / 10_000_000
                words.append({"text": chunk["text"], "start": start, "end": start + dur})

    chunks = []
    for i in range(0, len(words), 4):
        group = words[i:i + 4]
        chunks.append({
            "text": " ".join(w["text"] for w in group),
            "start": group[0]["start"],
            "end": group[-1]["end"]
        })

    dur_out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", "build/voice.mp3"
    ]).decode().strip()

    data["durationInSeconds"] = round(float(dur_out) + 1.2, 2)
    data["captions"] = chunks

    with open("build/script.json", "w") as f:
        json.dump(data, f, indent=2)
    print(f"Voice ready: {data['durationInSeconds']}s, {len(chunks)} caption chunks")

asyncio.run(main())
