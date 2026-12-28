"""Build docs/network.json and docs/places.json from the calcutta-transport dataset.

    git clone https://github.com/arkodeepg/calcutta-transport
    python3 scripts/build_data.py calcutta-transport docs

Last built from commit 4f025eb221eb7d6e73726ea962a996df71454a25.
Positions in data/stop_fixes.csv win. Other stops with no coordinates are placed from their neighbours on each route. The fifth
value of a stop says how: 0 surveyed, 1 matched by name, 2 between close neighbours,
3 rough (far neighbours, or shown beside the nearest known stop).
"""
import sys
SRC,OUT=sys.argv[1:3]
import csv,json,re,math,collections as C,zipfile,io,statistics
rd=lambda f:list(csv.DictReader(open(SRC+'/data/'+f,encoding='utf-8-sig')))
net=json.load(open(SRC+'/docs/data/network.json'));pl=json.load(open(SRC+'/docs/data/places.json'))
K=lambda la,lo:(lo*102.7,la*111.2)
def norm(s):
  s=re.sub(r'\(.*?\)','',s.lower());s=re.sub(r'\b(more|mor|crossing|bus stop|bus stand|busstand|bus terminus|terminus|rail station|railway station)\b','',s)
  return re.sub(r'[^a-z0-9]','',s)
def skel(s):
  s=norm(s)
  for a,b in(('sh','s'),('ch','c'),('th','t'),('dh','d'),('bh','b'),('kh','k'),('gh','g'),('ph','f'),('ee','i'),('oo','u'),('ou','u'),('w','b'),('v','b'),('z','j'),('y','i'),('q','k'),('o','a')):s=s.replace(a,b)
  return re.sub(r'(.)\1+',r'\1',s)
stops=[];ix={}
def add(id,n,la,lo,m,ap=0,near=''):
  ix[id]=len(stops);stops.append([n,round(la,5),round(lo,5),m,ap,near])
# ---- bus
B={x['stop_id']:x for x in rd('bus/stops.csv')};Q=C.defaultdict(list)
for x in sorted(rd('bus/route_stops.csv'),key=lambda x:(x['route_id'],x['direction'],int(x['seq']))):Q[x['route_id'],x['direction']].append(x['stop_id'])
occ=C.defaultdict(list)
for k,q in Q.items():
  for i,s in enumerate(q):occ[s].append((k,i))
pos={s:K(float(x['lat']),float(x['lon'])) for s,x in B.items() if x['lat']}
# One name, two places: "Ramnagar" near Digha and in Garden Reach share an id in the source, which lets the planner
# jump between them. Group each stop's appearances by where its route puts it, and give far-apart groups their own stop.
def spot(k,i,s):
  q=Q[k];L=next((q[j] for j in range(i-1,-1,-1) if q[j] in pos and q[j]!=s),None);R=next((q[j] for j in range(i+1,len(q)) if q[j] in pos and q[j]!=s),None)
  if not L or not R:return None
  a,b=pos[L],pos[R];return ((a[0]+b[0])/2,(a[1]+b[1])/2),math.dist(a,b)
moves=[]
for s in list(occ):
  groups=[[pos[s],0,[],s in pos]] if s in pos else []
  for k,i in occ[s]:
    e=spot(k,i,s)
    if not e:continue
    c,g=e;hit=next((G for G in groups if math.dist(G[0],c)<max(7,g*.75+3,G[1]*.75+3)),None)
    if hit:hit[2].append((k,i))
    else:groups.append([c,g,[(k,i)],False])
  if len(groups)>1:
    for k,i in occ[s]: # first or last stop of a route: go with the group nearest its only known neighbour
      if spot(k,i,s):continue
      q=Q[k];o=next((q[j] for d in range(1,len(q)) for j in(i-d,i+d) if 0<=j<len(q) and q[j] in pos and q[j]!=s),None)
      if o:min(groups,key=lambda G:math.dist(G[0],pos[o]))[2].append((k,i))
    groups.sort(key=lambda G:(not G[3],-len(G[2])));moves+=[(s,n,G[2]) for n,G in enumerate(groups) if n and G[1]<60]
for s,n,at in moves:
  t=f'{s}#{n+1}';B[t]=dict(B[s],lat='',lon='')
  for k,i in at:Q[k][i]=t
occ.clear()
for k,q in Q.items():
  for i,s in enumerate(q):occ[s].append((k,i))
