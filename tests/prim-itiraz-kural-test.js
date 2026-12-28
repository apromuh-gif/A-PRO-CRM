// Yönetici puanı itirazı (primItiraz): personel yalnız KENDİ itirazını BİR kez yazar; değiştiremez; okur.
// Kural metni firestore.rules'tan okunup çalıştırılır (emülatör yok; talep-onay-test.js kalıbı).
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const i=rules.indexOf('    function itirazCreateOk('); assert(i>0,'itiraz kuralı yok');
const fn=rules.slice(i, rules.indexOf('\n    }\n',i)+7);
const blok=rules.slice(rules.indexOf('match /primItiraz/{id}'), rules.indexOf('\n    }\n', rules.indexOf('match /primItiraz/{id}')));
const R={}; vm.createContext(R);
vm.runInContext(`var __m=true, string=String, request={auth:{token:{email:''}},resource:{data:{}}}; function isMember(){return __m;}
${fn}
function yaz(email, id, d, uye){ __m=uye!==false; request.auth.token.email=email; request.resource.data=d; return itirazCreateOk(id); }`, R);
const d={personEmail:'a@x', year:2027, q:2, metin:'x', at:'2027-07-05', personName:'Ali'};
assert.strictEqual(R.yaz('a@x','a@x_2027Q2',d),true,'kendi itirazı');
assert.strictEqual(R.yaz('b@x','a@x_2027Q2',d),false,'başkası adına yazamaz');
assert.strictEqual(R.yaz('a@x','a@x_2027Q3',d),false,'kimlik çeyrekle uyuşmalı');
assert.strictEqual(R.yaz('a@x','a@x_2027Q2',d,false),false,'üye olmayan');
assert(/allow create: if itirazCreateOk\(id\);/.test(blok));
assert(/allow update, delete: if isAdmin\(\);/.test(blok),'personel sonradan değiştiremez');
assert(/allow read: if isAdmin\(\) \|\| \(isMember\(\) && resource\.data\.personEmail == request\.auth\.token\.email\);/.test(blok));
console.log('✅ itiraz kuralı testleri geçti');
