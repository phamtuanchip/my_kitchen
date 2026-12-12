"""Render the original Bếp Mây loop. Requires NumPy; encode to Vorbis with FFmpeg."""
import argparse
import wave
import numpy as np

def render():
    rate, beat = 24000, 0.68
    chords = [(53,57,60,64),(50,53,57,60),(46,53,57,62),(48,55,60,64),
              (53,57,60,67),(50,53,57,64),(46,53,57,62),(48,55,58,64)]
    melody = [[72,69,71,72],[69,65,67,69],[70,69,65,64],[67,64,62,64],
              [72,76,74,72],[69,72,69,65],[67,69,70,74],[72,67,64,67]]
    out = np.zeros((round(len(chords)*4*beat*rate), 2))
    def note(start, pitch, duration, velocity, pan, pad=False):
        a=np.arange(round(duration*rate))/rate
        f=440*2**((pitch-69)/12)
        attack=np.minimum(a/(0.22 if pad else .021),1.)
        release=np.minimum((duration-a)/(0.65 if pad else .12),1.)
        env=attack*release*np.exp((-0.52 if pad else -3.1)*a)
        osc=.84*np.sin(2*np.pi*f*a)+.13*np.sin(4*np.pi*f*a)+.03*np.sin(6*np.pi*f*a)
        if not pad:
            osc+=.06*np.sin(2*np.pi*f*2.013*a)*np.exp(-8*a)
        signal=osc*env*velocity
        i=(round(start*rate)+np.arange(len(a)))%len(out)
        out[i,0]+=signal*np.sqrt(0.5-0.5*pan)
        out[i,1]+=signal*np.sqrt(0.5+0.5*pan)
    for bar,(ch,mel) in enumerate(zip(chords,melody)):
        start=bar*4*beat
        for j,n in enumerate(ch[:3]):
            note(start+j*.027,n,3.05,.055 if j==0 else .04,(j-1)*.26,True)
        for j,ix in enumerate([0,2,1,3,2,1]):
            note(start+(j*.5+.34)*beat,ch[ix]+12,1.02,.044,(-1)**j*.3)
        for j,n in enumerate(mel):
            note(start+([0,1.25,2,3.16][j])*beat,n,1.18,.108 if j==0 else .082,(-1)**bar*.21)
    dry=out.copy()
    for delay,gain in [(0.10,.16),(.21,.08),(.33,.035)]:
        out+=np.roll(dry[:,::-1],round(delay*rate),axis=0)*gain
    out *= .36/max(.001,np.max(np.abs(out)))
    return rate,(out*32767).astype('<i2').tobytes()

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('output');args=p.parse_args()
    r,b=render()
    with wave.open(args.output,'wb') as wav:
        wav.setnchannels(2); wav.setsampwidth(2); wav.setframerate(r); wav.writeframes(b)
