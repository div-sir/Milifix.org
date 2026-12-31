// Original pixel drawings. The photos use the same 108 × 78 grid in the
// camera, the instant prints and the three exposures of each story.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Grid } from '../../scripts/meridiel-grid.mjs';
import { wordmark } from '../../public/meridiel/app/pixel-type.js';

const plum = 0x522a40, berry = 0xd83961, jam = 0xa33a58, light = 0xfffcf1;
const rose = 0xff92a9, pink = 0xffb2c0, frost = 0xffd7de, blush = 0xffebee;
const metal = 0xb097aa, shade = 0xc55c76, gold = 0xffc468;

// Stepped corners, with no half pixels on the edges.
function box(a, c, x, y, w, h, r = 1) {
  for (let i = 0; i < h; i++) {
    const dy = Math.max(r - Math.min(i, h - 1 - i) - .5, 0);
    const gap = Math.round(r - Math.sqrt(r*r - dy*dy));
    a.rect(c, x + gap, y + i, w - 2*gap);
  }
}
function dot(a, c, x, y, r) {
  box(a, c, x-r, y-r, r*2+1, r*2+1, r);
}
function heart(a, x, y, c) {
  for (const [i,row] of ['01100110','11111111','11111111','01111110','00111100','00011000'].entries()) {
    [...row].forEach((v,j) => { if (v === '1') a.rect(c,x+j,y+i); });
  }
}
function star(a, x, y, c = light) {
  a.rect(c,x-2,y,5); a.rect(c,x,y-2,1,5);
}
function camera() {
  const a = new Grid(164,104);
  // Shutter release, mode wheel and wrist strap eye.
  box(a,plum,13,1,24,10,3);
  box(a,shade,15,3,20,6,2);
  box(a,rose,15,3,20,3,2);
  a.rect(frost,17,3,13);
  box(a,plum,120,2,24,9,2);
  for(let x=122;x<143;x+=3) a.rect(metal,x,4,2,4);
  box(a,plum,157,33,7,16,2);
  a.rect(metal,158,35,4,12);
  a.rect(plum,159,36,2,9);
  // Outer shell and the shallow lip around the LCD.
  box(a,plum,1,7,159,96,11);
  box(a,shade,3,9,155,92,9);
  box(a,rose,3,9,155,89,9);
  box(a,blush,3,9,154,86,9);
  box(a,pink,5,12,150,84,6);
  a.rect(light,13,10,51,2);
  a.rect(light,66,10,6,2);
  a.rect(rose,147,94,5);
  box(a,shade,7,12,116,87,5);
  box(a,light,7,13,116,86,4);
  box(a,plum,7,13,116,84,4);
  box(a,0x826376,9,15,112,80,3);
  a.rect(plum,10,16,110,79);
  a.rect(null,11,17,108,78);
  // Zoom rocker, indicator and tiny grille.
  box(a,plum,127,16,26,13,5);
  box(a,metal,129,18,22,9,3);
  box(a,light,129,18,22,7,3);
  a.rect(metal,140,18,1,8);
  a.rect(plum,132,21,5); star(a,146,21,plum);
  box(a,plum,128,33,6,5,2); a.rect(0x6fc799,129,34,4,2); a.rect(light,130,34,2);
  for(let x=138;x<151;x+=3) a.rect(jam,x,33,1,5);
  // Circular selector with a heart on the enamel button.
  dot(a,light,140,58,15); dot(a,plum,140,56,15);
  dot(a,metal,140,56,13); dot(a,light,140,55,12);
  dot(a,plum,140,55,9); dot(a,shade,140,55,8); dot(a,rose,140,54,7);
  heart(a,136,52,plum); heart(a,136,51,light);
  a.rect(light,136,49,2);
  for (const d of [-1,1]) {
    a.rect(plum,139,55+d*10,3);
    a.rect(plum,140,55+d*11);
    a.rect(plum,140+d*10,54,1,3);
    a.rect(plum,140+d*11,55);
  }
  for (const x of [133,147]) {
    dot(a,light,x,82,6); dot(a,plum,x,81,6);
    dot(a,shade,x,81,5); dot(a,blush,x,80,4);
  }
  for(let i=0;i<3;i++) {
    a.rect(plum,133-i,78+i,1,5-2*i);
    a.rect(plum,147+i,78+i,1,5-2*i);
  }
  a.rect(shade,133,91,14); a.rect(light,133,92,14);
  return a;
}

