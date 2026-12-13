/* ================= ART: SURFACES FOR THE INTERFACE =================
   Puzzles and papers are made of the same wood, brass, stone and paper as the rooms.
   Each swatch is painted once and handed to style.css as a custom property. */
const SWATCH={
  walnut:['#3b2416','wood',.95],paper:['#d6c69c','paper',.6],brass:['#b8924c','metal',.45],iron:['#34373a','metal',.95],
  stone:['#57524a','stone',.95],leather:['#341a17','grit',.9],card:['#b9a778','paper',.8],linen:['#8f8468','cloth',.8]
};
function swatch(k){const[col,tx,a]=SWATCH[k],n=256,cv=mkCv(n,n),c=cv.getContext('2d');
  rect(c,0,0,n,n,col);grain(c,tx,0,0,n,n,a,0,0,0,1);const pale=k==='paper'||k==='card'||k==='brass';stain(c,0,0,n,n,pale?'#7a5426':'#1a0f08',pale?.16:.34,k.length*7+3,1);return cv}
for(const k in SWATCH)try{const cv=swatch(k);TILE['sw-'+k]=cv;document.documentElement.style.setProperty('--tx-'+k,'url('+cv.toDataURL('image/jpeg',.86)+')')}catch(e){}

/* ---------- pieces shared by the puzzle canvases ---------- */
/* lay a swatch over a rect on any canvas */
function cover(c,k,x,y,w,h,sc=.5){const p=c.createPattern(TILE['sw-'+k]||(TILE['sw-'+k]=swatch(k)),'repeat');p.setTransform(new DOMMatrix().scale(sc));c.fillStyle=p;c.fillRect(x,y,w,h)}
/* darken towards the edges, as if one lantern lit the table */
function pool1(c,w,h,x,y,r){const g=c.createRadialGradient(x,y,r*.2,x,y,r);g.addColorStop(0,'rgba(255,206,140,.16)');g.addColorStop(.5,'rgba(0,0,0,.1)');g.addColorStop(1,'rgba(0,0,0,.72)');c.fillStyle=g;c.fillRect(0,0,w,h)}
const ROMAN=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
/* an enamel clock face in a worn brass ring, 300 x 300, baked once */
const faceArt=()=>tile('clockface',()=>{
  const cv=mkCv(600,600),c=cv.getContext('2d');c.scale(2,2);c.translate(150,150);
  const ringG=(r0,r1,a,b)=>{const g=c.createLinearGradient(-r1,-r1,r1,r1);g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,a);c.fillStyle=g;c.beginPath();c.arc(0,0,r1,0,TAU);c.arc(0,0,r0,0,TAU,true);c.fill()};
  circ(c,0,0,147,'#1b1209');ringG(128,146,'#d9b467','#5d431b');ringG(124,130,'#3d2a10','#e6c681');
  circ(c,0,0,125,'#d8ccab');
  c.save();c.beginPath();c.arc(0,0,125,0,TAU);c.clip();grain(c,'paper',-130,-130,260,260,.8);stain(c,-130,-130,260,260,'#6b4a24',.55,17,.9);
  const g=c.createRadialGradient(-26,-34,20,0,0,128);g.addColorStop(0,'rgba(255,250,232,.4)');g.addColorStop(.7,'rgba(120,84,40,.06)');g.addColorStop(1,'rgba(50,30,12,.62)');c.fillStyle=g;c.fillRect(-130,-130,260,260);
  c.strokeStyle='rgba(60,42,26,.5)';c.lineWidth=.8;c.beginPath();c.moveTo(44,-112);c.lineTo(30,-70);c.lineTo(39,-44);c.lineTo(22,-12);c.moveTo(30,-70);c.lineTo(12,-58);c.moveTo(39,-44);c.lineTo(60,-36);c.stroke();c.restore();
  for(let i=0;i<60;i++){c.save();c.rotate(i*TAU/60);rect(c,i%5?-.5:-1.3,-120,i%5?1:2.6,i%5?5:9,'#2b1e12');c.restore()}
  c.strokeStyle='rgba(43,30,18,.6)';c.lineWidth=.7;for(const r of[121,113,74]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
  c.fillStyle='#22170d';c.font='26px '+F_OLD;c.textAlign='center';c.textBaseline='middle';
  for(let h=0;h<12;h++){c.save();c.rotate(h*TAU/12);c.translate(0,-93);if(h>3&&h<9)c.rotate(Math.PI);c.fillText(ROMAN[h],0,1);c.restore()}
  c.font='italic 11px '+F_OLD;c.fillText('Vane',0,-44);return cv;
});
/* blued-steel clock hands */
function clockHand(c,deg,len,w,held){
  c.save();c.translate(150,150);c.save();c.translate(2.5,3.5);c.rotate(deg*Math.PI/180);c.globalAlpha=.35;handPath(c,len,w);c.fillStyle='#000';c.fill();c.restore();
  c.rotate(deg*Math.PI/180);const g=c.createLinearGradient(-w,0,w,0);g.addColorStop(0,held?'#8a5a24':'#2e2c33');g.addColorStop(.5,held?'#5c3812':'#111015');g.addColorStop(1,'#08070a');handPath(c,len,w);c.fillStyle=g;c.fill();
  if(held){c.strokeStyle='rgba(242,206,132,.9)';c.lineWidth=1.4;c.stroke()}c.restore();
}
function handPath(c,l,w){c.beginPath();c.moveTo(-w*.5,16);c.lineTo(-w*.34,-l*.5);c.arc(0,-l*.62,w*1.15,2.2,TAU+.95);c.lineTo(w*.34,-l*.5);c.lineTo(w*.5,16);c.closePath();c.moveTo(-w*.5,-l*.72);c.lineTo(0,-l);c.lineTo(w*.5,-l*.72);c.closePath()}
