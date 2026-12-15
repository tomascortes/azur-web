import test from 'node:test'
import assert from 'node:assert/strict'
import {readHand,Controller,facePose,headOffset} from '../src/gestures.js'
import {pose} from '../src/hands.js'
function sample(type,x=.5){
 return readHand(pose(type).map(([a,b])=>({x:1-x-a/500,y:.5+b/500})),1)
}
function rig(){
 let log=[],amount=0
 const actions={pick:()=>4,spread:()=>amount,expand:v=>amount=v}
 for(let name of ['move','roll','rotate','resize','select'])actions[name]=(...rest)=>log.push([name,...rest])
 const c=new Controller(actions)
 const hold=(...hands)=>{for(let i=0;i<5;i++)c.step(hands)}
 return {c,hold,log,actions}
}
test('two fingers grab a single piece, three grab the assembly until release',()=>{
 const {c,hold,log}=rig()
 hold(sample('piece'));assert.equal(c.mode,'piece')
 assert.deepEqual(log[0],['select',4])
 hold(sample('group'));assert.equal(c.mode,'group')
 hold(sample('piece'));assert.equal(c.mode,'group')
 assert.deepEqual(log.filter(a=>a[0]==='select'),[['select',4],['select',-1]])
 hold(sample('palms'));assert.equal(c.mode,'')
})
test('three fingers together over a piece do not grab that piece',()=>{
 const {c,hold,log}=rig()
 c.step([sample('piece')]);hold(sample('group'))
 assert.deepEqual(log[0],['select',-1])
})
test('both palms spread and contract, without resizing',()=>{
 const {hold,log,actions}=rig()
 hold(sample('palms',.41),sample('palms',.59))
 hold(sample('palms',.18),sample('palms',.82))
 assert.equal(actions.spread(),1)
 hold(sample('palms',.41),sample('palms',.59))
 assert.equal(actions.spread(),0)
 assert.ok(!log.find(a=>a[0]==='resize'))
})
test('two pinches resize, a fist rotates, losing tracking releases',()=>{
 const {c,hold,log}=rig()
 hold(sample('piece',.3),sample('piece',.7))
 hold(sample('piece',.2),sample('piece',.8))
 assert.ok(log.some(a=>a[0]==='resize' && a[1]>1))
 hold();hold(sample('fist'));hold(sample('fist',.55))
 assert.ok(log.some(a=>a[0]==='rotate' && a[1]>0))
 hold();assert.equal(c.mode,'')
})
test('pinch tolerance, release hysteresis and misses',()=>{
 const {c,hold,actions}=rig()
 const p={...sample('piece'),pinch:.51}
 hold(p);assert.equal(c.mode,'')
 c.threshold=.57;hold(p);assert.equal(c.mode,'piece')
 hold({...p,pinch:.7});assert.equal(c.mode,'piece')
 hold();actions.pick=()=>-1;hold(p);assert.equal(c.mode,'miss')
})
test('head tracking mirrors x, moves closer and returns to center',()=>{
 const l=[];l[33]={x:.45,y:.5};l[263]={x:.55,y:.5}
 const ref=facePose(l,1)
 assert.deepEqual(headOffset(ref,ref),[0,0,6.5])
 l[33].x=.3
 const [x,y,z]=headOffset(ref,facePose(l,1))
 assert.ok(x>0 && y===0 && z<6.5)
})
