"""Pre-render voice clips, group into short Ogg banks. Do not ship the TTS model."""
import argparse, io, json, pathlib, subprocess, tempfile, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig

parser=argparse.ArgumentParser()
parser.add_argument("model", type=pathlib.Path)
args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
voice=PiperVoice.load(args.model)
phrases=json.loads((root/"tools/voice_lines.json").read_text())
assert len(phrases)==20 and all(len(ls)==len(set(ls))==8 for ls in phrases.values())
output=root/"assets/voice"
output.mkdir(exist_ok=True)
banks={}
for n in range(4):
    pcm=[]
    count=0
    for food,lines in list(phrases.items())[n*5:n*5+5]:
        banks[food]=[]
        for text in lines:
            memory=io.BytesIO()
            with wave.open(memory,"wb") as wav:
                voice.synthesize_wav(text, wav, syn_config=SynthesisConfig(length_scale=1.07, noise_scale=.44, noise_w_scale=.285))
            memory.seek(0)
            with wave.open(memory,"rb") as wav:
                sample_rate=wav.getframerate()
                samples=np.frombuffer(wav.readframes(wav.getnframes()),dtype="<i2").copy()
            active=np.where(np.abs(samples.astype(np.int32))>170)[0]
            if len(active):
                samples=samples[max(0,active[0]-int(.045*sample_rate)):min(len(samples),active[-1]+int(.11*sample_rate))]
            assert .5 < len(samples)/sample_rate < 5.0, (food,text,len(samples)/sample_rate)
            # Brief quiet gap leaves room for decoding/seek between neighboring clips.
            # Leave headroom for the ASMR effects and the background track.
            peak=max(1800,np.max(np.abs(samples.astype(np.int32))))
            samples=np.round(samples*np.float32(18000/peak)).astype("<i2")
            banks[food].append([n,round(count/sample_rate,4),round(len(samples)/sample_rate,4),text])
            pause=np.zeros(round(sample_rate*.28),dtype="<i2")
            pcm.extend([samples,pause])
            count+=len(samples)+len(pause)
    with tempfile.TemporaryDirectory() as td:
        path=pathlib.Path(td)/"bank.wav"
        with wave.open(str(path),"wb") as wav:
            wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(sample_rate)
            wav.writeframes(np.concatenate(pcm).astype("<i2").tobytes())
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(path),"-ar","22050","-c:a","libvorbis","-q:a","0",str(output/f"may-{n}.ogg")],check=True)
    print("Bank",n,"seconds",round(count/sample_rate,2),flush=True)
(output/"clips.js").write_text("window.BEP_VOICE="+json.dumps(banks,ensure_ascii=False,separators=(",",":"))+";\n")
