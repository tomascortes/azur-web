// Distances in camera pixels, normalized by the palm instead of the frame.
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function readHand(lm,aspect=4/3){
 const p=lm.map(({x,y})=>({x:(1-x)*aspect,y}))
 const len=(a,b)=>gap(p[a],p[b])
 const size=Math.max(.025,len(0,9)*.62+len(5,17)*.38)
 const fingers=[8,12,16,20].map(t=>len(t,0)>len(t-2,0)*1.12)
 const folded=fingers.filter(f=>!f).length
 const pinch=len(4,8)/size
 const mid=Math.max(len(4,12),len(8,12))/size
 const map=(v)=>clamp((v-.5)*1.36+.5)
 return {x:map((p[4].x+p[8].x)/(2*aspect)),y:map((p[4].y+p[8].y)/2),
  px:p[9].x/aspect,py:p[9].y,size,pinch,mid,
  open:folded<=1 && pinch>.69, fist:folded>=3 && !fingers[2] && !fingers[3],
  angle:Math.atan2(p[9].x-p[0].x,p[0].y-p[9].y)}
}
export function facePose(lm,aspect){
 const a=lm[33],b=lm[263]
 return {x:1-(a.x+b.x)/2,y:1-(a.y+b.y)/2,size:Math.hypot((a.x-b.x)*aspect,a.y-b.y)}
}
export function headOffset(ref,face){
 return [clamp((face.x-ref.x)*9,-2.3,2.3),clamp((face.y-ref.y)*7,-1.7,1.7),6.5*clamp(ref.size/Math.max(.01,face.size),.58,1.62)]
}
export class Controller {
 constructor(actions){this.actions=actions;this.threshold=.46;this.reset()}
 reset(){this.last=[];this.mode='';this.count=0;this.pending='';this.lock=false;this.lost=0;this.hold=false;this.filter=[]}
 step(input,aspect=1){
  const A=this.actions,h=input.map(a=>({...a}))
  if(!h.length){if(++this.lost>=3)this.reset();return}
  if(this.lost){this.last=[];this.filter=[];this.lost=0}
  const prior=this.filter
  const dist=(a,b)=>Math.hypot(a.px-b.px,a.py-b.py)
  if(h.length===2 && prior[0] && dist(h[1],prior[0])<dist(h[0],prior[0]))h.reverse()
  h.forEach((p,i)=>{
   let q=prior[i]
   if(q && dist(q,p)<.18)for(const k of ['x','y','size','px','py'])p[k]+=(q[k]-p[k])*(k==='size'?.72:.43)
  })
  this.filter=h
  const single=['piece','group'].includes(this.mode)
  const pin=h.filter(p=>!p.fist && p.pinch<this.threshold+((single||this.mode==='scale'||this.lock)?.21:0))
  if(this.lock && pin.length)return
  this.lock=false
  const p=pin[0]||h.find(a=>a.fist)||h[0]
  let mode=h.length===2 && h.every(v=>v.open)?'palms':pin.length===2?'scale':pin.length?
   (this.mode==='group'||p.mid<.55?'group':'piece'):p.fist?'fist':''
  if(this.mode==='scale' && pin.length===1){this.lock=true;mode=''}
  if(mode!==this.pending){this.pending=mode;this.count=1}else this.count++
  if(mode!==this.mode){
   if(mode && this.count<2)return
   this.mode=mode;this.last=[];this.hold=false
   if(mode==='group')A.select(-1)
   if(mode==='piece'){
    const hit=A.pick(p.x,p.y)
    if(hit===-2){this.lock=true;this.mode='';return}
    if(hit<0){this.mode='miss';this.lock=true;return}
    A.select(hit)
   }
  }
  const q=this.last[0]
  if(mode==='palms'){
   const sep=Math.hypot(h[1].px-h[0].px,h[1].py-h[0].py)
   if(!q){this.start=sep;this.amount=A.spread()}
   const travel=sep-this.start
   if(!this.hold && Math.abs(travel)>.027){
    this.hold=true;this.start+=Math.sign(travel)*.027;A.select(-1)
   }
   if(this.hold){
    const value=this.amount+(sep-this.start)/.38
    if(value>1||value<0){this.start=sep;this.amount=clamp(value)}
    if(Math.abs(clamp(value)-A.spread())>.009 || value>=1 || value<=0)A.expand(clamp(value))
   }
  }else if(mode==='scale' && this.last.length===2){
   const axis=a=>[(a[1].x-a[0].x)*aspect,a[1].y-a[0].y]
   const [x,y]=axis(this.last),[u,v]=axis(h)
   const d=Math.hypot(x,y),e=Math.hypot(u,v)
   if(Math.min(d,e)>.08){
    A.resize(clamp(e/d,.85,1.17))
    const turn=Math.atan2(y*u-x*v,x*u+y*v)
    if(Math.abs(turn)<.6)A.roll(turn)
   }
  }else if(q && mode==='fist' && dist(p,q)<.16){
   A.rotate((p.px-q.px)*6,(p.py-q.py)*6,-1)
  }else if(q && (mode==='piece'||mode==='group') && gap(p,q)<.2){
   A.move(p.x-q.x,p.y-q.y,clamp((p.size-q.size)*6,-.09,.09))
   if(Math.abs(q.angle-p.angle)<.45)A.roll(q.angle-p.angle)
  }
  this.last=mode==='scale'||mode==='palms'?h:[p]
 }
}
