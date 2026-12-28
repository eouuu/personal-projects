'use strict';
const W=7,H=9,S=50,ink='#4b3428',colors=['#fff0dc','#ffbd72','#baa89b','#aec479'];
const shapes=[
 {name:'Loaf',quip:'Absolutely no thoughts.',cells:[[0,0],[1,0]]},
 {name:'Longboi',quip:'Rather inconveniently long.',cells:[[0,0],[1,0],[2,0]]},
 {name:'Chonk',quip:'A whole lot of cat.',cells:[[0,0],[1,0],[0,1],[1,1]]},
 {name:'Bentcat',quip:'A perfectly normal posture.',cells:[[0,0],[0,1],[1,1]]},
 {name:'Snoozer',quip:'Will not move voluntarily.',cells:[[0,0],[0,1]]},
 {name:'Noodle',quip:'Cat is a liquid.',cells:[[0,0],[1,0],[1,1],[2,1]]},
 {name:'Pocket cat',quip:'Small, but opinionated.',cells:[[0,0]]}
];
const frog={name:'Not a cat',quip:'Suspiciously green.',cells:[[0,0],[1,0],[2,0],[1,1]]};
const board=document.getElementById('board'), ctx=board.getContext('2d');
const nextCanvas=document.getElementById('next'), nctx=nextCanvas.getContext('2d');
const $=id=>document.getElementById(id);
const copy=a=>a.map(p=>[...p]);
let pieces=[],active,next,score=0,naps=0,turn=0,id=0,locked=false,ended=false,anim=null,toastTimer,round=0,bag=[],best=0;
try{best=Number(localStorage.getItem('catris.best')||0)}catch{}
const norm=a=>{let minX=Math.min(...a.map(p=>p[0])),minY=Math.min(...a.map(p=>p[1]));return a.map(([x,y])=>[x-minX,y-minY])};
const rotate=a=>norm(a.map(([x,y])=>[-y,x]));
const width=a=>Math.max(...a.map(p=>p[0]))+1;
const height=a=>Math.max(...a.map(p=>p[1]))+1;
function nextPiece(){
  turn++;
  const isFrog=turn>4&&(turn%8===0);
  const type=isFrog?frog:shapes[Math.floor(Math.random()*shapes.length)];
  if(!bag.length)bag=[0,0,1,1,2,2].sort(()=>Math.random()-.5);
  return {id:++id,cells:copy(type.cells),color:isFrog?3:bag.pop(),name:type.name,quip:type.quip,x:0,y:0};
}
function boardMap(ignore){const m=new Map();for(const p of pieces)if(p!==ignore)for(const [x,y] of p.cells)m.set((x+p.x)+','+(y+p.y),p);return m}
function fits(p,x=p.x,y=p.y,cells=p.cells,m=boardMap()){
 return cells.every(([a,b])=>x+a>=0&&x+a<W&&y+b>=0&&y+b<H&&!m.has((x+a)+','+(y+b)));
}
function landing(p=active){let y=0;if(!p||!fits(p,p.x,0))return -1;while(fits(p,p.x,y+1))y++;return y}
function findSpawn(p){
 let cells=p.cells;for(let r=0;r<4;r++){
  let xs=Array.from({length:W-width(cells)+1},(_,x)=>x).sort((a,b)=>Math.abs(a+(width(cells)-1)/2-(W-1)/2)-Math.abs(b+(width(cells)-1)/2-(W-1)/2));
  for(let x of xs)if(fits(p,x,0,cells)){p.cells=cells;p.x=x;return true}cells=rotate(cells)
 }return false
}
function spawn(){active=next;next=nextPiece();active.y=0;if(!findSpawn(active)){active=null;collapse(false);return}renderNext();update()}
function reset(){
 round++;clearTimeout(toastTimer);$('toast').classList.remove('show');pieces=[];active=null;anim=null;locked=false;ended=false;turn=0;id=0;score=0;naps=0;bag=[];next=nextPiece();$('overlay').hidden=true;spawn();
}
function move(dx){if(locked||ended||!active)return;if(fits(active,active.x+dx,0))active.x+=dx}
function spin(){if(locked||ended||!active)return;const cells=rotate(active.cells);for(const dx of [0,-1,1,-2,2])if(fits(active,active.x+dx,0,cells)){active.cells=cells;active.x+=dx;return}toast('Too snug!')}
function update(){ $('score').textContent=String(score).padStart(4,'0');$('best').textContent=best;$('naps').textContent=naps;$('count').textContent=(pieces.filter(p=>p.color!==3).length===1?'1 cat packed':pieces.filter(p=>p.color!==3).length+' cats packed')}
function award(n){score+=n;if(score>best){best=score;try{localStorage.setItem('catris.best',best)}catch{}}update()}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1050)}
function neighbors(p,m){let set=new Set();for(const [x,y] of p.cells)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let q=m.get((p.x+x+dx)+','+(p.y+y+dy));if(q&&q!==p)set.add(q)}return [...set]}
function matches(){
 const m=boardMap(),seen=new Set(),out=new Set();
 for(const p of pieces){
  if(p.color===3){if(new Set(neighbors(p,m).filter(q=>q.color!==3).map(q=>q.color)).size===3)out.add(p);continue}
  if(seen.has(p))continue;let group=[p];seen.add(p);
  for(let i=0;i<group.length;i++)for(const q of neighbors(group[i],m))if(q.color===p.color&&!seen.has(q)){group.push(q);seen.add(q)}
  if(group.length>=3)for(const q of group)out.add(q)
 }
 return out
}
function settle(){
  let changed=true;while(changed){changed=false;for(const p of [...pieces].sort((a,b)=>b.y-a.y)){if(fits(p,p.x,p.y+1,p.cells,boardMap(p))){p.y++;changed=true}}}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function drop(){
 if(locked||ended||!active)return;const y=landing();if(y<0){toast('Move the cat first!');return}
 locked=true;const token=round,p=active;active=null;anim={type:'drop',p,y,start:performance.now(),duration:200};await wait(205);if(round!==token)return;
 anim=null;p.y=y;pieces.push(p);award(p.color===3?15:10);
 let group=matches();
 while(group.size){
  const cats=[...group].filter(q=>q.color!==3).length, frogs=group.size-cats;
  naps+=cats;award(cats*100+frogs*250);toast(frogs?'Ribbit! +'+(cats*100+frogs*250):'Nap time! +'+cats*100);
  anim={type:'clear',group,start:performance.now(),duration:310};await wait(315);if(round!==token)return;anim=null;pieces=pieces.filter(q=>!group.has(q));settle();update();await wait(120);if(round!==token)return;group=matches();
 }
 locked=false;spawn();
}
async function collapse(restart){
 if(ended||anim?.type==='collapse'){if(restart)reset();return}
 const token=++round;locked=true;active=null;anim={type:'collapse',start:performance.now(),duration:800};toast('Uh oh...');await wait(850);if(round!==token)return;
 anim=null;pieces=[];update();
 if(restart){reset();return}ended=true;$('endcopy').textContent='You scored '+score+' points. The cats have escaped.';$('overlay').hidden=false;
}
function renderNext(){
 nctx.clearRect(0,0,nextCanvas.width,nextCanvas.height);
 if(next){let k=Math.min(43,120/width(next.cells),115/height(next.cells));drawCat(nctx,next,(180-width(next.cells)*k)/2,(140-height(next.cells)*k)/2,k);$('nextname').textContent=next.name;$('nextquip').textContent=next.quip}
}
function boundary(cells){
 const set=new Set(cells.map(p=>p.join(','))),edges=[];const has=(x,y)=>set.has(x+','+y);
 for(const [x,y] of cells){
  if(!has(x,y-1))edges.push([[x,y],[x+1,y]]);
  if(!has(x+1,y))edges.push([[x+1,y],[x+1,y+1]]);
  if(!has(x,y+1))edges.push([[x+1,y+1],[x,y+1]]);
  if(!has(x-1,y))edges.push([[x,y+1],[x,y]]);
 }
 let e=edges.shift(),p=[e[0],e[1]];while(edges.length){let last=p[p.length-1],idx=edges.findIndex(e=>e[0].join(',')===last.join(','));if(idx<0)break;p.push(edges.splice(idx,1)[0][1])}p.pop();return p
}
function roundedPath(c,pts,r){
 c.beginPath();
 for(let i=0;i<pts.length;i++){
  const p=pts[i],a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];
  const da=Math.hypot(a[0]-p[0],a[1]-p[1]),db=Math.hypot(b[0]-p[0],b[1]-p[1]);
  const d=Math.min(r,da*.42,db*.42);
  let s=[p[0]+(a[0]-p[0])*d/da,p[1]+(a[1]-p[1])*d/da],e=[p[0]+(b[0]-p[0])*d/db,p[1]+(b[1]-p[1])*d/db];
  i?c.lineTo(...s):c.moveTo(...s);c.quadraticCurveTo(...p,...e)
 }c.closePath()
}
function drawCat(c,p,x,y,k,ghost=false){
 c.save();c.translate(x,y);c.scale(k/50,k/50);let w=width(p.cells)*50,h=height(p.cells)*50;
 c.translate(w/2,h/2);c.scale(.94,.94);c.translate(-w/2,-h/2);
 const top=p.cells.filter(a=>a[1]===0).sort((a,b)=>a[0]-b[0])[0],hx=top[0]*50,hy=top[1]*50;
 const path=boundary(p.cells),pts=[];
 for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length];pts.push([a[0]*50,a[1]*50]);if(a[0]===top[0]&&a[1]===top[1]&&b[0]===a[0]+1&&b[1]===a[1]){
  if(p.color===3)pts.push([hx+5,hy+4],[hx+9,hy+1],[hx+16,hy+1],[hx+22,hy+9],[hx+29,hy+9],[hx+34,hy+1],[hx+41,hy+1],[hx+46,hy+4]);
  else pts.push([hx+5,hy+7],[hx+11,hy+1],[hx+20,hy+9],[hx+30,hy+9],[hx+39,hy+1],[hx+45,hy+7])
 }}
 roundedPath(c,pts,8);c.lineJoin='round';c.lineCap='round';c.lineWidth=3.2;
 if(ghost){c.globalAlpha=.28;c.fillStyle=colors[p.color];c.fill();c.strokeStyle=ink;c.setLineDash([5,5]);c.stroke();c.restore();return}
 c.fillStyle=colors[p.color];c.fill();c.strokeStyle=ink;c.stroke();c.save();c.clip();
 // Flat patches/stripes; no texture and no extra contour lines.
 const other=p.cells.filter(a=>a[0]!==top[0]||a[1]!==top[1]);
 if(p.color!==3&&other.length){let [a,b]=other[other.length-1],sx=a*50,sy=b*50;
  c.fillStyle=p.color===0?(p.id%2?'#b5a498':'#ffbe76'):p.color===1?'#c68642':'#8f7d73';
  if(p.color===0){c.beginPath();c.ellipse(sx+45,sy+28,19,24,.15,0,Math.PI*2);c.fill()}
  else{for(let j=0;j<2;j++){c.beginPath();c.ellipse(sx+44-j*16,sy+5,6,15,.18,0,Math.PI*2);c.fill()}}
 }
 if(p.color!==3){c.fillStyle='#f5a98f';for(const a of [11,39]){c.beginPath();c.moveTo(hx+a-4,hy+9);c.lineTo(hx+a,hy+4);c.lineTo(hx+a+4,hy+9);c.closePath();c.fill()}}
 c.restore();c.strokeStyle=ink;c.lineWidth=3.2;c.beginPath();
 c.moveTo(hx+11,hy+22);c.lineTo(hx+17,hy+22);c.moveTo(hx+33,hy+22);c.lineTo(hx+39,hy+22);
 if(p.color===3){c.moveTo(hx+22,hy+31);c.quadraticCurveTo(hx+25,hy+29,hx+28,hy+31)}
 else{c.moveTo(hx+25,hy+27);c.lineTo(hx+25,hy+29);c.lineTo(hx+22,hy+32);c.moveTo(hx+25,hy+29);c.lineTo(hx+28,hy+32)}
 c.stroke();
 if(other.length&&p.color!==3){let [a,b]=other[other.length-1];c.lineWidth=2.3;c.beginPath();c.moveTo(a*50+35,b*50+46);c.quadraticCurveTo(a*50+27,b*50+41,a*50+36,b*50+37);c.stroke()}
 c.restore()
}
function render(now=performance.now()){
 ctx.clearRect(0,0,350,450);ctx.fillStyle='#fbf7ee';ctx.fillRect(0,0,350,450);
 for(let x=1;x<W;x++)for(let y=1;y<H;y++){ctx.beginPath();ctx.fillStyle='#e0d8ca';ctx.arc(x*S,y*S,1.6,0,Math.PI*2);ctx.fill()}
 for(const p of pieces){
  ctx.save();let x=p.x*S,y=p.y*S;
  if(anim?.type==='collapse'){let t=Math.min(1,(now-anim.start)/anim.duration);ctx.translate(x+width(p.cells)*S/2,y+height(p.cells)*S/2);ctx.rotate((p.id%2?1:-1)*t*3);ctx.translate(-x-width(p.cells)*S/2,-y-height(p.cells)*S/2);y+=t*t*620;x+=(p.id%3-1)*t*130}
  if(anim?.type==='clear'&&anim.group.has(p)){let t=Math.min(1,(now-anim.start)/anim.duration);ctx.globalAlpha=1-t; y-=t*22;}
  drawCat(ctx,p,x,y,S);ctx.restore()
 }
 if(active&&!ended){let y=landing();if(y>0)drawCat(ctx,active,active.x*S,y*S,S,true);drawCat(ctx,active,active.x*S,0,S)}
 if(anim?.type==='drop'){let t=Math.min(1,(now-anim.start)/anim.duration);drawCat(ctx,anim.p,anim.p.x*S,anim.y*S*t*t,S)}
 requestAnimationFrame(render)
}
$('left').onclick=()=>move(-1);$('right').onclick=()=>move(1);$('rotate').onclick=spin;$('drop').onclick=drop;$('restart').onclick=()=>collapse(true);$('playagain').onclick=reset;
$('help').onclick=()=>$('rules').showModal();$('close').onclick=$('gotit').onclick=()=>$('rules').close();
document.addEventListener('keydown',e=>{if($('rules').open||e.ctrlKey||e.metaKey||e.altKey)return;let key=e.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','w'].includes(key)){
 if(e.target instanceof HTMLButtonElement&&key===' '&&!['left','right','rotate','drop'].includes(e.target.id))return;
 e.preventDefault();if(key==='ArrowLeft'||key==='a')move(-1);else if(key==='ArrowRight'||key==='d')move(1);else if(key==='ArrowUp'||key==='w')spin();else drop()
}});
board.addEventListener('pointerdown',e=>{if(locked||ended||!active)return;let r=board.getBoundingClientRect(),x=Math.round((e.clientX-r.left)/r.width*W-width(active.cells)/2);x=Math.max(0,Math.min(W-width(active.cells),x));if(fits(active,x,0))active.x=x});
reset();requestAnimationFrame(render);
