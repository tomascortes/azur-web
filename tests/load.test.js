import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadGLB,Assembly} from '../src/model.js'
for(const [name,count] of [['iron-man',39],['turbine',13]])test(name,async()=>{
 const bytes=await readFile('public/models/'+name+'.glb')
 const model=new Assembly(await loadGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)))
 assert.equal(model.parts.length,count)
 assert.ok(name==='iron-man'?model.armor:model.turbine)
 const names=new Set(model.parts.map(p=>p.name))
 assert.equal(names.size,count)
 const expected=model.armor?['Faceplate','Left shoulder plate','Right shoulder plate']:['Front ring','Main shaft','Nozzle']
 for(const label of expected)assert.ok(names.has(label),label)
 model.update(1.4);assert.ok(model.pick(.5,.5)>=0)
 model.expand(1);model.update(1.4)
 assert.equal(new Set(model.parts.map(p=>p.mesh.position.toArray().join(','))).size,count)
 model.select(1);model.move(.3,0);model.assemble()
 assert.equal(model.parts[1].offset.length(),0)
})
test('move then center all or isolated geometry without undoing rotations',async()=>{
 const bytes=await readFile('public/models/iron-man.glb')
 const m=new Assembly(await loadGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)))
 m.expand(.8);m.rotate(.35,.2);m.update(1.4)
 const rot=m.root.quaternion.clone()
 m.move(.3,-.2,.2,-1);assert.ok(m.root.position.x>1)
 m.centerView(1.4);m.update(1.4);assert.ok(Math.abs(m.root.position.x)<.4)
 assert.ok(m.root.quaternion.equals(rot));assert.equal(m.amount,.8)
 m.select(3);m.solo=true;m.centerView(1.4);m.update(1.4)
 assert.equal(m.pick(.5,.5),3)
})
