const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),today=()=>iso(new Date());
const add=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const COL=['#e8b4c4','#c9b6e4','#b8d8c8','#f2d0a4','#b9cfe8'];
// pola: klucz:Etykieta:typ
const M={};const def=(g,id,name,fields,o={})=>M[id]={g,name,f:fields.split('|').filter(Boolean).map(x=>{const[k,l,t='text']=x.split(':');return{k,l,t}}),...o};
def('Codzienność','home','Start','');
def('Codzienność','cal','Kalendarz','title:Co|date:Dzień:date|time:Godzina:time|color:Kolor:color');
def('Codzienność','tasks','Zadania','title:Zadanie|date:Termin:date|cat:Kategoria|prio:Priorytet:sel=Zwykły,Ważny,Pilny',{check:1});
def('Codzienność','week','Planer tygodnia','');
def('Codzienność','habits','Nawyki','title:Nawyk',{days:1});
def('Codzienność','notes','Notatnik','title:Tytuł|note:Notatka:area');
def('Cele i rozwój','goals','Mój 2027','title:Cel|pct:Postęp (%):number|note:Pierwszy krok:area');
def('Cele i rozwój','vision','Vision board','title:Podpis|img:Zdjęcie:img');
def('Cele i rozwój','challenge','Wyzwania','title:Wyzwanie (30 dni)|note:Zasady:area',{days:30});
def('Cele i rozwój','journal','Dziennik','date:Dzień:date|title:Nastrój:sel=😊,🙂,😐,😔,😣|note:Myśli:area|thanks:Jestem wdzięczna za:area');
def('Cele i rozwój','review','Przeglądy','title:Tydzień lub miesiąc|good:Co się udało:area|next:Co zmieniam:area');
def('Cele i rozwój','media','Książki i filmy','title:Tytuł|type:Rodzaj:sel=Książka,Film,Serial|note:Ocena i wrażenia:area',{check:1});
def('Cele i rozwój','work','Nauka i praca','title:Projekt lub egzamin|date:Termin:date|note:Plan:area',{check:1});
def('Zdrowie','care','Pielęgnacja i uroda','title:Krok lub rytuał|when:Kiedy:sel=Rano,Wieczór,Co tydzień|note:Produkty:area',{days:1});
def('Zdrowie','sport','Treningi','title:Trening|date:Dzień:date|min:Minuty:number|note:Ćwiczenia:area',{check:1});
def('Zdrowie','sleep','Sen i woda','date:Dzień:date|title:Godziny snu:number|water:Szklanki wody:number');
def('Zdrowie','cycle','Cykl','date:Pierwszy dzień okresu:date|len:Ile dni trwał:number|note:Objawy:area');
def('Zdrowie','med','Leki i wizyty','title:Lek, wizyta lub badanie|date:Dzień:date|time:Godzina:time|note:Uwagi:area',{check:1});
def('Dom i pieniądze','budget','Budżet','title:Opis|amount:Kwota (zł):number|type:Rodzaj:sel=Wydatek,Wpływ,Oszczędności|cat:Kategoria|date:Dzień:date');
def('Dom i pieniądze','bills','Rachunki','title:Nazwa|amount:Kwota (zł):number|date:Termin:date',{check:1});
def('Dom i pieniądze','meals','Posiłki','date:Dzień:date|title:Danie|note:Przepis:area');
def('Dom i pieniądze','shop','Zakupy','title:Produkt|qty:Ilość',{check:1});
def('Dom i pieniądze','clean','Sprzątanie','title:Obowiązek|when:Jak często:sel=Codziennie,Co tydzień,Co miesiąc',{days:1});
def('Dom i pieniądze','bday','Urodziny i prezenty','title:Kto|date:Data urodzin:date|note:Pomysły na prezent:area');
def('Przyjemności','travel','Podróże','title:Dokąd|date:Wyjazd:date|amount:Budżet (zł):number|note:Plan:area|img:Zdjęcie:img');
def('Przyjemności','pack','Lista pakowania','title:Rzecz|trip:Wyjazd',{check:1});
def('Przyjemności','wish','Marzenia i wishlista','title:Marzenie|amount:Cena (zł):number|note:Link lub opis:area|img:Zdjęcie:img',{check:1});
def('Przyjemności','set','Wygląd i synchronizacja','');

