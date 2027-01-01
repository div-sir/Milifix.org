import { UI, ATLAS, t, localDate } from './runtime.js';
import { analyzeDrafts } from '../../public/meridiel/app/csv-import.js';
import { parseItinerary } from './pass.js';
import { say } from './reader-copy.js';
import { frame, fromFile, recognize, samplePass, turn } from './scan.js';

const { useRef, useState, useEffect } = React;

export { bindClub } from './runtime.js';
function ScanIcon() {
  return <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 18 18" fill="currentColor">
    <path d="M1 1h5v2H3v3H1zM12 1h5v5h-2V3h-3zM1 12h2v3h3v2H1zM15 12h2v5h-5v-2h3zM1 8h16v2H1zM5 5h8v2H5zm0 6h8v2H5z"/>
  </svg>;
}
function Copy({value,title}) {
  const [state,set]=useState('');
  const copy=async()=>{
    try {await navigator.clipboard.writeText(value);set('copied');}
    catch {set('manual');}
  };
  return <><button className="btn" onClick={copy}>{state==='copied'?say('copied'):title}</button>
    {state==='manual' && <textarea readOnly aria-label={title} value={value} onFocus={e=>e.target.select()}/>}</>;
}
function Connector({onRead,error,initialText,access,AccessPanel}) {
  const [value,change]=useState(initialText||'');
  const url=new URL('/mcp/meridiel',window.location.origin).href;
  const draft=<>
    <div className="mcp-info">
      <div><b>Meridiel MCP</b><Copy title={say('copy')} value={url}/></div>
      <code>{url}</code>
      <details>
        <summary>{say('setup')}</summary>
        <p>{say('endpoint')}</p>
        <p>{say('aiHint')}</p>
      </details>
    </div>
    {!access && <a className="btn" href="https://milifix.com/meridiel/#ai">{say('authorize')}<UI.Icon.arrow/></a>}
    <p>{say('privacy')}</p>
    <Copy value={say('promptText')} title={say('prompt')}/>
    <label>{say('paste')}
      <textarea placeholder={'2025-03-14 TPE NRT CI100\n2025-03-20 NRT TPE BR197'} value={value}
        autoCapitalize="characters" spellCheck="false" maxLength={1200} onChange={e=>change(e.target.value)}/>
    </label>
    {error && <p role="alert">{say(error)}</p>}
    <button className="btn btn-accent" disabled={!value.trim()} onClick={()=>onRead(value)}>{say('check')}<UI.Icon.arrow/></button>
  </>;
  return <section className="reader-ai">
    {access ? <AccessPanel {...access} Copy={Copy}>{draft}</AccessPanel> : draft}
  </section>;
}

function Camera({onCapture,reset,fail}) {
  const video=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const target=video.current;
    let cancelled=false;
    const stop=stream=>stream?.getTracks().forEach(track=>track.stop());
    navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920}},audio:false})
      .then(stream=>{if(cancelled)stop(stream);else target.srcObject=stream;})
      .catch(()=>{if(!cancelled)fail();});
    return ()=>{cancelled=true;stop(target.srcObject);target.srcObject=null;};
  },[]);
  return <>
    <video autoPlay muted playsInline ref={video} aria-label={say('camera')} onCanPlay={()=>setReady(true)} onError={fail}/>
    <p>{say('hint')}</p>
    <div className="reader-buttons">
      <button className="btn" onClick={reset}>{say('reset')}</button>
      <button className="btn btn-accent" disabled={!ready} onClick={()=>onCapture(frame(video.current))}><ScanIcon/>{say('snap')}</button>
    </div>
  </>;
}

