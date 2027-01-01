import { UI, t, wordmark } from './runtime.js';
import { city, label, picture, route } from './diary.js';
import { makeFilm, useFilm } from './film.jsx';

const { useState, useLayoutEffect, useMemo } = React;
const palettes = {
  blue: ['#eef6f9','#d2e6ef','#9bc3d9','#215e86'],
  amber: ['#fff8ec','#ffe6be','#ffc47a','#9b481d'],
  pink: ['#fff4ec','#ffdce1','#ffc6d1','#c63359'],
  violet: ['#fff3ff','#e6daf8','#d5bcec','#7951ab'],
};
const ink='#172f47';
function drawPhoto(g,img,x,y,w,h,photo) {
  const scale=Math.max(w/img.width,h/img.height);
  const sw=w/scale, sh=h/scale;
  g.imageSmoothingEnabled=photo;
  g.imageSmoothingQuality='high';
  g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,x,y,w,h);
}

// Render precisely the preview's public fields. Never use the map snapshot
// or the underlying flight records as export metadata.
function render(canvas,rows,palette,caption) {
  const g=canvas.getContext('2d');
  const [pale,mid,dark,accent]=palettes[palette];
  const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const write=(str,font,color,x,y,align='left',width=840)=>{
    g.textAlign=align;g.fillStyle=color;g.font=font;g.fillText(str,x,y,width);
  };
  const mono='bold 33px "Space Mono", monospace';
  for(let y=0;y<32;y++) for(let x=0;x<18;x++)
    rect([pale,mid,dark][x%2+y%2],60*x,60*y,60,60);
  rect('#17344b40',72,103,952,1740);
  rect('#fffdf4',64,90,952,1740);
  rect(accent,412,71,256,48);
  for(let i=0;i<9;i++) rect(mid,424+i*28,89,12,12);
  let left=121;
  for(const {blocks,width} of wordmark){
    for(const [x,y,w,h] of blocks)rect(ink,left+5*x,159+5*y,5*w,5*h);
    left+=5*(width+1);
  }
  write('PHOTO CLUB','bold 46px "Space Mono", monospace',accent,953,205,'right');
  const unit=Math.floor(1350/rows.length);
  for(const [i,row] of rows.entries()){
    const top=252+unit*i;
    if (rows.length===3) {
      // The short side of a three-stop strip still fits a whole city skyline.
      const y=top+16;
      rect(mid,110,y,860,375);
      drawPhoto(g,row.img,110,y,510,375,row.photo);
      rect('#fffaf1',620,y,350,375);
      for(let k=0;k<370;k+=21)rect(dark,620,y+k,4,12);
      rect(accent,751,y+30,82,53);
      write('0'+(i+1),mono,'#fffdf4',792,y+68,'center');
      write(row.title,'bold 55px "Space Grotesk", sans-serif',ink,794,y+164,'center',300);
      write(row.route,'bold 37px "Space Mono", monospace',accent,794,y+236,'center',295);
      write(row.month,mono,ink,794,y+306,'center');
      for(let j=0;j<3;j++)rect(dark,770+j*20,y+335,8,8);
      rect(dark,110,y+375,860,4);
      continue;
    }
    const height=unit-160;
    drawPhoto(g,row.img,112,top,856,height,row.photo);
    rect('#fffdf4',133,top+21,88,58);
    write('0'+(i+1),mono,ink,176,top+63,'center');
    write(row.title,'bold 62px "Space Grotesk", sans-serif',ink,117,top+height+81,'left',462);
    write(row.route,'bold 43px "Space Mono", monospace',accent,964,top+height+58,'right',365);
    write(row.month,mono,ink,964,top+height+105,'right');
  }
  for(let x=112;x<964;x+=28)rect(dark,x,1596,16,5);
  write(caption.trim() || 'Bon voyage!',caption.trim()?'bold 52px "Space Grotesk", sans-serif':'bold 60px "Space Grotesk", sans-serif',ink,540,1700,'center');
  write('MERIDIEL   /   FLIGHT JOURNAL','bold 26px "Space Mono", monospace',accent,540,1776,'center');
}

async function loadImage(url) {
  const img=new Image();
  img.src=url;
  await img.decode();
  return img;
}
function posterCanvas(){
  const el=document.createElement('canvas');
  el.width=1080;el.height=1920;
  return el;
}
function loadFonts() {
  return Promise.all(['bold 33px "Space Mono"','bold 52px "Space Grotesk"'].map(font=>document.fonts.load(font)));
}
function loaded(asset,fail,empty=false){
  return fail ? <p role="alert">{label('fail')}</p> : empty ? <p>{label('pick')}</p> :
    !asset && <span className="spin"/>;
}