function pendant() {
  const a = new Grid(36,44);
  for(const [x,y] of [[1,3],[6,4],[10,7],[13,11],[17,15],[18,20],[18,24]]) {
    dot(a,plum,x,y,3); dot(a,metal,x,y,2); a.rect(light,x-1,y-1,2,2);
  }
  const shape = ['..###...###..','.#####.#####.','#############','#############','#############','.###########.','..#########..','...#######...','....#####....','.....###.....','......#......'];
  for(const [dy,c] of [[1,plum],[0,plum]]) {
    shape.forEach((r,y)=>[...r].forEach((v,x)=>{if (v==='#') a.rect(c,5+x*2,21+y*2+dy,4,3);}));
  }
  shape.forEach((r,y)=>[...r].forEach((v,x)=>{
    if (v==='#') a.rect(y < 2 ? rose : x+y>12 || y-x>2 ? jam : berry,6+x*2,22+y*2,2,2);
  }));
  a.rect(light,11,24,5,2); a.rect(light,9,26,2,4); a.rect(frost,13,28,2,2);
  star(a,24,30,light);
  return a;
}

const skies = [
  [0x60bcea,0x7cd3f6,0x99e2ff,0xc2edff,0xfff5db,0xcbdfed,0xfffbf2,0xffefac,0x879aca],
  [0xba95cb,0xeab1d3,0xffb9c0,0xffcbac,0xffe691,0xe6879d,0xffe5c4,0xfffedc,0xa4779a],
  [0x393973,0x4e5194,0x7565ac,0xab83c2,0xf0a6c1,0x645598,0x9f86c6,0xfff2bf,0x564678],
];
function sky(a,n,sx) {
  const colors = skies[n];
  for (const [i,y] of [0,9,21,30,37].entries()) a.rect(colors[i],0,y,108,78-y);
  if (n===2) {
    for(let i=0;i<43;i++) a.rect(i%3 ? light : rose,(13*i+1)%107,(i*i+3*i+3)%32);
    for(const [x,y] of [[28,9],[72,22],[97,8],[8,18]]) star(a,x,y);
  }
  const sy=[15,30,14][n];
  dot(a,colors[7],sx,sy,n===1 ? 10 : 7);
  if(n===2) dot(a,colors[1],sx-3,sy-2,6);
  for(const [x,y,w] of [[2,16,28],[77,26,30],[41,32,19],[-7,29,23],[64,10,18]]) {
    const c=colors[6];
    a.rect(colors[5],x,y,w,2);
    a.rect(c,x+2,y-2,w-4,3);
    box(a,c,x+5,y-4,w-11,4,2);
    if (w>22) box(a,c,x+8,y-7,8,7,3);
    a.rect(c,Math.max(1,x-3),y+2,6);
    a.rect(c,x+w+1,y,4);
  }
}
function hills(a,y,c,slope) {
  for(let x=0;x<108;x++) {
    const h = Math.round(Math.sin(x/7)*2 + Math.sin(x/3) + Math.abs(54-x)*slope);
    a.rect(c,x,y-h,1,78-y+h);
  }
}
function flowers(a,n,y) {
  const [leaf,stem,petal] = [[0x337772,0x6baf71,0xe17fa9],[0x643f69,0x9b576d,0xf38492],[0x342f5a,0x3e4876,0xab6094]][n];
  for (let x=0;x<108;x+=3) {
    const h=(x*x+3*x+1)%7;
    a.rect(leaf,x,y-h,4,10+h);
    a.rect(stem,x,y-h,3,2);
    if(x%4===0) continue;
    const b=y-h+(x%3)-1;
    a.rect(petal,x,b,3,3); a.rect(n===2?rose:blush,x+1,b-1,2,2);
    a.rect(gold,x+1,b+1);
  }
}

