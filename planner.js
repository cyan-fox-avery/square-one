const $=i=>document.getElementById(i);
// name, hex, extra words the search understands
const YARN=`Cherry c4213a red|Brick 9c3f35 red|Cranberry 8f1f3c red|Terracotta c4694a orange red|Coral f0806a orange pink|Peach f7b592 orange|Apricot f2a25c orange|Tangerine ee7f2d orange|Pumpkin cf6420 orange|Rust a14d26 orange brown|Marigold eda427 yellow orange|Mustard cc9a2b yellow|Sunshine f8d047 yellow|Butter f7e49a yellow|Lemon f5e663 yellow|Lime b4cf4a green|Pistachio bdd09a green|Sage 9caf88 green|Moss 74803f green|Olive 6b6a35 green|Fern 5a8a4a green|Emerald 1d8159 green|Forest 2b5240 green|Mint aee0c8 green|Seafoam 8fcfbd green blue|Teal 1f7a7d blue green|Turquoise 35b2b4 blue green|Duck Egg b9d8d5 blue|Sky 95c9ea blue|Baby Blue bfdcf0 blue|Cornflower 6d93dc blue|Denim 4a6a91 blue|Cobalt 2850b0 blue|Navy 22304f blue|Periwinkle 98a0e2 blue purple|Lavender c3b1e1 purple|Lilac d5b8dc purple|Wisteria a58bc9 purple|Violet 7347a8 purple|Plum 653058 purple|Aubergine 41243f purple|Mauve b487a0 purple pink|Mulberry 7f5364 purple pink|Berry a96d80 pink|Dusty Rose d6aeb9 pink|Blush ead6dc pink|Bubblegum f49ac0 pink|Fuchsia cc3185 pink|Raspberry b02a5b pink red|Rose dc7a92 pink|Cream f6ecd6 white|Ivory faf5e6 white|White ffffff|Oatmeal ddceb4 beige brown|Sand d2b78e beige brown|Camel b98a57 brown|Caramel a86a35 brown|Chestnut 7a4430 brown|Chocolate 4f3227 brown|Silver c5c8cc grey gray|Dove a8a5a4 grey gray|Slate 66717d grey gray blue|Charcoal 3d3f44 grey gray black|Black 1c1b1e|Scarlet e8173a red|Kelly Green 4fae45 green|Royal Blue 1260ad blue|Grape 6b2d73 purple`.split('|').map(t=>{const m=t.match(/^(.*?) ([0-9a-f]{6}) ?(.*)$/);return{n:m[1],c:'#'+m[2],k:(m[1]+' '+m[3]).toLowerCase()}});
const by=n=>YARN.find(y=>y.n===n),dot=n=>`<i style="background:${by(n).c}"></i>`;
const RAINBOW=['Scarlet','Tangerine','Marigold','Kelly Green','Turquoise','Royal Blue','Grape'],PLAIN=['Black','Charcoal','White','Cream'];
const STEPS={w:['Across',1,40,1],h:['Down',1,40,1],r:['Rounds in each square',1,12,1],g:['Each round adds',.25,2,.25,' in'],j:['Joining',0,2,.25,' in'],b:['Border rounds',0,12,1]};
// each pattern says which colour number is a square's main colour
const LAYS={
  same:['All the same',()=>0],
  check:['Checkers',(x,y)=>(x+y)%2],
  block:['Blocks',(x,y)=>(x>>1)+(y>>1)],
  gingham:['Gingham',(x,y)=>x%2+y%2], // strong, in-between, light: colours 1, 2 and 3
  rows:['Rows',(x,y)=>y],
  cols:['Columns',x=>x],
  diag:['Diagonals',(x,y)=>x+y],
  chev:['Chevron',(x,y,w)=>Math.min(x,w-1-x)+y],
  zig:['Zigzag',(x,y)=>2-Math.abs(x%4-2)+y],
  diam:['Diamond',(x,y,w,h)=>Math.floor(Math.abs(x-(w-1)/2)+Math.abs(y-(h-1)/2))],
  frame:['Frames',(x,y,w,h)=>Math.min(x,y,w-1-x,h-1-y)],
  fade:['Fade'],
  mix:['Randomized']};
/* rd is the square, from the outside round in to the centre. A number follows the layout
   (0 is the square's main colour, 1 the next colour along); a name is one yarn on every square. */
