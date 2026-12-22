# Cocokkan tiap baris storyboard dengan jeda audio (waktu perkiraan) -> src/timing.js
import re,subprocess,json,wave
def dur(f):
    w=wave.open(f); return w.getnframes()/w.getframerate()
def sil(f):
    log=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','silencedetect=noise=-35dB:d=0.12','-f','null','-'],capture_output=True,text=True).stderr
    return [(float(a),float(b)) for a,b in zip(re.findall(r'silence_start: (-?[\d.]+)',log),re.findall(r'silence_end: ([\d.]+)',log))]
rows=[];part=None
for l in open('storyboard.txt'):
    l=l.rstrip('\n')
    if l.startswith('#P'): part=l.split()[1]; continue
    if not l or l.startswith('#'): continue
    f=l.split('|'); rows.append(dict(part=part,env=f[0],cast=f[1],cam=f[2],extra=f[3],text=f[4]))
syl=lambda s: len(re.findall(r'[aiueo]',s.lower()))+1.2*len(re.findall(r'[.,!?]',s))
S=sil('audio/vo.wav'); D=dur('audio/vo.wav')
total=sum(syl(r['text']) for r in rows)
speech=D
N=len(rows); cands=[(0,0,0)]+[(a,b,b-a) for a,b in S if a>0.2 and b<D-0.1]+[(D,D,0)]
rate=D/total; M=len(cands); INF=1e18
best=[[INF]*M for _ in range(N+1)]; back=[[0]*M for _ in range(N+1)]; best[0][0]=0
for i in range(1,N+1):
    want=syl(rows[i-1]['text'])*rate
    for k in range(1,M):
        end=cands[k][0]
        for j in range(k-1,-1,-1):
            L=end-cands[j][1]
            if L>want*2+4: break
            c=best[i-1][j]+(L-want)**2/(want+0.5)-1.2*min(cands[k][2],1.0)
            if c<best[i][k]: best[i][k]=c; back[i][k]=j
k=M-1; B=[]
for i in range(N,0,-1):
    j=back[i][k]; B.append((cands[j][1],cands[k][0],cands[k][1])); k=j
B.reverse()
caps=[]
for n,(r,(a,end,nxt)) in enumerate(zip(rows,B)):
    r['start']=0 if n==0 else round((B[n-1][1]+a)/2,2); r['voice']=[round(a,2),round(end,2)]
for n,r in enumerate(rows): r['end']=rows[n+1]['start'] if n+1<N else round(D,2)
for r in rows:
    w=r['text'].split(); ch=[];cur=[]
    for x in w:
        cur.append(x)
        if len(cur)>=3 or x[-1] in '.,!?': ch.append(' '.join(cur));cur=[]
    if cur: ch.append(' '.join(cur))
    a,b=r['voice']; tot=sum(syl(c) for c in ch); t=a
    for c in ch:
        d=(b-a)*syl(c)/tot; caps.append((round(t,2),c.rstrip('.,'),round(t+d+0.05,2))); t+=d
q=lambda s:"'"+s.replace('\\','\\\\').replace("'","\\'")+"'"
with open('src/timing.js','w') as f:
    f.write('export const DURATION = %.2f;\nexport const ROWS = %s;\nexport const CAPTIONS = [\n'%(D,json.dumps(rows,ensure_ascii=False)))
    for a,c,b in caps: f.write('  [%.2f, %s, %.2f],\n'%(a,q(c),b))
    f.write('];\n')
L=[r['end']-r['start'] for r in rows]
print(N,'adegan',round(D,1),'d; panjang min/rata/maks',round(min(L),1),round(sum(L)/N,1),round(max(L),1))
