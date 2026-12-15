/* Kémia középiskolásoknak – közös adatok és működés (főoldal + osztályoldal) */
const GRADES=[
 {n:1,t:"1. osztály",s:"Általános kémia",topics:["Kémia mint tudomány","Anyagfajták","Atomszerkezet","Kémiai kötések","Diszperz rendszerek","Kémiai reakciók","Savak, bázisok, sók","Redoxreakciók"]},
 {n:2,t:"2. osztály",s:"Szervetlen kémia",topics:["Szervetlen anyagok a természetben","Periódusos rendszer, fizikai tulajdonságok","Reakciók és periodicitás","Fémek (s, p, d)","Komplex vegyületek","Nemfémek, félfémek, nemesgázok","Ipari folyamatok","Szervetlen szennyező anyagok"]},
 {n:3,t:"3. osztály",s:"Szerves kémia",topics:["Bevezetés a szerves kémiába","Szénhidrogének","Oxigéntartalmú vegyületek","Nitrogén- és kénvegyületek","Szerves szennyező anyagok"]},
 {n:4,t:"4. osztály",s:"Biokémia",topics:["Elméleti alapok","Aminosavak, peptidek, fehérjék","Szénhidrátok","Lipidek","Nukleinsavak","Vitaminok","Alkaloidok és antibiotikumok"]}];
/* keresési kulcsszavak témakörönként (a skripták fejezetcímeiből) */
const KW={
 "1-1":"tudományos módszer mérés SI mértékegység hiba grafikon laborszabály","1-2":"anyag tulajdonság keverék elem vegyület szétválasztás desztilláció szűrés",
 "1-3":"atom proton neutron elektron izotóp atommodell Bohr kvantumszám orbitál elektronkonfiguráció periódusos rendszer ionizációs energia",
 "1-4":"ionos kovalens fémes kötés Lewis polaritás elektronegativitás VSEPR molekulaalak hibridizáció hidrogénkötés halmazállapot gáztörvény kristályrács",
 "1-5":"oldat oldhatóság koncentráció tömegszázalék molalitás kolloid kolligatív","1-6":"reakció sztöchiometria mol reakcióhő termokémia Hess reakciósebesség katalizátor egyensúly Le Chatelier",
 "1-7":"sav bázis só pH disszociáció protolitikus ionszorzat indikátor","1-8":"redox oxidáció redukció oxidációs szám feszültségi sor elektrolízis",
 "2-1":"elemek gyakorisága ásvány kőzet érc víz levegő bioelem","2-2":"fémek nemfémek félfémek allotrópia fémes kötés periodikus trend atomsugár nevezéktan",
 "2-3":"ion oxidációs szám hidrid oxid peroxid sav bázis erősség Ka pKa amfoter só hidrolízis puffer redox elektródpotenciál feszültségi sor",
 "2-4":"alkálifém alkáliföldfém alumínium vas réz cink ezüst ötvözet korrózió","2-5":"komplex ligandum koordinációs szám hemoglobin klorofill",
 "2-6":"szén nitrogén foszfor kén halogén nemesgáz szilícium bór","2-7":"nagyolvasztó Haber-Bosch ammónia kénsav szóda műtrágya","2-8":"savas eső üvegházhatás ózonlyuk szennyezés",
 "3-1":"szerves vegyület szénatom hibridizáció funkciós csoport nevezéktan IUPAC izoméria reakciótípus spektroszkópia",
 "3-2":"alkán cikloalkán alkén alkin dién aromás benzol aréna szénhidrogén kőolaj polimer addíció szubsztitúció",
 "3-3":"alkohol fenol éter aldehid keton karbonsav észter","3-4":"amin amid nitrovegyület tiol heterociklus azofesték","3-5":"szerves szennyező bioakkumuláció zöld kémia hulladék",
 "4-1":"biokémia bioelem víz pH puffer anyagcsere ATP","4-2":"aminosav peptid fehérje enzim denaturáció","4-3":"szénhidrát glükóz monoszacharid diszacharid keményítő cellulóz glikogén",
 "4-4":"lipid zsírsav zsír olaj foszfolipid koleszterin szteroid","4-5":"nukleinsav DNS RNS nukleotid replikáció transzkripció","4-6":"vitamin avitaminózis koenzim","4-7":"alkaloid nikotin koffein antibiotikum rezisztencia"};
const TYPES=["Jegyzet (PDF)","Prezentáció","Munkafüzet","Megoldások"];
const ANYAG=window.ANYAG||{};
const items=(g,t)=>((ANYAG.ring||{})[`${g}-${t}`])||[];
const gradeCount=g=>GRADES[g-1].topics.reduce((s,_,i)=>s+items(g,i+1).length,0);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');

/* téma: világos / sötét (a rendszer beállítását követi, gombbal felülírható) */
(function(){
  const root=document.documentElement,btn=document.getElementById('themeBtn');
  let saved=null;try{saved=localStorage.getItem('kemia-tema');}catch(e){}
  if(saved)root.dataset.theme=saved;
  const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  const paint=()=>{if(!btn)return;const d=isDark();btn.textContent=d?'☀':'☾';btn.setAttribute('aria-label',d?'Világos mód':'Sötét mód');};
  paint();
  btn&&btn.addEventListener('click',()=>{root.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem('kemia-tema',root.dataset.theme);}catch(e){}paint();});
})();

