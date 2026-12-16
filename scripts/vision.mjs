import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises'
const folder = 'public/vision/'
await mkdir(folder, {recursive:true})
await cp('node_modules/@mediapipe/tasks-vision/wasm',folder+'wasm',{recursive:true})
const models = {
 face:'64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
 hand:'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
}
const hash = b => createHash('sha256').update(b).digest('hex')
for(const [name,sha] of Object.entries(models)){
 const path=folder+name+'.task'
 if(hash(await readFile(path).catch(()=>''))===sha)continue
 const url='https://storage.googleapis.com/mediapipe-models/'+name+'_landmarker/'+name+'_landmarker/float16/1/'+name+'_landmarker.task'
 const res=await fetch(url)
 const model=new Uint8Array(await res.arrayBuffer())
 if(!res.ok || hash(model)!==sha)throw Error('Invalid tracking model: '+name)
 await writeFile(path,model)
}
