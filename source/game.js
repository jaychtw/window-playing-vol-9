'use strict';
const T=THREE,$=id=>document.getElementById(id),V=(...p)=>new T.Vector3(...p),PI=Math.PI,{sin,cos,abs,min,max,pow}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const view=$('view'),scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.08,180),renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true,powerPreference:'high-performance'});
const obj=(p=scene)=>{let o=new T.Group();p.add(o);return o},mesh=(p,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
let seed=17;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let W,H,narrow,baseDist,night=false;
const B=/*MODEL*/,J={},parts=[],figure=obj();
let yaw=.795,tilt=.13,zoom=1,panX=0,panY=0,eyeX=0,eyeY=0;
function decode(b,T){let a=atob(b),buf=new Uint8Array(a.length);for(let i=0;i<a.length;i++)buf[i]=a.charCodeAt(i);return new T(buf.buffer)}
function noiseTexture(){
 const size=256,tex=new Uint8Array(size*size),a=new Float32Array(size*size)
 for(let n of [8,16,32,64,128,256]){
  let grid=Float32Array.from({length:n*n},()=>rand()-.5),at=(x,y)=>grid[(y%n)*n+(x%n)]
  for(let i=0;i<a.length;i++){
   let x=i%size*n/size,y=(i/size|0)*n/size,u=x|0,v=y|0
   a[i]+=lerp(lerp(at(u,v),at(u+1,v),x-u),lerp(at(u,v+1),at(u+1,v+1),x-u),y-v)*(.38*(8/n)**.25)
  }
 }
 for(let i=0;i<a.length;i++)tex[i]=clamp(128+a[i]*340,0,255)
 let t=new T.DataTexture(tex,size,size,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const basalt=new T.ShaderMaterial({uniforms:{noiseTex:{value:noiseTexture()},heat:{value:0},pulse:{value:0},sun:{value:1}},vertexShader:`
attribute vec4 paint; varying vec4 col; varying vec3 norm,pos,local,world,ln;
void main(){
 col=paint; norm=normalMatrix*normal;ln=normal;local=position;world=(modelMatrix*vec4(position,1.)).xyz;
 vec4 p=modelViewMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*p;
}`,fragmentShader:`
varying vec4 col;varying vec3 norm,pos,local,world,ln;
uniform sampler2D noiseTex;uniform float heat,pulse,sun;
float rock(vec3 p,vec3 w){
 return dot(w,vec3(texture2D(noiseTex,p.yz).r,texture2D(noiseTex,p.xz).r,texture2D(noiseTex,p.xy).r));
}
void main(){
 vec3 n=normalize(norm),v=normalize(-pos),w=pow(abs(ln),vec3(4.));w/=max(.001,w.x+w.y+w.z);
 float stone=rock(local*.7,w)*.6+rock(local*2.4,w)*.4;
 float ridges=abs(stone-.5);
 vec3 dx=dFdx(pos),dy=dFdy(pos);
 vec3 a=cross(dy,n),b=cross(n,dx);float det=dot(a,dx);
 vec3 grad=sign(det)*(dFdx(ridges)*a+dFdy(ridges)*b);
 n=normalize(n-.016*grad/max(abs(det),.00000001));
 vec3 L=normalize(vec3(-.72,.92,.52)),R=normalize(vec3(.58,.52,-.72)),F=normalize(vec3(-.8,.38,-.5));
 float top=max(dot(n,L),0.),rim=max(dot(n,R),0.),frost=max(dot(n,F),0.),f=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 gold=mix(vec3(.35,.72,1.),vec3(1.,.36,.083),sun),base=pow(col.rgb,vec3(2.1))*(.43+stone*.68);
 float ao=clamp(.36+.20*world.y,.34,1.);
 vec3 c=base*(vec3(.15,.185,.255)+vec3(1.63,1.92,2.26)*top+gold*rim*4.+vec3(.6,.28,.2)*max(0.,-n.y));
 c+=vec3(.62,.79,1.)*(.135*pow(max(dot(normalize(L+v),n),0.),19.)+.45*frost*frost*frost+.12*f);
 c+=gold*(.8*pow(rim,3.)+1.35*pow(max(dot(normalize(R+v),n),0.),13.)+f*rim*.68);
 c*=ao*(.60+stone*.67);
 c+=vec3(1.,.14,.01)*pulse*(.2+.38*max(0.,-n.y));
 float flame=col.a;
 c+=mix(vec3(1.,.072,.003),vec3(1.,.63,.14),pow(flame,3.))*flame*flame*(1.08+heat*3.6);
 c+=vec3(.65,.11,.02)*heat*(.1+rim*.25+flame*.45);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`});
for(let [name,j] of Object.entries(B)){
 let root=J[name]=obj(J[j.parent]||figure);root.name=name;
 root.position.fromArray(j.pivot);if(j.parent)root.position.sub(V(...B[j.parent].pivot));root.userData.rest=root.position.clone()
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(j.p,Int16Array),x=>x/4096),3));
 g.setAttribute('paint',new T.BufferAttribute(decode(j.c,Uint8Array),4,true));
 g.setIndex(new T.BufferAttribute(decode(j.i,Uint16Array),1));g.computeVertexNormals();
 const o=mesh(root,g,basalt);parts.push(o);o.name=name;
}
J.Skull.rotation.y=.22
function sky(){
 const c=$('sky'),k=c.getContext('2d');c.width=W;c.height=H;seed=1113
 const ramp=(g,stops)=>{stops.forEach(([h,v])=>g.addColorStop(h,v));k.fillStyle=g;k.fillRect(0,0,W,H)}
 ramp(k.createLinearGradient(0,0,0,H),[[0,'#101927'],[.35,'#3c4a59'],[.55,'#a76655'],[.7,'#dd8353'],[.81,'#392d34'],[1,'#070d15']])
 let x=W*(narrow?.666:.668),y=H*.389,r=min(W*(narrow?.38:.284),H*.275)
 ramp(k.createRadialGradient(x,y,0,x,y,r*2.08),[[0,'#ff9855'],[.46,'#ff7048b0'],[.71,'#ed582033'],[1,'#ff6e2d00']])
 let g=k.createLinearGradient(0,y-r,0,y+r);g.addColorStop(0,'#ffdfa0');g.addColorStop(.4,'#ffa658');g.addColorStop(1,'#fc4215')
 k.fillStyle=g;k.beginPath();k.arc(x,y,r,0,2*PI);k.fill()
 // Layered haze, stretched horizontally to suggest wind over the skyline
 const cloud=document.createElement("canvas");cloud.width=420;cloud.height=260;let cc=cloud.getContext("2d")
 for(let n=6;n<=384;n*=2){
  let buffer=document.createElement("canvas");buffer.width=n;buffer.height=2*n
  let ctx=buffer.getContext("2d"),img=ctx.createImageData(n,n*2)
  for(let i=0;i<img.data.length;i+=4){
   let v=rand();img.data.set([v*235,v*216,v*202,255],i)
  }
  ctx.putImageData(img,0,0);cc.globalAlpha=n===6?1:.36;cc.drawImage(buffer,0,0,420,260)
 }
 k.globalCompositeOperation='overlay';k.globalAlpha=.35;k.drawImage(cloud,0,0,W,H);k.globalAlpha=1;k.globalCompositeOperation='source-over'
 for(let layer=0;layer<5;layer++){
  const bw=H*(.013+.007*layer)
  for(let i=-bw;i<W;){
   let w=bw*(rand()+.48),h=(.02+rand()**2*.163)*H,top=H*(.689+layer*.048)-h;
   k.fillStyle=['#5a34365e','#44323cc0','#24212be0','#131b26','#0e141c'][layer];k.fillRect(i,top,w,H-top)
   k.fillRect(i+w*.19,top-w*.15,w*.49,w*.165)
   if(rand()<.25){k.fillRect(i+w*.44,top-w*.78,1,w*.8);k.fillStyle='#ff673d';k.fillRect(i+w*.44,top-w*.78,1.4,1.7)}
   for(let m=0;m<22;m++){k.fillStyle=rand()<.5?'#ffa5516a':'#ffd39b59';k.fillRect(i+rand()*w,top+rand()*h,rand()*2+.5,1)}
   i+=w+rand()*bw*.13
  }
 }
 ramp(k.createLinearGradient(0,0,0,H),[[0,'#05091055'],[.2,'#00000000'],[.505,'#ff865000'],[.664,'#f596673d'],[.816,'#07101a58'],[1,'#070e18']])
 ramp(k.createLinearGradient(0,0,W,0),[[0,'#080e18e8'],[.26,'#0c121d80'],[.58,'#10152100'],[.81,'#1015200c'],[1,'#080f195e']])
 if(night){
  let img=k.getImageData(0,0,W,H),p=img.data
  for(let i=0;i<p.length;i+=4){
   let b=(p[i]*.35+p[i+1]*.53+p[i+2]*.12)/255
   p[i]=6+196*b**2.45;p[i+1]=12+212*b**1.66;p[i+2]=21+250*b**1.26
  }
  k.putImageData(img,0,0)
  for(let i=0;i<360;i++){k.fillStyle='rgba(209,235,255,'+rand()*.69+')';k.fillRect(rand()*W,rand()*H*.44,1.2,1.2)}
 }
}
function resize(){
 W=innerWidth;H=innerHeight;narrow=W/H<.92
 cam.aspect=W/H;baseDist=max(narrow?12.4:10.56,(narrow?10.35:12.72)/cam.aspect)/(2*Math.tan(cam.fov*PI/360))
 renderer.setPixelRatio(min(2,devicePixelRatio));renderer.setSize(W,H,false);sky()
}
resize();onresize=resize
function draw(){
 let d=baseDist/zoom*(1+cinema)
 let target=V(0,3.42,0);cam.position.copy(target).add(V(sin(yaw)*cos(tilt)*d,sin(tilt)*d,cos(yaw)*cos(tilt)*d))
 let wobble=reduced?0:shake*min(W,H)*.009
 cam.lookAt(target);cam.setViewOffset(W,H,-W*(narrow?-.059:.075)-panX+wobble*sin(clock*88),H*(narrow?editing?.047:.01:.018)-panY+wobble*cos(clock*75),W,H)
 renderer.render(scene,cam)
}
const icons={
roar:'M5 12 3 4l8 4 5-3 7 4-1 4 7 2-2 5-4-1-2 3-1-4-6-1-3 4 3 4 8-2-1 5-12 1-5-6 1-5-3-2z M14 12l3 1m10-4 2-3m1 6 3-1',
slam:'M12 17 6 12l3-5 4 1 2-4 5 2 4-1 5 4-3 9-7 4-7-1-3-5 6-3 5 2-1 3-4 1 M14 8l3 4m3-6 2 5 M3 18l4 5-5 2 7 1m6-2-4 6m8-5 2 5m6-10 4 3-6 2 4 4',
tail:'M4 26c12 3 24-2 24-13C28 5 17 3 14 9c-3 6 5 8 6 3M4 26c16-3 21-9 19-15-2-4-5-1-3 1M6 22l5-4 1 3M11 9l-1-5 6 2m7-1 4-2 1 6m1 4 3 3-5 2M17 21l3 4m1-7 4 3',
blast:'M3 14h6l-3-6 7 4 2-9 4 10 7-6-3 8 9 2-8 3 4 7-8-4-2 8-4-9-7 5 3-7-8-2 9-1 M13 17l3-4 4 5-3 3z',
sound:'M3 9v6h4l5 4V5L7 9z M16 9q3 3 0 6 M19 6q6 6 0 12',
mute:'M3 9v6h4l5 4V5L7 9zM16 10l5 5m0-5-5 5',
full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
exit:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
pose:'M3 6h8m5 0h5M3 12h2m5 0h11M3 18h11m5 0h2M16 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M10 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M19 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
auto:'M7 10 3 13l4 3M4 13c3 5 17 4 18-1 .5-3-6-5-11-4M12 3v18',
center:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
photo:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
back:'M6 6l12 12M6 18 18 6',reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
drag:'M3 12h18m-5-4 5 4-5 4M8 8l-5 4 5 4M12 3v18m-3-15 3-3 3 3M9 18l3 3 3-3'
}
const svg=(n,size=24)=>'<svg aria-hidden="true" viewBox="0 0 '+size+' '+size+'"><path d="'+icons[n]+'"/></svg>';
let zh=false,audioOn=true,auto=false,editing=false;
const tr=(en,cn)=>zh?cn:en,actions=['roar','slam','tail','blast'];
function label(id,icon,txt,visible=false){
 let b=$(id);b.setAttribute('aria-label',txt);b.title=txt;b.innerHTML=(icon?svg(icon):'')+(visible?txt:'')
}
function labels(){
 document.documentElement.lang=zh?'zh-Hant':'en'
 $('type').textContent=tr('Volcanic titan','火山巨獸')
 $('moves').innerHTML=actions.map((name,i)=>'<button id="'+name+'">'+svg(name,34)+tr(['Roar','Ground slam','Tail sweep','Magma burst'][i],['咆哮','撼地重擊','尾部橫掃','熔岩爆發'][i])+'<kbd>'+(i+1)+'</kbd></button>').join('')
 actions.forEach((n,i)=>$(n).onclick=()=>play(i))
 label('lang',null,tr('繁','EN'),true);$('lang').title=tr('繁體中文','English')
 label('sound',audioOn?'sound':'mute',audioOn?tr('Mute','靜音'):tr('Enable sound','開啟音效'))
 label('full',document.fullscreenElement?'exit':'full',tr('Full screen','全螢幕'))
 label('poseBtn','pose',tr('Edit pose','調整姿勢'),true)
 label('auto','auto',tr('Auto rotate','自動旋轉'));label('center','center',tr('Reset view','重設視角'))
 label('photo','photo',tr('Save photo','儲存相片'));label('back','back',tr('Done','完成'))
 label('light','light',tr('Switch lighting','切換燈光'))
 $('hint').innerHTML=svg('drag')+tr('Drag to orbit<i></i>Scroll to zoom','拖曳旋轉<i></i>滾動縮放')
 $('poseTitle').textContent=tr('Edit pose','調整姿勢')
 $('dragTip').textContent=tr('Drag a body part to pose it. Drag the sky to orbit.','拖曳任一部位調整姿勢。拖曳天空旋轉視角。')
 label('resetPose','reset',tr('Reset pose','重設姿勢'),true)
}
labels()
const basic=(color,opts={})=>new T.MeshBasicMaterial({color,...opts})
function texture(size,paint){
 let c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const soft=texture(128,(k,n)=>{let g=k.createRadialGradient(64,64,0,64,64,64);[[0,1],[.19,.75],[.48,.28],[1,0]].forEach(([x,a])=>g.addColorStop(x,'rgba(255,255,255,'+a+')'));k.fillStyle=g;k.fillRect(0,0,n,n)})
const groundTex=texture(1024,(k,n)=>{
 k.fillStyle='#191f28';k.fillRect(0,0,n,n)
 for(let i=0;i<30000;i++){k.fillStyle=rand()<.5?'#49505b33':'#03080f88';k.fillRect(rand()*n,rand()*n,rand()*5,rand()*3)}
 for(let i=0;i<2;i++){
  for(let x=64;x<n;x+=128){
   k.fillStyle='#0d131c';k.fillRect(x-13,0,26,n)
   k.fillStyle='#343135';k.fillRect(x-12,0,1,n);k.fillRect(x+11,0,1,n)
   for(let y=3;y<n;y+=10){k.fillStyle='#9e8363a6';k.fillRect(x,y,1,4)}
   for(let y=64;y<n;y+=128){k.fillStyle='#292e37';k.fillRect(x-11,y-11,22,22)}
  }k.translate(n,0);k.rotate(PI/2)
 }
 for(let j=0;j<90;j++){
  let x=rand()*n,y=rand()*n,dx=rand()-.5,dy=rand()-.5;k.lineWidth=rand()*2;k.strokeStyle='#04080d';k.beginPath();k.moveTo(x,y)
  for(let t=0;t<18;t++){x+=dx*16+rand()*13-6;y+=dy*16+rand()*13-6;k.lineTo(x,y)}k.stroke()
 }
})
let base=obj()
function disc(r,h,y,c){return mesh(base,new T.CylinderGeometry(r,r,h,128),basic(c),0,y,0)}
disc(5.95,.34,-.2,0x10131a);disc(5.995,.058,-.056,0x404048);disc(5.968,.025,-.158,0xf05a2d);disc(5.8,.22,-.456,0x080b10)
let land=mesh(base,new T.CircleGeometry(5.94,128),basic(0xffffff,{map:groundTex}));land.rotation.x=-PI/2
function shadow(x,z,w,h,opacity){let o=mesh(base,new T.PlaneGeometry(w,h),basic(0x020407,{map:soft,transparent:true,depthWrite:false,opacity}),x,.014,z);o.rotation.x=-PI/2}
shadow(0,0,10,9,.94)
for(let s of [-1,1])shadow(s*1.29,.57+.22*s,3.64,3.79,1)
const windows=[0,1,2,3].map(i=>texture(128,(k,n)=>{
 k.fillStyle=['#1e242d','#252932','#151d28','#121925'][i];k.fillRect(0,0,n,n)
 for(let x=4;x<124;x+=i==3?23:17){
  for(let y=3;y<128;y+=10){
   k.fillStyle=rand()<.19?['#f99d61','#e46936','#fff6c5','#85868a'][rand()*4|0]:'#0c111c'
   k.fillRect(x,y,10,4)
  }
 }
 k.fillStyle='#683923';k.fillRect(0,0,2,n)
}))
let buildings=[],box=new T.BoxGeometry(),mat=windows.map(map=>basic(0xffffff,{map})),topMat=basic(0x393d45),beacon=basic(0xff4f2f)
for(let i=0;i<72;i++){
 let a=i*2.4,r=4.13+rand()*1.41,x=r*sin(a),z=r*cos(a)
 if((z<-.02&&x>-.26)||(z>2.7&&abs(x)<1.95))continue
 if(buildings.some(b=>b.position.distanceTo(V(x,0,z))<.445))continue
 const o=obj(base);o.position.set(x,0,z);buildings.push(o)
 let w=.25+rand()*.29,h=(.24+rand()**1.6*(z<.6?1.37:.58))*(x>0&&z>0?.71:1),m=mat[i%4]
 o.userData={h,a,w,hit:0}
 mesh(o,box,m,0,h*.5,0).scale.set(w,h,w*.84)
 mesh(o,box,topMat,0,h+.01,0).scale.set(w*1.03,.031,w*.88)
 if(i%4==0){mesh(o,box,topMat,0,h+.14,0).scale.set(.018,.27,.018);mesh(o,box,beacon,0,h+.285,0).scale.setScalar(.031)}
}