let S={w:7,h:9,r:6,g:.5,j:.5,b:1,jc:'Black',bc:'Black',rd:['Black',0,0,0,0,0],
  cols:['Royal Blue','Turquoise','Kelly Green','Marigold','Tangerine','Scarlet','Grape'],
  lay:'chev',seed:7,q:{sq:'',col:'',edge:''},pick:{sq:null,col:null,edge:null}};
const plural=(n,w)=>n+' '+w+(n===1?'':'s'),num=n=>+n.toFixed(2),isN=v=>typeof v==='number';
const KINDS={rings:['Rings',r=>Array.from({length:r},(_,i)=>i)],solid:['Solid',r=>Array(r).fill(0)],edged:['Solid, edged',r=>[S.rd.find(v=>!isN(v))||'Black',...Array(r-1).fill(0)]]};
document.querySelectorAll('[data-steps]').forEach(d=>d.innerHTML=d.dataset.steps.split(',').map(k=>`<div class="row"><span>${STEPS[k][0]}</span><div class="step"><button data-k="${k}" data-d="-1" aria-label="Less: ${STEPS[k][0]}">−</button><output id="o-${k}"></output><button data-k="${k}" data-d="1" aria-label="More: ${STEPS[k][0]}">+</button></div></div>`).join(''));
const tile=(id,at,n,box)=>`<button id="${id}" ${at}><svg viewBox="0 0 ${box} ${box}" aria-hidden="true"></svg>${n}</button>`;
$('kinds').innerHTML=Object.keys(KINDS).map(k=>tile('kind-'+k,`data-kind="${k}"`,KINDS[k][0],100)).join('');
$('lays').innerHTML=Object.keys(LAYS).map(k=>tile('lay-'+k,`data-lay="${k}"`,LAYS[k][0],63)).join('');