function kamakura(n) {
  const a = new Grid(108,78);
  sky(a,n,79);
  const [sea,deep,leaf,train,glass] = [
    [0x40c9cc,0x339eca,0x44798c,0x247d6b,0x364d6b],
    [0xffac99,0xce7297,0x8d6792,0x3a636c,0x57415e],
    [0x766fba,0x514b94,0x4b4171,0x2c475d,0x342d54],
  ][n];
  hills(a,43,skies[n][8],.18);
  a.rect(sea,0,41,108,37); a.rect(deep,0,47,108,31);
  for(let i=0;i<49;i++) a.rect(i%2?sea:skies[n][6], i*13%108,42+(i*i+5*i)%13,1+i%5);
  for(let j=0;j<13;j++) a.rect(skies[n][7],75+(j*5)%8,42+j,3+j%4);
  for (const [x,y] of [[68,48],[86,44],[94,50]]) star(a,x,y);
  // Enoshima, a boat and the coast road.
  box(a,leaf,84,38,26,5,3); a.rect(leaf,92,36,10,5);
  a.rect(leaf,95,30,2,7); a.rect(leaf,94,31,4,2);
  a.rect(glass,61,46,7); a.rect(light,64,42,1,4);
  for (let j=0;j<4;j++) a.rect(light,64-j,42+j,1+j);
  a.rect(skies[n][6],0,55,108,3); a.rect(glass,0,58,108,14);
  a.rect(metal,0,59,108); a.rect(light,0,61,108);
  for (let x=0;x<108;x+=7) a.rect(0x65556a,x,62,4,3);
  // Utility poles, cables and black-and-yellow railway crossing.
  for(let x=0;x<108;x++) {
    const bow=Math.round(4*Math.sin(x/35));
    a.rect(glass,x,20+bow); a.rect(glass,x,24+bow);
  }
  a.rect(glass,83,15,2,44); a.rect(glass,79,20,10,2);
  a.rect(glass,80,18,2,2); a.rect(glass,86,18,2,2);
  a.rect(glass,72,34,3,29);
  for(let i=0;i<6;i++) a.rect(gold,72,36+4*i,3,2);
  for(let i=0;i<9;i++) {
    const c=i%4<2 ? gold:plum;
    a.rect(c,68+i,28+i,2,2); a.rect(c,76-i,28+i,2,2);
  }
  a.rect(glass,67,38,13,4);
  for(const x of [69,77]) { dot(a,plum,x,40,3); dot(a,x===69?0xff5a4e:0x972f3a,x,40,2); }
  // Sea-green electric train with a cream window band.
  const edge=0x293a51, cream=n===2 ? 0xc59793 : 0xffe5b7;
  a.rect(edge,0,57,52,6); a.rect(edge,7,33,40,4);
  for(let i=0;i<7;i++) {
    a.rect(edge,21+i,33-i,2); a.rect(edge,33-i,33-i,2);
  }
  a.rect(edge,22,27,11);
  box(a,edge,-8,35,65,25,4); box(a,train,-8,36,64,22,3);
  a.rect(cream,0,39,55,13); a.rect(cream,0,54,55);
  a.rect(edge,35,37,1,21);
  for(const x of [-3,7,17,27,38,47]){
    box(a,glass,x,40,7,10,1);
    a.rect(n===2 ? gold : skies[n][2],x+1,41,5,6);
    a.rect(n===2?light:skies[n][6],x+1,41,2,3);
    a.rect(edge,x+1,44,5);
  }
  a.rect(edge,40,36,10,3); a.rect(gold,42,37,6);
  for(const x of [39,51]) { dot(a,light,x,55,1); a.rect(rose,x,57); }
  a.rect(edge,44,56,4,4);
  a.rect(leaf,0,65,108,13);
  for(let x=0;x<108;x+=13) a.rect(glass,x,62,2,12);
  a.rect(cream,0,64,108,2);
  flowers(a,n,73);
  return a;
}

