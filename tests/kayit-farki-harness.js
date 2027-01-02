// Açık kalmış eski ekran, başka yerde değiştirilen alanları geri döndürmez (tüm menülerin ortak kaydı: saveDoc).
// Tarayıcıda index.html üzerinde; db bellekte sahtedir (canlıya yazmaz).
(async()=>{
  let pass=0; const failures=[]; const ok=(c,m)=>c?pass++:failures.push(m);
  const depo={}; const kopya=v=>JSON.parse(JSON.stringify(v));
  const SIL=firebase.firestore.FieldValue.delete();
  db.collection = k => ({
    get: async()=>({ docs:Object.entries(depo[k]||{}).map(([id,d])=>({id,data:()=>kopya(d)})) }),
    doc: id => ({
      set: async(d,o)=>{ depo[k]=depo[k]||{}; depo[k][id]=o&&o.merge?Object.assign({},depo[k][id],kopya(d)):kopya(d); },
      update: async p=>{ if(!(depo[k]||{})[id]) throw Object.assign(new Error('yok'),{code:'not-found'});
        Object.entries(p).forEach(([a,v])=>{ if(v&&v.constructor===SIL.constructor) delete depo[k][id][a]; else depo[k][id][a]=kopya(v); }); },
      delete: async()=>{ delete depo[k][id]; }, get: async()=>({exists:!!(depo[k]||{})[id], data:()=>kopya(depo[k][id])}) }) });
  state.testMode=false; state.sandbox=false; state.view='login'; state.currentUser={displayName:'Erkan',isAdmin:true};
  const oku=async k=>{ state[k]=await loadCollection(k); };
  const menuler=['opportunities','customers','suppliers','proposals','services','serviceOpps','maintenances','visits','appointments','checklists','serviceForms','fieldReports','leads','evaluations','tasks'];
  for(const k of menuler){
    depo[k]={ r1:{ title:'A', assignedTo:'Erkan', stage:'TEKLİF', note:'x', ek:{a:1,b:2}, sil:'1' } };
    await oku(k);
    depo[k].r1.assignedTo='Ahsen'; depo[k].r1.yeniAlan='b';           // başka ekranda yapılan değişiklik
    await saveDoc(k,'r1',{ ...state[k][0], note:'y' });               // eski ekrandan yalnız not
    ok(depo[k].r1.note==='y' && depo[k].r1.assignedTo==='Ahsen' && depo[k].r1.yeniAlan==='b', k+': başkasının değişikliği korunmalı '+JSON.stringify(depo[k].r1));
  }
  const k='opportunities';
  const sifirla=async()=>{ depo[k]={ r1:{ title:'A', note:'x', ek:{a:1,b:2}, sil:'1', liste:[1] } }; await oku(k); };
  await sifirla(); let d={...state[k][0], note:''}; delete d.sil; await saveDoc(k,'r1',d);
  ok(depo[k].r1.note==='' && !('sil' in depo[k].r1),'alan temizleme ve silme yazılır');
  await sifirla(); await saveDoc(k,'r1',{...state[k][0], ek:{a:1}}); ok(!('b' in depo[k].r1.ek),'iç içe anahtar silinir');
  await sifirla(); const o=state[k][0]; o.liste.push(2); o.note='yerinde'; await saveDoc(k,'r1',o);
  ok(depo[k].r1.liste.length===2 && depo[k].r1.note==='yerinde','yerinde değiştirilen kayıt da yazılır');
  await sifirla(); let y={...state[k][0], note:'z'}; await saveDoc(k,'r1',y); state[k]=[y]; await saveDoc(k,'r1',{...y, note:'x'});
  ok(depo[k].r1.note==='x','eski değere geri dönüş yazılır');
  await sifirla(); const eski={...state[k][0]}; await db.collection(k).doc('r1').set({sil:''},{merge:true}); state[k]=[{...eski, sil:''}];
  await saveDoc(k,'r1',{...state[k][0], sil:'1'}); ok(depo[k].r1.sil==='1','doğrudan yazmadan sonra geri dönüş yazılır');
  await sifirla(); delete depo[k].r1; await saveDoc(k,'r1',{...state[k][0], note:'q'}); ok(!depo[k].r1,'silinmiş kayıt diriltilmez');
  await saveDoc(k,'yeni',{id:'yeni',title:'N'}); ok(depo[k].yeni.title==='N','yeni kayıt açılır');
  return JSON.stringify({pass,fail:failures.length,failures});
})()
