import subprocess as sp
from pathlib import Path
for aspect in ['','-Vertical']:
 f='../exports/OneReply-Daylight'+aspect
 for n,spans in [(15,[(0,1.5),(2.2,4.2),(4.8,7.8),(9.7,12.2),(17.5,18.5),(21,23),(27,30)]),(6,[(10,12),(21,23),(28,30)])]:
  graph=''
  for i,(a,b) in enumerate(spans):
   graph+=f'[0:v]trim=start={a}:end={b},setpts=PTS-STARTPTS[v{i}];[0:a]atrim=start={a}:end={b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b-a-.06}:d=0.06[a{i}];'
  graph+=''.join(f'[v{i}][a{i}]' for i in range(len(spans)))+f'concat=n={len(spans)}:v=1:a=1[v][a]'
  sp.run(['ffmpeg','-y','-loglevel','error','-i',f+'.mp4','-filter_complex',graph,'-map','[v]','-map','[a]','-c:v','libx264','-preset','veryfast','-crf','15','-c:a','aac','-b:a','192k','-movflags','+faststart',f+f'-{n}s.mp4'],check=True)
