/* Price calculator. Prices are copied from the Varthagam Price Catalogue 2026 (docs/price-catalogue-2026.pdf). */
var FAB={cotton:"100% Cotton",supima:"Supima cotton",bamboo:"Bamboo cotton (48:52)",organic:"Organic cotton",tencel:"Tencel cotton (48:52)",aus:"Australian cotton",lycra:"Cotton-Lycra (95:5)",poly60:"Cotton 60 / Polyester 40",supimaM:"Supima cotton, mercerised",cottonM:"100% Cotton, mercerised"};
var LYCRA_ADD=30; /* estimate, not in the catalogue */
var OTHER=["Cotton + Polyester (80:20)","Cotton + Modal","Cotton + Viscose","Orange fabric","Banana fabric","Recycled cotton","Mars 200 fabric","100% Compact cotton (super combed)"];
var FINISHES=[["Bio-silicon","Fewer pills, soft hand feel"],["Mercerisation","More lustre and dye absorption, stiffer fabric"],["Peach finish","Very soft feel"],["Stone / acid wash","Worn, faded look"],["Cold pigment dye","Faded, vintage look"],["Anti-microbial","Stops microbe growth in the garment"],["UV finish","Protects skin from UV outdoors"],["Cool comfort","Regulates moisture, absorbs less heat"],["Wicking finish","Moves moisture, keeps the fabric dry"],["Perfume finish","Adds fragrance to the fabric"],["Tie and dye","Unique patterns in chosen colours"]];
var CUSTOM=["Screen printing","DTF and DTG printing","Puff printing","HD printing","Emboss print","All-over garment print (AOP)","Tie and dye","Embroidery","Woven, rubber or leather patches"];
var COLLARS=["Ribbed collar","Ribbed collar with tipping","Self fabric collar","Design collar"];
var POLO_SIZE={u:"Garment measurement, inches",c:["XS","S","M","L","XL","2XL","3XL","4XL","5XL"],r:[["Chest",18,19,20,21,22,23,24,25,26],["Length",25.5,26,27,28,29,30,31,31.5,32],["Across shoulder",15.5,16,17,18,18.5,19.5,20,21,22],["Sleeve length",7.5,8,8.5,8.75,9.25,9.75,10.25,10.5,10.75],["Sleeve open",6,6.25,6.5,6.75,7,7.25,7.5,8,8.5],["Armhole straight",7.5,8,8.5,8.75,9.25,9.75,10,10.5,11],["Neck width seam to seam",7,7,7,7.5,7.5,8,8,8.5,8.5],["Front neck drop",3.25,3.5,3.75,4,4.25,4.5,4.75,5,5.25],["Back neck drop",0.5,0.5,0.5,0.5,0.5,0.75,0.75,0.75,0.75],["Full sleeve length",21.25,22,22.75,23.5,24.25,25,25.75,26.5,27.25]]};
var OS_SIZE={u:"Garment measurement, inches",c:["XS","S","M","L","XL"],r:[["Chest",21,22,23,24,25],["Length",28,28.5,29,29.5,30],["Sleeve length",8.5,8.75,9,9.25,9.5],["Sleeve open",7,7.25,7.5,7.75,8],["Shoulder",20,20.5,21,21.5,22],["Neck width",6.5,6.75,7,7.5,8],["Neck drop",2.5,2.5,2.5,3,3]]};
var SWEAT_SIZE={u:"Garment measurement, inches",c:["S","M","L","XL","2XL"],r:[["Chest",20,21,22,23,24],["Bottom",17,18,19,20,21],["Length",26,27,28,29,30],["Shoulder",16.75,17.5,18.25,19,19.75],["Sleeve length",24.125,24.5,24.785,25.25,25.375]]};
var W_SIZE={u:"Garment measurement, inches",c:["S","M","L","XL","2XL"],r:[["Chest",16.5,17.5,18,20,21],["Length",23,24,25,26,27],["Across shoulder",13.5,14,14.5,15,16],["Sleeve length",6,6.5,7,7.5,8]]};
var CROP_SIZE={u:"Garment measurement, inches",c:["S","M","L","XL"],r:[["Chest",40,42,44,46],["Front length",20.5,21,21.5,22],["Waist",40,42,44,46],["Shoulder",20,21,22,23],["Sleeve length",15.5,16,16.5,17],["Sleeve open",6.5,7,7.5,7.5]]};
var SHORTS_SIZE={u:"Garment measurement, inches",c:["XS","S","M","L","XL","2XL"],r:[["Half waistband relaxed",14.37,14.37,15.35,16.3,17.3,18.3],["Front rise (with waistband)",10.8,10.8,11.2,11.6,12,12.4],["Back rise (with waistband)",15.15,15.15,15.5,16,16.3,16.7],["Half thigh width",12.13,12.13,12.6,13,13.5,14]]};
var TRACK_SIZE={u:"Garment measurement, inches",c:["S","M","L","XL","2XL"],r:[["Waist",29,31,33,35,37],["Front rise",11.5,11.75,12,12.5,13],["Back rise",13.5,13.75,14.25,14.75,15.25],["Cuff opening",4.5,4.75,5,5.25,5.5],["Outside length",37.5,38,39,40,41]]};
var MEN_SIZE={u:"Garment measurement, inches",c:["S","M","L","XL","2XL","3XL","4XL","5XL"],r:[["Chest",38,40,42,44,46,48,50,52],["Length",26,27,28,29,30,31,32,33],["Shoulder",17,18,19,20,21,22,23,24],["Hem",38,40,42,44,46,48,50,52],["Waist",36,38,40,42,44,46,48,50]]};
var WASH="Bio-silicon and pre-shrunk washed";

