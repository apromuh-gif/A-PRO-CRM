// TARAYICI DÜZENEĞİ — "Kazanıldı" akışını GERÇEK kayıt fonksiyonlarıyla (saveOpp / saveServ) sınar, HİÇBİR KAYIT YAZMAZ.
// Yalnız yerel kopyada (localhost) çalışır; canlı adreste kendini durdurur.
//   1) python3 -m http.server 8766 --bind 127.0.0.1   (proje klasöründe)
//   2) http://localhost:8766/index.html açılır (giriş YAPILMAZ)
//   3) konsola:  await eval(await (await fetch('/tests/kazanim-akisi-harness.js')).text())
// Veritabanı, ağ (Teklif Programı), bildirim ve onay pencereleri sahteleriyle değiştirilir; sonunda hepsi geri alınır.
(async function(){
if(typeof window==='undefined' || typeof state==='undefined'){ console.log('Bu düzenek tarayıcıda, yerel CRM sayfasında çalışır (dosyanın başındaki nota bakın).'); return; }
if(!['localhost','127.0.0.1'].includes(location.hostname)) return JSON.stringify({durdu:'Güvenlik: bu düzenek yalnız localhost üzerinde çalışır.'});

const RD=Date, gercek={ saveDoc:window.saveDoc, saveTask:window.personelSaveDoc, fetch:window.fetch, toast:window.showToast, render:window.render, setState:window.setState,
  confirm:window.confirm, prompt:window.prompt, alert:window.alert, coll:db.collection, tx:db.runTransaction, batch:db.batch };
const eskiState=Object.assign({}, state);
const yazilan=[], agCagrisi=[], uyari=[], kacak=[];
let pass=0, fail=0; const res=[];
const eq=(ad,beklenen,bulunan)=>{ if(JSON.stringify(beklenen)===JSON.stringify(bulunan)) pass++; else { fail++; res.push(ad+' — beklenen '+JSON.stringify(beklenen)+', bulunan '+JSON.stringify(bulunan)); } };
const gun=iso=>{ const t=new RD(iso+'T12:00:00').getTime(); window.Date=class extends RD{ constructor(...a){ if(!a.length) super(t); else super(...a); } static now(){ return t; } }; };
const bekle=()=>new Promise(r=>setTimeout(r,0));

const sahteBelge={ set:async()=>{ kacak.push('set'); }, update:async()=>{ kacak.push('update'); }, delete:async()=>{ kacak.push('delete'); }, get:async()=>({exists:false, data:()=>null}), onSnapshot:()=>()=>{} };
const sahteKol={ doc:()=>sahteBelge, add:async()=>{ kacak.push('add'); return sahteBelge; }, get:async()=>({docs:[], forEach:()=>{}, empty:true}), where:()=>sahteKol, orderBy:()=>sahteKol, limit:()=>sahteKol, onSnapshot:()=>()=>{} };

const ADMIN={ email:'zt-admin@t.local', displayName:'ZT Yönetici', isAdmin:true, department:'satis', active:true };
const SATIS={ email:'zt-satis@t.local', displayName:'ZT Satış', isAdmin:false, department:'satis', active:true };
const TEKNIK={ email:'zt-teknik@t.local', displayName:'ZT Teknik', isAdmin:false, department:'teknik', active:true };
const ALIM={ email:'zt-alim@t.local', displayName:'ZT Alım', isAdmin:false, department:'satinalma', active:true };

const F=(id,x)=>Object.assign({ id, title:'ZT '+id, customerId:'c1', value:1000, stage:'SICAK-1', salesType:'urun', assignedTo:SATIS.displayName, quotationId:'q-'+id, fiscalYear:2026, createdAt:'2026-11-01' }, x||{});
const sifirla=(yil,opps,servs)=>{
  Object.assign(state,{ currentUser:ADMIN, users:[ADMIN,SATIS,TEKNIK,ALIM], customers:[{id:'c1',name:'ZT Müşteri'}], opportunities:opps||[], services:servs||[], tasks:[], proposals:[], maintenances:[], fieldReports:[], trash:{}, activeFiscalYear:yil, testMode:false, sandbox:false, modal:null, view:'app' });
  yazilan.length=0; agCagrisi.length=0; uyari.length=0;
};
const O=id=>state.opportunities.find(o=>o.id===id);
const kaydet=async(id,degisiklik)=>{ await saveOpp(Object.assign({}, O(id), degisiklik), true); await bekle(); await bekle(); };

try{
  window.saveDoc=async(c,id,d)=>{ yazilan.push({c,id:String(id),d:JSON.parse(JSON.stringify(d))}); };
  window.personelSaveDoc=async(c,rec)=>{ yazilan.push({c,id:String(rec.id),d:rec}); const a=(state[c]||[]).filter(x=>x.id!==rec.id); state[c]=a.concat([rec]); };
  window.fetch=async(url,o)=>{ agCagrisi.push({url:String(url), body:o&&o.body?JSON.parse(o.body):null}); return { ok:true, status:200, json:async()=>({success:true, data:[]}), text:async()=>'' }; };
  window.showToast=m=>{ uyari.push(String(m)); };
  window.render=()=>{}; window.setState=p=>{ Object.assign(state,p); };
  window.confirm=()=>true; window.prompt=()=>''; window.alert=()=>{};
  db.collection=()=>sahteKol; db.runTransaction=async()=>{ kacak.push('transaction'); return true; }; db.batch=()=>({ set:()=>{}, update:()=>{}, delete:()=>{}, commit:async()=>{ kacak.push('batch'); } });

  // 1) 2026'da açılan fırsat 2027'de kazanılıyor
  gun('2027-02-01'); sifirla(2027,[F('a')]);
  await kaydet('a',{stage:'KAZANILDI'});
  eq('1 kazanım tarihi bugün', '2027-02-01', O('a').wonAt);
  eq('1 kazanım 2027ye yazılır', 2027, _pOppFY(O('a')));
  eq('1 2027 Mart dönemine girer, 2026ya girmez', [true,false], [_pWonYtd(O('a'),'2027-03'), _pWonYtd(O('a'),'2026-12')]);
  eq('1 Ocak dönemine girmez', false, _pWonYtd(O('a'),'2027-01'));
  eq('1 süreç görevleri açıldı ve 2027de sayılır', [true,true], [state.tasks.length>0, state.tasks.every(t=>taskPerfYear(t)===2027)]);
  eq('1 Teklif Programına onay isteği kazanım tarihiyle gitti', '2027-02-01', (agCagrisi.find(x=>x.body && x.body.quotationId==='q-a' && 'wonAt' in x.body)||{body:{}}).body.wonAt);

  // 2) Kazanılmış fırsat sonradan düzenlenince tarih değişmez
  gun('2027-05-10'); const gorevSayisi=state.tasks.length;
  await kaydet('a',{notes:'sonradan not'});
  eq('2 kazanım tarihi korunur', '2027-02-01', O('a').wonAt);
  eq('2 görevler ikinci kez açılmaz', gorevSayisi, state.tasks.length);

  // 3) Geri alınıp yeniden kazanılırsa yeni tarih
  await kaydet('a',{stage:'KAÇTI'});
  eq('3 kayıpta kazanım tarihi silinir', [null,'2027-05-10'], [O('a').wonAt, String(O('a').closedAt).slice(0,10)]);
  eq('3 ciro sayılmaz', false, _pWonYtd(O('a'),'2027-12'));
  gun('2027-06-15'); await kaydet('a',{stage:'KAZANILDI'});
  eq('3 yeniden kazanımda yeni tarih', '2027-06-15', O('a').wonAt);

  // 4) 31 Aralık'ta işaretlenen 2026'da kalır; 4 Ocak'ta işaretlenen 2027'ye geçer
  gun('2026-12-31'); sifirla(2026,[F('b')]); await kaydet('b',{stage:'KAZANILDI'});
  eq('4 31 Aralık → 2026', 2026, _pOppFY(O('b')));
  gun('2027-01-04'); sifirla(2027,[F('c')]); await kaydet('c',{stage:'KAZANILDI'});
  eq('4 4 Ocak → 2027', 2027, _pOppFY(O('c')));

  // 5) Servis satışı: fırsattan otomatik servis açılır, kazanım tarihi taşınır
  gun('2027-03-01'); sifirla(2027,[F('d',{salesType:'servis'})]);
  await kaydet('d',{stage:'KAZANILDI'});
  const sv=state.services.find(s=>s.opportunityId==='d')||{};
  eq('5 servis kaydı açıldı, tarihi ve yılı doğru', ['2027-03-01',2027], [sv.wonAt, recFY(sv)]);

  // 6) Servis talebinden doğrudan kazanım
  gun('2027-04-01'); sifirla(2027,[],[{id:'s1',title:'ZT servis',status:'Gönderildi',amount:500,fiscalYear:2026,createdAt:'2026-12-01',execActive:true}]);
  await saveServ(Object.assign({},state.services[0],{status:'Kazanıldı'}), true); await bekle();
  eq('6 servis 2027ye yazılır', ['2027-04-01',2027], [state.services[0].wonAt, recFY(state.services[0])]);
  gun('2027-08-01'); await saveServ(Object.assign({},state.services[0],{notes:'x'}), true); await bekle();
  eq('6 sonradan düzenlemede tarih korunur', '2027-04-01', state.services[0].wonAt);
  await saveServ(Object.assign({},state.services[0],{status:'Kaçtı'}), true); await bekle();
  eq('6 kaçınca tarih silinir', null, state.services[0].wonAt);

  // 7) Engeller: kurala uymayan kazanım hiç kaydedilmez
  gun('2027-04-01');
  sifirla(2027,[F('e',{salesType:''})]); await kaydet('e',{stage:'KAZANILDI'});
  eq('7 satış türü yoksa kayıt yok', [0,'SICAK-1'], [yazilan.length, O('e').stage]);
  sifirla(2027,[F('f',{quotationId:''})]); state.currentUser=SATIS; await kaydet('f',{stage:'KAZANILDI'});
  eq('7 teklifsiz fırsatı satışçı kazanamaz', [0,'SICAK-1'], [yazilan.length, O('f').stage]);
  sifirla(2027,[F('g',{quotationId:'',value:0})]); await kaydet('g',{stage:'KAZANILDI'});
  eq('7 teklifsiz ve değersiz kazanım yok', [0,'SICAK-1'], [yazilan.length, O('g').stage]);
}catch(e){ fail++; res.push('ÇALIŞMA HATASI: '+e.message+' '+String(e.stack||'').split('\n')[1]); }
finally{
  window.Date=RD;
  window.saveDoc=gercek.saveDoc; window.personelSaveDoc=gercek.saveTask; window.fetch=gercek.fetch; window.showToast=gercek.toast; window.render=gercek.render; window.setState=gercek.setState;
  window.confirm=gercek.confirm; window.prompt=gercek.prompt; window.alert=gercek.alert; db.collection=gercek.coll; db.runTransaction=gercek.tx; db.batch=gercek.batch;
  Object.keys(state).forEach(k=>{ if(!(k in eskiState)) delete state[k]; }); Object.assign(state, eskiState);
}
return JSON.stringify({pass, fail, engellenenDogrudanYazma:kacak, failures:res}, null, 1);
})();
