/* Private course reader. The course file is chosen by the reader and saved only on their device; no course text is in this site. */
(function(){
const TXT='glh-course-text',READ='glh-course-read',LAST='glh-course-last';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const done=()=>{try{return new Set(JSON.parse(get(READ)||'[]'))}catch(e){return new Set()}};
function parse(text){
  const t=text.replace(/\r|\f/g,'').replace(/^.*Course Page \d+[ \t]*$/gm,'');
  const parts=t.split(/^[ \t]*DAY (\d+) OF 100[ \t]*$/m),titles={};
  parts[0].replace(/^Day (\d+) (.+?) \d+[ \t]*$/gm,(m,n,s)=>titles[n]=s);
  const out=[];
  for(let i=1;i<parts.length;i+=2){
    const n=+parts[i],lines=parts[i+1].split('\n').map(x=>x.trim());
    while(lines.length&&!lines[0])lines.shift();
    const title=titles[n]||lines[0]||'Day '+n,plain=s=>s.replace(/\W/g,'');
    let seen='';while(lines.length&&plain(title).startsWith(seen+plain(lines[0]))&&plain(lines[0]))seen+=plain(lines.shift());
    out.push({n,title,lines});
  }
  return out;
}
/* rejoin lines that the PDF wrapped */
function html(lines){
  const blocks=[];let cur='',prev='';
  const flush=()=>{if(cur)blocks.push(cur);cur=''};
  for(const l of lines){
    if(!l){continue}
    const item=/^([•●▪◦\-–✓✔]|\d+[.)])\s/.test(l);
    if(item||(prev&&prev.length<72&&(/[.?!:”"]$/.test(prev)||/^[A-Z]/.test(l))))flush();
    cur+=(cur?' ':'')+l;prev=l;
  }
  flush();
  return blocks.map(b=>b.length<60&&!/[.?!,;]$/.test(b)&&!/^([•●▪◦\-–✓✔]|\d)/.test(b)?`<h3>${esc(b)}</h3>`:`<p>${esc(b)}</p>`).join('');
}
function load(app){
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / Brand course</div><h1>Brand course</h1>
  <p>Choose your course text file. It is saved only on this device and is never uploaded.</p>
  <p><label class="btn">Choose course file<input id="cFile" type="file" accept="text/plain,.txt" hidden></label></p><p id="cMsg" role="alert"></p>`;
  $('cFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=await f.text();
    if(!parse(t).length){$('cMsg').textContent='No "DAY 1 OF 100" chapters found. Choose the course .txt file.';return}
    if(!put(TXT,t)){$('cMsg').textContent='Could not save it on this device. Free some browser storage and try again.';return}
    if(location.hash==='#/course')window.coursePage(app);else location.hash='#/course'};
}
window.coursePage=function(app,num){
  const text=get(TXT),days=text?parse(text):[];
  if(!days.length){load(app);return}
  const read=done(),i=days.findIndex(d=>d.n===+num);
  if(i<0){
    const last=+get(LAST),next=days.find(d=>d.n===last&&!read.has(d.n))||days.find(d=>!read.has(d.n))||days[0];
    const count=days.filter(d=>read.has(d.n)).length,p=Math.round(100*count/days.length);
    let list='';
    for(let s=0;s<days.length;s+=10){const g=days.slice(s,s+10),c=g.filter(d=>read.has(d.n)).length;
      list+=`<details class="cgrp"${g.includes(next)?' open':''}><summary>Days ${g[0].n}–${g[g.length-1].n}<small>${c}/${g.length} read</small></summary>${g.map(d=>`<a href="#/course/${d.n}" class="${read.has(d.n)?'rd':''}"><b>${d.n}</b><span>${esc(d.title)}</span><i aria-label="${read.has(d.n)?'Read':'Not read'}">${read.has(d.n)?'✓':''}</i></a>`).join('')}</details>`}
    app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / Brand course</div><h1>Brand course</h1>
    <section class="prog"><div class="progrow"><b>${p}%</b><span>${count} of ${days.length} chapters read</span></div><div class="bar"><i style="width:${p}%"></i></div></section>
    <p><a class="btn" href="#/course/${next.n}">${count?'Continue':'Start'}: Day ${next.n} →</a></p>${list}
    <p><button class="btn ghost" id="cNew">Replace course file</button></p>`;
    $('cNew').onclick=()=>load(app);
    return;
  }
  const d=days[i];put(LAST,d.n);
  app.innerHTML=`<div class="crumb"><a href="#/">Home</a> / <a href="#/course">Brand course</a> / Day ${d.n}</div>
  <h1>${esc(d.title)}</h1><article class="ctext">${html(d.lines)}</article>
  <p><button class="btn" id="cRead"></button></p>
  <p class="cnav">${i>0?`<a class="btn ghost" href="#/course/${days[i-1].n}">← Day ${days[i-1].n}</a>`:'<span></span>'}${i<days.length-1?`<a class="btn ghost" href="#/course/${days[i+1].n}">Day ${days[i+1].n} →</a>`:''}</p>`;
  const b=$('cRead'),paint=()=>b.textContent=done().has(d.n)?'✓ Read (tap to undo)':'Mark as read';
  paint();b.onclick=()=>{const s=done();s.has(d.n)?s.delete(d.n):s.add(d.n);put(READ,JSON.stringify([...s]));paint()};
};
})();