function design(w=S.w,h=S.h,rd=S.rd,lay=S.lay){
  let a=S.seed*7919;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const pal=S.cols.map(n=>by(n).c),n=pal.length,out=[],main=[],used=pal.map(()=>0),f=LAYS[lay][1],ks=rd.filter(isN),edge=rd.findIndex(isN);
  for(let i=0;i<w*h;i++){
    const x=i%w,y=Math.floor(i/w);let go;
    if(f){const p=f(x,y,w,h);go=k=>(p+k)%n}
    else if(lay==='fade'){
      // the outermost round always wears its stripe's colour, so stripes stay even;
      // only the rounds inside it borrow from the stripes above and below, and those
      // two never touch: the stripe's own colour always sits between them
      const m=Math.floor(y*n/h),from=Math.ceil(m*h/n),to=Math.ceil((m+1)*h/n),at=(y+.5-from)/(to-from);
      const up=m>0?.65*(1-at)**2:0,down=m<n-1?.65*at**2:0;
      let last=m;
      go=(k,o)=>{if(o===edge)return m;const t=rnd(),c=t<up?m-1:t>1-down?m+1:m;return last=Math.abs(c-last)>1?m:c};
    }
    else{
      let best,score=1e9;
      for(let t=0;t<20;t++){
        const p=pal.map((_,k)=>k);for(let k=n-1;k>0;k--){const m=Math.floor(rnd()*(k+1));[p[k],p[m]]=[p[m],p[k]]}
        const use=used.slice();ks.forEach(k=>use[p[k%n]]++);
        const v=(x&&main[i-1]===p[0]?50:0)+(y&&main[i-w]===p[0]?50:0)+Math.max(...use)-Math.min(...use);
        if(v<score){score=v;best=p}
      }
      ks.forEach(k=>used[best[k%n]]++);main.push(best[0]);go=k=>best[k%n];
    }
    out.push(rd.map((v,o)=>isN(v)?pal[go(v,o)]:by(v).c));
  }
  return out;
}
const roundColour=v=>isN(v)?by(S.cols[v%S.cols.length]).c:by(v).c;
const squareSVG=rd=>rd.map((v,o)=>{const t=50/rd.length*o;return`<rect data-round="${o}" x="${t}" y="${t}" width="${100-2*t}" height="${100-2*t}" fill="${roundColour(v)}" stroke="#0004" stroke-width="1"/>`}).join('');
function shade(h,f){const v=parseInt(h.slice(1),16);return`rgb(${[v>>16,v>>8&255,v&255].map(x=>Math.round(x*f)).join()})`}
// one round of crochet: n little fans of stitches along each side
function ring(g,x,y,s,t,n,c,under){
  g.fillStyle=under;g.fillRect(x,y,s,s);
  g.fillStyle=shade(c,.74);g.fillRect(x+t*.3,y+t*.3,s-t*.6,s-t*.6);
  g.fillStyle=c;const len=(s-t)/n,p=Math.min(t*.05,1.2),l=len-p*2,d=t*1.04;
  g.beginPath();
  const side=at=>{for(let k=0;k<n;k++){const a=k*len+p,m=(f,u,v,u2,v2)=>{const A=at(a+u*l,v*d);if(u2===undefined)g[f](...A);else g[f](...A,...at(a+u2*l,v2*d))};
    m('moveTo',.16,1);m('lineTo',0,.42);m('quadraticCurveTo',0,0,.2,0);m('lineTo',.8,0);m('quadraticCurveTo',1,0,1,.42);m('lineTo',.84,1);g.closePath()}};
  side((u,v)=>[x+u,y+v]);side((u,v)=>[x+s-v,y+u]);side((u,v)=>[x+s-u,y+s-v]);side((u,v)=>[x+v,y+s-u]);
  g.fill();
}
function draw(){
  const side=S.r*S.g*2,W=S.w*side+(S.w-1)*S.j+S.b*S.g*2,H=S.h*side+(S.h-1)*S.j+S.b*S.g*2;
  const cv=$('c'),wide=matchMedia('(min-width:680px)').matches,room=$('blanket').clientWidth,tall=wide?Math.max(320,innerHeight-170):Math.max(380,innerHeight*.75);
  const u=Math.min(room/W,tall/H),dpr=Math.min(devicePixelRatio||1,2)*1.5;
  cv.style.width=W*u+'px';cv.style.height=H*u+'px';cv.width=Math.round(W*u*dpr);cv.height=Math.round(H*u*dpr);
  const g=cv.getContext('2d'),z=cv.width/W,bc=by(S.bc).c,jc=by(S.jc).c,t=S.g*z,e=S.b*t;
  g.fillStyle=S.b?bc:jc;g.fillRect(0,0,cv.width,cv.height);
  g.strokeStyle=shade(bc,bc===by('Black').c?1.9:.8);g.lineWidth=Math.max(1,t*.1);g.setLineDash([t*.9,t*.25]);
  for(let k=0;k<S.b;k++){const o=(k+.5)*t;g.strokeRect(o,o,cv.width-2*o,cv.height-2*o)}
  g.setLineDash([]);g.fillStyle=jc;g.fillRect(e,e,cv.width-2*e,cv.height-2*e);
  design().forEach((sq,i)=>{const X=e+(i%S.w)*(side+S.j)*z,Y=e+Math.floor(i/S.w)*(side+S.j)*z;
    sq.forEach((c,o)=>ring(g,X+o*t,Y+o*t,side*z-2*o*t,t,S.r-o,c,o?sq[o-1]:S.j?jc:shade(c,.74)))});
  cv.setAttribute('aria-label',`Blanket preview, ${S.w} squares across and ${S.h} down`);
  $('size').textContent=`${num(W)} × ${num(H)} in (${Math.round(W*2.54)} × ${Math.round(H*2.54)} cm)`;
  const line=(n,a,word)=>`${plural(n,'square')} × ${num(side)} in`+(S.j&&n>1?` + ${plural(n-1,'join')} × ${S.j} in`:'')+(S.b?` + ${num(S.b*S.g*2)} in of border`:'')+` = ${num(a)} in ${word}`;
  $('how').innerHTML=`One square: ${plural(S.r,'round')} × ${S.g} in × 2 sides = ${num(side)} in<br>${line(S.w,W,'wide')}<br>${line(S.h,H,'tall')}`;
}
// the colour search, shared by three menus. t is sq (one round), col (the palette) or edge
const chosen=t=>{const p=S.pick[t];return p===null?null:t==='sq'?S.rd[p]:t==='col'?S.cols[p]:S[p]};
function find(t){
  const p=S.pick[t],now=chosen(t),q=S.q[t].trim().toLowerCase(),match=YARN.filter(y=>q.split(/\s+/).every(w=>y.k.includes(w)));
  const start=t==='col'?(p===null?[]:S.cols).concat(RAINBOW,PLAIN):[...PLAIN,...S.cols];
  const hits=(q?match:[...new Set(start)].map(by)).filter(y=>t!=='col'||(p===null?!S.cols.includes(y.n):y.n!==now));
  $('kit-'+t).hidden=t!=='col'&&p===null;$('done-'+t).hidden=p===null;
  $('ql-'+t).textContent=t==='col'?(p===null?'Add a colour':`Change colour ${p+1}`):t==='sq'?(p===null?'':`Round ${S.r-p}`+(p===0?', the outside':p===S.r-1?', the centre':'')):p==='jc'?'Joining colour':'Border colour';
  $('found-'+t).innerHTML=hits.map(y=>{const at=t==='col'?S.cols.indexOf(y.n):-1;return`<button data-use="${y.n}" data-for="${t}" aria-pressed="${y.n===now}">${dot(y.n)}<span>${y.n}${at<0?'':`<small>Swap with ${at+1}</small>`}</span></button>`}).join('')||`<p>${q&&!match.length?'No yarn by that name yet. Try a simpler word, like blue.':'Already in your blanket.'}</p>`;
}
const swap=(a,b)=>{[S.cols[a],S.cols[b]]=[S.cols[b],S.cols[a]]};
const sameSq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const nth=k=>k?`${k+1}${['','','nd','rd'][k+1]||'th'} colour`:'Main colour';
function show(){
  const had=document.activeElement?.id,one=S.cols.length<2,n=S.cols.length;S.r=S.rd.length;
  for(const k in STEPS)$('o-'+k).textContent=S[k]+(STEPS[k][4]||'');
  let kind='Your own';
  for(const k in KINDS){const rd=KINDS[k][1](S.r),on=sameSq(rd,S.rd)&&!(k!=='rings'&&S.r===1&&kind!=='Your own');if(on&&kind==='Your own')kind=KINDS[k][0];
    $('kind-'+k).setAttribute('aria-pressed',on);$('kind-'+k).firstChild.innerHTML=squareSVG(KINDS[k][1](5))}
  $('s-size').textContent=`${S.w} × ${S.h} squares`;$('s-sq').textContent=`${kind}, ${plural(S.r,'round')}`;
  $('s-col').innerHTML=S.cols.map(dot).join('');$('s-col').setAttribute('aria-label',S.cols.join(', '));
  $('s-lay').textContent=LAYS[S.lay][0];
  $('s-edge').innerHTML=(S.j?dot(S.jc)+'Joining':'No joining')+', '+(S.b?dot(S.bc)+'border':'no border');
  $('big').innerHTML=squareSVG(S.rd);$('hint').hidden=S.pick.sq!==null;
  $('rounds').innerHTML=S.rd.map((v,o)=>`<button id="round-${o}" data-round="${o}" aria-pressed="${S.pick.sq===o}" aria-label="Round ${S.r-o}, ${isN(v)?nth(v%n).toLowerCase():v}"><i style="background:${roundColour(v)}"></i>${S.r-o}</button>`).reverse().join('');
  $('moves').innerHTML=S.cols.slice(0,6).map((c,k)=>`<button id="move-${k}" data-move="${k}" aria-pressed="${isN(chosen('sq'))&&chosen('sq')%n===k}">${dot(c)}${nth(k)}</button>`).join('');
  for(const e of['jc','bc']){$('edge-'+e).innerHTML=dot(S[e])+(e==='jc'?'Joining':'Border')+' colour: '+S[e];$('edge-'+e).setAttribute('aria-pressed',S.pick.edge===e)}
  $('gingham-note').hidden=S.lay!=='gingham';
  $('again').hidden=!!LAYS[S.lay][1];
  const two=new Set(S.rd.filter(isN).map(k=>k%n)).size>1;
  for(const k in LAYS){const b=$('lay-'+k);b.setAttribute('aria-pressed',k===S.lay);
    b.firstChild.innerHTML=design(7,7,[0,1],k).map((q,i)=>{const x=i%7*9,y=Math.floor(i/7)*9;return`<path fill="${q[0]}" d="M${x} ${y}h9v9h-9z"/>`+(two||k==='fade'?`<path fill="${q[1]}" d="M${x+3} ${y+3}h3v3h-3z"/>`:'')}).join('')}
  $('mine').innerHTML=S.cols.map((c,i)=>`<div><select id="no-${i}" aria-label="Number for ${c}">${S.cols.map((_,k)=>`<option${k===i?' selected':''}>${k+1}</option>`).join('')}</select><button id="slot-${i}" data-slot="${i}" aria-pressed="${S.pick.col===i}" aria-label="Change colour ${i+1}, ${c}">${dot(c)}${c}</button><button id="del-${i}" data-del="${c}" aria-label="Remove ${c}"${one?' disabled':''}>×</button></div>`).join('');
  for(const t of['sq','col','edge'])find(t);
  if(had)$(had)?.focus({preventScroll:true});
  draw();remember();
}
/* Saving, on this device only. The blanket on screen is always kept. Changing its size, colours
   or edges updates it; a new layout, kind of square or shuffle starts a new one, which joins the
   recent list once it has been on screen for a few seconds.
   Fade and Randomized are redrawn from their seed, so changing how design() draws them would
   change blankets people have already saved: add a new layout instead. */