print('same name, different place',len(moves),sorted({B[s]['stop_name'] for s,_,_ in moves})[:60])
sus=[]
for s in list(pos):
  ex=[]
  for k,i in occ[s]:
    q=Q[k];a=next((q[j] for j in range(i-1,-1,-1) if q[j] in pos and q[j]!=s),None);b=next((q[j] for j in range(i+1,len(q)) if q[j] in pos and q[j]!=s),None)
    if a and b and a!=b:
      g=math.dist(pos[a],pos[b])
      if g<5:ex.append(math.dist(pos[a],pos[s])+math.dist(pos[s],pos[b])-g)
  if not re.search('station|metro',s) and len(ex)>=4 and statistics.median(ex)>2.2:sus.append((round(statistics.median(ex),1),len(ex),s))
sus.sort(reverse=True);print('suspect positions',len(sus),[(e,n,B[s]['stop_name']) for e,n,s in sus][:40])
bad={s for _,_,s in sus}
for s in bad:del pos[s]
P=C.defaultdict(list)
for p in pl['p']:
  for n in [p[0]]+(p[6].split('|') if len(p)>6 and p[6] else []):P[skel(n)].append((K(p[1],p[2]),p[0]))
byname=C.defaultdict(list)
for s in pos:byname[skel(B[s]['stop_name'])].append(s)
for src,m in(('metro','m'),('rail','r'),('auto','a')):
  for x in rd(src+'/stops.csv'):
    if x['lat']:P[skel(x['stop_name'])].append((K(float(x['lat']),float(x['lon'])),x['stop_name']))
def est(sid):
  c=[];one=[]
  for k,i in occ[sid]:
    q=Q[k]
    L=next(((i-j,q[j]) for j in range(i-1,-1,-1) if q[j] in pos and q[j]!=sid),None);R=next(((j-i,q[j]) for j in range(i+1,len(q)) if q[j] in pos and q[j]!=sid),None)
    if L and R:
      a,b=pos[L[1]],pos[R[1]];t=L[0]/(L[0]+R[0]);c.append(((L[0]+R[0])*.3+math.dist(a,b),a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,math.dist(a,b)))
    elif L or R:one.append(L or R)
  if c:
    w=[1/(x[0]+.3)**2 for x in c];W=sum(w);return (sum(a*x[1] for a,x in zip(w,c))/W,sum(a*x[2] for a,x in zip(w,c))/W),min(x[3] for x in c),None
  if one:
    o=min(one);return pos[o[1]],None,o[1]
  return None
