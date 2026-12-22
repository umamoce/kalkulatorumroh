 const url='https://bgimnisqgpatqvbywpjp.supabase.co',apikey='sb_publishable_Bj1QqI8J_O28dhiE0hQfdA_pCdbnoz7';
(()=>{
'use strict';
const el=id=>document.getElementById(id), val=id=>el(id).value.trim();
const esc8=x=>String(x??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const stamp=x=>new Date(x).toLocaleString('id-ID'),price=n=>'Rp'+Number(n).toLocaleString('id-ID');
let token='',email='',branch='',role='',rev='',dirty=false,busy=false,loading=false,editing=false,timer,last='',data,blocked=false;
const status=s=>{el('result10').textContent=el('notice').textContent=el('message').textContent=s;el('syncBadge').textContent=s};
async function post(route,body){
 const headers={apikey,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(url+route,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(30000)});
 if(res.status===204)return;
 const result=await res.json();
 if(!res.ok)throw Error(res.status===401?'Sesi habis atau akun tidak valid. Masuk kembali.':result.msg||result.message||'Permintaan gagal');
 return result;
}
const portalApi=(op,args={})=>post('/rest/v1/rpc/travel10',{op,args:{branch,rev,...args}});
const rpc=(op,args={})=>post('/rest/v1/rpc/umroh8',{op,args:{branch,rev,...args}});
const fail=e=>status('Gagal: '+e.message);
const run=fn=>async e=>{
 e?.preventDefault();if(loading)return;
 loading=true;
 try{await fn(e)}catch(err){fail(err)}finally{loading=false}
};
const snapshot=()=>JSON.stringify({...vault,suppliers:supBook});
function schedule(){
 if(!editing||blocked)return;
 dirty=true;clearTimeout(timer);status('Menunggu penyimpanan...');
 timer=setTimeout(()=>save().catch(fail),1400);
}
async function save(){
 if(blocked)throw Error('Unduh backup paket dan supplier sebelum memuat ulang.');
 if(busy)throw Error('Penyimpanan sedang berlangsung.');
 if(!editing||!dirty)return;
 clearTimeout(timer);
 const raw=snapshot();
 if(raw===last){dirty=false;status('Tersinkron');return}
 busy=true;
 try{
  const result=await rpc('save',{data:JSON.parse(raw)});
  if(last){
   const prev=JSON.parse(last),now=JSON.parse(raw);
   const identity=v=>JSON.stringify(v.packages.map(p=>[p.id,(p.crm||[]).map(j=>[j.id,j.name,j.phone])]));
   if(identity(prev)!==identity(now))window.checkPortal10?.();
  }
  rev=result.rev;last=raw;dirty=snapshot()!==raw;
  if(dirty)schedule();else status('Tersimpan di Supabase / '+new Date().toLocaleTimeString('id-ID'));
 }catch(err){blocked=true;throw Error(err.message+' Sinkronisasi dijeda. Unduh backup lokal sebelum memuat ulang.')}
 finally{busy=false}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
async function initWorkspace(payload){
 const mem=new Map();
 window.v8Memory={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 if(payload.packages){
  mem.set('umrah-one-smart-v4',JSON.stringify(payload));
  mem.set('umrah-suppliers-v5',JSON.stringify(payload.suppliers));
 }
 for(const name of ['app','report','audit','finance-core','crm-core','smart','supplier','finance','crm','admin']){
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src=name+'.js';s.onload=ok;s.onerror=()=>no(Error('Modul gagal dimuat: '+name));document.body.appendChild(s)});
 }
 if(payload.packages&&(vault.active!==payload.active||vault.packages.length!==payload.packages.length||supBook.suppliers.length!==payload.suppliers.suppliers.length))throw Error('Paket tidak lolos validasi. Penyimpanan dihentikan.');
 last=snapshot();editing=true;window.queueSync=schedule;
 el('workspace').hidden=false;document.body.classList.add('full');
 if(!payload.packages){last='';schedule();await save()}
}
function tools(){
 const owner=role==='Owner';
 el('tools8').innerHTML='<details><summary>Tim, aktivitas dan cadangan</summary><p>Perubahan staf lain terlihat setelah muat ulang.</p><button id="panel8">Perbarui riwayat</button><div id="records8"></div></details><details><summary>Calon jamaah dari Marketing</summary><div id="prospects8"></div></details>';
 el('prospects8').innerHTML=vault.packages.map(p=>'<p><b>'+esc8(p.data.name)+'</b></p>'+((p.leads||[]).map(l=>'<p>'+esc8(l.name)+' / '+esc8(l.phone)+'</p>').join('')||'Belum ada calon jamaah.')).join('');
 const panel=async()=>{
  const info=await rpc('panel');
  const labels={portal_grant:'Hubungkan portal',portal_revoke:'Cabut akses portal',open:'Buka cabang',save:'Simpan paket',branch:'Tambah cabang',staff:'Akses staf',restore:'Pemulihan',pay:'Pembayaran',docs:'Dokumen',lead:'Calon jamaah'};
  el('records8').innerHTML='<h3>Anggota cabang</h3>'+info.staff.map(x=>'<p>'+esc8(x.email)+' / '+esc8(x.job)+'</p>').join('')+
  (owner?'<form class="line" id="staff8"><input type="email" id="person8" placeholder="Email terverifikasi" required><select id="job8">'+['Operasional','Finance','Marketing','Admin','Cabut'].map(j=>'<option>'+j+'</option>').join('')+'</select><button>Atur akses</button></form><h3>Cabang baru</h3><form id="add8" class="line"><input required maxlength="70" id="name8" placeholder="Nama cabang"><button>Tambah cabang</button></form>':'')+
  '<h3>Aktivitas terakhir</h3><div class="events">'+info.logs.map(l=>'<p>'+stamp(l.stamp)+' / '+esc8(l.email)+' / '+esc8(l.job)+' / '+esc8(labels[l.action]||l.action)+' '+esc8(l.detail)+'</p>').join('')+'</div>'+
  '<h3>Cadangan otomatis</h3><p>Maksimal 20 versi sebelum perubahan.</p>'+(owner&&info.history.length?'<div class="line"><select id="version8">'+info.history.map(h=>'<option value="'+Number(h.id)+'">#'+Number(h.id)+' / '+stamp(h.stamp)+'</option>').join('')+'</select><button id="restore8">Pulihkan versi</button></div>':info.history.length+' versi');
  if(!owner)return;
  el('staff8').onsubmit=run(async()=>{
   const email=val('person8'),job=val('job8');
   if(!confirm(job+' / '+email+' di cabang ini?'))return;
   await rpc('staff',{email,job});await panel();status('Akses diperbarui.');
  });
  el('add8').onsubmit=run(async()=>{
   await rpc('branch',{name:val('name8')});await branches();status('Cabang ditambahkan. Pilih di daftar cabang.');
  });
  if(el('restore8'))el('restore8').onclick=run(async()=>{
   if(dirty||busy)throw Error('Tunggu penyimpanan selesai.');
   if(!confirm('Pulihkan seluruh cabang? Versi saat ini ikut dicadangkan.'))return;
   await rpc('restore',{id:val('version8')});location.reload();
  });
 };
 el('panel8').onclick=run(panel);panel().catch(fail);
}
function desk(){
 const finance=role==='Finance',market=role==='Marketing';
 el('desk').hidden=false;
 const title=finance?'Tagihan dan pembayaran':market?'Calon jamaah':'Verifikasi dokumen';
 el('desk').innerHTML='<h2>'+title+'</h2>'+data.map((p,i)=>'<article><h3>'+esc8(p.name)+' / '+esc8(p.start||'Belum dijadwalkan')+'</h3>'+
 (market?'<form class="line" data-p="'+i+'"><input required name="person" maxlength="100" placeholder="Nama calon jamaah"><input required name="phone" type="tel" placeholder="WhatsApp"><button>Tambah calon jamaah</button></form>':'')+
 ((p.rows||[]).map((r,k)=>{
 if(market)return '<p>'+esc8(r.name)+' / '+esc8(r.phone)+'</p>';
 const tag='<form class="line" data-p="'+i+'" data-k="'+k+'">';
 if(finance){
  const remaining=r.amount-r.payments.reduce((a,x)=>a+x.amount,0);
  return tag+'<b>'+esc8(r.party)+'</b> '+(r.kind==='income'?'Masuk':'Keluar')+' / '+esc8(r.due)+' / '+price(remaining)+(remaining?'<input type="number" min="1" max="'+remaining+'" required name="amount" placeholder="Nominal"><button>Catat pembayaran</button>':' Lunas')+'</form>';
 }
 return tag+'<b>'+esc8(r.name)+'</b> '+esc8(r.room||'Belum ada kamar')+['Paspor','Visa','Foto'].map((x,n)=>'<label><input type="checkbox" name="d'+n+'" '+(r.docs[n]?'checked':'')+'>'+x+'</label>').join('')+'<button>Simpan checklist</button></form>';
 }).join('')||'<p>Belum ada data.</p>')+'</article>').join('');
 el('desk').onsubmit=run(async e=>{
  const f=e.target,p=data[f.dataset.p],r=p.rows?.[f.dataset.k],v=new FormData(f);
  const args={pkg:p.id,id:r?.id};
  if(market)Object.assign(args,{name:v.get('person'),phone:v.get('phone')});
  else if(finance){args.amount=Number(v.get('amount'));if(!confirm('Catat '+price(args.amount)+' untuk '+r.party+'?'))return}
  else args.docs=[0,1,2].map(i=>v.has('d'+i));
  await rpc(market?'lead':finance?'pay':'docs',args);
  const next=await rpc('open');if(next.job!==role)return location.reload();
  rev=next.rev;data=next.data;desk();status('Perubahan tersimpan.');
 });
}
async function branches(){
 const options=await rpc('branches');
 el('branch8').innerHTML=options.map(x=>'<option value="'+esc8(x.id)+'">'+esc8(x.name)+' / '+esc8(x.job)+'</option>').join('');
 if(!options.some(x=>x.id===branch))branch=options[0]?.id||'';
 el('branch8').value=branch;
}
async function openPortal(){
 const rows=await portalApi('mine');
 el('access').hidden=true;el('team').hidden=false;el('identity8').textContent=email;el('reload8').onclick=run(openPortal);Travel10.portal(rows);status('Portal jamaah');
}
async function start(){
 if(el('mode10').value==='portal'){await openPortal();return}
 await branches();el('access').hidden=true;el('team').hidden=false;
 el('identity8').textContent=email;
 if(!branch){await openPortal();return}
 const current=await rpc('open');role=current.job;rev=current.rev;data=current.data;
 el('identity8').textContent=role+' / '+email;
 if(['Owner','Admin'].includes(role)){await initWorkspace(data);tools();Travel10.manager({api:portalApi,save,run,status})}else desk();
 status('Terhubung / '+role);
}
function restart(id){
 sessionStorage.setItem('umroh8-switch',JSON.stringify({token,email,branch:id,until:Date.now()+15000}));
 dirty=false;location.reload();
}
el('branch8').onchange=run(async()=>{
 const id=val('branch8');el('branch8').value=branch;await save();restart(id);
});
el('reload8').onclick=run(async()=>{
 if(blocked){if(!confirm('Muat ulang dan buang perubahan yang belum tersimpan?'))return}
 else await save();
 restart(branch);
});
el('exit8').onclick=run(async()=>{
 if(dirty&&!confirm('Ada perubahan belum tersimpan. Tetap keluar?'))return;
 clearTimeout(timer);dirty=false;
 try{await post('/auth/v1/logout?scope=local',{})}finally{token='';location.reload()}
});
el('auth8').onsubmit=run(async()=>{
 email=val('email8');const password=el('pass8').value;el('pass8').value='';
 status('Memeriksa akun...');
 const session=await post('/auth/v1/token?grant_type=password',{email,password});
 token=session.access_token;await start();
});
el('join8').onclick=run(async()=>{
 if(!el('auth8').reportValidity())return;
 const password=el('pass8').value;
 if(password.length<12)throw Error('Gunakan minimal 12 karakter.');
 el('pass8').value='';
 await post('/auth/v1/signup',{email:val('email8'),password});
 status('Periksa email konfirmasi. Jamaah dapat meminta admin menghubungkan booking. Staf dapat meminta akses Owner.');
});
const saved=sessionStorage.getItem('umroh8-switch');
sessionStorage.removeItem('umroh8-switch');
if(saved){
 const s=JSON.parse(saved);
 if(s.until>Date.now()){token=s.token;email=s.email;branch=s.branch;start().catch(fail)}
}
})();