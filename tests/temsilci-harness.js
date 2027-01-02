// Satış temsilcisi: teklif eşitlemesi CRM'deki değişikliği geri almaz. Tarayıcıda index.html üzerinde; fetch ve db sahtedir (canlıya yazmaz).
(async()=>{
  let pass=0; const failures=[]; const ok=(c,m)=>c?pass++:failures.push(m);
  const yazilan=[]; let degistir=null;
  db.collection = kol => ({ doc: id => ({ set: async (d,o) => { yazilan.push({kol,id,d:{...d},merge:!!(o&&o.merge)}); }, get: async()=>({exists:false,data:()=>({})}) }) });
  window.fetch = async () => ({ ok:false, status:500, json: async()=>null });
  const durum = (rep) => { window.fetchQuotationStatuses = async ids => { if(degistir){ degistir(); degistir=null; }
    return new Map(ids.map(id=>[id,{ id, exists:true, status:'SENT', salesRep:rep, reference:'AP-T-1', grandTotalEur:2000 }])); }; };
  const O = (rep) => ({ id:'o1', title:'P', customerId:'', stage:'TEKLİF', assignedTo:rep, value:1000, quotationId:'q1', quotationStatus:'SENT', tenderRef:'AP-T-0' });
  const kur = o => { state.testMode=false; state.sandbox=false; state.view='login'; state.currentUser={displayName:'Erkan',isAdmin:true}; state.opportunities=[o]; state.proposals=[]; yazilan.length=0; };
  const yeni = () => state.opportunities[0].assignedTo;
  const yazilanRep = () => yazilan.filter(w=>w.kol==='opportunities' && 'assignedTo' in w.d).map(w=>w.d.assignedTo);

  kur(O('Ahsen')); durum('Erkan'); await syncQuotationRefs();
  ok(yeni()==='Ahsen','a) CRM temsilcisi korunur, bulunan: '+yeni());
  ok(yazilanRep().every(x=>x==='Ahsen'),'a) eski temsilci yazılmaz: '+yazilanRep());
  ok(state.opportunities[0].value===2000,'a) tutar yine eşitlenir');

  kur(O('Erkan')); durum('Erkan'); degistir=()=>{ state.opportunities=[{...state.opportunities[0], assignedTo:'Ahsen'}]; };
  await syncQuotationRefs();
  ok(yeni()==='Ahsen','b) eşitleme sürerken yapılan değişiklik ekranda kalır, bulunan: '+yeni());
  ok(yazilanRep().every(x=>x==='Ahsen'),'b) eski kopya yazılmaz: '+yazilanRep());
  ok(yazilan.filter(w=>w.kol==='opportunities').every(w=>w.merge),'c) yalnız değişen alanlar yazılır');

  kur(O('')); durum('Servet'); await syncQuotationRefs();
  ok(yeni()==='Servet','d) boş temsilci tekliften dolar, bulunan: '+yeni());
  return JSON.stringify({pass,fail:failures.length,failures});
})()
