import { ATLAS, localDate } from './runtime.js';
/* global document, URL, Worker, createImageBitmap, window */
import { parseBoardingPass } from '../../public/meridiel/app/text-import.js';
import { readPrintedPass } from './pass.js';

const engine = new URL('reader/', document.baseURI).href;
function canvas(width,height) {
  const el=document.createElement('canvas');
  el.width=width;
  el.height=height;
  return el;
}

export function samplePass() {
  const el=canvas(1400,560);
  const ctx=el.getContext('2d');
  ctx.fillStyle='#fffdf6';
  ctx.fillRect(0,0,1400,560);
  ctx.fillStyle='#cde5ee';
  ctx.fillRect(0,0,1400,118);
  ctx.fillStyle='#16334e';
  ctx.font='bold 48px monospace';
  ctx.fillText('MERIDIEL     BOARDING PASS',60,76);
  ctx.font='bold 110px monospace';
  ctx.fillText('TPE    -    NRT',60,265);
  ctx.font='bold 58px monospace';
  ctx.fillText('FLIGHT  CI 100',60,395);
  ctx.fillText('SEAT  14A',905,395);
  ctx.fillText('DATE   2025-03-14',60,505);
  return el;
}

export function frame(image) {
  const w=image.videoWidth || image.width, h=image.videoHeight || image.height;
  if (!w || !h || w*h>65000000) throw Error('dimensions');
  const scale=Math.min(2,2200/Math.max(w,h));
  const el=canvas(Math.round(w*scale),Math.round(h*scale));
  const ctx=el.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,el.width,el.height);
  ctx.drawImage(image,0,0,el.width,el.height);
  return el;
}

export async function fromFile(file) {
  if (file.size>20*1024*1024 || !file.type.startsWith('image/') || file.type.includes('svg')) throw Error('image');
  if (typeof createImageBitmap === 'function') {
    const bitmap=await createImageBitmap(file);
    try {return frame(bitmap);} finally {bitmap.close();}
  }
  const image=document.createElement('img');
  image.src=URL.createObjectURL(file);
  try {await image.decode();return frame(image);} finally {URL.revokeObjectURL(image.src);}
}

export function turn(image) {
  const el=canvas(image.height,image.width);
  const ctx=el.getContext('2d');
  ctx.translate(el.width,0);
  ctx.rotate(Math.PI/2);
  ctx.drawImage(image,0,0);
  return el;
}

function readCodes(image,signal) {
  return new Promise(resolve=>{
    const worker=new Worker(engine+'barcode.js');
    const finish=(values=[])=>{
      signal.removeEventListener('abort',cancel);
      window.clearTimeout(timer);
      worker.terminate();
      resolve(values);
    };
    const cancel=()=>finish();
    const timer=window.setTimeout(cancel,12000);
    signal.addEventListener('abort',cancel,{once:true});
    worker.onmessage=e=>finish(e.data);
    worker.onerror=cancel;
    const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height);
    worker.postMessage(pixels,[pixels.data.buffer]);
  });
}

async function readLetters(image,signal,update) {
  const {default: OCR}=await import(engine+'tesseract.esm.min.js');
  signal.throwIfAborted();
  let worker;
  const terminate=()=>worker?.terminate();
  signal.addEventListener('abort',terminate,{once:true});
  try {
    worker=await OCR.createWorker('eng',OCR.OEM.LSTM_ONLY,{
      workerBlobURL:false, workerPath:engine+'worker.min.js',corePath:engine+'tesseract-core-lstm.js',
      langPath:engine, cacheMethod:'none',
      logger:event=>{if (!signal.aborted && event.status==='recognizing text') update(Math.round(event.progress*100));},
    });
    signal.throwIfAborted();
    await worker.setParameters({tessedit_pageseg_mode:OCR.PSM.SPARSE_TEXT,user_defined_dpi:'300'});
    const {data}=await worker.recognize(image,{rotateAuto:true});
    return data.text;
  } finally {
    terminate();
    signal.removeEventListener('abort',terminate);
  }
}

export async function recognize(image,signal,update) {
  const [values]=await Promise.all([readCodes(image,signal).catch(()=>[]), ATLAS.loadReferenceData({urgent:true})]);
  signal.throwIfAborted();
  const opts={today:localDate(),airlines:ATLAS.AIRLINE_CODES,airports:ATLAS.AIRPORTS};
  const legs=values.flatMap(data=>parseBoardingPass(data,opts));
  if(legs.length) return {source:'barcode',legs};
  update(0);
  const value=await readLetters(image,signal,update);
  return {source:'ocr',legs:readPrintedPass(value,opts)};
}
