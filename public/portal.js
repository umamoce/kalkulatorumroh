'use strict';
const Travel10=(()=>{
 const el=id=>document.getElementById(id);
 const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=v=>'Rp'+Number(v).toLocaleString('id-ID');
 const total=b=>b.payments.reduce((sum,x)=>sum+x.amount,0);
 function reminder(b,today){
  const left=b.amount-total(b);
  const days=(Date.parse(b.due)-Date.parse(today))/86400000;
  const missing=['paspor','visa','foto'].filter((_,i)=>!b.docs[i]);
  return ['Assalamualaikum, '+b.name+'. Berikut pembaruan booking '+b.id+' untuk '+b.package+'.',
   left>0?'Sisa tagihan '+money(left)+' '+(days<0?'telah jatuh tempo pada ':days===0?'jatuh tempo hari ini, ':'jatuh tempo pada ')+b.due+'.':'Pembayaran sudah lunas.',
   missing.length?'Mohon konfirmasi kelengkapan '+missing.join(', ')+' kepada admin travel.':'Seluruh dokumen sudah terverifikasi.',
   'Terima kasih.'].join(' ');
 }
 function details(b){
  const paid=total(b),left=b.amount-paid;
  const dates=[b.start,b.end].filter(Boolean).join(' - ')||'Jadwal menyusul';
  return '<article class="card10"><small>'+safe(b.travel||b.branch)+' / '+safe(b.id)+'</small><h2>'+safe(b.name)+'</h2><p>'+safe(b.package)+' &middot; '+safe(dates)+'</p><p>Kamar '+safe(b.type)+' / '+safe(b.room||'Belum ditentukan')+'</p><div class="facts10">'+[['Tagihan',money(b.amount)],['Terbayar',money(paid)],['Sisa',left?money(left):'Lunas']].map(([l,v])=>'<div>'+l+'<b>'+v+'</b></div>').join('')+'</div><p>'+safe(left?'Jatuh tempo '+b.due:'Pembayaran lengkap')+'</p><p>'+['Paspor','Visa','Foto'].map((l,i)=>l+(b.docs[i]?' terverifikasi':' belum terverifikasi')).join(' &middot; ')+'</p><button class="primary" data-print10="invoice">Cetak invoice</button><h3>Riwayat pembayaran</h3>'+
  (b.payments.map((p,i)=>'<div class="line10"><b>'+safe(p.date)+' / '+money(p.amount)+'</b><button class="secondary" data-print10="'+i+'">Kuitansi '+(i+1)+'</button></div>').join('')||'<p>Belum ada pembayaran.</p>')+'</article>';
 }
 function printable(b,i){
  const p=i==='invoice'?null:b.payments[Number(i)];
  if(i!=='invoice'&&!p)throw Error('Pembayaran tidak ditemukan.');
  const title=p?'Kuitansi':'Invoice',code=p?'KWT-'+b.id+'-'+p.id:'INV-'+b.id;
  const rows=[['Nama jamaah',b.name],['Paket',b.package],['Keberangkatan',b.start||'Belum ditentukan'],['Booking',b.id],['Tipe kamar',b.type],...(p?[['Tanggal diterima',p.date],['Pembayaran diterima',money(p.amount)]]:[['Tanggal tagihan',b.date],['Jatuh tempo',b.due],['Harga paket',money(b.amount)],['Sudah dibayar',money(total(b))],['Sisa tagihan',money(b.amount-total(b))]])];
  return '<!doctype html><html lang="id"><meta charset="utf-8"><title>'+safe(code)+'</title><style>@page{size:A4;margin:20mm}body{font:16px/1.6 Arial;color:#143e3b;max-width:760px;margin:40px auto;padding:20px}header{border-bottom:4px solid #137668;padding-bottom:24px;overflow-wrap:anywhere}table{width:100%;margin:30px 0;border-collapse:collapse}th,td{padding:13px 0;text-align:left;border-bottom:1px solid #cedcda;overflow-wrap:anywhere}th{width:40%}tr:last-child{background:#edf7f3}small{color:#4b6562}</style><header><strong>'+safe(b.travel||b.branch)+'</strong><h1>'+title+'</h1>'+safe(code)+'</header><table>'+rows.map(([k,v])=>'<tr><th>'+k+'</th><td>'+safe(v)+'</td></tr>').join('')+'</table><small>'+ (p?'Kuitansi ini hanya untuk pembayaran yang tercantum di atas.':'Invoice ini merupakan tagihan. Bukti pembayaran tersedia pada kuitansi masing-masing.')+'</small></html>';
 }
 function bindPrint(node,b){
  node.onclick=e=>{
   const cmd=e.target.dataset.print10;if(cmd===undefined)return;
   const win=window.open('','_blank');
   if(!win)return alert('Izinkan jendela cetak pada situs ini.');
   win.opener=null;win.document.write(printable(b,cmd));win.document.close();win.focus();win.print();
  };
 }
 function portal(rows){
  const box=el('desk');box.hidden=false;el('branch8').hidden=true;
  box.innerHTML='<h2>Perjalanan saya</h2>'+(rows.length?rows.map((b,i)=>'<div id="journey'+i+'">'+details(b)+'</div>').join(''):'<article>Belum ada booking yang terhubung. Berikan email akun dan kode booking kepada admin travel untuk verifikasi. Jika Anda staf, minta Owner mengatur akses cabang.</article>');
  rows.forEach((b,i)=>bindPrint(el('journey'+i),b));
 }
 function commission(pkg,id){
  const a=pkg.referrals?.find(x=>x.id===id),bill=pkg.finance.items.find(x=>x.id===id);
  if(!a||!bill)return null;
  const amount=Math.round(bill.amount*a.rate/100),fee=pkg.finance.items.find(x=>x.id==='K-'+id);
  return {amount,fee,ready:total(bill)===bill.amount&&amount>0,agent:a.name,rate:a.rate};
 }
 function expense(pkg,id,date){
  const c=commission(pkg,id);
  if(!c||!c.ready||c.fee)throw Error('Komisi belum siap atau sudah ditagihkan.');
  return {id:'K-'+id,kind:'expense',category:'Komisi',party:c.agent,ref:id,note:'Komisi agen '+c.rate+'%',date,due:date,amount:c.amount,recognized:false,payments:[]};
 }
 function validate(pkg,finance){
  for(const a of pkg.referrals||[]){
   const prev=commission(pkg,a.id);
   if(!prev?.fee)continue;
   const next=commission({...pkg,finance},a.id);
   if(!next?.fee) {
    if(prev.fee.payments.length||prev.fee.recognized)throw Error('Komisi sudah tercatat. Periksa pembayaran dan pengakuan dahulu.');
    continue;
   }
   if(!next.ready||next.amount!==next.fee.amount||next.fee.kind!=='expense'||next.fee.category!=='Komisi'||next.fee.party!==a.name)throw Error('Periksa tagihan komisi terkait sebelum mengubah transaksi.');
  }
 }
 function bookingView(pkg,j){
  const b=pkg.finance.items.find(x=>x.id===j.id);
  return {...j,travel:pkg.data.travel||'Travel Umroh',package:pkg.data.name,start:pkg.data.start,end:pkg.data.end,amount:b.amount,date:b.date,due:b.due,payments:b.payments};
 }
 function manager({api,save,run,status}){
  const root=el('office10');
  let links=[],active='',chosen='';
  const find=()=>jamaah().find(j=>j.id===chosen);
  const attach=()=>links.find(x=>x.pkg===active&&x.booking===chosen);
  const refresh=async()=>{links=await api('list');render()};
  function render(){
   const pkg=activePackage();
   if(active!==pkg.id){active=pkg.id;chosen='';el('linkEmail10').value=''}
   if(!find())chosen=jamaah()[0]?.id||'';
   el('pick10').innerHTML=jamaah().map(j=>'<option value="'+safe(j.id)+'">'+safe(j.name)+' / '+safe(j.id)+'</option>').join('');
   el('pick10').value=chosen;
   const j=find(),agents=vault.agents||[];
   el('agentList10').innerHTML=agents.map(x=>'<p>'+safe(x.name)+' / '+safe(x.rate)+'%</p>').join('')||'<p>Belum ada agen di cabang ini.</p>';
   el('attach10').hidden=!j;
   el('preview10').innerHTML=j?'':'<p>Tambahkan booking pada paket aktif untuk membuka invoice dan akses portal.</p>';
   el('fees10').innerHTML=(pkg.referrals||[]).map(a=>{
    const c=commission(pkg,a.id);if(!c)return '';
    return '<p>'+safe(a.name)+' / '+safe(a.id)+' / '+money(c.amount)+' / '+(c.fee?(total(c.fee)===c.fee.amount?'Lunas':'Sisa '+money(c.fee.amount-total(c.fee))):c.ready?'Siap ditagih':'Menunggu pelunasan')+'</p>';
   }).join('')||'<p>Belum ada komisi di paket ini.</p>';
   if(!j)return;
   const b=bookingView(pkg,j);
   el('draft10').value=reminder(b,finLocalDate());
   el('preview10').innerHTML=details(b);bindPrint(el('preview10'),b);
   el('who10').textContent=attach()?'Terhubung ke '+attach().email:'Belum terhubung';
   el('remove10').disabled=!attach();
   const c=commission(pkg,j.id),select=el('agent10');
   select.innerHTML='<option value="">Tanpa agen</option>'+agents.map(x=>'<option value="'+safe(x.id)+'">'+safe(x.name)+' ('+safe(x.rate)+'%)</option>').join('');
   select.value=pkg.referrals?.find(x=>x.id===j.id)?.agent||'';
   select.disabled=!!c?.fee;el('bill10').disabled=!c?.ready||!!c.fee;
   el('estimate10').textContent=c?c.agent+' / '+c.rate+'% / '+money(c.amount):'Tidak ada komisi';
  }
  el('pick10').onchange=e=>{chosen=e.target.value;el('linkEmail10').value='';render()};
  el('addAgent10').onsubmit=run(async()=>{
   const name=el('agentName10').value.trim(),rate=Number(el('rate10').value);
   if(!name||!Number.isFinite(rate)||rate<=0||rate>100)throw Error('Periksa nama dan persentase agen.');
   vault.agents??=[];
   if(vault.agents.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Nama agen sudah ada.');
   vault.agents.push({id:crypto.randomUUID(),name,rate});
   persistVault();render();el('addAgent10').reset();await save();
  });
  el('agent10').onchange=run(async e=>{
   const p=activePackage(),j=find(),a=vault.agents?.find(x=>x.id===e.target.value);
   if(!j||commission(p,j.id)?.fee)return;
   p.referrals=(p.referrals||[]).filter(r=>r.id!==j.id);
   if(a)p.referrals.push({id:j.id,agent:a.id,name:a.name,rate:a.rate});
   persistVault();render();await save();
  });
  el('bill10').onclick=run(async()=>{
   const p=activePackage(),fee=expense(p,chosen,finLocalDate());
   if(!confirm('Buat tagihan komisi '+money(fee.amount)+' untuk '+fee.party+'? Pembayaran dicatat terpisah di Financial Control.'))return;
   if(finCommit({...p.finance,items:[...p.finance.items,fee]})){render();await save()}
  });
  const link=async op=>{
   const j=find(),pkg=active,booking=chosen,email=el('linkEmail10').value.trim();
   if(!j||!confirm((op==='grant'?'Izinkan '+email+' melihat perjalanan dan pembayaran ':'Cabut akses portal ')+j.name+' / '+booking+'?'))return;
   await save();
   if(active!==pkg||find()!==j)throw Error('Booking berubah. Periksa ulang.');
   await api(op,{pkg,booking,email});el('linkEmail10').value='';await refresh();status('Akses portal diperbarui.');
  };
  el('link10').onsubmit=run(()=>link('grant'));
  el('remove10').onclick=run(()=>link('revoke'));
  el('check10').onclick=run(refresh);
  el('copy10').onclick=run(async()=>{
   await navigator.clipboard.writeText(el('draft10').value);status('Pesan disalin. Periksa penerima sebelum mengirim.');
  });
  window.checkPortal10=()=>refresh().catch(err=>status(err.message));window.refresh10=render;render();refresh().catch(err=>status(err.message));
 }
 return {reminder,manager,portal,details,printable,commission,expense,validate};
})();