function paris(n) {
  const a=new Grid(108,78);
  sky(a,n,34);
  const steel=[0x604a64,0x643648,0x352a52][n], spark=n===0?0xc87570:gold;
  const roof=[0x586282,0x735572,0x393562][n], wall=[0xffeac9,0xffcda9,0x736188][n];
  // Iron lattice from the spire to the open arch between the legs.
  const mid=61;
  a.rect(steel,mid,5,1,11); a.rect(steel,mid-1,10,3,10);
  for(let i=0;i<45;i++){
    const r=Math.floor(1 + (i/13)**2);
    for(const d of [-1,1]){
      a.rect(steel,mid+d*r-1,14+i,3);
      if(i>16) a.rect(steel,mid+d*(r-Math.floor(i/10)),14+i,2);
      if(i%4===0) a.rect(spark,mid+d*r,14+i);
      if(i>14 && i%4===1) a.rect(steel,mid+d*Math.floor(r*.7),14+i,r*.3+1);
    }
    if (i%5===1 && i<34) a.rect(steel,mid-r,14+i,2*r);
  }
  for(const [y,r] of [[16,3],[35,6],[46,10]]){
    a.rect(steel,mid-r,y,2*r+1,3); a.rect(spark,mid-r+1,y+1,2*r-1);
  }
  for(let x=-8;x<=8;x++) a.rect(steel,mid+x,49,1,1+Math.floor(x*x/15));
  if(n===2) star(a,mid,6);
  for(const [x,y,w] of [[-4,38,21],[14,47,17],[29,52,16],[88,39,25],[76,49,17]]) {
    a.rect(roof,x+5,y-5,3,8);
    a.rect(steel,x+4,y-5,5);
    for(let i=0;i<6;i++) a.rect(roof,x+3-(i>>1),y+i,w-6+2*(i>>1));
    a.rect(wall,x,y+6,w,27);
    for(let j=y+8;j<66;j+=9){
      for(let k=x+2;k<x+w-3;k+=6){
        a.rect(roof,k,j,3,5);
        a.rect(n===2?gold:rose,k+1,j+1,2,3);
        a.rect(steel,k-1,j+5,5);
      }
    }
    a.rect(steel,x,y+6,w);
  }
  // Montmartre café with striped cotton awning and flower boxes.
  a.rect(steel,0,58,108,20);
  a.rect(roof,0,59,108,3);
  for(let i=0;i<8;i++) {
    const x=4+i*14;
    a.rect(wall,x,64,10,14);
    a.rect(spark,x+3,65,3,8);
    a.rect(steel,x+4,64,1,12);
  }
  for(let j=0;j<14;j++) box(a,j%2 ? berry : light,j*8,56,8,10,2);
  a.rect(steel,0,56,108);
  flowers(a,n,76);
  return a;
}
function taipei(n) {
  const a = new Grid(108,78);
  sky(a,n,78);
  const deep=[0x3d6984,0x754e78,0x292548][n], face=[0x47a6a5,0xc57e96,0x37618b][n];
  const lamp=n===0?0xc5edee:gold, line=n===2?0x86f4d6:0xf9d99b;
  hills(a,52,skies[n][8],.19);
  hills(a,57,deep,.15);
  for(let i=0;i<19;i++){
    const x=i*6, y=43+(i*i+3*i+4)%17;
    a.rect(deep,x,y,5,20); a.rect(face,x+1,y+1,3,18);
    for(let j=0;j<7;j++) a.rect((j+i)%3 ? lamp : deep,x+2,y+2+j*2,2);
  }
  // Eight flared segments, the lantern and the beacon of Taipei 101.
  a.rect(deep,50,5,1,14); a.rect(rose,50,5);
  a.rect(deep,48,12,5,9); a.rect(line,49,14,2,5);
  a.rect(deep,46,17,9,3);
  a.rect(deep,44,54,13,16); a.rect(face,45,56,7,14);
  for(let i=0;i<8;i++){
    const y=19+i*5;
    a.rect(deep,44,y,13,5);
    a.rect(face,45,y+1,7,4);
    a.rect(deep,43,y,15,2); a.rect(line,44,y,13);
    a.rect(line,46,y+2,4); a.rect(lamp,54,y+3,2);
    a.rect(deep,51,y+1,1,4);
  }
  dot(a,gold,50,59,2);
  if (n===2) {
    for(const [x,y] of [[22,27],[66,12],[87,33],[13,36]]) {
      star(a,x,y,gold);
      for(let i=0;i<8;i++) {
        const t=i*Math.PI/4;
        a.rect(rose,x+Math.round(5*Math.sin(t)),y+Math.round(5*Math.cos(t)),2,2);
      }
    }
  }
  a.rect(deep,0,64,108,14);
  for(let x=2;x<108;x+=5) {
    a.rect(x%3?rose:lamp,x,65,3);
    a.rect(x%5?face:light,x,67+(x*x)%8,4);
  }
  // Red truss bridge over the Tamsui River.
  for(let x=0;x<108;x++){
    const y=63-Math.round(6*Math.abs(Math.sin((x+7)/11)));
    a.rect(berry,x,y,1,2);
    if(x%4===1) a.rect(rose,x,y+1,1,64-y);
  }
  a.rect(lamp,0,63,108); a.rect(jam,0,64,108,2);
  for (const x of [0,26,60,95]) a.rect(deep,x,66,4,5);
  return a;
}