function Scanner({scan,error,fail}) {
  const pick=useRef(null), camera=useRef(null);
  const [live,showLive]=useState(false);
  const onPhoto=e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(file) scan(fromFile(file));
  };
  const start=()=>{
    if ('capture' in camera.current && window.matchMedia('(pointer: coarse)').matches) camera.current.click();
    else if(navigator.mediaDevices?.getUserMedia) showLive(true);
    else camera.current.click();
  };
  if (live) return <Camera onCapture={scan} reset={()=>showLive(false)} fail={()=>{showLive(false);fail('cameraError');}}/>;
  return <section className="reader-intro">
    <div className="pass-art" aria-hidden="true">
      <div className="pass-camera"><img src="art/club/camera.png" alt=""/><img src="art/club/Tokyo.png" alt=""/></div>
      <div className="pass-slip"><b>BOARDING PASS</b><strong>TPE <UI.Icon.planeFill/> NRT</strong><span>CI 100　 ·　 14A</span><i/></div>
    </div>
    <p>{say('hint')}</p>
    <div className="reader-buttons">
      <button className="btn btn-accent" onClick={start}><ScanIcon/>{say('camera')}</button>
      <button className="btn" onClick={()=>pick.current.click()}><UI.Icon.plus/>{say('choose')}</button>
    </div>
    <p className="paste-tip">{say('pasteImage')} <kbd>{/Mac/.test(navigator.platform)?'⌘ V':'Ctrl + V'}</kbd></p>
    <input type="file" accept="image/*" ref={pick} hidden aria-label={say('choose')} onChange={onPhoto}/>
    <input type="file" accept="image/*" capture="environment" ref={camera} hidden aria-label={say('snap')} onChange={onPhoto}/>
    {error && <p role="alert">{say(error)}</p>}
    <button className="try-pass" onClick={()=>scan(samplePass())}>{say('useSample')} <UI.Icon.arrow/></button>
    <p className="pass-local"><UI.Icon.lock/>{say('local')}</p>
  </section>;
}

function Review({legs,setLegs,existing,onSave,demo,syncing}) {
  const result=analyzeDrafts(legs.map((raw,i)=>({line:i+1,raw})),{airports:ATLAS.AIRPORTS,existing,today:localDate()});
  const update=(i,key,value)=>{
    const part={ [key]:value };
    if(key==='flightNo'){
      const airline=no=>ATLAS.AIRLINE_CODES.get(no.slice(0,2)) || '';
      if(!legs[i].airline || legs[i].airline===airline(legs[i].flightNo)) part.airline=airline(value);
    }
    setLegs(legs.map((leg,n)=>n===i?{...leg,...part}:leg));
  };
  const fields=[['o','from',3],['d','to',3],['date','date'],['flightNo','flightNo',16],['airline','airline',80],['seat','seat',16]];
  return <>
    {legs.map((leg,i)=>{
      const row=result.rows[i];
      return <fieldset key={i} className="leg-fields">
        <legend>{String(i+1).padStart(2,'0')}　{ATLAS.AIRPORTS[leg.o]?.city || leg.o || '…'} → {ATLAS.AIRPORTS[leg.d]?.city || leg.d || '…'}</legend>
        {fields.map(([key,label,max])=><label key={key}>{t('add.'+label)}
          <input type={key==='date'?'date':'text'} maxLength={max} required={['o','d','date'].includes(key)}
            value={leg[key]||''} autoComplete="off" spellCheck="false" autoCapitalize={key==='airline'?'words':'characters'}
            onChange={e=>update(i,key,key==='airline'?e.target.value:e.target.value.toUpperCase())}/>
        </label>)}
        {row.issues.map((issue,n)=><p key={n} role="status">{t(issue.code,issue.params)}</p>)}
        {legs.length>1 && <button className="try-pass" onClick={()=>setLegs(legs.filter((_,n)=>n!==i))}><UI.Icon.trash/>{say('remove')}</button>}
      </fieldset>;
    })}
    {demo && <p>{say('demo')}</p>}
    <button className="btn btn-accent reader-save" disabled={syncing || result.flights.length!==legs.length}
      onClick={()=>onSave(result.flights)}>{syncing?say('update'):demo?say('next'):t('import.confirm',{count:legs.length})}<UI.Icon.arrow/></button>
  </>;
}

