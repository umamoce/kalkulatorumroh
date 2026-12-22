'use strict';
function cleanCRM(rows=[],book){
 if(!Array.isArray(rows)||rows.length>500) throw Error('Daftar jamaah tidak valid.');
 const ids=new Set(), rooms=new Map();
 return rows.map(j=>{
  const bill=book?.items.find(x=>x.id===j.id);
  if(!bill||bill.kind!=='income'||bill.category!==FIN_REVENUE[0]||bill.party!==j.name||ids.has(j.id)||!/^J-[A-F0-9]{12}$/.test(j.id)||bill.ref!==j.id)
   throw Error('Tagihan booking terhubung. Pertahankan kode, nama dan kategori. Ubah identitas melalui menu Jamaah.');
  ids.add(j.id);
  if(typeof j.name!=='string'||!j.name.trim()||j.name.length>110||typeof j.phone!=='string'||!/^\+?\d{8,16}$/.test(j.phone)||!['L','P'].includes(j.sex)||typeof j.room!=='string'||j.room.length>20||!['Quad','Triple','Double'].includes(j.type)||!Array.isArray(j.docs)||j.docs.length!==3||!j.docs.every(v=>typeof v==='boolean'))throw Error('Periksa nama, telepon dan tipe kamar.');
  if(j.room){
   const key=j.room.trim().toUpperCase(), group=rooms.get(key)||{type:j.type,n:0};
   if(group.type!==j.type||++group.n>{Quad:4,Triple:3,Double:2}[j.type]) throw Error('Grup kamar penuh atau tipe kamar berbeda.');
   rooms.set(key,group);
  }
  return {id:j.id,name:j.name,phone:j.phone,sex:j.sex,room:j.room,type:j.type,docs:j.docs};
 });
}
function bookingNext(pkg,j,amount,due,limit){
 const finance=clone(pkg.finance), rows=clone(pkg.crm||[]);
 const i=rows.findIndex(x=>x.id===j.id);
 if(i<0){
  if(rows.length>=limit)throw Error('Kuota jamaah penuh. Periksa kursi dan jumlah TL.');
  rows.push(j);
  finance.items.push({id:j.id,ref:j.id,kind:'income',category:FIN_REVENUE[0],date:finLocalDate(),recognized:false,payments:[]});
 }else rows[i]=j;
 Object.assign(finance.items.find(x=>x.id===j.id),{party:j.name,amount,due});
 const checked=cleanFinance(finance);
 return {finance:checked,crm:cleanCRM(rows,checked)};
}