const letters = {
  A:[14,17,17,31,17,17,17], E:[31,16,16,30,16,16,31], I:[31,4,4,4,4,4,31],
  K:[17,18,20,24,20,18,17], M:[17,27,21,21,17,17,17], P:[30,17,17,30,16,16,16],
  R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
  U:[17,17,17,17,17,17,14],
};
function strip(shots,tint) {
  const a=new Grid(180,320,light);
  for(let y=0;y<320;y+=8) {
    for(let x=0;x<180;x+=8) {
      const c=tint[(Math.floor(y/8)%2)+(Math.floor(x/8)%2)];
      a.rect(c,x,y,8,8);
    }
  }
  for(const [x,y] of [[18,62],[164,125],[10,244],[149,232],[151,45]]) star(a,x,y,light);
  a.rect(0xba8690,32,24,120,276);
  a.rect(light,30,22,120,276);
  let x=57;
  for(const {blocks,width} of wordmark){
    for(const [dx,dy,w,h] of blocks) a.rect(plum,x+dx,28+dy,w,h);
    x+=width+1;
  }
  for(const [i,shot] of shots.entries()) a.stamp(shot,36,40+i*81);
  // A translucent paper tape motif in the top margin.
  for(const top of [18,294]) {
    a.rect(rose,72,top,36,8);
    for(let j=0;j<7;j++) a.rect(frost,73+j*5,top+3,2,2);
  }
  return a;
}

// The journal switches between a traveller's own photo and these illustrations.
function traveller() {
  const a = new Grid(208,96);
  const edge = 0x693548, coral = 0xe7637a;
  // Sky, layered banks of clouds and a dashed flight trail.
  [0xffbfae,0xffccb2,0xffd9ae,0xffe7b6].forEach((c,i) => a.rect(c,0,i*14,208,96));
  for(const [x,y,r] of [[8,29,24],[18,59,22],[35,69,16],[52,88,21],[84,86,14],
    [101,86,19],[187,70,22],[205,46,17],[204,90,29]]) {
    dot(a,0xfff4da,x,y,r);
    dot(a,0xfffbef,x-3,y+6,r-3);
    a.rect(0xfff4da,x,y,2,96-y);
  }
  for(let i=0;i<96;i++){
    const x=11+i,y=13+Math.round(7*Math.sin(i/16));
    if (i%6<3) a.rect(light,x,y,1,1);
  }
  for (const [x,y] of [[34,35],[110,17],[181,15],[192,49],[65,64],[114,74]]) star(a,x,y,light);
  const jet = new Grid(48,23);
  jet.bands(berry,0,[[10,14],[10,16],[11,18],[12,20],[13,22],[14,24],[14,26],[15,28],[15,30]]);
  jet.bands(0xe14a64,3,[[0,3],[0,4],[1,5],[1,6],[2,7],[2,8],[2,9],[3,10]]);
  box(jet,light,2,8,42,7,4); jet.rect(light,31,10,14,4);
  jet.rect(0xefa4a7,6,14,34); jet.rect(0x88617c,38,9,4,2);
  for(let i=9;i<36;i+=4) jet.rect(0x724763,i,10,2,2);
  for(let i=0;i<10;i++) jet.rect(i===9?berry:rose,20-i,13+i,13-i);
  a.stamp(jet,58,4);
  // Ribbed hard-shell suitcase, brass corners and airmail stickers.
  a.rect(edge,115,90,6,6); a.rect(edge,162,90,6,6);
  box(a,edge,104,57,75,36,6); box(a,shade,106,59,71,32,4);
  box(a,rose,106,59,70,29,4); a.rect(blush,111,60,60,2);
  for(let x=111;x<174;x+=6) {
    a.rect(shade,x,65,2,20); a.rect(pink,x+2,65,1,20);
  }
  for (const x of [118,160]) {
    a.rect(edge,x,59,6,32); a.rect(0xcc745b,x+1,59,4,32);
    a.rect(edge,x-1,72,8,7); a.rect(gold,x,73,6,5); a.rect(edge,x+1,74,4,3);
  }
  box(a,light,143,75,13,11,3); heart(a,146,78,berry);
  box(a,light,126,69,13,11,2); a.rect(0x649ec1,128,71,9,7); star(a,132,74);
  // Cat, jacket and tiny pocket camera.
  box(a,edge,118,37,48,30,10); box(a,0xf65570,120,39,44,26,8);
  for(const x of [118,151]) {
    box(a,edge,x,53,16,15,6); box(a,0xffdbc2,x+2,55,12,11,4);
    box(a,light,x+2,54,12,10,4); a.rect(0xd9a28b,x+6,62,1,4); a.rect(0xd9a28b,x+10,62,1,4);
  }
  for(const d of [-1,1]) {
    for(let i=0;i<16;i++) {
      const x=142+d*17;
      a.rect(edge,x-i,9+i,1+i*2); if(i>2)a.rect(light,x-i+3,9+i,i*2-5);
      if(i>=7)a.rect(rose,x-i+6,9+i,i*2-11);
    }
  }
  box(a,edge,114,17,57,38,15); box(a,0xffdcc4,116,19,53,34,13);
  box(a,light,116,19,53,30,13);
  box(a,edge,114,17,57,38,15); box(a,0xffdcc4,116,19,53,34,13);
  box(a,light,116,19,53,30,13);
  for (const d of [-1,1]) {
    const x=142+17*d;
    for (let i=0;i<14;i++) {
      a.rect(edge,x-Math.min(i,7),7+i,1+2*Math.min(i,7));
      if(i>2)a.rect(light,x-Math.min(i-3,5),7+i,1+2*Math.min(i-3,5));
      if(i>6)a.rect(rose,x-Math.min(i-7,3),7+i,1+2*Math.min(i-7,3));
    }
    box(a,edge,140+11*d,31,5,7,2); a.rect(light,141+11*d,32,2,2);
    box(a,0xffacaa,139+16*d,38,7,4,2);
    for (let j=0;j<2;j++) a.rect(edge,138+26*d,35+5*j,8);
  }
  a.rect(edge,141,36,3,2); a.rect(edge,142,37,1,3);
  for(const x of [138,143]) {a.rect(edge,x,40,4);a.rect(edge,x===138?x:x+3,39);}
  // Bow and camera.
  for (const x of [151,161]) {
    box(a,edge,x,14,10,11,3); box(a,coral,x+1,15,8,9,3);
    a.rect(frost,x+2,16,4);
  }
  box(a,edge,158,16,6,7,2); a.rect(gold,159,17,4,5);
  box(a,edge,133,54,18,13,3); a.rect(gold,135,56,14,9);
  a.rect(light,136,57,2,2); dot(a,edge,143,60,5); dot(a,0x6888aa,143,60,3);a.rect(light,141,58,2,2);
  return a;
}

