import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clamp} from './gestures.js'

import {originalNames} from './legacy.js'

const layout={
 Faceplate:[0,3.17,.2],Helmet:[-.78,3.15,0],'Chin guard':[0,2.78,.18],Neck:[.78,3.12,0],
 Collar:[0,2.49,0],'Arc reactor':[0,1.88,.44],'Back plate':[-1.75,1.63,-.23],Frame:[1.75,1.63,-.23],
 'Abdomen 3':[0,1.19,.13],'Abdomen 2':[0,.8,.13],'Abdomen 1':[0,.41,.13],
 Belt:[0,.07,0],Pelvis:[0,-.35,0]
}
for(const [name,[x,y,z]] of Object.entries({
 'chest plate':[.69,1.88,.15],'side panel':[.87,.67,0],'shoulder plate':[2.64,2.31,0],'upper arm':[2.85,1.53,0],
 elbow:[3.02,.92,0],forearm:[3.23,.31,.1],gauntlet:[3.4,-.31,.14],thigh:[.74,-1.04,0],
 'thigh plate':[1.56,-.92,.2],'knee joint':[.87,-1.85,0],'knee guard':[1.62,-1.82,.27],'shin guard':[.99,-2.59,0],boot:[1.22,-3.32,.12]
})){
 layout['Left '+name]=[x,y,z];layout['Right '+name]=[-x,y,z]
}
const vec=(...a)=>new T.Vector3(...a)
const X=vec(1,0,0), Y=vec(0,1,0),Z=vec(0,0,1)
export async function loadGLB(buffer){
 // Reject references to outside resources in a local file.
 const data=new DataView(buffer)
 if(data.getUint32(0,true)!==0x46546c67)throw Error('Choose a binary .glb model.')
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,data.getUint32(12,true))))
 if([...(json.buffers||[]),...(json.images||[])].some(a=>a.uri && !a.uri.startsWith('data:')))throw Error('Export a GLB with all resources embedded.')
 // Three groups material primitives under the same node. Keep that node as one part.
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{if(!/^(blob:|data:)/.test(url))throw Error('External resource blocked.');return url})
 const loader=new GLTFLoader(manager)
 // The hologram only needs geometry. Skip texture decoding and material allocation.
 loader.register(parser=>({name:'AZUR_geometry',beforeRoot(){
  for(const mesh of parser.json.meshes)for(const primitive of mesh.primitives)delete primitive.material
 }}))
 const {scene}=await loader.parseAsync(buffer,'')
 scene.updateMatrixWorld(true)
 const groups=new Map()
 let triangles=0
 scene.traverse(m=>{
  if(!m.isMesh)return
  const node=m.parent.isGroup && m.parent!==scene && m.parent.children.every(c=>c.isMesh) ? m.parent:m
  const name=(node.userData.name || node.name || 'Part '+(groups.size+1)).replaceAll('_',' ')
  const g=m.geometry
  triangles+=(g.index?.count||g.attributes.position.count)/3
  if(triangles>1200000)throw Error('Reduce the model to 1.2 million triangles or fewer.')
  const copy=new T.BufferGeometry()
  copy.setAttribute('position',g.attributes.position.clone())
  copy.setIndex(g.index?.clone()||null)
  copy.applyMatrix4(m.matrixWorld)
  if(!groups.has(node))groups.set(node,{name,list:[]})
  groups.get(node).list.push(copy.index?copy.toNonIndexed():copy)
 })
 if(groups.size===0||groups.size>1000)throw Error('Choose a file with 1 to 1,000 parts.')
 const bounds=new T.Box3()
 const parts=Array.from(groups.values(),({name,list})=>{
  const geo=mergeGeometries(list)
  geo.computeBoundingBox();bounds.union(geo.boundingBox)
  return {name,geo}
 })
 // Only rename parts in known AZUR exports. Keep custom model labels intact.
 if(parts.length===39||parts.length===13){
  const names=parts.map(p=>originalNames.get(p.name)??p.name)
  const known=parts.length===39 ? names.every(n=>Object.hasOwn(layout,n)) :
   names.includes('Front ring')&&names.includes('Nozzle')&&names.includes('Main shaft')
  if(known&&new Set(names).size===parts.length)parts.forEach((p,i)=>p.name=names[i])
 }
 const center=bounds.getCenter(vec()),s=bounds.getSize(vec())
 const unit=3.68/Math.max(s.x,s.y,s.z)
 if(!Number.isFinite(unit))throw Error('Invalid mesh size.')
 for(const p of parts){
  const c=p.geo.boundingBox.getCenter(vec())
  p.base=c.clone().sub(center).multiplyScalar(unit)
  p.geo.translate(-c.x,-c.y,-c.z).scale(unit,unit,unit)
  p.geo.computeVertexNormals()
 }
 return parts
}
export class Assembly{
 constructor(parts){
  this.parts=parts
  this.scene=new T.Scene()
  this.root=new T.Group();this.scene.add(this.root)
  this.camera=new T.PerspectiveCamera()
  this.armor=parts.length===39&&parts.every(p=>Object.hasOwn(layout,p.name))
  this.turbine=parts.length===13 && parts.some(p=>p.name==='Nozzle')
  this.eye=vec(0,0,6.5);this.ray=new T.Raycaster()
  const sorted=[...parts].sort((a,b)=>a.base.x-b.base.x)
  parts.forEach((p,i)=>{
   const m=p.mesh=new T.Mesh(p.geo,new T.MeshBasicMaterial({side:T.DoubleSide}))
   m.userData.id=i;this.root.add(m)
   p.offset=vec()
   p.dir=this.armor?vec(...layout[p.name]).sub(p.base):
    this.turbine?vec((sorted.indexOf(p)-6)*.49,0,0):
    (p.base.length()<.08?vec(Math.cos(i*2.4),Math.sin(i*2.4),0):p.base.clone().normalize()).multiplyScalar(1.65)
  })
  this.reset()
 }
 reset(){
  this.root.position.set(0,0,-1.16);this.root.rotation.set(0,0,0)
  if(this.turbine)this.root.rotation.set(.23,.63,.12,'ZXY')
  this.zoom=1;this.assemble()
 }
 centerView(aspect){
  this.zoom=1;this.eye.set(0,0,6.5);this.root.position.set(0,0,-1.16)
  // Reframe all visible geometry, including offsets and isolated parts.
  this.update(aspect)
  const box=new T.Box3()
  for(const {mesh} of this.parts)if(mesh.visible)box.expandByObject(mesh,true)
  const mid=box.getCenter(vec()).sub(this.root.position),size=box.getSize(vec())
  this.zoom=clamp(Math.min(3.65*aspect/size.x,3.65/size.y,3.4/size.z),.03,6)
  this.root.position.addScaledVector(mid,-this.zoom)
  this.dirty=true
 }
 assemble(){
  this.select(-1);this.amount=0
  for(const p of this.parts){p.offset.set(0,0,0);p.mesh.quaternion.identity();p.mesh.scale.setScalar(1)}
 }
 select(i){this.selected=i;this.solo=false;this.dirty=true}
 expand(v){this.amount=clamp(v);this.dirty=true}
 spread(){return this.amount}
 update(aspect){
  this.aspect=aspect
  const {x,y,z}=this.eye,c=this.camera
  c.position.copy(this.eye)
  // Fixed physical screen at z=0. Only the eye moves.
  const f=.08/z,a=aspect*2
  c.projectionMatrix.makePerspective((-a-x)*f,(a-x)*f,(2-y)*f,(-2-y)*f,.08,100)
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  c.updateMatrixWorld()
  const wide=this.turbine?1.5:this.armor?.54:1
  const fit=Math.min(1,aspect/(wide+(1.28-wide)*this.amount))
  this.root.scale.setScalar(fit*this.zoom/(1+this.amount*(this.turbine?1.13:.91)))
  this.parts.forEach((p,i)=>{
   p.mesh.position.copy(p.base).addScaledVector(p.dir,this.amount).add(p.offset)
   p.mesh.visible=!this.solo||i===this.selected
  })
  this.scene.updateMatrixWorld(true);this.dirty=false
 }
 pick(x,y,radius=.029){
  const meshes=this.parts.filter(p=>p.mesh.visible).map(p=>p.mesh)
  for(const r of [0,radius*.43,radius])for(let i=0;i<(r?10:1);i++){
   const a=i*Math.PI/5
   this.ray.setFromCamera({x:(x+r*Math.cos(a)/this.aspect)*2-1,y:1-2*(y+r*Math.sin(a))},this.camera)
   const hit=this.ray.intersectObjects(meshes,false)[0]
   if(hit)return hit.object.userData.id
   if(!radius)return -1
  }
  return -1
 }
 move(dx,dy,dz=0,i=this.selected){
  const part=this.parts[i],z=(part?.mesh||this.root).getWorldPosition(vec()).z
  const k=4*(this.eye.z-z)/this.eye.z,delta=vec(dx*k*this.aspect,-dy*k,dz)
  if(part)part.offset.add(delta.applyQuaternion(this.root.quaternion.clone().invert()).divideScalar(this.root.scale.x))
  else{this.root.position.add(delta);this.root.position.z=clamp(this.root.position.z,-4,1.4)}
  this.dirty=true
 }
 spin(axis,angle,i){
  const part=this.parts[i],m=part?.mesh||this.root
  const v=part?axis.clone().applyQuaternion(this.root.quaternion.clone().invert()):axis
  m.rotateOnWorldAxis(v,angle);this.dirty=true
 }
 rotate(x,y,i=this.selected){this.spin(Y,x,i);this.spin(X,y,i)}
 roll(v){this.spin(Z,v,this.selected)}
 resize(k,i=this.selected){
  if(i<0)this.zoom=clamp(this.zoom*k,.2,4)
  else{let s=this.parts[i].mesh.scale;s.setScalar(clamp(s.x*k,.1,5))}
  this.dirty=true
 }
 dispose(){this.scene.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
}
