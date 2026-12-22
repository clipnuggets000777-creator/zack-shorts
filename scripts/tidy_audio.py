import subprocess,re,wave
import numpy as np
SR=44100; parts=[]; cut=0
for i in (1,'x',2,3):
    f=f'vo_{i}.wav'
    w=wave.open(f); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    log=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=noise=-35dB:d=0.1','-f','null','-'],capture_output=True,text=True).stderr
    s=[float(v) for v in re.findall(r'silence_start: (-?[\d.]+)',log)]; e=[float(v) for v in re.findall(r'silence_end: ([\d.]+)',log)]
    e+= [len(x)/SR]*(len(s)-len(e))
    a,b=0,len(x)/SR; keep=[]
    for st,en in zip(s,e):
        if st<=0.05: a=max(0,en-0.1)
        elif en>=len(x)/SR-0.05: b=min(b,st+0.15)
        elif en-st>1.2:
            keep.append((st+0.55,en-0.55)); cut+=1
    cur=a; seg=[]
    for c0,c1 in keep: seg.append(x[int(cur*SR):int(c0*SR)]); cur=c1
    seg.append(x[int(cur*SR):int(b*SR)])
    p=np.concatenate(seg); parts.append(p); print(i,round(len(x)/SR,1),'->',round(len(p)/SR,1))
gap=np.zeros(int(0.6*SR),np.int16)
out=np.concatenate([parts[0],gap,parts[1],gap,parts[2],gap,parts[3]])
w=wave.open('vo.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('total',round(len(out)/SR,1),'trimmed',cut)