var D=[
 {id:"mc",g:"T-shirts",n:"Men's crew neck T-shirt",s:"180 GSM",std:180,gmin:160,gmax:280,gk:true,moq:[2000,10],pk:"Plain packaging polybag",wash:WASH,lycra:true,
  f:{cotton:[270,285],supima:[420,450],bamboo:[340,360],organic:[340,360],tencel:[340,360],aus:[380,400]},
  note:"Crew necks can be made from 160 to 280 GSM. Lycra and spandex blends can be done.",size:MEN_SIZE},
 {id:"wc",g:"T-shirts",n:"Women's crew neck T-shirt",s:"180 GSM",std:180,gmin:160,gmax:280,gk:true,moq:[2000,10],pk:"Plain packaging polybag",wash:WASH,lycra:true,
  f:{cotton:[250,270],supima:[380,400],bamboo:[310,330],organic:[310,330],tencel:[310,330],aus:[330,350]},
  note:"Crew necks can be made from 160 to 280 GSM. Lycra and spandex blends can be done.",size:W_SIZE},
 {id:"cr",g:"T-shirts",n:"Women's crop top",s:"180 GSM",std:180,gmin:160,gmax:280,gk:true,moq:[2000,10],pk:"Plain packaging polybag",wash:WASH,lycra:true,
  f:{cotton:[225,245],supima:[350,380],bamboo:[290,320],organic:[290,320],tencel:[290,320],aus:[310,340]},
  note:"Crew necks can be made from 160 to 280 GSM. Lycra and spandex blends can be done.",size:CROP_SIZE},
 {id:"pp",g:"Polos",n:"Polo T-shirt, pique",s:"220 GSM",std:220,gmin:220,gmax:260,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:WASH,col:true,
  f:{cotton:[420,435],supima:[600,630],bamboo:[490,510],organic:[490,510],tencel:[490,510],lycra:[450,470]},
  note:"Polos can be made from 220 to 260 GSM.",size:POLO_SIZE},
 {id:"pi",g:"Polos",n:"Polo T-shirt, interlock",s:"240 GSM",std:240,gmin:220,gmax:260,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:WASH,col:true,
  f:{cotton:[430,460],supima:[650,680],supimaM:[740,770],poly60:[485,500]},
  note:"220, 240 and 260 GSM can also be done for polos.",size:POLO_SIZE},
 {id:"pd",g:"Polos",n:"Polo T-shirt, drop needle",s:"240 GSM",std:240,gmin:220,gmax:260,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:null,col:true,
  f:{cottonM:[515,535],supimaM:[750,780]},note:"The catalogue shows two fabrics for this construction.",size:POLO_SIZE},
 {id:"pc",g:"Polos",n:"Polo T-shirt, popcorn (pattani)",s:"240 GSM",std:240,gmin:220,gmax:260,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:null,col:true,
  f:{cotton:[450,475],bamboo:[560,580]},note:"The catalogue shows two fabrics for this construction.",size:POLO_SIZE},
 {id:"ol",g:"Oversized",n:"Oversized T-shirt, loopknit (terry)",s:"240 GSM",std:240,gmin:220,gmax:500,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:WASH,
  f:{cotton:[380,400],supima:[560,590],bamboo:[460,480],organic:[460,480],tencel:[460,480],aus:[540,560]},
  note:"Loopknit can be made from 220 to 500 GSM.",size:OS_SIZE},
 {id:"oi",g:"Oversized",n:"Oversized T-shirt, interlock",s:"240 GSM",std:240,gmin:220,gmax:280,gk:false,moq:[2000,10],pk:"Plain individual packaging polybag",wash:WASH,
  f:{cotton:[420,440],organic:[460,490],supima:[620,650],supimaM:[700,730]},
  note:"The catalogue says prices vary with the measurement chart. It does not state a GSM range for this construction.",size:OS_SIZE},
 {id:"sh",g:"Bottoms",n:"Shorts, loopknit",s:"240 GSM",std:240,gmin:220,gmax:500,gk:true,moq:[2000,10],pk:"Plain individual packaging polybag",wash:WASH,
  f:{cotton:[410,430],supima:[560,580],bamboo:[460,490],organic:[460,490],tencel:[460,490],aus:[510,540]},
  note:"Loopknit can be made from 220 to 500 GSM.",size:SHORTS_SIZE},
 {id:"tp",g:"Bottoms",n:"Track pants / joggers, loopknit",s:"260 GSM",std:260,gmin:220,gmax:500,gk:true,moq:[1000,5],pk:"Plain individual packaging polybag",wash:"Bio-silicon washed",
  f:{cotton:[530,550],supima:[800,840],bamboo:[640,680],organic:[640,680],tencel:[640,680],aus:[750,790]},
  note:"Loopknit can be made from 220 to 500 GSM. The catalogue file also carries an older text set (cotton 480 to 520, MOQ 500 pcs). This tool uses the price slide as printed: 530 to 550, MOQ 1000 pcs.",size:TRACK_SIZE},
 {id:"sw",g:"Sweats",n:"Sweatshirt, loopknit / fleece",s:"280 GSM",std:280,gmin:220,gmax:500,gk:true,moq:[1000,5],pk:"Plain individual packaging polybag",wash:"Bio-silicon washed",
  f:{cotton:[550,590],supima:[830,870],bamboo:[630,670],organic:[630,670],tencel:[630,670],aus:[780,800]},
  note:"Loopknit can be made from 220 to 500 GSM.",size:SWEAT_SIZE},
 {id:"ho",g:"Sweats",n:"Hoodie, loopknit / fleece",s:"280 GSM",std:280,gmin:260,gmax:500,gk:true,moq:[1000,5],pk:"Plain individual packaging polybag",wash:null,lycra:true,
  f:{cotton:[780,820],supima:[1200,1300],bamboo:[860,900],organic:[860,900],tencel:[860,900],aus:[980,1020]},
  note:"Hoodies can be made from 260 to 500 GSM. Lycra and spandex blends can be done.",size:SWEAT_SIZE}
];

