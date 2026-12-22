'use strict';
// The printable document is generated from the same state and calculator function as the dashboard.
function buildPrintReport(s, date = new Date()) {
  const a=calculate(s), money=v=>rp(v), count=v=>fmt(v), val=v=>esc(v===undefined||v===null||v===''?'—':v);
  const dateText=v=>v?String(v).split('-').reverse().join('/'):'—';
  const flightTime=(d,t)=>[d?dateText(d):'',t||''].filter(Boolean).join(' · ')||'—';
  const cells=(r,align=[])=>r.map((v,i)=>'<td'+(align.includes(i)?' class="pr-number"':'')+'>'+val(v)+'</td>').join('');
  const table=(headers,rows,align=[],footer=[],classes='')=>'<table class="pr-table '+classes+'"><thead><tr>'+headers.map((h,i)=>'<th'+(align.includes(i)?' class="pr-number"':'')+'>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cells(r,align)+'</tr>').join('')+'</tbody>'+(footer.length?'<tfoot>'+footer.map(r=>'<tr>'+cells(r,align)+'</tr>').join('')+'</tfoot>':'')+'</table>';
  const section=(title,html,cls='')=>'<section class="pr-section '+cls+'"><h2>'+esc(title)+'</h2>'+html+'</section>';
  const pair=(key,value)=>'<div class="pr-pair"><span>'+esc(key)+'</span><b>'+val(value)+'</b></div>';
  const info=[['Travel',s.travel],['Maskapai utama',s.airline],['Keberangkatan',dateText(s.start)],['Kepulangan',dateText(s.end)],['Peserta',count(a.p)+' jamaah + '+count(a.tl)+' TL'],['Kapasitas tiket',count(s.seats)+' seat'],['Kurs anggaran','SAR 1 = '+money(a.kurs)],['Saving / target margin',pct(a.saving*100)+' / '+pct(a.target*100)]];
  const flightRows=(s.flights||[]).map((f,i)=>[i+1,[f.airline,f.number].filter(Boolean).join(' / '),(f.from||'—')+' → '+(f.to||'—'),flightTime(f.departDate,f.departTime),flightTime(f.arriveDate,f.arriveTime)]);
  const hotels=[['Makkah',s.hotelM,num(s.nightM)],['Madinah',s.hotelD,num(s.nightD)]];
  const roomRows=a.rooms.map(r=>[r.name,count(r.count),count(r.rooms),count(r.m),count(r.d),money(r.hotel)]);
  roomRows.push(['Petugas','—',count(s.staffRoomsM)+' / '+count(s.staffRoomsD),count(s.staffM),count(s.staffD),money(a.staff)]);
  const pricing=a.prices.map(r=>[r.name+(r.est?'*':''),count(r.count),a.p?money(r.hpp):'—',a.p?money(r.breakEven):'—',a.p&&r.rec!==null?money(r.rec):'—',money(num(r.sell)),a.p?money(r.margin):'—']);
  const summary=[['Total HPP (modal)',money(a.total)],['Omzet proyeksi',money(a.revenue)],['Saving dari omzet',money(a.savingTotal)],['Laba setelah saving',money(a.profit)],['Margin terhadap omzet',pct(a.margin)]];
  const basic=[
    ['Tiket jamaah',money(num(s.ticket)),count(a.p)+' jamaah',1,money(a.p*num(s.ticket))],
    ['Tiket TL',money(num(s.ticketTL)),count(a.tl)+' TL',1,money(a.tl*num(s.ticketTL))],
    ...a.rooms.map(r=>['Hotel jamaah – '+r.name,money(r.rate),count(r.rooms)+' kamar',1,money(r.hotel)]),
    ['Hotel petugas Makkah','SAR '+count(s.staffM),count(Math.floor(num(s.staffRoomsM)))+' kamar',count(s.nightM)+' malam',money(num(s.staffM)*num(s.nightM)*Math.floor(num(s.staffRoomsM))*a.kurs)],
    ['Hotel petugas Madinah','SAR '+count(s.staffD),count(Math.floor(num(s.staffRoomsD)))+' kamar',count(s.nightD)+' malam',money(num(s.staffD)*num(s.nightD)*Math.floor(num(s.staffRoomsD))*a.kurs)]
  ];
  const basis={pax:count(a.p)+' jamaah',all:count(a.p+a.tl)+' jamaah + TL',tl:count(a.tl)+' TL',group:'1 grup'};
  const ops=s.rows.map((r,i)=>[i+1,r[0],r[2]==='SAR'?'SAR '+count(r[1]):money(num(r[1])),basis[r[3]]||'1 grup',count(r[4]),money(a.costDetails[i])]);
  const warnings=[];
  if(!a.p)warnings.push('Belum ada jamaah membayar.');
  if(a.p+a.tl>num(s.seats))warnings.push('Jumlah penumpang melebihi seat yang tersedia.');
  if(a.p+a.tl<num(s.seats))warnings.push('Seat kosong belum diperhitungkan sebagai biaya tiket hangus.');
  a.rooms.filter(r=>r.rooms<r.minRooms).forEach(r=>warnings.push(r.name+': jumlah kamar di bawah kapasitas minimum.'));
  if(!a.validTarget)warnings.push('Saving dan target margin gabungan harus di bawah 100%.');
  if(s.start&&s.end&&s.start>s.end)warnings.push('Tanggal paket perlu diperiksa.');
  (s.flights||[]).forEach((f,i)=>{if(!f.from||!f.to||!f.departDate||!f.departTime||!f.arriveDate||!f.arriveTime)warnings.push('Jadwal segmen '+(i+1)+' belum lengkap.')});
  const stamp=new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeZone:'Asia/Jakarta'}).format(date);
  return '<div class="pr-heading"><div><div class="pr-kicker">DOKUMEN PERENCANAAN · INTERNAL</div><h1>Laporan HPP Paket Umroh</h1><p class="pr-package">'+val(s.name||'Paket Umroh')+'</p></div><div class="pr-date"><b>Tanggal laporan</b><span>'+esc(stamp)+'</span></div></div>'+
    section('Identitas paket','<div class="pr-info">'+info.map(x=>pair(...x)).join('')+'</div>')+
    '<div class="pr-metrics">'+[['HPP rata-rata / jamaah',a.p?money(a.hpp):'—'],['Harga impas / jamaah',a.p?money(a.breakEven):'—'],['Total modal grup',money(a.total)]].map(([l,v])=>'<div><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>'+
    section('Jadwal penerbangan',flightRows.length?table(['No.','Maskapai / flight','Rute','Berangkat','Tiba'],flightRows,[0],[],'pr-flights')+'<p class="pr-note">Tanggal dan jam mengikuti waktu lokal bandara.</p>':'<p class="pr-note">Jadwal penerbangan belum diisi.</p>')+
    section('Hotel & alokasi kamar',table(['Kota','Hotel','Malam dibayar'],hotels,[2])+table(['Tipe','Jamaah','Kamar','Makkah (SAR)','Madinah (SAR)','Total (Rp)'],roomRows,[1,2,3,4,5],[], 'pr-rooms')+'<p class="pr-note">Tarif hotel per kamar per malam. Jumlah kamar petugas: Makkah / Madinah.</p>')+
    section('Strategi harga jual per jamaah',table(['Tipe','Pax','HPP','Impas','Rekomendasi','Harga jual','Margin'],pricing,[1,2,3,4,5,6],[], 'pr-pricing')+'<p class="pr-note">* Tipe tanpa jamaah merupakan estimasi hunian penuh. Harga impas dan rekomendasi sudah mempertimbangkan saving.</p>')+
    section('Proyeksi finansial', '<div class="pr-summary">'+summary.map(x=>pair(...x)).join('')+'</div>')+
    (warnings.length?section('Catatan validasi','<ul class="pr-warnings">'+warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>'):'')+
    '<section class="pr-section pr-detail"><div class="pr-detail-title"><h2>Rincian dasar biaya</h2><span>'+val(s.name||'Paket Umroh')+'</span></div>'+
    '<h3>Pesawat & akomodasi</h3>'+table(['Komponen','Tarif / unit','Basis','Pengali','Jumlah (Rp)'],basic,[1,3,4],[['Subtotal pesawat & hotel','','','',money(a.ticket+a.hotel+a.staff)]],'pr-basic')+
    '<h3>Biaya operasional</h3>'+table(['No.','Komponen biaya','Tarif','Basis','Qty','Jumlah (Rp)'],ops,[0,2,4,5],[[ '', 'Subtotal operasional','','','',money(a.ops)]],'pr-costs')+
    '<div class="pr-total">'+[['Subtotal biaya',money(a.base)],['Cadangan ('+pct(num(s.reserve))+')',money(a.buffer)],['Total HPP grup',money(a.total)],['HPP rata-rata / jamaah',a.p?money(a.hpp):'—']].map(x=>pair(...x)).join('')+'</div></section>'+
    '<p class="pr-disclaimer">Laporan ini merupakan simulasi internal berdasarkan data yang dimasukkan. Harga dan cakupan layanan harus dikonfirmasi sebelum publikasi. Nilai rupiah dibulatkan untuk tampilan; kalkulasi menggunakan angka dasar.</p>';
}
function refreshPrintReport(){$('printDocument').innerHTML=buildPrintReport(state)+(typeof buildAuditAppendix==='function'?buildAuditAppendix():'')+(typeof buildSmartAppendix==='function'?buildSmartAppendix():'')+(typeof buildSupplierAppendix==='function'?buildSupplierAppendix():'')+(typeof buildFinanceAppendix==='function'?buildFinanceAppendix():'')}
function openPrintPreview(){
  refreshPrintReport();$('printPreview').hidden=false;document.body.classList.add('report-open');
  document.querySelectorAll('body > aside, body > .workspace').forEach(el=>el.inert=true);
  $('closePrint').focus();
}
function closePrintPreview(){
  $('printPreview').hidden=true;document.body.classList.remove('report-open');
  document.querySelectorAll('body > aside, body > .workspace').forEach(el=>el.inert=false);
  $('print').focus();
}
$('print').onclick=openPrintPreview;
$('closePrint').onclick=closePrintPreview;
$('confirmPrint').onclick=()=>{refreshPrintReport();window.print()};
window.addEventListener('beforeprint',refreshPrintReport);
document.addEventListener('keydown',e=>{
 if($('printPreview').hidden)return;
 if(e.key==='Escape'){e.preventDefault();closePrintPreview()}
 if(e.key==='Tab'){const a=$('closePrint'),b=$('confirmPrint');if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}
});
