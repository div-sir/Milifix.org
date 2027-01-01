import { UI, ATLAS, MapStage, intlLocale, t } from './runtime.js';
import { city, label, route, picture, stampsFor } from './diary.js';
import { filterLog } from '../../public/meridiel/app/journal.js';
import { Story } from './story.jsx';
import { Reader, ReaderActions } from './reader-launch.jsx';

const { useState, useRef, useMemo, useEffect } = React;
const drawings = {
  journal:'M2 1h12v14H2V1zm2 2v10h8V3H4zm-4 1h5v2H0V4zm0 6h5v2H0v-2zm6-5h2v1h1V5h2v3h-1v1H9v1H8V9H7V8H6z',
  passport:'M2 1h12v14H2zm2 2v10h8V3zm2 8h4v1H6zM7 4h2v1h2v4H9v1H7V9H5V5h2zm0 2v2h2V6z',
  grid:'M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z',
  star:'M7 0h2v3h1v2h5v2h-2v2h-2v2h1v4h-2v-1H9v-1H7v1H6v1H4v-4h1V9H3V7H1V5h5V3h1z',
  story:'M0 4h4V2h8v2h4v10H0zm2 2v6h12V6zm5 0h2v1h2v4H9v1H7v-1H5V7h2zm0 2v2h2V8z',
};
function Pixel({name}) {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" fillRule="evenodd"><path d={drawings[name]} /></svg>;
}
function Banner({flights,empty,onPlay,make}) {
  const s = useMemo(()=>ATLAS.statsFor(flights),[flights]);
  return <section className="diary-banner">
    <img alt="" src="art/club/traveller.png" />
    <div className="diary-intro">
      <div className="club-type"><UI.Icon.planeFill/> Photo Club</div>
      <h1>{label(empty?'blank':'headline')}</h1>
      {empty ? <button className="btn btn-ghost" onClick={onPlay}><UI.Icon.play/>{t('login.demo')}</button> :
        <dl>{[[s.flights,t('stat.flights')],[s.countries,label('places')],[s.km,label('distance')]].map(([value,title])=>
          <div key={title}><dt>{title}</dt><dd>{UI.fmtNum(Math.round(value))}</dd></div>)}</dl>}
    </div>
    {!empty && <button className="btn btn-accent make-story" onClick={make} disabled={!flights.length}>
      <Pixel name="story" />{label('story')}
    </button>}
  </section>;
}

function Album({flights,list,open,onFav,syncing}) {
  const [limit,setLimit]=useState(24);
  useEffect(()=>setLimit(24),[flights]);
  return <>
    <div className={'memories'+(list?' lines':'')}>
      {flights.slice(0,limit).map(f => <article className="memory" key={f.id}>
        <button className="open-memory" onClick={()=>open(f.id)} aria-haspopup="dialog">
          <img className={picture(f)===f.photo?'user-pic':''} src={picture(f)} alt="" loading="lazy" />
          <span className="memory-city">{city(f)}</span>
          <time dateTime={f.date}>{UI.fmtDate(f.date)}</time>
          <span className="memory-route">{f.from.code}<UI.Icon.planeFill/>{f.to.code}</span>
          <span className="memory-km">{UI.fmtNum(Math.round(f.km))} km</span>
          {list && <span className="operator">{[f.flightNo,f.airline].filter(Boolean).join(' · ')}</span>}
        </button>
        {onFav && <button className="pin" aria-label={t('detail.favourite')+' '+route(f)}
          aria-pressed={!!f.fav} disabled={syncing} onClick={()=>onFav(f.id)}><Pixel name="star"/></button>}
      </article>)}
    </div>
    {limit < flights.length && <button className="btn load-more" onClick={()=>setLimit(limit+24)}>{label('more')}</button>}
  </>;
}