var $=function(id){return document.getElementById(id)};
var st={p:"pp",f:"bamboo",qty:2000,lycra:false};
function cur(){return D.filter(function(x){return x.id===st.p})[0]}
function inr(n){return "₹"+Math.round(n).toLocaleString("en-IN")}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

function buildStyles(){
  var groups={},html="";
  D.forEach(function(x){(groups[x.g]=groups[x.g]||[]).push(x)});
  Object.keys(groups).forEach(function(g){
    html+='<optgroup label="'+esc(g)+'">'+groups[g].map(function(x){return '<option value="'+x.id+'">'+esc(x.n)+" ("+x.s+")</option>"}).join("")+"</optgroup>";
  });
  $("style").innerHTML=html;$("style").value=st.p;
}
function buildFabrics(){
  var p=cur(),keys=Object.keys(p.f);
  if(keys.indexOf(st.f)<0)st.f=keys[0];
  $("fabric").innerHTML=keys.map(function(k){return '<option value="'+k+'">'+esc(FAB[k])+"</option>"}).join("");
  $("fabric").value=st.f;
}
function setupStyle(){
  var p=cur();
  $("gsmhint").textContent="Catalogue standard: "+p.std+" GSM. "+(p.gk?"Doable range: "+p.gmin+" to "+p.gmax+" GSM.":"Doable range: not stated in the catalogue.");
  $("lycrarow").style.display=p.lycra?"flex":"none";
  if(!p.lycra)st.lycra=false;
  $("lycra").checked=st.lycra;
}
function calc(){
  var p=cur(),b=p.f[st.f];
  var adj=st.lycra?LYCRA_ADD:0;
  return {p:p,b:b,adj:adj,lo:b[0]+adj,hi:b[1]+adj,est:adj!==0};
}
function rng(a,b){return inr(a)+" – "+Math.round(b).toLocaleString("en-IN")}
function render(){
  var c=calc(),p=c.p,q=Math.max(1,parseInt(st.qty,10)||0);
  $("prodline").innerHTML="<strong>"+esc(p.n)+"</strong> · "+esc(FAB[st.f])+" · "+p.std+" GSM"+(st.lycra?" · with lycra":"");
  $("range").textContent=rng(c.lo,c.hi);
  $("badge").innerHTML=c.est?'<span class="tag est">Estimate</span>':'<span class="tag cat">Catalogue price</span>';
  var mid=(c.lo+c.hi)/2;
  $("sum").innerHTML=
   "<tr><td>Mid-point per piece</td><td>"+inr(mid)+"</td></tr>"+
   "<tr><td>Quantity</td><td>"+q.toLocaleString("en-IN")+" pcs</td></tr>"+
   '<tr class="total"><td>Order total</td><td>'+rng(q*c.lo,q*c.hi)+"</td></tr>"+
   "<tr><td>Minimum order</td><td>"+p.moq[0].toLocaleString("en-IN")+" pcs / "+p.moq[1]+" colours</td></tr>";
  var n="";
  if(q<p.moq[0])n+='<div class="box warn"><strong>Below the minimum order.</strong> The catalogue prices apply from '+p.moq[0].toLocaleString("en-IN")+' pcs. Under that, expect a higher price. The catalogue does not say how much, so ask them.</div>';
  if(c.est)n+='<div class="box est"><strong>Part of this price is an estimate.</strong> The catalogue lists '+inr(c.b[0])+" – "+c.b[1]+" without lycra. The extra "+inr(c.adj)+" per piece for lycra is an estimate, not a Varthagam price.</div>";
  n+='<p class="hint" style="margin-top:12px">This is a lookup, not a quote. Printing, embroidery and patches are not priced in the catalogue.</p>';
  $("notes").innerHTML=n;
  renderCompare();
  renderDetails();
}
function renderCompare(){
  var p=cur(),keys=Object.keys(p.f),mx=0;
  keys.forEach(function(k){mx=Math.max(mx,p.f[k][1])});
  $("compare").innerHTML=keys.map(function(k){
    var v=p.f[k];
    return '<button type="button" class="crow" data-k="'+k+'" aria-pressed="'+(k===st.f)+'"><span>'+esc(FAB[k])+"</span><b>"+v[0]+" – "+v[1]+'</b><i style="width:'+Math.round(v[1]/mx*100)+'%"></i></button>';
  }).join("");
}
function sizeTable(s){
  return '<div class="scroll"><table><thead><tr><th>'+esc(s.u)+"</th>"+s.c.map(function(x){return "<th>"+x+"</th>"}).join("")+"</tr></thead><tbody>"+
   s.r.map(function(r){return "<tr><td>"+esc(r[0])+"</td>"+r.slice(1).map(function(v){return "<td>"+v+"</td>"}).join("")+"</tr>"}).join("")+"</tbody></table></div>";
}
function renderDetails(){
  var p=cur(),keys=Object.keys(p.f);
  var missing=[];
  ["lycra","poly60"].forEach(function(k){if(keys.indexOf(k)<0)missing.push(FAB[k]+" (listed in the catalogue, no price for this style)")});
  missing=missing.concat(OTHER);
  var h="";
  h+='<div class="panel"><h2>What the price includes</h2><ul><li>Custom neck label (1)</li><li>Custom washcare label (1)</li><li>Custom hang tag (1)</li><li>'+esc(p.pk)+"</li></ul></div>";
  h+='<div class="panel"><h2>Specs</h2><dl class="kv"><dt>Style</dt><dd>'+esc(p.n)+"</dd><dt>Standard weight</dt><dd>"+p.std+" GSM</dd><dt>GSM range</dt><dd>"+(p.gk?p.gmin+" to "+p.gmax:"Not stated")+"</dd><dt>Wash</dt><dd>"+(p.wash?esc(p.wash):"Not stated for this style")+"</dd><dt>Minimum order</dt><dd>"+p.moq[0].toLocaleString("en-IN")+" pcs / "+p.moq[1]+" colours</dd></dl>"+
     '<p class="hint" style="margin-top:10px">'+esc(p.note)+"</p></div>";
  h+='<div class="panel wide"><h2>Size chart</h2>'+sizeTable(p.size)+"</div>";
  if(p.col)h+='<div class="panel wide"><h2>Collar options (not priced separately)</h2><div class="chips">'+COLLARS.map(function(x){return '<span class="chip">'+x+"</span>"}).join("")+"</div></div>";
  h+='<div class="panel"><h2>Other fabrics, no price</h2><p class="hint" style="margin:0 0 8px">Offered in the catalogue, but the catalogue gives no price for them. Ask Varthagam.</p><ul>'+missing.map(function(x){return "<li>"+esc(x)+"</li>"}).join("")+"</ul></div>";
  h+='<div class="panel"><h2>Finishes and customisation</h2><details><summary>Special finishes</summary><ul>'+FINISHES.map(function(x){return "<li><strong>"+x[0]+":</strong> "+x[1]+"</li>"}).join("")+'</ul></details><details><summary>Printing and branding</summary><ul>'+CUSTOM.map(function(x){return "<li>"+x+"</li>"}).join("")+'</ul><p class="hint">None of these are priced in the catalogue.</p></details></div>';
  h+='<div class="panel wide"><h2>Get the real quote</h2><p class="contact">enquiry@varthagaminternational.in<br>WhatsApp +91 8248169108 · Phone +91 6379132199, +91 8903777842, +91 7010846960<br>Bankers Colony Road, SF No. 378, Thangam Industrial Park, 2nd Street, Dharapuram - Tiruppur Rd, K Chettipalayam, Tiruppur, Tamil Nadu 641606</p></div>';
  $("details").innerHTML=h;
}
function summary(){
  var c=calc(),p=c.p,q=Math.max(1,parseInt(st.qty,10)||0);
  return ["Varthagam price check","Style: "+p.n+" ("+p.std+" GSM)","Fabric: "+FAB[st.f]+(st.lycra?" with lycra":""),
   "Per piece: "+rng(c.lo,c.hi)+(c.est?" (includes an estimate)":" (catalogue)"),
   "Quantity: "+q+" pcs (minimum "+p.moq[0]+")",
   "Order total: "+rng(q*c.lo,q*c.hi),
   "Printing not priced. Not a quote."].join("\n");
}
function copyText(t){
  var fb=$("fallback");
  function manual(){fb.value=t;fb.style.display="block";fb.focus();fb.select();$("status").textContent="Copy was blocked here. The text is selected, copy it manually."}
  try{
    navigator.clipboard.writeText(t).then(function(){fb.style.display="none";$("status").textContent="Copied"},manual);
  }catch(e){manual()}
}
$("style").addEventListener("change",function(e){
  var prev=cur(),wasMoq=(parseInt(st.qty,10)===prev.moq[0]);
  st.p=e.target.value;var p=cur();
  if(wasMoq){st.qty=p.moq[0];$("qty").value=st.qty}
  buildFabrics();setupStyle();render();
});
$("fabric").addEventListener("change",function(e){st.f=e.target.value;render()});
$("qty").addEventListener("input",function(e){st.qty=e.target.value;render()});
$("lycra").addEventListener("change",function(e){st.lycra=e.target.checked;render()});
$("compare").addEventListener("click",function(e){
  var b=e.target.closest(".crow");if(!b)return;
  st.f=b.getAttribute("data-k");$("fabric").value=st.f;render();
});
$("copy").addEventListener("click",function(){copyText(summary())});
buildStyles();buildFabrics();setupStyle();render();
