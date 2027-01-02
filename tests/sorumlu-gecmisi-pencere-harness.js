// Tarayıcıda (yerel index.html, sahte veri) çalışır: açık bakım penceresi yeniden çizildikten sonra kaydet.
(async()=>{
  const sonuc=[]; const bekle=()=>new Promise(r=>setTimeout(r,60));
  // Oturum açılmadan pencere çizilmediği için pencere doğrudan bir kutuya kurulur; yeniden çizim aynı yoldan geçer.
  const kutu=document.body.appendChild(document.createElement('div')); const asilSetState=setState;
  setState=p=>{ Object.assign(state,p); kutu.innerHTML=''; if(state.modal) kutu.appendChild(buildMaintModal(state.modal.item)); };
  const sahte={ collection:()=>({ doc:()=>({ get:async()=>({exists:false}), set:async()=>{}, update:async()=>{} }), add:async()=>({}), where(){ return this; }, get:async()=>({docs:[]}) }) };
  const gercek=db.collection; db.collection=sahte.collection;
  const asilSave=window.saveMaint; let kaydedilen=null; saveMaint=async f=>{ kaydedilen=f; };
  const kisiler=['Ali','Veli','Can'].map((n,i)=>({id:'u'+i, displayName:n, isAdmin:i===0, departman:'teknik'}));
  const kayit={id:'m1', jobName:'Bakım', customerId:'c1', assignedTo:'Ali', serviceContact:'Ali', status:'Hizmet Henüz Verilmedi', mtSystems:[], createdAt:'2027-01-01'};
  async function senaryo(ad, kullanici, baskasi, beklenen){
    kaydedilen=null;
    Object.assign(state,{ currentUser:kisiler[0], users:kisiler, customers:[{id:'c1',name:'M'}], maintenances:[JSON.parse(JSON.stringify(kayit))], tasks:[], proposals:[], opportunities:[], testMode:true });
    setState({ modal:{ type:'maintenance', item:state.maintenances[0] } }); await bekle();
    const secim=()=>[...kutu.querySelectorAll('select')].find(s=>((s.parentElement.querySelector('label')||{}).textContent||'').includes('Servis İlgilisi'));
    if(kullanici){ const s=secim(); s.value=kullanici; s.dispatchEvent(new Event('change')); }
    if(baskasi) state.maintenances=state.maintenances.map(m=>({...m, serviceContact:baskasi}));
    // Sistem ekle: pencere taslakla yeniden açılır
    const ekle=[...kutu.querySelectorAll('button')].find(b=>/Sistem Ekle/i.test(b.textContent)); if(!ekle) throw new Error('Sistem Ekle yok');
    ekle.click(); await bekle();
    [...kutu.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Kaydet').pop().click(); await bekle();
    sonuc.push({ad, beklenen, gelen:kaydedilen ? kaydedilen.serviceContact : '(kaydedilmedi)', copAlan:kaydedilen ? Object.keys(kaydedilen).filter(k=>/acilis/i.test(k)).length : 0});
    setState({modal:null}); await bekle();
  }
  try{
    await senaryo('kullanıcının seçimi korunur','Can',null,'Can');
    await senaryo('dokunulmayan alan güncel değeri alır',null,'Veli','Veli');
  }catch(e){ sonuc.push({ad:'HATA', beklenen:'', gelen:String(e.message)}); }
  db.collection=gercek; saveMaint=asilSave; setState=asilSetState; kutu.remove();
  return JSON.stringify(sonuc);
})()
