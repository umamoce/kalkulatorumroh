'use strict';
(()=>{
 const url='https://bgimnisqgpatqvbywpjp.supabase.co',apikey='sb_publishable_Bj1QqI8J_O28dhiE0hQfdA_pCdbnoz7';
 const path='/rest/v1/umroh_v7_vault';
 let token='',revision=null,email='',busy=false;
 const status=s=>{$('syncBadge').textContent=$('cloudState').textContent=s};
 let auto=false,timer,dirty=false;
 const pause=()=>{auto=false;clearTimeout(timer)};
 window.queueSync=()=>{
  if(!auto||!token)return;
  dirty=true;clearTimeout(timer);status('Perubahan lokal menunggu sinkronisasi');
  timer=setTimeout(async()=>{
   if(!auto||!dirty)return;
   if(busy)return window.queueSync();
   busy=true;
   try{await push()}catch(err){pause();status('Otomatis dijeda. '+err.message)}finally{busy=false}
  },1600);
 };
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 $('register').onclick=action(async()=>{
  if(!$('loginCloud').reportValidity())return status('Isi email dan kata sandi.');
  const email=finVal('cEmail').trim(),password=finVal('cPassword');
  if(password.length<12)return status('Gunakan minimal 12 karakter.');
  if(!confirm('Daftarkan '+email+' di Supabase? Email konfirmasi dapat dikirim.'))return status('Dibatalkan.');
  finSet('cPassword','');
  await request('/auth/v1/signup','POST',{email,password});
  status('Periksa email konfirmasi bila diperlukan, lalu masuk.');
 });
 async function request(route,method='GET',body){
  const headers={apikey,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  if(route.startsWith(path)&&method!=='GET')headers.Prefer='return=representation';
  const response=await fetch(url+route,{method,headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(!response.ok)throw Error(response.status===409?'Cadangan baru sudah ada. Masuk ulang untuk memeriksa.':response.status===401||route.includes('token')?'Periksa akun atau masuk ulang.':'Supabase menolak permintaan ('+response.status+').');
  return response.status===204?null:response.json();
 }
 function action(fn){return async e=>{
  e.preventDefault();if(busy)return;busy=true;status('Menghubungi Supabaseâ€¦');
  try{await fn()}catch(err){pause();status('Gagal â€¢ '+err.message)}finally{busy=false}
 }}
 $('loginCloud').onsubmit=action(async()=>{
  token='';const password=finVal('cPassword');finSet('cPassword','');
  const session=await request('/auth/v1/token?grant_type=password','POST',{email:finVal('cEmail').trim(),password});
  token=session.access_token;email=session.user.email;
  const [row]=await request(path+'?select=revision,updated_at');
  revision=row?.revision||null;
  $('loginCloud').hidden=true;$('cloudActions').hidden=false;
  status(email+' â€¢ '+(row?'Cadangan terakhir '+new Date(row.updated_at).toLocaleString('id-ID'):'Belum ada cadangan'));
 });
 $('cExit').onclick=action(async()=>{
  pause();dirty=false;try{await request('/auth/v1/logout?scope=local','POST')}finally{
   token='';revision=null;$('cloudActions').hidden=true;$('loginCloud').hidden=false;status('Keluar â€¢ Data lokal tetap ada.');
  }
 });
 $('cPush').onclick=action(async()=>{
  if(!confirm('Kirim seluruh data lokal perangkat ini ke '+email+'? Cadangan cloud sebelumnya akan diganti.'))return status('Dibatalkan.');
  await push();auto=true;
 });
 async function push(){
  clearTimeout(timer);
  const payload=clone({...vault,suppliers:supBook});
  const snapshot=JSON.stringify(payload);
  if(new TextEncoder().encode(JSON.stringify(payload)).length>4500000)throw Error('Cadangan terlalu besar.');
  const update={payload,revision:crypto.randomUUID()};
  if(revision)update.updated_at=new Date().toISOString();
  const [row]=await request(path+'?select=revision'+(revision?'&revision=eq.'+encodeURIComponent(revision):''),revision?'PATCH':'POST',update);
  if(!row)throw Error('Data cloud berubah di perangkat lain. Pulihkan dahulu.');
  revision=row.revision;
  dirty=snapshot!==JSON.stringify({...vault,suppliers:supBook});
  auto=true;
  if(dirty)window.queueSync();
  else status(email+' | Otomatis aktif | Tersimpan '+new Date().toLocaleString('id-ID'));
 }
 $('cPull').onclick=action(async()=>{
  const [row]=await request(path+'?select=payload,revision');
  if(!row)throw Error('Cadangan belum tersedia.');
  const v=row.payload;
  if(!Array.isArray(v.packages)||!v.packages.length||v.packages.length>100||!v.packages.some(p=>p.id===v.active)||new Set(v.packages.map(p=>p.id)).size!==v.packages.length)throw Error('Daftar paket tidak valid.');
  const next={active:v.active,packages:v.packages.map(p=>{
   if(!/^[a-zA-Z0-9.-]{1,100}$/.test(p.id))throw Error('Kode paket tidak valid.');
   const data=cleanData(p.data),finance=cleanFinance(p.finance);
   return {id:p.id,data,smart:cleanSmart(data,p.smart),finance,crm:cleanCRM(p.crm,finance)};
  })};
  const suppliers=validateBook(v.suppliers);
  if(!confirm('Ganti semua paket dan supplier lokal dengan cadangan '+email+'? Salinan sebelumnya akan diunduh.'))return status('Dibatalkan.');
  downloadSmart('Pra-pemulihan-Paket-V7.json',JSON.stringify({format:'umrah-smart-v7',...vault}),'application/json');
  downloadSmart('Pra-pemulihan-Supplier.json',JSON.stringify({format:'umrah-supplier-v5',...supBook}),'application/json');
  const old=localStorage.getItem(SUP_KEY);
  try{localStorage.setItem(SUP_KEY,JSON.stringify(suppliers));localStorage.setItem(SMART_KEY,JSON.stringify(next))}
  catch(err){if(old===null)localStorage.removeItem(SUP_KEY);else localStorage.setItem(SUP_KEY,old);throw err}
  pause();dirty=false;location.reload();
 });
})();