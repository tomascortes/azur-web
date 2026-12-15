import {readHand,facePose} from './gestures.js'
let vision
export async function track(video,receive,signal){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Usa HTTPS o localhost para activar la cámara.')
 const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:540},facingMode:'user'},audio:false})
 const stop=()=>{stream.getTracks().forEach(t=>t.stop());video.srcObject=null}
 if(signal.aborted){for(const t of stream.getTracks())t.stop();return}
 signal.addEventListener('abort',stop,{once:true})
 stream.getVideoTracks()[0].onended=()=>receive(null)
 video.srcObject=stream
 await video.play()
 const root=new URL('./vision/',document.baseURI).href
 if(!vision){
  const {FilesetResolver,HandLandmarker,FaceLandmarker}=await import('@mediapipe/tasks-vision')
  const files=await FilesetResolver.forVisionTasks(root+'wasm')
  const options=name=>({baseOptions:{modelAssetPath:root+name+'.task'},runningMode:'VIDEO'})
  const hands=await HandLandmarker.createFromOptions(files,{...options('hand'),numHands:2,minHandDetectionConfidence:.48,minTrackingConfidence:.45,minHandPresenceConfidence:.45})
  try {
   vision={hands,face:await FaceLandmarker.createFromOptions(files,{...options('face'),numFaces:1})}
  }catch(e){hands.close();throw e}
 }
 let last=-1,prev=0,frames=0,pose
 function update(t){
  if(signal.aborted)return
  if(video.readyState>=2 && last!==video.currentTime && t-prev>=30){
   last=video.currentTime;prev=t
   try{
    const points=vision.hands.detectForVideo(video,t).landmarks
    const ratio=video.videoWidth/video.videoHeight
    if(frames++%2===0){
     const face=vision.face.detectForVideo(video,t).faceLandmarks[0]
     pose=face?facePose(face,ratio):null
    }
    receive({points,hands:points.map(lm=>readHand(lm,ratio)),pose})
   }catch(error){console.error(error);receive(null);return}
  }
  requestAnimationFrame(update)
 }
 requestAnimationFrame(update)
}
