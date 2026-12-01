"""Render the book's oral histories and annual stories with local macOS speech.

Run from the book directory with python3 scripts/narrate.py. Requires Node and
either ffmpeg, the lame CLI, or a libmp3lame path supplied via LAME_LIBRARY.
Only updated texts are synthesized. Output is generated narration.
"""
import ctypes
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import wave

ROOT = Path(__file__).resolve().parents[1]
VOICE = "Grandpa (Chinese (China mainland))"
RATE = "155"
AUDIO = ROOT / "assets" / "audio"


def call(args, **kwargs):
    return subprocess.run(args, check=True, capture_output=True, text=True, **kwargs)


def local_mp3(source, destination):
    ffmpeg = shutil.which("ffmpeg")
    lame = shutil.which("lame")
    if ffmpeg:
        call([ffmpeg, "-y", "-i", source, "-codec:a", "libmp3lame", "-b:a", "64k", destination])
        return
    if lame:
        call([lame, "--quiet", "-b", "64", source, destination])
        return

    with wave.open(str(source), "rb") as wav:
        if wav.getsampwidth() != 2 or wav.getnchannels() != 1:
            raise ValueError("Expected mono 16-bit PCM")
        pcm = wav.readframes(wav.getnframes())
        sample_rate = wav.getframerate()
    lib = ctypes.CDLL(os.environ["LAME_LIBRARY"])
    ptr = ctypes.c_void_p
    short_ptr = ctypes.POINTER(ctypes.c_short)
    byte_ptr = ctypes.POINTER(ctypes.c_ubyte)
    lib.lame_init.restype = ptr
    for name in ("lame_set_num_channels", "lame_set_brate", "lame_set_in_samplerate", "lame_set_bWriteVbrTag"):
        getattr(lib, name).argtypes = [ptr, ctypes.c_int]
    lib.lame_init_params.argtypes = [ptr]
    lib.lame_encode_buffer.argtypes = [ptr, short_ptr, short_ptr, ctypes.c_int, byte_ptr, ctypes.c_int]
    lib.lame_encode_flush.argtypes = [ptr, byte_ptr, ctypes.c_int]
    lib.lame_close.argtypes = [ptr]
    config = lib.lame_init()
    if not config:
        raise RuntimeError("Could not initialize MP3 encoder")
    try:
        lib.lame_set_num_channels(config, 1)
        lib.lame_set_in_samplerate(config, sample_rate)
        lib.lame_set_brate(config, 64)
        lib.lame_set_bWriteVbrTag(config, 0)
        if lib.lame_init_params(config) < 0:
            raise RuntimeError("MP3 encoder rejected input")
        samples = (ctypes.c_short * (len(pcm) // 2)).from_buffer_copy(pcm)
        buffer = (ctypes.c_ubyte * (len(pcm) + 7200))()
        count = lib.lame_encode_buffer(config, samples, None, len(samples), buffer, len(buffer))
        if count < 0:
            raise RuntimeError("MP3 encoding failed")
        encoded = bytes(buffer[:count])
        count = lib.lame_encode_flush(config, buffer, len(buffer))
        if count < 0:
            raise RuntimeError("Final MP3 frame failed")
        destination.write_bytes(encoded + bytes(buffer[:count]))
    finally:
        lib.lame_close(config)


def main():
    tracks_js = """
      import {pages} from './src/data/book.js';
      import {trackForPage} from './src/audio.js';
      console.log(JSON.stringify(pages.filter(p => ['year', 'oral'].includes(p.pageType)).map(trackForPage)));
    """
    tracks = json.loads(call(["node", "--input-type=module", "-e", tracks_js], cwd=ROOT).stdout)
    assert len(tracks) == len({t["id"] for t in tracks}) == 99
    AUDIO.mkdir(parents=True, exist_ok=True)
    index = AUDIO / "index.json"
    old = json.loads(index.read_text()) if index.exists() else {}
    saved = {}
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        for track in tracks:
            key = track["id"]
            digest = hashlib.sha256((VOICE + RATE + track["text"]).encode()).hexdigest()
            output = AUDIO / (key + ".mp3")
            if old.get(key, {}).get("hash") == digest and output.is_file():
                saved[key] = old[key]
                continue
            text = track["text"].strip()
            if not text:
                raise ValueError("Empty transcript: " + key)
            (work / "script.txt").write_text(text)
            call(["say", "-v", VOICE, "-r", RATE, "-f", work / "script.txt", "-o", work / "voice.aiff"])
            call(["afconvert", "-f", "WAVE", "-d", "LEI16", work / "voice.aiff", work / "voice.wav"])
            with wave.open(str(work / "voice.wav"), "rb") as wav:
                duration = wav.getnframes() / wav.getframerate()
                if duration < 1 or not any(wav.readframes(wav.getnframes())):
                    raise RuntimeError("System speech service returned empty audio for " + key)
            local_mp3(work / "voice.wav", work / "voice.mp3")
            info = call(["afinfo", work / "voice.mp3"]).stdout
            match = re.search(r"estimated duration:\s*([0-9.]+)", info)
            if not match or abs(float(match[1]) - duration) > 1:
                raise RuntimeError("Failed encoded duration check for " + key)
            call(["afconvert", "-f", "WAVE", "-d", "LEI16", work / "voice.mp3", work / "decoded.wav"])
            with wave.open(str(work / "decoded.wav"), "rb") as decoded:
                if not any(decoded.readframes(decoded.getnframes())):
                    raise RuntimeError("Decoded MP3 is silent: " + key)
            pending = output.with_suffix(".mp3.part")
            shutil.copyfile(work / "voice.mp3", pending)
            pending.replace(output)
            saved[key] = {"hash": digest, "duration": round(float(match[1]), 2)}
            print(key, saved[key]["duration"], flush=True)
    index.write_text(json.dumps(saved, ensure_ascii=False, indent=2) + "\n")
    print("Verified", len(tracks), "MP3 narrations.")


if __name__ == "__main__":
    main()
