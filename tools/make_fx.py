"""Render short, original ASMR assets for the offline Web Audio bank."""
import base64
import json
import pathlib
import subprocess
import tempfile
import wave
import numpy as np

root = pathlib.Path(__file__).resolve().parents[1]
recipes = json.loads((root / "tools/fx_recipes.json").read_text())
SR = 32000
rng = np.random.default_rng(73873)
wet = {"mango", "grape", "melon", "fruit", "pop", "sip", "dropJuicy", "dropDrink"}
brittle = {"melon", "fruit", "crunch", "grape", "pop", "dropCrisp"}


def filtered(t, center, q):
    f = np.fft.rfftfreq(len(t), 1 / SR)
    width = center / max(q, .8)
    h = np.exp(-.5 * ((f-center)/width)**2) / (1 + (f/6700)**3)
    y = np.fft.irfft(np.fft.rfft(rng.normal(0, 1, len(t))) * h, n=len(t))
    return y / (np.max(np.abs(y)) + 1e-8)


def effect(key, events):
    length = int((max(a+b for a,b,*_ in events) + .06) * SR)
    out = np.zeros(length)
    for j,(at,dur,fc,noise_gain,f0,f1,tone,q) in enumerate(events):
        t = np.arange(int(dur*SR))/SR
        dry = key in brittle and (fc > 2200 or key=="crunch")
        attack = np.minimum(1, t/(.0018 if dry else min(.023, dur*.20)))
        tail = np.minimum(1,(dur-t)/min(dur*.39,.055))
        env = attack * tail * np.exp(-t/dur*(3.0 if dry else 1.32))
        source = filtered(t,fc,q)*noise_gain
        # Independent tiny cracks trail a bite, like fibres snapping.
        if dry:
            for delay in (.008,.016,.030):
                lag = int(delay*SR)
                if lag+4 >= len(t): continue
                rem=t[:len(t)-lag]
                crunch=filtered(rem,fc*rng.uniform(.74,1.19),q)*np.exp(-rem/.0075)
                crunch*=np.minimum(rem/.001,1)
                source[lag:]+=crunch*noise_gain*rng.uniform(.24,.49)
        if key in wet and (fc<2000 or key=="sip"):
            source *= .78+.20*np.sin(2*np.pi*(32+j*7)*t+rng.uniform(0,6))
            for k in range(3 if key=="sip" else 2):
                lag=int(rng.uniform(.03,.63)*len(t))
                u=t[:len(t)-lag]
                hz=rng.uniform(240,760)
                phase=2*np.pi*(hz*u-(hz*.31/max(dur,.08))*u*u)
                source[lag:]+=.054*np.sin(phase)*np.minimum(u/.006,1)*np.exp(-u/.038)
        if tone:
            phase=2*np.pi*(f0*t+((f1-f0)/(2*dur))*t*t)
            source+=tone*(np.sin(phase)+.16*np.sin(phase*2.22))
        i=int(at*SR)
        out[i:i+len(t)]+=source*env
    rms=np.sqrt(np.mean(out*out))
    peak=np.max(np.abs(out))
    # Enough headroom to combine with playback of background music and speech.
    out *= min(.57/max(peak,.00001), (.055 if key in wet or key in brittle else .047)/max(rms,.00001))
    return np.round(out*32767).astype("<i2")


clips={}
parts=[]
frames=0
for name, events in recipes.items():
    pcm=effect(name,events)
    clips[name]=[round(frames/SR,5),round(len(pcm)/SR,5)]
    gap=np.zeros(int(SR*.14),dtype="<i2")
    parts.extend([pcm,gap])
    frames+=len(pcm)+len(gap)
with tempfile.TemporaryDirectory() as tmp:
    tmp=pathlib.Path(tmp)
    with wave.open(str(tmp/"bank.wav"),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
        w.writeframes(np.concatenate(parts).tobytes())
    subprocess.run(["ffmpeg","-v","error","-i",str(tmp/"bank.wav"),"-c:a","libvorbis","-q:a","3",str(tmp/"bank.ogg")],check=True)
    encoded=base64.b64encode((tmp/"bank.ogg").read_bytes()).decode("ascii")
    (root/"assets/fx-bank.js").write_text("window.BEP_FX="+json.dumps({"clips":clips,"ogg":encoded},separators=(",",":"))+";\n")
