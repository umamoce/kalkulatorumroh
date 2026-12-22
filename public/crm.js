'use strict';
let crmActive='',editingJ='';
const jamaah=()=>activePackage().crm||[], seatLimit=()=>Math.max(0,Math.floor(state.seats-state.tl));
const jChecks=['jPass','jVisa','jPhoto'];
function renderCRM(){
 if(crmActive!==vault.active){crmActive=vault.active;$('crmForm').hidden=true;editingJ='';finSet('jQuery','');finSet('jFilter','Semua')}
 const all=jamaah(), filter=finVal('jFilter'), q=finVal('jQuery').trim().toLowerCase();
 $('crmTitle').textContent=state.name+' • '+(state.start||'Tanggal belum diatur');
 const stats=[['Booking / kuota',all.length+' / '+seatLimit()],['Siap dokumen',all.filter(j=>j.docs.every(Boolean)).length],['Tanpa kamar',all.filter(j=>!j.room).length],['Sisa tagihan',rp(all.reduce((n,j)=>n+finRemain(finFind(j.id)),0))]];
 $('crmStats').innerHTML=stats.map(([l,v])=>'<div>'+l+'<b>'+esc(v)+'</b></div>').join('');
 $('jRows').innerHTML=all.filter(j=>[j.name,j.phone,j.id,j.room].join(' ').toLowerCase().includes(q)&&
 (filter==='Semua'||filter==='Belum lunas'&&finRemain(finFind(j.id))>0||filter==='Dokumen kurang'&&!j.docs.every(Boolean)||filter==='Belum ada kamar'&&!j.room)).map(j=>{
  const b=finFind(j.id);
  return '<tr><td><b>'+esc(j.name)+'</b><small>'+j.id+' · '+esc(j.phone)+'</small></td><td>'+j.type+' · '+esc(j.room||'—')+'</td><td>'+j.docs.filter(Boolean).length+' / 3</td><td>'+rp(finPaid(b))+'</td><td>'+(finRemain(b)?rp(finRemain(b)):'Lunas')+'</td><td><button class="secondary" data-edit="'+j.id+'">Edit</button> <button class="primary" data-pay="'+j.id+'">'+(finRemain(b)?'Bayar':'Riwayat')+'</button> '+(!b.payments.length&&!b.recognized?'<button class="secondary" data-cancel="'+j.id+'">Batalkan</button>':'')+'</td></tr>';
 }).join('')||'<tr><td colspan="6">Tidak ada jamaah dalam daftar ini.</td></tr>';
}
function openJ(j){
 editingJ=j?.id||'';
 const b=finFind(editingJ);
 $('crmForm').hidden=false;
 for(const [field,value] of Object.entries({Name:j?.name||'',Phone:j?.phone||'',Sex:j?.sex||'L',Type:j?.type||'Quad',Room:j?.room||'',Price:b?.amount||state.rooms[0].sell,Due:b?.due||[state.start||'',finLocalDate()].sort().pop()}))finSet('j'+field,value);
 jChecks.forEach((k,i)=>$(k).checked=!!j?.docs[i]);
 $('jName').focus();
}
$('crmAdd').onclick=()=>openJ();
$('jClose').onclick=()=>$('crmForm').hidden=true;
$('jType').onchange=()=>finSet('jPrice',state.rooms[$('jType').selectedIndex].sell);
$('jQuery').oninput=$('jFilter').onchange=renderCRM;
$('crmForm').onsubmit=e=>{
 e.preventDefault();
 try{
  const j={id:editingJ||'J-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),name:finVal('jName').trim(),phone:finVal('jPhone').trim(),sex:finVal('jSex'),type:finVal('jType'),room:finVal('jRoom').trim().toUpperCase(),docs:jChecks.map(k=>$(k).checked)};
  const pkg=activePackage(),old={finance:pkg.finance,crm:pkg.crm};
  if(jamaah().some(r=>r.id!==j.id&&r.phone===j.phone&&r.name.toLowerCase()===j.name.toLowerCase()))throw Error('Booking ini sudah ada.');
  const next10=bookingNext(pkg,j,Number(finVal('jPrice')),finVal('jDue'),seatLimit());Travel10.validate(pkg,next10.finance);Object.assign(pkg,next10);
  if(!persistVault()){Object.assign(pkg,old);throw Error('Penyimpanan lokal gagal.')}
  $('crmForm').hidden=true;finClearBill();refreshFinance();toast('Booking tersimpan.');
 }catch(err){toast(err.message)}
};
$('jRows').onclick=e=>{
 const d=e.target.dataset;
 if(d.edit)openJ(jamaah().find(j=>j.id===d.edit));
 if(d.cancel){
  const bill=finFind(d.cancel);
  if(!bill||bill.payments.length||bill.recognized||!jamaah().some(j=>j.id===d.cancel))return;
  if(!confirm('Batalkan booking '+bill.party+' dan hapus tagihan yang belum dibayar?'))return;
  const pkg=activePackage(),prev=pkg.crm,refs=pkg.referrals;
  if(Travel10.commission(pkg,d.cancel)?.fee)return toast('Selesaikan tagihan komisi dahulu.');
  pkg.referrals=(refs||[]).filter(x=>x.id!==d.cancel);
  pkg.crm=prev.filter(j=>j.id!==d.cancel);
  if(!finCommit({...pkg.finance,items:pkg.finance.items.filter(b=>b.id!==d.cancel)})){pkg.crm=prev;pkg.referrals=refs;return}
  $('crmForm').hidden=true;finClearBill();finClosePay();toast('Booking dibatalkan.');
 }
 if(d.pay){finTab('bills');finPaying=d.pay;$('finPayForm').reset();finSet('finPayDate',finLocalDate());finRenderPay();$('finSettlement').scrollIntoView({block:'center'})}
};
function exportJ(room){
 const rows=[...jamaah()].sort((a,b)=>(room?a.room:a.name).localeCompare(room?b.room:b.name,'id',{numeric:true}));
 const data=room?[['Grup','Tipe','Nama','L/P','Kode'],...rows.map(j=>[j.room||'Belum diatur',j.type,j.name,j.sex,j.id])]:[['Paket','Berangkat','Kode','Nama','L/P','Telepon','Paspor','Visa','Foto'],...rows.map(j=>[state.name,state.start,j.id,j.name,j.sex,j.phone,...j.docs.map(d=>d?'Ya':'Belum')])];
 const quote=v=>'"'+String(v).replace(/^([\s]*[=+@-]|0\d)/,"'$1").replaceAll('"','""')+'"';
 downloadSmart(room?'Kamar.csv':'Manifest.csv','\uFEFF'+data.map(row=>row.map(quote).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
$('jExport').onclick=()=>exportJ(false);
$('jRooms').onclick=()=>exportJ(true);
renderCRM();