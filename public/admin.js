'use strict';
function renderAdmin(){
 const list=vault.packages.map(p=>{
  const people=p.crm||[], seats=Math.max(0,p.data.seats-p.data.tl);
  return {p,n:people.length,seats,doc:people.filter(j=>!j.docs.every(Boolean)).length,room:people.filter(j=>!j.room).length,f:finTotals(p.finance)};
 });
 const sum=fn=>list.reduce((n,r)=>n+fn(r),0);
 const cards=[['Booking',sum(r=>r.n),list.length+' paket'],['Dokumen belum lengkap',sum(r=>r.doc),sum(r=>r.room)+' belum punya kamar'],['Piutang',rp(sum(r=>r.f.receivable)),rp(sum(r=>r.f.overIn))+' lewat tempo'],['Saldo kas',rp(sum(r=>r.f.cash)),rp(sum(r=>r.f.payable))+' utang']];
 $('adminCards').innerHTML=cards.map(([label,value,detail])=>'<article><span>'+label+'</span><strong>'+esc(value)+'</strong><small>'+esc(detail)+'</small></article>').join('');
 $('adminRows').innerHTML=list.sort((a,b)=>(a.p.data.start||'9999').localeCompare(b.p.data.start||'9999')).map(({p,n,seats,doc,f})=>
 '<tr><td><button class="secondary" data-package="'+esc(p.id)+'">'+esc(p.data.name||'Paket')+'</button></td><td>'+esc(p.data.start||'Belum diatur')+'</td><td>'+n+' / '+seats+' <progress max="'+Math.max(1,seats)+'" value="'+n+'"></progress></td><td>'+doc+'</td><td>'+rp(f.receivable)+'</td></tr>').join('');
 if($('adminSearch').value)$('adminSearch').oninput({target:$('adminSearch')});
}
$('adminRows').onclick=e=>{
 const id=e.target.dataset.package;
 if(id){activate(id);$('crm').scrollIntoView({block:'start'})}
};
$('adminSearch').oninput=e=>{
 for(const row of $('adminRows').querySelectorAll('tr'))row.hidden=!row.textContent.toLowerCase().includes(e.target.value.toLowerCase());
};
renderAdmin();