let DB={},page='home',offset=0,mode='week',fb=null,user=null,status='';
const idb=new Promise(r=>{const q=indexedDB.open('planer',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>r(q.result)});
const persist=async()=>(await idb).transaction('s','readwrite').objectStore('s').put(DB,'db');
const items=m=>Object.values(DB).filter(x=>x.m===m&&!x.x).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')||(a.time||'').localeCompare(b.time||''));
function push(o){if(fb&&user)fb.setDoc(fb.doc(fb.db,'users',user.uid,'items',o.id),o).catch(e=>{status='Błąd synchronizacji: '+e.code;render()})}
function save(o){o.id||=crypto.randomUUID();o.t=Date.now();DB[o.id]=o;persist();push(o);render()}
const cfg=(k,d='')=>DB['cfg-'+k]?.v??d,setCfg=(k,v)=>save({id:'cfg-'+k,m:'cfg',v});

function form(m,o={}){const d=$('#dlg');d.innerHTML=`<form method="dialog"><h2>${M[m].name}</h2>${M[m].f.map(({k,l,t})=>{const v=esc(o[k]??(t==='date'?today():''));return`<label>${l}${t==='area'?`<textarea name="${k}" rows="3">${v}</textarea>`:t.startsWith('sel=')?`<select name="${k}">${t.slice(4).split(',').map(s=>`<option ${s===o[k]?'selected':''}>${s}</option>`).join('')}</select>`:t==='color'?`<select name="${k}">${['róż','lawenda','mięta','brzoskwinia','błękit'].map((s,i)=>`<option value="${i}" ${i==o[k]?'selected':''}>${s}</option>`).join('')}</select>`:t==='img'?`<input type="file" accept="image/*" name="${k}">`:`<input name="${k}" type="${t}" value="${v}" step="any">`}</label>`}).join('')}<button class="pri" value="ok">Zapisz</button> <button value="no" formnovalidate>Anuluj</button> ${o.id?'<button value="del">Usuń</button>':''}</form>`;
d.returnValue='';d.showModal();d.onclose=async()=>{const a=d.returnValue;if(a==='del')return save({...o,x:1});if(a!=='ok')return;const n={...o,m};for(const{k,t}of M[m].f){const el=d.querySelector(`[name="${k}"]`);if(t==='img'){if(el.files[0])n[k]=await shrink(el.files[0])}else n[k]=el.value}save(n)}}
async function shrink(file){const b=await createImageBitmap(file),s=Math.min(1,900/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}

function card(x){const o=M[x.m];let h=`<div class="c ${x.done?'done':''}">${x.img?`<img src="${esc(x.img)}" alt="">`:''}${o.check?`<input type="checkbox" data-done="${x.id}" ${x.done?'checked':''}> `:''}<b>${esc(x.title||x.date)}</b>`;
for(const{k,l,t}of o.f)if(k!=='title'&&t!=='img'&&t!=='color'&&x[k])h+=`<div class="m">${l}: ${esc(x[k])}</div>`;
if(x.m==='goals')h+=`<progress max="100" value="${+x.pct||0}"></progress>`;
if(o.days){const days=x.d||{};let s=0,day=days[today()]?today():add(today(),-1);while(days[day]){s++;day=add(day,-1)}
const n=Object.values(days).filter(Boolean).length;h+=`<div class="m">Seria: ${s} dni${o.days===30?`, zrobione ${n}/30<progress max="30" value="${n}"></progress>`:''}</div>`;
for(let i=-6;i<=0;i++){const k=add(today(),i);h+=`<button class="d ${days[k]?'pri':''}" data-day="${x.id}|${k}">${+k.slice(8)}</button>`}}
return h+`<div><button data-edit="${x.id}">Edytuj</button></div></div>`}
const list=a=>a.length?`<div class="grid">${a.map(card).join('')}</div>`:'<p class="m">Jeszcze pusto. Dodaj pierwszy wpis.</p>';
const ev=x=>`<div class="ev" style="background:${COL[x.color||0]}" data-edit="${x.id}">${esc(x.time)} ${esc(x.title)}</div>`;
function calendar(){const base=new Date();base.setHours(12);let start,n;
if(mode==='week'){base.setDate(base.getDate()-(base.getDay()+6)%7+offset*7);start=iso(base);n=7}
else{base.setDate(1);base.setMonth(base.getMonth()+offset);base.setDate(1-(base.getDay()+6)%7);start=iso(base);n=42}
const label=new Date(add(start,n>7?15:0)+'T12:00').toLocaleDateString('pl',n>7?{month:'long',year:'numeric'}:{day:'numeric',month:'long',year:'numeric'});
let h=`<p><button data-nav="-1">‹</button> <button data-nav="0">Dziś</button> <button data-nav="1">›</button> <button data-mode>${n>7?'Tydzień':'Miesiąc'}</button> ${label}</p><div class="${n>7?'month':'week'}">`;
for(let i=0;i<n;i++){const k=add(start,i);h+=`<div class="c day" data-new="${k}"><b>${n>7?+k.slice(8):new Date(k+'T12:00').toLocaleDateString('pl',{weekday:'short',day:'numeric'})}</b>${items('cal').filter(x=>x.date===k).map(ev).join('')}</div>`}return h+'</div>'}

const V={
home(){const now=new Date(),h=now.getHours(),t=today(),due=['tasks','med','bills','work','sport'].flatMap(items).filter(x=>!x.done&&x.date&&x.date<=t),
bd=items('bday').map(x=>{let n=t.slice(0,4)+x.date.slice(4);if(n<t)n=(+t.slice(0,4)+1)+x.date.slice(4);return[n,x]}).filter(([n])=>n<=add(t,30)).sort();
return`<div class="big">${now.toLocaleTimeString('pl',{hour:'2-digit',minute:'2-digit'})}</div><h1>${h<18?'Dzień dobry':'Dobry wieczór'} ${esc(cfg('name'))}</h1><p class="m">${now.toLocaleDateString('pl',{weekday:'long',day:'numeric',month:'long'})}</p>
<h2>Dziś w kalendarzu</h2>${items('cal').filter(x=>x.date===t).map(ev).join('')||'<p class="m">Wolny dzień.</p>'}<h2>Do zrobienia</h2>${list(due)}
${bd.length?'<h2>Zbliżające się urodziny</h2>'+bd.map(([n,x])=>`<p>${esc(x.title)}: ${n}</p>`).join(''):''}`},
cal:calendar,
week(){mode='week';return calendar()+'<h2>Zadania na ten tydzień</h2>'+list(items('tasks').filter(x=>x.date>=add(today(),-((new Date().getDay()+6)%7))&&x.date<=add(today(),6-((new Date().getDay()+6)%7))))},
goals(){return`<div class="big">2027</div><p>Słowo roku: <b>${esc(cfg('word','…'))}</b> <button data-word>Zmień</button></p>`+list(items('goals'))},
budget(){const month=today().slice(0,7),a=items('budget').filter(x=>x.date?.startsWith(month)),sum=t=>a.filter(x=>x.type===t).reduce((s,x)=>s+ +x.amount,0),out=sum('Wydatek'),cats={};
a.filter(x=>x.type==='Wydatek').forEach(x=>cats[x.cat||'Inne']=(cats[x.cat||'Inne']||0)+ +x.amount);
return`<div class="grid">${[['Wpływy',sum('Wpływ')],['Wydatki',out],['Oszczędności',sum('Oszczędności')],['Zostaje',sum('Wpływ')-out-sum('Oszczędności')]].map(([l,v])=>`<div class="c">${l}<h2>${v.toFixed(2)} zł</h2></div>`).join('')}</div>${Object.entries(cats).map(([c,v])=>`<div>${esc(c)}: ${v.toFixed(2)} zł<progress max="${out}" value="${v}"></progress></div>`).join('')}`+list(items('budget').reverse())},
cycle(){const a=items('cycle'),g=a.slice(1).map((x,i)=>(new Date(x.date)-new Date(a[i].date))/864e5),avg=g.length?Math.round(g.reduce((s,v)=>s+v)/g.length):28;
return(a.length?`<p>Następny okres około <b>${add(a.at(-1).date,avg)}</b> (cykl ${avg} dni). To tylko szacunek.</p>`:'')+list(a.reverse())},
set(){return`<div class="c"><h2>Wygląd</h2><p>Imię <input id="name" value="${esc(cfg('name'))}"></p><p>Tło <input type="color" data-color="bg" value="${cfg('bg','#1d1520')}"> Akcent <input type="color" data-color="acc" value="${cfg('acc','#d9a0b4')}"></p><p>Własne zdjęcie w tle <input type="file" accept="image/*" id="wall"> <button data-nowall>Usuń tło</button></p></div>
<div class="c"><h2>Synchronizacja</h2><p>${user?'Zalogowano: '+esc(user.email):'Niepołączono'} <span class="m">${esc(status)}</span></p>${user?'<button data-logout>Wyloguj</button>':`<textarea id="fbc" rows="6" style="width:100%" placeholder="Wklej tutaj firebaseConfig">${esc(localStorage.getItem('fbc')||'')}</textarea><p><input id="mail" type="email" placeholder="E-mail"> <input id="pass" type="password" placeholder="Hasło"> <button class="pri" data-login>Połącz</button></p>`}</div>
<div class="c"><h2>Kopia zapasowa</h2><button data-export>Eksportuj plik</button> Importuj <input type="file" id="imp" accept=".json"></div>`}};

function render(){if($('#dlg').open)return;const r=document.documentElement.style;r.setProperty('--bg',cfg('bg','#1d1520'));r.setProperty('--acc',cfg('acc','#d9a0b4'));document.body.style.backgroundImage=cfg('wall')?`linear-gradient(#1d1520bb,#1d1520bb),url(${cfg('wall')})`:'';
let g='';$('#nav').innerHTML=Object.entries(M).map(([id,m])=>(g!==m.g?`<h3>${g=m.g}</h3>`:'')+`<a href="#${id}" class="${id===page?'on':''}">${m.name}</a>`).join('');
if(document.activeElement?.matches('#view input:not([type=checkbox]),#view textarea'))return;
const m=M[page];$('#view').innerHTML=`<h1>${m.name}</h1>${m.f.length?'<button class="pri" data-add>Dodaj</button>':page==='week'?'':''}`+(V[page]?V[page]():list(items(page)))}

async function connect(email,pass){try{const txt=localStorage.getItem('fbc')||'';if(!txt)return;
const c={};for(const[,k,v]of txt.matchAll(/(\w+)["']?\s*:\s*["']([^"']+)["']/g))c[k]=v;
const u='https://www.gstatic.com/firebasejs/10.12.2/firebase-';const[A,U,F]=await Promise.all(['app','auth','firestore'].map(n=>import(u+n+'.js')));
if(!fb){const app=A.initializeApp(c),db=F.initializeFirestore(app,{localCache:F.persistentLocalCache()});fb={...F,db,U,auth:U.getAuth(app)};
let stop;U.onAuthStateChanged(fb.auth,me=>{user=me;stop?.();let first=true;if(me)stop=F.onSnapshot(F.collection(db,'users',me.uid,'items'),{includeMetadataChanges:true},s=>{const remote={};s.forEach(d=>{const o=d.data();remote[d.id]=o.t;if(!DB[d.id]||o.t>DB[d.id].t)DB[d.id]=o});persist();
if(first&&!s.metadata.fromCache){first=false;Object.values(DB).filter(o=>!(remote[o.id]>=o.t)).forEach(push)}status=s.metadata.fromCache?'offline':'zsynchronizowano';render()},e=>{status=e.code;render()});render()})}
if(email)await U.signInWithEmailAndPassword(fb.auth,email,pass)}catch(e){status='Nie udało się połączyć: '+(e.code||e.message);render()}}

document.addEventListener('click',e=>{const t=e.target.closest('button,a,[data-edit],[data-new]');if(!t)return;const d=t.dataset;
if(t.id==='menu')return $('#nav').classList.toggle('open');
if('add'in d)form(page);else if(d.edit){const x=DB[d.edit];form(x.m,x)}else if(d.new)form('cal',{date:d.new});
else if(d.day){const[id,k]=d.day.split('|'),x=DB[id];save({...x,d:{...x.d,[k]:!x.d?.[k]}})}
else if(d.nav){offset=+d.nav?offset+ +d.nav:0;render()}else if('mode'in d){mode=mode==='week'?'month':'week';offset=0;page='cal';render()}
else if('word'in d){const v=prompt('Twoje słowo roku',cfg('word'));if(v!==null)setCfg('word',v)}
else if('nowall'in d)setCfg('wall','');else if('logout'in d)fb.U.signOut(fb.auth);
else if('login'in d){localStorage.setItem('fbc',$('#fbc').value);connect($('#mail').value,$('#pass').value)}
else if('export'in d){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(DB)],{type:'application/json'}));a.download=`planer-${today()}.json`;a.click()}});
document.addEventListener('change',async e=>{const t=e.target;if(t.dataset.done)save({...DB[t.dataset.done],done:t.checked});else if(t.dataset.color)setCfg(t.dataset.color,t.value);else if(t.id==='name')setCfg('name',t.value);else if(t.id==='wall'&&t.files[0])setCfg('wall',await shrink(t.files[0]));
else if(t.id==='imp'&&t.files[0]){try{Object.values(JSON.parse(await t.files[0].text())).forEach(o=>{if(o.id&&(!DB[o.id]||o.t>DB[o.id].t)){DB[o.id]=o;push(o)}});persist();render()}catch{alert('To nie jest plik kopii planera.')}}});
onhashchange=()=>{page=M[location.hash.slice(1)]?location.hash.slice(1):'home';offset=0;mode='week';$('#nav').classList.remove('open');document.activeElement.blur();render()};
idb.then(db=>{const q=db.transaction('s').objectStore('s').get('db');q.onsuccess=()=>{DB=q.result||{};onhashchange();connect()}});
setInterval(()=>page==='home'&&render(),60000);
navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
