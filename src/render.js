import {Matrix4} from 'three'
const tau=2*Math.PI
export function backdrop(c,w,h){
 c.fillStyle='#040b16';c.fillRect(0,0,w,h)
 const r=Math.min(w*.47,h*.43)
 c.save();c.translate(w/2,h/2)
 const grad=c.createRadialGradient(0,0,0,0,0,r*1.5)
 grad.addColorStop(0,'#0c3157');grad.addColorStop(.6,'#071b32');grad.addColorStop(1,'#040b16')
 c.fillStyle=grad;c.fillRect(-w/2,-h/2,w,h)
 const cell=Math.max(25,Math.round(r/9))
 c.fillStyle='#4598cd12'
 for(let i=-Math.ceil(w/cell/2);i<=w/cell/2;i++)c.fillRect(i*cell,-h/2,1,h)
 for(let i=-Math.ceil(h/cell/2);i<=h/cell/2;i++)c.fillRect(-w/2,i*cell,w,1)
 for(let k of [.7,.986,1,1.06]){
  c.strokeStyle=k===1?'#398bba5c':'#317bb12e';c.lineWidth=1
  c.beginPath();c.arc(0,0,r*k,0,tau);c.stroke()
 }
 for(let i=0;i<180;i++){
  c.rotate(tau/180);c.fillStyle=i%15?'#409eda67':'#6eddfc'
  c.fillRect(-.6,r*1.015,1.2,r*(i%5?.014:.034))
 }
 for(let a of [.1,1.08,3.24,4.23]){
  c.beginPath();c.arc(0,0,r,a,a+.38);c.lineWidth=2;c.strokeStyle='#4fb4e89a';c.stroke()
 }
 c.restore()
}
// A depth buffer keeps the closest surface crisp. The second pass blends
// hidden edges and a view-dependent highlight, even with WebGL disabled.
export function render(model,c,w,h,makeCanvas,xray=false){
 model.update(w/h)
 let buf=model.buffer
 if(!buf||w!==buf.w||h!==buf.h){
  const bg=makeCanvas(w,h);backdrop(bg.getContext('2d'),w,h)
  const layer=makeCanvas(w,h),ctx=layer.getContext('2d')
  const max=Math.max(...model.parts.map(p=>p.geo.attributes.position.array.length))
  buf=model.buffer={w,h,bg,layer,ctx,depth:new Float32Array(w*h),light:new Float32Array(w*h),back:new Float32Array(w*h),hot:new Uint8Array(w*h),verts:new Float32Array(max),img:ctx.createImageData(w,h)}
 }
 const {depth,light,back,verts:v,hot,img,ctx,layer,bg}=buf
 depth.fill(0);back.fill(0);img.data.fill(0)
 const vp=new Matrix4().multiplyMatrices(model.camera.projectionMatrix,model.camera.matrixWorldInverse)
 for(let id=0;id<model.parts.length;id++){
  const {geo,mesh}=model.parts[id];if(!mesh.visible)continue
  const m=new Matrix4().multiplyMatrices(vp,mesh.matrixWorld).elements
  const a=geo.attributes.position.array
  for(let i=0;i<a.length;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2],k=1/(m[3]*x+m[7]*y+m[11]*z+m[15])
   v[i]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*k)*w*.5
   v[i+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*k)*h*.5
   v[i+2]=k
  }
  for(let i=0;i<a.length;i+=9){
   const x=v[i],y=v[i+1],z=v[i+2],u=v[i+3]-x,b=v[i+4]-y,j=v[i+5]-z,d=v[i+6]-x,e=v[i+7]-y,l=v[i+8]-z
   const det=u*e-b*d
   if(Math.abs(det)<.08||Math.min(z,z+j,z+l)<=0||Math.max(z,z+j,z+l)>10)continue
   const lx=Math.max(0,Math.ceil(x+Math.min(0,u,d))),rx=Math.min(w-1,Math.floor(x+Math.max(0,u,d)))
   const ly=Math.max(0,Math.ceil(y+Math.min(0,b,e))),ry=Math.min(h-1,Math.floor(y+Math.max(0,b,e)))
   if(rx<lx||ry<ly)continue
   const inv=1/det,abs=Math.abs(det)
   const height1=abs/Math.sqrt(u*u+b*b),height2=abs/Math.sqrt(d*d+e*e),height3=abs/Math.sqrt((u-d)**2+(b-e)**2)
   const slope=h*model.eye.z*.25*inv/z
   const sx=(j*e-b*l)*slope,sy=(u*l-j*d)*slope
   const normal=1/Math.sqrt(1+sx*sx+sy*sy)
   const alpha=.135+.28*Math.abs((.38-.45*sx-.81*sy)*normal)+.48*(1-normal)**2
   for(let py=ly;py<=ry;py++){
    let j1=((lx-x)*e-(py-y)*d)*inv,j2=(u*(py-y)-b*(lx-x))*inv
    for(let px=lx,k=py*w+lx;px<=rx;px++,k++,j1+=e*inv,j2-=b*inv){
     if(j1<0||j2<0||j1+j2>1)continue
     const edge=Math.min(j1*height2,j2*height1,(1-j1-j2)*height3)
     const amount=alpha+Math.max(0,.92-edge)*(.22+.32*Math.min(1,abs/55))
     const dep=z+j*j1+l*j2
     if(xray)back[k]+=amount*.145
     if(dep>depth[k]){depth[k]=dep;light[k]=amount;hot[k]=id===model.selected?1:0}
    }
   }
  }
 }
 const color=img.data
 for(let k=0;k<depth.length;k++){
  if(depth[k]===0)continue
  const edge=(Math.abs(depth[k]-depth[k-1])>.002||Math.abs(depth[k]-depth[k-w])>.002)?.26:0
  const t=(edge+(xray?.45*light[k]+Math.min(.87,back[k]):light[k]))*((Math.floor(k/w)%4===0)?.86:1)
  const i=k*4
  color[i]=hot[k]?26+190*t:7+Math.max(0,t-.69)*410
  color[i+1]=hot[k]?115+210*t:14+202*t
  color[i+2]=hot[k]?133+217*t:48+307*t
  color[i+3]=xray?194:246
 }
 ctx.putImageData(img,0,0);c.drawImage(bg,0,0);c.drawImage(layer,0,0)
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.26;c.filter='blur(6px)';c.drawImage(layer,0,0);c.restore()
}