const KEEP=['w','h','g','j','b','jc','bc','rd','cols','lay','seed'],STORE='square-one',MOST=9;
let beforeGingham=null,saved={now:null,recent:[],howTo:false},canSave=true,id=Date.now(),settle=0,first='';
const pack=()=>JSON.parse(JSON.stringify(Object.fromEntries(KEEP.map(k=>[k,S[k]]))));
function sound(d){ // only open a saved blanket if every part of it makes sense
  const yarn=n=>typeof n==='string'&&!!by(n),within=k=>typeof d[k]==='number'&&d[k]>=STEPS[k][1]&&d[k]<=STEPS[k][2];
  return !!d&&['w','h','g','j','b'].every(within)&&[d.w,d.h,d.b].every(Number.isInteger)&&yarn(d.jc)&&yarn(d.bc)&&Object.hasOwn(LAYS,d.lay)&&Number.isInteger(d.seed)
    &&Array.isArray(d.cols)&&d.cols.length>0&&d.cols.every(yarn)&&Array.isArray(d.rd)&&d.rd.length>0&&d.rd.length<=12&&d.rd.every(v=>isN(v)?Number.isInteger(v)&&v>=0:yarn(v));
}
function store(){try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{canSave=false}}
function keep(){ // put the blanket on screen at the front of the recent list
  clearTimeout(settle);settle=0;const d=pack(),same=JSON.stringify(d);
  if(same===first||saved.recent.some(r=>r.id===id&&JSON.stringify(r.d)===same))return;
  saved.recent=[{id,d},...saved.recent.filter(r=>r.id!==id&&JSON.stringify(r.d)!==same)].slice(0,MOST);store();showRecent();
}
function remember(){
  const d=pack();if(JSON.stringify(d)===JSON.stringify(saved.now?.d)&&saved.now.id===id)return;
  saved.now={id,d};store();clearTimeout(settle);settle=setTimeout(keep,4000);showRecent();
}
function showRecent(){
  const n=saved.recent.length;
  $('s-save').textContent=n?`PDF, ${plural(n,'recent blanket')}`:'PDF';
  $('kept').textContent=!canSave?'This browser is not letting me remember blankets.':n?'Your last few blankets, remembered on this device:':'Blankets you make will be remembered here, on this device.';
  $('recent').innerHTML=saved.recent.map(r=>`<button id="old-${r.id}" data-old="${r.id}" aria-pressed="${r.id===id}"><canvas></canvas>${r.d.w} × ${r.d.h}<br>${LAYS[r.d.lay][0]}</button>`).join('');
  const was=S;
  saved.recent.forEach(r=>{ // a small flat picture of each
    S={...was,...r.d};const cv=$('old-'+r.id).firstChild,t=Math.max(1,Math.round(200/Math.max(S.w,S.h)/(2*S.rd.length+1))),s=2*t*S.rd.length,gap=S.j?t:0,e=S.b?t*2:0,g=cv.getContext('2d');
    cv.width=S.w*(s+gap)-gap+2*e;cv.height=S.h*(s+gap)-gap+2*e;g.fillStyle=by(S.b?S.bc:S.jc).c;g.fillRect(0,0,cv.width,cv.height);g.fillStyle=by(S.jc).c;g.fillRect(e,e,cv.width-2*e,cv.height-2*e);
    design().forEach((sq,i)=>sq.forEach((c,o)=>{g.fillStyle=c;g.fillRect(e+i%S.w*(s+gap)+o*t,e+Math.floor(i/S.w)*(s+gap)+o*t,s-2*o*t,s-2*o*t)}))});
  S=was;
}
function openBlanket(r){beforeGingham=null;id=r.id;S={...S,...JSON.parse(JSON.stringify(r.d)),pick:{sq:null,col:null,edge:null}}}
$('how-to').addEventListener('change',e=>{saved.howTo=e.target.checked;store()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&settle)keep()});
document.addEventListener('click',e=>{const b=e.target.closest('button,[data-round]');if(!b)return;const d=b.dataset,P=S.pick;
  if(d.kind||d.lay||b.id==='again'){if(settle&&saved.recent.some(r=>r.id===id))keep();id=Date.now()}
  if(b.id==='pdf'){savePDF();return}
  if(d.old){if(settle)keep();const r=saved.recent.find(r=>r.id===+d.old);if(r)openBlanket(r)}
  else if(d.k==='r'){const n=S.rd.length; // grow and shrink at the centre, so the outside round stays put
    if(d.d>0&&n<12){const a=S.rd[n-1],z=S.rd[n-2];S.rd.push(isN(a)?(isN(z)&&a===z+1?a+1:a):0)}else if(d.d<0&&n>1)S.rd.pop();
    if(P.sq>=S.rd.length)P.sq=null}
  else if(d.k){const[,lo,hi,st]=STEPS[d.k];S[d.k]=Math.min(hi,Math.max(lo,S[d.k]+st*d.d))}
  else if(d.kind){S.rd=KINDS[d.kind][1](S.rd.length);P.sq=null}
  else if(d.round)P.sq=P.sq===+d.round?null:+d.round;
  else if(d.move)S.rd[P.sq]=+d.move;
  else if(d.edge)P.edge=P.edge===d.edge?null:d.edge;
  else if(d.done)P[d.done]=null;
  else if(d.use){const u=d.use;
    if(d.for==='sq')S.rd[P.sq]=u;
    else if(d.for==='edge'){S[P.edge]=u;if(P.edge==='jc'&&!S.j)S.j=.5;if(P.edge==='bc'&&!S.b)S.b=2}
    else{const at=S.cols.indexOf(u);if(P.col===null)S.cols.push(u);else if(at<0)S.cols[P.col]=u;else swap(P.col,at)}}
  else if(d.del){S.cols=S.cols.filter(n=>n!==d.del);P.col=null}
  else if(d.slot)P.col=P.col===+d.slot?null:+d.slot;
  else if(d.lay){ // gingham is made of solid squares; trying it and moving on gives your own square back
    const solid=KINDS.solid[1](S.rd.length);
    if(d.lay==='gingham'&&S.lay!=='gingham'){beforeGingham=S.rd;S.rd=solid;P.sq=null}
    else if(d.lay!=='gingham'&&S.lay==='gingham'){if(beforeGingham?.length===solid.length&&S.rd.join()===solid.join())S.rd=beforeGingham;beforeGingham=null}
    S.lay=d.lay;
  }
  else if(b.id==='again')S.seed++;
  show()});
$('mine').addEventListener('change',e=>{swap(+e.target.id.slice(3),e.target.selectedIndex);S.pick.col=null;show()});
document.addEventListener('input',e=>{const t=e.target.dataset.q;if(t){S.q[t]=e.target.value;find(t)}});
let lastW=0;const ro=new ResizeObserver(()=>{const w=$('blanket').clientWidth;if(w!==lastW){lastW=w;draw()}});
first=JSON.stringify(pack());
try{const was=JSON.parse(localStorage.getItem(STORE));
  if(was){saved.howTo=$('how-to').checked=was.howTo===true;saved.recent=(was.recent||[]).filter(r=>Number.isInteger(r?.id)&&sound(r.d)).slice(0,MOST);if(Number.isInteger(was.now?.id)&&sound(was.now.d))openBlanket(was.now)}}catch{}
show();showRecent();
ro.observe($('blanket'));