// A view across the water in each of the sample diary's cities.
function waterfront(name, n) {
  const a = new Grid(108,78);
  sky(a,n,26);
  const deep=[0x3f6088,0x755176,0x35335d][n], mid=[0x60a5ba,0xb7718a,0x68558e][n];
  const water=[0x47bbce,0xe98d9a,0x524788][n], lit=skies[n][7];
  hills(a,51,skies[n][8],.16);
  for(let x=0;x<108;x+=6) {
    const y=34+((x*7+x*x)%13);
    a.rect(mid,x,y,5,51-y);
    a.rect(deep,x,y,1,51-y);
    for(let j=y+2;j<50;j+=3)a.rect(lit,x+2,j,2);
  }
  a.rect(deep,0,50,108,5); a.rect(water,0,55,108,23);
  for(let j=0;j<54;j++)a.rect(j%3?skies[n][6]:mid,(j*17)%108,56+(j*7)%22,2+j%6);
  for (const [x,y] of [[30,63],[20,58],[35,73],[91,66]]) star(a,x,y,lit);
  if(name==='SYD') {
    // Harbour bridge and vaulted sails.
    for(let i=0;i<54;i++) {
      const y=46-Math.round(16*Math.sin((i+10)*Math.PI/64));
      a.rect(deep,i,y,1,2); if(i%4===0)a.rect(deep,i,y,1,46-y);
    }
    a.rect(deep,0,45,59,3);
    for(const [x,h] of [[57,17],[66,29],[79,19],[90,12]]) {
      for(let i=0;i<h;i++) {
        const dx=Math.floor(Math.sqrt(i/h)*h*.65);
        a.rect(0xc7acc4,x-dx,50-h+i,dx+1+Math.floor(i*.53));
        a.rect(light,x-dx,50-h+i,dx+1);
      }
      a.rect(lit,x-5,48,10);
    }
    a.rect(0x995567,40,50,60,3);a.rect(lit,43,51,49);
  } else if (name==='SIN') {
    for(const x of [33,51,69]) {
      a.rect(deep,x,22,12,29);
      for(let y=23;y<51;y+=3)a.rect(lit,x+2,y,8);
      a.rect(0x936892,x+8,23,2,27);
    }
    box(a,deep,27,19,60,5,3);a.rect(lit,28,19,57);
    for(let x=31;x<82;x+=5)dot(a,deep,x,18,2);
    dot(a,deep,90,39,9);dot(a,mid,90,39,7);
    for(let j=0;j<12;j++) a.rect(lit,89+Math.round(8*Math.sin(j*.52)),38+Math.round(8*Math.cos(j*.52)),2,2);
  } else if (name==='ICN') {
    for(let x=0;x<108;x++){
      const y=32+Math.floor(Math.abs(64-x)*.36+Math.sin(x/4));
      a.rect(deep,x,y,1,55-y);
    }
    a.rect(deep,63,9,3,28); a.rect(lit,64,7,1,22);a.rect(berry,64,6,1,4);
    box(a,deep,60,17,9,7,2);a.rect(lit,61,19,7);a.rect(berry,60,22,9);
    for(let x=2;x<108;x+=4) a.rect(lit,x,48+x%5,2);
  } else if(name==='Tokyo') {
    // Tokyo Tower between the city and the cherry trees.
    for(let i=0;i<43;i++) {
      const radius=1+Math.floor((i/14)**2);
      const steel=i<14 && i%6<3 ? light : 0xd94837;
      a.rect(steel,64-radius,8+i,3);a.rect(steel,64+radius,8+i,3);
      if(i%4===0) a.rect(steel,65-radius,8+i,radius*2);
    }
    a.rect(berry,65,3,1,12);a.rect(light,65,7,1,4);
    for(const [y,w] of [[19,4],[32,7]]) {
      a.rect(berry,65-w,y,w*2+1,5);a.rect(light,66-w,y+1,w*2-1,2);
    }
    for(const [x,y,r] of [[7,8,16],[19,2,13],[30,1,6],[3,19,11],[96,64,12],[89,73,10],[107,59,11]]) {
      dot(a,rose,x,y,r);
      dot(a,pink,x-2,y-3,r-2);
      star(a,x+3,y,light);
    }
    flowers(a,n,75);
  } else if(name==='KIX') {
    for(let i=0;i<4;i++) {
      const y=43-7*i, w=21-3*i;
      a.rect(light,57-w,y,2*w,7);
      for(let x=60-w;x<57+w;x+=4)a.rect(deep,x,y+1,2,4);
      for(let x=-w-4;x<=w+4;x++) {
        const dy=Math.min(6,Math.round(Math.abs(x)*.4));
        a.rect(0x316774,57+x,y-7+dy,1,3);a.rect(gold,57+x,y-5+dy);
      }
    }
    a.rect(gold,56,12,3,6);
    flowers(a,n,77);
  } else if(name==='SFO') {
    for(let x=0;x<108;x++) {
      const y=14+Math.round(23*(1-((x-55)/32)**2));
      if(y>2) {a.rect(berry,x,y,1,2);if(x%4===0)a.rect(berry,x,y,1,43-y);}
    }
    for(const x of [22,84]) {
      a.rect(jam,x,10,7,49);
      for(let y=14;y<45;y+=10)a.rect(rose,x+2,y,3,7);
    }
    a.rect(berry,0,43,108,4);a.rect(gold,0,44,108);
  } else if(name==='LHR') {
    a.rect(deep,21,32,58,22); a.rect(gold,24,34,52,2);
    for(let x=25;x<75;x+=4)a.rect(lit,x,38,2,11);
    a.rect(deep,60,21,15,33); a.rect(mid,61,24,13,29);
    for(let i=0;i<9;i++)a.rect(deep,67-i,13+i,2*i+1);
    a.rect(deep,67,8,1,8); dot(a,deep,67,29,6);dot(a,lit,67,29,5);
    a.rect(deep,67,25,1,5);a.rect(deep,67,29,4);
  } else {
    for(const [x,y,w] of [[21,29,9],[41,23,8],[63,17,11],[78,30,7]]) {
      a.rect(deep,x,y,w,54-y);a.rect(deep,x+3,y-4,w-6,5);a.rect(deep,x+4,y-8,1,8);
      for(let j=y+2;j<50;j+=3)a.rect(lit,x+2,j,w-4);
    }
    if (name==='HKG') {
      a.rect(deep,0,62,37,3);a.rect(deep,20,40,1,23);
      for(let i=0;i<16;i++)a.rect(berry,7+Math.floor(i/4),45+i,10+Math.floor(i/3));
    }
  }
  return a;
}

