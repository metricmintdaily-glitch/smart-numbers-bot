import json
import subprocess


def main():
    with open("build/script.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    dur = float(data.get("durationInSeconds", 30.0))
    voice_in = "build/voice.mp3"
    bgm_path = "build/bgm.wav"
    mixed_out = "build/voice_mixed.mp3"

    # Generate a subtle, royalty-free ambient corporate pulse bed (no copyrighted samples)
    bgm_expr = (
        "0.04*sin(2*PI*55*t)*(0.6+0.4*sin(2*PI*0.5*t))+"
        "0.025*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*1.0*t))+"
        "0.015*sin(2*PI*165*t)"
    )
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "lavfi",
        "-i", f"aevalsrc='{bgm_expr}':s=44100:d={dur:.2f}",
        "-af", f"lowpass=f=320,afade=t=in:st=0:d=0.6,afade=t=out:st={max(0.0, dur - 1.0):.2f}:d=1.0",
        bgm_path,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Mix voice (100% level) + soft ambient bed (ducked gently beneath speech)
    subprocess.run([
        "ffmpeg", "-y",
        "-i", voice_in,
        "-i", bgm_path,
        "-filter_complex",
        "[0:a]volume=1.0[v];[1:a]volume=0.35[b];[v][b]amix=inputs=2:duration=first:dropout_transition=0.2[out]",
        "-map", "[out]",
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        mixed_out,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    print(f"Audio mixed successfully -> {mixed_out} ({dur:.2f}s)")


if __name__ == "__main__":
    main()