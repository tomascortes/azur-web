import {Assembly,loadGLB} from './model.js'
import {render} from './render.js'
import {Controller,clamp,headOffset} from './gestures.js'
import {track} from './tracking.js'
import {drawHand,skeleton} from './hands.js'

const $=id=>document.getElementById(id)
const stage=$('stage'),canvas=$('screen'),ctx=canvas.getContext('2d'),video=document.querySelector('video')
const makeCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
let model,controller,camera,faceRef,drag,pan=false,xray=false,notice,version=0,loading=false
const cards={
 piece:['Pinch','Thumb + index for one part'],
 group:['Three fingers','Add middle finger for all'],
 palms:['Open palms','Spread or bring parts together'],
 scale:['Two pinches','Resize and rotate selection'],
 fist:['Fist','Rotate the whole model']
}
for(const [key,[title,tip]] of Object.entries(cards)){
 const row=document.createElement('div'),icon=makeCanvas(130,120),g=icon.getContext('2d')
 const pair=['palms','scale'].includes(key)
 drawHand(g,pair?33:65,66,pair?.32:.55,key,1,pair?1:-1)
 if(pair)drawHand(g,98,66,.32,key,1,-1)
 row.id='card-'+key;row.innerHTML='<div>'+title+'<small>'+tip+'</small></div>'
 row.prepend(icon);$('cards').append(row)
}
function message(text,delay=3000){
 clearTimeout(notice);$('message').hidden=!text;$('message').textContent=text
 if(delay)notice=setTimeout(()=>$('message').hidden=true,delay)
}
function sync(){
 if(!model)return
 const id=model.selected
 $('selection').textContent=model.parts[id]?.name||'Whole model'
 $('all').setAttribute('aria-pressed',id<0)
 $('solo').disabled=id<0;$('solo').textContent=model.solo?'Show all':'Isolate part'
 $('solo').setAttribute('aria-pressed',model.solo)
 for(const b of $('list').children)b.setAttribute('aria-pressed',+b.dataset.id===id)
 $('spread').value=Math.round(model.amount*100)
 $('percent').textContent=$('spread').value+'%'
 $('explode').textContent=model.amount>.5?'Collapse':'Spread'
 $('touch').firstElementChild.textContent=$('explode').textContent
}
function select(i){
 model.select(i);sync()
 if(i>=0){
  const row=$('list').querySelector('[data-id="'+i+'"]')
  if(row && !row.hidden && (row.offsetTop<$('list').scrollTop||row.getBoundingClientRect().bottom>$('list').getBoundingClientRect().bottom||row.getBoundingClientRect().top<$('list').getBoundingClientRect().top)){
   $('list').scrollTop+=row.getBoundingClientRect().top-$('list').getBoundingClientRect().top-60
  }
 }
}
function pick(x,y){
 const r=stage.getBoundingClientRect(),cx=r.left+x*r.width,cy=r.top+y*r.height
 if(!$('touch').hidden)for(const b of $('touch').children){
  const p=b.getBoundingClientRect()
  if(cx>=p.left-5&&cx<=p.right+5&&cy>=p.top-4&&cy<=p.bottom+4){$(b.dataset.action).click();return -2}
 }
 return model.pick(x,y)
}
async function load(name,file){
 const current=++version
 loading=true;drag=null;controller?.reset();message('Loading model…',0)
 try{
  let buffer
  if(file){if(file.size>80000000)throw Error('Choose a GLB file up to 80 MB.');buffer=await file.arrayBuffer()}
  else{
   const res=await fetch('./models/'+name+'.glb')
   if(!res.ok)throw Error('Could not open the model.')
   buffer=await res.arrayBuffer()
  }
  const parts=await loadGLB(buffer)
  if(current!==version)return
  const next=new Assembly(parts)
  model?.dispose();model=next
  if(model.armor){
   const key=name=>['Faceplate','Helmet','Arc reactor','Left shoulder plate','Right shoulder plate'].indexOf(name)
   const order=p=>key(p.name)<0?6:key(p.name)
   parts.sort((a,b)=>order(a)-order(b))
  }
  parts.forEach((p,i)=>p.mesh.userData.id=i)
  controller=new Controller({select,pick,spread:()=>model.amount,expand:v=>{model.expand(v);sync()},
   rotate:(...a)=>model.rotate(...a),resize:v=>model.resize(v),roll:a=>model.roll(a),move:(...a)=>model.move(...a)})
  $('sens').oninput()
  $('armor').setAttribute('aria-pressed',model.armor);$('turbine').setAttribute('aria-pressed',model.turbine)
  $('mode').textContent=model.armor?'IRON MAN':model.turbine?'TURBINE':file?.name
  $('count').textContent=parts.length
  $('find').value='';$('list').replaceChildren()
  parts.forEach((p,i)=>{
   const b=document.createElement('button');b.dataset.id=i
   const n=document.createElement('i');n.textContent=String(i+1).padStart(2,'0')
   b.append(n,p.name);b.onclick=()=>select(i)
   $('list').append(b)
  })
  sync();message('')
 }catch(err){console.error(err);if(current===version)message(err.message||'Could not load the model.',0)}
 finally{if(current===version)loading=false}
}
function resetView(){faceRef=null;model?.eye.set(0,0,6.5);if(model)model.dirty=true}
$('armor').onclick=()=>load('iron-man')
$('turbine').onclick=()=>load('turbine')
$('open').onclick=()=>$('file').click()
$('file').onchange=e=>{if(e.target.files.length)load('',e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)load('',file)}
$('find').oninput=e=>{
 const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 for(const b of $('list').children)b.hidden=!norm(b.textContent).includes(norm(e.target.value))
}
$('all').onclick=()=>model&&select(-1)
$('solo').onclick=()=>{if(model?.selected>=0){model.solo=!model.solo;model.dirty=true;sync()}}
$('join').onclick=()=>{model?.assemble();sync()}
$('pan').onclick=()=>{
 pan=!pan;canvas.classList.toggle('pan',pan)
 $('pan').setAttribute('aria-pressed',pan)
 if(model&&pan)select(-1)
 message(pan?'Drag anywhere to move the whole model. Press M to rotate again.':'Drag to rotate.')
}
$('fit').onclick=()=>{
 if(!model)return
 resetView();model.centerView(stage.clientWidth/stage.clientHeight);sync()
}
$('reset').onclick=()=>{if(pan)$('pan').click();model?.reset();controller?.reset();resetView();sync()}
$('xray').onclick=()=>{xray=!xray;$('xray').setAttribute('aria-pressed',xray);if(model)model.dirty=true}
$('spread').oninput=()=>{if(model){model.select(-1);model.expand(+$('spread').value/100);sync()}}
$('explode').onclick=()=>{if(model){select(-1);model.expand(model.amount>.5?0:1);sync()}}
for(const b of $('touch').children)b.onclick=()=>$(b.dataset.action).click()
$('guide').onclick=()=>$('tutorial').showModal()
$('close').onclick=()=>$('tutorial').close()
$('sens').oninput=()=>{
 if(controller)controller.threshold=.26+Number($('sens').value)*.004
 $('value').textContent=$('sens').value+'%'
}
$('calibrate').onclick=()=>{resetView();message('Look at the center of the screen',1400)}
function mouse(e){
 const r=stage.getBoundingClientRect()
 return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}
}
canvas.onpointerdown=e=>{
 if(!model||loading)return
 const p=mouse(e),id=model.pick(p.x,p.y,e.pointerType==='touch'?.04:.009)
 const moveAll=pan && !e.shiftKey || e.button===1 || e.ctrlKey
 drag={...p,id:moveAll?-1:id,moved:false,type:moveAll?'pan':e.altKey?'z':e.shiftKey||e.button===2||(e.pointerType==='touch'&&id>=0)?'move':'turn'}
 if(drag.type!=='turn')select(drag.id)
 canvas.setPointerCapture(e.pointerId)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
 if(!drag)return
 const p=mouse(e),x=p.x-drag.x,y=p.y-drag.y
 if(!drag.moved&&Math.hypot(x,y)<.004)return
 drag.moved=true;Object.assign(drag,p)
 if(drag.type==='turn') model.rotate(x*5,y*5,drag.id===model.selected?drag.id:-1)
 else model.move(drag.type==='z'?0:x,drag.type==='z'?0:y,drag.type==='z'?-5*y:0,drag.id)
}
canvas.onpointerup=()=>{if(drag&&!drag.moved&&drag.type!=='pan')select(drag.id);drag=null}
canvas.onpointercancel=()=>drag=null
canvas.ondblclick=()=>$('solo').click()
canvas.addEventListener('wheel',e=>{e.preventDefault();if(model)model.resize(Math.exp(clamp(-e.deltaY*.003,-.22,.22)),e.shiftKey?model.selected:-1)},{passive:false})
window.addEventListener('keydown',e=>{
 if(e.target.matches('input')||$('tutorial').open||e.ctrlKey||e.metaKey)return
 const id={Escape:'all',m:'pan',f:'fit',e:'explode',r:'join',c:'camera',i:'solo',x:'xray','0':'reset','?':'guide'}[e.key]
 if(id)$(id).click()
})
const tips={
 '':['Point to a part','Touch your thumb to your index finger. Keep your middle finger straight.'],
 piece:['Holding part','Move your hand or turn your wrist. Open the pinch to release.'],
 group:['Holding whole model','Move your hand. Open all three fingers to release.'],
 miss:['No part grabbed','Open your fingers, aim at the center of a part and pinch again.'],
 scale:['Two pinches','Move your hands apart to enlarge the selection. Twist to rotate it.'],
 palms:['Open palms','Move your hands apart to spread the parts. Bring them closer to close the gaps.'],
 fist:['Fist','Move your fist sideways or up and down to rotate.']
}
function feedback(title,note){$('gesture').textContent=title;$('tip').textContent=note}
function receive(data){
 if(!data){stop();message('Tracking stopped. Start the camera again.');return}
 if(!model||loading)return
 const {pose,hands,points}=data
 $('empty').hidden=true;$('face').textContent=pose?'Face tracked':'No face detected'
 const preview=$('skeleton')
 preview.width=480;preview.height=270
 const c=preview.getContext('2d')
 for(const pts of points)skeleton(c,pts.map(v=>[(1-v.x)*480,v.y*270]))
 if($('tutorial').open||drag)return
 if(pose){
  faceRef??=pose
  const [x,y,z]=headOffset(faceRef,pose),eye=model.eye
  if(Math.hypot(x-eye.x,y-eye.y,z-eye.z)>.025){eye.x+=(x-eye.x)*.26;eye.y+=(y-eye.y)*.26;eye.z+=(z-eye.z)*.26;model.dirty=true}
 }
 controller.step(hands,model.aspect)
 const mode=controller.mode,col=({piece:'#ffca68',group:'#cf9cff',palms:'#64ffd3',miss:'#ff897d'})[mode]||'#74eaff'
 if(hands.length && !mode){
  const percent=Math.round(clamp(1-(hands[0].pinch-controller.threshold)/.8)*100)
  feedback('Pinch · '+percent+'%',percent>=100?'Hold your fingers together for a moment.':'Pinch your thumb and index finger together. If the meter stays below 100%, raise the sensitivity.')
 }else if(hands.length)feedback(...tips[mode])
 else feedback('Show one hand','Hold your hand at chest height with your fingers in view.')
 for(let i=0;i<2;i++){
  const cursor=$('cursor'+i),p=controller.filter[i]
  cursor.hidden=!p||!hands.length
  if(p)Object.assign(cursor.style,{left:p.x*100+'%',top:p.y*100+'%',color:col})
 }
 $('gesture').style.color=col
 for(const k of Object.keys(cards))$('card-'+k).classList.toggle('on',k===mode)
}
function stop(){
 camera?.abort();camera=null;controller?.reset();resetView()
 $('camera').textContent='Start camera';$('dot').classList.remove('live')
 $('touch').hidden=true;$('empty').hidden=false;$('calibrate').disabled=true
 $('cursor0').hidden=$('cursor1').hidden=true;$('skeleton').width=1
 $('face').textContent='Tracking off';$('gesture').style.color=''
 for(const k of Object.keys(cards))$('card-'+k).classList.remove('on')
 feedback('Try the mouse','Drag the background to rotate. Shift-drag a part to move it.')
}
$('camera').onclick=async()=>{
 if(camera){stop();return}
 const abort=camera=new AbortController()
 $('camera').textContent='Stop camera'
 feedback('Starting camera…','Allow camera access to track your hands.')
 try{
  await track(video,receive,abort.signal)
  if(abort.signal.aborted)return
  $('dot').classList.add('live');$('touch').hidden=false;$('calibrate').disabled=false
 }catch(err){
  if(abort.signal.aborted)return
  stop();feedback('Camera unavailable',err.name==='NotAllowedError'?'Allow camera access in your browser and try again.':err.message)
 }
}
window.addEventListener('pagehide',stop)
new ResizeObserver(()=>{if(model)model.dirty=true}).observe(stage)
function paint(){
 requestAnimationFrame(paint)
 if(!model?.dirty||!stage.clientWidth||!stage.clientHeight)return
 const w=stage.clientWidth,h=stage.clientHeight
 const k=Math.min(devicePixelRatio,Math.sqrt((camera?630000:1050000)/(w*h)))
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
  canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
 }
 render(model,ctx,canvas.width,canvas.height,makeCanvas,xray)
}
load('iron-man');paint()