function Passport({flights,all,filters,filter,open}) {
  const [expanded,setExpanded]=useState(false);
  const wall=useRef(null);
  const [edges,setEdges]=useState({left:false,right:false});
  const cover=useRef(null);
  const {airport}=filters;
  // Keep the other stamps within reach while one airport is selected.
  const stamps=useMemo(()=>stampsFor(airport ? filterLog(all,{...filters,airport:''}) : flights),[all,flights,filters]);
  const monthly=useMemo(()=>{
    const counts=Array(12).fill(0);
    if (expanded) flights.forEach(f=>counts[Number(f.date.slice(5,7))-1]++);
    return counts;
  },[expanded,flights]);
  const move=dir=>{
    const el=wall.current;
    el.scrollBy({left:dir*el.clientWidth*.85,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  React.useLayoutEffect(()=>{
    const el=wall.current;
    if (!el || expanded) return;
    const selected=el.querySelector('[aria-pressed=true]');
    if (selected) el.scrollLeft=selected.offsetLeft-(el.clientWidth-selected.offsetWidth)/2;
  },[expanded,airport,stamps]);
  useEffect(()=>{
    const el=wall.current;
    if (!el || expanded) return;
    const update=()=>{
      const left=el.scrollLeft>2;
      const right=el.scrollWidth-el.clientWidth-el.scrollLeft>2;
      setEdges(old=>old.left===left && old.right===right ? old : {left,right});
    };
    const observer=new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll',update);
    return ()=>{observer.disconnect();el.removeEventListener('scroll',update);};
  },[expanded,stamps.length]);
  if (!stamps.length) return null;
  return <section className={'passport'+(expanded?' spread':'')} ref={cover} aria-label={label('stamps')}>
    <header className="passport-head">
      <button className="stamp-toggle" aria-label={label('passport')} aria-expanded={expanded}
        onClick={()=>setExpanded(!expanded)}>
        <Pixel name="passport"/>{label('passport')}<small>{stamps.length}</small><UI.Icon.chevron/>
      </button>
      {!expanded && (edges.left || edges.right) && <div className="stamp-scroll">
        {[-1,1].map(dir=><button key={dir} disabled={dir<0?!edges.left:!edges.right} aria-label={label(dir<0?'prevStamps':'nextStamps')} onClick={()=>move(dir)}>
          <UI.Icon.arrow/>
        </button>)}
      </div>}
    </header>
    <div className="stamp-wall" ref={wall}>{stamps.map((ap,i)=>
      <button key={ap.code} aria-pressed={airport===ap.code}
        onClick={()=>{
          filter({airport:airport===ap.code?'':ap.code});
          if (expanded) {
            setExpanded(false);
            cover.current.scrollIntoView({block:'start'});
          }
        }} title={ap.city+' · '+label('visit')+' '+ap.ids.size}>
        <span className={'stamp tint-'+i%4}>
          <small>{ap.cc?.toUpperCase()} ✦ {ap.ids.size}</small>
          <strong>{ap.code}</strong><span aria-label={label('first')}>{ap.first.slice(0,7).replace('-','.')}</span>
        </span>
        <b>{ap.city || ap.code}</b>
      </button>)}</div>
    {expanded && !!flights.length && <div className="passport-stats">
      <section className="stamp-page">
        <h2>{label('monthly')}</h2>
        <div className="month-chart">{monthly.map((n,i)=>
          <div key={i} title={new Date(2000,i,1).toLocaleDateString(intlLocale(),{month:'long'})}>
            <b>{n||''}</b><i style={{height:(n/Math.max(1,...monthly)*88+3)+'px'}}/><span>{i+1}</span>
          </div>)}</div>
      </section>
      <UI.StatsRail flights={flights} onSelect={open}/>
    </div>}
  </section>;
}

function Routes({view,theme,paused,open}) {
  const {flights,selected,select}=view;
  const [playing,setPlaying]=useState(false);
  const position=flights.indexOf(selected);
  const active=useRef(null);
  const step=(dir)=>{
    setPlaying(false);
    const start = position < 0 && dir < 0 ? 0 : position;
    const index = (start + dir + flights.length) % flights.length;
    select(flights[index].id);
  };
  const toggle=()=>{
    if (!playing && (position<0 || position===flights.length-1)) select(flights[0].id);
    setPlaying(!playing);
  };
  useEffect(()=>{
    if (!selected) setPlaying(false);
    const node=active.current;
    if (node) node.parentNode.scrollTop=node.offsetTop;
  },[selected]);
  useEffect(()=>{
    if (!playing || paused || position<0) return;
    const timer=setTimeout(()=>{
      const next=flights[position+1];
      if(next) select(next.id);
      else setPlaying(false);
    },4500);
    return ()=>clearTimeout(timer);
  },[playing,position,flights,paused,select]);
  return <div className="diary-map">
    <MapStage view={{...view,select:id=>{setPlaying(false);select(id);}}} theme={theme} paused={paused}/>
    <section className="itinerary">
      <h2>{t('log.title')} <small>{flights.length}</small></h2>
      {flights.length>1 && <div className="replay">
        <button className="icon-btn" onClick={()=>step(-1)} aria-label={label('prev')}><UI.Icon.arrow/></button>
        <button className="btn" onClick={toggle}>{playing?<UI.Icon.pause/>:<UI.Icon.play/>}{label(playing?'pause':'play')}</button>
        <button className="icon-btn" onClick={()=>step(1)} aria-label={label('next')}><UI.Icon.arrow/></button>
      </div>}
      {selected && <button className="btn btn-accent itinerary-open" onClick={()=>{setPlaying(false);open(selected.id);}}>{label('details')} · {selected.from.code} → {selected.to.code}</button>}
      <div className="route-list">{flights.map(f=><button className="route-line" key={f.id} aria-pressed={selected===f}
        ref={selected===f ? active : null} onClick={()=>{setPlaying(false);select(f.id);}}><b>{route(f)}</b><time dateTime={f.date}>{UI.fmtDate(f.date)}</time><span>{city(f)}</span></button>)}</div>
    </section>
  </div>;
}

// The browser keeps focus inside the open page and restores it to the opener.
function Sheet({name,onClose,children}) {
  const ref=useRef(null);
  useEffect(()=>{
    const node=ref.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  return <dialog className="diary-sheet" aria-label={name} ref={ref} onCancel={onClose}
    onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation();}}
    onClick={e=>{if(e.target===ref.current)onClose();}}>{children}</dialog>;
}

export function Journal({view, theme, paused, openAdd, openBackup, onDemo, onAdd, onStart, ...handlers}) {
  const {flights,filters,filter,all,years,reset}=view;
  const [page,setPage]=useState('journal');
  const [list,setList]=useState(false);
  const [pageId,open]=useState(null);
  const [printing,print]=useState(null);
  const [reader,setReader]=useState(null);
  const read=mode=>openAdd ? openAdd(mode) : setReader({mode});
  const main=useRef(null);
  // A shared preview URL may open the sample directly. Leaving the sample
  // should not put the visitor back in it on their next reload.
  useEffect(()=>{
    const incoming=()=>{
      const hash=window.location.hash;
      if(hash==='#scan' || hash==='#ai')read(hash.slice(1));
      else if(onAdd)return;
      else if(hash.startsWith('#flights=')){
        let value='';
        try {if(hash.length<=1800)value=decodeURIComponent(hash.slice(9));} catch {}
        setReader({mode:'ai',initialText:value || ' '});
      } else return;
      window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
    };
    incoming();
    window.addEventListener('hashchange',incoming);
    return ()=>{
      window.removeEventListener('hashchange',incoming);
      if(onAdd)return;
      const url=new URL(window.location.href);
      if (!url.searchParams.has('demo')) return;
      url.searchParams.delete('demo');
      window.history.replaceState(window.history.state,'',url);
    };
  },[onAdd]);
  const empty=!all.length;
  const current = all.find(f=>f.id===pageId);
  const close=()=>open(null);
  const go=(next)=>{
    setPage(next);
    main.current.scrollTop=0;
  };
  const locate=(id)=>{
    close();
    if(view.selected?.id!==id) view.select(id);
    go('map');
  };
  const showSheet = !!current && !printing;
  const tabs=['journal','map'];
  return <>
    {!empty && <nav className="book-tabs" aria-label={t('tabs.label')}>
      {tabs.map(key=><button key={key} aria-current={page===key?'page':undefined} onClick={()=>go(key)}>
        {key==='map'? <UI.Icon.globe/> : <Pixel name={key}/>}{label(key)}
      </button>)}
    </nav>}
    <main className="book-scroll" ref={main}>
      <div className="book-page">
        {page==='journal' || empty ? <Banner flights={flights} empty={empty} onPlay={onDemo}
          make={()=>print(flights.slice(0,3).map(f=>f.id))}/> : null}
        {empty && <ReaderActions open={read}/>}
        {empty ? <div className="book-start">
          {['manual','paste','import'].map(kind=>
            <button key={kind} onClick={()=>openAdd(kind)}>
              <img alt="" src={'art/club/'+kind+'.png'}/>
              <b>{t('onboard.'+(kind==='import'?'csv':kind))}</b>
              <UI.Icon.arrow/>
            </button>)}
          <button className="backup-start" onClick={openBackup}><UI.Icon.download/>{t('menu.backup')}</button>
        </div> : <>
          {page==='journal' && <Passport flights={flights} all={all} filters={filters} filter={filter} open={open}/>}
          <div className="book-tools">
            <h2>{label(page==='journal'?'memories':page)} <small>{UI.fmtNum(flights.length)}</small></h2>
            {page==='journal' && <div className="view-kind">
              {['grid','list'].map((key,i)=><button key={key} aria-label={label(key)} title={label(key)}
                aria-pressed={list===!!i} onClick={()=>setList(!!i)}>{i ? <UI.Icon.list/> : <Pixel name="grid"/>}</button>)}
            </div>}
            {page==='journal' && <ReaderActions open={read}/>}
            <div className="book-filters">
              <label><UI.Icon.search/><input aria-label={t('log.search')} type="search" placeholder={t('log.search')}
                value={filters.query} onChange={e=>filter({query:e.target.value})}/></label>
              <select aria-label={t('log.year')} value={filters.year} onChange={e=>filter({year:e.target.value})}>
                <option value="">{t('log.all')}</option>
                {years.map(y=><option value={y} key={y}>{y}</option>)}
              </select>
              <select aria-label={t('log.sort')} value={filters.sort} onChange={e=>filter({sort:e.target.value})}>
                {['new','old','far'].map(key=><option value={key} key={key}>{t('log.'+key)}</option>)}
              </select>
              {onAdd && <button className="icon-btn fav-toggle" aria-pressed={filters.fav} onClick={()=>filter({fav:!filters.fav})}
                aria-label={t('log.fav')} title={t('log.fav')}><Pixel name="star"/></button>}
            </div>
          </div>
          {view.filtered && <button className="reset-book" onClick={reset}><UI.Icon.x/> {filters.airport && filters.airport+' · '}{t('log.clear')} · {flights.length}/{all.length}</button>}
          {!flights.length ? <p className="no-memories">{t('log.none')}</p> :
            page==='journal' ? <Album list={list} flights={flights} open={open} onFav={handlers.onFav} syncing={handlers.syncing}/> :
            <Routes view={view} theme={theme} paused={paused || !!current || !!printing} open={open}/>}
        </>}
      </div>
    </main>
    {reader && <Reader key={reader.mode + (reader.initialText || '')} demo {...reader} onClose={()=>setReader(null)} onSave={onStart}/>}
    {showSheet && <Sheet name={t('detail.title')} onClose={close}>
      <div className="ticket-sheet">
        <div className="ticket-image">
          <img src={picture(current,false)} alt="" />
          <span>{city(current)}</span>
        </div>
        <div className="ticket-tools">
          <button className="btn" onClick={()=>locate(current.id)}><UI.Icon.globe/>{label('map')}</button>
          <button className="btn btn-accent" onClick={()=>print([current.id])}><Pixel name="story"/>{label('story')}</button>
        </div>
        <UI.FlightDetail flight={current} onClose={close} className="detail" {...handlers}
          onEdit={handlers.onEdit && (f=>{close();handlers.onEdit(f);})}
          onReturn={handlers.onReturn && (f=>{close();handlers.onReturn(f);})}
          onDelete={handlers.onDelete && (id=>{close();handlers.onDelete(id);})}/>
      </div>
    </Sheet>}
    {printing && <Sheet name={label('studio')} onClose={()=>print(null)}>
      <Story flights={current && !flights.includes(current)?[current,...flights]:flights} initial={printing} onClose={()=>print(null)}/>
    </Sheet>}
  </>;
}
