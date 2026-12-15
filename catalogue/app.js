const DB_SHEETS = ["T-shirt Styles", "Polo Styles", "Sweatshirt Styles", "Hoodie Styles", "Joggers & Shorts", "Colour Patterns", "Printing Techniques", "Embroidery", "Neck & Collar", "Sleeve Styles", "Fit & Shape", "Fabric & GSM", "Pockets & Construction", "Labels & Accessories", "Washing & Finishing", "Print Designs"];
const HEADERS = [
  "Category","Subcategory","Product / Style Name","Design Name","Key Features",
  "Detailed Description","Fabric Type","GSM Range","Colour Options","Design Variations",
  "Manufacturing / Construction Details","Real Product Photo","Direct Image URL",
  "Source Website URL","Additional Notes"
];
const $ = id => document.getElementById(id);
let allRows = [];
let filteredRows = [];
let currentIndex = 0;
let workbookName = "included workbook";
let wbBuffer = null;      // bytes of the workbook currently loaded (kept in sync with edits)
let fileHandle = null;    // set when the user connects the .xlsx so we can write back to it
let writeChain = Promise.resolve();
const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const FS_API = typeof window.showOpenFilePicker === "function";
let cart = {};
let priceOverrides = {};
try { cart = JSON.parse(localStorage.getItem("garmentCart") || "{}"); } catch(e) { cart = {}; }
try { priceOverrides = JSON.parse(localStorage.getItem("garmentPriceOverrides") || "{}"); } catch(e) { priceOverrides = {}; }
let photoOverrides = {};
try { photoOverrides = JSON.parse(localStorage.getItem("garmentPhotoOverrides") || "{}"); } catch(e) { photoOverrides = {}; }

function clean(v){ return v === undefined || v === null ? "" : String(v).trim(); }
function normaliseRow(headers, values){
  const obj = {};
  headers.forEach((h,i) => obj[clean(h)] = values[i] ?? "");
  return obj;
}
function rowsFromWorkbook(wb){
  const records = [];
  DB_SHEETS.forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    if(!ws) return;
    const matrix = XLSX.utils.sheet_to_json(ws,{header:1,defval:""});
    if(matrix.length < 2) return;
    const headers = matrix[0].map(clean);
    const range = XLSX.utils.decode_range(ws["!ref"]);
    const urlIdx = headers.indexOf("Direct Image URL");
    const urlCol = urlIdx >= 0 ? XLSX.utils.encode_col(range.s.c + urlIdx) : "";
    matrix.slice(1).forEach((values, i) => {
      if(!values.some(v => clean(v))) return;
      const obj = normaliseRow(headers,values);
      obj.__sheet = sheetName;
      obj.__row = range.s.r + 2 + i;   // 1-based Excel row number
      obj.__urlCol = urlCol;
      if(!obj["Product / Style Name"] && !obj["Design Name"]) return;
      records.push(obj);
    });
  });
  return records;
}
function populateSheets(wb){
  const select = $("sheetSelect");
  select.innerHTML = '<option value="All">All worksheets</option>';
  DB_SHEETS.forEach(n => {
    if(wb.Sheets[n]) select.add(new Option(n,n));
  });
}
function rebuild(){
  const sheet = $("sheetSelect").value;
  const query = $("searchInput").value.toLowerCase().trim();
  const sub = $("subcategorySelect").value;
  filteredRows = allRows.filter(r => {
    const matchesSheet = sheet === "All" || r.__sheet === sheet;
    const matchesSub = !sub || clean(r["Subcategory"]) === sub;
    const haystack = Object.values(r).join(" ").toLowerCase();
    return matchesSheet && matchesSub && (!query || haystack.includes(query));
  });
  currentIndex = 0;
  render();
}
function refreshSubcategories(){
  const sheet = $("sheetSelect").value;
  const current = $("subcategorySelect").value;
  const values = [...new Set(allRows.filter(r => sheet==="All" || r.__sheet===sheet)
    .map(r=>clean(r["Subcategory"])).filter(Boolean))].sort();
  const select = $("subcategorySelect");
  select.innerHTML = '<option value="">All subcategories</option>';
  values.forEach(v=>select.add(new Option(v,v)));
  if(values.includes(current)) select.value=current;
}
const displayFields = [
  ["Key Features","full"],["Detailed Description","full"],["Fabric Type",""],
  ["GSM Range",""],["Colour Options",""],["Design Variations",""],
  ["Manufacturing / Construction Details","full"],["Additional Notes","full"]
];
function titleOf(r){ return clean(r["Product / Style Name"]) || clean(r["Design Name"]) || "Untitled item"; }
function keyOf(r){ return `${r.__sheet}::${titleOf(r)}`; }
// A photo saved in the page but not yet written to Excel lives in photoOverrides; otherwise use the workbook value.
function photoOf(r,key){
  key = key || keyOf(r);
  const v = (key in photoOverrides) ? photoOverrides[key] : (r["Direct Image URL"] || r["Real Product Photo"]);
  return clean(v);
}
const isUrl = v => /^https?:\/\//i.test(v);

