'use strict';
function renderAdmin(){
 const list=vault.packages.map(p=>{
  const people=p.crm||[],seats=Math.max(0,p.data.seats-p.data.tl);
  return {p,n:people.length,seats,doc:people.filter(j=>!j.docs.every(Boolean)).length,room:people.filter(j=>!j.room).length,f:finTotals(p.finance)};
 });
 const sum=fn=>list.reduce((n,r)=>n+fn(r),0);
 const cards=[['Booking',sum(r=>r.n),list.length+' paket'],['Dokumen belum lengkap',sum(r=>r.doc),sum(r=>r.room)+' belum punya kamar'],['Piutang',rp(sum(r=>r.f.receivable)),rp(sum(r=>r.f.overIn))+' lewat tempo'],['Saldo kas',rp(sum(r=>r.f.cash)),rp(sum(r=>r.f.payable))+' utang']];
 $('adminCards').innerHTML=cards.map(([label,value,detail])=>'<article><span>'+label+'</span><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small></article>').join('');
 $('adminRows').innerHTML=list.sort((a,b)=>(a.p.data.start||'9999').localeCompare(b.p.data.start||'9999')).map(({p,n,seats,doc,f})=>
 '<tr><td><button class="secondary" data-package="'+esc(p.id)+'">'+esc(p.data.name||'Paket')+'</button></td><td>'+esc(p.data.start||'Belum diatur')+'</td><td>'+n+' / '+seats+' <progress max="'+Math.max(1,seats)+'" value="'+n+'"></progress></td><td>'+doc+'</td><td>'+rp(f.receivable)+'</td></tr>').join('');
 if($('adminSearch').value)$('adminSearch').oninput({target:$('adminSearch')});
 renderBusiness9();
}
$('adminRows').onclick=e=>{
 const id=e.target.dataset.package;
 if(id){activate(id);$('crm').scrollIntoView({block:'start'})}
};
$('adminSearch').oninput=e=>{
 for(const row of $('adminRows').querySelectorAll('tr'))row.hidden=!row.textContent.toLowerCase().includes(e.target.value.toLowerCase());
};
function business9(packages,today){
 const [year,m]=today.split('-').map(Number);
 const months=Array.from({length:6},(_,i)=>({key:new Date(Date.UTC(year,m-6+i,1)).toISOString().slice(0,7),income:0,out:0}));
 const alerts=[];
 const rows=packages.map(p=>{
  const f=finTotals(p.finance,today),plan=calculate(p.data),n=(p.crm||[]).length,capacity=Math.max(0,Math.floor(p.data.seats)-Math.floor(p.data.tl));
  const name=p.data.name||'Tanpa nama';
  const warn=(priority,message)=>alerts.push({name,message,priority,id:p.id});
  for(const month of months){
   month.income+=f.monthly[month.key]?.in||0;
   month.out+=f.monthly[month.key]?.out||0;
  }
  const recognized=p.finance.items.some(x=>x.recognized&&x.date<=today);
  if(f.overIn)warn(1,'Tagih piutang lewat tempo '+rp(f.overIn));
  if(f.overOut)warn(1,'Periksa utang lewat tempo '+rp(f.overOut));
  if(f.cash<0)warn(1,'Saldo kas negatif '+rp(f.cash));
  if(n>capacity)warn(1,'Booking melebihi kuota sebanyak '+(n-capacity));
  const days=(Date.parse(p.data.start)-Date.parse(today))/86400000;
  if(days>=0&&days<=30){
   const docs=(p.crm||[]).filter(j=>!j.docs.every(Boolean)).length;
   if(docs)warn(2,docs+' jamaah belum lengkap dokumennya, H-'+days);
   if(capacity>n)warn(3,(capacity-n)+' kursi tersisa, H-'+days);
  }
  if(!p.data.start)warn(4,'Lengkapi tanggal keberangkatan');
  if(plan.profit<0)warn(2,'Periksa proyeksi rugi '+rp(-plan.profit));
  return {name,id:p.id,start:p.data.start,n,capacity,plan:Math.round(plan.profit),actual:recognized?f.afterSaving:null,revenue:f.recognizedIn,paid:f.cashIn,out:f.cashOut,over:f.overIn,overOut:f.overOut};
 });
 const sum=k=>rows.reduce((v,r)=>v+(r[k]??0),0);
 const actual=rows.some(r=>r.actual!==null)?sum('actual'):null;
 const percent=(a,b)=>b?(100*a/b).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'-';
 return {rows,months,alerts:alerts.sort((a,b)=>a.priority-b.priority),actual,margin:percent(actual,sum('revenue')),occupancy:percent(sum('n'),sum('capacity')),sum};
}
function renderBusiness9(){
 const box=$('b9Package'),chosen=box.value;
 box.innerHTML='<option value="">Semua paket cabang</option>'+vault.packages.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.data.name||'Tanpa nama')+'</option>').join('');
 box.value=vault.packages.some(p=>p.id===chosen)?chosen:'';
 const today=finLocalDate(),report=business9(vault.packages.filter(p=>!box.value||p.id===box.value),today);
 const {rows,months,alerts,actual,margin,occupancy,sum}=report;
 const money=v=>v===null?'Belum diakui':rp(v);
 const cards=[['Keterisian',occupancy,sum('n')+' booking / '+sum('capacity')+' kursi'],['Laba rencana',rp(sum('plan')),'Sesuai simulasi HPP'],['Laba diakui',money(actual),'Margin '+margin],['Piutang lewat tempo',rp(sum('over')),'Utang terlambat '+rp(sum('overOut'))]];
 $('b9Cards').innerHTML=cards.map(([label,value,note])=>'<div><small>'+label+'</small><b>'+esc(value)+'</b><small>'+esc(note)+'</small></div>').join('');
 const max=Math.max(1,...months.flatMap(x=>[x.income,x.out]));
 $('b9Trend').innerHTML=months.map(x=>'<div class="m9"><strong>'+esc(x.key)+'</strong><div><span><i style="width:'+100*x.income/max+'%"></i></span><span><i style="width:'+100*x.out/max+'%"></i></span></div><div>'+rp(x.income)+'<br>'+rp(x.out)+'</div></div>').join('');
 const net=months.reduce((a,x)=>a+x.income-x.out,0);
 $('b9Net').textContent='Kas bersih enam bulan '+rp(net)+' (sampai '+today+')';
 $('b9Alerts').innerHTML=alerts.map(x=>'<button type="button" class="secondary" data-review="'+esc(x.id)+'"><strong>'+esc(x.name)+'</strong> '+esc(x.message)+'</button>').join('')||'<p>Tidak ada peringatan dari data yang tercatat.</p>';
 const heads=['Paket','Berangkat','Booking','Kuota','Laba rencana','Laba diakui','Kas masuk','Kas keluar','Piutang terlambat','Utang terlambat'];
 const matrix=rows.map(r=>[r.name,r.start,r.n,r.capacity,r.plan,r.actual,r.paid,r.out,r.over,r.overOut]);
 $('b9Table').innerHTML='<thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+matrix.map(row=>'<tr>'+row.map((v,i)=>'<td>'+esc(i<4?v|| (v===0?'0':'-'):money(v))+'</td>').join('')+'</tr>').join('')+'</tbody>';
 $('b9Csv').onclick=()=>{
  const quote=v=>typeof v==='number'?String(v):'"'+String(v??'').replace(/^[\s]*[+=@-]/,"'$&").replaceAll('"','""')+'"';
  const content=[heads,...matrix,[],['Bulan','Kas masuk','Kas keluar','Bersih'],...months.map(x=>[x.key,x.income,x.out,x.income-x.out])];
  downloadSmart('Analisis-'+today+'.csv','\uFEFF'+content.map(row=>row.map(quote).join(';')).join('\r\n'),'text/csv;charset=utf-8');
 };
}
function mount9(){
 $('ops').insertAdjacentHTML('afterend',`<section class="panel" id="business9">
 <style>#business9{margin-bottom:18px}#b9Cards,.grid9{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:12px;margin:16px 0}#b9Cards div{background:#edf7f4;padding:15px;border-radius:12px}#b9Cards b{display:block;font-size:19px;overflow-wrap:anywhere}#business9 small{color:#506563}#b9Package{max-width:100%;width:auto}.m9{display:grid;grid-template-columns:62px 1fr auto;gap:8px;align-items:center;font-size:12px;padding:6px 0}.m9 span{display:block;background:#eef2f0;height:8px;margin:7px 0}.m9 i{display:block;background:#097866;height:100%}.m9 span+span i{background:#c18221}.m9 div:last-child{text-align:right}#b9Alerts{max-height:360px;overflow:auto}#b9Alerts button{display:block;width:100%;text-align:left;margin:7px 0;white-space:normal}#b9Alerts strong{display:block}#b9Table td,#b9Table th{white-space:nowrap}@media print{#business9{display:none}}</style>
 <div class="sectionhead"><h2>Analisis bisnis</h2><select id="b9Package" aria-label="Filter paket laporan"></select><button type="button" id="b9Csv" class="secondary">Unduh CSV</button></div>
 <div id="b9Cards"></div><small>Laba setelah alokasi. Laba diakui hanya menghitung transaksi yang ditandai di Financial Control.</small>
 <div class="grid9"><div><h3>Arus kas</h3><small>Masuk (hijau, atas) dan keluar (emas, bawah)</small><div id="b9Trend"></div><b id="b9Net"></b></div><div><h3>Perlu ditindaklanjuti</h3><div id="b9Alerts"></div></div></div>
 <h3>Kinerja paket sejak awal</h3><div style="overflow:auto"><table id="b9Table"></table></div></section>`);
 $('b9Package').onchange=renderBusiness9;
 $('b9Alerts').onclick=e=>{
  const id=e.target.closest('[data-review]')?.dataset.review;
  if(id){activate(id);$('packages').scrollIntoView({block:'start'})}
 };
 renderAdmin();
}
mount9();