(function(){
'use strict';
/* ================= УТИЛИТЫ ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtInt=n=>Number(n||0).toLocaleString('ru-RU');
function fmtSize(b){if(b==null||isNaN(b))return'—';if(b<1024)return b+' Б';
  const u=['КБ','МБ','ГБ'];let i=-1;do{b/=1024;i++}while(b>=1024&&i<2);
  return b.toLocaleString('ru-RU',{maximumFractionDigits:1})+' '+u[i];}
function plural(n,f){n=Math.abs(n)%100;const d=n%10;
  if(n>10&&n<20)return f[2];if(d>1&&d<5)return f[1];if(d===1)return f[0];return f[2];}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const debounce=(fn,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fmtDate=t=>t?new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'}):'—';
const fmtDateTime=t=>t?new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const uid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function stripEmoji(s){try{return s.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu,'');}
  catch(e){return s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]\uFE0F?|\uFE0F/g,'');}}

/* ================= КОНСТАНТЫ ================= */
const MAX_NODES=20000, STORE_CAP=6000;
const LS_S='krona:v2:settings', LS_PRJ='krona:v2:projects', LS_ACT='krona:v2:active', LS_H='krona:v3:hint',
      LS_GH='krona:v1:ghtoken', LS_GHC='krona:v1:ghcache';
const DEF={theme:'pine',indent:3,font:13,rowH:22,conn:'classic',icons:'emoji',sort:'name',ext:'',hidden:false,sizes:true,depth:3};
const SRC_LABEL={demo:'демо-проект',folder:'папка',drop:'папка (drag-and-drop)',import:'текстовый импорт',text:'правка структуры',zip:'ZIP-архив',github:'GitHub-репозиторий',custom:'проект'};
const SRC_ICON={demo:'🎲',folder:'📁',drop:'📁',import:'📋',text:'📋',zip:'🗜',github:'🐙',custom:'📁'};
const EXT_COLORS={js:'#f5b841',mjs:'#f5b841',cjs:'#f5b841',jsx:'#61dafb',tsx:'#61dafb',ts:'#4cc9f0',
  css:'#38bdf8',scss:'#f472b6',html:'#ff7847',htm:'#ff7847',json:'#a78bfa',webmanifest:'#a78bfa',
  md:'#34d399',svg:'#e879f9',png:'#e879f9',jpg:'#e879f9',jpeg:'#e879f9',gif:'#e879f9',webp:'#e879f9',ico:'#e879f9',
  mp3:'#fb7185',ogg:'#fb7185',wav:'#fb7185',mp4:'#f43f5e',webm:'#f43f5e',
  woff:'#c084fc',woff2:'#c084fc',ttf:'#c084fc',lock:'#8aa39b',txt:'#9db8a6',sh:'#3ed598',py:'#4cc9f0',
  yml:'#58b7f0',yaml:'#58b7f0',env:'#f2b23e',gitignore:'#8aa39b',editorconfig:'#8aa39b',map:'#8aa39b'};
const FALLBACK=['#f5b841','#4cc9f0','#ff7847','#a78bfa','#34d399','#e879f9','#fb7185','#58b7f0'];
const extColor=e=>EXT_COLORS[e]||FALLBACK[hash(e||'')%FALLBACK.length];
const TYPE_EMOJI={js:'⚡',mjs:'⚡',ts:'🔷',jsx:'⚛️',tsx:'⚛️',css:'🎨',scss:'🎨',html:'🌐',json:'⚙️',webmanifest:'⚙️',
  md:'📝',svg:'🖼️',png:'🖼️',jpg:'🖼️',jpeg:'🖼️',gif:'🖼️',webp:'🖼️',ico:'🖼️',mp3:'🎵',ogg:'🎵',wav:'🎵',
  mp4:'🎬',webm:'🎬',zip:'📦',gz:'📦',woff:'🔤',woff2:'🔤',ttf:'🔤',lock:'🔒',sh:'📜',py:'🐍',pdf:'📕',yml:'🧾',yaml:'🧾'};
const extLabel=e=>e?'.'+e:'без типа';
function extOf(name){if(name.startsWith('.')&&name.indexOf('.',1)<0)return name.slice(1)||'dot';
  const i=name.lastIndexOf('.');return i>0?name.slice(i+1).toLowerCase():'';}
const TX_HINT_EDIT='По одному пути в строке, папки — с <code style="font-family:var(--mono)">/</code> на конце. Правьте список и примените — дерево текущего проекта перестроится. Вывод команды <code style="font-family:var(--mono)">tree</code> тоже распознаётся.';
const TX_HINT_NEW='По одному пути в строке, папки — с <code style="font-family:var(--mono)">/</code> на конце. Будет создан <b>новый проект</b>, текущий останется нетронутым. Вывод команды <code style="font-family:var(--mono)">tree</code> тоже распознаётся.';

/* ================= ДЕМО ================= */
const DEMOS=[
 {name:'hubpad',paths:['index.html','css/style.css','css/themes.css','css/editor.css',
  'js/app.js','js/editor.js','js/preview.js','js/storage.js','js/hotkeys.js','js/tabs.js','js/export.js',
  'assets/logo.svg','assets/icons.svg','assets/fonts/','docs/shortcuts.md','docs/roadmap.md',
  'manifest.webmanifest','README.md','LICENSE','.gitignore','.editorconfig']},
 {name:'pulse-dashboard',paths:['public/favicon.ico','public/index.html','public/robots.txt',
  'src/main.jsx','src/App.jsx','src/styles/global.css','src/styles/tokens.css',
  'src/components/Button.jsx','src/components/Card.jsx','src/components/Chart.jsx','src/components/Sidebar.jsx',
  'src/components/Modal.jsx','src/components/Table.jsx','src/components/Tooltip.jsx','src/components/index.js',
  'src/hooks/useFetch.js','src/hooks/useTheme.js','src/hooks/useDebounce.js',
  'src/utils/format.js','src/utils/api.js','src/utils/dates.js',
  'src/pages/Overview.jsx','src/pages/Reports.jsx','src/pages/Settings.jsx',
  'tests/App.test.jsx','tests/format.test.js',
  'node_modules/react/index.js','node_modules/react/package.json','node_modules/react/jsx-runtime.js',
  'node_modules/react-dom/index.js','node_modules/react-dom/client.js','node_modules/react-dom/package.json',
  'node_modules/chart.js/dist/chart.umd.js','node_modules/chart.js/package.json','node_modules/.bin/vite',
  '.git/config','.git/HEAD','package.json','package-lock.json','vite.config.js','.env','.gitignore','README.md']},
 {name:'neon-drift',paths:['index.html','src/main.js',
  'src/engine/loop.js','src/engine/renderer.js','src/engine/input.js','src/engine/audio.js','src/engine/physics.js',
  'src/game/car.js','src/game/track.js','src/game/camera.js','src/game/particles.js','src/game/hud.js',
  'assets/sprites/car.png','assets/sprites/car-glow.png','assets/sprites/track-tiles.png','assets/sprites/boost.png','assets/sprites/smoke.png',
  'assets/audio/engine.ogg','assets/audio/boost.ogg','assets/audio/crash.ogg','assets/audio/music-loop.ogg',
  'assets/fonts/pixel.woff2','levels/level-01.json','levels/level-02.json','levels/level-03.json','levels/level-04.json','levels/level-05.json',
  'builds/','README.md','LICENSE','.gitignore']}
];
const SIZE_RANGE={html:[1,9],css:[2,28],js:[2,42],jsx:[2,30],json:[1,8],md:[1,14],svg:[1,7],
  png:[18,320],ico:[4,15],ogg:[40,900],woff2:[12,60],lock:[120,340],txt:[1,2],env:[.2,1],config:[.2,1]};
function seedSize(path,ext){const r=SIZE_RANGE[ext]||[1,20];const h=hash(path);
  return Math.round((r[0]+(h%1000)/1000*(r[1]-r[0]))*1024);}
function seedDate(path){const h=hash(path);return Date.now()-(h%90)*864e5-(h%864e5);}

/* ================= СОСТОЯНИЕ ================= */
let S={...DEF};
let P=null, PRJ=[], activeId=null, ctxId=null, renameId=null, deleteId=null, quotaWarned=false;
let rows=[], keep=null, forceOpen=null, matchCount=0, seq=1;
let txMode='edit', maxed=false;
const ui={collapsed:new Set(),sel:null,cursor:null,view:null,q:'',ver:0};
let lastStart=-1,lastEnd=-1,lastVer=-1,lastH=-1;

/* ================= DOM ================= */
const el={};
['btnLoadTop','btnZipTop','btnGhTop','pdd','pddBtn','pddIcon','pddName','pddMeta','pddMenu','pddList',
 'addFolder','addZip','addText','addGitHub','stDirs','stFiles','stSize','stDepth','chartWrap','chartBar','chartLegend',
 'rIndent','oIndent','rFont','oFont','rRow','oRow','selConn','selIcons','selSort','selExt','tgHidden','tgSizes','selTheme',
 'depMinus','depPlus','depVal','btnCopy','btnTxt','btnJson','btnDice','btnReset','crumbs','search','searchCount',
 'btnText','btnExp','btnCol','rowChip','hintBar','hintClose','term','btnMax','termTitle','termCount','treeScroll',
 'treeSpacer','treeSlice','emptyState','esLoad','esZip','esText','esDemo','loadOverlay','loadText','drawerScrim',
 'drawer','dwClose','dwIcon','dwName','dwPath','dwType','dwSize','dwDate','dwDepth','dwBtnPath','dwBtnName','dwBtnShow',
 'textWrap','txTitle','txHint','textArea','txCount','txCopy','txCancel','txApply','txApplyLabel',
 'ghWrap','ghInput','ghToken','ghForget','ghRate','ghLoad','ghCancel',
 'rnWrap','rnInput','rnSave','rnCancel','infoWrap','ifName','ifSource','ifCreated','ifUpdated','ifFiles','ifDirs',
 'ifSize','ifDepth','ifStore','ifTypes','ifExport','ifRename','ifClose','delWrap','delText','delOk','delCancel',
 'ctxMenu','dropOverlay','toasts','dirInput','zipInput'].forEach(id=>el[id]=document.getElementById(id));
el.dirInput.setAttribute('webkitdirectory','');

/* ================= ХРАНЕНИЕ ================= */
const store={
  get(k){try{return localStorage.getItem(k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
const saveSettings=debounce(()=>store.set(LS_S,JSON.stringify(S)),250);
const recById=id=>PRJ.find(r=>r.id===id)||null;
const activeRec=()=>recById(activeId);
const recFiles=r=>r.entries.reduce((s,e)=>s+(e.dir?0:1),0);
function serializeRec(r){return{id:r.id,name:r.name,source:r.source,demoIdx:r.demoIdx,createdAt:r.createdAt,updatedAt:r.updatedAt,
  entries:r.entries.map(e=>({p:e.path,s:e.size||0,m:e.mtime||0,d:e.dir?1:0}))};}
function persistAll(){
  const savable=PRJ.filter(r=>r.entries.length<=STORE_CAP);
  const ok=store.set(LS_PRJ,JSON.stringify(savable.map(serializeRec)));
  store.set(LS_ACT,activeId||'');
  if(!ok&&!quotaWarned){quotaWarned=true;toast('warn','Хранилище браузера переполнено — часть проектов не сохранится');}
}
function restoreSettings(){
  try{
    const raw=store.get(LS_S);if(!raw)return;
    const o=JSON.parse(raw);S={...DEF};
    for(const k of Object.keys(DEF))if(k in o&&typeof o[k]===typeof DEF[k])S[k]=o[k];
    S.indent=clamp(S.indent,2,8);S.font=clamp(S.font,11,20);S.rowH=clamp(S.rowH,22,44);S.depth=clamp(S.depth,1,64);
    if(!['pine','github','neon','midnight','paper'].includes(S.theme))S.theme='pine';
    S.ext='';
  }catch(e){}
}

/* ================= ПОСТРОЕНИЕ ДЕРЕВА ================= */
function mkNode(name,path,dir,depth,parent){
  return{id:seq++,name,path,dir,depth,parent,size:0,mtime:0,ext:dir?'':extOf(name),
    hidden:name.startsWith('.'),children:[],files:0,dirs:0,subDepth:0};
}
function buildProject(name,entries,opts){
  opts=opts||{};
  let list=entries.filter(e=>e&&e.path);
  let pname=name;
  if(!opts.relative){
    const firsts=new Set(list.map(e=>e.path.split('/').filter(Boolean)[0]).filter(Boolean));
    if(firsts.size===1&&list.length&&(list.length>1||list[0].dir)){
      const seg=[...firsts][0];pname=pname||seg;
      list=list.map(e=>({...e,path:e.path.split('/').filter(Boolean).slice(1).join('/')})).filter(e=>e.path);
    }else pname=pname||'проект';
  }
  pname=pname||'проект';
  const root=mkNode(pname,'',true,0,null);
  const map=new Map([['',root]]);let truncated=false;
  function ensure(parts){
    let cur=root,path='';
    for(let i=0;i<parts.length;i++){
      path=path?path+'/'+parts[i]:parts[i];
      let n=map.get(path);
      if(!n){if(map.size>=MAX_NODES){truncated=true;return cur;}
        n=mkNode(parts[i],path,true,i+1,cur);map.set(path,n);cur.children.push(n);}
      if(!n.dir)return cur;cur=n;
    }return cur;
  }
  for(const e of list){
    const parts=e.path.split('/').filter(Boolean);if(!parts.length)continue;
    if(e.dir){ensure(parts);continue;}
    const full=parts.join('/');if(map.has(full))continue;
    if(map.size>=MAX_NODES){truncated=true;break;}
    const par=ensure(parts.slice(0,-1));
    const n=mkNode(parts[parts.length-1],full,false,parts.length,par);
    n.size=e.size||0;n.mtime=e.mtime||0;par.children.push(n);map.set(full,n);
  }
  (function agg(n){
    if(!n.dir){n.files=1;n.dirs=0;n.subDepth=0;return;}
    let s=0,f=0,d=0,sd=0;
    for(const c of n.children){agg(c);s+=c.size;f+=c.files;d+=c.dir?1+c.dirs:0;sd=Math.max(sd,c.subDepth+1);}
    n.size=s;n.files=f;n.dirs=d;n.subDepth=sd;
  })(root);
  const normalized=list.map(e=>({path:e.path,size:e.size||0,mtime:e.mtime||0,dir:!!e.dir}));
  return{name:pname,root,map,truncated,entries:normalized,source:opts.source||'custom',demoIdx:opts.demoIdx??-1,
    stats:{dirs:root.dirs,files:root.files,size:root.size,depth:root.subDepth}};
}
function sortTree(root){
  const cmpName=(a,b)=>a.name.localeCompare(b.name,'ru',{numeric:true,sensitivity:'base'});
  const cmp={
    name:(a,b)=>a.dir!==b.dir?(a.dir?-1:1):cmpName(a,b),
    nameDesc:(a,b)=>a.dir!==b.dir?(a.dir?-1:1):-cmpName(a,b),
    filesName:(a,b)=>a.dir!==b.dir?(a.dir?1:-1):cmpName(a,b),
    size:(a,b)=>a.dir!==b.dir?(a.dir?-1:1):(b.size-a.size||cmpName(a,b)),
    sizeAsc:(a,b)=>a.dir!==b.dir?(a.dir?-1:1):(a.size-b.size||cmpName(a,b)),
    type:(a,b)=>a.dir!==b.dir?(a.dir?-1:1):((a.ext||'я').localeCompare(b.ext||'я')||cmpName(a,b))
  }[S.sort]||((a,b)=>cmpName(a,b));
  (function rec(n){if(n.dir){n.children.sort(cmp);n.children.forEach(rec);}})(root);
}

/* ================= ПРОЕКТЫ ================= */
function resetUi(){
  ui.collapsed.clear();ui.sel=null;ui.view=null;ui.q='';
  ui.cursor=P?P.root.id:null;el.search.value='';S.ext='';closeDrawer();
}
function activate(rec,silent){
  activeId=rec.id;
  P=buildProject(rec.name,rec.entries,{relative:true,source:rec.source,demoIdx:rec.demoIdx});
  sortTree(P.root);resetUi();applyDepth(S.depth);
  renderStats();renderProjUI();el.treeScroll.scrollTop=0;rebuild();
  store.set(LS_ACT,activeId);
  el.treeSlice.classList.add('boot');setTimeout(()=>el.treeSlice.classList.remove('boot'),700);
  if(P.truncated&&!silent)toast('warn','Дерево очень большое — показаны первые '+fmtInt(MAX_NODES)+' узлов');
}
function addProject(name,entries,opts){
  opts=opts||{};
  const built=buildProject(name,entries,opts);
  const rec={id:uid(),name:built.name,source:opts.source||'custom',demoIdx:opts.demoIdx??-1,
    createdAt:Date.now(),updatedAt:Date.now(),entries:built.entries};
  PRJ.push(rec);activate(rec,true);persistAll();
  if(!opts.silent)toast('ok','Добавлен проект: '+rec.name+' · '+fmtInt(P.stats.files)+' '+plural(P.stats.files,['файл','файла','файлов']));
}
function loadDemo(i,silent){
  const d=DEMOS[i];
  const entries=d.paths.map(p=>p.endsWith('/')?{path:p.slice(0,-1),dir:true}
    :{path:p,size:seedSize(p,extOf(p.split('/').pop())),mtime:seedDate(p)});
  addProject(d.name,entries,{relative:true,source:'demo',demoIdx:i,silent});
}
function loadDirList(list){
  if(!list||!list.length)return;
  const entries=[...list].map(f=>({path:f.webkitRelativePath||f.name,size:f.size,mtime:f.lastModified}));
  addProject(null,entries,{source:'folder'});
}

/* ================= GITHUB ================= */
function parseGitHubUrl(raw){
  let s=raw.trim();
  if(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s))s='https://github.com/'+s;
  else if(!/^https?:\/\//i.test(s))s='https://'+s.replace(/^\/+/,'');
  let u;try{u=new URL(s)}catch(e){throw new Error('некорректная ссылка')}
  if(!/(^|\.)github\.com$/i.test(u.hostname))throw new Error('нужна ссылка на github.com');
  const parts=u.pathname.split('/').filter(Boolean);
  if(parts.length<2)throw new Error('в ссылке нет owner/repo');
  const owner=parts[0],repo=parts[1].replace(/\.git$/,'');
  if(!/^[A-Za-z0-9_.-]+$/.test(owner)||!/^[A-Za-z0-9_.-]+$/.test(repo))throw new Error('некорректные owner/repo');
  return{owner,repo,parts};
}
let ghToken=store.get(LS_GH)||'';
let ghLimit=0,ghLeft=-1;
let ghCache=null;
const ghApiBase='https://api.github.com/repos/';
function ghHeaders(){
  const h={'Accept':'application/vnd.github+json'};
  if(ghToken)h['Authorization']='Bearer '+ghToken;
  return h;
}
function ghCacheLoad(){
  if(ghCache)return;
  try{ghCache=JSON.parse(store.get(LS_GHC)||'{}')}catch(e){ghCache={}}
}
function ghCacheSave(){
  try{store.set(LS_GHC,JSON.stringify(ghCache))}
  catch(e){ghCache={};try{store.set(LS_GHC,'{}')}catch(e2){}}
}
const ghCacheKey=(owner,repo,ref)=>owner+'/'+repo+'/'+ref;
const ghUrl=(owner,repo,ref)=>ghApiBase+encodeURIComponent(owner)+'/'+encodeURIComponent(repo)
  +'/git/trees/'+ref.split('/').map(encodeURIComponent).join('/')+'?recursive=1';
function ghStoreCache(key,etag,data){
  if(!etag||!data||!Array.isArray(data.tree)||data.tree.length>20000)return;
  try{
    if(JSON.stringify(data).length>=2000000)return;
    ghCache[key]={etag,data};ghCacheSave();
  }catch(e){}
}
async function ghFetch(owner,repo,ref){
  ghCacheLoad();
  const key=ghCacheKey(owner,repo,ref);
  const url=ghUrl(owner,repo,ref);
  const cached=ghCache[key];
  const headers=ghHeaders();
  if(cached&&cached.etag)headers['If-None-Match']=cached.etag;
  let res=await fetch(url,{headers});
  ghReadRate(res);
  if(res.status===304){
    if(cached&&cached.data)return{status:304,ok:true,fromCache:true,data:cached.data};
    delete headers['If-None-Match'];
    res=await fetch(url,{headers});
    ghReadRate(res);
  }
  if(!res.ok)return{status:res.status,ok:false,fromCache:false,data:null};
  const data=await res.json();
  ghStoreCache(key,res.headers.get('etag'),data);
  return{status:res.status,ok:true,fromCache:false,data};
}
function renderGhRate(){
  const base=ghLimit||(ghToken?5000:60);
  el.ghRate.textContent='лимит: '+fmtInt(base)+'/час'
    +(ghLeft>=0?' · осталось '+fmtInt(ghLeft):'')+(ghToken?' · токен':'');
}
function ghReadRate(res){
  const l=+res.headers.get('x-ratelimit-limit'),r=res.headers.get('x-ratelimit-remaining');
  if(l)ghLimit=l;
  if(r!=null&&r!=='')ghLeft=+r;
  renderGhRate();
}
function ghError(status){
  if(status===401)return new Error('токен недействителен или отозван');
  if(status===403)return new Error(ghToken?'лимит исчерпан или нет доступа (с токеном 5000/час)':'лимит GitHub API — 60/час без токена');
  if(status===429)return new Error('лимит GitHub API исчерпан');
  if(status===404)return new Error(ghToken?'репозиторий или ветка не найдены (у токена нет доступа?)':'репозиторий или ветка не найдены (приватный требует токен)');
  return new Error('HTTP '+status);
}
function openGitHub(){
  closePdd();closeCtx();el.ghInput.value='';el.ghToken.value=ghToken;renderGhRate();openM(el.ghWrap);
  setTimeout(()=>el.ghInput.focus(),60);
}
async function loadGitHubRepo(){
  const raw=el.ghInput.value.trim();
  if(!raw){toast('err','Вставьте ссылку на репозиторий');return;}
  let g;try{g=parseGitHubUrl(raw)}catch(e){toast('err',e.message);return;}
  ghToken=el.ghToken.value.trim();
  if(ghToken)store.set(LS_GH,ghToken);else store.del(LS_GH);
  closeM(el.ghWrap);el.loadOverlay.hidden=false;el.loadText.textContent='Читаем GitHub…';
  try{
    const{owner,repo,parts}=g;
    let sub='',data=null,fromCache=false;
    if(parts[2]==='tree'&&parts[3]){
      for(let i=parts.length;i>=4;i--){
        const out=await ghFetch(owner,repo,parts.slice(3,i).join('/'));
        if(out.ok){sub=parts.slice(i).join('/');data=out.data;fromCache=out.fromCache;break;}
        if(out.status!==404)throw ghError(out.status);
      }
      if(!data)throw new Error('ветка не найдена');
    }else{
      const out=await ghFetch(owner,repo,'HEAD');
      if(!out.ok)throw ghError(out.status);
      data=out.data;fromCache=out.fromCache;
    }
    let tree=(data.tree||[]).filter(n=>n.type==='blob'||n.type==='tree');
    let name=repo;
    if(sub){
      const pref=sub+'/';
      const list=tree.filter(n=>n.path===sub||n.path.startsWith(pref));
      if(!list.length)throw new Error('путь не найден в репозитории');
      const single=list.length===1&&list[0].path===sub&&list[0].type==='blob';
      name=sub.split('/').pop();
      tree=list.map(n=>({path:single?name:n.path.slice(pref.length),type:n.type,size:n.size})).filter(n=>n.path);
    }
    const entries=tree.map(n=>({path:n.path,dir:n.type==='tree',size:n.size||0,mtime:0}));
    if(!entries.length){toast('warn','Репозиторий пуст');return;}
    addProject(name,entries,{relative:true,source:'github'});
    if(fromCache)toast('info','Без изменений — взято из кэша (запрос не считается в лимит)');
    if(data.truncated)toast('warn','GitHub обрезал дерево — показаны не все файлы');
  }catch(err){toast('err','GitHub: '+(err.message||err));}
  finally{el.loadOverlay.hidden=true;}
}

/* ================= СПИСОК ПРОЕКТОВ ================= */
function renderProjUI(){
  const rec=activeRec();
  el.pddIcon.textContent=rec?(SRC_ICON[rec.source]||'📁'):'∅';
  el.pddName.textContent=rec?rec.name:'нет проектов';
  el.pddMeta.textContent=rec?fmtInt(recFiles(rec))+' ф.':'';
  if(!PRJ.length){el.pddList.innerHTML='<div style="padding:12px;font-size:12px;color:var(--faint)">Пока пусто — добавьте проект ниже.</div>';return;}
  el.pddList.innerHTML=PRJ.map(r=>{
    const act=r.id===activeId;
    return'<div class="pdd-row'+(act?' active':'')+'" role="option" aria-selected="'+act+'">'
      +'<button class="pdd-sw" data-id="'+r.id+'"><span class="pi">'+(SRC_ICON[r.source]||'📁')+'</span>'
      +'<span class="pn">'+esc(r.name)+'</span><span class="pm">'+fmtInt(recFiles(r))+'</span></button>'
      +'<button class="pdd-kebab" data-ctx="'+r.id+'" title="Действия с проектом" aria-label="Действия: '+esc(r.name)+'"><svg><use href="#i-kebab"/></svg></button></div>';
  }).join('');
}
function closePdd(){el.pdd.classList.remove('open');el.pddMenu.hidden=true;el.pddBtn.setAttribute('aria-expanded','false');}
function togglePdd(){
  const open=el.pddMenu.hidden;
  if(open){renderProjUI();el.pddMenu.hidden=false;el.pdd.classList.add('open');el.pddBtn.setAttribute('aria-expanded','true');}
  else closePdd();
}
function openCtx(id,anchor){
  ctxId=id;const r=recById(id);if(!r)return;
  el.ctxMenu.innerHTML=
    '<button data-act="open"><svg class="ic"><use href="#i-folder"/></svg>Открыть</button>'
   +'<button data-act="rename"><svg class="ic"><use href="#i-edit"/></svg>Переименовать</button>'
   +'<button data-act="info"><svg class="ic"><use href="#i-info"/></svg>Инфо</button>'
   +'<button data-act="json"><svg class="ic"><use href="#i-json"/></svg>Экспорт .json</button>'
   +'<hr><button data-act="delete" class="danger"><svg class="ic"><use href="#i-trash"/></svg>Удалить</button>';
  el.ctxMenu.hidden=false;
  const b=anchor.getBoundingClientRect(),m=el.ctxMenu.getBoundingClientRect();
  let left=Math.min(b.right-m.width,window.innerWidth-m.width-8);
  let top=b.bottom+4;
  if(top+m.height>window.innerHeight-8)top=Math.max(8,b.top-m.height-4);
  el.ctxMenu.style.left=Math.max(8,left)+'px';el.ctxMenu.style.top=top+'px';
}
function closeCtx(){el.ctxMenu.hidden=true;ctxId=null;}
function openRename(id){
  const r=recById(id);if(!r)return;
  renameId=id;el.rnInput.value=r.name;openM(el.rnWrap);
  setTimeout(()=>{el.rnInput.focus();el.rnInput.select();},60);
}
function saveRename(){
  const r=recById(renameId);if(!r)return;
  const v=el.rnInput.value.trim();
  if(!v){toast('err','Введите название');el.rnInput.focus();return;}
  r.name=v;r.updatedAt=Date.now();
  if(r.id===activeId){P.name=v;P.root.name=v;renderStats();rebuild();}
  persistAll();renderProjUI();closeM(el.rnWrap);toast('ok','Переименовано: '+v);
}
function openInfo(id){
  const r=recById(id);if(!r)return;
  const built=r.id===activeId?P:buildProject(r.name,r.entries,{relative:true});
  if(r.id!==activeId)sortTree(built.root);
  ctxId=id;
  el.ifName.textContent=r.name;
  el.ifSource.textContent=SRC_LABEL[r.source]||r.source;
  el.ifCreated.textContent=fmtDateTime(r.createdAt);
  el.ifUpdated.textContent=fmtDateTime(r.updatedAt);
  el.ifFiles.textContent=fmtInt(built.stats.files);
  el.ifDirs.textContent=fmtInt(built.stats.dirs);
  el.ifSize.textContent=fmtSize(built.stats.size);
  el.ifDepth.textContent=built.stats.depth+' '+plural(built.stats.depth,['уровень','уровня','уровней']);
  el.ifStore.textContent=r.entries.length<=STORE_CAP
    ?fmtSize(JSON.stringify(serializeRec(r)).length)+' · сохраняется'
    :'только в сессии (>'+fmtInt(STORE_CAP)+' узлов)';
  const total=built.stats.size||1;
  el.ifTypes.innerHTML=breakdown(built).slice(0,6).map(d=>{
    const col=d.ext==='__other'?'var(--faint)':extColor(d.ext);
    const lbl=d.ext==='__other'?'прочее':extLabel(d.ext);
    return'<span class="lg"><i style="background:'+col+'"></i>'+esc(lbl)+' <em>'+Math.round(d.size/total*100)+'%</em></span>';
  }).join('')||'<span class="lg">нет файлов</span>';
  openM(el.infoWrap);
}
function askDelete(id){
  const r=recById(id);if(!r)return;
  deleteId=id;
  el.delText.textContent='Проект «'+r.name+'» ('+fmtInt(recFiles(r))+' '+plural(recFiles(r),['файл','файла','файлов'])
    +') будет удалён из браузера. Исходные файлы на диске не затрагиваются. Действие можно отменить сразу после удаления.';
  openM(el.delWrap);
}
function doDelete(){
  const idx=PRJ.findIndex(r=>r.id===deleteId);if(idx<0)return;
  const rec=PRJ[idx];PRJ.splice(idx,1);closeM(el.delWrap);
  if(rec.id===activeId){
    const next=PRJ[Math.min(idx,PRJ.length-1)];
    if(next)activate(next,true);
    else{P=null;activeId=null;resetUi();renderStats();renderProjUI();rebuild();}
  }else renderProjUI();
  persistAll();
  toast('warn','Проект «'+rec.name+'» удалён',{label:'Вернуть',fn:()=>{
    PRJ.splice(Math.min(idx,PRJ.length),0,rec);activate(rec,true);persistAll();toast('ok','Проект восстановлен');
  }});
}
function exportRecJson(id){
  const r=recById(id);if(!r)return;
  const built=r.id===activeId?P:buildProject(r.name,r.entries,{relative:true});
  if(r.id!==activeId)sortTree(built.root);
  download(r.name+'.json',JSON.stringify(serialize(built.root),null,2),'application/json');
  toast('ok','Файл .json сохранён');
}

/* ================= СТРУКТУРА ТЕКСТОМ ================= */
function pathsText(){
  const lines=[P.name];
  (function rec(n){
    const kids=S.hidden?n.children:n.children.filter(c=>!c.hidden);
    for(const k of kids){lines.push(k.path+(k.dir?'/':''));if(k.dir)rec(k);}
  })(P.root);
  return lines.join('\n');
}
function parsePaths(text,base){
  const meta=new Map((base||[]).map(e=>[e.path,e]));
  const out=[],seen=new Set();
  for(const raw of text.replace(/\r/g,'').split('\n')){
    let l=raw.trim();if(!l||l.startsWith('#'))continue;
    l=stripEmoji(l).trim();if(!l)continue;
    const dir=l.endsWith('/');
    const path=l.replace(/\/+$/,'').split('/').filter(Boolean).join('/');
    if(!path||path.split('/').includes('..')||seen.has(path))continue;
    seen.add(path);
    const old=meta.get(path);
    out.push({path,dir,size:dir?0:(old?old.size:0),mtime:old?old.mtime:0});
  }
  return out.length?out:null;
}
function parseTree(text){
  const lines=text.replace(/\r/g,'').split('\n').map(l=>l.replace(/\t/g,'    ')).filter(l=>l.trim());
  if(!lines.length)return null;
  const marker=/(?:[├└╰][─\-]{1,}|[|`][\-]{1,})/;
  let unit=Infinity;
  const parsed=lines.map(l=>{const clean=stripEmoji(l);const m=clean.match(marker);
    if(m&&m.index>0)unit=Math.min(unit,m.index);return{clean,m};});
  if(!isFinite(unit))unit=4;
  const entries=[],stack=[],treeSeq=[];
  for(const p of parsed){
    let name,depth,dirHint=false;
    if(p.m){depth=Math.round(p.m.index/unit);name=p.clean.slice(p.m.index+p.m[0].length).trim();}
    else{
      const c=p.clean.trim();
      if(c.includes('/')){entries.push({path:c.replace(/\/+$/,''),dir:c.endsWith('/')});continue;}
      depth=0;name=c;
    }
    if(name.endsWith('/')){dirHint=true;name=name.replace(/\/+$/,'');}
    name=name.replace(/\s{2,}\S*$/,'').trim();
    if(!name)continue;
    stack[depth]=name;stack.length=depth+1;
    treeSeq.push({path:stack.join('/'),dir:dirHint,depth});
  }
  for(let i=0;i<treeSeq.length;i++){
    const t=treeSeq[i],next=treeSeq[i+1];
    entries.push({path:t.path,dir:t.dir||!!(next&&next.depth>t.depth)});
  }
  return entries.length?entries:null;
}
function openText(){
  if(!P){openTextNew();return;}
  closePdd();closeCtx();txMode='edit';
  el.txTitle.textContent='Структура: '+P.name;
  el.txHint.innerHTML=TX_HINT_EDIT;
  el.textArea.value=pathsText();
  el.txApplyLabel.textContent='Применить';
  updateTxCount();openM(el.textWrap);
  setTimeout(()=>el.textArea.focus(),60);
}
function openTextNew(){
  closePdd();closeCtx();txMode='new';
  el.txTitle.textContent='Новый проект из текста';
  el.txHint.innerHTML=TX_HINT_NEW;
  el.textArea.value='';
  el.txApplyLabel.textContent='Создать проект';
  updateTxCount();openM(el.textWrap);
  setTimeout(()=>el.textArea.focus(),60);
}
function updateTxCount(){
  const n=el.textArea.value.split('\n').filter(l=>l.trim()).length;
  el.txCount.textContent=n+' '+plural(n,['строка','строки','строк']);
}
function applyText(){
  const raw=el.textArea.value;
  if(!raw.trim()){toast('err','Список пуст');return;}
  if(txMode==='edit'&&P){
    let body=raw;
    const first=raw.replace(/\r/g,'').split('\n').find(l=>l.trim());
    if(first&&stripEmoji(first).trim().replace(/\/+$/,'')===P.name)
      body=raw.replace(/\r/g,'').split('\n').filter(l=>l.trim()).slice(1).join('\n');
    let entries=parsePaths(body,P.entries);
    if(!entries&&/[├└╰]/.test(raw))entries=parseTree(raw);
    if(!entries){toast('err','Не нашли ни одного пути');return;}
    const rec=activeRec();
    const built=buildProject(rec.name,entries,{relative:true});
    rec.entries=built.entries;rec.updatedAt=Date.now();rec.source='text';
    P=built;sortTree(P.root);ui.collapsed.clear();ui.sel=null;ui.view=null;closeDrawer();
    applyDepth(S.depth);renderStats();renderProjUI();rebuild();persistAll();
    closeM(el.textWrap);toast('ok','Структура обновлена · '+fmtInt(P.stats.files)+' '+plural(P.stats.files,['файл','файла','файлов']));
  }else{
    let entries=parsePaths(raw,null);
    if(!entries&&/[├└╰]/.test(raw))entries=parseTree(raw);
    if(!entries){toast('err','Не нашли ни одного пути');return;}
    closeM(el.textWrap);addProject(null,entries,{source:'import'});el.textArea.value='';
  }
}

/* ================= ZIP (без распаковки) ================= */
const sliceBuf=(file,start,len)=>file.slice(start,Math.min(start+len,file.size)).arrayBuffer();
function dosDate(time,date){
  const y=1980+((date>>9)&127),mo=((date>>5)&15)-1,d=date&31;
  const h=(time>>11)&31,mi=(time>>5)&63,s=(time&31)*2;
  if(mo<0||mo>11||d<1||d>31)return 0;
  return new Date(y,mo,d,h,mi,s).getTime();
}
async function readZip(file){
  const size=file.size;
  if(size<22)throw new Error('файл слишком мал');
  const tailLen=Math.min(size,22+65535);
  const tailBuf=await sliceBuf(file,size-tailLen,tailLen);
  const tv=new DataView(tailBuf);
  let eocd=-1;
  for(let i=tailLen-22;i>=0;i--){if(tv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error('не похож на ZIP (нет центральной директории)');
  let count=tv.getUint16(eocd+10,true),cdSize=tv.getUint32(eocd+12,true),cdOff=tv.getUint32(eocd+16,true);
  if(count===0xFFFF||cdSize===0xFFFFFFFF||cdOff===0xFFFFFFFF){
    if(eocd>=20&&tv.getUint32(eocd-20,true)===0x07064b50){
      const e64=Number(tv.getBigUint64(eocd-20+8,true));
      const hb=await sliceBuf(file,e64,56);const hv=new DataView(hb);
      if(hv.byteLength>=56&&hv.getUint32(0,true)===0x06064b50){
        count=Number(hv.getBigUint64(32,true));cdSize=Number(hv.getBigUint64(40,true));cdOff=Number(hv.getBigUint64(48,true));
      }
    }
  }
  if(!count||cdOff+cdSize>size)throw new Error('повреждённая центральная директория');
  const cdBuf=await sliceBuf(file,cdOff,Math.min(cdSize,96*1024*1024));
  const dv=new DataView(cdBuf),u8=new Uint8Array(cdBuf);
  const decU=new TextDecoder('utf-8'),decF=new TextDecoder('utf-8',{fatal:true}),decL=new TextDecoder('windows-1252');
  const entries=[];let p=0,truncated=false;
  for(let i=0;i<count;i++){
    if(p+46>cdBuf.byteLength||dv.getUint32(p,true)!==0x02014b50)break;
    const flag=dv.getUint16(p+8,true);
    const time=dv.getUint16(p+12,true),date=dv.getUint16(p+14,true);
    let usize=dv.getUint32(p+24,true);
    const nlen=dv.getUint16(p+28,true),elen=dv.getUint16(p+30,true),clen=dv.getUint16(p+32,true);
    if(p+46+nlen>cdBuf.byteLength)break;
    const nb=u8.subarray(p+46,p+46+nlen);
    let name;
    if(flag&0x800)name=decU.decode(nb);
    else{try{name=decF.decode(nb)}catch(e){name=decL.decode(nb)}}
    if(usize===0xFFFFFFFF){
      let q=p+46+nlen;const end=Math.min(q+elen,cdBuf.byteLength);
      while(q+4<=end){const id=dv.getUint16(q,true),sz=dv.getUint16(q+2,true);
        if(id===0x0001&&q+4+8<=cdBuf.byteLength){usize=Number(dv.getBigUint64(q+4,true));break;}
        q+=4+sz;}
    }
    const clean=name.replace(/\/+$/,'');
    const base=clean.split('/').pop();
    if(clean&&!clean.split('/').some(s=>s==='..')&&!clean.startsWith('__MACOSX/')&&base!=='.DS_Store'){
      entries.push({path:clean,dir:name.endsWith('/'),size:name.endsWith('/')?0:usize,mtime:dosDate(time,date)});
      if(entries.length>=MAX_NODES){truncated=true;break;}
    }
    p+=46+nlen+elen+clen;
  }
  return{entries,truncated};
}
async function loadZipFile(file){
  el.loadOverlay.hidden=false;el.loadText.textContent='Читаем архив…';
  try{
    const{entries,truncated}=await readZip(file);
    if(!entries.length){toast('warn','Архив пуст или не содержит записей');return;}
    addProject(file.name.replace(/\.zip$/i,''),entries,{source:'zip'});
    if(truncated)toast('warn','Показаны первые '+fmtInt(MAX_NODES)+' записей архива');
  }catch(err){toast('err','ZIP: '+err.message);}
  finally{el.loadOverlay.hidden=true;}
}

/* ================= drag-and-drop ================= */
async function loadFromDataTransfer(dt){
  const items=[...dt.items].filter(i=>i.kind==='file');
  const roots=items.map(i=>i.webkitGetAsEntry?i.webkitGetAsEntry():null);
  if(!roots.some(Boolean)){
    const files=items.map(i=>i.getAsFile()).filter(Boolean);
    if(files.length===1&&/\.zip$/i.test(files[0].name)){loadZipFile(files[0]);return;}
    if(files.length)loadDirList(files);
    return;
  }
  el.loadOverlay.hidden=false;el.loadText.textContent='Читаем папку…';
  const dirEntries=[],fileEntries=[];let count=0,truncated=false;
  async function walk(entry,path){
    if(count>=MAX_NODES){truncated=true;return;}
    count++;
    if(entry.isFile){fileEntries.push({entry,path:path+entry.name});return;}
    if(entry.isDirectory){
      dirEntries.push({path:path+entry.name,dir:true});
      const reader=entry.createReader();
      for(;;){
        const batch=await new Promise((res,rej)=>reader.readEntries(res,rej));
        if(!batch.length)break;
        for(const e of batch)await walk(e,path+entry.name+'/');
        if(truncated)break;
      }
    }
  }
  try{
    for(let i=0;i<roots.length;i++){
      if(roots[i])await walk(roots[i],'');
      else{const f=items[i].getAsFile();if(f)fileEntries.push({entry:null,file:f,path:f.name});}
    }
    const entries=[...dirEntries];
    for(let i=0;i<fileEntries.length;i+=128){
      const chunk=fileEntries.slice(i,i+128);
      const files=await Promise.all(chunk.map(fe=>fe.file?Promise.resolve(fe.file)
        :new Promise(res=>fe.entry.file(res,()=>res(null)))));
      files.forEach((f,j)=>entries.push({path:chunk[j].path,size:f?f.size:0,mtime:f?f.lastModified:0}));
      el.loadText.textContent='Читаем папку… '+fmtInt(Math.min(i+128,fileEntries.length))+' / '+fmtInt(fileEntries.length);
    }
    addProject(roots.length===1&&roots[0]?roots[0].name:null,entries,{source:'drop'});
    if(truncated)toast('warn','Показаны первые '+fmtInt(MAX_NODES)+' узлов');
  }catch(err){toast('err','Не удалось прочитать папку: '+err.message);}
  finally{el.loadOverlay.hidden=true;}
}

/* ================= ФИЛЬТРЫ И СТРОКИ ================= */
const viewNode=()=>P?(P.map.get(ui.view)||P.root):null;
const fullPath=n=>P?(P.name+(n.path?'/'+n.path:'')):'';
function computeFilter(){
  keep=null;forceOpen=null;matchCount=0;
  if(!P||(!ui.q&&!S.ext))return;
  keep=new Set();forceOpen=new Set();
  (function walk(n,anc){
    if(n.hidden&&!S.hidden)return false;
    if(!n.dir){
      const okExt=!S.ext||n.ext===S.ext;
      const m=!!ui.q&&n.name.toLowerCase().includes(ui.q);
      const ok=okExt&&(m||anc||!ui.q);
      if(ok){keep.add(n.id);if(m)matchCount++;}
      return ok;
    }
    const selfM=!!ui.q&&n.name.toLowerCase().includes(ui.q);
    let any=false;
    for(const c of n.children){if(walk(c,anc||selfM))any=true;}
    if(any||selfM){keep.add(n.id);forceOpen.add(n.id);if(selfM)matchCount++;return true;}
    return false;
  })(P.root,false);
}
function branches(){
  const i=S.indent,sp=' '.repeat(i),dash='─'.repeat(Math.max(0,i-2));
  switch(S.conn){
    case'round':return{mid:'├'+dash+' ',last:'╰'+dash+' ',vert:'│'+sp.slice(1),space:sp};
    case'ascii':return{mid:'|'+'-'.repeat(Math.max(0,i-2))+' ',last:'`'+'-'.repeat(Math.max(0,i-2))+' ',vert:'|'+sp.slice(1),space:sp};
    case'quiet':return{mid:sp,last:sp,vert:sp,space:sp};
    default:return{mid:'├'+dash+' ',last:'└'+dash+' ',vert:'│'+sp.slice(1),space:sp};
  }
}
const visibleKids=n=>{let k=S.hidden?n.children:n.children.filter(c=>!c.hidden);
  if(keep)k=k.filter(c=>keep.has(c.id));return k;};
const isOpen=n=>!ui.collapsed.has(n.id)||(forceOpen&&forceOpen.has(n.id));
function collectRows(){
  rows=[];if(!P)return;
  const B=branches(),vn=viewNode();
  (function dfs(n,guide,last,isRoot){
    if(keep&&!isRoot&&!keep.has(n.id))return;
    rows.push({n,prefix:isRoot?'':guide+(last?B.last:B.mid),root:isRoot});
    if(n.dir&&isOpen(n)){
      const kids=visibleKids(n);
      const g2=guide+(isRoot?'':(last?B.space:B.vert));
      kids.forEach((k,i)=>dfs(k,g2,i===kids.length-1,false));
    }
  })(vn,'',true,true);
}
function rebuild(){computeFilter();collectRows();ui.ver++;renderSlice(true);renderAux();}

/* ================= ВИРТУАЛЬНЫЙ РЕНДЕР ================= */
const effRowH=()=>Math.max(S.rowH,S.font+8);
function nameHTML(n){
  const name=n.name;
  if(ui.q){const i=name.toLowerCase().indexOf(ui.q);
    if(i>=0)return esc(name.slice(0,i))+'<mark>'+esc(name.slice(i,i+ui.q.length))+'</mark>'+esc(name.slice(i+ui.q.length));}
  return esc(name);
}
function iconHTML(n,open){
  if(S.icons==='none')return'<span class="icon none"></span>';
  if(S.icons==='glyph'){
    const col=n.dir?'var(--folder)':extColor(n.ext);
    return'<span class="icon g" style="color:'+col+'"><svg><use href="#i-'+(n.dir?'folder':'file')+'"/></svg></span>';
  }
  const e=n.dir?(open?'📂':'📁'):(S.icons==='type'?(TYPE_EMOJI[n.ext]||'📄'):'📄');
  return'<span class="icon">'+e+'</span>';
}
function metaHTML(n){
  if(n.dir){
    if(!n.children.length)return'<span class="meta"><span class="empty-m">пусто</span></span>';
    return'<span class="meta"><span class="cnt">'+fmtInt(n.children.length)+'</span></span>';
  }
  return S.sizes?'<span class="meta">'+fmtSize(n.size)+'</span>':'';
}
function rowHTML(r,gi){
  const n=r.n,open=n.dir&&isOpen(n);
  const cls=['row',n.dir?'dir':'file'];
  if(open)cls.push('open');
  if(n.id===ui.sel)cls.push('selected');
  if(n.id===ui.cursor)cls.push('cursor');
  const tw=n.dir?'<button class="tw" tabindex="-1" title="Свернуть / раскрыть" aria-hidden="true"><svg><use href="#i-chev"/></svg></button>':'<span class="tw"></span>';
  return'<div class="'+cls.join(' ')+'" data-id="'+n.id+'" role="treeitem" aria-level="'+(n.depth+1)+'"'
    +(n.dir?' aria-expanded="'+open+'"':'')
    +' aria-selected="'+(n.id===ui.sel)+'" aria-posinset="'+(gi+1)+'" aria-setsize="'+rows.length+'"'
    +' style="height:'+effRowH()+'px" title="'+esc(fullPath(n))+'">'
    +'<span class="conn">'+esc(r.prefix)+'</span>'+tw+iconHTML(n,open)
    +'<span class="nm">'+nameHTML(n)+'</span>'+metaHTML(n)+'</div>';
}
function renderSlice(force){
  if(!P){el.treeSlice.innerHTML='';el.treeSpacer.style.height='0px';return;}
  const sc=el.treeScroll,rh=effRowH(),total=rows.length;
  el.treeSpacer.style.height=(total*rh)+'px';
  const start=Math.max(0,Math.floor(sc.scrollTop/rh)-8);
  const end=Math.min(total,Math.ceil((sc.scrollTop+sc.clientHeight)/rh)+8);
  if(!force&&start===lastStart&&end===lastEnd&&ui.ver===lastVer&&rh===lastH)return;
  lastStart=start;lastEnd=end;lastVer=ui.ver;lastH=rh;
  let html='';
  for(let i=start;i<end;i++){html+=rowHTML(rows[i],i).replace('style="','style="--i:'+Math.min(i-start,18)+';');}
  el.treeSlice.style.top=(start*rh)+'px';
  el.treeSlice.innerHTML=html;
  el.treeSpacer.style.width=Math.max(el.treeSlice.scrollWidth,sc.clientWidth)+'px';
}
let scrollTick=false;
el.treeScroll.addEventListener('scroll',()=>{
  if(!scrollTick){scrollTick=true;requestAnimationFrame(()=>{scrollTick=false;renderSlice();});}
},{passive:true});
if(window.ResizeObserver)new ResizeObserver(()=>renderSlice(true)).observe(el.treeScroll);
window.addEventListener('resize',()=>{
  if(maxed&&window.innerWidth>899)setMax(false);
  renderSlice(true);closeCtx();
});

/* ================= ВСПОМОГАТЕЛЬНЫЙ РЕНДЕР ================= */
function renderAux(){
  el.emptyState.hidden=!!P;
  el.rowChip.textContent=P?fmtInt(rows.length)+' '+plural(rows.length,['строка','строки','строк']):'0 строк';
  el.searchCount.hidden=!ui.q;if(ui.q)el.searchCount.textContent=fmtInt(matchCount);
  renderCrumbs();
}
function renderStats(){
  if(!P){['stDirs','stFiles','stSize','stDepth'].forEach(k=>el[k].textContent='0');
    el.chartWrap.hidden=true;el.termTitle.textContent='~/—';el.termCount.textContent='';return;}
  el.stDirs.textContent=fmtInt(P.stats.dirs);el.stFiles.textContent=fmtInt(P.stats.files);
  el.stSize.textContent=fmtSize(P.stats.size);el.stDepth.textContent=P.stats.depth;
  el.termTitle.textContent='~/'+P.name;
  el.termCount.textContent=fmtInt(P.stats.dirs+P.stats.files+1)+' узлов';
  renderChart();renderExtOptions();
}
function breakdown(proj){
  const acc=new Map();
  (function rec(n){if(!n.dir){const cur=acc.get(n.ext)||{size:0,count:0};cur.size+=n.size;cur.count++;acc.set(n.ext,cur);}
    else n.children.forEach(rec);})(proj.root);
  const arr=[...acc.entries()].map(([ext,v])=>({ext,...v})).sort((a,b)=>b.size-a.size);
  const top=arr.slice(0,6),rest=arr.slice(6);
  if(rest.length)top.push({ext:'__other',size:rest.reduce((s,x)=>s+x.size,0),count:rest.reduce((s,x)=>s+x.count,0)});
  return top;
}
function renderChart(){
  const data=breakdown(P),total=P.stats.size;
  el.chartWrap.hidden=!total;if(!total)return;
  el.chartBar.innerHTML=data.map(d=>{
    const col=d.ext==='__other'?'var(--faint)':extColor(d.ext);
    const pct=Math.round(d.size/total*100);
    return'<i data-ext="'+esc(d.ext)+'" style="flex-grow:'+Math.max(d.size,1)+';background:'+col+'" title="'+esc(extLabel(d.ext))+' — '+pct+'% · '+fmtSize(d.size)+'"></i>';
  }).join('');
  el.chartLegend.innerHTML=data.map(d=>{
    const col=d.ext==='__other'?'var(--faint)':extColor(d.ext);
    const pct=Math.round(d.size/total*100);
    const lbl=d.ext==='__other'?'прочее':extLabel(d.ext);
    const act=S.ext===d.ext&&d.ext!=='__other';
    const tag=d.ext==='__other'?'span':'button';
    return'<'+tag+' class="lg'+(act?' active':'')+'" data-ext="'+esc(d.ext)+'"'+(tag==='button'?' title="Фильтр по '+esc(lbl)+'"':'')+'><i style="background:'+col+'"></i>'+esc(lbl)+' <em>'+pct+'%</em></'+tag+'>';
  }).join('');
}
function renderExtOptions(){
  const counts=new Map();
  (function rec(n){if(!n.dir)counts.set(n.ext,(counts.get(n.ext)||0)+1);else n.children.forEach(rec);})(P.root);
  const arr=[...counts.entries()].sort((a,b)=>b[1]-a[1]);
  if(S.ext&&!counts.has(S.ext))S.ext='';
  el.selExt.innerHTML='<option value="">все типы ('+fmtInt(P.stats.files)+')</option>'
    +arr.map(([e,c])=>'<option value="'+esc(e)+'">'+esc(extLabel(e))+' · '+c+'</option>').join('');
  el.selExt.value=S.ext;
}
function renderCrumbs(){
  if(!P){el.crumbs.innerHTML='<span class="crumb cur">нет проекта</span>';return;}
  const chain=[];let n=viewNode();
  while(n){chain.unshift(n);n=n.parent;}
  el.crumbs.innerHTML=chain.map((n,i)=>{
    const cur=i===chain.length-1;
    const ic=i===0?'<svg class="ic"><use href="#i-home"/></svg>':'';
    return(i?'<span class="csep">/</span>':'')
      +'<button class="crumb'+(cur?' cur':'')+'" data-id="'+n.id+'" title="'+esc(fullPath(n))+'"'+(cur?' aria-current="page"':'')+'>'+ic+esc(n.name)+'</button>';
  }).join('');
}

/* ================= ВЫДЕЛЕНИЕ / ОКНО ================= */
function rowIndex(id){return rows.findIndex(r=>r.n.id===id);}
function scrollToIndex(i,smooth){
  if(i<0)return;
  const rh=effRowH(),sc=el.treeScroll,top=i*rh;
  if(top<sc.scrollTop||top+rh>sc.scrollTop+sc.clientHeight)
    sc.scrollTo({top:Math.max(0,top-sc.clientHeight/3),behavior:smooth?'smooth':'auto'});
}
function clearSel(){if(ui.sel==null)return;ui.sel=null;closeDrawer();rebuild();}
function selectFile(id){ui.sel=id;rebuild();openDrawer(P.map.get(id));}
function toggleCollapse(id){
  if(ui.collapsed.has(id))ui.collapsed.delete(id);else ui.collapsed.add(id);
  rebuild();
}
function setView(id){
  ui.view=(P&&id===P.root.id)?null:id;ui.sel=null;closeDrawer();
  el.treeScroll.scrollTop=0;rebuild();
}
function applyDepth(d){
  ui.collapsed.clear();if(!P)return;
  const vn=viewNode(),base=vn.depth;
  (function rec(n){if(n.dir){if(n.id!==vn.id&&n.depth-base>=d)ui.collapsed.add(n.id);n.children.forEach(rec);}})(vn);
}
function expandAll(){ui.collapsed.clear();rebuild();}
function collapseAll(){
  ui.collapsed.clear();const vn=viewNode();
  (function rec(n){if(n.dir){if(n.id!==vn.id)ui.collapsed.add(n.id);n.children.forEach(rec);}})(vn);
  rebuild();
}
function setMax(on){
  maxed=on;
  el.term.classList.toggle('max',on);
  document.body.classList.toggle('maxed',on);
  el.btnMax.setAttribute('aria-pressed',String(on));
  el.btnMax.title=on?'Свернуть окно':'Развернуть окно';
  el.btnMax.setAttribute('aria-label',el.btnMax.title);
  el.btnMax.querySelector('use').setAttribute('href',on?'#i-min':'#i-max');
  requestAnimationFrame(()=>renderSlice(true));
}

/* ================= DRAWER ================= */
function openDrawer(n){
  el.dwIcon.innerHTML=S.icons==='glyph'
    ?'<svg style="color:'+extColor(n.ext)+'"><use href="#i-file"/></svg>'
    :(S.icons==='type'?(TYPE_EMOJI[n.ext]||'📄'):'📄');
  el.dwName.textContent=n.name;el.dwName.title=n.name;
  el.dwPath.textContent=fullPath(n);
  el.dwType.innerHTML='<i style="background:'+extColor(n.ext)+'"></i>'+esc(extLabel(n.ext));
  el.dwSize.textContent=fmtSize(n.size);
  el.dwDate.textContent=fmtDate(n.mtime);
  el.dwDepth.textContent=n.depth+' · '+plural(n.depth,['уровень','уровня','уровней']);
  el.drawer.classList.add('open');el.drawerScrim.classList.add('on');
}
function closeDrawer(){el.drawer.classList.remove('open');el.drawerScrim.classList.remove('on');}

/* ================= ЭКСПОРТ ================= */
function exportBranches(){
  const i=S.indent,sp=' '.repeat(i),dash='─'.repeat(Math.max(0,i-2)),adash='-'.repeat(Math.max(0,i-2));
  switch(S.conn){
    case'round':return{mid:'├'+dash+' ',last:'╰'+dash+' ',vert:'│'+sp.slice(1),space:sp};
    case'ascii':return{mid:'|'+adash+' ',last:'`'+adash+' ',vert:'|'+sp.slice(1),space:sp};
    case'quiet':return{mid:sp,last:sp,vert:sp,space:sp};
    default:return{mid:'├'+dash+' ',last:'└'+dash+' ',vert:'│'+sp.slice(1),space:sp};
  }
}
function exportText(){
  const vn=viewNode(),B=exportBranches();const lines=[vn.name];
  (function rec(n,guide){
    const kids=S.hidden?n.children:n.children.filter(c=>!c.hidden);
    kids.forEach((k,i)=>{
      const last=i===kids.length-1;
      lines.push(guide+(last?B.last:B.mid)+k.name);
      if(k.dir)rec(k,guide+(last?B.space:B.vert));
    });
  })(vn,'');
  return{lines,text:lines.join('\n')};
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true;}
  catch(e){
    try{
      const ta=document.createElement('textarea');
      ta.value=t;ta.style.cssText='position:fixed;left:-999px;top:0';
      document.body.appendChild(ta);ta.select();
      const ok=document.execCommand('copy');ta.remove();return ok;
    }catch(e2){return false;}
  }
}
function download(name,content,mime){
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
function serialize(n){
  const o={name:n.name,type:n.dir?'dir':'file',size:n.size};
  if(n.dir)o.children=(S.hidden?n.children:n.children.filter(c=>!c.hidden)).map(serialize);
  else o.ext=n.ext;
  return o;
}
function needProject(){if(!P){toast('info','Сначала добавьте проект');return true;}return false;}

/* ================= ТОСТЫ ================= */
function toast(kind,msg,action){
  const box=document.createElement('div');
  box.className='toast '+kind;
  const icon={ok:'i-check',info:'i-info',warn:'i-alert',err:'i-alert'}[kind]||'i-info';
  box.innerHTML='<svg class="ic"><use href="#'+icon+'"/></svg><span>'+esc(msg)+'</span>';
  let timer;
  const kill=()=>{clearTimeout(timer);box.classList.add('out');setTimeout(()=>box.remove(),240);};
  if(action){
    const b=document.createElement('button');b.className='ta';b.textContent=action.label;
    b.onclick=()=>{action.fn();kill();};box.appendChild(b);
  }
  const x=document.createElement('button');x.className='tx';x.setAttribute('aria-label','Закрыть');
  x.innerHTML='<svg class="ic" style="width:12px;height:12px"><use href="#i-x"/></svg>';
  x.onclick=kill;box.appendChild(x);
  el.toasts.appendChild(box);
  while(el.toasts.children.length>3)el.toasts.firstChild.remove();
  timer=setTimeout(kill,action?6500:4200);
}

/* ================= МОДАЛКИ ================= */
const openM=w=>{w.hidden=false;};
const closeM=w=>{w.hidden=true;};

/* ================= ПРИВЯЗКА ================= */
function applySettingsToUI(){
  el.rIndent.value=S.indent;el.rFont.value=S.font;el.rRow.value=S.rowH;
  el.selConn.value=S.conn;el.selIcons.value=S.icons;el.selSort.value=S.sort;
  el.tgHidden.checked=S.hidden;el.tgSizes.checked=S.sizes;el.selTheme.value=S.theme;
  el.depVal.textContent=S.depth;
  document.documentElement.dataset.theme=S.theme;
  el.treeScroll.style.setProperty('--treeFs',S.font+'px');
}
function fillRange(input){
  const p=(input.value-input.min)/(input.max-input.min)*100;
  input.style.setProperty('--p',p+'%');
}
function bindRange(input,out,key,fmt,after){
  const upd=()=>{S[key]=+input.value;out.textContent=fmt(+input.value);fillRange(input);};
  input.addEventListener('input',()=>{upd();if(after)after();saveSettings();});
  upd();
}
function bindAll(){
  bindRange(el.rIndent,el.oIndent,'indent',v=>v,()=>rebuild());
  bindRange(el.rFont,el.oFont,'font',v=>v+'px',()=>{el.treeScroll.style.setProperty('--treeFs',S.font+'px');rebuild();});
  bindRange(el.rRow,el.oRow,'rowH',v=>v+'px',()=>rebuild());
  el.selConn.addEventListener('change',()=>{S.conn=el.selConn.value;rebuild();saveSettings();});
  el.selIcons.addEventListener('change',()=>{S.icons=el.selIcons.value;rebuild();saveSettings();});
  el.selSort.addEventListener('change',()=>{S.sort=el.selSort.value;if(P)sortTree(P.root);rebuild();saveSettings();});
  el.selExt.addEventListener('change',()=>{S.ext=el.selExt.value;rebuild();if(P)renderChart();saveSettings();});
  el.tgHidden.addEventListener('change',()=>{S.hidden=el.tgHidden.checked;rebuild();saveSettings();});
  el.tgSizes.addEventListener('change',()=>{S.sizes=el.tgSizes.checked;rebuild();saveSettings();});
  el.selTheme.addEventListener('change',()=>{S.theme=el.selTheme.value;document.documentElement.dataset.theme=S.theme;saveSettings();});
  el.depMinus.addEventListener('click',()=>{S.depth=clamp(S.depth-1,1,64);el.depVal.textContent=S.depth;applyDepth(S.depth);rebuild();saveSettings();});
  el.depPlus.addEventListener('click',()=>{S.depth=clamp(S.depth+1,1,64);el.depVal.textContent=S.depth;applyDepth(S.depth);rebuild();saveSettings();});
  el.btnExp.addEventListener('click',expandAll);
  el.btnCol.addEventListener('click',collapseAll);
  el.btnMax.addEventListener('click',()=>setMax(!maxed));
  const doSearch=debounce(()=>{ui.q=el.search.value.trim().toLowerCase();rebuild();},120);
  el.search.addEventListener('input',doSearch);
  /* источники: папка / архив / текст / github */
  const openDir=()=>{closePdd();closeCtx();el.dirInput.click();};
  const openZip=()=>{closePdd();closeCtx();el.zipInput.click();};
  el.btnLoadTop.addEventListener('click',openDir);
  el.btnZipTop.addEventListener('click',openZip);
  el.btnGhTop.addEventListener('click',openGitHub);
  el.esLoad.addEventListener('click',openDir);
  el.addFolder.addEventListener('click',openDir);
  el.esZip.addEventListener('click',openZip);
  el.addZip.addEventListener('click',openZip);
  el.addText.addEventListener('click',openTextNew);
  el.btnText.addEventListener('click',openText);
  el.esText.addEventListener('click',openTextNew);
  el.addGitHub.addEventListener('click',openGitHub);
  el.dirInput.addEventListener('change',()=>{loadDirList(el.dirInput.files);el.dirInput.value='';});
  el.zipInput.addEventListener('change',()=>{if(el.zipInput.files[0])loadZipFile(el.zipInput.files[0]);el.zipInput.value='';});
  el.esDemo.addEventListener('click',()=>loadDemo(Math.floor(Math.random()*DEMOS.length)));
  el.btnDice.addEventListener('click',()=>{
    const cur=activeRec();let i;
    do{i=Math.floor(Math.random()*DEMOS.length)}while(cur&&cur.source==='demo'&&i===cur.demoIdx&&DEMOS.length>1);
    loadDemo(i);
  });
  /* выпадающий список проектов + контекстное меню */
  el.pddBtn.addEventListener('click',e=>{e.stopPropagation();closeCtx();togglePdd();});
  el.pddList.addEventListener('click',e=>{
    const kb=e.target.closest('.pdd-kebab');
    if(kb){e.stopPropagation();openCtx(kb.dataset.ctx,kb);return;}
    const sw=e.target.closest('.pdd-sw');
    if(sw){const r=recById(sw.dataset.id);closePdd();if(r&&r.id!==activeId)activate(r,true);}
  });
  el.ctxMenu.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!ctxId)return;
    const id=ctxId,act=b.dataset.act;closeCtx();closePdd();
    if(act==='open'){const r=recById(id);if(r&&r.id!==activeId)activate(r,true);}
    else if(act==='rename')openRename(id);
    else if(act==='info')openInfo(id);
    else if(act==='json')exportRecJson(id);
    else if(act==='delete')askDelete(id);
  });
  document.addEventListener('click',e=>{
    if(!el.ctxMenu.hidden&&!el.ctxMenu.contains(e.target))closeCtx();
    if(!el.pddMenu.hidden&&!el.pdd.contains(e.target))closePdd();
  });
  el.rnCancel.addEventListener('click',()=>closeM(el.rnWrap));
  el.rnSave.addEventListener('click',saveRename);
  el.rnInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveRename();}});
  el.ifClose.addEventListener('click',()=>closeM(el.infoWrap));
  el.ifRename.addEventListener('click',()=>{const id=ctxId;closeM(el.infoWrap);openRename(id);});
  el.ifExport.addEventListener('click',()=>exportRecJson(ctxId||activeId));
  el.delCancel.addEventListener('click',()=>closeM(el.delWrap));
  el.delOk.addEventListener('click',doDelete);
  /* структура текстом */
  el.txCancel.addEventListener('click',()=>closeM(el.textWrap));
  el.txApply.addEventListener('click',applyText);
  el.textArea.addEventListener('input',updateTxCount);
  el.txCopy.addEventListener('click',async()=>{
    const ok=await copyText(el.textArea.value);
    toast(ok?'ok':'err',ok?'Список скопирован':'Не удалось скопировать');
  });
  /* github */
  el.ghCancel.addEventListener('click',()=>closeM(el.ghWrap));
  el.ghForget.addEventListener('click',()=>{
    ghToken='';store.del(LS_GH);el.ghToken.value='';ghLimit=0;ghLeft=-1;renderGhRate();
    toast('ok','Токен удалён из браузера');
  });
  el.ghLoad.addEventListener('click',loadGitHubRepo);
  el.ghInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();loadGitHubRepo();}});
  /* крошки */
  el.crumbs.addEventListener('click',e=>{
    const b=e.target.closest('.crumb');if(b&&b.dataset.id&&P)setView(+b.dataset.id);
  });
  /* легенда = фильтр */
  el.chartLegend.addEventListener('click',e=>{
    const b=e.target.closest('button.lg');if(!b)return;
    S.ext=S.ext===b.dataset.ext?'':b.dataset.ext;el.selExt.value=S.ext;rebuild();renderChart();saveSettings();
  });
  el.chartBar.addEventListener('click',e=>{
    const i=e.target.closest('i');if(!i||i.dataset.ext==='__other')return;
    S.ext=S.ext===i.dataset.ext?'':i.dataset.ext;el.selExt.value=S.ext;rebuild();renderChart();saveSettings();
  });
  /* дерево */
  el.treeSlice.addEventListener('click',e=>{
    const row=e.target.closest('.row');if(!row||!P)return;
    const id=+row.dataset.id,n=P.map.get(id);
    ui.cursor=id;el.treeScroll.focus({preventScroll:true});
    if(e.target.closest('button.tw')){toggleCollapse(id);return;}
    if(n.dir)toggleCollapse(id);else selectFile(id);
  });
  el.treeScroll.addEventListener('click',e=>{
    if(e.target===el.treeScroll||e.target===el.treeSpacer)clearSel();
  });
  /* drawer */
  el.dwClose.addEventListener('click',clearSel);
  el.drawerScrim.addEventListener('click',clearSel);
  el.dwBtnPath.addEventListener('click',async()=>{
    const n=P&&P.map.get(ui.sel);if(!n)return;
    const ok=await copyText(fullPath(n));
    toast(ok?'ok':'err',ok?'Путь скопирован':'Не удалось скопировать');
  });
  el.dwBtnName.addEventListener('click',async()=>{
    const n=P&&P.map.get(ui.sel);if(!n)return;
    const ok=await copyText(n.name);
    toast(ok?'ok':'err',ok?'Имя скопировано':'Не удалось скопировать');
  });
  el.dwBtnShow.addEventListener('click',()=>{
    const n=P&&P.map.get(ui.sel);if(!n)return;
    let a=n.parent;while(a){ui.collapsed.delete(a.id);a=a.parent;}
    if(rowIndex(n.id)<0){ui.q='';el.search.value='';S.ext='';el.selExt.value='';}
    ui.view=n.parent&&n.parent.id!==P.root.id?n.parent.id:null;
    rebuild();
    const i=rowIndex(n.id);scrollToIndex(i,true);
    setTimeout(()=>{const r=el.treeSlice.querySelector('[data-id="'+n.id+'"]');
      if(r){r.classList.add('flash');setTimeout(()=>r.classList.remove('flash'),1250);}},80);
  });
  /* экспорт */
  el.btnCopy.addEventListener('click',async()=>{
    if(needProject())return;
    const{lines,text}=exportText();
    const ok=await copyText(text);
    toast(ok?'ok':'err',ok?'Скопировано '+fmtInt(lines.length)+' '+plural(lines.length,['строка','строки','строк']):'Буфер недоступен — скачайте .txt');
  });
  el.btnTxt.addEventListener('click',()=>{
    if(needProject())return;
    download(viewNode().name+'.txt',exportText().text,'text/plain;charset=utf-8');
    toast('ok','Файл .txt сохранён');
  });
  el.btnJson.addEventListener('click',()=>{
    if(needProject())return;
    download(viewNode().name+'.json',JSON.stringify(serialize(viewNode()),null,2),'application/json');
    toast('ok','Файл .json сохранён');
  });
  el.btnReset.addEventListener('click',()=>{
    S={...DEF};applySettingsToUI();
    [el.rIndent,el.rFont,el.rRow].forEach(fillRange);
    el.oIndent.textContent=S.indent;el.oFont.textContent=S.font+'px';el.oRow.textContent=S.rowH+'px';
    ui.q='';el.search.value='';ui.view=null;ui.sel=null;closeDrawer();
    if(P){sortTree(P.root);applyDepth(S.depth);el.selExt.value='';renderChart();}
    rebuild();saveSettings();toast('ok','Вид сброшен к настройкам по умолчанию');
  });
  /* подсказка */
  el.hintClose.addEventListener('click',()=>{el.hintBar.hidden=true;store.set(LS_H,'1');});
  /* модалки: клик по фону */
  document.querySelectorAll('.mwrap').forEach(w=>w.addEventListener('click',e=>{if(e.target===w)w.hidden=true;}));
  /* drag-and-drop */
  let dragDepth=0;
  const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragenter',e=>{if(!hasFiles(e))return;e.preventDefault();dragDepth++;el.dropOverlay.hidden=false;});
  window.addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)el.dropOverlay.hidden=true;});
  window.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();e.dataTransfer.dropEffect='copy';}});
  window.addEventListener('drop',e=>{
    if(!hasFiles(e))return;e.preventDefault();dragDepth=0;el.dropOverlay.hidden=true;
    const fl=e.dataTransfer.files;
    if(fl&&fl.length===1&&/\.zip$/i.test(fl[0].name)){loadZipFile(fl[0]);return;}
    loadFromDataTransfer(e.dataTransfer);
  });
  /* клавиатура */
  const isTyping=()=>{const a=document.activeElement;return a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT');};
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!el.ctxMenu.hidden){closeCtx();return;}
      if(!el.pddMenu.hidden){closePdd();return;}
      const open=[...document.querySelectorAll('.mwrap')].find(w=>!w.hidden);
      if(open){open.hidden=true;return;}
      if(el.drawer.classList.contains('open')){clearSel();return;}
      if(maxed){setMax(false);return;}
      if(document.activeElement===el.search&&el.search.value){el.search.value='';ui.q='';rebuild();return;}
      if(ui.sel!=null){clearSel();return;}
      return;
    }
    if(e.key==='/'&&!isTyping()&&!maxed){e.preventDefault();el.search.focus();return;}
    if(isTyping()||!P)return;
    const a=document.activeElement;
    if(a!==el.treeScroll&&a!==document.body&&!el.treeScroll.contains(a))return;
    const move=d=>{
      let i=rowIndex(ui.cursor);if(i<0)i=0;
      i=clamp(i+d,0,rows.length-1);
      ui.cursor=rows[i].n.id;rebuild();scrollToIndex(i);
    };
    const cur=()=>P.map.get(ui.cursor);
    switch(e.key){
      case'ArrowDown':e.preventDefault();move(1);break;
      case'ArrowUp':e.preventDefault();move(-1);break;
      case'Home':e.preventDefault();ui.cursor=rows[0].n.id;rebuild();scrollToIndex(0);break;
      case'End':e.preventDefault();ui.cursor=rows[rows.length-1].n.id;rebuild();scrollToIndex(rows.length-1);break;
      case'ArrowRight':{e.preventDefault();const n=cur();if(!n)break;
        if(n.dir&&ui.collapsed.has(n.id)){ui.collapsed.delete(n.id);rebuild();}
        else if(n.dir){const i=rowIndex(n.id);if(i>=0&&i+1<rows.length&&rows[i+1].n.parent===n){ui.cursor=rows[i+1].n.id;rebuild();scrollToIndex(i+1);}}
        break;}
      case'ArrowLeft':{e.preventDefault();const n=cur();if(!n)break;
        if(n.dir&&isOpen(n)&&!ui.collapsed.has(n.id)){ui.collapsed.add(n.id);rebuild();}
        else if(n.parent){ui.cursor=n.parent.id;rebuild();scrollToIndex(rowIndex(n.parent.id));}
        break;}
      case'Enter':{e.preventDefault();const n=cur();if(!n)break;if(n.dir)toggleCollapse(n.id);else selectFile(n.id);break;}
      case' ':{e.preventDefault();const n=cur();if(!n)break;if(n.dir)toggleCollapse(n.id);else selectFile(n.id);break;}
    }
  });
}

/* ================= СТАРТ ================= */
function init(){
  restoreSettings();
  applySettingsToUI();
  bindAll();
  [el.rIndent,el.rFont,el.rRow].forEach(fillRange);
  el.hintBar.hidden=!!store.get(LS_H);
  try{
    const raw=store.get(LS_PRJ);
    if(raw){
      const arr=JSON.parse(raw);
      if(Array.isArray(arr))PRJ=arr.filter(r=>r&&r.id&&Array.isArray(r.entries)).map(r=>({
        id:r.id,name:r.name||'проект',source:r.source||'import',demoIdx:r.demoIdx??-1,
        createdAt:r.createdAt||Date.now(),updatedAt:r.updatedAt||Date.now(),
        entries:r.entries.map(e=>({path:e.p,size:e.s||0,mtime:e.m||0,dir:!!e.d}))}));
    }
  }catch(e){}
  if(PRJ.length){
    const act=recById(store.get(LS_ACT))||PRJ[0];
    activate(act,true);
  }else loadDemo(0,true);
  renderProjUI();
  requestAnimationFrame(()=>renderSlice(true));
}
init();
})();