/* rövid üzenet (felolvasó is felolvassa) */
const toastEl=document.getElementById('toast');let toastT=0;
function toast(m){if(!toastEl)return;toastEl.textContent=m;toastEl.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('show'),2600);}
document.addEventListener('click',e=>{if(e.target.closest('.soon'))toast('Ez az anyag hamarosan felkerül az oldalra.');});

/* kereső: témakörök + feltöltött anyagok */
(function(){
  const inp=document.getElementById('q'),box=document.getElementById('results');if(!inp)return;
  const idx=[];
  GRADES.forEach(G=>G.topics.forEach((t,i)=>{
    idx.push({label:t,where:`${G.n}. o. · ${String(i+1).padStart(2,'0')}`,href:`osztaly.html?o=${G.n}#t${i+1}`,key:norm(t+' '+G.s+' '+(KW[`${G.n}-${i+1}`]||''))});
    items(G.n,i+1).forEach(it=>idx.push({label:it.cim,where:`${G.n}. o. · ${it.tipus}`,href:it.url,key:norm(it.cim+' '+t),file:true}));}));
  let act=-1;
  const render=()=>{const q=norm(inp.value.trim());act=-1;
    if(q.length<2){box.classList.remove('open');box.innerHTML='';inp.setAttribute('aria-expanded','false');return;}
    const hits=idx.filter(x=>q.split(/\s+/).every(w=>x.key.includes(w))).slice(0,8);
    box.innerHTML=hits.length?hits.map((h,i)=>`<a id="r${i}" role="option" href="${esc(h.href)}"${h.file?' target="_blank" rel="noopener"':''}><span>${esc(h.label)}</span><span class="rg">${esc(h.where)}</span></a>`).join('')
      :`<div class="empty">Nincs találat erre: „${esc(inp.value.trim())}”</div>`;
    box.classList.add('open');inp.setAttribute('aria-expanded','true');
    const st=document.getElementById('srStatus');if(st)st.textContent=hits.length?`${hits.length} találat`:'Nincs találat';};
  inp.addEventListener('input',render);
  inp.addEventListener('keydown',e=>{const as=[...box.querySelectorAll('a')];if(!as.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();act=(act+(e.key==='ArrowDown'?1:-1)+as.length)%as.length;
      as.forEach((a,i)=>a.classList.toggle('act',i===act));inp.setAttribute('aria-activedescendant',as[act].id);}
    else if(e.key==='Enter'&&act>=0){e.preventDefault();as[act].click();}
    else if(e.key==='Escape'){inp.value='';render();}});
  document.addEventListener('click',e=>{if(!e.target.closest('.search'))box.classList.remove('open');});
})();

/* főoldal: osztálycsempék */
(function(){
  const el=document.getElementById('grades');if(!el)return;
  el.innerHTML=GRADES.map(G=>{const c=gradeCount(G.n);
    return `<a class="tile grade reveal" href="osztaly.html?o=${G.n}" style="--c:var(--g${G.n});--cbg:var(--g${G.n}-bg)">
      <span class="num" aria-hidden="true">${G.n}</span><span class="k">${G.t}</span><h3>${G.s}</h3>
      <p>${G.topics.slice(0,3).join(' · ')}…</p>
      <span class="meta"><span class="pill">${G.topics.length} témakör</span><span class="pill ${c?'on':''}">${c?c+' anyag fent':'anyagok hamarosan'}</span></span></a>`;}).join('');
})();

/* osztályoldal */
(function(){
  const el=document.getElementById('topics');if(!el)return;
  let g=+new URLSearchParams(location.search).get('o');if(!(g>=1&&g<=4))g=1;
  const G=GRADES[g-1];document.body.style.setProperty('--c',`var(--g${g})`);document.body.style.setProperty('--cbg',`var(--g${g}-bg)`);
  document.title=`${G.t} – ${G.s} · Kémia középiskolásoknak`;
  document.getElementById('gk').textContent=G.t;document.getElementById('gt').textContent=G.s;
  document.getElementById('crumbG').textContent=G.t;
  const cnt=gradeCount(g);document.getElementById('gs').textContent=`${G.topics.length} témakör · ${cnt?cnt+' feltöltött anyag':'az anyagok folyamatosan kerülnek fel'}`;
  document.getElementById('gtabs').innerHTML=GRADES.map(x=>`<a href="osztaly.html?o=${x.n}"${x.n===g?' aria-current="page"':''}>${x.n}. osztály</a>`).join('');
  let filter='Mind';
  const draw=()=>{el.innerHTML=G.topics.map((t,i)=>{const its=items(g,i+1);
    const types=filter==='Mind'?TYPES:[filter];
    if(!its.length)return `<article class="topic" id="t${i+1}"><span class="n" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><h2>${esc(t)}</h2>
      <span class="cnt"></span><div class="res"><button type="button" class="soon">${filter==='Mind'?'Prezentáció, jegyzet, munkafüzet':esc(filter)} <i>· hamarosan</i></button></div></article>`;
    const res=types.map(ty=>{const f=its.filter(x=>x.tipus===ty);
      return f.length?f.map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(ty)}: ${esc(x.cim)}<span aria-hidden="true">↗</span></a>`).join('')
        :`<button type="button" class="soon">${esc(ty)} <i>· hamarosan</i></button>`;}).join('');
    return `<article class="topic" id="t${i+1}"><span class="n" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><h2>${esc(t)}</h2>
      <span class="cnt">${its.length?its.length+' anyag':'hamarosan'}</span><div class="res">${res}</div></article>`;}).join('');};
  draw();
  document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.f;
    document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw();}));
  if(location.hash){const t=document.querySelector(location.hash);t&&t.scrollIntoView();}
})();