export function Reader({access,AccessPanel,mode,initial,initialText,existing=[],onSave,onClose,pushToast,demo=false,syncing=false}) {
  const ref=useRef(null),job=useRef(null);
  const [tab,setTab]=useState(mode);
  const [legs,setLegs]=useState(initial || []);
  const [error,fail]=useState('');
  const [photo,setPhoto]=useState(null);
  const [source,setSource]=useState('');
  const [busy,progress]=useState('');
  const [loaded,ready]=useState(false);
  const review=!!legs.length;
  const reset=()=>{
    job.current?.abort();
    setLegs([]);fail('');setPhoto(null);progress('');setSource('');
  };
  const parse=(value)=>{
    const results=parseItinerary(value,ATLAS.AIRLINE_CODES);
    if(!results.length){fail('invalid');return;}
    setLegs(results);setSource('ai');fail('');
  };
  useEffect(()=>{
    const node=ref.current;
    node.showModal();
    node.focus();
    let active=true;
    ATLAS.loadReferenceData({urgent:true}).then(()=>{
      if(!active)return;
      ready(true);
      if(initialText) parse(initialText);
    });
    return ()=>{active=false;job.current?.abort();node.close();};
  },[]);
  useEffect(()=>{ref.current.scrollTop=0;},[review,tab]);
  const scan=async input=>{
    reset();
    const request=new AbortController();
    job.current=request;
    const timeout=window.setTimeout(()=>{
      request.abort();fail('failed');progress('');
    },60000);
    request.signal.addEventListener('abort',()=>window.clearTimeout(timeout),{once:true});
    progress(say('reading'));
    let image;
    try{
      image=await input;
      if(request.signal.aborted)return;
      setPhoto(image);
      const result=await recognize(image,request.signal,n=>progress(n?say('readingText')+' '+n+'%':say('loading')));
      if(request.signal.aborted)return;
      if(!result.legs.length) fail('failed');
      else {setLegs(result.legs);setSource(result.source);}
    } catch {
      if(!request.signal.aborted)fail(image?'failed':'badFile');
    } finally {
      window.clearTimeout(timeout);
      if(!request.signal.aborted)progress('');
    }
  };
  const close=()=>{job.current?.abort();onClose();};
  const title=review?say('check'):say(tab);
  const pasteImage=e=>{
    if(tab!=='scan' || busy || review || photo) return;
    const file=Array.from(e.clipboardData?.files || []).find(f=>f.type.startsWith('image/'));
    if(!file)return;
    e.preventDefault();
    scan(fromFile(file));
  };
  return <dialog className="diary-sheet pass-reader" ref={ref} aria-label={title} onPaste={pasteImage}
    onCancel={close} onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation();}}
    onClick={e=>{if(e.target===ref.current)close();}}>
    <div className="pass-content">
      <header>
        {review ? <h2>{title}</h2> : ['scan','ai'].map(key=><button className="pass-tab" key={key}
          aria-pressed={tab===key} onClick={()=>{if(tab!==key){reset();setTab(key);}}}>
          {key==='scan'?<ScanIcon/>:<UI.Icon.link/>}{say(key)}
        </button>)}
        <button className="icon-btn" onClick={close} aria-label={t('common.close')}><UI.Icon.x/></button>
      </header>
      <div className="pass-body">
        {photo && <div className="pass-image"><canvas aria-label={say('compare')} ref={el=>{
          if(!el || el._photo===photo)return;
          el._photo=photo;el.width=photo.width;el.height=photo.height;el.getContext('2d').drawImage(photo,0,0);
        }}/></div>}
        {busy && <p className="pass-busy" role="status"><span className="spin spin-sm"/>{busy}</p>}
        {!busy && !photo && !review && (tab==='ai'?
          <Connector access={access} AccessPanel={AccessPanel} onRead={parse} error={error} initialText={initialText}/> :
          <Scanner scan={scan} fail={fail} error={error}/>)}
        {photo && !busy && error && <p role="alert">{say(error)}</p>}
        {review && source && <p><b>{say(source)}</b>{source!=='ai' && ' · '+say('checkDate')}</p>}
        {(review || photo || busy) && <div className="reader-buttons revise">
          {photo && !busy && <button className="try-pass" onClick={()=>scan(turn(photo))}><UI.Icon.rotate/>{say('turn')}</button>}
          <button className="try-pass" onClick={reset}>{say('reset')}</button>
          {photo && !review && !busy && <button className="try-pass" onClick={()=>{setLegs([{}]);fail('');}}>{t('add.tabManual')}</button>}
        </div>}
        {review && <Review legs={legs} setLegs={setLegs} existing={existing} demo={demo} syncing={syncing || !loaded}
          onSave={flights=>{onSave(flights);pushToast?.(t('import.done',{count:flights.length}));close();}}/>}
      </div>
    </div>
  </dialog>;
}
