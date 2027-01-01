/* global document, navigator, MediaRecorder, HTMLCanvasElement, URL, File, requestAnimationFrame, cancelAnimationFrame, setTimeout, clearTimeout, performance */
export const fps=24;
const videoTypes=['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp8','video/webm'];
export const pickVideoType=()=>typeof MediaRecorder==='function' && !!HTMLCanvasElement.prototype.captureStream &&
  videoTypes.find(type=>MediaRecorder.isTypeSupported?.(type));

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function canShareFile(file) {
  try { return !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { return false; }
}

// Capture only an isolated canvas. No microphone, page capture or uploads.
export async function record({name,width,height,duration,draw},mimeType,signal,preview) {
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  draw(canvas,0);
  const stream=canvas.captureStream(fps);
  let raf,recorder,timer;
  try {
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000});
    const parts=[];
    await new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
      recorder.onstop=resolve;
      recorder.onerror=reject;
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
      recorder.start();
      const start=performance.now();
      let last=-1;
      function tick(now) {
        try {
          const ms=Math.max(0,now-start);
          const frame=Math.floor(ms*fps/1000);
          if (frame!==last) {
            const time=Math.min(ms/1000,duration);
            draw(canvas,time);
            preview(canvas,time);
            last=frame;
          }
          if (ms>=duration*1000) recorder.stop();
          else raf=requestAnimationFrame(tick);
        } catch(error){reject(error);}
      }
      raf=requestAnimationFrame(tick);
      timer=setTimeout(()=>reject(new Error('Encoder timeout')),duration*1000+10000);
    });
    if (!parts.length) throw new Error('No encoded frames');
    const type=mimeType.split(';')[0];
    return new File(parts,name+'.'+type.split('/')[1],{type});
  } finally {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    if (recorder?.state==='recording') recorder.stop();
    stream.getTracks().forEach(track=>track.stop());
    canvas.width=canvas.height=0;
  }
}