function render(){
  $("totalCount").textContent = filteredRows.length;
  $("gridCount").textContent = `${filteredRows.length} product${filteredRows.length===1?'':'s'}`;
  const grid=$("productGrid");
  if(!filteredRows.length){grid.innerHTML='<div class="no-products"><b>No products found</b><p>Try another search or category.</p></div>';return;}
  grid.innerHTML=filteredRows.map((r,index)=>{
    const title=titleOf(r), key=keyOf(r);
    const direct=photoOf(r,key);
    const image=isUrl(direct);
    const price=priceOverrides[key] ?? "";
    const fabric=clean(r["Fabric Type"]), gsm=clean(r["GSM Range"]);
    return `<article class="product-card" data-key="${escapeHtml(key)}" data-index="${index}" tabindex="0" role="button" aria-label="View details: ${escapeHtml(title)}">
      <div class="product-image">${image?`<img src="${escapeHtml(direct)}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=&quot;image-empty&quot;>Photo unavailable</div>'">`:'<div class="image-empty"><span>◇</span><b>Add product photo</b></div>'}</div>
      <div class="product-info"><span class="product-category">${escapeHtml(clean(r["Category"]) || r.__sheet)}</span>
      <h3>${escapeHtml(title)}</h3><p class="product-subtitle">${escapeHtml(clean(r["Subcategory"]) || r.__sheet)}</p>
      <div class="product-facts">${fabric?`<span><b>Fabric:</b> ${escapeHtml(fabric)}</span>`:''}${gsm?`<span><b>GSM:</b> ${escapeHtml(gsm)}</span>`:''}</div>
      <span class="view-details">View details</span>
      <div class="product-buy"><label>Price (₹)<input class="card-price" data-key="${escapeHtml(key)}" type="number" min="0" step="0.01" placeholder="Optional" value="${escapeHtml(price)}"></label><button class="card-add-cart" type="button" data-key="${escapeHtml(key)}">＋ Add to Cart</button></div>
      </div></article>`;
  }).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

/* ---------- toast ---------- */
let toastTimer;
function toast(msg,isError){
  const t=$("toast"); t.textContent=msg; t.className="toast"+(isError?" error":""); t.hidden=false;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>{t.hidden=true;},isError?6000:3200);
}

