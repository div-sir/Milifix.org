// One clock and one scene for both the preview and the silent 9:16 export.
// All dimensions below are in the 1080 × 1920 print's coordinate system.
import { wordmark } from './runtime.js';

const navy='#16344d', white='#fffdf3', orange='#ef7239';
// Extend the actual drawing's top band rather than guessing its time of day.
// Uploaded photos keep their frame separate and are never sampled.
export function skyFor(img,crop,photo) {
  if(photo)return {colors:['#4687b5','#60a2ce','#7fc0e2','#add9ef'],night:false};
  const chip=globalThis.document.createElement('canvas');
  chip.width=chip.height=1;
  const g=chip.getContext('2d');
  g.drawImage(img,crop[0],crop[1],1,1,0,0,1,1);
  const rgb=Array.from(g.getImageData(0,0,1,1).data.slice(0,3));
  const colors=[.62,.75,.88,1].map(k=>'rgb('+rgb.map(c=>Math.round(c*k)).join(',')+')');
  return {colors,night:rgb[1]<90};
}
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};

function pixel(g,color,x,y,w,h){
  g.fillStyle=color;
  g.fillRect(Math.round(x),Math.round(y),w,h);
}
function text(g,value,font,x,y,width,color=navy,align='center'){
  g.fillStyle=color;
  g.textAlign=align;
  g.font='bold '+font;
  g.fillText(value,x,y,width);
}
function cloud(g,x,y,s,color){
  for(const [dx,dy,w,h] of [[0,0,28,2],[3,-2,20,2],[7,-5,12,3],[10,-7,6,2],[19,-3,3,1]])
    pixel(g,color,x+s*dx,y+s*dy,s*w,s*h);
}
function plane(g,x,y,angle) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.scale(8,8);
  // Swept wings, window band, tail fin and an underwing engine.
  const r=(c,x,y,w,h)=>pixel(g,c,x-18,y-8,w,h);
  r(navy,1,1,5,2); r(orange,2,2,4,4); r(orange,4,4,4,3);
  r(navy,2,6,29,6); r(navy,0,5,6,2); r(navy,31,7,3,4); r(navy,34,9,2,2);
  r(white,4,7,27,3); r(white,7,6,22,1); r(white,31,8,2,2);
  for(let i=9;i<26;i+=2) r(navy,i,7,1,1);
  r(navy,28,7,3,1); r('#98c7dd',7,10,24,1);
  r(navy,13,11,11,2);r(navy,10,13,9,2);r(navy,7,15,7,2);
  r(white,14,10,10,2);r(white,11,12,8,2);r('#bfdeee',8,14,6,2);
  r(navy,18,12,6,3);r(orange,19,12,4,2);r(orange,7,15,2,1);
  g.restore();
}
function sky(g,t,{colors,night}) {
  g.save();
  g.beginPath();g.rect(108,258,864,297);g.clip();
  g.translate(108,258);
  for(let i=0;i<4;i++)pixel(g,colors[i],0,75*i,864,75);
  if(night) {
    for(let i=0;i<36;i++) {
      const x=(51+i*171)%864,y=(i*73+22)%294;
      const size=3+Math.round(4*(1+Math.cos(i+7*t)));
      pixel(g,white,x-size,y,size*2,4);
      pixel(g,white,x,y-size,4,size*2);
    }
  }
  for(const [x,y,s] of [[94,75,4],[610,131,5],[326,145,3],[865,53,4],[125,240,7],[740,270,8]]){
    const left=(x+240-t*s*46+1320)%1320-240;
    cloud(g,left,y,s,night?'#38547e':'#d3eaf5');
  }
  // A shallow climb, then level flight. The contrail follows the same curve.
  const x=-74+t*1010;
  const altitude=d=>205-99*Math.sin(clamp(d/870)*Math.PI*.69);
  for(let i=0;i<13;i++){
    const trail=x-155-i*32;
    g.globalAlpha=1-i/14;
    pixel(g,white,trail,altitude(trail),19,8);
  }
  g.globalAlpha=1;
  plane(g,x,altitude(x),Math.atan((altitude(x+10)-altitude(x-10))/20));
  g.restore();
}

