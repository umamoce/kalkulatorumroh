'use strict';
const SUP_KEY='umrah-suppliers-v5';
const supTargets=[
 ['ticket','Tiket jamaah','IDR','pax'],['ticketTL','Tiket TL','IDR','tl'],
 ...['m','d'].flatMap(city=>['Quad','Triple','Double'].map((label,i)=>[city+i,'Hotel '+(city==='m'?'Makkah':'Madinah')+' '+label,'SAR','room'])),
 ['staffM','Hotel petugas Makkah','SAR','room'],['staffD','Hotel petugas Madinah','SAR','room'],['ops','Biaya operasional','',null]
];
const basisLabels={pax:'Per jamaah',tl:'Per TL',room:'Per kamar / malam',group:'Per grup',all:'Jamaah + TL'};
const getTarget=k=>supTargets.find(t=>t[0]===k);
const supNorm=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
const supText=(v,n=400)=>String(v??'').trim().slice(0,n);
const supDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v))&&!isNaN(Date.parse(v))?String(v):'';
const todaySup=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const supAmount=v=>Number.isFinite(Number(v))?Math.min(1e12,Math.max(0,Number(v))):0;
const supFmt=(v,c)=>c==='SAR'?'SAR '+Number(v).toLocaleString('id-ID',{maximumFractionDigits:4}):rp(v);
let supBook={suppliers:[],quotes:[],history:[]}, editingSupplier='', supPlan=[],supSignature='';
function validateBook(b){
 if(!b||!Array.isArray(b.suppliers)||!Array.isArray(b.quotes)||b.suppliers.length>200||b.quotes.length>1000)throw Error('Format atau kapasitas backup supplier tidak valid.');
 const suppliers=b.suppliers.map(x=>({id:supText(x?.id,100),name:supText(x?.name,150),category:supText(x?.category,100),contact:supText(x?.contact,150),notes:supText(x?.notes,300),archived:!!x?.archived}));
 if(suppliers.some(s=>!s.id||!s.name)||new Set(suppliers.map(s=>s.id)).size!==suppliers.length)throw Error('Identitas supplier tidak valid.');
 const ids=new Set(suppliers.map(s=>s.id));
 const quotes=b.quotes.map(x=>{const q={id:supText(x?.id,100),supplierId:supText(x?.supplierId,100),target:supText(x?.target,20),scope:supText(x?.scope,180),basis:supText(x?.basis,20),price:supAmount(x?.price),currency:supText(x?.currency,3),date:supDate(x?.date),expires:supDate(x?.expires),start:supDate(x?.start),end:supDate(x?.end),min:Math.min(1000,integer(supAmount(x?.min))),terms:supText(x?.terms,400),verified:!!x?.verified,verifiedFor:Array.isArray(x?.verifiedFor)?x.verifiedFor.map(v=>supText(v,100)).filter(Boolean).slice(0,100):[],archived:!!x?.archived};
 if(!q.id||!ids.has(q.supplierId)||!getTarget(q.target)||!q.scope||!q.price||!q.date||!q.terms||!['SAR','IDR'].includes(q.currency)||!['pax','tl','room','group','all'].includes(q.basis)||q.target!=='ops'&&q.basis!==getTarget(q.target)[3]||q.target==='ops'&&q.basis==='room')throw Error('Data penawaran tidak valid.');
 return q});
 if(new Set(quotes.map(q=>q.id)).size!==quotes.length)throw Error('Identitas penawaran ganda.');
 const history=(Array.isArray(b.history)?b.history:[]).slice(-1000).map(h=>({date:supText(h?.date,32),packageId:supText(h?.packageId,100),packageName:supText(h?.packageName,150),supplier:supText(h?.supplier,150),component:supText(h?.component,180),scope:supText(h?.scope,180),before:supText(h?.before,100),after:supText(h?.after,100),quoteDate:supText(h?.quoteDate,20)}));
 return {suppliers,quotes,history};
}
try{const raw=window.v8Memory.getItem(SUP_KEY);if(raw)supBook=validateBook(JSON.parse(raw))}catch{}
function saveSup(){try{window.v8Memory.setItem(SUP_KEY,JSON.stringify(supBook));if(typeof renderAdmin==='function')renderAdmin();if(typeof window.queueSync==='function')window.queueSync();$('supplierStatus').textContent='Dalam sesi';return true}catch{$('supplierStatus').textContent='Gagal menyimpan — backup sekarang';return false}}
const supplierOf=q=>supBook.suppliers.find(s=>s.id===q.supplierId);
function verificationToken(s=state){
 const identity=JSON.stringify([s.start,s.end,s.airline,s.flights,s.hotelM,s.hotelD,s.nightM,s.nightD,s.rows.map(r=>[supNorm(r[0]),r[3],r[4]])]);
 let h=2166136261;for(let i=0;i<identity.length;i++){h^=identity.charCodeAt(i);h=Math.imul(h,16777619)}
 return activePackage().id+':'+(h>>>0).toString(16);
}
function quoteStatus(q,s=state,now=todaySup()){
 const reasons=[];
 if(q.archived||!supplierOf(q)||supplierOf(q).archived)reasons.push('Diarsipkan');
 if(!q.verified||!q.verifiedFor?.includes(verificationToken(s)))reasons.push('Belum diverifikasi untuk paket aktif');
 if(!q.expires)reasons.push('Masa berlaku belum diisi');else if(q.expires<now)reasons.push('Kedaluwarsa');
 if(q.date>now)reasons.push('Tanggal penawaran di masa depan');
 if(q.expires&&q.date>q.expires)reasons.push('Tanggal penawaran melewati masa berlaku');
 if(!s.start||!s.end||s.start>s.end)reasons.push('Tanggal paket belum lengkap');
 else if(!q.start||!q.end)reasons.push('Periode layanan belum diisi');
 else if(q.start>s.start||q.end<s.end||q.start>q.end)reasons.push('Periode tidak mencakup paket');
 if(calculate(s).p<q.min)reasons.push('Minimum jamaah belum terpenuhi');
 if(!num(s.kurs)||!Number.isFinite(num(s.kurs)))reasons.push('Kurs belum valid');
 if(q.target==='ops'){const matches=s.rows.filter(r=>supNorm(r[0])===supNorm(q.scope)&&r[3]===q.basis);if(matches.length!==1)reasons.push(matches.length?'Nama biaya ganda; cocokkan dahulu':'Nama/satuan biaya tidak cocok')}
 return {ok:reasons.length===0,reasons};
}
function quoteIDR(q,s=state){return q.price*(q.currency==='SAR'?num(s.kurs):1)}
function quoteDestination(q,s=state){
 if(q.target==='ops'){const i=s.rows.findIndex(r=>supNorm(r[0])===supNorm(q.scope)&&r[3]===q.basis);return i<0?null:'ops:'+i}
 return q.target;
}
function currentQuoteRate(q,s=state){
 const dest=quoteDestination(q,s);if(!dest)return null;
 if(dest.startsWith('ops:')){const r=s.rows[Number(dest.split(':')[1])];return {value:num(r[1]),currency:r[2]}}
 const t=getTarget(q.target);
 return {value:/^[md][0-2]$/.test(dest)?num(s.rooms[Number(dest[1])][dest[0]]):num(s[dest]),currency:t[2]};
}
function convertedQuote(q,s=state){const dest=quoteDestination(q,s);if(!dest||!num(s.kurs))return null;const currency=q.target==='ops'?q.currency:getTarget(q.target)[2];return {currency,value:currency==='SAR'?quoteIDR(q,s)/num(s.kurs):quoteIDR(q,s)}}
function putQuote(s,q){
 const dest=quoteDestination(q,s), rate=convertedQuote(q,s);if(!dest||!rate)throw Error('Komponen atau kurs tidak cocok.');
 if(dest.startsWith('ops:')){const r=s.rows[Number(dest.split(':')[1])];r[1]=rate.value;r[2]=rate.currency;}
 else if(/^[md][0-2]$/.test(dest))s.rooms[Number(dest[1])][dest[0]]=rate.value;
 else s[dest]=rate.value;
 return s;
}
function simulateQuotes(s,quotes,now=todaySup()){
 const copy=clone(s), used=new Set();
 for(const q of quotes){const status=quoteStatus(q,s,now),dest=quoteDestination(q,s);if(!status.ok||!dest||used.has(dest))throw Error('Penawaran tidak layak atau komponen telah dipilih.');used.add(dest);putQuote(copy,q)}
 return {copy,before:calculate(s),after:calculate(copy)};
}
function clearSupForm(){editingSupplier='';['supName','supContact','supNotes'].forEach(id=>$(id).value='');$('supCategory').value='Maskapai / tiket';$('saveSupplier').textContent='+ Tambah supplier';$('cancelSupplierEdit').hidden=true}
function updateBasis(){
 const target=getTarget($('qTarget').value)||supTargets[0],bs=target[0]==='ops'?['pax','group','all','tl']:[target[3]];
 $('qBasis').innerHTML=bs.map(b=>'<option value="'+b+'">'+basisLabels[b]+'</option>').join('');
}
function clearQuoteForm(){['qScope','qPrice','qExpires','qStart','qEnd','qTerms'].forEach(id=>$(id).value='');$('qDate').value=todaySup();$('qMin').value=0;$('qVerified').checked=false;$('qCurrency').value='IDR';$('qTarget').value='ticket';updateBasis()}
function renderSuppliers(){
 const selected=$('qSupplier').value;
 $('qSupplier').innerHTML='<option value="">Pilih supplier</option>'+supBook.suppliers.filter(s=>!s.archived).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('');
 if(supBook.suppliers.some(s=>s.id===selected&&!s.archived))$('qSupplier').value=selected;
 $('saveQuote').disabled=!supBook.suppliers.some(s=>!s.archived);
 $('supRows').innerHTML=supBook.suppliers.length?supBook.suppliers.map(s=>'<tr><td><b>'+esc(s.name)+'</b><small>'+(s.archived?'Diarsipkan':'Aktif')+'</small></td><td>'+esc(s.category)+'</td><td>'+esc(s.contact||'—')+'<small>'+esc(s.notes)+'</small></td><td>'+supBook.quotes.filter(q=>q.supplierId===s.id).length+'</td><td><button class="secondary small-action" data-sup-edit="'+esc(s.id)+'">Edit</button> <button class="secondary small-action" data-sup-toggle="'+esc(s.id)+'">'+(s.archived?'Aktifkan':'Arsipkan')+'</button></td></tr>').join(''):'<tr><td colspan="5">Belum ada supplier. Tambahkan pemasok dari penawaran nyata.</td></tr>';
}
$('supplierForm').onsubmit=e=>{e.preventDefault();const name=supText($('supName').value,150);if(!name)return;let old=supBook.suppliers.find(s=>s.id===editingSupplier);if(!old&&supBook.suppliers.length>=200)return toast('Kapasitas 200 supplier tercapai.');
 const details={name,category:supText($('supCategory').value,100),contact:supText($('supContact').value,150),notes:supText($('supNotes').value,300)};
 if(old)Object.assign(old,details);else supBook.suppliers.push({id:smartId(),...details,archived:false});clearSupForm();saveSup();renderSuppliers();renderQuotes();toast('Supplier tersimpan.')};
