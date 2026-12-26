import numpy as np,wave,glob
r=48000
w=wave.open(glob.glob('assets/music*.wav')[0])
a=np.frombuffer(w.readframes(r*30),'<i2').reshape(-1,2)/32768.
a*=np.interp(np.arange(len(a))/r,[0,3.95,4,20.65,21,23,24,28,29.9,30],[2,2,.74,.74,0,0,.56,.56,.02,0])[:,None]
rng=np.random.default_rng(41)
def cue(s,d,f,power,air=False):
 t=np.arange(int(d*r))/r
 noise=rng.normal(size=len(t))
 if air:
  x=np.convolve(noise,np.ones(50)/7,'same')*np.sin(np.pi*t/d)**3
 else:
  x=(noise*.28+np.sin(t*f*6.28)*np.exp(-45*t))*np.exp(-t*60)
 i=int(s*r);a[i:i+len(x)]+=power*x[:,None]
for i,s in enumerate([.06,.36,.57,.76,1.35,3.94,7.48,15.27,17.74,21.1,21.25,21.44,21.85,26.1]+[5.19+.063*i for i in range(27)]+[8.48+.11*i for i in range(10)]):
 cue(s,.11,460+(i%5)*107,.22 if i<14 else .055)
for s in [1.58,3.74,7.79,12.46,16.25,17.97,23.32,25.44]:
 cue(s,.68,0,.039,True)
with wave.open('assets/mix.wav','wb') as out:
 out.setparams(w.getparams());out.writeframes((np.tanh(a)*32000).astype('<i2').tobytes())
