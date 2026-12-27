// Interactive orthographic scene. Geometry is generated locally. No external requests.
;(()=>{
'use strict'
const root=document.querySelector('.passage')
if(!root||!window.phoenixEarth)return
const canvas=root.querySelector('#atlas'),g=canvas.getContext('2d',{alpha:true})
const handle=root.querySelector('.orb-handle'),control=root.querySelector('#animate'),cover=root.querySelector('.cover')
const preview=root.querySelector('.showreel video')
const ports=Array.from(root.querySelectorAll('[data-city]'))
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let running=!reduced&&!navigator.connection?.saveData,seen=true,clock=0,then=0,raf=0,progress=0
const TAU=Math.PI*2,rad=Math.PI/180,{sin,cos,abs,min,max,pow,sqrt}=Math
const clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(x,y,t)=>x+(y-x)*t
let seed=4889
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const coord=(lng,lat)=>[sin(lng*rad)*cos(lat*rad),sin(lat*rad),cos(lng*rad)*cos(lat*rad)]
const landmarks=[[121.47,31.23],[103.82,1.35],[139.69,35.68],[-.12,51.5],[-74,40.7],[151.21,-33.87],[114.17,22.32]]
const cities=landmarks.map(p=>coord(...p))
const destinations=[...cities.slice(1),...[[55,25],[2.3,48.8],[37.6,55.7],[77,28],[-122,37],[28,-26],[31,30],[13,52],[100,13],[116,40],[126,37],[72,19],[29,41]].map(p=>coord(...p))]
function curve(a,b){
 const angle=Math.acos(max(-1,min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))
 return Array.from({length:87},(_,k)=>{
  let t=k/86,scale=(1+sin(t*Math.PI)*min(.34,angle*.22))/sin(angle)
  return a.map((n,j)=>(n*sin((1-t)*angle)+b[j]*sin(t*angle))*scale)
 })
}
const connections=destinations.map(d=>curve(cities[0],d))
const shores=phoenixEarth.coast.map(path=>path.map(([x,y])=>coord(x*.01,y*.01)))
const grid=[]
for(let k=-80;k<=80;k+=20)grid.push(Array.from({length:181},(_,j)=>coord(2*j-180,k)))
for(let k=-180;k<180;k+=20)grid.push(Array.from({length:91},(_,j)=>coord(k,2*j-90)))
// Build the central spindle, finial, beam, three chains per pan and turned pedestal.
function balance(){
 const u=random(),a=random()*TAU,t=random(),s=random()<.5?-1:1
 let x,y,z
 if(u<.195){
  y=-.78+1.54*t
  let r=.023+.03*pow(abs(y),3)+.022*pow(abs(cos(y*12)),20)
  if(t>.965)r=.079*sin((t-.965)*90)
  x=cos(a)*r;z=sin(a)*r
 }else if(u<.36){
  const r=.11+.28*t
  y=-.67-.2*t+.018*pow(sin(t*10),4)
  x=cos(a)*r;z=sin(a)*r
 }else if(u<.56){
  x=s*t*.788;y=.58-.075*sin(t*Math.PI)+.024*cos(a)+.055*pow(t,8)
  z=.03*sin(a)
 }else if(u<.68){
  const b=Math.floor(random()*3)*TAU/3+.2
  x=s*.775+cos(b)*t*.308;y=.606-.93*t;z=sin(b)*t*.308
 }else if(u<.955){
  const r=(t>.75?1:sqrt(t/.75))*.318
  x=s*.775+cos(a)*r;y=-.45+.123*(r/.318)**2+(t>.75?.075*(t-.75):0);z=sin(a)*r
 }else{
  x=.081*cos(a);y=.835+.165*(t-.5);z=.081*sin(a)
  x*=sin(Math.PI*t);z*=sin(Math.PI*t)
 }
 return [x,y,z]
}
const land=[]
for (const [y,a,b] of phoenixEarth.packed){
 const lat=y*.01
 for(let k=a;k<=b;k++){
  const p=coord(k*.89/cos(lat*rad),lat)
  land.push([...p,...balance(),random(),random()*TAU,random()-.5])
 }
}
const drops=Array.from({length:150},()=>[random(),random(),random(),random(),random()*TAU])
let w,h,dpr,cx,cy,r,drag=null,moveX=0,moveY=0,phi=93,lambda=24,goal=103,pitch=23,selected=0,auto=1,spin=0
function layout(){
 const box=handle.getBoundingClientRect(),rect=cover.getBoundingClientRect()
 w=rect.width;h=rect.height
 dpr=min(devicePixelRatio||1,w>1200?1.33:1.6,1920/w)
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
 }
 cx=box.left-rect.left+box.width*.5;cy=box.top-rect.top+box.height*.5;r=box.width*.5
 queue()
}
const arc=(x,y,radius)=>g.arc(x,y,radius,0,TAU)
function circle(x,y,radius,fill,stroke,width=1){
 g.beginPath();arc(x,y,radius)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function glow(x,y,radius,color){
 let halo=g.createRadialGradient(x,y,0,x,y,radius)
 halo.addColorStop(0,color);halo.addColorStop(1,'rgba(255,219,155,0)')
 g.fillStyle=halo;g.fillRect(x-radius,y-radius,radius*2,radius*2)
}
const buckets=Array.from({length:7},()=>[])
function paint(){
 const m=reduced&&!running?(progress>.5?1:0):smooth((progress-.105)/.785),burst=sin(m*Math.PI)
 const theta=(phi+12*sin(clock*.24)*auto+moveX*4+40*m)*rad,tilt=(lambda+moveY*4)*rad
 const st=sin(theta),ct=cos(theta),sl=sin(tilt),cl=cos(tilt),twist=.27*clock
 const scale=r*(1+.12*burst-.055*m)
 const y0=cy+sin(clock*.92)*r*.018
 const sy=sin(.25*sin(clock*.58)+moveX*.29),co=sqrt(1-sy*sy)
 const project=([x,y,z])=>{
   const q=x*st+z*ct
   return [(x*ct-z*st)*scale,(q*sl-y*cl)*scale,q*cl+y*sl]
 }
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h)
 g.save();g.translate(cx,y0)
 const opacity=1-smooth(m*2.1)
 // Let the horizon dim behind the fine chains as the globe dissolves.
 if(m<1)glow(0,0,scale*1.61,'rgba(254,193,99,'+(.21*(1-m))+')')
 if(m>0){
  const shade=g.createRadialGradient(0,scale*.32,0,0,scale*.32,scale*1.74)
  shade.addColorStop(0,'rgba(38,27,19,'+(.43*m)+')')
  shade.addColorStop(.55,'rgba(38,27,19,'+(.32*m)+')')
  shade.addColorStop(1,'rgba(38,27,19,0)')
  g.fillStyle=shade;g.fillRect(-2*scale,-1.5*scale,4*scale,3.6*scale)
 }
 if(opacity>.001){
  g.globalAlpha=opacity
  let glass=g.createRadialGradient(-scale*.24,-scale*.3,scale*.04,0,0,scale)
  for(const [p,c] of [[0,'#79624bee'],[.47,'#48392cf7'],[.82,'#2b231bf9'],[.948,'#775a37'],[.993,'#f4c889'],[1,'#fff7e7']])glass.addColorStop(p,c)
  g.shadowBlur=23;g.shadowColor='#fac170';circle(0,0,scale,glass,'#ffe0ac',.8);g.shadowBlur=0
  const drawLine=(points,line,thickness,checkArc=false)=>{
    g.beginPath();let connecting=false
    for(const v of points){
      const [x,y,z]=project(v)
      if(z<-.012&&(!checkArc||x*x+y*y<scale*scale)){connecting=false;continue}
      if(connecting)g.lineTo(x,y);else g.moveTo(x,y)
      connecting=true
    }
    g.strokeStyle=line;g.lineWidth=thickness;g.stroke()
  }
  for(const path of grid)drawLine(path,'rgba(241,213,174,.19)',.65)
  for(const path of shores)drawLine(path,'rgba(251,218,164,.54)',.75)
  glow(-.62*scale,-.56*scale,.66*scale,'rgba(255,227,190,.18)')
  for(let k=0;k<connections.length;k++){
    const arr=connections[k]
    drawLine(arr,k<6?'rgba(255,242,216,.71)':'rgba(255,219,162,.35)',k<6?.9:.7,true)
    const offset=Math.floor((clock*(13+3*(k%4))+k*36)%86)
    const [x,y,z]=project(arr[offset])
    if(z>=0||x*x+y*y>scale*scale){
      glow(x,y,6,'#ffe8ba');circle(x,y,1.27,'white')
    }
  }
  g.globalAlpha=opacity*.72
  for(let j=0;j<2;j++){
    g.beginPath();g.ellipse(0,0,scale*(1.245+.08*j),scale*(.93+j*.105),-.56+j*.94,0,TAU)
    g.strokeStyle=j?'#ffe7be59':'#ffdeac80';g.lineWidth=.7;g.setLineDash(j?[1,8]:[2,4]);g.stroke();g.setLineDash([])
  }
 }
 g.globalAlpha=1
 for(const b of buckets)b.length=0
 const skip=w<640?2:1
 for(let k=0;k<land.length;k+=skip){
  const p=land[k],q=p[0]*st+p[2]*ct,depth=q*cl+p[1]*sl
  if(depth<0&&m<=0)continue
  const a=p[7],v=p[6],d=p[8]
  const f=m===0||m===1?m:clamp(m+burst*d*.31)
  const drift=(.18+v*.83)*burst
  const x=mix(p[0]*ct-p[2]*st,p[3]*co+p[5]*sy,f)+cos(a+twist)*drift
  const y=mix(q*sl-p[1]*cl,-p[4],f)+sin(a+twist)*drift*.71
  const shine=sin(a*4+clock*1.3)
  const br=clamp((.27+v*.49+.13*shine+.16*depth+.05*p[1])*(depth<0?f:1)*(.98-burst*.41))
  if(br<.085)continue
  buckets[Math.floor(br*6.99)].push(x*scale,y*scale)
 }
 const shades=['#ae8c60','#d2a769','#e7be7e','#ffd899','#ffe6b6','#fff1d6','#fffdf6']
 for(let n=0;n<7;n++){
   const bin=buckets[n]
   const s=max(.7,min(2.1,scale*.0068))*(.51+n*.103)*(1-.25*m)
   g.fillStyle=shades[n]
   for(let k=0;k<bin.length;k+=2)g.fillRect(bin[k],bin[k+1],s,s)
 }
 if(opacity>.001){
  g.globalAlpha=opacity
  for(const [j,p] of cities.entries()){
    const [x,y,z]=project(p)
    if(z<.05)continue
    let active=j===selected
    if(active){
      glow(x,y,25,'#ff9637')
      circle(x,y,8+clock*7%14,null,'rgba(255,204,125,'+(.85-(clock*7%14)/17)+')',1)
      circle(x,y,6,'#eb7426','white',1.5)
    }else circle(x,y,2.5,'white','#ffde9c')
  }
 }
 g.globalAlpha=1
 // The reflected light is sampled from the live 3D object and broken into horizontal ripples.
 g.restore()
 const water=cy+r*1.03
 if(w>800&&water<h*.9){
   g.save()
   for(let j=0;j<36;j++){
    const line=water+j*h*.006
    if(line>h)break
    g.globalAlpha=.155*(1-j/36)
    g.drawImage(canvas,(cx-r)*dpr,(cy+r*(.95-j*.036))*dpr,2*r*dpr,max(1,.018*r*dpr),cx-r+sin(clock*1.7+j*1.1)*(2+j*.45),line,2*r,h*.0048)
   }
   g.restore()
 }
 for(const [x,y,v,a,phase] of drops){
   g.globalAlpha=.09+(.5+.5*sin(clock*.83+phase))*.48
   let left=((x+clock*(.0013+.0017*v))%1)*w+17*cos(phase+clock*.25),top=((y+clock*(.005+a*.012))%1)*h
   if(v>.94)glow(left,top,5,'#ffe3aa80')
   else circle(left,top,.38+v*.74,'#ffefd1')
 }
 g.globalAlpha=1
}
let dirty=true
function frame(time){
 raf=0
 if(document.hidden||!seen)return
 const elapsed=min(66,time-(then||time)),dt=elapsed/1000
 if(!dirty&&elapsed<(w<680?32:24)){queue(false);return}
 then=time;dirty=false
 if(running)clock+=dt
 if(!drag&&running){goal+=spin;spin*=.925}
 const gain=drag?.33:running?.087:1
 phi+=gain*(goal-phi);lambda+=gain*(pitch-lambda)
 paint()
 if(running||abs(phi-goal)>.07||abs(lambda-pitch)>.07)queue(false)
}
function queue(up=true){
 if(up)dirty=true
 if(!raf&&seen&&!document.hidden)raf=requestAnimationFrame(frame)
}
function sync(){
 control.setAttribute('aria-pressed',String(running))
 if(!running||!seen||document.hidden)preview.pause()
 else{
   if(!preview.getAttribute('src'))preview.src=preview.dataset.src
   preview.play().catch(()=>{})
 }
 queue()
}
function update(){
 const rect=root.getBoundingClientRect()
 const b=rect.bottom>0&&rect.top<h
 if(seen!==b){seen=b;sync()}
 progress=clamp(-rect.top/max(1,rect.height-h))
 const second=rect.height>h+8&&progress>.5
 cover.classList.toggle('discover',second)
 root.querySelector('.hero-main').inert=second
 root.querySelector('.hero-china').inert=!second
 queue()
}
function choose(n){
 selected=(n+cities.length)%cities.length
 for(const [k,el] of ports.entries())el.hidden=k!==selected
 auto=spin=0
 goal+=((landmarks[selected][0]-goal+180)%360+360)%360-180
 pitch=landmarks[selected][1]
 queue()
}
for(const button of root.querySelectorAll('[data-port]'))button.addEventListener('click',()=>choose(selected+Number(button.dataset.port)))
handle.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){choose(selected+(e.key==='ArrowRight'?1:-1));e.preventDefault()}})
handle.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 handle.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
 auto=spin=0;goal=phi;pitch=lambda
})
handle.addEventListener('pointermove',e=>{
 if(!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 goal-=dx*65/r;pitch=min(70,max(-62,pitch+dy*55/r))
 spin=-dx*8/r
 drag=[e.clientX,e.clientY];queue()
})
handle.addEventListener('lostpointercapture',()=>{drag=null})
cover.addEventListener('pointermove',e=>{
 if(running&&e.pointerType==='mouse'){moveX=e.clientX/w-.5;moveY=e.clientY/h-.5}
},{passive:true})
control.addEventListener('click',()=>{running=!running;sync()})
addEventListener('resize',()=>{layout();update()})
addEventListener('scroll',update,{passive:true})
document.addEventListener('visibilitychange',sync)
layout();update();sync()
})();
