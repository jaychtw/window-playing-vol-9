// Gesture layer. Each joint exposes two or three constrained Euler channels.
const config={
 Hips:['Waist','腰部',[14,37,12]],Chest:['Chest','胸部',[26,36,19]],Neck:['Neck','頸部',[26,38,21]],Skull:['Head','頭部',[27,56,25]],Jaw:['Jaw','下顎',[[-4,44],0,0]],
 Shoulder:['Arm','手臂',[[-115,40],46,[-12,102]]],Elbow:['Forearm','前臂',[[-66,24],50,24]],Wrist:['Claws','前爪',[45,60,36]],
 Hip:['Thigh','大腿',[[-47,23],32,[-12,32]]],Knee:['Shin','小腿',[[-13,53],15,0]],Ankle:['Foot','腳掌',[25,44,12]],Tail:['Tail','尾部',[16,29,12]]
}
let selection='Skull',pose={},ray=new T.Raycaster(),pointers=new Map(),grab=null,duo=null,shake=0,flash=0,cinema=0,df=0;
const deg=PI/180,token=n=>n.split('.')[0],side=n=>n.endsWith('.R')?-1:1;
const angles=(n,i)=>{let l=config[token(n)][2][i];return Array.isArray(l)?l:[-l,l]}
function clearPose(){for(let n in J)pose[n]=[0,n==='Skull'?12:0,0]}
clearPose()
function populate(){
 $('part').setAttribute('aria-label',tr('Joint','關節'))
 $('part').innerHTML=Object.keys(J).map(n=>{
  let [id,ext]=n.split('.'),c=config[id],label=tr(c[0],c[1])
  if(id==='Tail')label+=' '+(+ext+1)
  else if(ext)label=tr((ext==='L'?'Left ':'Right '),(ext==='L'?'左':'右'))+label
  return '<option value="'+n+'">'+label+'</option>'
 }).join('');select(selection)
}
function select(n){
 selection=n;$('part').value=n;$('sliders').innerHTML=''
 for(let i=0;i<3;i++){
  let [l,h]=angles(n,i);if(!h)continue
  let name=n==='Jaw'?tr('Open','開合'):tr(['Pitch','Turn','Tilt'][i],['俯仰','轉向','側傾'][i])
  let a=document.createElement('label');a.innerHTML='<span class="row">'+name+'<output id="val'+i+'"></output></span><input aria-label="'+name+'" id="slider'+i+'" type="range" min="'+l+'" max="'+h+'">'
  $('sliders').appendChild(a);$('slider'+i).oninput=e=>{pose[n][i]=+e.target.value;syncValues()}
 }
 syncValues()
}
function syncValues(){
 for(let i=0;i<3;i++)if($('slider'+i)){
  $('val'+i).textContent=Math.round(pose[selection][i])+'°';$('slider'+i).value=pose[selection][i]
 }
}
function panel(v){
 editing=v;$('home').hidden=v;$('posePanel').hidden=!v
 if(v){stopAction();setAuto(false);populate()}
}
$('poseBtn').onclick=()=>panel(true);$('back').onclick=()=>panel(false);$('resetPose').onclick=()=>{clearPose();syncValues()}
$('part').onchange=e=>select(e.target.value)
function setAuto(a){auto=a;$('auto').classList.toggle('on',a);$('auto').setAttribute('aria-pressed',a)}
function home(){setAuto(false);yaw=.795;tilt=.13;zoom=1;panX=panY=0}
$('center').onclick=home;$('auto').onclick=()=>setAuto(!auto)
$('light').onclick=()=>{night=!night;sky();basalt.uniforms.sun.value=night?0:1;$('light').classList.toggle('on',night);$('light').setAttribute('aria-pressed',night)}
$('lang').onclick=()=>{zh=!zh;labels();populate();freeze(frozen)}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{focusMode()}}
document.onfullscreenchange=labels
function focusMode(){document.body.classList.toggle('focus');if(document.body.classList.contains('focus'))panel(false)}
if(!document.fullscreenEnabled)$('full').onclick=focusMode
$('photo').onclick=()=>{
 draw();let c=document.createElement('canvas');c.width=view.width;c.height=view.height
 let k=c.getContext('2d');k.drawImage($('sky'),0,0,c.width,c.height);k.drawImage(view,0,0)
 c.toBlob(b=>{if(!b)return;let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='Caldera-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)})
}
function fingerPair(){
 let [p,q]=pointers.values()
 return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(p.x-q.x,p.y-q.y)}
}
function magnify(z,x,y){
 let old=zoom;zoom=clamp(z,.61,2.65)
 let dx=x-W*(narrow?.441:.575)-panX,dy=y-H*(narrow?.494:.482)-panY
 panX=clamp(panX+dx*(1-zoom/old),-W,W);panY=clamp(panY+dy*(1-zoom/old),-H,H)
}
view.oncontextmenu=e=>e.preventDefault()
view.onpointerdown=e=>{
 setAuto(false);view.setPointerCapture(e.pointerId)
 let x=e.clientX,y=e.clientY;pointers.set(e.pointerId,{x,y});grab=null;
 if(pointers.size>=2){duo=fingerPair();return}
 if(e.button===2||e.shiftKey){grab={pan:true};return}
 ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},cam)
 let hit=ray.intersectObjects(parts,false)[0]
 if(hit&&!current){
  let n=hit.object.name;select(n)
  grab={n,base:[...pose[n]],x,y}
  if(editing)highlight(n)
 }
}
function highlight(n){
 let o=parts.find(o=>o.name===n);if(!o)return
 const outline=mesh(o,o.geometry,basic(0xff9a64,{side:T.BackSide,transparent:true,opacity:.7}));outline.scale.setScalar(1.03)
 setTimeout(()=>{o.remove(outline);outline.material.dispose()},230)
}
view.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return
 let x=e.clientX,y=e.clientY,dx=x-p.x,dy=y-p.y;p.x=x;p.y=y
 if(pointers.size>=2){
  let t=fingerPair();if(duo){magnify(zoom*t.d/max(1,duo.d),t.x,t.y);panX+=t.x-duo.x;panY+=t.y-duo.y}duo=t
 }else if(grab?.pan){panX+=dx;panY+=dy}
 else if(grab?.n){
  let n=grab.n,sensitivity=190/min(W,H)
  let horizontal=['Shoulder','Hip'].includes(token(n))?2:1
  for(let i of [0,horizontal]){
   let delta=(i===0?(y-grab.y):(x-grab.x)*(horizontal===2?-side(n):1))*sensitivity
   pose[n][i]=clamp(grab.base[i]+delta,...angles(n,i))
  }syncValues()
 }else{yaw-=dx*.008;tilt=clamp(tilt+dy*.006,-.04,1.29)}
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{pointers.delete(e.pointerId);grab=null;duo=null}
view.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.0012),e.clientX,e.clientY)}
onkeydown=e=>{
 if(e.key==='Escape'){document.body.classList.remove('focus');panel(false);return}
 if(e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.repeat&&'1234pfr'.includes(e.key))return
 if('1234'.includes(e.key)){panel(false);play(+e.key-1)}
 if(e.code==='Space'&&current&&!e.repeat&&!e.target.matches('button')){e.preventDefault();freeze(!frozen)}
 if(e.key==='p')panel(!editing)
 if(e.key==='f')focusMode()
 if(e.key==='r')home()
 if(e.key==='ArrowLeft')yaw+=.12
 if(e.key==='ArrowRight')yaw-=.12
 if(e.key==='ArrowDown')tilt=max(-.04,tilt-.1)
 if(e.key==='ArrowUp')tilt=min(1.29,tilt+.1)
 if(e.key==='+'||e.key==='=')magnify(zoom*1.16,W/2,H/2)
 if(e.key==='-')magnify(zoom/1.16,W/2,H/2)
}
populate()
// Synthesized impact, low brass, breath and grit
let ac,bus,hiss
function audio(){
 if(!audioOn||!window.AudioContext)return
 if(!ac){
  ac=new AudioContext();let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-13;limiter.ratio.value=8;limiter.connect(ac.destination)
  bus=ac.createGain();bus.gain.value=.53;bus.connect(limiter)
  hiss=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);let d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 if(ac.state==='suspended')ac.resume()
}
function tone(type,f,g,d,vol,delay=0,attack=.03){
 if(!ac||!audioOn)return
 let t=ac.currentTime+delay,node,env=ac.createGain(),freq
 if(type==='noise'){
  node=ac.createBufferSource();node.buffer=hiss;let filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=2.9;freq=filter.frequency;node.connect(filter);filter.connect(env)
 }else{
  node=ac.createOscillator();node.type=type;freq=node.frequency;node.connect(env)
 }
 freq.setValueAtTime(f,t);freq.exponentialRampToValueAtTime(g,t+d)
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+d)
 env.connect(bus);node.start(t);node.stop(t+d+.05)
}
function boom(v=1){tone('sine',129,24,1.4,.97*v,0,.003);tone('noise',1300,48,2.4,1.54*v,0,.013);tone('noise',4400,240,.78,.38*v,.05)}
function voice(){for(let f of [54,83,110,163,274])tone('sawtooth',f*1.47,f*.52,2.28,.164,.01,.27);tone('noise',578,166,2.25,.79,.01,.32);tone('noise',3030,541,1.94,.23,.08,.34)}
$('sound').onclick=()=>{audioOn=!audioOn;audio();if(bus)bus.gain.setTargetAtTime(audioOn?.53:0,ac.currentTime,.025);labels();if(audioOn)tone('sine',355,525,.28,.3)}
// Firelight, impact waves and debris
function halo(p,x,y,z,size,color,opacity){
 const o=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
 o.position.set(x,y,z);o.scale.setScalar(size);p.add(o);return o
}
let fire=halo(J.Skull,0,-.5,1.53,2.4,0xff6c17,0),core=halo(J.Skull,0,-.51,1.46,.66,0xffda74,0)
let gems=[]
for(let s of [-1,1]){
 gems.push(halo(J.Skull,.604*s,.26,.977,.53,0xff861b,.49))
 gems.push(halo(J['Shoulder.'+(s>0?'L':'R')],.97*s,1.21,-.35,2.48,0xff5811,.26))
}
let ring=mesh(scene,new T.RingGeometry(.962,1,96),basic(0xffbb77,{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-PI/2;ring.visible=false
let wave=mesh(scene,new T.RingGeometry(.978,1,96),basic(0xffeedb,{transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}));wave.visible=false
let glow=halo(scene,0,0,0,6,0xff6922,0),flare=halo(scene,0,0,0,3,0xffb444,0)
const N=650,shards=new T.InstancedMesh(new T.OctahedronGeometry(1),basic(0xffffff),N),dummy=new T.Object3D(),pigment=new T.Color()
shards.frustumCulled=false;scene.add(shards)
let motes=[],burstAge=9,blastPoint=V(),sweepAge=9
function puff(o,num,energy,hot=1){
 for(let j=0;j<num;j++){
  let r=energy*(.42+rand()*.76),a=rand()*6.283,t=rand()
  motes.push({p:o.clone(),v:V(cos(a)*r,energy*(.31+rand()*1.33),sin(a)*r),life:1,rate:.56+rand()*.83,size:(.018+rand()*.093)*(.64+.36*energy/5),hot:t<hot,color:t<hot?(rand()<.42?0xffde8d:0xff6023):0x353034})
 }
}
function collapse(kind){
 for(let b of buildings){
  let {x,z}=b.position
  if(kind===2&&(z>4.55||x<0))continue
  if(kind===3&&(z<1.6||x<-.8))continue
  if(b.userData.hit>0)continue
  b.userData.hit=.001;b.userData.delay=kind===2?.12*(z+2):.05*rand()
 }
}
function hit(kind){
 burstAge=0;shake=kind===1?1:.76;flash=1;boom();collapse(kind)
 let p=kind===3?V(1.16,.15,4.43):V(0,.12,2.32)
 if(kind===2)p=V(4,.18,1.3)
 ring.position.copy(p);glow.position.copy(p);if(kind===1){for(let s of [-1,1])puff(V(s*2,.15,2.31),75,4.5,.67)}
 else puff(p,130,4.9,.68)
}
function debris(dt,time){
 let count=0
 function bit(p,r,h,color,angle){
  if(count>=N)return
  dummy.position.copy(p);dummy.rotation.set(angle*.27,angle,angle*.45);dummy.scale.set(r,r*h,r);dummy.updateMatrix()
  shards.setMatrixAt(count,dummy.matrix);shards.setColorAt(count++,pigment.set(color))
 }
 for(let b of buildings){
  let d=b.userData;if(!d.hit)continue
  let a=(d.hit+=dt)-d.delay
  if(a<0)continue
  if(!d.broke){puff(V(b.position.x,d.h,b.position.z),10,1.8,.35);d.broke=true}
  let f=ease(a/.42)*(1-ease((a-2.13)/.94))
  b.scale.y=1-.94*f;b.rotation.z=sin(d.a)*f*.57;b.rotation.x=cos(d.a)*f*.5
  if(a>3.1){d.hit=0;d.broke=false}
 }
 for(let i=motes.length-1;i>=0;i--){
  let m=motes[i];m.life-=m.rate*dt
  if(m.life<0||i>N-182){motes.splice(i,1);continue}
  m.v.y-=dt*8;m.p.addScaledVector(m.v,dt)
  if(m.p.y<0){m.p.y=.04;m.v.y*=-.36;m.v.multiplyScalar(.71)}
  bit(m.p,m.size*min(1,m.life*2),m.hot?1.84:1.1,m.color,i+time*3)
 }
 for(let i=0;i<113;i++){
  let a=i*52.74,progress=(time*(.027+.018*sin(i))+a)%1
  let p=V(7*sin(a)+sin(time*.4+i)*.67,progress*9,cos(a)*6)
  bit(p,(.009+.006*sin(11*i+time*1.28))*sin(PI*progress),2.42,i%3?0xff7234:0xffd784,-1.37)
 }
 shards.count=count;shards.instanceMatrix.needsUpdate=true;if(shards.instanceColor)shards.instanceColor.needsUpdate=true
 burstAge+=dt;let t=burstAge
 ring.visible=t<.75;ring.scale.setScalar(8.7*ease(t/.82));ring.material.opacity=.85*max(0,1-t/.75)**2
 glow.material.opacity=1.6*max(0,1-t/.78)**2
}
const lava=obj(),stream=[]
for(let [radius,c,op] of [[.41,0xff3b02,.23],[.29,0xff5813,.44],[.18,0xffc450,.98],[.115,0xfffbe2,1]]){
 const o=mesh(lava,new T.CylinderGeometry(radius*2,radius*.53,1,15,22,true),basic(c,{transparent:true,opacity:op,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
 o.geometry.translate(0,.5,0);o.userData.o=o.geometry.attributes.position.array.slice();stream.push(o)
}
let frozen=false
icons.pause='M5 4h5v16H5zM14 4h5v16h-5z'
icons.resume='M6 3v18l15-9z'
function freeze(value){
 frozen=value; $('pause').classList.toggle('on',value)
 label('pause',value?'resume':'pause',value?tr('Resume','繼續'):tr('Freeze','定格'),true)
 $('pause').setAttribute('aria-pressed',value)
}
$('pause').onclick=()=>freeze(!frozen)
let current=null,clock=0,last=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const ease=t=>(t=clamp(t),t*t*(3-2*t)),span=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
function stopAction(){if(!current)return;freeze(false);$('pause').hidden=true;let b=$(actions[current.id]);b.classList.remove('on');b.style.removeProperty('--progress');current=null}
function play(id){
 audio();stopAction();grab=null;freeze(false);$('pause').hidden=false;
 current={id,t:0,duration:[3.5,3.18,3.56,4.16][id],hit:false,sound:false}
 tone('noise',148,474,1.22,.28);tone('sine',56,89,1,.32)
 if(id===3){tone('triangle',59,495,1.8,.48,0,1.17);tone('noise',126,2244,1.6,.39,0,1.24)}
}
function animate(dt){
 clock+=dt
 if(auto)yaw+=dt*.29
 let id=current?.id??-1,t=0,blend=0,roar=0,up=0,smash=0,whip=0,charge=0,breath=0,power=0,spin=0,recoil=0
 if(current){
  t=current.t+=dt;let duration=current.duration,button=$(actions[id])
  button.classList.add('on');button.style.setProperty('--progress',100*clamp(t/duration)+'%')
  blend=span(t,0,.42,duration-.7,duration)
  if(id===0){
   up=span(t,0,.5,.52,.87);roar=span(t,.47,.92,2.11,3.26);power=roar*.61
   if(t>.53&&!current.sound){current.sound=true;voice();shake=.55}
  }else if(id===1){
   up=span(t,0,.72,.88,1.24);smash=span(t,.88,1.27,1.69,2.78);power=.28*up
   if(t>1.252&&!current.hit){current.hit=true;hit(id)}
  }else if(id===2){
   up=span(t,.05,.74,.84,1.45);whip=span(t,.82,1.53,1.73,3.19);spin=whip-.55*up;power=whip*.38
   if(t>.77&&!current.sound){tone('noise',128,1800,.9,.9,0,.38);current.sound=true}
   if(t>1.45&&!current.hit){current.hit=true;hit(id)}
  }else{
   charge=span(t,0,1.21,1.27,1.61);breath=span(t,1.21,1.47,2.7,3.11);power=clamp(charge+breath)
   recoil=span(t,1.23,1.47,1.49,1.86)
   if(t>1.22&&!current.sound){current.sound=true;tone('noise',3320,192,2.54,1.26);tone('sawtooth',92,38,2.22,.23)}
   if(t>1.56&&!current.hit){current.hit=true;hit(id)}
  }
  if(t>=duration)stopAction()
 }
 let idle=(reduced?0:sin(clock*1.65))*(1-smash),cold=1-blend
 for(let n in J){let a=pose[n],s=side(n);J[n].rotation.set(a[0]*deg*cold,a[1]*deg*cold,a[2]*deg*s*cold,'YXZ')}
 let h=J.Hips,c=J.Chest,head=J.Skull,neck=J.Neck
 h.position.y=h.userData.rest.y-.787*smash-.12*whip
 c.rotation.x+=.012*idle-.157*roar+.5*smash+.086*whip+.048*breath-.117*charge+(id===1?-.173:.116)*up
 c.rotation.y+=.36*spin+.14*charge+.093*breath
 neck.rotation.x+=.018*idle-.32*roar-.15*charge+.12*breath-.29*smash
 head.rotation.y+=.2*blend+.033*idle+.148*roar*sin(4.52*t)-.44*spin+.103*breath
 head.rotation.x+=-.17*roar+.063*roar*sin(t*14)+.163*up*(id===0?1:0)-.18*recoil+.16*breath
 J.Jaw.rotation.x+=.021*(1+idle)+roar*(.66+.036*sin(clock*21))+.15*charge+.6*breath+.23*smash+.13*whip
 for(let s of [-1,1]){
  let side=s===1?'.L':'.R',a=J['Shoulder'+side],el=J['Elbow'+side],wr=J['Wrist'+side]
  a.rotation.z+=s*(.031*idle+.393*roar+.24*whip+.18*charge+.076*breath-.1*smash)
  a.rotation.x+=s*(.043*idle+.36*spin)+.15*roar+.19*breath+(id===1?-1.93*up-.59*smash:0)
  el.rotation.x+=-.23*roar-.26*charge-.23*whip+(id===1?-.48*up+.23*smash:0)
  wr.rotation.z+=s*(.29*roar+.11*whip)
  let crouch=.55*smash+.12*whip
  J['Hip'+side].rotation.x-=crouch;J['Knee'+side].rotation.x+=crouch*1.61;J['Ankle'+side].rotation.x-=crouch*.61
  // Plant foot soles during the preset crouches, preserving the hand-edited stance.
  let thigh=J['Hip'+side],foot=J['Ankle'+side]
  thigh.position.copy(thigh.userData.rest)
  if(crouch>0){
   let shift=V(...B[foot.name].pivot).sub(foot.getWorldPosition(V()))
   thigh.position.addScaledVector(shift,blend)
  }
 }
 for(let i=0;i<10;i++){
  let o=J['Tail.0'+i],delay=t-i*.033
  o.rotation.y+=(reduced?0:.022*sin(clock*1.7-i*.49))+(id===2?(.053*span(delay,0,.66,.77,1.27)-([.68,.34,.18,.02,-.03,-.05,-.1,-.13,-.09,-.03][i])*span(delay,.82,1.42,1.55,3.13)):0)
  o.rotation.x+=(i===0?.235*smash+.044*whip:i===5?-.188*smash-.03*whip:0)
 }
 shake*=Math.exp(-dt*5);flash*=Math.exp(-dt*4.7)
 cinema=blend*(id===1?.138:id===2?.148:.056)
 basalt.uniforms.heat.value=power;basalt.uniforms.pulse.value=flash
 gems.forEach((g,i)=>g.material.opacity=(i%2?.26:.48)+power*.74)
 fire.material.opacity=.035+.22*roar+power*.71;core.material.opacity=.13*roar+power
 let mouth=head.localToWorld(V(0,-.57,1.49))
 wave.visible=roar>.15
 if(wave.visible){let u=((t-.52)*1.96)%1;wave.position.copy(mouth);wave.lookAt(head.localToWorld(V(0,-.57,3)));wave.position.addScaledVector(wave.getWorldDirection(V()),u*2.4);wave.material.opacity=.29*roar*(1-u);wave.scale.setScalar(.21+2.17*u)}
 lava.visible=breath>.001;flare.material.opacity=0
 if(lava.visible){
  const v=V(1.16,.15,4.43).sub(mouth),l=v.length()*ease((t-1.21)/.35)
  lava.position.copy(mouth);lava.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())
  lava.scale.set(breath,l,breath)
  for(let o of stream){
   const a=o.geometry.attributes.position,b=o.userData.o
   for(let j=0;j<a.count;j++){
    let x=b[j*3],y=b[j*3+1],z=b[j*3+2],p=1+.21*sin(y*27-clock*35)+.19*cos(y*69+j*.7-clock*21)
    a.setXYZ(j,x*p+.07*sin(y*20-clock*22),y,z*p+.081*cos(y*22-clock*28))
   }a.needsUpdate=true
  }
  flare.position.copy(mouth).addScaledVector(v,l);flare.material.opacity=breath*1.66
  if(t>1.53&&t<2.96)puff(flare.position,Math.ceil(125*dt),3.56,.88)
 }
 debris(dt,clock)
}
function tick(now){
 let dt=min(.08,(now-last)*.001);last=now;if(!frozen)animate(dt);else if(auto)yaw+=dt*.29;draw()
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