/* ---------- writing photo links into the Excel file ---------- */
function parseXml(s){
  const d=new DOMParser().parseFromString(s,"application/xml");
  if(d.getElementsByTagName("parsererror").length) throw new Error("Could not read workbook XML");
  return d;
}
function colToNum(letters){let n=0;for(const ch of letters)n=n*26+ch.charCodeAt(0)-64;return n;}
function setCell(doc,col,rowNum,value){
  const sd=doc.getElementsByTagName("sheetData")[0];
  const ns=sd.namespaceURI||MAIN_NS;
  let row=[...sd.children].find(r=>Number(r.getAttribute("r"))===rowNum);
  if(!row){
    row=doc.createElementNS(ns,"row"); row.setAttribute("r",rowNum);
    sd.insertBefore(row,[...sd.children].find(r=>Number(r.getAttribute("r"))>rowNum)||null);
  }
  const ref=col+rowNum;
  let cell=[...row.children].find(c=>c.getAttribute("r")===ref);
  if(!cell){
    cell=doc.createElementNS(ns,"c"); cell.setAttribute("r",ref);
    row.insertBefore(cell,[...row.children].find(c=>colToNum(/^[A-Z]+/.exec(c.getAttribute("r"))[0])>colToNum(col))||null);
  }
  while(cell.firstChild) cell.removeChild(cell.firstChild);
  cell.removeAttribute("t");           // keeps the cell's style (s=...) so formatting is untouched
  if(value!==""){
    cell.setAttribute("t","inlineStr");
    const is=doc.createElementNS(ns,"is"), t=doc.createElementNS(ns,"t");
    t.textContent=value; is.appendChild(t); cell.appendChild(is);
  }
}
// Edits only the changed cells inside the .xlsx package, so fonts, colours, widths and other sheets stay exactly as they were.
async function patchWorkbook(buffer,edits){
  if(typeof JSZip==="undefined") throw new Error("JSZip did not load (internet needed)");
  const zip=await JSZip.loadAsync(buffer);
  const wbDoc=parseXml(await zip.file("xl/workbook.xml").async("string"));
  const relDoc=parseXml(await zip.file("xl/_rels/workbook.xml.rels").async("string"));
  const rid={};
  [...wbDoc.getElementsByTagName("sheet")].forEach(s=>{
    rid[s.getAttribute("name")]=s.getAttribute("r:id")||s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
  });
  const target={};
  [...relDoc.getElementsByTagName("Relationship")].forEach(r=>{
    let t=r.getAttribute("Target"); t=t.startsWith("/")?t.slice(1):"xl/"+t.replace(/^\.\//,"");
    target[r.getAttribute("Id")]=t;
  });
  const bySheet={};
  edits.forEach(e=>{
    const path=target[rid[e.sheet]];
    if(!path) throw new Error(`Worksheet "${e.sheet}" not found in the file`);
    (bySheet[path]=bySheet[path]||[]).push(e);
  });
  for(const [path,list] of Object.entries(bySheet)){
    const doc=parseXml(await zip.file(path).async("string"));
    list.forEach(e=>setCell(doc,e.col,e.row,e.value));
    const xml=new XMLSerializer().serializeToString(doc).replace(/^\s*<\?xml[^>]*\?>\s*/,"");
    zip.file(path,'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+xml);
  }
  return zip.generateAsync({type:"arraybuffer",compression:"DEFLATE",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
async function writeToFile(buffer){
  const w=await fileHandle.createWritable();
  await w.write(buffer); await w.close();
}
function editFor(row,url){ return {sheet:row.__sheet,row:row.__row,col:row.__urlCol,value:url}; }

// Save a photo link: update the file (if connected), otherwise keep it safely in the page until Excel is connected.
function savePhoto(rowIndexInAll,url){
  const row=allRows[rowIndexInAll]; if(!row) return Promise.resolve();
  url=clean(url);
  if(url && !isUrl(url)){alert("Please enter a valid URL starting with http:// or https://");return Promise.resolve();}
  const key=keyOf(row);
  const canWrite=row.__row && row.__urlCol && wbBuffer;
  photoOverrides[key]=url;                      // show it immediately
  localStorage.setItem("garmentPhotoOverrides",JSON.stringify(photoOverrides));
  refreshViews();
  if(!canWrite){toast("Saved in this browser only (this sheet has no Direct Image URL column).",true);return Promise.resolve();}
  writeChain=writeChain.then(async()=>{
    try{
      wbBuffer=await patchWorkbook(wbBuffer,[editFor(row,url)]);
      row["Direct Image URL"]=url;
      if(fileHandle){
        await writeToFile(wbBuffer);
        delete photoOverrides[key];
        localStorage.setItem("garmentPhotoOverrides",JSON.stringify(photoOverrides));
        toast("✓ Saved to Excel file");
      }else{
        toast(FS_API?"Saved in this page. Click “Connect Excel” to write it into the file.":"Saved in this page. Use “Download Excel” to get the updated file.");
      }
    }catch(err){
      toast("Could not write to the Excel file: "+(err.message||err)+". Close the file in Excel and try again. Your link is kept in this browser.",true);
    }
  });
  return writeChain;
}
// Push every link still waiting in the browser into the workbook (one write).
async function flushPending(){
  const edits=[],keys=[];
  allRows.forEach(r=>{
    const key=keyOf(r);
    if(key in photoOverrides && r.__row && r.__urlCol){edits.push(editFor(r,photoOverrides[key]));keys.push(key);}
  });
  if(!edits.length) return 0;
  wbBuffer=await patchWorkbook(wbBuffer,edits);
  allRows.forEach(r=>{const k=keyOf(r); if(keys.includes(k)) r["Direct Image URL"]=photoOverrides[k];});
  return keys.length;
}
async function connectExcel(){
  if(!FS_API){toast("This browser can't write to files directly. Use Chrome or Edge, or use “Download Excel”.",true);return;}
  try{
    const [h]=await window.showOpenFilePicker({
      types:[{description:"Excel workbook",accept:{"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":[".xlsx"]}}],
      multiple:false
    });
    const perm=await h.requestPermission({mode:"readwrite"});
    if(perm!=="granted"){toast("Permission to edit the file was not given.",true);return;}
    const file=await h.getFile();
    fileHandle=h;
    loadWorkbook(await file.arrayBuffer(),file.name);
    const n=await flushPending();
    if(n){
      await writeToFile(wbBuffer);
      Object.keys(photoOverrides).forEach(k=>{ if(allRows.some(r=>keyOf(r)===k)) delete photoOverrides[k]; });
      localStorage.setItem("garmentPhotoOverrides",JSON.stringify(photoOverrides));
      refreshViews();
      toast(`✓ Connected. ${n} saved photo link${n===1?'':'s'} written to Excel.`);
    }else toast("✓ Connected. New photo links will save directly into this file.");
    updateStatus();
  }catch(err){
    if(err&&err.name==="AbortError") return;
    toast("Could not connect: "+(err.message||err),true);
  }
}
async function downloadExcel(){
  if(!wbBuffer){toast("Load the workbook first.",true);return;}
  try{
    await writeChain; await flushPending();
    const blob=new Blob([wbBuffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download=(workbookName||"Garment_Styles_Database.xlsx").replace(/(\.xlsx)?$/i,".xlsx");
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch(err){toast("Could not build the Excel file: "+(err.message||err),true);}
}
function updateStatus(){
  $("fileStatus").textContent = fileHandle
    ? `Connected: ${workbookName} · ${allRows.length} items · photo links save directly to this file`
    : `Loaded: ${workbookName} · ${allRows.length} items · not connected (click Connect Excel to save into the file)`;
  $("connectBtn").textContent = fileHandle ? "✓ Excel connected" : "📂 Connect Excel";
}

/* ---------- product detail popup ---------- */
let detailIndex=-1;   // index inside filteredRows
function refreshViews(){ render(); if(!$("detailOverlay").hidden) renderDetail(); }
function openDetail(i){ detailIndex=i; renderDetail(); $("detailOverlay").hidden=false; document.body.classList.add("modal-open"); $("detailOverlay").scrollTop=0; $("detailBody").parentElement.scrollTop=0; }
function closeDetail(){ $("detailOverlay").hidden=true; document.body.classList.remove("modal-open"); }
function renderDetail(){
  const r=filteredRows[detailIndex]; if(!r){closeDetail();return;}
  const title=titleOf(r), key=keyOf(r), direct=photoOf(r,key), price=priceOverrides[key]??"";
  const src=clean(r["Source Website URL"]);
  const sections=displayFields.map(([f,full])=>{
    const v=clean(r[f]); return v?{f,v,full}:null;
  }).filter(Boolean);
  const html=`<div class="detail-media">
      <div class="detail-img">${isUrl(direct)?`<img src="${escapeHtml(direct)}" alt="${escapeHtml(title)}" onerror="this.parentElement.innerHTML='<div class=&quot;image-empty&quot;>Photo unavailable</div>'">`:'<div class="image-empty"><span>◇</span><b>No photo yet</b></div>'}</div>
      <div class="detail-photo"><label for="detailPhotoUrl">Photo link</label>
        <div class="row"><input id="detailPhotoUrl" type="url" placeholder="Paste direct image URL (https://...)" value="${escapeHtml(direct)}"><button id="detailSavePhoto" type="button">Save photo</button></div>
        <small>${fileHandle?"Saved straight into your Excel file (Direct Image URL column).":"Not connected to Excel yet. Click “Connect Excel” at the top so links save into the file."}</small></div>
    </div>
    <div class="detail-info">
      <span class="product-category">${escapeHtml(clean(r["Category"])||r.__sheet)}</span>
      <h2 id="detailTitle">${escapeHtml(title)}</h2>
      <p class="product-subtitle">${escapeHtml(clean(r["Subcategory"])||r.__sheet)}</p>
      <div class="detail-buy"><label>Price (₹)<input id="detailPrice" type="number" min="0" step="0.01" placeholder="Optional" value="${escapeHtml(price)}"></label><button id="detailAdd" class="detail-add" data-label="＋ Add to Cart" type="button">＋ Add to Cart</button></div>
      <div class="detail-grid">${sections.filter(s=>!s.full).map(s=>`<div class="detail-section"><b>${escapeHtml(s.f)}</b><p>${escapeHtml(s.v)}</p></div>`).join("")}</div>
      ${sections.filter(s=>s.full).map(s=>`<div class="detail-section"><b>${escapeHtml(s.f)}</b><p>${escapeHtml(s.v)}</p></div>`).join("")}
      ${isUrl(src)?`<div class="detail-section detail-source"><b>Source</b><a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src)}</a></div>`:''}
      <div class="detail-nav"><button id="detailPrev" type="button" ${detailIndex<=0?'disabled':''}>← Previous</button><span class="muted" style="font-size:11px;align-self:center">${detailIndex+1} of ${filteredRows.length}</span><button id="detailNext" type="button" ${detailIndex>=filteredRows.length-1?'disabled':''}>Next →</button></div>
    </div>`;
  $("detailBody").innerHTML=html;
}

function saveCart(){localStorage.setItem("garmentCart",JSON.stringify(cart));renderCart();}
function addProductToCart(key,priceInput,btn){
  const card=document.querySelector(`.product-card[data-key="${CSS.escape(key)}"]`);
  const row=allRows.find(r=>`${r.__sheet}::${clean(r["Product / Style Name"]) || clean(r["Design Name"]) || "Untitled item"}`===key);
  if(!row)return;
  const title=clean(row["Product / Style Name"]) || clean(row["Design Name"]) || "Untitled item";
  priceInput=priceInput||card?.querySelector('.card-price');
  const entered=priceInput?.value.trim() || "";
  let price=Number(priceOverrides[key] || 0);
  if(entered!==""){
    price=Number(entered);
    if(!Number.isFinite(price)||price<0){alert("Enter a valid price.");return;}
    priceOverrides[key]=price;localStorage.setItem("garmentPriceOverrides",JSON.stringify(priceOverrides));
  }
  const direct=photoOf(row,key);
  const product={key,title,sheet:row.__sheet,image:/^https?:\/\//i.test(direct)?direct:"",price};
  if(cart[key])cart[key].qty+=1;else cart[key]={...product,qty:1};
  saveCart();
  btn=btn||card?.querySelector('.card-add-cart');
  if(btn){btn.textContent='✓ Added';setTimeout(()=>{btn.textContent=btn.dataset.label||'＋ Add to Cart';},900);}
}
function renderCart(){
  const entries=Object.values(cart); const count=entries.reduce((n,p)=>n+p.qty,0);
  const total=entries.reduce((n,p)=>n+(Number(p.price)||0)*p.qty,0);
  $("cartBadge").textContent=count; $("cartTotalItems").textContent=count;
  $("cartTotalPrice").textContent=total.toLocaleString("en-IN",{style:"currency",currency:"INR"});
  if(!entries.length){$("cartItems").innerHTML='<div class="empty-cart"><div>🛍️</div><h3>Your cart is empty</h3><p>Add garment styles and accessories to compare your selections here.</p></div>';return;}
  $("cartItems").innerHTML=entries.map(p=>`<article class="cart-item"><div class="cart-thumb">${p.image?`<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" onerror="this.style.display='none'">`:'<span>◇</span>'}</div><div class="cart-product-info"><b>${escapeHtml(p.title)}</b><small>${escapeHtml(p.sheet)}</small><label>Unit price (₹) <input class="cart-price" data-key="${escapeHtml(p.key)}" type="number" min="0" step="0.01" value="${Number(p.price)||0}"></label><div class="qty-row"><button data-action="minus" data-key="${escapeHtml(p.key)}" type="button">−</button><span>${p.qty}</span><button data-action="plus" data-key="${escapeHtml(p.key)}" type="button">+</button><button class="remove-item" data-action="remove" data-key="${escapeHtml(p.key)}" type="button">Remove</button></div></div><strong class="line-total">${(Number(p.price||0)*p.qty).toLocaleString("en-IN",{style:"currency",currency:"INR"})}</strong></article>`).join("");
}
function exportCart(){
  const rows=[["Worksheet","Product / Style Name","Quantity","Unit Price (INR)","Line Total (INR)","Image URL"]];
  Object.values(cart).forEach(p=>rows.push([p.sheet,p.title,p.qty,p.price,(p.price||0)*p.qty,p.image]));
  if(rows.length===1){alert("Your cart is empty.");return;}
  const csv=rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="garment-cart.csv";a.click();URL.revokeObjectURL(a.href);
}
function loadWorkbook(arrayBuffer,name){
  try{
    const wb=XLSX.read(arrayBuffer,{type:"array"});
    const found=rowsFromWorkbook(wb);
    if(!found.length) throw new Error("No catalog rows found. Please select the supplied garment database workbook.");
    allRows=found; workbookName=name || "uploaded workbook"; wbBuffer=arrayBuffer;
    populateSheets(wb); $("sheetSelect").value="All";
    $("searchInput").value=""; $("subcategorySelect").value="";
    refreshSubcategories(); rebuild(); updateStatus();
  }catch(err){alert(err.message || "Could not read this Excel file.");}
}

$("productGrid").addEventListener("click",e=>{
  const add=e.target.closest(".card-add-cart");
  if(add){addProductToCart(add.dataset.key);return;}
  if(e.target.closest("input,label,button,a"))return;
  const card=e.target.closest(".product-card"); if(card) openDetail(Number(card.dataset.index));
});
$("productGrid").addEventListener("keydown",e=>{
  if((e.key==="Enter"||e.key===" ")&&e.target.matches(".product-card")){e.preventDefault();openDetail(Number(e.target.dataset.index));}
});
$("productGrid").addEventListener("change",e=>{
  if(!e.target.matches('.card-price'))return;
  const value=e.target.value.trim();const key=e.target.dataset.key;
  if(value===''){delete priceOverrides[key];}else if(Number.isFinite(Number(value))&&Number(value)>=0){priceOverrides[key]=Number(value);}else{alert('Enter a valid price.');e.target.value='';return;}
  localStorage.setItem('garmentPriceOverrides',JSON.stringify(priceOverrides));
});
$("detailOverlay").addEventListener("click",e=>{
  if(e.target===$("detailOverlay")||e.target.closest("#detailCloseBtn")){closeDetail();return;}
  if(e.target.closest("#detailPrev")){openDetail(detailIndex-1);return;}
  if(e.target.closest("#detailNext")){openDetail(detailIndex+1);return;}
  if(e.target.closest("#detailAdd")){
    const r=filteredRows[detailIndex]; if(!r)return;
    addProductToCart(keyOf(r),$("detailPrice"),e.target.closest("#detailAdd"));return;
  }
  if(e.target.closest("#detailSavePhoto")){
    const r=filteredRows[detailIndex]; if(!r)return;
    savePhoto(allRows.indexOf(r),$("detailPhotoUrl").value);
  }
});
$("detailOverlay").addEventListener("change",e=>{
  if(!e.target.matches("#detailPrice"))return;
  const r=filteredRows[detailIndex]; if(!r)return; const key=keyOf(r), v=e.target.value.trim();
  if(v===""){delete priceOverrides[key];}else if(Number.isFinite(Number(v))&&Number(v)>=0){priceOverrides[key]=Number(v);}else{alert("Enter a valid price.");e.target.value="";return;}
  localStorage.setItem("garmentPriceOverrides",JSON.stringify(priceOverrides));
  render();
});
$("cartOpenBtn").addEventListener("click",()=>{$("cartOverlay").hidden=false;renderCart();});
$("cartCloseBtn").addEventListener("click",()=>{$("cartOverlay").hidden=true;});
$("cartOverlay").addEventListener("click",e=>{if(e.target===$("cartOverlay"))$("cartOverlay").hidden=true;});
$("cartItems").addEventListener("click",e=>{
  const btn=e.target.closest("button[data-action]");if(!btn)return;
  const key=btn.dataset.key;const action=btn.dataset.action;if(!cart[key])return;
  if(action==="plus")cart[key].qty+=1;
  if(action==="minus")cart[key].qty=Math.max(1,cart[key].qty-1);
  if(action==="remove")delete cart[key];saveCart();
});
$("cartItems").addEventListener("change",e=>{
  if(!e.target.matches(".cart-price"))return;
  const key=e.target.dataset.key;const value=Number(e.target.value);
  if(!Number.isFinite(value)||value<0){alert("Enter a valid price.");renderCart();return;}
  if(cart[key]){cart[key].price=value;priceOverrides[key]=value;localStorage.setItem("garmentPriceOverrides",JSON.stringify(priceOverrides));saveCart();}
});
$("clearCartBtn").addEventListener("click",()=>{if(confirm("Remove all items from your cart?")){cart={};saveCart();}});
$("exportCartBtn").addEventListener("click",exportCart);

$("sheetSelect").addEventListener("change",()=>{refreshSubcategories();rebuild();});
$("subcategorySelect").addEventListener("change",rebuild);
$("searchInput").addEventListener("input",rebuild);
$("connectBtn").addEventListener("click",connectExcel);
$("downloadBtn").addEventListener("click",downloadExcel);
$("uploadBtn").addEventListener("click",()=>$("excelFile").click());
$("excelFile").addEventListener("change",async e=>{
  const file=e.target.files[0]; if(!file)return;
  fileHandle=null;   // opened for viewing only; use Connect Excel to enable saving into the file
  loadWorkbook(await file.arrayBuffer(),file.name); e.target.value="";
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){ if(!$("detailOverlay").hidden) closeDetail(); else if(!$("cartOverlay").hidden) $("cartOverlay").hidden=true; return; }
  if($("detailOverlay").hidden||e.target.matches("input,select"))return;
  if(e.key==="ArrowLeft"&&detailIndex>0)openDetail(detailIndex-1);
  if(e.key==="ArrowRight"&&detailIndex<filteredRows.length-1)openDetail(detailIndex+1);
});
renderCart();
async function start(){
  try{
    const response=await fetch("Garment_Styles_Designs_Accessories_Database.xlsx");
    if(!response.ok)throw new Error("Workbook file not found");
    loadWorkbook(await response.arrayBuffer(),"Garment_Styles_Designs_Accessories_Database.xlsx");
  }catch(e){
    if(window.CATALOGUE_B64){try{const bin=atob(window.CATALOGUE_B64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);loadWorkbook(u.buffer,"Garment_Styles_Designs_Accessories_Database.xlsx");return;}catch(_){}}
    $("productGrid").innerHTML="<div class=\"no-products\"><b>Connect your Excel workbook</b><p>Click “Connect Excel” and choose the supplied .xlsx file. Photo links will then save straight into it.</p></div>";
    $("fileStatus").textContent="Excel not auto-loaded. Click Connect Excel.";
  }
}
start();
