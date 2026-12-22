'use strict';
// Smart scenario is intentionally separate from the standard HPP, which remains actual-pax based.
const SMART_KEY='umrah-one-smart-v4', clone=v=>JSON.parse(JSON.stringify(v)), integer=v=>Math.floor(num(v)), bound=(v,max)=>Math.min(max,num(v));
const newSmart=s=>({booked:calculate(s).p,cancelled:0,free:0,ticketMode:'block',hotelMode:'locked',mix:'plan',fx:0,discount:0,commPct:0,commFixed:0,retention:0,sunk:0});
const smartId=()=>globalThis.crypto?.randomUUID?.()||'pkg-'+Date.now()+'-'+Math.random().toString(36).slice(2);
function cleanSmart(s,c){const d=newSmart(s),o={...d},finite=v=>Number.isFinite(Number(v))?num(v):0;for(const k of ['booked','cancelled','free'])o[k]=Math.min(1000,integer(finite(c?.[k]??d[k])));for(const k of ['fx','commFixed','retention','sunk'])o[k]=Math.min(1e12,finite(c?.[k]??d[k]));o.discount=bound(finite(c?.discount??0),100);o.commPct=bound(finite(c?.commPct??0),99);if(['block','flex'].includes(c?.ticketMode))o.ticketMode=c.ticketMode;if(['locked','flex'].includes(c?.hotelMode))o.hotelMode=c.hotelMode;if(['plan','quad','triple','double'].includes(c?.mix))o.mix=c.mix;return o}
function makePackage(s,c,f){return {id:smartId(),data:clone(s),smart:cleanSmart(s,c),finance:cleanFinance(f)}}
let vault={active:'',packages:[]}, smartBusy=false;
function cleanData(raw){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.rows)||raw.rows.length>200||!Array.isArray(raw.rooms)||raw.rooms.length!==3)throw Error('Format paket tidak valid.');
 const d=defaults(), safeNum=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(Number(v),1e12)):0, safeStr=v=>String(v??'').slice(0,300);
 Object.keys(d).forEach(k=>{if(typeof d[k]==='string')d[k]=safeStr(raw[k]??d[k]);else if(typeof d[k]==='number')d[k]=safeNum(raw[k]??d[k])});
 d.schemaVersion=3;d.seats=Math.min(1000,integer(d.seats));d.tl=Math.min(1000,integer(d.tl));d.rooms=d.rooms.map((r,i)=>{const v=raw.rooms[i];if(!v||typeof v!=='object')throw Error('Kamar tidak valid.');return {...r,pax:Math.min(1000,integer(safeNum(v.pax))),actual:Math.min(1000,integer(safeNum(v.actual))),m:safeNum(v.m),d:safeNum(v.d),sell:safeNum(v.sell)}});
 d.rows=raw.rows.map(r=>{if(!Array.isArray(r)||r.length!==5||!['IDR','SAR'].includes(r[2])||!['pax','group','all','tl'].includes(r[3]))throw Error('Komponen biaya tidak valid.');return [safeStr(r[0]),safeNum(r[1]),r[2],r[3],safeNum(r[4])]});
 d.flights=(Array.isArray(raw.flights)?raw.flights:[]).slice(0,100).map(f=>Object.fromEntries(flightKeys.map(([k])=>[k,safeStr(f?.[k])])));
 return d;
}
try{const saved=JSON.parse(window.v8Memory.getItem(SMART_KEY));if(saved&&Array.isArray(saved.packages)&&saved.packages.length&&saved.packages.length<=100&&saved.packages.some(p=>p.id===saved.active)){
 vault={active:saved.active,packages:saved.packages.map(p=>{const data=cleanData(p.data);return {id:String(p.id),data,smart:cleanSmart(data,p.smart),leads:Array.isArray(p.leads)?p.leads:[],finance:cleanFinance(p.finance),crm:cleanCRM(p.crm,p.finance)}})};
}}catch{}
if(!vault.packages.length){const initial=makePackage(state);vault={active:initial.id,packages:[initial]}}
function activePackage(){return vault.packages.find(p=>p.id===vault.active)}
function persistVault(){try{window.v8Memory.setItem(SMART_KEY,JSON.stringify(vault));if(typeof renderAdmin==='function')renderAdmin();if(typeof window.queueSync==='function')window.queueSync();$('packageStatus').textContent='Dalam sesi';return true}catch{$('packageStatus').textContent='Gagal menyimpan — unduh backup';return false}}
function saveCurrent(){activePackage().data=clone(state);persistVault()}
function packageList(){
 const options=vault.packages.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.data.name||'Paket tanpa nama')+(p.data.start?' · '+esc(p.data.start):'')+'</option>').join('');
 $('packagePicker').innerHTML=options;$('packagePicker').value=vault.active;
 $('deletePackage').disabled=vault.packages.length<=1;
 $('packageCompare').innerHTML=vault.packages.map(p=>{const a=calculate(p.data);return '<tr><td>'+esc(p.data.name||'Paket tanpa nama')+(p.id===vault.active?' <small>(aktif)</small>':'')+'</td><td>'+esc(p.data.start||'—')+'</td><td>'+a.p+'</td><td>'+(a.p?rp(a.hpp):'—')+'</td><td class="'+(a.profit<0?'negativeText':'positiveText')+'">'+rp(a.profit)+'</td></tr>'}).join('');
}
function setSmartInputs(){const c=activePackage().smart;document.querySelectorAll('[data-smart]').forEach(el=>el.value=c[el.dataset.smart]);const capacity=Math.max(0,integer(state.seats)-integer(state.tl));$('smBooked').max=capacity;$('smFree').max=capacity;$('smCancelled').max=integer(c.booked)}
function resetActiveSmart(){activePackage().smart=newSmart(state);setSmartInputs()}
function activate(id){if(!vault.packages.some(p=>p.id===id))return;vault.active=id;smartBusy=true;state=clone(activePackage().data);renderAll();smartBusy=false;setSmartInputs();syncSmart()}
function syncSmart(){if(smartBusy)return;saveCurrent();packageList();setSmartInputs();renderSmart();if(typeof refreshFinance==="function")refreshFinance()}
$('packagePicker').onchange=e=>{saveCurrent();activate(e.target.value)};
$('newPackage').onclick=()=>{if(vault.packages.length>=100)return toast('Maksimal 100 paket lokal.');const d=defaults();d.name='Paket Umroh '+(vault.packages.length+1);const p=makePackage(d);vault.packages.push(p);activate(p.id);toast('Paket baru dibuat.')};
$('copyPackage').onclick=()=>{if(vault.packages.length>=100)return toast('Maksimal 100 paket lokal.');saveCurrent();const p=makePackage(state,activePackage().smart);p.data.name=(state.name||'Paket')+' – Salinan';vault.packages.push(p);activate(p.id);toast('Paket diduplikat.')};
$('deletePackage').onclick=()=>{if(vault.packages.length<=1||!confirm('Hapus paket aktif beserta semua tagihan dan pembayaran? Unduh backup terlebih dahulu jika diperlukan.'))return;vault.packages=vault.packages.filter(p=>p.id!==vault.active);activate(vault.packages[0].id);toast('Paket dihapus.')};
function downloadSmart(name,body,type){const u=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('backupPackages').onclick=()=>{saveCurrent();downloadSmart('Umroh_Backup_Paket.json',JSON.stringify({format:'umrah-smart-v7',packages:vault.packages},null,2),'application/json')};
$('restorePackages').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5e6)throw Error('File terlalu besar (maks. 5 MB).');const v=JSON.parse(await f.text());if(!['umrah-smart-v4','umrah-smart-v6','umrah-smart-v7'].includes(v.format)||!Array.isArray(v.packages)||!v.packages.length||v.packages.length+vault.packages.length>100)throw Error('Backup tidak valid atau melampaui 100 paket.');const imported=v.packages.map(p=>{const d=cleanData(p.data);return {...makePackage(d,p.smart,p.finance),leads:Array.isArray(p.leads)?p.leads:[],crm:cleanCRM(p.crm,p.finance)}});if(!confirm('Impor '+imported.length+' paket beserta data keuangan sebagai salinan baru? Jangan impor ulang jika dapat menyebabkan pencatatan ganda.'))return;vault.packages.push(...imported);activate(imported[0].id);toast('Backup berhasil diimpor.')}catch(err){toast('Impor gagal: '+err.message)}finally{e.target.value=''}};
// Largest-remainder allocation preserves traveler totals; a selected single room type is exact.
function allocateMix(s,n,mix){
 const ix={quad:0,triple:1,double:2}[mix];if(ix!==undefined)return s.rooms.map((_,i)=>i===ix?n:0);
 const weights=s.rooms.map(r=>integer(r.pax)),sum=weights.reduce((a,b)=>a+b,0);if(!sum)return [n,0,0];
 const raw=weights.map(w=>n*w/sum),out=raw.map(Math.floor),order=raw.map((v,i)=>[v-out[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);let left=n-out.reduce((a,b)=>a+b,0);
 for(let i=0;i<left;i++)out[order[i%order.length][1]]++;return out;
}
function simulateSales(s,c,bookings=c.booked,rate=c.fx||s.kurs){
 const tl=integer(s.tl),seats=integer(s.seats),capacity=Math.max(0,seats-tl),free=Math.min(capacity,integer(c.free)),maxBookings=Math.max(0,capacity-free);
 // Bookings cannot exceed physical capacity (no assumed resale of canceled bookings).
 const booked=Math.min(maxBookings,integer(bookings)),cancel=Math.min(booked,integer(c.cancelled)),paid=booked-cancel,guests=paid+free,travel=guests+tl,unused=Math.max(0,seats-travel);
 const paidMix=allocateMix(s,paid,c.mix),freeMix=allocateMix(s,free,c.mix),discount=bound(c.discount,100)/100,commRate=bound(c.commPct,99)/100,saving=bound(s.saving,99)/100,target=bound(s.target,99)/100,kurs=num(rate);
 const roomCounts=s.rooms.map((r,i)=>{const required=Math.ceil((paidMix[i]+freeMix[i])/r.cap);const planned=Math.max(integer(r.actual),Math.ceil(integer(r.pax)/r.cap));return c.hotelMode==='locked'?Math.max(required,planned):required});
 const ticketPax=c.ticketMode==='block'?Math.max(guests,capacity):guests;
 const ticket=ticketPax*num(s.ticket)+tl*num(s.ticketTL);
 const hotel=s.rooms.reduce((v,r,i)=>v+roomCounts[i]*(num(r.m)*num(s.nightM)+num(r.d)*num(s.nightD))*kurs,0);
 const staff=(num(s.staffM)*num(s.nightM)*integer(s.staffRoomsM)+num(s.staffD)*num(s.nightD)*integer(s.staffRoomsD))*kurs;
 const ops=s.rows.reduce((sum,r)=>sum+num(r[1])*num(r[4])*(r[2]==='SAR'?kurs:1)*(r[3]==='pax'?guests:r[3]==='all'?travel:r[3]==='tl'?tl:1),0);
 const sunk=cancel*num(c.sunk),base=ticket+hotel+staff+ops+sunk,buffer=base*num(s.reserve)/100,cost=base+buffer;
 const listRevenue=s.rooms.reduce((sum,r,i)=>sum+paidMix[i]*num(r.sell),0),sales=listRevenue*(1-discount),retained=cancel*num(c.retention),revenue=sales+retained,commission=sales*commRate+paid*num(c.commFixed),save=revenue*saving,profit=revenue-cost-commission-save,margin=revenue?profit/revenue*100:0;
 const f=paid*num(c.commFixed),denom=1-saving-commRate, targetDen=denom-target;
 const netNeeded=denom>0?Math.max(0,(cost+f-retained*(1-saving))/denom):null;
 const targetNeeded=targetDen>0?Math.max(0,(cost+f-retained*(1-saving-target))/targetDen):null;
 const divide=v=>paid&&discount<1&&v!==null?v/(paid*(1-discount)):null;
 const maxDiscount=listRevenue>0&&targetNeeded!==null&&targetNeeded<=listRevenue?Math.max(0,Math.min(100,(1-targetNeeded/listRevenue)*100)):null;
 return {booked,cancel,paid,free,guests,travel,unused,capacity,maxBookings,kurs,ticket,hotel,staff,ops,sunk,buffer,cost,listRevenue,sales,retained,revenue,commission,save,profit,margin,roomCounts,paidMix,freeMix,breakEven:divide(netNeeded),targetPrice:divide(targetNeeded),maxDiscount};
}
function scenarioRows(s,c){const max=Math.max(0,integer(s.seats)-integer(s.tl)-Math.min(integer(c.free),Math.max(0,integer(s.seats)-integer(s.tl))));if(max>1000)return [];const points=[0,Math.floor(max*.25),Math.floor(max*.5),Math.floor(max*.75),20,25,30,35,39,integer(c.booked),max];const range=[...new Set(points.filter(x=>x>=0&&x<=max))].sort((a,b)=>a-b);return range.map(n=>simulateSales(s,c,n))}
function minBreakEven(s,c){const max=simulateSales(s,c).maxBookings;if(max>1000)return null;for(let n=0;n<=max;n++){const x=simulateSales(s,c,n);if(x.paid>0&&x.profit>=0)return x;}return null}
function values(c){return simulateSales(state,c)}
let smartReport=null;
function renderSmart(){
 const c=activePackage().smart,x=values(c),be=minBreakEven(state,c),cases=scenarioRows(state,c);smartReport={c:clone(c),x,be,cases};
 const label=(l,v)=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>';
 $('smartKpis').innerHTML=[label('Laba simulasi',rp(x.profit)),label('Minimum booking impas',be?be.booked+' booking':'Tidak tercapai'),label('Impas harga rata-rata (sebelum diskon)',x.breakEven===null?'—':rp(x.breakEven)),label('Margin simulasi',pct(x.margin))].join('');
 const pair=(l,v)=>'<div class="smart-line"><span>'+l+'</span><b>'+v+'</b></div>';
 $('smartResults').innerHTML=[pair('Jamaah bayar / gratis / TL',x.paid+' / '+x.free+' / '+integer(state.tl)),pair('Seat kosong',x.unused+' seat'),pair('Tiket dibayar',rp(x.ticket)),pair('Nilai seat kosong (sudah termasuk tiket)',rp(c.ticketMode==='block'?x.unused*num(state.ticket):0)),pair('Biaya kamar jamaah / petugas',rp(x.hotel+x.staff)),pair('Kamar Quad / Triple / Double',x.roomCounts.join(' / ')),pair('Biaya operasional',rp(x.ops)),pair('Biaya tambahan pembatalan',rp(x.sunk)),pair('Cadangan biaya',rp(x.buffer)),pair('Total modal (sebelum komisi tambahan)',rp(x.cost)),pair('Omzet setelah diskon',rp(x.sales)),pair('Dana batal ditahan',rp(x.retained)),pair('Komisi tambahan',rp(x.commission)),pair('Saving',rp(x.save)),pair('Laba bersih simulasi',rp(x.profit)),pair('Harga rata-rata untuk target margin (sebelum diskon)',x.targetPrice===null?'—':rp(x.targetPrice)),pair('Diskon maksimum untuk target margin',x.maxDiscount===null?'Tidak tercapai pada harga daftar':pct(x.maxDiscount))].join('');
 const warnings=[];if(c.booked>x.maxBookings)warnings.push('Booking melebihi kapasitas setelah seat gratis dan TL; simulasi dibatasi '+x.maxBookings+'.');if(c.free>x.capacity)warnings.push('Jamaah gratis melebihi kapasitas; simulasi dibatasi.');if(c.cancelled>x.booked)warnings.push('Jumlah batal dibatasi jumlah booking.');if(integer(state.tl)>integer(state.seats))warnings.push('TL melebihi kapasitas seat; perbaiki data paket.');if(x.maxBookings>1000)warnings.push('Gunakan maksimum 1.000 seat untuk analisis okupansi.');if(!x.paid)warnings.push('Tidak ada jamaah bayar yang terbang.');if(c.commPct+num(state.saving)>=100)warnings.push('Komisi persentase + saving mencapai 100%; harga impas tidak dapat dihitung.');if(c.commPct+num(state.saving)+num(state.target)>=100)warnings.push('Komisi persentase + saving + target margin harus di bawah 100%.');if(c.commFixed||c.commPct)warnings.push('Komisi tambahan tidak menggantikan Fee Jamaah di rincian biaya.');$('smartWarning').textContent=warnings.join(' ');
 $('occupancyRows').innerHTML=cases.map(y=>'<tr'+(y.booked===x.booked?' class="smart-selected"':'')+'><td>'+y.booked+'</td><td>'+y.paid+' / '+y.travel+'</td><td>'+y.unused+'</td><td>'+rp(y.cost+y.commission)+'</td><td>'+rp(y.revenue)+'</td><td class="'+(y.profit<0?'negativeText':'positiveText')+'">'+rp(y.profit)+'</td><td>'+(y.breakEven===null?'—':rp(y.breakEven))+'</td></tr>').join('');
 const maxAbs=Math.max(1,...cases.map(y=>Math.abs(y.profit)));$('smartCurve').innerHTML=cases.map(y=>'<div class="smart-bar-row"><span>'+y.booked+'</span><div class="smart-bar-track"><div class="'+(y.profit<0?'loss':'gain')+'" style="width:'+Math.abs(y.profit)/maxAbs*100+'%"></div></div><b class="'+(y.profit<0?'negativeText':'positiveText')+'">'+rp(y.profit)+'</b></div>').join('');
 const fx=[-.1,-.05,0,.05,.1].map(d=>({d,y:simulateSales(state,c,c.booked,x.kurs*(1+d))}));$('fxRows').innerHTML=fx.map(({d,y})=>'<tr><td>'+(d===0?'Kurs simulasi':(d>0?'+':'')+Math.round(d*100)+'%')+'</td><td>'+rp(y.kurs)+'</td><td>'+rp(y.cost)+'</td><td>'+rp(y.profit)+'</td><td>'+rp(y.profit-x.profit)+'</td></tr>').join('');
if(typeof refreshSupplier==="function")refreshSupplier();
}
document.querySelectorAll('[data-smart]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',e=>{const key=el.dataset.smart,c=activePackage().smart;c[key]=el.tagName==='SELECT'?el.value:num(el.value);const cleaned=cleanSmart(state,c);activePackage().smart=cleaned;if(el.tagName!=='SELECT'&&Number(el.value)!==cleaned[key]&&el.value!=='')el.value=cleaned[key];persistVault();renderSmart()}));
$('smartReset').onclick=()=>{resetActiveSmart();setSmartInputs();persistVault();renderSmart();toast('Simulasi kembali ke asumsi awal.')};
function smartCSV(rows){return rows.map(r=>r.map(v=>{let s=String(v??'');if(typeof v!=='number'&&/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}).join(';')).join('\r\n')}
$('smartCsv').onclick=()=>{const {c,x,be,cases}=smartReport;const rows=[['Paket',state.name],['Kontrak tiket',c.ticketMode],['Kontrak hotel',c.hotelMode],['Kurs simulasi',x.kurs],['Diskon (%)',c.discount],['Komisi tambahan (%)',c.commPct],['Komisi per jamaah',c.commFixed],['Booking batal',c.cancelled],['Dana batal ditahan per orang',c.retention],['Biaya tambahan batal per orang',c.sunk],['Booking minimum impas',be?.booked??'Tidak tercapai'],[],['Booking','Jamaah bayar','Terbang','Seat kosong','Modal','Komisi','Omzet','Saving','Laba','Impas harga sebelum diskon'],...cases.map(y=>[y.booked,y.paid,y.travel,y.unused,Math.round(y.cost),Math.round(y.commission),Math.round(y.revenue),Math.round(y.save),Math.round(y.profit),y.breakEven===null?'—':Math.round(y.breakEven)])];downloadSmart('Simulasi_Okupansi_Umroh.csv','\ufeff'+smartCSV(rows),'text/csv;charset=utf-8')};
function buildSmartAppendix(){if(!smartReport)return '';const {c,x,be,cases}=smartReport;const pair=(l,v)=>'<div class="pr-pair"><span>'+esc(l)+'</span><b>'+esc(v)+'</b></div>';const f=v=>v===null?'—':rp(v);
 return '<section class="pr-section pr-detail"><h2>Lampiran simulasi penjualan &amp; risiko</h2><p class="pr-note">Simulasi independen, tidak mengubah HPP laporan utama. Kontrak tiket '+esc(c.ticketMode==='block'?'blok penuh':'sesuai terbang')+'; kamar '+esc(c.hotelMode==='locked'?'rencana terikat':'sesuai aktual')+'; kurs '+rp(x.kurs)+'/SAR. Diskon '+pct(c.discount)+'; tambahan komisi '+pct(c.commPct)+' + '+rp(c.commFixed)+'/jamaah bayar.</p><div class="pr-summary">'+[['Booking / batal / bayar',x.booked+' / '+x.cancel+' / '+x.paid],['Gratis / TL / total terbang',x.free+' / '+integer(state.tl)+' / '+x.travel],['Nilai seat kosong (termasuk modal)',rp(c.ticketMode==='block'?x.unused*num(state.ticket):0)],['Biaya modal',rp(x.cost)],['Komisi tambahan',rp(x.commission)],['Omzet setelah diskon + dana batal',rp(x.revenue)],['Saving',rp(x.save)],['Laba',rp(x.profit)],['Minimum booking impas',be?be.booked:'Tidak tercapai'],['Harga impas rata-rata sebelum diskon',f(x.breakEven)],['Harga target margin sebelum diskon',f(x.targetPrice)],['Diskon maksimum target margin',x.maxDiscount===null?'Tidak tercapai':pct(x.maxDiscount)]].map(r=>pair(...r)).join('')+'</div><h3>Perbandingan okupansi</h3><table class="pr-table"><thead><tr><th>Booking</th><th>Bayar / terbang</th><th>Modal + komisi</th><th>Omzet</th><th>Laba</th></tr></thead><tbody>'+cases.map(y=>'<tr><td>'+y.booked+'</td><td>'+y.paid+' / '+y.travel+'</td><td>'+rp(y.cost+y.commission)+'</td><td>'+rp(y.revenue)+'</td><td>'+rp(y.profit)+'</td></tr>').join('')+'</tbody></table></section>';
}
activate(vault.active);
