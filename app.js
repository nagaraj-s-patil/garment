(function(){
const W=LEARN.weeks,$=id=>document.getElementById(id),app=$('app');
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const lab=w=>w.kind==='guide'?'Guide':'Week '+w.num;
const topics=W.flatMap(w=>w.topics.map(t=>({...t,week:w})));
let done=new Set();try{done=new Set(JSON.parse(localStorage.getItem('glh-done')||'[]'))}catch(e){}
const save=()=>{try{localStorage.setItem('glh-done',JSON.stringify([...done]))}catch(e){}};
const setLast=id=>{try{localStorage.setItem('glh-last',id)}catch(e){}};
const getLast=()=>{try{return localStorage.getItem('glh-last')}catch(e){return null}};
const pct=w=>Math.round(100*w.topics.filter(t=>done.has(t.id)).length/w.topics.length);
let gsmAll=false;
const nPages=topics.reduce((s,t)=>s+t.pages.length,0);
const BIG=new RegExp('(?<![\\w-])(?:'+LEARN.links.map(l=>'('+l.p+')').join('|')+')(?![\\w-])','gi');
function lk(text,tid,seen){
  let out='',last=0,m;BIG.lastIndex=0;
  while((m=BIG.exec(text))){
    let gi=0;for(let i=1;i<m.length;i++)if(m[i]!==undefined){gi=i-1;break}
    const l=LEARN.links[gi],key=l.s+'~'+(l.n||'');
    out+=esc(text.slice(last,m.index));
    if(seen.has(key))out+=esc(m[0]);
    else{seen.add(key);out+=`<a class="plink" href="catalogue/index.html#${l.n?'open='+encodeURIComponent(l.s+'~'+l.n):'sheet='+encodeURIComponent(l.s)}&from=${tid}" title="Open in the style catalogue">${esc(m[0])}</a>`}
    last=m.index+m[0].length;
  }
  return out+esc(text.slice(last));
}
function home(){
  const last=topics.find(t=>t.id===getLast()),weeks=W.filter(w=>w.kind!=='guide'),guides=W.filter(w=>w.kind==='guide');
  const card=w=>`<a class="card" href="#/week/${w.num}"><div class="no">${String(w.num).padStart(2,'0')}</div><div class="eyebrow">${lab(w)}</div><h3>${esc(w.title)}</h3><p>${w.topics.length} lesson${w.topics.length>1?'s':''} · ${w.pages} pages</p><div class="bar"><i style="width:${pct(w)}%"></i></div><div class="meta"><span>${w.topics.filter(t=>done.has(t.id)).length} of ${w.topics.length} revised</span><span>${pct(w)}%</span></div></a>`;
  app.innerHTML=`<section class="hero"><div class="eyebrow">Your internship notes, ready to revise</div>
  <h1>Learn the garment industry, step by step.</h1>
  <p>Your weekly notes and guides, split into short lessons. Read the notes, look at the original pages, and tick each lesson when you have revised it. Gold underlined words open that product in the catalogue.</p>
  ${last?`<a class="btn" href="#/lesson/${last.id}">Continue: ${esc(last.title)}</a>`:`<a class="btn" href="#/lesson/1-1">Start with Week 1</a>`}</section>
  <div class="stats"><div class="stat"><b>${W.length}</b><span>Parts</span></div><div class="stat"><b>${topics.length}</b><span>Lessons</span></div><div class="stat"><b>${nPages}</b><span>Original pages</span></div><div class="stat"><b>${Math.round(100*done.size/topics.length)}%</b><span>Revised so far</span></div></div>
  <h2 class="sec">What do you want to do?</h2>
  <div class="grid big3">
    <a class="card tile" href="${last?'#/lesson/'+last.id:'#/lesson/1-1'}"><span class="ico">📖</span><h3>Read my lessons</h3><p>Tap here to open your notes. Each lesson is short and easy to read.</p><span class="btn">Tap to read →</span></a>
    <a class="card tile" href="catalogue/index.html"><span class="ico">👕</span><h3>See garment styles</h3><p>Tap here to see photos and details of T-shirts, polos, hoodies and more.</p><span class="btn">Tap to see →</span></a>
    <a class="card tile" href="#/docs"><span class="ico">📑</span><h3>Open 3 PDFs together</h3><p>Tap here to see the Price Catalogue, L Size guide and Knitted Fabric GSM Reference at once.</p><span class="btn">Tap to open →</span></a>
    <a class="card tile" href="#/fabrics"><span class="ico">🧵</span><h3>Fabric inventory</h3><p>Tap here to see every fabric we keep, with GSM, type and use, in a table.</p><span class="btn">Tap to open →</span></a>
    <a class="card tile" href="#/library"><span class="ico">📁</span><h3>My own files</h3><p>Tap here to keep your own PDFs and pictures, and copy them to share.</p><span class="btn">Tap to open →</span></a>
  </div>
  <h2 class="sec">Weekly notes</h2><div class="grid">${weeks.map(card).join('')}</div>
  <h2 class="sec">Guides &amp; reference</h2><div class="grid">${guides.map(card).join('')}</div>`;
}
function week(n){
  const w=W.find(x=>x.num==n);if(!w)return home();
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / ${lab(w)} ${w.kind==='guide'?'':''}</div><div class="week-head"><div class="eyebrow">${lab(w)} · ${w.pages} pages</div><h1>${esc(w.title)}</h1></div>
  <ol class="topics">${w.topics.map((t,i)=>`<li><a class="topic" href="#/lesson/${t.id}"><span class="n">${i+1}</span><span class="t"><b>${esc(t.title)}</b><small>${t.from_==t.to?'Page '+t.from_:'Pages '+t.from_+'–'+t.to}</small></span><span class="tick ${done.has(t.id)?'on':''}">✓</span></a></li>`).join('')}</ol>`;
}
function notes(t){
  const seen=new Set();
  return t.pages.map(p=>{
    let h='',i=0,b=p.blocks;const L=s=>lk(s,t.id,seen);
    while(i<b.length){
      const [k,v]=b[i];
      if(k==='h'){h+=`<h3>${esc(v)}</h3>`;i++}
      else if(k==='lab'){h+=`<div class="lab">${esc(v)}</div>`;i++}
      else if(k==='p'){h+=`<p>${L(v)}</p>`;i++}
      else if(k==='note'){h+=`<div class="note">${esc(v)}</div>`;i++}
      else if(k==='img'){let s='<div class="imgrow">';while(i<b.length&&b[i][0]==='img'){s+=`<a style="width:${b[i][2]||34}%" href="${b[i][1]}" target="_blank" rel="noopener"><img loading="lazy" src="${b[i][1]}" alt="Photo: ${esc(t.title)}"></a>`;i++}h+=s+'</div>'}
      else if(k==='ol'){let s='<ol class="steps">';while(i<b.length&&b[i][0]==='ol'){s+=`<li>${L(b[i][1])}</li>`;i++}h+=s+'</ol>'}
      else if(k==='li'||k==='li2'){let s='<ul>';while(i<b.length&&(b[i][0]==='li'||b[i][0]==='li2')){s+=`<li class="${b[i][0]==='li2'?'sub':''}">${L(b[i][1])}</li>`;i++}h+=s+'</ul>'}
      else{let s='<div class="tblwrap"><table>';while(i<b.length&&b[i][0]==='tr'){const low=b[i][2]==='low';if(low&&t.gsmFilter&&!gsmAll){i++;continue}s+=`<tr class="${low?'low':''}">`+b[i][1].map(c=>`<td>${L(c)}</td>`).join('')+'</tr>';i++}h+=s+'</table></div>'}
    }
    const hasT=b.some(x=>x[0]==='tr')&&t.week.kind!=='guide';
    return `<section class="page"><div class="plabel">Page ${p.n}</div>${h||'<p class="empty">This page is a picture or infographic. Open “Original pages” to see it.</p>'}${hasT?'<p class="empty">This page has a table. If it looks broken here, open “Original pages” for the exact table.</p>':''}</section>`;
  }).join('');
}
function pagesView(t){return `<div class="imgs">${t.pages.map(p=>`<figure><a href="${p.img}" target="_blank" rel="noopener"><img loading="lazy" src="${p.img}" alt="Original page ${p.n} of ${esc(t.week.title)}"></a><figcaption>${lab(t.week)} · page ${p.n} · tap to open full size</figcaption></figure>`).join('')}</div>`}
function lesson(id){
  const k=topics.findIndex(t=>t.id===id);if(k<0)return home();
  const t=topics[k],prev=topics[k-1],next=topics[k+1];setLast(id);
  app.innerHTML=`<div class="lesson"><div class="crumb"><a href="#/">Home</a> / <a href="#/week/${t.week.num}">${lab(t.week)}</a> / Lesson ${t.id.split('-')[1]}</div>
  <div class="eyebrow">${lab(t.week)} · ${esc(t.week.title)}</div><h1>${esc(t.title)}</h1>
  ${t.related?`<div class="related">${t.related.map(r=>`<a href="${r[1]}">↗ ${esc(r[0])}</a>`).join('')}</div>`:''}
  <div class="tabs"><button data-v="n" aria-pressed="true">Notes</button><button data-v="p" aria-pressed="false">Original pages</button><button id="mark" style="margin-left:auto"></button></div>
  ${t.gsmFilter?'<div class="gsmbar"><span>Our factory range: <b>180 GSM and above</b>. Lighter fabrics are hidden because we do not make them.</span><button id="gsmT" class="btn ghost"></button></div>':''}<div id="hint" class="hint"></div><div id="body">${notes(t)}</div>
  <div class="nav2">${prev?`<a class="btn ghost" href="#/lesson/${prev.id}">← ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn" href="#/lesson/${next.id}">${esc(next.title)} →</a>`:`<a class="btn ghost" href="#/">Back to home</a>`}</div></div>`;
  const hint=()=>{$('hint').textContent=app.querySelector('#body .plink')?'Tip: gold underlined words open that product in the style catalogue.':''};hint();
  if(t.gsmFilter){const gb=$('gsmT'),pg=()=>{gb.textContent=gsmAll?'Hide below 180 GSM':'Show all GSM (reference)'};pg();gb.onclick=()=>{gsmAll=!gsmAll;pg();$('body').innerHTML=notes(t)}}
  const mk=$('mark'),paint=()=>{mk.textContent=done.has(id)?'✓ Revised':'Mark as revised';mk.className=done.has(id)?'btn done':'btn ghost'};paint();
  mk.onclick=()=>{done.has(id)?done.delete(id):done.add(id);save();paint()};
  app.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b)return;
    app.querySelectorAll('.tabs button[data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    $('body').innerHTML=b.dataset.v==='n'?notes(t):pagesView(t);hint();if(b.dataset.v==='p')$('hint').textContent=''});
}
function search(q){
  q=decodeURIComponent(q).trim();const ql=q.toLowerCase();let hits=[];
  if(ql.length>1)topics.forEach(t=>{let c=0,snip='';t.pages.forEach(p=>p.blocks.forEach(([k,v])=>{if(k==='img')return;const s=k==='tr'?v.join(' · '):v;if(s.toLowerCase().includes(ql)){c++;if(!snip)snip=s}}));if(c||t.title.toLowerCase().includes(ql))hits.push({t,c,snip})});
  const hl=s=>{const i=s.toLowerCase().indexOf(ql);if(i<0)return esc(s.slice(0,140));const a=Math.max(0,i-50);return (a?'…':'')+esc(s.slice(a,i))+'<mark>'+esc(s.slice(i,i+ql.length))+'</mark>'+esc(s.slice(i+ql.length,i+ql.length+90))+'…'};
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / Search</div><h1 style="font-size:38px;margin-bottom:18px">Search: “${esc(q)}”</h1>${hits.length?hits.map(h=>`<a class="hit" href="#/lesson/${h.t.id}"><small>${lab(h.t.week)} · ${h.c} match${h.c==1?'':'es'}</small><b>${esc(h.t.title)}</b><p>${hl(h.snip)}</p></a>`).join(''):`<p class="empty">${ql.length>1?'Nothing found. Try a shorter or different word.':'Type at least 2 letters.'}</p>`}`;
}
/* ================= MY LIBRARY: add PDFs / photos, copy pages, keep a copy in a folder + Excel list ================= */
const PDFJS_BASE=new URL('lib/pdfjs/',document.baseURI).href;
let pdfjs=null,JSZ=null,tt;
function toast(m){let t=$('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}t.textContent=m;t.style.display='block';clearTimeout(tt);tt=setTimeout(()=>t.style.display='none',3800)}
const loadJSZip=()=>JSZ?Promise.resolve(JSZ):new Promise((res,rej)=>{if(window.JSZip)return res(JSZ=window.JSZip);const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';s.onload=()=>res(JSZ=window.JSZip);s.onerror=()=>rej(new Error('Could not load the Excel tool (internet is needed once)'));document.head.appendChild(s)});
async function getPdfjs(){
  if(pdfjs)return pdfjs;
  try{const m=await import(PDFJS_BASE+'pdf.min.mjs');const code=await (await fetch(PDFJS_BASE+'pdf.worker.min.mjs')).text();
    m.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));return pdfjs=m}
  catch(e){throw new Error('Could not load the PDF reader (internet is needed to open PDF pages)')}
}
/* --- storage in the browser (IndexedDB) --- */
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('glh-library',1);r.onupgradeneeded=()=>{r.result.createObjectStore('files',{keyPath:'id'});r.result.createObjectStore('meta')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const rq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const store=async(n,m='readonly')=>(await idb()).transaction(n,m).objectStore(n);
const dbAll=async()=>(await rq((await store('files')).getAll())).sort((a,b)=>b.added.localeCompare(a.added));
const dbPut=async x=>rq((await store('files','readwrite')).put(x));
const dbDel=async id=>rq((await store('files','readwrite')).delete(id));
const metaGet=async k=>rq((await store('meta')).get(k));
const metaSet=async(k,v)=>rq((await store('meta','readwrite')).put(v,k));
/* --- folder + Excel list --- */
async function folder(ask){
  let h;try{h=await metaGet('dir')}catch(e){}
  if(!h||!h.queryPermission)return null;
  let p=await h.queryPermission({mode:'readwrite'});
  if(p!=='granted'&&ask)p=await h.requestPermission({mode:'readwrite'});
  return p==='granted'?h:null;
}
async function uniqueName(dir,name,size){const m=name.match(/^(.*?)(\.[^.]*)?$/),base=m[1],ext=m[2]||'';let n=name,k=1;
  for(;;){try{const f=await (await dir.getFileHandle(n)).getFile();if(f.size===size)return{name:n,exists:true};n=`${base} (${++k})${ext}`}catch(e){return{name:n,exists:false}}}}
async function saveToFolder(dir,item){
  const sub=item.kind==='pdf'?'PDF':'Photos',d=await dir.getDirectoryHandle(sub,{create:true}),u=await uniqueName(d,item.name,item.size);
  if(!u.exists){const w=await (await d.getFileHandle(u.name,{create:true})).createWritable();await w.write(item.blob);await w.close()}
  item.saved=sub+'/'+u.name;await dbPut(item);
}
const xe=s=>String(s==null?'':s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
async function buildXlsx(items){
  const Z=await loadJSZip(),z=new Z(),colL=i=>String.fromCharCode(65+i);
  const rows=[['No','Name','Type','Category','Note','Pages','Size (KB)','Added','Saved file (inside the folder)'],...items.map((x,i)=>[i+1,x.name,x.kind==='pdf'?'PDF':'Photo',x.category||'',x.note||'',x.pages||'',Math.max(1,Math.round(x.size/1024)),x.added.slice(0,10),x.saved||''])];
  const sd=rows.map((r,ri)=>`<row r="${ri+1}">`+r.map((v,ci)=>{const ref=colL(ci)+(ri+1),s=ri?0:1;return typeof v==='number'?`<c r="${ref}" s="${s}"><v>${v}</v></c>`:`<c r="${ref}" s="${s}" t="inlineStr"><is><t>${xe(v)}</t></is></c>`}).join('')+'</row>').join('');
  const W=[6,34,8,16,34,8,10,12,38],M='http://schemas.openxmlformats.org/',NS=M+'spreadsheetml/2006/main',R=M+'officeDocument/2006/relationships';
  z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  z.file('_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  z.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="Library" sheetId="1" r:id="rId1"/></sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE9D9B0"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  z.file('xl/worksheets/sheet1.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${sd}</sheetData><autoFilter ref="A1:I${rows.length}"/></worksheet>`);
  return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
async function syncFolder(ask){
  const dir=await folder(ask);if(!dir)return false;
  const items=await dbAll();for(const it of items){if(!it.saved)await saveToFolder(dir,it)}
  const all=await dbAll(),w=await (await dir.getFileHandle('Library_Index.xlsx',{create:true})).createWritable();await w.write(await buildXlsx(all));await w.close();return dir.name||true;
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
/* --- copy helpers --- */
const canvasPng=c=>new Promise(r=>c.toBlob(r,'image/png'));
async function toPng(blob){if(blob.type==='image/png')return blob;const b=await createImageBitmap(blob),c=document.createElement('canvas');c.width=b.width;c.height=b.height;c.getContext('2d').drawImage(b,0,0);return canvasPng(c)}
async function copyImage(png,name){
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);toast('Copied. Now paste it where you need it.')}
  catch(e){download(png,(name||'image')+'.png');toast('Your browser blocked copying, so the picture was saved to Downloads instead.')}
}
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Text copied. Now paste it where you need it.')}catch(e){toast('Your browser blocked copying text.')}}
/* --- add files --- */
async function addFiles(files,cat,note){
  const have=await dbAll();let added=0,skipped=0,bad=0;
  for(const f of files){
    const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name),img=f.type.startsWith('image/');
    if(!pdf&&!img){bad++;continue}
    if(have.some(x=>x.name===f.name&&x.size===f.size)){skipped++;continue}
    let pages=null;if(pdf){try{const L=await getPdfjs(),d=await L.getDocument({data:await f.arrayBuffer()}).promise;pages=d.numPages}catch(e){}}
    await dbPut({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:f.name,kind:pdf?'pdf':'img',mime:f.type,size:f.size,category:cat||'',note:note||'',added:new Date().toISOString(),pages,blob:f,saved:null});added++;
  }
  let msg=`${added} file${added==1?'':'s'} added.`+(skipped?` ${skipped} already in the library.`:'')+(bad?` ${bad} skipped (only PDF and photos).`:'');

  toast(msg);
}
/* --- PDF page viewer --- */
async function viewPdf(item){
  const dlg=$('pdfDlg')||document.body.appendChild(Object.assign(document.createElement('dialog'),{id:'pdfDlg',className:'pdfdlg'}));
  dlg.innerHTML=`<div class="pdfhead"><b>${esc(item.name)}</b><span id="pdfInfo">Opening…</span><button class="btn ghost" id="pdfClose">Close</button></div><div id="pdfPages" class="pdfpages"></div>`;
  dlg.showModal();$('pdfClose').onclick=()=>dlg.close();
  let L,doc;try{L=await getPdfjs();doc=await L.getDocument({data:await item.blob.arrayBuffer()}).promise}catch(e){$('pdfInfo').textContent=e.message;return}
  $('pdfInfo').textContent=`${doc.numPages} page${doc.numPages==1?'':'s'}. Use the buttons under each page to copy it.`;
  const box=$('pdfPages'),io=new IntersectionObserver(es=>es.forEach(async en=>{
    if(!en.isIntersecting)return;const el=en.target;io.unobserve(el);const n=+el.dataset.n,pg=await doc.getPage(n),vp=pg.getViewport({scale:1.7}),c=el.querySelector('canvas');
    c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),canvas:c,viewport:vp}).promise;el._pg=pg;el.classList.add('ready');
  }),{root:dlg,rootMargin:'400px'});
  for(let n=1;n<=doc.numPages;n++){const d=document.createElement('div');d.className='pgbox';d.dataset.n=n;
    d.innerHTML=`<div class="pgtools"><span>Page ${n}</span><button class="btn ghost" data-a="img">Copy page as picture</button><button class="btn ghost" data-a="txt">Copy page text</button><button class="btn ghost" data-a="save">Save picture</button></div><canvas></canvas>`;box.appendChild(d);io.observe(d)}
  box.onclick=async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const el=b.closest('.pgbox'),c=el.querySelector('canvas');
    if(!el.classList.contains('ready')){toast('This page is still loading. Try again in a second.');return}
    const base=item.name.replace(/\.pdf$/i,'')+'-page-'+el.dataset.n;
    if(b.dataset.a==='img')copyImage(await canvasPng(c),base);
    else if(b.dataset.a==='save')download(await canvasPng(c),base+'.png');
    else{const tc=await el._pg.getTextContent();const t=tc.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('').replace(/[ \t]+\n/g,'\n').trim();t?copyText(t):toast('This page has no text (it is a picture).')}};
}
/* --- library page --- */
async function library(){
  let items=[],dirName=null;
  try{items=await dbAll()}catch(e){app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / My files</div><h1>My files</h1><p style="max-width:60ch">This page cannot save files in your browser right now. This usually happens in a Private or Incognito window. Please open the website in a normal window and try again.</p><a class="btn" href="#/">← Back to Home</a>`;return}
  const cats=[...new Set(['Measurement','Fabric','Printing','Notes','Other',...items.map(x=>x.category).filter(Boolean)])];
  const supports='showDirectoryPicker' in window;
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / My files</div>
  <div class="eyebrow">Your own files</div><h1 style="font-size:clamp(30px,5vw,52px);margin:6px 0 10px">📁 My files</h1>
  <p style="color:var(--mute);max-width:64ch;margin:0 0 20px">Add your PDFs and photos here. Click to copy a photo or a PDF page and paste it anywhere. Your files are saved in this browser on this device.</p>
  <div class="libbox" id="drop"><div class="libadd"><label class="btn" for="libFiles">+ Add PDFs or photos</label><input id="libFiles" type="file" accept="application/pdf,image/*" multiple hidden>
    <input id="libCat" list="catl" placeholder="Category (optional)"><datalist id="catl">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist><input id="libNote" placeholder="Note (optional)"></div>
    <div class="libhint">You can also drag files here.</div></div>
  <div class="libstore"><div><b>Saved in this browser</b></div>
    <div class="acts"><button class="btn ghost" id="bXlsx">Download Excel list</button></div></div>
  <div class="libtools"><input id="libQ" type="search" placeholder="Search library…" aria-label="Search library"><select id="libF"><option value="">All categories</option>${cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select><span id="libCount" class="empty"></span></div>
  <div id="libGrid" class="libgrid"></div>`;
  const draw=()=>{const q=$('libQ').value.trim().toLowerCase(),f=$('libF').value,L=items.filter(x=>(!f||x.category===f)&&(!q||(x.name+' '+x.note+' '+x.category).toLowerCase().includes(q)));
    $('libCount').textContent=`${L.length} of ${items.length} file${items.length==1?'':'s'}`;
    $('libGrid').innerHTML=L.length?L.map(x=>`<div class="libcard" data-id="${x.id}"><div class="libthumb">${x.kind==='img'?`<img alt="${esc(x.name)}" src="${x._u||(x._u=URL.createObjectURL(x.blob))}">`:`<div class="pdfico">PDF${x.pages?`<small>${x.pages} pages</small>`:''}</div>`}</div>
      <div class="libinfo"><b title="${esc(x.name)}">${esc(x.name)}</b><small>${x.category?esc(x.category)+' · ':''}${Math.max(1,Math.round(x.size/1024))} KB${x.saved?' · saved in folder':''}</small>${x.note?`<p>${esc(x.note)}</p>`:''}</div>
      <div class="libbtns">${x.kind==='img'?'<button class="btn" data-a="copy">Copy picture</button>':'<button class="btn" data-a="view">Open pages &amp; copy</button>'}<button class="btn ghost" data-a="dl">Download</button><button class="btn ghost" data-a="del">Delete</button></div></div>`).join(''):`<p class="empty">${items.length?'Nothing matches.':'Your library is empty. Add your first PDF or photo above.'}</p>`};
  draw();
  const run=async fs=>{await addFiles([...fs],$('libCat').value.trim(),$('libNote').value.trim());items=await dbAll();draw()};
  $('libFiles').onchange=e=>{run(e.target.files);e.target.value=''};
  const dz=$('drop');['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove('over')}));dz.addEventListener('drop',e=>run(e.dataTransfer.files));
  $('libQ').oninput=draw;$('libF').onchange=draw;
  $('libGrid').onclick=async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=b.closest('.libcard').dataset.id,x=items.find(i=>i.id===id);
    if(b.dataset.a==='copy')copyImage(await toPng(x.blob),x.name.replace(/\.[^.]+$/,''));
    else if(b.dataset.a==='view')viewPdf(x);
    else if(b.dataset.a==='dl')download(x.blob,x.name);
    else if(b.dataset.a==='del'&&confirm(`Delete "${x.name}" from the library?`)){await dbDel(id);items=await dbAll();draw();try{await syncFolder(false)}catch(er){}}};
  if(supports){
  }
  $('bXlsx').onclick=async()=>{try{download(await buildXlsx(await dbAll()),'Library_Index.xlsx')}catch(e){toast(e.message)}};
}

/* ================= 2 PDFs SIDE BY SIDE ================= */
const DOCS=[
 {file:'docs/price-catalogue-2026.pdf',title:'Price Catalogue 2026',note:'Fabrics, GSM, prices and size charts'},
 {file:'docs/l-size-compact.pdf',title:'L Size Guide (3 pages)',note:"Men's L size measurements, grouped by style"},
 {file:'docs/knitted-fabric-gsm-reference.pdf',title:'Knitted Fabric GSM Reference',note:'Yarn count, fabric and GSM chart (from your Week 8 guide)'},
 {file:'docs/l-size-full-detail.pdf',title:'L Size – full detail (23 pages)',note:'Old long version, one style per page'}
];
function docsPage(){
  app.classList.add('wide');
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / 3 PDFs together</div>
  <h1 style="font-size:clamp(28px,4.5vw,46px);margin:6px 0 8px">📑 3 PDFs together</h1>
  <p style="color:var(--mute);max-width:70ch;margin:0 0 18px">Box 1 shows the Price Catalogue, box 2 the L Size Guide, box 3 the Knitted Fabric GSM Reference. Use the list at the top of any box to show a different PDF. Scroll inside a box to read. On a phone the boxes sit one under the other.</p>
  <div class="duo"><div class="pane" id="paneA"></div><div class="pane" id="paneB"></div><div class="pane" id="paneC"></div></div>`;
  docPane($('paneA'),0);docPane($('paneB'),1);docPane($('paneC'),2);
}
function docPane(root,start){
  let doc=null,zoom=1,token=0,io=null;
  root.innerHTML=`<div class="phead"><select class="psel" aria-label="Choose PDF">${DOCS.map((d,i)=>`<option value="${i}" ${i===start?'selected':''}>${esc(d.title)}</option>`).join('')}</select>
    <div class="ptools"><button class="btn ghost" data-z="-" title="Smaller">－</button><button class="btn ghost" data-z="+" title="Bigger">＋</button><span class="pinfo">Loading…</span><a class="btn ghost" target="_blank" rel="noopener" data-open>Open full screen</a></div></div>
    <div class="pnote"></div><div class="pbody"></div>`;
  const sel=root.querySelector('.psel'),body=root.querySelector('.pbody'),info=root.querySelector('.pinfo'),note=root.querySelector('.pnote'),open=root.querySelector('[data-open]');
  async function load(){
    const my=++token,d=DOCS[+sel.value];open.href=d.file;note.textContent=d.note;body.innerHTML='';info.textContent='Loading…';
    if(io)io.disconnect();
    try{const L=await getPdfjs();doc=await L.getDocument({url:d.file}).promise}catch(e){if(my!==token)return;info.textContent='';body.innerHTML=`<div class="perr"><b>This PDF could not open here.</b><br>Tap “Open full screen” above to read it in a new tab.</div>`;return}
    if(my!==token)return;draw(my);
  }
  async function draw(my){
    if(io)io.disconnect();body.innerHTML='';
    info.textContent=`${doc.numPages} pages`;
    const first=await doc.getPage(1),v1=first.getViewport({scale:1}),w=Math.max(200,(body.clientWidth-16)*zoom),ratio=v1.height/v1.width;
    io=new IntersectionObserver(es=>es.forEach(async en=>{
      if(!en.isIntersecting)return;const el=en.target;io.unobserve(el);
      const pg=await doc.getPage(+el.dataset.n);if(my!==token)return;
      const dpr=Math.min(window.devicePixelRatio||1,2),vp=pg.getViewport({scale:w*dpr/pg.getViewport({scale:1}).width}),c=el.querySelector('canvas');
      c.width=vp.width;c.height=vp.height;c.style.width=w+'px';c.style.height=(vp.height/dpr)+'px';
      await pg.render({canvasContext:c.getContext('2d'),canvas:c,viewport:vp}).promise;el.classList.add('ready');
    }),{root:body,rootMargin:'600px'});
    for(let n=1;n<=doc.numPages;n++){const p=document.createElement('div');p.className='ppg';p.dataset.n=n;p.style.width=w+'px';p.style.height=(w*ratio)+'px';
      p.innerHTML=`<canvas></canvas><span class="pnum">${n}</span>`;body.appendChild(p);io.observe(p)}
  }
  sel.onchange=()=>{body.scrollTop=0;load()};
  root.querySelector('.ptools').onclick=e=>{const b=e.target.closest('[data-z]');if(!b||!doc)return;
    zoom=Math.min(2.5,Math.max(.6,zoom+(b.dataset.z==='+'?.25:-.25)));draw(token)};
  load();
}

/* ================= FABRIC INVENTORY (reads data/Fabric_Inventory.xlsx) ================= */
let _xl=null;
function getXlsx(){return _xl||(_xl=new Promise((res,rej)=>{if(window.XLSX)return res(window.XLSX);const s=document.createElement('script');s.src=new URL('lib/xlsx.mini.min.js',document.baseURI).href;s.onload=()=>res(window.XLSX);s.onerror=()=>rej(new Error('lib'));document.head.appendChild(s)}))}
function fabGsm(v){return String(v==null?'':v).trim().replace(/(\d)\s*(?:-|–|to)\s*(?=\d)/gi,'$1–')}
function fabStatusCls(s){s=String(s).toLowerCase();return /out|no stock|sold/.test(s)?'bad':/low|limited|few/.test(s)?'mid':s?'ok':''}
/* Screen lock only: the Excel file itself stays public. */
const FAB_HASH='e9fb29b25c21a5b9bea3f2d021424e1bbef07f18443b1d25ccfa6cd10a5e6039';
const fabUnlocked=()=>{try{return sessionStorage.getItem('glh-fab')===FAB_HASH}catch(e){return false}};
const fabRemember=v=>{try{v?sessionStorage.setItem('glh-fab',v):sessionStorage.removeItem('glh-fab')}catch(e){}};
async function fabSha(t){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function fabLockScreen(){
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / Fabric inventory</div>
  <form id="fabL" class="lockcard"><div class="lockico" aria-hidden="true">🔒</div><h1>Fabric inventory</h1><p>Enter the password to view this page.</p>
  <label for="fabP">Password</label><div class="lockrow"><input id="fabP" type="password" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="current-password" required><button type="button" id="fabEye" aria-pressed="false">Show</button></div>
  <div id="fabE" class="lockerr" role="alert"></div><button class="btn">Unlock</button></form>`;
  const p=$('fabP');p.focus();
  $('fabEye').onclick=()=>{const show=p.type==='password';p.type=show?'text':'password';$('fabEye').textContent=show?'Hide':'Show';$('fabEye').setAttribute('aria-pressed',show)};
  p.oninput=()=>$('fabE').textContent='';
  $('fabL').onsubmit=async e=>{e.preventDefault();
    if(await fabSha(p.value.trim().toLowerCase())===FAB_HASH){fabRemember(FAB_HASH);fabUnlockedNow=true;if(location.hash.startsWith('#/fabrics'))fabricsPage()}
    else{$('fabE').textContent='Incorrect password. Please try again.';p.select()}};
}
let fabUnlockedNow=false;
async function fabricsPage(){
  if(!fabUnlockedNow&&!fabUnlocked()){app.classList.remove('wide');fabLockScreen();return}
  app.classList.add('wide');
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / Fabric inventory</div>
  <h1 style="font-size:clamp(28px,4.5vw,46px);margin:6px 0 8px">🧵 Fabric inventory</h1>
  <p style="color:var(--mute);max-width:70ch;margin:0 0 16px">All the knitted fabrics we keep, with composition, knitting type, GSM and use. Type in the search box, or pick a type, to find a fabric quickly.</p>
  <p><button id="fabOut" class="btn ghost">🔒 Lock page</button></p>
  <div id="fabBox"><p>Loading fabric list…</p></div>`;
  $('fabOut').onclick=()=>{fabUnlockedNow=false;fabRemember('');app.classList.remove('wide');fabLockScreen()};
  const box=$('fabBox');let rows=[];
  try{
    const X=await getXlsx();
    const r=await fetch('data/Fabric_Inventory.xlsx?v='+Date.now());if(!r.ok)throw new Error('http '+r.status);
    const wb=X.read(await r.arrayBuffer(),{type:'array'});
    const ws=wb.Sheets['Fabric Details']||wb.Sheets[wb.SheetNames[0]];
    const grid=X.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
    const hi=grid.findIndex(g=>String(g[0]).trim().toLowerCase()==='fabric id');
    if(hi<0)throw new Error('header');
    rows=grid.slice(hi+1).map(g=>({id:String(g[0]).trim(),name:String(g[1]).trim(),type:String(g[2]).trim(),gsm:fabGsm(g[3]),note:String(g[4]).trim(),status:String(g[5]).trim()})).filter(x=>x.name||x.type||x.gsm||x.note||x.status);
  }catch(e){box.innerHTML=`<div class="perr"><b>The fabric list could not load.</b><br>Please refresh the page. If it still fails, check your internet connection.</div>`;return}
  if(!rows.length){box.innerHTML='<div class="perr"><b>No fabrics in the list yet.</b></div>';return}
  const uniq=k=>[...new Set(rows.map(r=>r[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  box.innerHTML=`<div class="fabtools"><input id="fabQ" type="search" placeholder="Search fabric, type, GSM or use…" aria-label="Search fabrics">
    <select id="fabT" aria-label="Knitting type"><option value="">All knitting types</option>${uniq('type').map(t=>`<option>${esc(t)}</option>`).join('')}</select>
    <select id="fabS" aria-label="Status"><option value="">All stock</option>${uniq('status').map(t=>`<option>${esc(t)}</option>`).join('')}</select>
    <span id="fabN" class="pinfo"></span></div>
    <p class="pinfo">On a phone, swipe the table sideways to see Note and Stock.</p>
    <div class="fabwrap"><table class="fabtbl"><thead><tr><th>ID</th><th>Fabric / Composition</th><th>Knitting type</th><th>GSM</th><th>Note</th><th>Stock</th></tr></thead><tbody id="fabB"></tbody></table></div>`;
  const draw=()=>{
    const q=$('fabQ').value.trim().toLowerCase(),t=$('fabT').value,s=$('fabS').value;
    const list=rows.filter(r=>(!t||r.type===t)&&(!s||r.status===s)&&(!q||[r.id,r.name,r.type,r.gsm,r.note,r.status].join(' ').toLowerCase().includes(q)));
    $('fabN').textContent=list.length+' of '+rows.length+' fabrics';
    $('fabB').innerHTML=list.length?list.map(r=>`<tr><td data-l="ID">${esc(r.id)}</td><td data-l="Fabric" class="fn">${esc(r.name)}</td><td data-l="Knitting type">${esc(r.type)}</td><td data-l="GSM" class="fg">${esc(r.gsm)}</td><td data-l="Note" class="fu">${esc(r.note)}</td><td data-l="Stock"><span class="fst ${fabStatusCls(r.status)}">${esc(r.status||'–')}</span></td></tr>`).join(''):'<tr><td colspan="6" style="text-align:center;padding:24px">Nothing matches. Clear the search or the filters.</td></tr>';
  };
  ['fabQ','fabT','fabS'].forEach(i=>$(i).addEventListener('input',draw));draw();
}
function route(){
  const h=location.hash.replace(/^#\/?/,'').split('/');window.scrollTo(0,0);app.classList.remove('wide');const isLib=h[0]==='library';
  if(h[0]==='week')week(h[1]);else if(h[0]==='lesson')lesson(h[1]);else if(h[0]==='search')search(h.slice(1).join('/'));else if(isLib)library();else if(h[0]==='docs')docsPage();else if(h[0]==='fabrics')fabricsPage();else home();
}
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.value.trim())location.hash='#/search/'+encodeURIComponent(e.target.value.trim())});
window.addEventListener('hashchange',route);route();
})();
