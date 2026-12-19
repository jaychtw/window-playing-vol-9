"""Caldera sculpt. World coordinates are X left, Y up, Z forward in the player.
Run with plain python3 (NumPy) before build.py or the Blender importer."""
import numpy as np, json, random, base64, math, os
from math import sin,cos,pi
os.chdir(os.path.dirname(os.path.abspath(__file__)))
random.seed(91)
R=random.uniform
A=lambda p:np.asarray(p,dtype=float)
def unit(v):return v/max(1e-9,np.linalg.norm(v))
joints={}
def pivot(name,parent,pos):
 global active
 active={'parent':parent,'pivot':list(pos),'p':[],'c':[],'i':[]}
 joints[name]=active
def rgb(c):
 return A(bytes.fromhex(c) and list(bytes.fromhex(c)) if isinstance(c,str) else c)
def sweep(path,color,N=14,rough=.03,flute=.025,axis=(1,0,0),heat=0,power=1,twist=0):
 # A parallel-transported frame along an elliptical loft
 centers=A([p[:3] for p in path]); inds=active['i'];verts=active['p'];cc=active['c']
 start=len(verts);u=A(axis);phase=R(0,6)
 a=np.arange(N)*2*pi/N
 for j,p in enumerate(path):
  d=unit(centers[min(j+1,len(path)-1)]-centers[max(0,j-1)])
  if abs(u@d)>.999:u=np.roll(u,1)
  w=unit(np.cross(d,u));u=np.cross(w,d)
  h=j/(len(path)-1);theta=a+h*twist
  f=1+rough*np.array([R(-1,1) for i in range(N)])+flute*np.cos(a*(N//2)+phase)
  X,Y=np.cos(theta),np.sin(theta)
  positions=centers[j]+(np.outer(f*np.sign(X)*abs(X)**power*p[3],u)+np.outer(f*np.sign(Y)*abs(Y)**power*(p[4] if len(p)>4 else p[3]),w))
  verts.extend(positions.tolist())
  col=rgb(color[j] if isinstance(color,list) else color)
  t=heat[j] if isinstance(heat,list) else heat
  for i in range(N):
   cc.append([*np.clip(col*(1+R(-rough,rough)*1.8+flute*cos(a[i]*(N//2)+phase)),0,255),t*255])
   if j:
    b=start+(j-1)*N+i;c=start+(j-1)*N+(i+1)%N
    inds.extend([b,c,b+N,c,c+N,b+N])
 for i in range(1,N-1):
  e=len(verts)-N
  inds.extend([start,start+i+1,start+i,e,e+i,e+i+1])
def bulk(p,q,r,c,n=18,D=.04,axis=None,sharp=1):
 p=A(p);q=A(q);d=q-p
 if axis is None:axis=(0,0,1) if abs(unit(d)[0])>.88 else (1,0,0)
 if isinstance(r,tuple):x,y=r
 else:x=y=r
 sweep([[*(p+d*h),f*x,f*y] for h,f in [(0,.035),(.08,.56),(.23,.87),(.44,1),(.64,.97),(.81,.78),(.94,.49),(1,.03)]],c,n,D,.045,axis,power=sharp)
skin='30333d'; dark='171823';scale='434953';rim='656971';bone='dbc49e';rock='373944'
def blade(p,q,r,fire=False,axis=None,bend=(0,0,0),width=.73,hue=1):
 p=A(p);q=A(q);d=q-p
 if axis is None:axis=(0,0,1) if abs(unit(d)[0])>.83 else (1,0,0)
 if fire:
  colors=['191621','47242a','a3321a','ff5412','ffac35','fff299'];heat=[0,.08,.33,.72,.96,1]
 else:
  colors=['15161f','272732','444753','4c525c','60646b','92887b'];heat=0
 sweep([[*(p+d*h+A(bend)*4*h*(1-h)),f*r,f*r*width] for h,f in [(0,.62),(.16,1),(.44,.88),(.66,.59),(.86,.32),(1,.012)]],[tuple(rgb(c)*hue) for c in colors],9,.102,.12,axis,heat,.87,.27)
def fang(p,q,r,bend=(0,0,.035)):
 p=A(p);q=A(q)
 sweep([[*(p+(q-p)*h+A(bend)*4*h*(1-h)),f*r,f*r*.88] for h,f in [(0,.71),(.18,1),(.46,.86),(.8,.44),(1,.025)]],['4a3132','997451','d9b487','f4dfbb','fff1cc'],10,.036,.036)
def seam(p,q,r=.04):
 p=A(p);q=A(q)
 sweep([[*(p+(q-p)*h),f*r] for h,f in [(0,.1),(.3,1),(.71,.75),(1,.03)]],['ce3114','ff7218','ff5211','c63516'],7,.09,.04,axis=(0,0,1) if abs(unit(q-p)[0])>.85 else (1,0,0),heat=[.25,.86,.71,.25])
pivot('Hips',None,[0,2.15,0])
bulk((0,1.35,-.32),(0,3.55,-.18),(1.07,1.05),skin,32)
pivot('Chest','Hips',[0,2.62,0])
sweep([(0,2.02,-.13,.6,.6),(0,2.36,-.12,1,.83),(0,2.85,-.08,1.12,.97),(0,3.21,-.06,1.27,1.04),(0,3.58,-.045,1.48,1.15),(0,4,-.02,1.7,1.29),(0,4.45,-.12,1.75,1.31),(0,4.83,-.1,1.56,1.21),(0,5.16,-.1,1.32,1.09),(0,5.46,-.1,.97,.8),(0,5.69,0,.48,.48),(0,5.74,0,.15)],skin,44,.045,.04)
for s in [-1,1]:
 bulk((s*.08,4.04,1.13),(s*1.39,4.56,.71),(.51,.39),scale,22,axis=(0,1,0),sharp=.74)
 for k in range(5):
  y=3.95-k*.315;z=1.05-k*.073
  bulk((s*.036,y-.14,z),(s*(.95-k*.064),y+.07,z-.29),(.22,.26),'4b4542',14,axis=(0,1,0),sharp=.67)
  bulk((s*(1.45-k*.09),y+.16,.25),(s*(.57-k*.043),y-.38,z-.08),(.26,.22),scale,14)
  if k<3:seam((s*.08,y-.32,z+.045),(s*.5,y-.2,z+.09),.024)
 for k in range(5):
  a=k*.44+.12
  blade((s*1.23*sin(a),4.72,.03+cos(a)),(s*1.6*sin(a),5.22+.3*k,.1+cos(a)*1.8-k*.24),.29,k>2)
 for k in range(4):
  y=4.8-k*.51
  for l in range(3):
   a=.45+l*.39
   blade((s*1.28*sin(a),y,-1.02*cos(a)),(s*1.92*sin(a),y+.48,-1.7*cos(a)),.31,False)
# Jagged, raked crystal mantle
for j,(y,z,l) in enumerate([(5.28,-.38,1.59),(5.02,-.98,1.47),(4.47,-1.26,1.23),(3.92,-1.3,.91),(3.31,-1.16,.7),(2.77,-1.03,.53)]):
 for s in [-1,0,1]:
  blade((.59*s,y,z+.15*abs(s)),(s*(.67+l*.34),y+l*(.96-.11*j)-.1*abs(s),z-l*.92),.32+l*.107,True,bend=(.04*s,.05,.12),width=.82)
  for k in [-1,1]:
   blade((.59*s+.18*k,y-.13,z+.15*abs(s)),(.59*s+.41*k,y+l*.44,z-l*.77),.21,False)
pivot('Neck','Chest',[0,4.68,.28])
bulk((0,4.34,-.56),(0,5.67,1.45),(.93,.92),skin,32)
for s in (-1,1):
 for j in range(4):
  blade((s*.6,4.77+j*.15,.95-j*.18),(s*(1.25-.09*j),4.59+j*.42,.65-j*.23),.27)
pivot('Skull','Neck',[0,5.33,1.01])
sweep([(0,5.33,.42,.26,.36),(0,5.41,.82,.73,.65),(0,5.46,1.22,.86,.73),(0,5.43,1.57,.81,.66),(0,5.35,1.91,.62,.44),(0,5.29,2.19,.52,.32),(0,5.25,2.49,.51,.285),(0,5.23,2.59,.37,.18)],'3c3c44',28,.037,.045,power=.76)
bulk((0,5.06,1.49),(0,4.965,2.56),(.485,.13),'321922',22,.02,sharp=.61)
bulk((0,5.99,1.05),(0,5.52,2.29),(.37,.2),scale,18)
for s in [-1,1]:
 # brow, eye socket, luminous eye slit and crest
 bulk((s*.34,5.53,2.08),(s*.83,5.75,1.53),(.193,.157),'120f17',20,.014)
 sweep([(s*.42,5.51,2.091,.006),(s*.543,5.537,2.018,.078,.064),(s*.67,5.596,1.882,.082,.070),(s*.768,5.663,1.73,.01)],['ff7412','fffddd','ffdc55','ff550a'],14,.01,.01,(0,1,0),[.72,1,1,.9])
 bulk((s*.26,5.56,2.19),(s*.92,5.96,1.36),(.135,.19),'53555b',16,sharp=.68)
 blade((s*.41,5.8,1.83),(s*.96,6.22,1.24),.19)
 bulk((s*.44,5.14,2),(s*.81,5.41,1.44),(.24,.24),scale,18)
 bulk((s*.16,5.29,2.28),(s*.459,5.29,2.55),.17,scale,16)
 bulk((s*.317,5.3,2.581),(s*.431,5.34,2.51),(.058,.058),'11111a',14,.021)
 for k in range(4):
  blade((s*.61,5.59-k*.189,1.49),(s*(1.18-.072*k),5.67-k*.33,.84+k*.054),.217,False,bend=(s*.05,.04,.01))
  seam((s*.79,5.52-k*.161,1.51),(s*.98,5.53-k*.28,1.19),.021)
 # recurved horns with growth rings
 path=[];colors=[]
 for j in range(47):
  t=j/46;f=(1-t)**.69
  a=t*2.15
  r=(.365+.038*cos(2*pi*j/3))*f+.003
  path.append((s*(.616+1.03*sin(a)),5.77+1.41*t**1.53,1.15-.91*sin(a*1.51),r,.9*r))
  colors.append(tuple((1-t)*rgb('483731')+t*rgb('ffe4b3')-(.5+.5*cos(2*pi*j/3))*23*f))
 sweep(path,colors,18,.034,.063,(0,1,0),twist=.84)
 for j in range(5):
  a=j*pi*.26
  blade((s*(.68+.27*sin(a)),5.76+.31*cos(a),1.27),(s*(.85+.38*sin(a)),5.81+.38*cos(a),.71),.145)
 for j in range(7):
  z=2.47-.125*j;x=.406+.088*sin(j*.53)
  fang((s*x,5.076,z),(s*(x+.026),4.92-R(.032,.077),z+.024),.062)
 fang((s*.438,5.121,2.36),(s*.51,4.596,2.31),.119,(s*.045,0,.076))
 for j in range(3):
  x=.063+j*.125
  fang((s*x,5.03,2.523-.074*j/3),(s*x,4.86+R(-.03,.04),2.538-.074*j/3),.064)
for j in range(5):
 blade((0,5.67+j*.102,1.95-.28*j),(0,6.05+j*.161,1.75-.37*j),.129+.029*j,j>=3)
pivot('Jaw','Skull',[0,4.99,1.41])
bulk((0,4.85,1.18),(0,4.615,2.53),(.496,.202),skin,24,sharp=.61)
bulk((0,4.973,1.42),(0,4.738,2.442),(.417,.112),'7b3031',20)
for s in [-1,1]:
 bulk((s*.348,4.583,2.417),(s*.603,5.102,1.29),(.18,.186),scale,16)
 for j in range(6):
  z=2.39-j*.134;y=4.705+j*.033
  fang((s*.386,y,z),(s*.399,y+R(.135,.19),z+.02),.06)
 for j in range(3):
  x=.065+j*.118
  fang((s*x,4.708,2.459),(s*x,4.844,2.506),.054)
 for j in range(4):
  blade((s*(.09+j*.09),4.527+j*.03,2.29-.11*j),(s*(.16+j*.15),4.14+j*.09,2.18-.18*j),.114)
for s,S in [(-1,'R'),(1,'L')]:
 pivot('Shoulder.'+S,'Chest',[s*1.45,4.42,0])
 bulk((s*1.32,4.96,-.18),(s*2.16,3.03,.33),(.662,.743),skin,26)
 bulk((s*1.22,4.61,.05),(s*2.23,4.18,-.03),(.892,.932),rock,26)
 bulk((s*1.64,4.24,.52),(s*2.01,3.23,.82),(.454,.366),scale,18)
 for j in range(3):
  for k in range(6):
   a=k*.57+.14*j-.33;l=R(.73,1.26)*(1-.23*j)
   p=(s*(1.68+(.62+.11*j)*sin(a)),4.81-j*.283,(.68+.05*j)*cos(a))
   q=A(p)+[s*l*(.46*sin(a)+.3),l*(1.17-.35*j),l*(.45*cos(a)-.61)]
   blade(p,q,.352-.028*j,j==0 and k>0,axis=(0,0,1),bend=(.02*s,.1,.048))
 for j in range(5):
  a=j*.39
  blade((s*(1.67+.41*sin(a)),3.98,.64*cos(a)),(s*(1.87+.68*sin(a)),3.53,.84*cos(a)),.24)
 pivot('Elbow.'+S,'Shoulder.'+S,[s*2,3.29,.32])
 bulk((s*2,3.46,.13),(s*2.29,2.07,1.41),(.621,.654),skin,26)
 for j in range(5):
  for k in range(4):
   a=k*.57-.1
   p=(s*(2+.08*j+.49*cos(a)),3.1-j*.168-.32*sin(a),.46+j*.175-.37*sin(a))
   q=A(p)+[s*(.33*cos(a)+.09),.49-j*.051,-.67-.31*sin(a)]
   blade(p,q,.258-j*.017,k==0 and j%2==0)
 for j in range(4):
  bulk((s*(1.72+j*.183),3.09,1),(s*(2.04+j*.14),2.26,1.544-j*.045),.172,rock,12)
 pivot('Wrist.'+S,'Elbow.'+S,[s*2.27,2.27,1.27])
 bulk((s*2.23,2.49,1.13),(s*2.294,1.71,1.694),(.49,.376),skin,18,sharp=.76)
 for j in range(4):
  x=s*(1.97+j*.235);y=1.891+.09*abs(j-1);z=1.703-.142*(j-1.1)**2
  bulk((x,y+.32,z-.101),(x+s*.078,y-.308,z+.195),.184,scale,14,sharp=.79)
  blade((x,y+.06,z+.214),(x+s*.05,y+.46,z+.132),.126)
  fang((x+s*.066,y-.149,z+.164),(x-s*.087,y-.68+.07*abs(j-1),z+.086),.139,(s*.04,-.059,.131))
 bulk((s*1.96,2.14,1.32),(s*1.56,1.762,1.636),.204,scale,16)
 fang((s*1.651,1.89,1.553),(s*1.694,1.442,1.786),.132,(-.115*s,0,.043))
 dz=.22*s
 pivot('Hip.'+S,'Hips',[s*.76,2.28,-.22])
 bulk((s*.69,2.92,-.62),(s*1.274,1.17,.649+dz),(.786,.956),skin,32)
 bulk((s*.72,2.495,.13),(s*1.16,1.55,.76+dz),(.535,.42),rock,20)
 for j in range(4):
  y=2.43-.22*j
  for k in range(5):
   a=.31+k*.52
   blade((s*(.94+.633*sin(a)),y,.755*cos(a)+dz-.164+j*.097),(s*(1.05+.83*sin(a)),y+.41,1.17*cos(a)+dz-.595+j*.087),.27)
 pivot('Knee.'+S,'Hip.'+S,[s*1.136,1.49,.39+dz])
 bulk((s*1.112,1.914,.469+dz),(s*1.258,.321,-.09+dz),(.526,.516),rock,22)
 bulk((s*1.13,1.889,.661+dz),(s*1.282,1.035,.662+dz),(.487,.359),scale,20,sharp=.675)
 for j in range(3):
  for k in range(5):
   a=.662*k-.58
   blade((s*(1.202+.395*sin(a)),1.42-j*.252,(.46+dz-.124*j)+.472*cos(a)),(s*(1.2+.554*sin(a)),1.087-j*.251,.346+dz-.144*j+.525*cos(a)),.183)
 pivot('Ankle.'+S,'Knee.'+S,[s*1.243,.526,.097+dz])
 sweep([(s*1.29,.024,.285+dz,.564,.721),(s*1.29,.193,.285+dz,.605,.771),(s*1.261,.481,.175+dz,.511,.642),(s*1.258,.73,.068+dz,.388,.392),(s*1.258,.857,.048+dz,.238,.246)],skin,24,.059)
 for j in range(4):
  x=1.248+.259*(j-1.5);z=.951+dz-.119*(j-1.46)**2
  x1=x+.118*(j-.82)
  bulk((s*x,.276,.282+dz),(s*x1,.183,z+.237),(.253,.216),scale,16)
  fang((s*x1,.209,z-.02),(s*(x1+.105*(j-.68)),.052,z+.58),.194,(s*.012,.057,.081))
  for k in range(3):
   blade((s*(x1-.022*k),.344+.048*k,z-.16*k),(s*(x1-.043*k),.483+.089*k,z-.181-.197*k),.131)
# jointed tail, arc length about 7 units
path=A([(0,2.12,-.6),(0,1.78,-1.34),(.02,1.23,-2.08),(.2,.766,-2.872),(.638,.463,-3.519),(1.311,.411,-3.926),(2.181,.421,-4.123),(3,.584,-4.03),(3.724,.897,-3.537),(4.128,1.289,-2.905),(4.141,1.716,-2.244)])
for j,(p,q) in enumerate(zip(path,path[1:])):
 pivot('Tail.%02d'%j,'Hips' if j==0 else 'Tail.%02d'%(j-1),p)
 d=q-p;r=.654*(.837**j)+.097
 u=unit(np.cross(d,[0,1,0]));v=unit(np.cross(u,d))
 sweep([[*(p+d*t),f*r] for t,f in [(-.34,.48),(-.15,.88),(.14,1),(.41,.964),(.77,.898),(1.05,.787),(1.19,.437)]],skin,22,.054,.066,axis=u)
 for k in range(-3,4):
  a=k*.78;w=cos(a)*v+sin(a)*u
  blade(p+d*.13+w*r*.69,p+d*.95+w*r*(1.79 if k==0 else 1.22),r*.369,k==0,axis=u)
for s in [-1,1]:
 for k in [0,1,2]:
  w=(v if k==1 else u)*s
  blade(q-d*(k*.29)+w*.065,q+d*(1.112-.28*k)+w*(.441-.06*k),.145,k!=1)
blade(q-d*.31,q+d*1.532,.262,True)
for j in joints.values():
 p=A(j['p'])-A(j['pivot'])
 assert len(p)<65536
 j['v']=len(p)
 j['p']=base64.b64encode((p*4096).round().astype('<i2').tobytes()).decode()
 j['c']=base64.b64encode(A(j['c']).astype('u1').tobytes()).decode()
 j['i']=base64.b64encode(A(j['i']).astype('<u2').tobytes()).decode()
print(sum(j['v'] for j in joints.values()),'vertices in',len(joints),'joints')
json.dump(joints,open('joints.json','w'),separators=(',',':'))