function seal(g,code,number,t,accent){
  if(t<=0)return;
  const scale=1+.7*(1-smooth(t/.14))-.06*Math.sin(Math.PI*clamp((t-.09)/.13));
  g.save();
  g.translate(820,1154);g.rotate(-.21);
  g.scale(scale,scale);g.globalAlpha=clamp(t*14);
  g.fillStyle=white;g.strokeStyle=accent;g.lineWidth=7;
  g.beginPath();g.arc(0,0,125,0,2*Math.PI);g.fill();g.stroke();
  g.setLineDash([12,8]);g.lineWidth=4;
  g.beginPath();g.arc(0,0,110,0,2*Math.PI);g.stroke();
  for(const y of [-45,42])pixel(g,accent,-90,y,180,5);
  text(g,code,'68px "Space Mono", monospace',0,24,176,accent);
  text(g,'Nº 0'+number,'25px "Space Mono", monospace',0,-60,130,accent);
  for(let i=-1;i<=1;i++){
    pixel(g,accent,i*35-10,67,20,6);
    pixel(g,accent,i*35-3,60,6,20);
  }
  g.restore();
}

function exposure(g,film,index,t){
  const row=film.rows[index];
  const [pale,mid,dark,accent]=film.palette;
  const mono='"Space Mono", monospace';
  for(let y=0;y<32;y++)for(let x=0;x<18;x++)
    pixel(g,[pale,mid,dark][x%2+y%2],60*x,60*y,60,60);
  pixel(g,'#17344b40',72,103,952,1740);
  pixel(g,white,64,90,952,1740);
  pixel(g,accent,412,71,256,48);
  for(let i=0;i<9;i++)pixel(g,mid,424+i*28,89,12,12);
  let left=110;
  for(const {blocks,width} of wordmark){
    for(const [x,y,w,h] of blocks)pixel(g,navy,left+5*x,159+5*y,5*w,5*h);
    left+=5*(width+1);
  }
  text(g,'0'+(index+1)+' / 0'+film.rows.length,'45px '+mono,966,204,240,accent,'right');
  sky(g,t,row.sky);
  // A full exposure of the original pixel drawing, or a user-selected photo.
  g.imageSmoothingEnabled=!!row.photo;
  g.drawImage(row.img,...row.crop,108,554,864,624);
  if(row.photo)pixel(g,white,108,546,864,12);
  pixel(g,navy,108,1178,864,7);
  const lift=(1-smooth(t/.23))*50;
  text(g,row.title,'88px "Space Grotesk", sans-serif',111,1310+lift,574,navy,'left');
  text(g,row.month || 'PHOTO CLUB','36px '+mono,115,1373+lift,540,accent,'left');
  seal(g,row.to || 'M',index+1,t-.45,accent);

  const ratio=smooth((t-.04)/.8);
  if (row.from) {
    text(g,row.from,'76px '+mono,113,1520,195,navy,'left');
    text(g,row.to,'76px '+mono,965,1520,195,navy,'right');
    for(let i=0;i<15;i++)pixel(g,i/15<=ratio?accent:dark,318+30*i,1490,18,8);
    const x=320+430*ratio;
    pixel(g,orange,x-17,1477,34,34);
    pixel(g,white,x-7,1487,14,14);
  } else {
    for(let i=0;i<3;i++){
      pixel(g,i===index?accent:mid,110+i*291,1466,270,32);
      if(i===index)pixel(g,orange,110+i*291,1466,270*ratio,32);
    }
  }
  for(let x=112;x<964;x+=28)pixel(g,dark,x,1596,16,5);
  text(g,film.caption||'Bon voyage!','56px "Space Grotesk", sans-serif',540,1700,842);
  text(g,'MERIDIEL   /   FLIGHT JOURNAL','26px '+mono,540,1776,830,accent);
}

// A short wipe like a film advancing. Finish on the whole contact sheet.
export function drawFrame(canvas,film,seconds) {
  const g=canvas.getContext('2d');
  g.save();
  g.scale(canvas.width/1080,canvas.height/1920);
  const index=Math.floor(seconds/film.hold);
  const time=seconds-index*film.hold;
  if (index>=film.rows.length) g.drawImage(film.poster,0,0);
  else exposure(g,film,index,time/film.hold);
  const edge=film.palette[3];
  if(time<.16 && index>0) {
    const w=1080*(1-smooth(time/.16));
    pixel(g,edge,1080-w,0,w+1,1920);
  } else if (index<film.rows.length && film.hold-time<.16) {
    const w=1080*(1-smooth((film.hold-time)/.16));
    pixel(g,edge,0,0,w,1920);
  }
  g.restore();
}