// The cover's three original exposures share the same 108 × 78 pixel grid
// as art.mjs. Use its actual film strip as the final still.
export function MotionPrint({nameOfCity:name,description}) {
  const [film,setFilm]=useState(null);
  const [error,fail]=useState(false);
  useLayoutEffect(()=>{
    let live=true;
    const build=async()=>{
      const [img]=await Promise.all([loadImage('art/club/Meridiel-'+name+'.png'),loadFonts()]);
      if(!live)return;
      const poster=posterCanvas();
      poster.getContext('2d').drawImage(img,0,0);
      const rows=[0,1,2].map(i=>({title:name,img,crop:[36*6,(40+i*81)*6,108*6,78*6]}));
      setFilm(makeFilm(poster,rows,name==='Paris'?palettes.amber:palettes.blue,'','Meridiel-'+name));
    };
    build().catch(()=>{if(live)fail(true);});
    return ()=>{live=false;};
  },[name]);
  const player=useFilm(film,description,loaded(film,error));
  return <div className="print-film">{player.preview}{player.actions}</div>;
}

export function Story({ flights, initial, onClose }) {
  const [ids,setIds]=useState(initial);
  const [caption,setCaption]=useState('');
  const [paper,setPaper]=useState('blue');
  const [photos,setPhotos]=useState(false);
  const [rows,setRows]=useState([]);
  const [failed,setFailed]=useState(false);
  const choices=useMemo(()=>ids.map(id=>flights.find(f=>f.id===id)).filter(Boolean),[ids,flights]);
  const hasPhoto=choices.some(f=>f.photo);
  const pick=id=>setIds(prev=>prev.includes(id)?prev.filter(k=>k!==id):[...prev,id].slice(0,3));

  useLayoutEffect(()=>{
    let live=true;
    setRows([]);setFailed(false);
    if (!choices.length) return;
    const build=async()=>{
      const next=await Promise.all(choices.map(async f=>{
        const src=picture(f,photos);
        const img=await loadImage(src);
        const scale=Math.max(864/img.width,624/img.height);
        const sw=864/scale,sh=624/scale;
        return {title:city(f),month:f.date.slice(0,7),route:route(f),photo:src===f.photo,img,
          from:f.from.code,to:f.to.code,crop:[(img.width-sw)/2,(img.height-sh)/2,sw,sh]};
      }));
      await loadFonts();
      if (live)setRows(next);
    };
    build().catch(()=>{if(live)setFailed(true);});
    return ()=>{live=false;};
  },[choices,photos]);

  const film=useMemo(()=>{
    if (!rows.length) return null;
    const poster=posterCanvas();
    render(poster,rows,paper,caption);
    return makeFilm(poster,rows,palettes[paper],caption.trim(),'Meridiel-'+rows.map(r=>r.to).join('-'));
  },[rows,paper,caption]);
  const player=useFilm(film,choices.map(route).join(', ')+' '+caption,loaded(film,failed,!choices.length));
  return <section className="story-studio">
    <header>
      <h2>{label('studio')}</h2>
      <button className="icon-btn" aria-label={t('common.close')} onClick={onClose}><UI.Icon.x/></button>
    </header>
    {player.preview}
    <div className="studio-settings">
      <fieldset className="film-options" disabled={player.busy}>
        <div className="pick-title"><b>{label('pick')}</b><button disabled={!ids.length} onClick={()=>setIds([])}>{label('unpick')}</button></div>
        <div className="story-picks">{flights.map(f=>{
          const order=ids.indexOf(f.id);
          return <button key={f.id} disabled={ids.length===3 && order===-1}
            aria-pressed={order!==-1} onClick={()=>pick(f.id)}>
            <span>{order!==-1 ? order+1 : '+'}</span>
            <img alt="" src={picture(f)} loading="lazy" className={picture(f)===f.photo?'user-pic':''}/>
            <b>{route(f)}</b><small>{f.date}</small>
          </button>;
        })}</div>
        <div className="papers" role="group" aria-label={label('palette')}>
          <b>{label('palette')}</b>
          {Object.keys(palettes).map(key=><button key={key} onClick={()=>setPaper(key)}
            title={label(key)} aria-label={label(key)} aria-pressed={paper===key}
            style={{'--tint':palettes[key][2]}}/>)}
        </div>
        <input type="text" aria-label={label('caption')} maxLength={32} placeholder={label('caption')} value={caption} onChange={e=>setCaption(e.target.value)}/>
        {hasPhoto && <label className="include-photo">
          <input type="checkbox" checked={photos} onChange={e=>setPhotos(e.target.checked)}/>{label('photos')}</label>}
      </fieldset>
      <p>{label('privacy')}</p>
      {player.actions}
    </div>
  </section>;
}
