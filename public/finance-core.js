'use strict';
// Pure financial model. All recorded totals and cash settlements use whole IDR.
const FIN_LIMIT=1e12, FIN_CATEGORIES=['Tiket pesawat','Hotel jamaah','Hotel petugas','Visa','Transportasi','Katering','Perlengkapan','Manasik','Komisi','Saving / alokasi','Operasional lain'];
const FIN_REVENUE=['Penjualan paket','Pendapatan lain'];
const finEmpty=()=>({pax:0,opening:0,items:[]});
const finDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const finLocalDate=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const finMoney=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=FIN_LIMIT;
const finStr=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function cleanFinance(raw){
 if(raw===undefined||raw===null)return finEmpty();
 if(!raw||!Number.isInteger(raw.pax)||raw.pax<0||raw.pax>1000||!finMoney(raw.opening)||!Array.isArray(raw.items)||raw.items.length>500)throw Error('Data keuangan tidak valid.');
 const ids=new Set(), results=[];
 for(const r of raw.items){
  if(!r||typeof r.id!=='string'||!r.id||r.id.length>120||ids.has(r.id)||!['income','expense'].includes(r.kind)||!finMoney(r.amount)||r.amount===0||!finDate(r.date)||r.date>finLocalDate()||!finDate(r.due)||r.due<r.date||typeof r.recognized!=='boolean'||!Array.isArray(r.payments)||r.payments.length>100||!(r.kind==='income'?FIN_REVENUE:FIN_CATEGORIES).includes(r.category))throw Error('Tagihan tidak valid.');
  ids.add(r.id);let paid=0;const pids=new Set(),payments=r.payments.map(p=>{
   if(!p||typeof p.id!=='string'||!p.id||p.id.length>120||pids.has(p.id)||!finMoney(p.amount)||!p.amount||!finDate(p.date)||p.date<r.date||p.date>finLocalDate())throw Error('Pembayaran tidak valid.');
   pids.add(p.id);paid+=p.amount;return {id:p.id,date:p.date,amount:p.amount,method:finStr(p.method,40),ref:finStr(p.ref,100)};
  });
  if(paid>r.amount)throw Error('Pembayaran melebihi tagihan.');
  const party=finStr(r.party,150);if(!party)throw Error('Nama pihak wajib diisi.');
  results.push({id:r.id,kind:r.kind,category:r.category,party,ref:finStr(r.ref,100),note:finStr(r.note,300),date:r.date,due:r.due,amount:r.amount,recognized:r.recognized,payments});
 }
 return {pax:raw.pax,opening:raw.opening,items:results};
}
function finTotals(book,asOf=finLocalDate()){
 const out={income:0,expense:0,cashIn:0,cashOut:0,receivable:0,payable:0,overIn:0,overOut:0,recognizedIn:0,recognizedOut:0,saving:0,allocated:0,monthly:{},categories:{},entries:[]};
 for(const r of book.items){
  const inc=r.kind==='income',paid=r.payments.filter(p=>p.date<=asOf).reduce((a,p)=>a+p.amount,0),left=r.amount-paid;
  if(r.date<=asOf){
   out[inc?'income':'expense']+=r.amount;out[inc?'receivable':'payable']+=left;
   if(r.due<asOf)out[inc?'overIn':'overOut']+=left;
   if(r.recognized){if(!inc&&r.category==='Saving / alokasi')out.saving+=r.amount;else out[inc?'recognizedIn':'recognizedOut']+=r.amount;}
   if(!inc){const c=out.categories[r.category]??={committed:0,actual:0,paid:0};c.committed+=r.amount;c.actual+=r.recognized?r.amount:0;c.paid+=paid;}
  }
  for(const p of r.payments){if(p.date>asOf)continue;out[inc?'cashIn':'cashOut']+=p.amount;const m=p.date.slice(0,7),t=out.monthly[m]??={in:0,out:0};t[inc?'in':'out']+=p.amount;out.entries.push({...p,party:r.party,kind:r.kind,category:r.category,billRef:r.ref});}
  // Future-dated records excluded from totals; shown in the schedule.
 }
 out.cash=book.opening+out.cashIn-out.cashOut;out.profit=out.recognizedIn-out.recognizedOut;out.afterSaving=out.profit-out.saving;out.hpp=book.pax?out.recognizedOut/book.pax:null;out.projected=out.cash+out.receivable-out.payable;out.margin=out.recognizedIn?out.profit/out.recognizedIn*100:null;
 return out;
}
if(typeof module!=='undefined')module.exports={finEmpty,finTotals,cleanFinance,finDate};
