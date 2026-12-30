import json
import subprocess


def main():
    with open("build/script.json", "r", encoding="utf-8") as f:
        data = json.load(f)

    dur = float(data.get("durationInSeconds", 30.0))
    voice_in = "build/voice.mp3"
    bgm_path = "build/bgm.wav"
    mixed_out = "build/voice_mixed.mp3"

    # Subtle royalty-free ambient bed
    bgm_expr = (
        "0.05*sin(2*PI*55*t)*(0.65+0.35*sin(2*PI*0.5*t))+"
        "0.03*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*1.0*t))+"
        "0.018*sin(2*PI*165*t)"
    )
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "lavfi",
        "-i", f"aevalsrc='{bgm_expr}':s=44100:d={dur:.2f}",
        "-af", f"lowpass=f=320,afade=t=in:st=0:d=0.4,afade=t=out:st={max(0.0, dur - 0.8):.2f}:d=0.8",
        bgm_path,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # normalize=0 keeps full voice volume, then loudnorm locks final output to -14 LUFS
    subprocess.run([
        "ffmpeg", "-y",
        "-i", voice_in,
        "-i", bgm_path,
        "-filter_complex",
        "[0:a]volume=1.0[v];[1:a]volume=0.22[b];"
        "[v][b]amix=inputs=2:duration=first:dropout_transition=0.2:normalize=0,"
        "loudnorm=I=-14:TP=-1.0:LRA=7[out]",
        "-map", "[out]",
        "-ar", "44100", "-ac", "1", "-b:a", "128k",
        mixed_out,
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    print(f"Audio mixed at -14 LUFS -> {mixed_out} ({dur:.2f}s)")


if __name__ == "__main__":
    main()