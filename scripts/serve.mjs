import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
const root=fileURLToPath(new URL('../dist',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.glb':'model/gltf-binary','.wasm':'application/wasm','.mp4':'video/mp4'}
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  const file=resolve(root,'.'+(path==='/'?'/index.html':path))
  if(!file.startsWith(root+sep))throw Error()
  const data=await readFile(file)
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const start=range?Number(range[1]):0,end=range?.[2]?Math.min(+range[2],data.length-1):data.length-1
  if(start>end){res.writeHead(416);res.end();return}
  const headers={'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'}
  if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+data.length
  res.writeHead(range?206:200,headers);res.end(data.subarray(start,end+1))
 }catch{res.writeHead(404);res.end('No encontrado')}
})
server.listen(Number(process.env.PORT||0),'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/'
 console.log('Azur · '+url+'\nDeja esta ventana abierta. Para salir pulsa Ctrl+C.')
 if(process.argv.includes('--open'))execFile('open',[url])
})