$('cancelSupplierEdit').onclick=clearSupForm;
$('qTarget').onchange=updateBasis;
$('clearQuote').onclick=clearQuoteForm;
$('quoteForm').onsubmit=e=>{
 e.preventDefault();if(supBook.quotes.length>=1000)return toast('Kapasitas 1.000 penawaran tercapai.');
 const q={id:smartId(),supplierId:$('qSupplier').value,target:$('qTarget').value,scope:supText($('qScope').value,180),basis:$('qBasis').value,price:supAmount($('qPrice').value),currency:$('qCurrency').value,date:supDate($('qDate').value),expires:supDate($('qExpires').value),start:supDate($('qStart').value),end:supDate($('qEnd').value),min:Math.min(1000,integer($('qMin').value)),terms:supText($('qTerms').value,400),verified:$('qVerified').checked,verifiedFor:$('qVerified').checked?[verificationToken()]:[],archived:false};
 try{if(!supplierOf(q)||supplierOf(q).archived)throw Error('Supplier tidak aktif.');if(!q.scope||!q.terms||!q.price||!q.date||!getTarget(q.target))throw Error('Lengkapi data penawaran.');if(q.expires&&q.expires<q.date||q.start&&q.end&&q.start>q.end)throw Error('Periksa urutan tanggal.');validateBook({...supBook,quotes:[...supBook.quotes,q]});supBook.quotes.push(q);saveSup();clearQuoteForm();renderSuppliers();renderQuotes();toast('Penawaran disimpan sebagai histori.')}catch(err){toast(err.message)}
};
const groupKey=q=>[q.target,q.basis,supNorm(q.scope)].join('|');
function renderQuotes(){
 const active=supBook.quotes.filter(q=>!q.archived&&!supplierOf(q)?.archived), eligible=active.filter(q=>quoteStatus(q).ok), best=new Map();
 eligible.forEach(q=>{const k=groupKey(q),prior=best.get(k);if(!prior||quoteIDR(q)<quoteIDR(prior))best.set(k,q)});
 $('supplierKpis').innerHTML=[['Supplier aktif',supBook.suppliers.filter(s=>!s.archived).length],['Riwayat tarif',supBook.quotes.length],['Layak simulasi',eligible.length],['Tarif terpilih',supPlan.length]].map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join('');
 const search=supNorm($('quoteSearch').value),filter=$('quoteFilterTarget').value,status=$('quoteFilterStatus').value;
 const qs=supBook.quotes.filter(q=>(filter==='all'||q.target===filter)&&(status==='all'||status==='eligible'&&quoteStatus(q).ok||status==='active'&&!q.archived&&!supplierOf(q)?.archived)&&(!search||supNorm([supplierOf(q)?.name,q.scope,q.terms].join(' ')).includes(search))).sort((a,b)=>groupKey(a).localeCompare(groupKey(b))||quoteIDR(a)-quoteIDR(b)||b.date.localeCompare(a.date));
 $('quoteRows').innerHTML=qs.length?qs.map(q=>{const st=quoteStatus(q),lowest=st.ok&&best.get(groupKey(q))?.id===q.id&&eligible.filter(v=>groupKey(v)===groupKey(q)).length>1;
 return '<tr><td><b>'+esc(supplierOf(q)?.name||'—')+'</b><small>'+esc(getTarget(q.target)[1])+' · '+esc(q.scope)+'</small><small>'+esc(basisLabels[q.basis])+'</small></td><td>'+esc(supFmt(q.price,q.currency))+'</td><td>'+rp(quoteIDR(q))+(lowest?'<small class="sup-good">Terendah dalam lingkup</small>':'')+'</td><td>'+esc(q.date)+'<small>Valid hingga '+esc(q.expires||'—')+'; layanan '+esc(q.start||'—')+' – '+esc(q.end||'—')+'</small><small>Min. '+q.min+' pax · '+esc(q.terms)+'</small></td><td><span class="audit-badge '+(st.ok?'essential':'review')+'">'+(st.ok?'Layak simulasi':'Periksa')+'</span><small>'+esc(st.reasons.join('; '))+'</small></td><td><button class="secondary small-action" data-quote-pick="'+esc(q.id)+'" '+(st.ok?'':'disabled')+'>Simulasikan</button><button class="secondary small-action" data-quote-copy="'+esc(q.id)+'">Tarif baru</button><button class="secondary small-action" data-quote-verify="'+esc(q.id)+'" '+(!q.archived&&!supplierOf(q)?.archived?'':'disabled')+'>Verifikasi paket</button><button class="secondary small-action" data-quote-toggle="'+esc(q.id)+'">'+(q.archived?'Aktifkan':'Arsipkan')+'</button></td></tr>'}).join(''):'<tr><td colspan="6">Tidak ada penawaran sesuai filter. Isi tarif kontrak supplier.</td></tr>';
 renderSupPlan();renderHistory();
}
function renderSupPlan(){
 const selected=supPlan.map(id=>supBook.quotes.find(q=>q.id===id)).filter(Boolean);const valid=[],used=new Set();
 for(const q of selected){const dest=quoteDestination(q);if(quoteStatus(q).ok&&dest&&!used.has(dest)){valid.push(q);used.add(dest)}}
 supPlan=valid.map(q=>q.id);
 const rows=valid.map(q=>{const old=currentQuoteRate(q),next=convertedQuote(q);return '<tr><td>'+esc(getTarget(q.target)[1])+'<small>'+esc(q.scope)+'</small></td><td>'+esc(supplierOf(q).name)+'</td><td>'+esc(supFmt(old.value,old.currency))+'</td><td>'+esc(supFmt(next.value,next.currency))+'</td><td><button class="secondary small-action" data-sup-remove="'+esc(q.id)+'">Lepas</button></td></tr>'});
 $('supplierPlan').innerHTML=rows.length?'<div class="overflow"><table><thead><tr><th>Komponen</th><th>Supplier</th><th>Tarif dasar</th><th>Tarif usulan</th><th></th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>':'<p class="muted">Belum ada tarif terpilih. Klik Simulasikan pada penawaran yang layak.</p>';
 const pair=(l,v)=>'<div class="audit-line"><span>'+esc(l)+'</span><b>'+esc(v)+'</b></div>';
 const x=simulateQuotes(state,valid),c=activePackage().smart,y0=simulateSales(state,c),y1=simulateSales(x.copy,c);
 const q0=x.before.prices[0].rec,q1=x.after.prices[0].rec;
 $('supplierResult').innerHTML='<h3>Perbandingan dari tarif terpilih</h3>'+pair('HPP dasar / jamaah',x.before.p?rp(x.before.hpp):'—')+pair('HPP simulasi / jamaah',x.after.p?rp(x.after.hpp):'—')+pair('Pengurangan modal dasar (negatif = lebih mahal)',rp(x.before.total-x.after.total))+pair('Harga rekomendasi Quad awal',x.before.p&&q0!==null?rp(q0):'—')+pair('Harga rekomendasi Quad simulasi',x.after.p&&q1!==null?rp(q1):'—')+pair('Laba Smart Calculator sebelum',rp(y0.profit))+pair('Laba Smart Calculator sesudah',rp(y1.profit))+(valid.some(q=>q.min>y1.paid)?'<p class="alert">Skenario penjualan di bawah minimum jamaah salah satu penawaran; tarif tersebut mungkin tidak berlaku.</p>':'')+'<p class="muted">Proyeksi memakai asumsi paket dan simulasi penjualan aktif. Tarif lintas mata uang disetarakan pada kurs dasar; nilai kontrak harus dikonfirmasi. Konversi mengikuti mata uang dasar kalkulator (tiket IDR, hotel SAR); risiko kurs aktual kontrak lintas mata uang perlu diperiksa. Kombinasi penawaran mungkin memiliki syarat penggabungan yang berbeda.</p>';
 $('applySupPlan').disabled=!valid.length;
}
function renderHistory(){
 const source=supBook.history.slice().reverse();
 $('supHistory').innerHTML=source.length?source.map(h=>'<tr><td>'+esc(h.date)+'</td><td>'+esc(h.packageName)+'</td><td>'+esc(h.supplier)+'<small>'+esc(h.component)+' · '+esc(h.scope)+' · '+esc(h.quoteDate)+'</small></td><td>'+esc(h.before)+' → '+esc(h.after)+'</td></tr>').join(''):'<tr><td colspan="4">Belum ada penerapan tarif.</td></tr>';
}
$('supRows').addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;const s=supBook.suppliers.find(s=>s.id===(t.dataset.supEdit||t.dataset.supToggle));if(!s)return;
 if(t.dataset.supEdit){editingSupplier=s.id;$('supName').value=s.name;$('supCategory').value=s.category;$('supContact').value=s.contact;$('supNotes').value=s.notes;$('saveSupplier').textContent='Simpan perubahan';$('cancelSupplierEdit').hidden=false;$('supName').focus()}
 else {s.archived=!s.archived;saveSup();renderSuppliers();renderQuotes()}
});
$('quoteRows').addEventListener('click',e=>{
 const t=e.target.closest('button');if(!t)return;const q=supBook.quotes.find(q=>q.id===(t.dataset.quotePick||t.dataset.quoteCopy||t.dataset.quoteVerify||t.dataset.quoteToggle));if(!q)return;
 if(t.dataset.quotePick){if(!quoteStatus(q).ok)return toast('Penawaran tidak layak.');const dest=quoteDestination(q);supPlan=supPlan.filter(id=>quoteDestination(supBook.quotes.find(v=>v.id===id))!==dest);supPlan.push(q.id);renderQuotes();toast('Tarif ditambahkan ke simulasi.')}
 else if(t.dataset.quoteVerify){if(q.archived||supplierOf(q)?.archived)return; if(!confirm('Apakah cakupan, hotel/rute, satuan, syarat, dan ketersediaan penawaran ini telah diperiksa ulang untuk paket '+(state.name||'aktif')+'?'))return;q.verified=true;q.verifiedFor=[...new Set([...(q.verifiedFor||[]),verificationToken()])].slice(-100);saveSup();renderQuotes();toast('Verifikasi lingkup dicatat untuk paket aktif.')}
 else if(t.dataset.quoteCopy){if(supplierOf(q)?.archived)return toast('Aktifkan supplier sebelum membuat tarif baru.');$('qSupplier').value=q.supplierId;$('qTarget').value=q.target;updateBasis();$('qBasis').value=q.basis;$('qScope').value=q.scope;$('qPrice').value=q.price;$('qCurrency').value=q.currency;$('qDate').value=todaySup();$('qExpires').value=q.expires;$('qStart').value=q.start;$('qEnd').value=q.end;$('qMin').value=q.min;$('qTerms').value=q.terms;$('qVerified').checked=false;$('qPrice').focus();toast('Form disalin. Ubah tarif dan verifikasi sebelum simpan.')}
 else {q.archived=!q.archived;saveSup();renderQuotes()}
});
$('supplierPlan').addEventListener('click',e=>{const t=e.target.closest('[data-sup-remove]');if(t){supPlan=supPlan.filter(id=>id!==t.dataset.supRemove);renderQuotes()}});
$('resetSupPlan').onclick=()=>{supPlan=[];renderQuotes()};
$('applySupPlan').onclick=()=>{
 const valid=supPlan.map(id=>supBook.quotes.find(q=>q.id===id)).filter(Boolean);
 if(!valid.length)return;
 try{const x=simulateQuotes(state,valid);if(!confirm('Terapkan '+valid.length+' tarif ke paket aktif? HPP asli akan berubah. Pastikan cakupan, ketersediaan dan kurs sudah disetujui.'))return;
 const logs=valid.map(q=>{const old=currentQuoteRate(q),n=convertedQuote(q);return {date:todaySup(),packageId:activePackage().id,packageName:supText(state.name,150),supplier:supplierOf(q).name,component:getTarget(q.target)[1],scope:q.scope,before:supFmt(old.value,old.currency),after:supFmt(n.value,n.currency),quoteDate:q.date}});
 supBook.history.push(...logs);supBook.history=supBook.history.slice(-1000);saveSup();state=x.copy;supPlan=[];renderAll();toast('Tarif diterapkan pada paket aktif. Riwayat tercatat.')}catch(e){toast(e.message)}
};
['quoteFilterTarget','quoteFilterStatus','quoteSearch'].forEach(id=>$(id).addEventListener(id==='quoteSearch'?'input':'change',renderQuotes));
$('backupSup').onclick=()=>{downloadSmart('Umroh_Backup_Supplier.json',JSON.stringify({format:'umrah-supplier-v5',...supBook},null,2),'application/json')};
$('restoreSup').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>5e6)throw Error('File terlalu besar.');const raw=JSON.parse(await f.text());if(raw.format!=='umrah-supplier-v5')throw Error('Format backup salah.');const b=validateBook(raw);if(b.suppliers.length+supBook.suppliers.length>200||b.quotes.length+supBook.quotes.length>1000)throw Error('Kapasitas terlampaui.');if(!confirm('Impor '+b.suppliers.length+' supplier dan '+b.quotes.length+' penawaran sebagai salinan?'))return;const map=new Map();b.suppliers.forEach(s=>{const id=smartId();map.set(s.id,id);supBook.suppliers.push({...s,id})});b.quotes.forEach(q=>supBook.quotes.push({...q,id:smartId(),supplierId:map.get(q.supplierId),verified:false,verifiedFor:[]}));supBook.history.push(...b.history.map(h=>({...h,packageId:''})));supBook.history=supBook.history.slice(-1000);saveSup();renderSuppliers();renderQuotes();toast('Backup supplier diimpor.')}catch(e){toast('Impor gagal: '+e.message)}finally{e.target.value=''}};
function refreshSupplier(){const sig=JSON.stringify([activePackage().id,state]);if(sig!==supSignature){supSignature=sig;supPlan=[]}renderQuotes()}
function buildSupplierAppendix(){
 const entries=supBook.history.filter(h=>h.packageId===activePackage().id).slice(-15).reverse();if(!entries.length&&!supPlan.length)return '';
 const plan=supPlan.map(id=>supBook.quotes.find(q=>q.id===id)).filter(q=>q&&quoteStatus(q).ok);
 const table=(headers,rows)=>'<table class="pr-table"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 let out='<section class="pr-section pr-detail"><h2>Lampiran supplier &amp; histori tarif</h2><p class="pr-note">Riwayat penerapan merupakan catatan perubahan tarif, bukan konfirmasi booking. Harga setelahnya bisa diedit kembali di kalkulator.</p>';
 if(entries.length)out+=table(['Tanggal','Supplier / komponen','Lingkup','Sebelum','Sesudah'],entries.map(h=>[h.date,h.supplier+' · '+h.component,h.scope,h.before,h.after]));
 if(plan.length){const x=simulateQuotes(state,plan);out+='<h3>Usulan belum diterapkan</h3>'+table(['Supplier','Komponen','Lingkup layanan','Tarif'],plan.map(q=>[supplierOf(q).name,getTarget(q.target)[1],q.scope,supFmt(q.price,q.currency)]))+'<p class="pr-note">HPP asli '+rp(x.before.hpp)+'; HPP simulasi '+rp(x.after.hpp)+'; perbedaan modal '+rp(x.before.total-x.after.total)+'.</p>'}
 return out+'</section>';
}
$('qTarget').innerHTML=supTargets.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join('');
$('quoteFilterTarget').innerHTML='<option value="all">Semua komponen</option>'+supTargets.map(t=>'<option value="'+t[0]+'">'+t[1]+'</option>').join('');
$('quoteFilterTarget').value='all';$('quoteFilterStatus').value='active';clearQuoteForm();renderSuppliers();refreshSupplier();saveSup();

function buildSupplierAIContext(){
 const qs=supPlan.map(id=>supBook.quotes.find(q=>q.id===id)).filter(q=>q&&quoteStatus(q).ok);
 if(!qs.length)return null;
 const x=simulateQuotes(state,qs),c=activePackage().smart;
 return {note:'Usulan supplier belum diterapkan; nama dan kontak supplier tidak dikirim. Lingkup dan tarif diambil dari penawaran yang dipilih manual.',beforeHpp:x.before.hpp,afterHpp:x.after.hpp,beforeCost:x.before.total,afterCost:x.after.total,afterProfit:simulateSales(x.copy,c).profit,quotes:qs.map(q=>({component:getTarget(q.target)[1],basis:q.basis,amount:q.price,currency:q.currency,expiry:q.expires,minimumPax:q.min,serviceFrom:q.start,serviceTo:q.end}))};
}
