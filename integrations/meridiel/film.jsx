import { UI, t } from './runtime.js';
import { label } from './diary.js';
import { drawFrame, skyFor } from './motion.js';
import { saveBlob, canShareFile, pickVideoType, record, fps } from './recorder.js';

const {useRef,useState,useLayoutEffect}=React;
const clock=s=>'0:'+String(Math.floor(s)).padStart(2,'0');

export function makeFilm(poster,rows,palette,caption,name) {
  const hold=[0,4.5,3.25,2.5][rows.length];
  return {poster,palette,caption,name,hold,duration:hold*rows.length+1.5,
    rows:rows.map(row=>({...row,sky:skyFor(row.img,row.crop,row.photo)}))};
}
export function useFilm(film,description,placeholder) {
  const [playing,play]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [busy,working]=useState(false);
  const [issue,warn]=useState('');
  const [file,keep]=useState(null);
  const canvas=useRef(null);
  const slider=useRef(null);
  const time=useRef(null);
  const current=useRef(0);
  const request=useRef(null);
  const mime=pickVideoType();
  function progress(seconds) {
    current.current=seconds;
    slider.current.value=seconds;
    time.current.textContent=busy || request.current ?
      Math.floor(seconds*100/film.duration)+'%' : clock(seconds)+' / '+clock(film.duration);
  }
  function show(seconds) {
    drawFrame(canvas.current,film,seconds);
    progress(seconds);
  }
  function stop(){
    request.current?.abort();
    request.current=null;
  }
  useLayoutEffect(()=>{
    working(false);keep(null);warn('');
    if(!film)return;
    show(playing?0:Math.min(current.current||film.duration,film.duration));
    const hide=()=>{
      if(document.hidden && request.current) {stop();working(false);warn('interrupted');}
    };
    document.addEventListener('visibilitychange',hide);
    return ()=>{stop();document.removeEventListener('visibilitychange',hide);};
  },[film]);

  useLayoutEffect(()=>{
    if(!film || busy)return;
    if(!playing) {progress(current.current);return;}
    let frame;
    let last=-1;
    const start=performance.now()-1000*current.current;
    const tick=now=>{
      const step=Math.floor(now*fps/1000);
      if (step!==last){
        show(Math.max(0,(now-start)/1000)%film.duration);
        last=step;
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[film,playing,busy]);

  async function download(video) {
    if (!film || request.current) return;
    if (file && file.type.startsWith(video?'video/':'image/')) {saveBlob(file,file.name);return;}
    const task=new AbortController();
    request.current=task;
    working(true);warn('');
    try {
      let result;
      if(video) {
        result=await record({
          name:film.name,width:1080,height:1920,duration:film.duration,
          draw:(el,seconds)=>drawFrame(el,film,seconds),
        },mime,task.signal,(image,seconds)=>{
          const el=canvas.current;
          el.getContext('2d').drawImage(image,0,0,el.width,el.height);
          progress(seconds);
        });
      } else {
        const blob=await new Promise(resolve=>film.poster.toBlob(resolve,'image/png'));
        if(!blob)throw new Error('Empty PNG');
        result=new File([blob],film.name+'.png',{type:'image/png'});
      }
      if(task.signal.aborted)return;
      keep(result);
      saveBlob(result,result.name);
    } catch {
      if (!task.signal.aborted)warn(video?'videoFail':'fail');
    } finally {
      if(request.current===task){request.current=null;working(false);}
    }
  }
  async function share(){
    try {await navigator.share({files:[file]});}
    catch(err){if (err.name!=='AbortError')warn('shareFail');}
  }
  const preview=<div className="film-player">
    <div className="story-preview">
      <canvas ref={canvas} width="540" height="960" hidden={!film} role="img" aria-label={description}/>
      {!film && placeholder}
    </div>
    {film && <div className="film-timeline">
      <button disabled={busy} onClick={()=>play(!playing)} aria-label={label(playing?'pauseFilm':'playFilm')}>
        {playing ? <UI.Icon.pause/> : <UI.Icon.play/>}
      </button>
      <input type="range" ref={slider} aria-label={label('position')} step="0.01" min="0" max={film.duration}
        disabled={busy} onChange={e=>{play(false);show(+e.target.value);}}/>
      <span ref={time}/>
    </div>}
  </div>;
  const actions=<div className="film-export">
    {busy ? <button className="btn cancel-film" onClick={()=>{stop();working(false);}}>{label('cancelFilm')}</button> :
      <>
        {mime && <button className="btn btn-accent save-story" disabled={!film} onClick={()=>download(true)}>
          <UI.Icon.download/>{label('video')} · {mime.startsWith('video/mp4')?'MP4':'WebM'}
        </button>}
        <button className={'btn save-print'+(!mime?' btn-accent':'')} disabled={!film}
          aria-label={label('save')} onClick={()=>download(false)}><UI.Icon.download/> PNG</button>
        {file && canShareFile(file) && <button className="btn share-film" aria-label={t('top.share')} onClick={share}>
          <UI.Icon.share/>{file.type.startsWith('video/')?label('shareFilm'):'PNG'}
        </button>}
      </>}
    {issue && <p role="alert">{label(issue)}</p>}
    {!mime && <p>{t('share.videoUnsupported')}</p>}
  </div>;
  return {preview,actions,busy};
}
