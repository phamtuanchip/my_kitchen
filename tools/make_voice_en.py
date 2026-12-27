import argparse,io,json,wave,subprocess
from pathlib import Path
from piper import PiperVoice,SynthesisConfig
import numpy as np
parser=argparse.ArgumentParser()
parser.add_argument('model')
parser.add_argument('lines')
parser.add_argument('out')
args=parser.parse_args()
voice=PiperVoice.load(args.model)
out=Path(args.out)
phrases=json.loads(Path(args.lines).read_text('utf8'))
assert len(phrases)==20 and all(len(v)==len(set(v))==8 for v in phrases.values())
banks={}
for n in range(4):
 pcm=[]
 count=0
 for food,lines in list(phrases.items())[n*5:n*5+5]:
  banks[food]=[]
  for text in lines:
   chunks=list(voice.synthesize(text,syn_config=SynthesisConfig(speaker_id=4,length_scale=1.10,noise_scale=.44,noise_w_scale=.28)))
   rate=chunks[0].sample_rate
   samples=np.concatenate([c.audio_float_array for c in chunks])
   nz=np.flatnonzero(abs(samples)>.005)
   samples=samples[max(0,nz[0]-int(.05*rate)):nz[-1]+int(.13*rate)]
   assert .35<len(samples)/rate<6,(food,text)
   samples=(samples*17500/max(.1,float(abs(samples).max()))).astype('<i2')
   gap=np.zeros(round(rate*.28),dtype='<i2')
   banks[food].append([n,round(count/rate,4),round(len(samples)/rate,4),text])
   pcm.extend([samples,gap]);count+=len(samples)+len(gap)
 subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ac','1','-ar',str(rate),'-i','-','-ar','22050','-c:a','libvorbis','-q:a','0',str(out/f'en-{n}.ogg')],input=np.concatenate(pcm).tobytes(),check=True)
 print('bank',n,count/rate,flush=True)
(out/'clips-en.js').write_text('window.BEP_VOICE_EN='+json.dumps(banks,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
