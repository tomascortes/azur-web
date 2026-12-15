// Normalized palm rig, 21 points in the same order as the tracking overlay.
const neutral=[[0,75],[-32,55],[-52,28],[-69,8],[-83,-7],[-32,0],[-37,-38],[-39,-63],[-40,-84],[-9,-6],[-10,-49],[-10,-81],[-10,-103],[14,-2],[18,-42],[21,-70],[22,-89],[35,7],[43,-22],[49,-43],[53,-59]]
export function pose(kind,t=1){
 const p=neutral.map(a=>[...a])
 const update=(i,a)=>a.forEach(([x,y],j)=>{const q=p[i+j];q[0]+=(x-q[0])*t;q[1]+=(y-q[1])*t})
 if(['piece','group','scale'].includes(kind)){
  update(1,[[-34,49],[-65,26],[-79,-5],[-68,-33]])
  update(5,[[-34,0],[-41,-35],[-56,-46],[-68,-33]])
  if(kind==='group')update(9,[[-9,-6],[-28,-40],[-49,-51],[-64,-32]])
 }
 if(kind==='fist'){
  for(let i=0;i<4;i++){
   const x=-32+i*23
   update(5+i*4,[[x,-12],[x,-26],[x,1],[x,17]])
  }
  update(1,[[-38,50],[-55,23],[-38,6],[-7,14]])
 }
 return p
}
export function skeleton(c,p,tint='#67eeff',weight=1,solid=false){
 c.save();c.lineCap=c.lineJoin='round'
 const palm=[0,1,5,9,13,17,0],lines=[palm,[0,1,2,3,4],...[5,9,13,17].map(i=>[i,i+1,i+2,i+3])]
 function path(list){
  c.beginPath();list.forEach((j,i)=>i?c.lineTo(...p[j]):c.moveTo(...p[j]))
 }
 if(solid){
  path(palm);c.fillStyle='#11456b';c.fill()
  for(const [w,col] of [[19,'#217698'],[16,'#0e3b5b']]){
   c.lineWidth=w*weight;c.strokeStyle=col
   lines.forEach(row=>{path(row);c.stroke()})
  }
 }
 c.strokeStyle=tint;c.lineWidth=2*weight
 lines.forEach(row=>{path(row);c.stroke()})
 p.forEach(([x,y],i)=>{
  c.fillStyle=[4,8,12].includes(i)?'#fff':tint;c.beginPath()
  c.arc(x,y,(i%4===0?4.1:2.5)*weight,0,Math.PI*2);c.fill()
 })
 c.restore()
}
export function drawHand(c,x,y,scale,kind,t=1,flip=1,angle=0){
 c.save();c.translate(x,y);c.scale(scale*flip,scale);c.rotate(angle)
 const p=pose(kind,t),col=kind==='group'?'#cf9cff':kind==='piece'?'#ffca68':'#66edff'
 skeleton(c,p,col,1,true)
 if(t>.85&&['piece','group','scale'].includes(kind)){
  c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(...p[4],14,0,Math.PI*2);c.stroke()
 }
 c.restore()
}