function stationery(kind) {
  const a=new Grid(48,40);
  if(kind==='manual') {
    box(a,plum,6,4,31,33,3);
    box(a,shade,8,6,27,29,2);
    a.rect(pink,9,6,26,26);
    a.rect(light,9,31,26,3);
    a.rect(shade,14,6,2,25);
    for(let i=9;i<31;i+=6) {
      a.rect(plum,4,i,8,3);a.rect(light,5,i+1,5);
    }
    box(a,light,18,11,14,12,2);
    heart(a,21,14,berry);
    for(let i=0;i<18;i++){
      a.rect(plum,38-Math.floor(i/2),11+i,8);
      if(i)a.rect(i<5?berry:gold,39-Math.floor(i/2),11+i,6);
    }
    a.rect(plum,30,29,6);a.rect(plum,30,30,4);a.rect(plum,30,31,2);
  } else if(kind==='paste') {
    for(let i=0;i<12;i++) a.rect(plum,22-i*1.5,4+i,5+3*i);
    box(a,plum,4,15,40,22,3);
    a.rect(0x91c8db,6,16,36,19);
    a.rect(plum,11,6,26,19);
    a.rect(light,13,8,22,15);
    a.rect(metal,16,11,16,2);a.rect(metal,16,15,10,2);
    for(let i=0;i<12;i++) {
      a.rect(0xbbe9ef,6,17+i,1+1.5*i,6);
      a.rect(0xbbe9ef,41-Math.floor(1.5*i),17+i,1+Math.floor(1.5*i),6);
      a.rect(plum,6+Math.floor(i*1.5),16+i,2);
      a.rect(plum,40-Math.floor(i*1.5),16+i,2);
    }
    box(a,light,18,20,12,11,3);heart(a,20,23,berry);
  } else {
    box(a,plum,10,3,29,33,3);
    a.rect(0xbbabdd,12,5,25,29);
    a.rect(plum,17,8,17,2);
    a.rect(light,15,13,19,18);
    for(let i=0;i<4;i++) a.rect(0x8c6da1,15,13+5*i,19);
    a.rect(0x8c6da1,20,13,1,18);
    dot(a,plum,36,29,9); dot(a,0xffcb69,36,29,7);
    a.rect(plum,35,24,3,8);
    for(let i=0;i<4;i++)a.rect(plum,32+i,29+i,9-2*i);
  }
  return a;
}

