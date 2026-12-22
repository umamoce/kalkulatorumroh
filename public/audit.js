'use strict';
const benchmarks=[
 {name:'Alqomar Travel',date:'20 Nov 2026',price:27500000,status:'Historis · terjual habis',details:'Quad, Saudia, Jakarta; hotel bintang 3. Paspor dan vaksin di luar paket.',url:'https://alqomar.com/packages/umroh-20-november-2026-12-hari-13'},
 {name:'Jannah Firdaus Jakarta',date:'Jun–Nov 2026',price:30000000,status:'Historis · paket Al Husna',details:'Qatar/Emirates; Mirage Al Salam dan Zilal Al Nuzala atau setaraf. Cakupan biaya perlu konfirmasi.',url:'https://www.jannahfirdaustravel.id/jannah-firdaus-jakarta/'},
 {name:'Jannah Firdaus Jakarta',date:'Des 2026–Jan 2027',price:33000000,status:'Harga publik · Al Husna',details:'Qatar/Emirates; hotel atau setaraf. Cakupan dan ketersediaan perlu konfirmasi.',url:'https://www.jannahfirdaustravel.id/jannah-firdaus-jakarta/'},
 {name:'Wiyarta Tours Jakarta',date:'Okt–Nov 2026',price:33500000,status:'Historis · harga mulai',details:'Oman Air transit, bintang 3, minimal 35 jamaah. Paspor, vaksin, transport daerah di luar paket.',url:'https://www.wiyartatours.id/itinerary/umrah-darussalam-12-hari/'},
 {name:'Ghufran Travel',date:'25 Jan 2027',price:38900000,status:'Harga publik · Quad',details:'Qatar Airways, dengan Thaif. Paspor, vaksin meningitis dan tiket domestik tidak termasuk.',url:'https://ghufrantravel.com/umroh-jakarta'}
];
const kind={
 essential:{label:'Layanan inti',color:'essential'}, review:{label:'Cek / negosiasi',color:'review'}, separate:{label:'Terpisah bersyarat',color:'separate'}, optional:{label:'Opsional bersyarat',color:'optional'}, unknown:{label:'Perlu konfirmasi',color:'unknown'}
};
// Order matters: protect essentials before detecting optional words.
function classifyCost(name){
 const n=String(name).toLowerCase().replace(/[^a-z0-9 ]/g,' ');
 const result=(type,reason,canSeparate=false,canReduce=false,example=0)=>({type,reason,canSeparate,canReduce,example});
 if(/vaksin|meningitis|polio|paspor|passport/.test(n))return result('separate','Dokumen / kesehatan tetap harus dipenuhi sesuai ketentuan. Anggarkan hanya bagi yang membutuhkan, atau pisahkan secara transparan setelah verifikasi.',true,false);
 if(/visa|asuransi|siskopatuh|perlindungan|obat|kesehatan|transportasi saudi|operasional saudi|bus saudi|muthow?wi?f|muthaw?wi?f|muthawif|bimbingan|tour leader|^b  tl|^b tl/.test(n))return result('essential','Pertahankan layanan inti. Periksa cakupan kontrak dan duplikasi; jangan mengurangi perlindungan, bimbingan atau kebutuhan dasar.');
 if(/manasik|gedung/.test(n))return result('review','Manasik tetap tersedia. Hemat sewa gedung/acara dengan lokasi sendiri atau format efisien tanpa menurunkan mutu bimbingan.',false,true,20);
 if(/bus berangkat|bus pulang|pengantaran|penjemputan|transportasi domestik|tiket domestik/.test(n))return result('separate','Jika paket dimulai/berakhir di bandara keberangkatan, layanan daerah dapat dipisahkan dengan persetujuan; pastikan akses dan layanan yang dijanjikan.',true,true,10);
 if(/fee jamaah|fee berangkat|komisi|marketing/.test(n))return result('review','Audit komisi agen dan kanal penjualan. Negosiasi komisi atau porsi penjualan langsung; patuhi kontrak.',false,true,25);
 if(/wisata tambahan|thaif|thoif|al ula|tour tambahan/.test(n))return result('optional','Wisata di luar program inti dapat menjadi add-on bila belum dijanjikan. Jangan meniadakan transport inti atau ziarah yang sudah disepakati.',true,true,100);
 if(/banner|roaming|snack|katering bandara|catering bandara|sewa opsional|biaya sewa|souvenir|hadiah/.test(n))return result('optional','Periksa manfaat dan cakupan. Hapus hanya tambahan yang benar-benar tidak diperlukan dan belum dijanjikan; jangan mengurangi makan wajib atau komunikasi darurat.',false,true,/banner/.test(n)?50:/snack/.test(n)?30:0);
 if(/perlengkapan/.test(n))return result('review','Belanja grosir, sederhanakan paket non-esensial, atau manfaatkan stok; pertahankan perlengkapan yang diperlukan dan dijanjikan.',false,true,20);
 if(/keamanan|pengawalan|polisi|babinsa/.test(n))return result('review','Verifikasi kebutuhan, dasar pembayaran dan bukti resmi. Pertahankan keamanan nyata; jangan perlakukan biaya informal sebagai kewajiban tanpa dasar.',false,false);
 if(/handling|check in|checkin|tenaga keberangkatan|tenaga kepulangan/.test(n))return result('review','Cari duplikasi dengan handling, kontrak maskapai dan mitra. Efisiensi hanya setelah pembagian tugas dan tarif dikonfirmasi.',false,true,10);
 if(/tiket|pesawat|hotel|akomodasi|makan|konsumsi|bus|transport|pembimbing|tl\b/.test(n))return result('essential','Pertahankan layanan sesuai kontrak; negosiasi tarif setara atau periksa overlap dengan penyedia.');
 return result('unknown','Nama biaya belum dikenal. Periksa tujuan, bukti transaksi, dan kewajiban kontrak sebelum mengambil keputusan.');
}
let auditSignature='',auditPlan=[],lastAnalysis=null;
function getAuditData(s,plan,ticketPercent=0,hotelPercent=0){
 const base=calculate(s),copy=JSON.parse(JSON.stringify(s));let moved=0;
 const cap=v=>Math.min(50,num(v))/100;
 copy.ticket=num(s.ticket)*(1-cap(ticketPercent));copy.ticketTL=num(s.ticketTL)*(1-cap(ticketPercent));
 copy.rooms.forEach(r=>{r.m=num(r.m)*(1-cap(hotelPercent));r.d=num(r.d)*(1-cap(hotelPercent))});copy.staffM=num(s.staffM)*(1-cap(hotelPercent));copy.staffD=num(s.staffD)*(1-cap(hotelPercent));
 copy.rows.forEach((r,i)=>{const rule=classifyCost(r[0]),p=plan[i]||{};if(p.move&&rule.canSeparate){moved+=base.costDetails[i];r[1]=0;}else if(rule.canReduce){r[1]=num(r[1])*(1-Math.min(100,num(p.cut))/100)}});
 const after=calculate(copy);const realBase=Math.max(0,base.base-after.base-moved);
 return {base,after,moved,realBase,packageReduction:base.total-after.total,bufferReduction:base.buffer-after.buffer};
}
function refreshAudit(){
 const sig=JSON.stringify(state);
 if(auditSignature!==sig){auditSignature=sig;auditPlan=state.rows.map(()=>({cut:0,move:false}));$('ticketCut').value=0;$('hotelCut').value=0;lastAnalysis=null;$('aiResult').textContent='';renderAuditRows()}
 updateAudit();
}
function renderAuditRows(){
 let filter=$('auditFilter').value;
 const a=calculate(state);
 $('auditRows').innerHTML=state.rows.map((r,i)=>{
 const c=classifyCost(r[0]),p=auditPlan[i]||{}; if(filter!=='all'&&filter!==c.type)return '';
 return '<tr><td><b>'+esc(r[0])+'</b></td><td><span class="audit-badge '+kind[c.type].color+'">'+kind[c.type].label+'</span><small>'+esc(c.reason)+'</small></td><td class="audit-num">'+rp(a.costDetails[i])+'</td><td><input type="number" aria-label="Persen hemat '+esc(r[0])+'" data-audit-cut="'+i+'" min="0" max="100" step="1" value="'+num(p.cut)+'" '+(!c.canReduce||p.move?'disabled':'')+'></td><td><input type="checkbox" aria-label="Pisahkan biaya '+esc(r[0])+'" data-audit-move="'+i+'" '+(p.move?'checked':'')+' '+(!c.canSeparate?'disabled':'')+'></td></tr>';
 }).join('');
}
function updateAudit(){
 const x=getAuditData(state,auditPlan,$('ticketCut').value,$('hotelCut').value), {base,after,moved,realBase}=x,p=base.p, target=num($('marketTarget').value);
 const q0=base.prices[0],q1=after.prices[0],price=q1.rec;
 const label=q1.est?'Quad (estimasi hunian penuh)':'Quad';
 const metrics=[['HPP asli / jamaah',p?rp(base.hpp):'—'],['HPP simulasi / jamaah',p?rp(after.hpp):'—'],['Hemat riil / grup',rp(realBase)],['Biaya dipisahkan / grup',rp(moved)]];
 $('auditOverview').innerHTML=metrics.map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join('');
 const row=(l,v)=>'<div class="audit-line"><span>'+l+'</span><b>'+v+'</b></div>';
 const gap=target>0&&p&&price!==null?price-target:null;
 const conditionalCost=p?moved/p:0;
 $('auditSummary').innerHTML='<h3>Proyeksi setelah penyesuaian</h3>'+row('Pengurangan modal paket (termasuk perubahan cadangan)',rp(x.packageReduction))+row('Penghematan nyata per jamaah (sebelum cadangan)',p?rp(realBase/p):'—')+row('Biaya yang tetap dibayar di luar paket per jamaah',p?rp(conditionalCost):'—')+row('Harga rekomendasi asli '+label,p&&q0.rec!==null?rp(q0.rec):'—')+row('Harga rekomendasi simulasi '+label,p&&price!==null?rp(price):'—')+row('Estimasi total dibayar jamaah '+label+' (termasuk biaya dialihkan rata-rata)',p&&price!==null?rp(price+conditionalCost):'—')+(gap===null?'':row(gap>0?'Selisih harga paket di atas target':'Di bawah / sama dengan target harga paket',rp(Math.abs(gap))))+'<p class="muted">Nilai alokasi biaya di luar paket adalah rata-rata grup, bukan tagihan per individu. Selisih harga pasar bukan bukti margin atau efisiensi travel lain.</p>';
 const share=base.base?(base.ticket+base.hotel+base.staff)/base.base*100:0;
 const top=state.rows.map((r,i)=>({name:r[0],total:base.costDetails[i]})).filter(r=>r.total>0).sort((a,b)=>b.total-a.total).slice(0,3);
 const names=state.rows.map(r=>String(r[0]).toLowerCase());
 const dup=[];
 if(names.some(n=>/handling/.test(n))&&names.some(n=>/check.in|tenaga keberangkatan|tenaga kepulangan/.test(n)))dup.push('Handling, tenaga bandara, dan check-in: minta rincian layanan agar tidak menghitung tugas yang sama dua kali.');
 if(names.some(n=>/visa/.test(n))&&names.some(n=>/asuransi/.test(n)))dup.push('Visa dan asuransi: periksa apakah polis sudah termasuk dalam kontrak visa; jangan menghapus pertanggungan.');
 if(names.some(n=>/katering|catering/.test(n))&&names.some(n=>/bus.*makan/.test(n)))dup.push('Makan perjalanan dan katering bandara: cocokkan waktu serta cakupan makan, bukan mengurangi jatah makan.');
 const text=['Tiket dan hotel menyerap '+pct(share)+' biaya sebelum cadangan. Prioritaskan penawaran block seat lintas pemasok, periode non-puncak, kontrak kamar full board dan rooming list tepat; pastikan mutu setara.', ...top.map(r=>r.name+': '+rp(r.total)+' per grup — cek bukti penawaran dan skema pembagiannya.'),...dup];
 $('auditInsights').innerHTML='<h3>Prioritas audit dan indikasi tumpang tindih</h3><ul>'+text.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><p class="muted">Indikasi tumpang tindih harus diverifikasi; bukan temuan duplikasi pasti.</p>';
 lastAnalysis=x;
}
function showMarket(){
 $('marketRef').innerHTML='<h3>Benchmark paket 12 hari · Jakarta / CGK</h3><p class="muted">Snapshot penawaran publik ditelaah 22 Desember 2026; bukan harga kontrak atau data HPP kompetitor. Musim, jenis kamar, penerbangan dan fasilitas tidak identik. Tidak diperbarui real-time.</p><div class="overflow"><table class="audit-market"><thead><tr><th>Travel / periode</th><th>Harga publik / orang</th><th>Cakupan & catatan</th></tr></thead><tbody>'+benchmarks.map(b=>'<tr><td><a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+esc(b.name)+'</a><small>'+esc(b.date)+' · '+esc(b.status)+'</small></td><td class="audit-num"><b>'+rp(b.price)+'</b></td><td>'+esc(b.details)+'</td></tr>').join('')+'</tbody></table></div>';
}
$('auditRows').addEventListener('input',e=>{
 const t=e.target;if(t.dataset.auditCut!==undefined){const i=Number(t.dataset.auditCut);auditPlan[i].cut=Math.min(100,num(t.value));if(num(t.value)>100)t.value=100;updateAudit()}});
$('auditRows').addEventListener('change',e=>{
 const t=e.target;if(t.dataset.auditMove!==undefined){const i=Number(t.dataset.auditMove);auditPlan[i].move=t.checked;if(t.checked)auditPlan[i].cut=0;renderAuditRows();updateAudit()}});
['ticketCut','hotelCut','marketTarget'].forEach(id=>$(id).addEventListener('input',e=>{if(id!=='marketTarget'&&num(e.target.value)>50)e.target.value=50;updateAudit()}));
$('auditFilter').onchange=renderAuditRows;
$('auditReset').onclick=()=>{auditPlan=state.rows.map(()=>({cut:0,move:false}));$('ticketCut').value=0;$('hotelCut').value=0;renderAuditRows();updateAudit()};
$('auditPreset').onclick=()=>{auditPlan=state.rows.map(r=>{const rule=classifyCost(r[0]);return {move:false,cut:rule.example}});$('ticketCut').value=5;$('hotelCut').value=5;renderAuditRows();updateAudit();toast('Simulasi contoh diterapkan; HPP asli tidak berubah.')};
$('askAI').onclick=async()=>{
 const code=$('aiCode').value;
 if(!code){$('aiResult').textContent='Masukkan kode akses internal. Jika AI belum dikonfigurasi, gunakan analisis lokal.';return}
 if(!confirm('Kirim ringkasan biaya paket dan tarif supplier yang dipilih, jika ada (tanpa nama/kontak supplier atau identitas jamaah), ke penyedia AI?'))return;
 const snapshot=auditSignature, x=lastAnalysis||getAuditData(state,auditPlan);
 const data={pax:x.base.p,tl:x.base.tl,seat:state.seats,kurs:state.kurs,nights:[state.nightM,state.nightD],ticket:x.base.ticket,hotel:x.base.hotel,staffHotel:x.base.staff,total:x.base.total,hpp:x.base.hpp,recQuad:x.base.prices[0].rec,targetPrice:num($('marketTarget').value),saving:state.saving,marginTarget:state.target,rows:state.rows.map((r,i)=>({name:String(r[0]).slice(0,160),currency:r[2],nominal:r[1],basis:r[3],qty:r[4],total:x.base.costDetails[i],rule:classifyCost(r[0]).type})),scenario:{total:x.after.total,realSavings:x.realBase,movedCost:x.moved,recQuad:x.after.prices[0].rec},benchmarks:benchmarks.map(({name,date,price,status,details})=>({name,date,price,status,details}))};
 if(typeof buildSupplierAIContext==='function'){const sc=buildSupplierAIContext();if(sc)data.supplierScenario=sc;}
 const b=$('askAI');b.disabled=true;$('aiResult').textContent='AI sedang menganalisis...';
 try{const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,data})});const j=await r.json();if(!r.ok)throw Error(j.error||'AI belum tersedia');if(snapshot!==auditSignature)$('aiResult').textContent='Data paket berubah selama analisis. Jalankan ulang untuk hasil terbaru.';else $('aiResult').textContent=j.analysis;}catch(e){$('aiResult').textContent='Analisis AI tidak tersedia: '+e.message+'. Analisis lokal tetap dapat digunakan.'}finally{b.disabled=false;$('aiCode').value=''}
};
showMarket();refreshAudit();
// Include a clearly labelled, separate scenario appendix in the existing A4 report.
function buildAuditAppendix(){
 const x=lastAnalysis;if(!x||(x.packageReduction<=0&&x.moved<=0))return '';
 const p=x.base.p, q=x.after.prices[0];
 const lines=[['HPP asli / jamaah',p?rp(x.base.hpp):'—'],['HPP simulasi / jamaah',p?rp(x.after.hpp):'—'],['Penghematan riil sebelum cadangan',rp(x.realBase)],['Biaya dialihkan ke luar paket',rp(x.moved)],['Pengurangan modal paket termasuk cadangan',rp(x.packageReduction)],['Harga Quad simulasi',p&&q.rec!==null?rp(q.rec):'—'],['Biaya luar paket rata-rata / jamaah',p?rp(x.moved/p):'—']];
 const changes=[['Tiket',num($('ticketCut').value)?'Negosiasi '+num($('ticketCut').value)+'%':'Tidak diubah'],['Hotel',num($('hotelCut').value)?'Negosiasi '+num($('hotelCut').value)+'%':'Tidak diubah'],...state.rows.map((r,i)=>[r[0],auditPlan[i]?.move?'Dibayar terpisah':auditPlan[i]?.cut?'Simulasi pengurangan '+auditPlan[i].cut+'%':'']).filter(r=>r[1])];
 return '<section class="pr-section pr-detail"><h2>Lampiran: simulasi efisiensi (belum disetujui)</h2><p class="pr-note">Simulasi hipotesis; tidak mengubah HPP pada laporan utama. Pengalihan pembayaran bukan penghematan. Pastikan layanan inti dan kewajiban tetap dipenuhi.</p><div class="pr-summary">'+lines.map(([l,v])=>'<div class="pr-pair"><span>'+esc(l)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div><h3>Asumsi penyesuaian</h3><table class="pr-table"><thead><tr><th>Komponen</th><th>Asumsi</th></tr></thead><tbody>'+changes.map(([l,v])=>'<tr><td>'+esc(l)+'</td><td>'+esc(v)+'</td></tr>').join('')+'</tbody></table></section>';
}
