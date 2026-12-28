/* Turns the blanket on screen into a PDF: the picture, a numbered grid, the yarn,
   and how to make each different square. Written by hand so the page needs no library. */
const PDF_W=612,PDF_H=792,EDGE=48;

function pdfPages(){
  const pages=[];let out,ctx=document.createElement('canvas').getContext('2d');
  const rgb=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const n=v=>+v.toFixed(2);
  return{pages,
    page(){pages.push(out=[])},
    rect(x,y,w,h,fill){out.push(`${rgb(fill)} rg ${n(x)} ${n(PDF_H-y-h)} ${n(w)} ${n(h)} re f`)},
    box(x,y,w,h,line=.7,colour='#40202e'){out.push(`${rgb(colour)} RG ${line} w ${n(x)} ${n(PDF_H-y-h)} ${n(w)} ${n(h)} re S`)},
    width(t,size,bold){ctx.font=`${bold?'bold ':''}${size}px Helvetica,Arial,sans-serif`;return ctx.measureText(t).width},
    text(t,x,y,size=11,bold=false,colour='#40202e'){out.push(`BT /F${bold?2:1} ${n(size)} Tf ${rgb(colour)} rg ${n(x)} ${n(PDF_H-y)} Td (${t.replace(/[\\()]/g,'\\$&')}) Tj ET`)},
    // writes wrapped text and gives back where the next line goes
    para(t,x,y,w,size=11,bold=false){let line='';for(const word of t.split(' ')){const next=line?line+' '+word:word;if(line&&this.width(next,size,bold)>w){this.text(line,x,y,size,bold);y+=size*1.4;line=word}else line=next}this.text(line,x,y,size,bold);return y+size*1.4}
  };
}
function pdfBytes(pages){
  const objs=['<</Type/Catalog/Pages 2 0 R>>',`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>`${5+i*2} 0 R`).join(' ')}]>>`,
    ...['Helvetica','Helvetica-Bold'].map(f=>`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`)];
  pages.forEach((p,i)=>{const s=p.join('\n');objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PDF_W} ${PDF_H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6+i*2} 0 R>>`,`<</Length ${s.length}>>\nstream\n${s}\nendstream`)});
  let f='%PDF-1.4\n';const at=[];
  objs.forEach((o,i)=>{at.push(f.length);f+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const x=f.length;
  f+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${objs.length+1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Uint8Array.from(f,c=>c.charCodeAt(0));
}
function blanketPDF(){
  const p=pdfPages(),side=S.r*S.g*2,edge=S.b*S.g,W=S.w*side+(S.w-1)*S.j+edge*2,H=S.h*side+(S.h-1)*S.j+edge*2;
  const squares=design(),nameOf=c=>YARN.find(y=>y.c===c).n,inches=v=>`${num(v)} in (${num(v*2.54)} cm)`;
  // number each different square in the order you meet it, reading across the rows
  const kinds=new Map();squares.forEach(sq=>{const k=sq.join();if(!kinds.has(k))kinds.set(k,{no:kinds.size+1,sq,count:0});kinds.get(k).count++});
  const square=(sq,x,y,s)=>{const t=s/2/sq.length;sq.forEach((c,o)=>{if(!o||c!==sq[o-1])p.rect(x+o*t,y+o*t,s-2*o*t,s-2*o*t,c)});p.box(x,y,s,s,Math.min(.4,s*.02))};
  const picture=(top,numbered)=>{
    const u=Math.min((PDF_W-2*EDGE)/W,(PDF_H-top-EDGE)/H),x0=(PDF_W-W*u)/2,e=edge*u;
    p.rect(x0,top,W*u,H*u,by(S.b?S.bc:S.jc).c);p.rect(x0+e,top+e,W*u-2*e,H*u-2*e,by(S.jc).c);
    squares.forEach((sq,i)=>{const x=x0+e+(i%S.w)*(side+S.j)*u,y=top+e+Math.floor(i/S.w)*(side+S.j)*u,s=side*u;square(sq,x,y,s);
      if(numbered){const t=String(kinds.get(sq.join()).no),z=Math.min(11,s*.42),w=p.width(t,z,true);p.rect(x+s/2-w/2-z*.25,y+s/2-z*.6,w+z*.5,z*1.2,'#ffffff');p.text(t,x+s/2-w/2,y+s/2+z*.36,z,true)}});
    p.box(x0,top,W*u,H*u);
  };
  const head=(t,sub)=>{p.page();p.text(t,EDGE,66,24,true);return sub?p.para(sub,EDGE,88,PDF_W-2*EDGE)+6:92};

  picture(head('Your blanket',`${S.w} × ${S.h} squares. Finished size about ${num(W)} × ${num(H)} in (${Math.round(W*2.54)} × ${Math.round(H*2.54)} cm).`));
  if(kinds.size>1)picture(head('Where each square goes','Each number is a square from the list at the end. Read across each row from the left, starting at the top.'),true);

  // yarn, shared out by stitches: round n has 4n clusters
  let y=head(saved.howTo?'Yarn and stitches':'Yarn and finishing',"Yarn shares are for the squares only, estimated from the number of stitches. Joining and border are extra.");
  const use={};let all=0;squares.forEach(sq=>sq.forEach((c,o)=>{const k=S.r-o;use[c]=(use[c]||0)+k;all+=k}));
  const yarns=Object.entries(use).sort((a,b)=>b[1]-a[1]),col=(PDF_W-2*EDGE)/2;
  yarns.forEach(([c,v],i)=>{const x=EDGE+i%2*col,Y=y+Math.floor(i/2)*22,pc=v/all*100;p.rect(x,Y,14,14,c);p.box(x,Y,14,14,.4);p.text(`${nameOf(c)}: ${pc<1?'under 1':'about '+Math.round(pc)}%`,x+22,Y+11)});
  y+=Math.ceil(yarns.length/2)*22+22;
  const wide=PDF_W-2*EDGE,part=(t,...lines)=>{p.text(t,EDGE,y,13,true);y+=18;for(const l of lines)y=p.para(l,EDGE,y,wide)+3;y+=9};
  if(saved.howTo)part('How to make a square (US crochet terms)',
    'Round 1: Chain 4 and slip stitch into a ring. Chain 3, which counts as a double crochet, then 2 double crochet in the ring. Chain 2, then 3 double crochet in the ring; do that 3 times in all. Chain 2 and slip stitch to the top of the first chain 3.',
    ...(S.r>1?['Round 2: In each corner space, work 3 double crochet, chain 2, 3 double crochet. Slip stitch to close the round.']:[]),
    ...(S.r>2?[`Round${S.r>3?'s 3 to '+S.r:' 3'}: Work each corner the same way, and 3 double crochet in every gap between clusters along the sides. Slip stitch to close.`]:[]),
    ...(S.r>1?['To begin a round in the same colour, slip stitch along to the corner space and chain 3 as the first double crochet. To change colour, fasten off and join the new yarn in a corner space.']:[]));
  part('Size check',`Each round should add about ${inches(S.g)} to every side, so a finished square is about ${inches(side)} across.`);
  part('Putting it together',
    S.j?`Lay the squares out by the grid and join them with ${S.jc}, leaving about ${inches(S.j)} between squares.`:'Lay the squares out by the grid and join them edge to edge.',
    ...(S.b?[`Finish with ${plural(S.b,'border round')} in ${S.bc}, about ${inches(edge)} wide in all.`]:[]));

  y=head('The squares','Round 1 is the centre. Tick the box when all of that square are done.');
  let c=0,top=y;
  for(const k of kinds.values()){
    const runs=[];[...k.sq].reverse().forEach((q,i)=>{const l=runs[runs.length-1];if(l&&l.q===q)l.to=i+1;else runs.push({q,from:i+1,to:i+1})});
    const tall=Math.max(48,18+runs.length*13)+14;
    if(y+tall>PDF_H-EDGE){if(c){y=top=head('The squares, continued');c=0}else{c=1;y=top}}
    const x=EDGE+c*(col+8);
    square(k.sq,x,y,48);p.box(x+58,y,10,10);p.text(`Square ${k.no}: make ${k.count}`,x+74,y+9,11,true);
    runs.forEach((r,i)=>p.text(`${r.from===r.to?'Round '+r.from:`Rounds ${r.from} to ${r.to}`}: ${nameOf(r.q)}`,x+58,y+25+i*13,10));
    y+=tall;
  }
  p.pages.forEach((page,i)=>{const t=`Square One, page ${i+1} of ${p.pages.length}`;page.push(`BT /F1 9 Tf .49 .33 .4 rg ${EDGE} 26 Td (${t}) Tj ET`)});
  return new File([pdfBytes(p.pages)],`square-one-${S.w}x${S.h}.pdf`,{type:'application/pdf'});
}
// phones get the share sheet (Save to Files, Print); computers get a download
async function savePDF(){
  const file=blanketPDF();
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