export async function makeArt(dir) {
  await mkdir(dir, {recursive:true});
  const png = (a,name) => a.image().png({palette:true}).toFile(join(dir, name+'.png'));
  await png(camera(),'camera');
  await png(traveller(),'traveller');
  for(const kind of ['manual','paste','import']) await png(stationery(kind),kind);
  for (const [name,time] of Object.entries({Tokyo:0,SYD:0,SIN:1,KIX:0,ICN:1,HKG:2,LHR:0,JFK:1,SFO:0})) {
    await png(waterfront(name,time),name);
  }
  await png(taipei(1),'TaipeiSunset');
  await png(pendant(),'pendant');
  for(const [name,paint,selected,tint] of [
    ['Kamakura',kamakura,0,[0xe9fbfa,0xbde8eb,0x95d4de]],
    ['Taipei',taipei,2,[0xf7eefe,0xe5d8fb,0xcfc4ef]],
    ['Paris',paris,1,[0xfff0e9,0xffd1d6,0xfeb7c3]],
  ]) {
    const shots=[0,1,2].map(paint);
    await png(shots[selected],name);
    const card=strip(shots,tint);
    // Print the destination beneath the final frame.
    const left=91-name.length*3;
    [...name.toUpperCase()].forEach((letter,i)=>{
      letters[letter].forEach((row,y)=>{
        for(let x=0;x<5;x++) if (row & (16>>x)) card.rect(plum,left+i*6+x,284+y);
      });
    });
    heart(card,44,30,berry); heart(card,128,30,berry);
    await card.image(6).png({palette:true}).toFile(join(dir,'Meridiel-'+name+'.png'));
  }
}