# Hand-checked positions. basis "name": same place under another spelling; "map": crossing or landmark read off the street map; "postoffice": the post office of that name, usually within 1 km, so still marked approximate; "road": on the right road between its neighbours, still approximate; "local": someone who knows the stop placed it.
import os
FIX={x['stop_name']:x for x in csv.DictReader(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/stop_fixes.csv'),encoding='utf-8'))};fixed={}
for s,x in B.items():
  if x['stop_name'] in FIX and '#' not in s and (s not in pos or FIX[x['stop_name']]['basis']=='local'):
    f=FIX[x['stop_name']];pos[s]=K(float(f['lat']),float(f['lon']));fixed[s]={'local':0,'postoffice':2,'road':2}.get(f['basis'],1)
print('hand-checked',len(fixed),'unknown names',set(FIX)-{x['stop_name'] for x in B.values()})
how=C.Counter();new={}
for s,x in B.items():
  if s in pos:continue
  e=est(s)
  if not e:how['none']+=1;continue
  p,g,nr=e;lim=max(1.2,min(4,g*.6)) if g is not None else 4
  sk=skel(x['stop_name']);cand=[q for q,_ in P.get(sk,[])]+[pos[t] for t in byname.get(sk,[])] if len(sk)>3 else []
  cand=sorted((math.dist(q,p),q) for q in cand)
  if s in bad:cand=[]
  if cand and cand[0][0]<=lim:new[s]=(cand[0][1],1,'');how['name match']+=1
  elif g is not None and g<=4:new[s]=(p,2,'');how['between neighbours <=4km']+=1
  elif g is not None:new[s]=(p,3,'');how['between neighbours, wide']+=1
  else:new[s]=(p,3,B[nr]['stop_name']);how['next to known stop']+=1
print(dict(how))
# A stop that drags one route far off course between two close neighbours is another place with that name: give the route its own.
near2=lambda t:pos.get(t) or (new[t][0] if t in new else None);cut=0
for k,q in Q.items():
  for i in range(1,len(q)-1):
    a,b,c=(near2(t) for t in q[i-1:i+2])
    if a and b and c and math.dist(a,c)<8 and math.dist(a,b)+math.dist(b,c)-math.dist(a,c)>10:
      t=q[i].split('#')[0]+f'#r{cut}';B[t]=dict(B[q[i]],lat='',lon='');new[t]=(((a[0]+c[0])/2,(a[1]+c[1])/2),2,'');q[i]=t;cut+=1
print('off-course appearances given their own stop',cut)
for s,x in B.items():
  if s in pos:p,ap,nr=pos[s],fixed.get(s,0),''
  elif s in new:p,ap,nr=new[s]
  else:continue
  f=FIX.get(x['stop_name']);nm=f['note'][13:] if f and '#' not in s and f['note'].startswith('same stop as ') else x['stop_name'] # show the usual spelling
  add(s,nm,p[1]/111.2,p[0]/102.7,'b',ap,nr)
for m,l in(('metro','m'),('rail','r'),('ferry','f'),('tram','t'),('auto','a')):
  for x in rd(m+'/stops.csv'):
    if x['lat']:add(x['stop_id'],'Airport (Jai Hind)' if x['stop_id']=='metro_jai_hind' else x['stop_name'],float(x['lat']),float(x['lon']),l)
xy=lambda i:K(stops[i][1],stops[i][2])
routes=[];pats=[]
def dedup(q):
  o=[]
  for i in q:
    if not o or o[-1]!=i:o.append(i)
  return o
ROAD=1.45 # road distance / straight distance between stops, from a sample of 8 city routes on OSRM (typical hop about 1.5)
def cum(q,v,lo=.5):
  c=[0]
  for a,b in zip(q,q[1:]):c.append(c[-1]+max(lo,math.dist(xy(a),xy(b))*ROAD/v*60))
  return [round(z,1) for z in c]
mn=lambda t:int(t[:2])*60+int(t[3:5])
mode={'bus':'b','minibus':'n'}
for r in rd('bus/routes.csv'):
  ri=len(routes);routes.append([r['route_name'],r['origin']+' – '+r['destination'],mode.get(r['mode'],'b'),1 if 'wbtc_routes' in r['source_id'] else 0,'AC' if re.match(r'^(AC|EB)',r['route_name']) else '',1 if r['operator']=='WBTC' else 0])
  for d in'01':
    q=dedup([ix[s] for s in Q.get((r['route_id'],d),[]) if s in ix])
    if len(q)>1:pats.append([ri,q,cum(q,15),[[127,360,1260,15,15]]])
z=zipfile.ZipFile(SRC+'/gtfs/calcutta-transport-gtfs.zip');G=lambda n:list(csv.DictReader(io.TextIOWrapper(z.open(n),'utf-8-sig')))
GR={x['route_id']:x for x in G('routes.txt')};GT=G('trips.txt');ST=C.defaultdict(list)
sec=lambda t:sum(int(a)*b for a,b in zip(t.split(':'),(60,1,1/60)))
for x in G('stop_times.txt'):ST[x['trip_id']].append(x)
FR=C.defaultdict(list)
for f in G('frequencies.txt'):FR[f['trip_id']].append(f)
MK={'daily':127,'weekdays':31,'saturday':32,'sunday':64}
def mask(s):return MK[s] if s in MK else sum(1<<i for i,c in enumerate(s[-7:]) if c=='1')
TY={'0':'t','1':'m','2':'r','4':'f','3':'a'};rid={};railp={};miss=0
gs={x['stop_id']:x for x in G('stops.txt')}
rail=[]
for t in GT:
  r=GR[t['route_id']]
  if t['route_id'].startswith('bus'):continue
  m=TY[r['route_type']];s=sorted(ST[t['trip_id']],key=lambda x:int(x['stop_sequence']))
  if any(x['stop_id'] not in ix for x in s):miss+=1;continue
  if t['route_id'] not in rid:
    nm=r['route_long_name'] or r['route_short_name'];rid[t['route_id']]=len(routes);routes.append([re.sub(r' \(.*','',nm) if m=='m' else (r['route_short_name'] or nm),r['route_long_name'],m,1 if m in'mr' else 0,''])
  q=[ix[x['stop_id']] for x in s];b=sec(s[0]['departure_time']);a=[sec(x['arrival_time'] or x['departure_time'])-b for x in s];c=[round(v*(ROAD/1.3 if m=='a' else 1),1) for v in a]
  if m=='r':
    k=(rid[t['route_id']],tuple(q))
    p=railp.setdefault(k,{'c':[],'t':[]});cc=[round(v) for v in c]
    if cc not in p['c']:p['c'].append(cc)
    p['t'].append([round(b),mask(t['service_id']),p['c'].index(cc),t['trip_id'].replace('rail_','')])
  else:
    w=[[mask(t['service_id']),round(sec(f['start_time'])),math.floor(sec(f['end_time'])-.9),round(int(f['headway_secs'])/60,1),0] for f in FR[t['trip_id']]]
    pats.append([rid[t['route_id']],q,c,w])
# ---- metro: real departures where we have them (data/metro_trains.json), in place of "every n minutes"
MT=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../data/metro_trains.json'),encoding='utf-8'))['trains'];done={}
for t in MT:
  hit=[p for p in pats if routes[p[0]][0]==t['line'] and stops[p[1][0]][0]==t['from'] and stops[p[1][-1]][0]==t['to']];assert hit,t['line']+' '+t['from']
  k=(t['line'],t['from']);n=done.setdefault(k,[hit[0][0],hit[0][1],[[round(v) for v in hit[0][2]]],0,[]]);n[4]+=[[d,t['days'],0,''] for d in t['dep']]
pats=[p for p in pats if not(routes[p[0]][2]=='m' and (routes[p[0]][0],stops[p[1][0]][0]) in done)]
for n in done.values():n[4].sort();pats.append(n)
for (r,q),p in railp.items():pats.append([r,list(q),sorted(p['c'],key=lambda x:0) and p['c'],0,sorted(p['t'])])
print('gtfs trips skipped',miss)
# ---- shapes
def dec(s):
  o=[];i=la=lo=0
  while i<len(s):
    v=[]
    for _ in(0,1):
      sh=r=0
      while 1:
        b=ord(s[i])-63;i+=1;r|=(b&31)<<sh;sh+=5
        if b<32:break
      v.append(~(r>>1) if r&1 else r>>1)
    la+=v[0];lo+=v[1];o.append([round(la/1e5,4),round(lo/1e5,4)])
  return o
sh={}
for k,v in net['sh'].items():
  a,b=map(int,k.split('-'));A,Bb=net['stops'][a][0],net['stops'][b][0]
  if A in ix and Bb in ix:
    i,j=ix[A],ix[Bb];d=dec(v);sh[f'{min(i,j)}-{max(i,j)}']=[c for p in (d if i<j else d[::-1]) for c in p]
used={i for p in pats for i in p[1]}
print('stops',len(stops),'used',len(used),'routes',C.Counter(r[2] for r in routes),'patterns',len(pats),'shapes',len(sh),'approx',C.Counter(stops[i][4] for i in used if stops[i][3]=='b'))
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
tr=[[ix[net['stops'][a][0]],ix[net['stops'][b][0]],c] for a,b,c in net['transfers'] if net['stops'][a][0] in ix and net['stops'][b][0] in ix]
out={'stops':stops,'routes':routes,'pats':pats,'sh':sh,'tr':tr,'river':[[c for p in dec(v) for c in p] for v in net['rv']],'canal':[[c for p in dec(v) for c in p] for v in net['wc']]}
open(OUT+'/network.json','w',encoding='utf-8').write('{'+',\n'.join(J(k)+':'+(('[\n'+',\n'.join(map(J,v))+'\n]') if isinstance(v,list) else J(v)) for k,v in out.items())+'}')
ty=pl['meta']['types']
open(OUT+'/places.json','w',encoding='utf-8').write('[\n'+',\n'.join(J([p[0],round(p[1],4),round(p[2],4),ty[p[3]],p[4],pl['p'][p[5]][0] if p[5]>=0 else '',p[6] if len(p)>6 else '']) for p in pl['p'])+'\n]')
print({f:os.path.getsize(OUT+'/'+f) for f in os.listdir(OUT)});print(C.Counter(ty[p[3]] for p in pl['p'] if p[4]>=8).most_common(6))

