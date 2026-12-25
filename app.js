/* SURGE — app.js (prototype: sample data, simulated wallet and escrow) */
{
/* ---------------- sample data ---------------- */
const HUES=['#2E8BFF','#6FE3FF','#8B7BFF','#4F7BFF','#35E39B','#FF8A5C'];
const P=[
 {id:'p1',u:'kai.runs',n:'Kai Mendoza',c:'Manila',h:0,earned:1840,fol:12400,live:{t:'Sunrise 10K along Manila Bay',v:2310}},
 {id:'p2',u:'amara.k',n:'Amara Kimani',c:'Nairobi',h:2,earned:2215,fol:15100,live:null},
 {id:'p3',u:'lena.rides',n:'Lena Vogel',c:'Berlin',h:1,earned:960,fol:6300,live:{t:'Fixing 5 bikes in 60 minutes',v:880}},
 {id:'p4',u:'ravi.plants',n:'Ravi Shah',c:'Mumbai',h:4,earned:1320,fol:9400,live:null},
 {id:'p5',u:'sofia.paints',n:'Sofía Reyes',c:'São Paulo',h:5,earned:1575,fol:11800,live:{t:'Mural in one afternoon',v:1640}},
 {id:'p6',u:'jae.codes',n:'Jae Park',c:'Seoul',h:3,earned:720,fol:5200,live:null},
 {id:'p7',u:'kofi.cleans',n:'Kofi Mensah',c:'Accra',h:1,earned:1105,fol:7700,live:{t:'Beach cleanup: 100 kg challenge',v:1190}},
 {id:'p8',u:'mei.eats',n:'Mei Lin',c:'Taipei',h:2,earned:640,fol:4100,live:null},
];
const W=[
 {id:'w1',u:'nightowl',n:'Paolo Cruz',c:'Cebu',h:0,tipped:640,likes:812,cms:214},
 {id:'w2',u:'ana.watches',n:'Ana Lopes',c:'Lisbon',h:2,tipped:910,likes:640,cms:180},
 {id:'w3',u:'deniz',n:'Deniz Aydın',c:'Istanbul',h:1,tipped:455,likes:930,cms:260},
 {id:'w4',u:'tomas',n:'Tomás Rojas',c:'Santiago',h:3,tipped:780,likes:410,cms:96},
 {id:'w5',u:'yuki',n:'Yuki Sato',c:'Osaka',h:4,tipped:310,likes:1020,cms:302},
 {id:'w6',u:'bea',n:'Bea Navarro',c:'Davao',h:5,tipped:205,likes:350,cms:77},
];
const SC=['run','bike','plant','paint','code','clean','food','city'];
const V=[
 ['p1','Sunrise 10K along Manila Bay','Take on a challenge','run','14:02',48200,3900],
 ['p1','Stair climb: 50 floors','Take on a challenge','city','09:41',22100,2100],
 ['p1','Park cleanup with 20 neighbors','Complete a task','clean','11:30',15400,1400],
 ['p2','Teaching kids to code in Kibera','Share a skill','code','18:12',61200,5200],
 ['p2','Half marathon, first attempt','Take on a challenge','run','21:45',44800,4100],
 ['p3','Fixing 5 bikes in 60 minutes','Complete a task','bike','12:08',18900,1500],
 ['p3','Berlin wall history walk','Explore a location','city','16:20',12700,980],
 ['p4','Planting 100 trees before noon','Complete a task','plant','13:55',30400,2700],
 ['p5','Mural in one afternoon','Share a skill','paint','24:10',39100,3600],
 ['p5','Favela art tour','Explore a location','city','10:44',17300,1300],
 ['p6','Build an app in 24 hours','Take on a challenge','code','19:30',20500,1700],
 ['p7','Beach cleanup: 100 kg challenge','Complete a task','clean','15:12',27800,2500],
 ['p8','Night market: cook for 50','Share a skill','food','17:05',14200,1250],
].map((r,i)=>({id:'v'+i,p:r[0],t:r[1],m:r[2],s:r[3],len:r[4],views:r[5],likes:r[6],cms:[]}));
const CM=['This is so inspiring','Tipped 5 XLM, keep going!','Which shoes are you using?','Respect for doing this every week','Watching from Lisbon','Can you do one in Cebu next?','The last minute was insane','How long did this take to plan?'];
V.forEach((v,i)=>{for(let k=0;k<3;k++){const w=W[(i+k)%W.length];v.cms.push({by:w.u,n:w.n,h:w.h,t:CM[(i*3+k)%CM.length],ago:(k+1)*7+'m'})}});

/* ---------------- state ---------------- */
let accts={player:{},watcher:{}};
const KEY='surge-proto-v1';
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.accts)accts=s.accts}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({accts}))}catch(e){}};
const S={view:'home',role:null,tab:'login',user:null,wtab:'live',q:'',qt:'player',lbSort:'earned'};

/* ---------------- helpers ---------------- */
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n>=1000?(n/1000).toFixed(n>=10000?0:1).replace(/\.0$/,'')+'K':String(n);
const xlm=n=>(+n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const ic=(n,cls='i')=>`<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const pById=id=>P.find(p=>p.id===id);
const hashStr=s=>{let h=0;for(const ch of s)h=(Math.imul(h,31)+ch.charCodeAt(0))|0;return Math.abs(h)};
const addr=u=>{const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let h=hashStr(u)||7,o='G';for(let i=0;i<55;i++){h=(Math.imul(h,1103515245)+12345)&0x7fffffff;o+=A[(h>>>3)%32]}return o};
const short=a=>a.slice(0,4)+' •••• '+a.slice(-4);
const now=()=>{const d=new Date();return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+', '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})};
let tt;const toast=m=>{const t=$('toast');$('toastT').textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2300)};

const PHOTO={};
function avatar(h,size,name){
  if(name&&PHOTO[name])return `<img class="av" src="${esc(PHOTO[name])}" width="${size}" height="${size}" alt="${esc(name)}">`;
  const c=HUES[h%HUES.length],c2=HUES[(h+2)%HUES.length],id='a'+h+'_'+size;
  return `<svg class="av" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(name||'avatar')}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></linearGradient><clipPath id="c${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs><circle cx="50" cy="50" r="50" fill="url(#${id})"/><g clip-path="url(#c${id})" fill="rgba(4,10,24,.5)"><circle cx="50" cy="40" r="17"/><path d="M16 104c0-28 16-40 34-40s34 12 34 40z"/></g></svg>`;
}
let sid=0;
function scene(s,h,cls=''){
  const c=HUES[h%HUES.length],g='g'+(sid++);
  const art={
   run:`<circle cx="236" cy="146" r="70" fill="url(#${g}s)"/><path d="M0 148c60-20 120-6 180-14s100 10 140 4v42H0z" fill="#121A36"/><path d="M0 164c70-10 150 6 220-4s70 4 100 2v18H0z" fill="#080D1C"/><g fill="#080D1C"><circle cx="118" cy="82" r="9"/><path d="M112 92l-10 24 7 3 6-12 3 16-10 20 7 4 12-20 9 16 7-4-10-22-3-17 9 7 10-3-1-7-9 2-12-12z"/></g>`,
   bike:`<path d="M0 160h320v20H0z" fill="#080D1C"/><g fill="none" stroke="#fff" stroke-width="5" opacity=".9"><circle cx="110" cy="128" r="30"/><circle cx="210" cy="128" r="30"/><path d="M110 128l40-50h40l20 50M150 78l25 50h-65M186 78l-6-12h-14"/></g>`,
   plant:`<circle cx="260" cy="40" r="22" fill="#FFE7A3" opacity=".6"/><path d="M0 160h320v20H0z" fill="#080D1C"/><g fill="#35E39B"><path d="M80 160c0-40 10-60 30-70-4 30-14 50-30 70z" opacity=".8"/><path d="M160 160c0-50 14-76 40-88-6 40-20 66-40 88z"/><path d="M240 160c0-36 8-54 26-62-4 26-12 44-26 62z" opacity=".7"/></g>`,
   paint:`<g opacity=".95"><circle cx="110" cy="88" r="42" fill="#FF8A5C"/><circle cx="170" cy="110" r="46" fill="#8B7BFF" opacity=".9"/><circle cx="224" cy="78" r="32" fill="#6FE3FF" opacity=".9"/></g><path d="M40 160 290 148" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>`,
   code:`<rect x="70" y="36" width="180" height="114" rx="12" fill="#060B18" stroke="#fff" stroke-opacity=".35"/><g fill="#FF6F8A"><circle cx="86" cy="50" r="3.5"/></g><g fill="#6FE3FF"><rect x="88" y="66" width="80" height="8" rx="4"/><rect x="100" y="84" width="110" height="8" rx="4" fill="#8B7BFF"/><rect x="100" y="102" width="70" height="8" rx="4"/><rect x="88" y="120" width="96" height="8" rx="4" fill="#35E39B"/></g>`,
   clean:`<path d="M0 132c50-14 100 6 160-4s110 8 160 0v52H0z" fill="#6FE3FF" opacity=".35"/><path d="M0 158h320v22H0z" fill="#E9C48A" opacity=".55"/><g fill="#fff" opacity=".88"><rect x="140" y="90" width="44" height="58" rx="7"/><rect x="152" y="82" width="20" height="10" rx="3"/></g>`,
   food:`<ellipse cx="160" cy="132" rx="96" ry="22" fill="#fff" opacity=".18"/><path d="M86 128a74 52 0 0 1 148 0z" fill="#FF8A5C" opacity=".85"/><g stroke="#fff" stroke-width="3" opacity=".55" fill="none"><path d="M130 70c-6-10 6-14 0-26M160 64c-6-10 6-14 0-26M190 70c-6-10 6-14 0-26"/></g>`,
   city:`<circle cx="70" cy="40" r="18" fill="#FFE7A3" opacity=".5"/><g fill="#080D1C"><rect x="30" y="80" width="40" height="100"/><rect x="80" y="50" width="50" height="130"/><rect x="140" y="90" width="36" height="90"/><rect x="186" y="40" width="44" height="140"/><rect x="240" y="76" width="50" height="104"/></g><g fill="#FFD08A" opacity=".75"><rect x="92" y="66" width="8" height="8"/><rect x="110" y="86" width="8" height="8"/><rect x="198" y="60" width="8" height="8"/><rect x="214" y="96" width="8" height="8"/><rect x="254" y="92" width="8" height="8"/><rect x="44" y="100" width="8" height="8"/></g>`
  }[s]||'';
  return `<svg class="${cls}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".65" stop-color="#101A38"/><stop offset="1" stop-color="#070C1A"/></linearGradient><radialGradient id="${g}s"><stop offset="0" stop-color="#FFF2D0"/><stop offset=".5" stop-color="#FFD08A" stop-opacity=".7"/><stop offset="1" stop-color="#FFB070" stop-opacity="0"/></radialGradient><radialGradient id="${g}l" cx=".8" cy="0" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="320" height="180" fill="url(#${g})"/>${art}<rect width="320" height="180" fill="url(#${g}l)"/></svg>`;
}
function cover(h){const c=HUES[h%HUES.length],c2=HUES[(h+2)%HUES.length],g='cv'+(sid++);
  return `<svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".5" stop-color="#1A2350"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="1200" height="150" fill="url(#${g})"/><g fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"><path d="M0 120C200 60 400 140 600 90S1000 30 1200 80"/><path d="M0 140C220 90 420 150 640 110S1000 60 1200 110"/><path d="M0 95C180 40 420 110 620 60S1000 0 1200 50"/></g><g fill="#fff" opacity=".5"><circle cx="160" cy="40" r="2"/><circle cx="420" cy="22" r="1.5"/><circle cx="780" cy="36" r="2"/><circle cx="1010" cy="18" r="1.5"/></g></svg>`}
function spark(seed,col){let h=hashStr(seed)||3,pts=[],v=20;for(let i=0;i<12;i++){h=(Math.imul(h,1103515245)+12345)&0x7fffffff;v=Math.max(4,Math.min(32,v+((h>>>4)%13)-5+i*.35));pts.push([i*(200/11),36-v])}
  const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' '),g='sp'+(sid++);
  return `<svg class="sp" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path d="${d} L200 36 L0 36Z" fill="url(#${g})"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`}
function vidCard(v,showBy=true){
  const p=pById(v.p)||v.owner||S.user;
  return `<button class="vid" data-v="${v.id}"><span class="th">${v.thumb?`<img src="${esc(v.thumb)}" alt="">`:scene(v.s,p.h)}<span class="pl">${ic('play')}</span><span class="len">${esc(v.len)}</span></span><span class="info ${showBy?'':'solo'}">${showBy?avatar(p.h,36,p.n):''}<span><span class="t">${esc(v.t)}</span><span class="s" style="display:block">${showBy?esc(p.n)+' · ':''}${fmt(v.views)} views · ${fmt(v.likes)} likes</span></span></span></button>`;
}
function liveCard(p){
  return `<button class="vid" data-live="${p.id}"><span class="th">${scene(V.find(v=>v.p===p.id)?.s||'city',p.h)}<span class="pl">${ic('play')}</span><span class="lv"><i></i>LIVE · ${fmt(p.live.v)}</span></span><span class="info">${avatar(p.h,36,p.n)}<span><span class="t">${esc(p.live.t)}</span><span class="s" style="display:block">${esc(p.n)} · ${esc(p.c)}</span></span></span></button>`;
}
const playerStats=p=>{const vs=V.filter(v=>v.p===p.id);return{videos:vs.length,likes:vs.reduce((a,v)=>a+v.likes,0),cms:vs.reduce((a,v)=>a+v.cms.length+Math.round(v.likes*.08),0)}};

/* ---------------- real media: uploads kept in this browser (IndexedDB) ---------------- */
const DB=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{try{const r=indexedDB.open('surge-media',1);r.onupgradeneeded=()=>r.result.createObjectStore('vids',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
  return{put:async v=>{try{const db=await open();await new Promise((res,rej)=>{const t=db.transaction('vids','readwrite');t.objectStore('vids').put(v);t.oncomplete=res;t.onerror=()=>rej(t.error)});return true}catch(e){return false}},
   all:async()=>{try{const db=await open();return await new Promise((res,rej)=>{const q=db.transaction('vids').objectStore('vids').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}catch(e){return[]}}}})();
const fromRec=r=>({id:r.id,p:r.p,owner:r.owner,t:r.t,m:'Uploaded video',s:'city',len:r.len,views:r.views||0,likes:r.likes||0,cms:[],src:URL.createObjectURL(r.blob),thumb:r.thumb});
DB.all().then(list=>{list.sort((a,b)=>a.at-b.at).forEach(r=>{if(!V.find(v=>v.id===r.id))V.unshift(fromRec(r))});if(S.user){S.user.role==='player'?renderPlayer():renderWatcher()}});
function probeVideo(file){return new Promise(res=>{const url=URL.createObjectURL(file),v=document.createElement('video');let done=false;const fin=(thumb,len)=>{if(done)return;done=true;res({url,thumb,len})};
  v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
  v.onloadedmetadata=()=>{const d=v.duration;v.currentTime=Math.min(1,(isFinite(d)?d:2)*.1)};
  v.onseeked=()=>{try{const c=document.createElement('canvas');c.width=480;c.height=270;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,480,270);const k=Math.max(480/v.videoWidth,270/v.videoHeight);const w=v.videoWidth*k,h=v.videoHeight*k;x.drawImage(v,(480-w)/2,(270-h)/2,w,h);
    const d=v.duration;fin(c.toDataURL('image/jpeg',.82),isFinite(d)?Math.floor(d/60)+':'+String(Math.floor(d%60)).padStart(2,'0'):'—')}catch(e){fin(null,'—')}};
  v.onerror=()=>fin(null,'—');setTimeout(()=>fin(null,'—'),8000)})}
function readPhoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const k=Math.max(256/im.width,256/im.height);x.drawImage(im,(256-im.width*k)/2,(256-im.height*k)/2,im.width*k,im.height*k);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.85))};im.onerror=rej;im.src=url})}
function bindPhoto(id){const el=$(id);if(!el)return;el.onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const u=S.user,d=await readPhoto(f);u.photo=d;PHOTO[u.n]=d;persist();toast('Profile photo updated');u.role==='player'?renderPlayer():renderWatcher();renderWho()}catch(err){toast('That image could not be read')}}}

/* ---------------- tasks + escrow (UI only, simulated) ---------------- */
const TKEY='surge-tasks-v1',CATS=['Fitness','Explore','Creative','Kindness','Food','Skill'];
const ago=m=>Date.now()-m*60000;
const SEED=[
 {id:'t1',from:'w2',to:'p1',title:'Do 20 push-ups at the 5 km mark',cat:'Fitness',amt:10,dl:'15 minutes',status:'pending',at:ago(6)},
 {id:'t2',from:'w1',to:'p1',title:'Buy taho from a street vendor and rate it',cat:'Food',amt:5,dl:'1 hour',status:'accepted',at:ago(14)},
 {id:'t3',from:'w3',to:'p1',title:'Say good morning to 3 joggers in Tagalog, Turkish and English',cat:'Kindness',amt:15,dl:'1 hour',status:'proof',at:ago(25)},
 {id:'t4',from:'w6',to:'p1',title:'Finish with a sprint for the last 200 m',cat:'Fitness',amt:20,dl:'End of stream',status:'released',at:ago(55)},
 {id:'t5',from:'w4',to:'p5',title:'Paint a tiny rocket in the corner of the mural',cat:'Creative',amt:25,dl:'End of stream',status:'pending',at:ago(4)},
 {id:'t6',from:'w5',to:'p3',title:'Explain how to fix a flat tire in 30 seconds',cat:'Skill',amt:10,dl:'15 minutes',status:'accepted',at:ago(9)},
 {id:'t7',from:'w2',to:'p7',title:'Collect 5 kg of plastic in the next 20 minutes',cat:'Kindness',amt:15,dl:'1 hour',status:'proof',at:ago(18)},
].map(t=>{const w=W.find(x=>x.id===t.from);return{...t,from:{u:w.u,n:w.n,h:w.h,fake:true}}});
let TASKS=SEED;
try{const s=JSON.parse(localStorage.getItem(TKEY)||'null');if(Array.isArray(s))TASKS=s}catch(e){}
const saveTasks=()=>{try{localStorage.setItem(TKEY,JSON.stringify(TASKS))}catch(e){}};
const cid=t=>{const a=addr('escrow'+t.id);return 'C'+a.slice(1,5)+'…'+a.slice(-4)};
const UNSAFE=/\b(fire|burn|knife|knives|gun|weapon|drunk|alcohol|beer|drug|weed|steal|shoplift|trespass|roof|ledge|cliff|highway|traffic|jump off|naked|nude|strip|fight|punch|slap|hurt|injur|blood|poison|bleach|overdose|speeding|drive fast|harass|stalk|prank call|break in|vandal)/i;
const STL={pending:['Waiting for player','hour'],accepted:['Player accepted','check'],proof:['Proof submitted','proof'],released:['Released','unlock'],refunded:['Refunded','xc'],declined:['Declined · refunded','xc']};
function stepsHTML(t){const idx={pending:0,accepted:1,proof:2,released:3}[t.status];const bad=t.status==='refunded'||t.status==='declined';
  return `<div class="steps">${['Locked','Accepted','Proof','Released'].map((l,i)=>`<div class="${bad?(i===0?'on':i===1?'bad':''):(i<=idx?'on':'')}">${bad&&i===1?(t.status==='declined'?'Declined':'Cancelled'):l}</div>`).join('')}</div>`}
function taskCard(t,showTo){
  const u=S.user,mine=u.role==='watcher'&&t.from.u===u.u,forMe=u.role==='player'&&t.to===u.id,[sl,si]=STL[t.status],to=pById(t.to)||(u.id===t.to?u:null);
  let acts='';
  if(mine&&t.status==='pending')acts=`<button class="btn g sm" data-act="cancel" data-id="${t.id}">${ic('xc')}Cancel & refund</button>`;
  if(mine&&t.status==='accepted')acts=`<span class="note">${esc((to?.n||'Player').split(' ')[0])} is doing it now…</span>`;
  if(mine&&t.status==='proof')acts=`<button class="btn p sm" data-act="approve" data-id="${t.id}">${ic('unlock')}Approve & release</button><button class="btn g sm" data-act="report" data-id="${t.id}">${ic('flag')}Report</button>`;
  if(forMe&&t.status==='pending')acts=`<button class="btn p sm" data-act="accept" data-id="${t.id}">${ic('check')}Accept</button><button class="btn g sm" data-act="decline" data-id="${t.id}">${ic('xc')}Decline</button>`;
  if(forMe&&t.status==='accepted')acts=`<button class="btn p sm" data-act="proof" data-id="${t.id}">${ic('proof')}Submit proof</button>`;
  if(forMe&&t.status==='proof')acts=`<span class="note">Waiting for @${esc(t.from.u)} to approve</span>`;
  const word=t.status==='released'?'released':t.status==='refunded'||t.status==='declined'?'refunded':'locked';
  return `<div class="task st-${t.status}"><div class="th"><span class="cat">${esc(t.cat)}</span><span class="stp">${ic(si)}${sl}</span></div>
   <div class="tt">${esc(t.title)}</div>
   <div class="tm">${avatar(t.from.h,22,t.from.n)}@${esc(t.from.u)}${showTo&&to?` → @${esc(to.u)}`:''} · ${ic('clock')}${esc(t.dl)}</div>
   ${stepsHTML(t)}
   <div class="tf"><span class="lockv">${ic(word==='released'?'unlock':'lock')}${xlm(t.amt)} XLM ${word}</span><span class="cid">escrow ${cid(t)}</span></div>
   ${acts?`<div class="ta">${acts}</div>`:''}</div>`;
}
function ev(t,msg){(t.ev=t.ev||[]).push({m:msg,at:Date.now()})}
function releaseTo(t){const pl=pById(t.to);if(pl)pl.earned+=t.amt;const u=S.user;if(u&&u.role==='player'&&u.id===t.to){u.earned+=t.amt;u.wallet.xlm+=t.amt;u.wallet.tx.unshift({t:'Escrow released · '+t.title.slice(0,32),a:t.amt,d:now()});persist()}}
function taskAction(act,id){
  const t=TASKS.find(x=>x.id===id),u=S.user;if(!t||!u)return;
  if(act==='cancel'&&t.status==='pending'){t.status='refunded';u.wallet.xlm+=t.amt;u.wallet.tx.unshift({t:'Escrow refunded · '+t.title.slice(0,32),a:t.amt,d:now()});ev(t,'Cancelled');toast(`${xlm(t.amt)} XLM returned to your wallet`)}
  else if(act==='approve'&&t.status==='proof'){t.status='released';u.tipped+=t.amt;releaseTo(t);ev(t,'Released');fx(`Released ${xlm(t.amt)} XLM`,'unlock');toast(`Escrow released ${xlm(t.amt)} XLM to the player`)}
  else if(act==='report'){toast('Reported to SURGE review (simulated)');return}
  else if(act==='accept'&&t.status==='pending'){t.status='accepted';ev(t,'Accepted');toast('Task accepted. Good luck!')}
  else if(act==='decline'&&t.status==='pending'){t.status='declined';ev(t,'Declined');toast('Task declined. The watcher gets a refund.')}
  else if(act==='proof'&&t.status==='accepted'){t.status='proof';ev(t,'Proof submitted');if(t.from.fake)t.sim={...(t.sim||{}),rel:Date.now()+4500};toast('Proof sent. Waiting for approval.')}
  persist();saveTasks();refreshTasks();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){e.stopPropagation();taskAction(b.dataset.act,b.dataset.id)}},true);
function fx(text,icon,sub){const scr=$('scr');if(!scr)return;scr.querySelectorAll('.lockfx').forEach(x=>x.remove());const d=document.createElement('div');d.className='lockfx';d.innerHTML=`${ic(icon)}<b>${esc(text)}</b>${sub?`<span>${esc(sub)}</span>`:''}`;scr.appendChild(d);setTimeout(()=>d.remove(),2300)}
let curTaskP=null;
function renderTaskList(){const el=$('tkList');if(!el||!curTaskP)return;const list=TASKS.filter(t=>t.to===curTaskP.id).sort((a,b)=>b.at-a.at);
  el.innerHTML=list.length?list.map(t=>taskCard(t,false)).join(''):'<div class="empty">No tasks on this stream yet.</div>';
  const c=$('tcount');if(c)c.textContent=list.filter(t=>!['released','refunded','declined'].includes(t.status)).length||''}
function refreshTasks(){renderTaskList();renderWho();if(S.view==='watcher'&&$('modal').classList.contains('hide'))renderWatcher();else if(S.view==='watcher'){const m=document.querySelector('.mw b');if(m)m.innerHTML=xlm(S.user.wallet.xlm)+' <small>XLM</small>'}
  if(S.view==='player'&&$('modal').classList.contains('hide'))renderPlayer()}
function taskPaneHTML(p){
  const u=S.user,isW=u.role==='watcher';
  return `${isW?`<form class="tkform" id="tkF" novalidate>
   <div style="font-weight:700;display:flex;gap:8px;align-items:center">${ic('send')}Send ${esc(p.n.split(' ')[0])} a task</div>
   <label for="tkT">Task</label><input id="tkT" maxlength="90" placeholder="e.g. Do 20 push-ups at the 5 km mark">
   <div class="r2"><div><label for="tkC">Category</label><select id="tkC">${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div>
   <div><label for="tkD">Deadline</label><select id="tkD"><option>15 minutes</option><option>1 hour</option><option>End of stream</option></select></div></div>
   <label>Reward</label><div class="amts" id="tkAm">${[5,10,25,50].map((a,i)=>`<button type="button" data-a="${a}" class="${i===1?'on':''}">${a}</button>`).join('')}<input id="tkA" type="number" min="1" step="1" inputmode="decimal" value="10" aria-label="Reward in XLM"></div>
   <label class="chk"><input type="checkbox" id="tkS">This task is safe, legal and respectful. I understand ${esc(p.n.split(' ')[0])} can decline it.</label>
   <div class="escrow">${ic('lock')}<span>Your reward is locked in the SURGE escrow contract. It's released to ${esc(p.n.split(' ')[0])} only after you approve the proof, and refunded if they decline.</span></div>
   <div class="tkerr" id="tkE" role="alert"></div>
   <button class="btn p" style="width:100%;margin-top:6px" type="submit" id="tkGo">${ic('lock')}Lock 10 XLM & send task</button>
  </form>`:''}
  <div id="tkList"></div>`;
}
function bindTaskForm(p){
  const f=$('tkF');if(!f)return;const u=S.user,go=()=>$('tkGo').innerHTML=ic('lock')+'Lock '+(+$('tkA').value||0)+' XLM & send task';
  $('tkAm').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;$('tkA').value=b.dataset.a;[...$('tkAm').querySelectorAll('button')].forEach(x=>x.classList.toggle('on',x===b));go()};
  $('tkA').oninput=()=>{[...$('tkAm').querySelectorAll('button')].forEach(x=>x.classList.toggle('on',x.dataset.a===$('tkA').value));go()};
  f.onsubmit=e=>{e.preventDefault();const title=$('tkT').value.trim(),amt=Math.floor(+$('tkA').value),er=$('tkE');
    if(title.length<6){er.innerHTML='Describe the task in a few words.';return}
    if(UNSAFE.test(title)){er.innerHTML=ic('alert')+'This looks unsafe. SURGE blocks dangerous, illegal or harmful tasks.';return}
    if(!(amt>=1)){er.textContent='Reward must be at least 1 XLM.';return}
    if(amt>u.wallet.xlm){er.textContent='Not enough XLM in your wallet. Add funds first.';return}
    if(!$('tkS').checked){er.textContent='Please confirm the task is safe and respectful.';return}
    const t={id:'tk'+Date.now(),from:{u:u.u,n:u.n,h:u.h},to:p.id,title,cat:$('tkC').value,amt,dl:$('tkD').value,status:'pending',at:Date.now(),sim:pById(p.id)?{acc:Date.now()+3000,pr:Date.now()+9000}:null};
    ev(t,'Locked');TASKS.unshift(t);u.wallet.xlm-=amt;u.wallet.tx.unshift({t:'Locked in escrow · '+title.slice(0,32),a:-amt,d:now()});persist();saveTasks();
    fx(`${xlm(amt)} XLM locked`,'lock','Escrow '+cid(t)+' · waiting for '+p.n.split(' ')[0]);
    f.reset();$('tkA').value=10;[...$('tkAm').querySelectorAll('button')].forEach(x=>x.classList.toggle('on',x.dataset.a==='10'));go();er.textContent='';
    renderTaskList();renderWho();toast('Task sent. Funds locked in escrow.')};
}
// simulated player responses (demo players) and watcher approvals (demo watchers)
setInterval(()=>{let ch=false;const n=Date.now(),u=S.user;
  for(const t of TASKS){if(!t.sim)continue;const pl=pById(t.to),nm=(pl?.n||'Player').split(' ')[0];
    if(t.status==='pending'&&t.sim.acc&&n>=t.sim.acc){t.status='accepted';ev(t,'Accepted');ch=true;if(u&&t.from.u===u.u)toast(`${nm} accepted your task`)}
    else if(t.status==='accepted'&&t.sim.pr&&n>=t.sim.pr){t.status='proof';ev(t,'Proof submitted');ch=true;if(u&&t.from.u===u.u){toast(`${nm} submitted proof. Review it to release the funds.`);fx('Proof submitted','proof',nm+' finished: '+t.title.slice(0,40))}}
    else if(t.status==='proof'&&t.sim.rel&&n>=t.sim.rel){t.status='released';ev(t,'Released');releaseTo(t);ch=true;if(u&&u.id===t.to)toast(`@${t.from.u} approved. ${xlm(t.amt)} XLM released to your wallet`)}}
  if(ch){saveTasks();refreshTasks()}},1000);

/* home ticker */
{const items=[['ana.watches','kai.runs',5],['nightowl','amara.k',10],['deniz','sofia.paints',25],['tomas','kofi.cleans',5],['yuki','lena.rides',1],['bea','ravi.plants',10],['ana.watches','jae.codes',5],['nightowl','mei.eats',25]];
 const one=items.map(([a,b,x])=>`<span>${ic('coin')}<b>@${a}</b> tipped <b>@${b}</b> <i>+${x} XLM</i></span>`).join('');
 $('tickRow').innerHTML=one+one; $('liveCount').textContent=P.filter(p=>p.live).length+' players live right now';}

/* ---------------- accounts ---------------- */
function mkUser(role,u,n,c){
  const h=hashStr(u)%6;
  const base={role,u,n:n||u,c:c||'',h,wallet:{xlm:role==='watcher'?250:0,addr:addr(u),tx:[{t:'Wallet created on Stellar testnet',a:0,d:now()}]}};
  if(role==='watcher'){base.wallet.tx.unshift({t:'Welcome bonus',a:250,d:now()});Object.assign(base,{tipped:0,likes:0,cms:0})}
  else Object.assign(base,{id:'me_'+u,earned:0,fol:0,live:null});
  return base;
}
function demoUser(role,src){
  const u=mkUser(role,src.u,src.n,src.c);u.h=src.h;
  if(role==='player'){u.id=src.id;u.earned=src.earned;u.fol=src.fol;u.live=src.live;u.wallet.xlm=src.earned*.42;u.wallet.tx=[{t:'Tip from ana.watches',a:5,d:'Today, 09:12'},{t:'Mission reward · Park cleanup',a:25,d:'Yesterday, 18:40'},{t:'Withdraw to GCash via anchor',a:-300,d:'Dec 20, 14:05'},{t:'Mission reward · Stair climb',a:40,d:'Dec 18, 08:30'}]}
  else{Object.assign(u,{tipped:src.tipped,likes:src.likes,cms:src.cms});u.wallet.xlm=180;u.wallet.tx=[{t:'Tip to kai.runs',a:-5,d:'Today, 07:20'},{t:'Deposit from Freighter',a:200,d:'Dec 21, 10:02'},{t:'Tip to amara.k',a:-10,d:'Dec 19, 21:15'}]}
  return u;
}

/* ---------------- views ---------------- */
function show(view){
  S.view=view;
  ['vHome','vAuth','vPlayer','vWatcher'].forEach(id=>$(id).classList.add('hide'));
  $({home:'vHome',auth:'vAuth',player:'vPlayer',watcher:'vWatcher'}[view]).classList.remove('hide');
  renderWho();window.scrollTo(0,0);
}
function renderWho(){
  const u=S.user;
  $('who').innerHTML=u?`<span class="pill rolep">${u.role==='player'?ic('video'):ic('eye')}${u.role==='player'?'Player':'Watcher'}</span><span class="pill" title="Wallet balance">${ic('wallet')}<b>${xlm(u.wallet.xlm)}</b> XLM</span><span class="me">${avatar(u.h,32,u.n)}<span>@${esc(u.u)}</span></span><button class="btn g sm" id="logout">Log out</button>`:'';
  if(u)$('logout').onclick=()=>{S.user=null;S.role=null;show('home');toast('Logged out')};
}

/* auth */
function openAuth(role){
  S.role=role;
  $('authRole').innerHTML=(role==='player'?ic('video'):ic('eye'))+(role==='player'?'Player account':'Watcher account');
  $('demoList').innerHTML=(role==='player'?P.slice(0,3):W.slice(0,3)).map(x=>`<button type="button" data-demo="${x.id}">${avatar(x.h,30,x.n)}@${esc(x.u)}</button>`).join('');
  const pl=role==='player';
  $('authAside').innerHTML=`${scene(pl?'run':'city',pl?0:2,'bg')}<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,5,11,.1),rgba(3,5,11,.85))"></div>
    <div class="q">${pl?'Every mission you finish pays you, wherever you are.':'Back the players you believe in, live.'}</div>
    <div class="s">${pl?'Stream it, prove it, get tipped and rewarded in XLM.':'Watch, react and tip in XLM straight from your wallet.'}</div>
    <div class="mini"><span class="pill">${ic(pl?'coin':'live')}${pl?'Instant XLM payouts':P.filter(p=>p.live).length+' live now'}</span><span class="pill">${ic('shield')}Safe missions only</span></div>`;
  setTab('login');$('authErr').textContent='';$('fPass').value='';show('auth');
}
function setTab(t){
  S.tab=t;$('tabLogin').classList.toggle('on',t==='login');$('tabReg').classList.toggle('on',t==='reg');$('tabs').classList.toggle('reg',t==='reg');
  $('regOnly').classList.toggle('hide',t!=='reg');$('authTitle').textContent=t==='reg'?'Create your account':'Welcome back';
  $('authSubmit').textContent=t==='reg'?'Create account':'Log in';$('fPass').autocomplete=t==='reg'?'new-password':'current-password';$('authErr').textContent='';
}
function enter(u){S.user=u;if(u.photo)PHOTO[u.n]=u.photo;$('fPass').value='';if(u.role==='player'){renderPlayer();show('player')}else{S.wtab='live';renderWatcher();show('watcher')}toast('Signed in as @'+u.u)}
$('authForm').addEventListener('submit',e=>{
  e.preventDefault();
  const u=$('fUser').value.trim().toLowerCase(),pw=$('fPass').value,role=S.role,err=$('authErr');
  if(!/^[a-z0-9._]{3,20}$/.test(u)){err.textContent='Username: 3–20 letters, numbers, dots or underscores.';return}
  if(pw.length<6){err.textContent='Password must be at least 6 characters.';return}
  const demo=(role==='player'?P:W).find(x=>x.u===u);
  if(S.tab==='reg'){
    if(accts[role][u]||demo){err.textContent='That username is taken.';return}
    const n=$('fName').value.trim();if(!n){err.textContent='Add a display name.';return}
    const nu=mkUser(role,u,n,$('fCity').value.trim());accts[role][u]=nu;save();enter(nu);
  }else{
    if(accts[role][u])return enter(accts[role][u]);
    if(demo)return enter(demoUser(role,demo));
    err.textContent='No '+role+' account with that username. Register instead?';
  }
});
$('tabLogin').onclick=()=>setTab('login');$('tabReg').onclick=()=>setTab('reg');
$('backBtn').onclick=()=>show('home');
$('demoList').addEventListener('click',e=>{const b=e.target.closest('[data-demo]');if(!b)return;const src=(S.role==='player'?P:W).find(x=>x.id===b.dataset.demo);enter(demoUser(S.role,src))});
document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>openAuth(b.dataset.role));
$('homeBtn').onclick=()=>{if(S.user){S.user.role==='player'?show('player'):show('watcher')}else show('home')};

/* wallet (shared) */
const txRow=t=>`<div class="tx"><span class="ti ${t.a>0?'in':''}">${ic(t.a>0?'down':t.a<0?'up':'wallet')}</span><div>${esc(t.t)}<div class="d">${esc(t.d)}</div></div><div class="a ${t.a>0?'in':''}">${t.a>0?'+':''}${t.a?xlm(t.a):'—'}</div></div>`;
function walletHTML(u){
  return `<div class="card panel"><div class="phead"><h2>Wallet</h2><span class="pill">${ic('shield')}Stellar testnet</span></div>
  <div class="wcard"><div class="r1"><span>SURGE wallet</span><span class="chip"></span></div>
   <div><div class="bal" id="wBal">${xlm(u.wallet.xlm)} <small>XLM</small></div><div class="fiat" id="wFiat">≈ ₱${xlm(u.wallet.xlm*6.2)} · sample rate</div></div>
   <div class="r3"><span class="addr">${short(u.wallet.addr)}</span><span>${esc(u.n)}</span></div></div>
  <div class="wacts"><button id="wRecv"><span class="ci">${ic('down')}</span>Receive</button><button id="wSend"><span class="ci">${ic('up')}</span>${u.role==='player'?'Withdraw':'Add funds'}</button><button id="wCopy"><span class="ci">${ic('copy')}</span>Copy address</button></div>
  <div id="wInline"></div>
  <div class="txs"><div class="txh">Recent activity</div><div id="wTx">${u.wallet.tx.slice(0,5).map(txRow).join('')}</div></div></div>`;
}
function bindWallet(u){
  $('wCopy').onclick=async()=>{try{await navigator.clipboard.writeText(u.wallet.addr);toast('Address copied')}catch(e){toast('Copy not allowed here')}};
  $('wRecv').onclick=()=>{$('wInline').innerHTML=`<div class="inline"><b>Your Stellar address</b><div style="font-family:ui-monospace,monospace;font-size:13px;color:var(--soft);word-break:break-all;margin-top:8px">${u.wallet.addr}</div><div style="font-size:13px;color:var(--mut);margin-top:8px">Send XLM from any Stellar wallet (e.g. Freighter) to this address.</div></div>`};
  $('wSend').onclick=()=>{
    const pl=u.role==='player';
    $('wInline').innerHTML=`<form class="inline" id="wForm"><b>${pl?'Withdraw to local money':'Add funds'}</b>${pl?'<label for="wTo">Cash out to</label><select id="wTo"><option>GCash (via Stellar anchor)</option><option>Bank account (via Stellar anchor)</option><option>Another Stellar wallet</option></select>':''}<label for="wAmt">Amount (XLM)</label><input id="wAmt" type="number" min="1" step="1" inputmode="decimal" placeholder="50"><div class="row"><button class="btn p sm" type="submit">${pl?'Withdraw':'Add'}</button><button class="btn g sm" type="button" id="wCancel">Cancel</button></div><div class="note" id="wNote"></div></form>`;
    $('wCancel').onclick=()=>$('wInline').innerHTML='';
    $('wForm').onsubmit=e=>{e.preventDefault();const a=+$('wAmt').value;
      if(!(a>0)){$('wNote').textContent='Enter an amount.';return}
      if(pl&&a>u.wallet.xlm){$('wNote').textContent='Not enough XLM.';return}
      u.wallet.xlm+=pl?-a:a;u.wallet.tx.unshift({t:pl?'Withdraw · '+$('wTo').value.split(' (')[0]:'Deposit from Freighter',a:pl?-a:a,d:now()});
      persist();$('wInline').innerHTML='';$('wBal').innerHTML=xlm(u.wallet.xlm)+' <small>XLM</small>';$('wFiat').textContent='≈ ₱'+xlm(u.wallet.xlm*6.2)+' · sample rate';$('wTx').innerHTML=u.wallet.tx.slice(0,5).map(txRow).join('');renderWho();toast(pl?'Withdrawal started (simulated)':'Funds added (simulated)')};
  };
}
const persist=()=>{const u=S.user;if(u&&accts[u.role][u.u]){accts[u.role][u.u]=u;save()}};

function bannerHTML(u,actions,meta){
  return `<div class="banner"><div class="cover">${cover(u.h)}</div><div class="body"><span class="ring ${u.live?'live':''}">${avatar(u.h,96,u.n)}</span><div><h1>${esc(u.n)}</h1><div class="meta">${meta}</div></div><div class="act">${actions}</div></div></div>`;
}
function statCard(label,val,icon,c1,c2,seed,delta){
  return `<div class="card stat" style="--c1:${c1};--c2:${c2}"><div class="h"><span class="ic">${ic(icon)}</span>${delta?`<span class="dl">${ic('trend')}${delta}</span>`:''}</div><div class="l">${label}</div><div class="v">${val}</div>${delta||seed.endsWith('*')?spark(seed,c2):''}</div>`;
}

/* ---------------- player dashboard ---------------- */
function renderPlayer(){
  const u=S.user,mine=V.filter(v=>v.p===u.id),st=playerStats(u);
  const rank=[...P.filter(p=>p.id!==u.id),u].sort((a,b)=>b.earned-a.earned).findIndex(p=>p===u)+1;
  const recent=mine.flatMap(v=>v.cms.map(c=>({...c,v:v.t}))).slice(0,5);
  $('playerRoot').innerHTML=
  bannerHTML(u,`<button class="btn ${u.live?'g':'p'}" id="goLive">${ic('live')}${u.live?'End live':'Go live'}</button><label class="btn g" style="margin:0;cursor:pointer">${ic('upload')}Upload video<input type="file" accept="video/mp4,video/webm,video/quicktime,video/*" id="up" class="hide"></label><label class="btn g" style="margin:0;cursor:pointer">${ic('camera')}Photo<input type="file" accept="image/*" id="phIn" class="hide"></label>`,
   `<span>@${esc(u.u)}</span>${u.c?`<span>${esc(u.c)}</span>`:''}<span>${ic('users')}${fmt(u.fol)} followers</span><span>${ic('trophy')}Rank #${rank}</span>`)+
  (u.live?`<div class="card panel" style="margin-top:18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;border-color:rgba(255,77,106,.5);background:linear-gradient(90deg,rgba(255,77,106,.14),rgba(10,17,32,.85))"><span class="pill" style="background:var(--live);border-color:var(--live);color:#fff">● LIVE</span><b>${esc(u.live.t)}</b><span style="color:var(--soft);display:inline-flex;gap:6px;align-items:center">${ic('eye')}${fmt(u.live.v)} watching</span></div>`:'')+
  `<div class="stats">
   ${statCard('Videos',st.videos,'video','rgba(46,139,255,.15)','#2E8BFF',u.u+'v',st.videos?'+1':'')}
   ${statCard('Likes',fmt(st.likes),'heart','rgba(255,77,106,.14)','#FF6F8A',u.u+'l',st.likes?'+12%':'')}
   ${statCard('Comments',fmt(st.cms),'chat','rgba(139,123,255,.16)','#8B7BFF',u.u+'c',st.cms?'+8%':'')}
   ${statCard('Total earned',xlm(u.earned)+' <span style="font-size:.5em;color:var(--cyan)">XLM</span>','coin','rgba(111,227,255,.14)','#6FE3FF',u.u+'e',u.earned?'+45 today':'')}
  </div>
  <div class="grid2">
   <div>
    ${(()=>{const req=TASKS.filter(t=>t.to===u.id).sort((a,b)=>b.at-a.at),np=req.filter(t=>t.status==='pending').length;
      return `<div class="card panel" style="margin-bottom:18px"><div class="phead"><h2>Task requests${np?`<span class="badge-n">${np}</span>`:''}</h2><span class="c">${ic('lock')} Rewards are locked in escrow</span></div>
      ${req.length?`<div class="tgrid">${req.map(t=>taskCard(t,false)).join('')}</div>`:`<div class="empty">When watchers send you tasks during a live, they'll show up here with the reward already locked.</div>`}</div>`})()}
    <div class="card panel"><div class="phead"><h2>My videos</h2><span class="c">${mine.length} total</span></div>
     ${mine.length?`<div class="vids">${mine.map(v=>vidCard(v,false)).join('')}</div>`:`<div class="empty">No videos yet. Upload your first mission proof or go live.</div>`}</div>
    <div class="card panel" style="margin-top:18px"><div class="phead"><h2>Latest comments</h2></div>
     ${recent.length?recent.map(c=>`<div class="cm">${avatar(c.h,38,c.n)}<div><b>@${esc(c.by)}</b> ${esc(c.t)}<div class="on">on “${esc(c.v)}” · ${esc(c.ago)} ago</div></div></div>`).join(''):`<div class="empty">Comments on your videos will show here.</div>`}</div>
   </div>
   <div>${walletHTML(u)}</div>
  </div>`;
  bindWallet(u);bindVids($('playerRoot'));
  $('goLive').onclick=()=>{if(u.live){u.live=null;toast('Stream ended')}else{u.live={t:'Live mission with '+u.n.split(' ')[0],v:1};toast('You are live (simulated)')}persist();renderPlayer()};
  bindPhoto('phIn');
  $('up').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,60)||'New mission video';
    toast('Processing video…');const {url,thumb,len}=await probeVideo(f);
    const rec={id:'up'+Date.now(),at:Date.now(),p:u.id,owner:{id:u.id,u:u.u,n:u.n,c:u.c,h:u.h},t,len,thumb,blob:f};
    const v={...fromRec({...rec,blob:f}),src:url};V.unshift(v);const ok=await DB.put(rec);
    toast(ok?'Uploaded: '+t:'Uploaded for this visit only (browser storage unavailable)');renderPlayer()};
}

/* ---------------- watcher dashboard ---------------- */
const TABS=[['live','Live now','live'],['tasks','My tasks','tasks'],['videos','Videos','grid'],['players','Top players','trophy'],['watchers','Top watchers','users'],['search','Search','search'],['wallet','Wallet','wallet']];
const medal=['#FFD36E','#D8E2F5','#E9A877'];
function renderWatcher(){
  const u=S.user,liveP=P.filter(p=>p.live).sort((a,b)=>b.live.v-a.live.v);
  $('watcherRoot').innerHTML=`<div class="wlay">
   <aside class="card side" aria-label="Watcher sections">
    <div class="sh">${avatar(u.h,44,u.n)}<div><b>${esc(u.n)}</b><span>@${esc(u.u)}</span><label class="phbtn">${ic('camera')}Change photo<input type="file" accept="image/*" id="phIn" class="hide"></label></div></div>
    ${TABS.map(([k,l,i])=>`<button class="nav ${S.wtab===k?'on':''}" data-tab="${k}">${ic(i)}${l}${k==='live'?`<span class="n">${liveP.length}</span>`:''}${k==='tasks'&&TASKS.some(t=>t.from.u===u.u&&t.status==='proof')?`<span class="n" style="background:var(--cyan);color:#04121C">${TASKS.filter(t=>t.from.u===u.u&&t.status==='proof').length}</span>`:''}</button>`).join('')}
    <div class="mw"><span>Wallet balance</span><b>${xlm(u.wallet.xlm)} <small>XLM</small></b><span>${xlm(u.tipped)} XLM tipped so far</span></div>
   </aside>
   <section id="wBody"></section></div>`;
  $('watcherRoot').querySelector('.side').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;S.wtab=b.dataset.tab;renderWatcher();window.scrollTo({top:0,behavior:'smooth'})};
  bindPhoto('phIn');
  const body=$('wBody');
  if(S.wtab==='live'){
    const f=liveP[0];
    body.innerHTML=`<div class="whead"><div><h2>Live now</h2><p>${liveP.length} players are on a mission right now.</p></div></div>
      <button class="feat" data-live="${f.id}">${scene(V.find(v=>v.p===f.id).s,f.h)}<span class="lv"><i></i>LIVE · ${fmt(f.live.v)} watching</span><span class="ov"><h3>${esc(f.live.t)}</h3><span class="by">${avatar(f.h,36,f.n)}${esc(f.n)} · ${esc(f.c)}</span><span class="btn p">${ic('play')}Watch & send a task</span></span></button>
      <div class="sec"><h3>${ic('live')}Also live</h3><div class="rowscroll">${liveP.slice(1).map(liveCard).join('')}</div></div>
      <div class="sec"><h3 style="color:var(--ink)">Recent mission videos</h3><div class="vids">${V.slice(0,8).map(v=>vidCard(v)).join('')}</div></div>`;
  }else if(S.wtab==='videos'){
    body.innerHTML=`<div class="whead"><div><h2>All videos</h2><p>Mission proofs from every player, most watched first.</p></div></div><div class="vids">${[...V].sort((a,b)=>b.views-a.views).map(v=>vidCard(v)).join('')}</div>`;
  }else if(S.wtab==='players'){
    const k=S.lbSort,list=[...P].map(p=>({p,st:playerStats(p)})).sort((a,b)=>(k==='earned'?b.p.earned-a.p.earned:b.st.likes-a.st.likes)),val=x=>k==='earned'?x.p.earned:x.st.likes,mx=val(list[0]);
    const pod=i=>{const x=list[i];if(!x)return'';return `<button class="pod r${i+1}" data-prof="${x.p.id}"><span class="md" style="background:${medal[i]}">${i+1}</span><span class="ring ${x.p.live?'live':''}">${avatar(x.p.h,i?64:84,x.p.n)}</span><span class="nm">${esc(x.p.n)}</span><span class="sub">@${esc(x.p.u)}</span><span class="sc">${k==='earned'?xlm(val(x)):fmt(val(x))}<small>${k==='earned'?'XLM earned':'likes'}</small></span></button>`};
    body.innerHTML=`<div class="whead"><div><h2>Top players</h2><p>Who's earning and getting the most love this season.</p></div><div class="seg" id="lbSeg"><button data-k="earned" class="${k==='earned'?'on':''}">By earnings</button><button data-k="likes" class="${k==='likes'?'on':''}">By likes</button></div></div>
    <div class="podium">${pod(1)}${pod(0)}${pod(2)}</div>
    <div class="lb">${list.slice(3).map((x,j)=>`<button class="lbr" data-prof="${x.p.id}"><span class="rk">${j+4}</span>${avatar(x.p.h,44,x.p.n)}<div><div class="nm">${esc(x.p.n)}${x.p.live?'<span class="lvtag">● live</span>':''}</div><div class="sub">@${esc(x.p.u)} · ${esc(x.p.c)} · ${x.st.videos} videos</div><div class="bar"><i style="width:${(val(x)/mx*100).toFixed(1)}%"></i></div></div><div class="sc">${k==='earned'?xlm(val(x)):fmt(val(x))}<small>${k==='earned'?'XLM earned':'likes'}</small></div></button>`).join('')}</div>`;
    $('lbSeg').onclick=e=>{const b=e.target.closest('[data-k]');if(b){S.lbSort=b.dataset.k;renderWatcher()}};
  }else if(S.wtab==='watchers'){
    const list=[...W.filter(w=>w.u!==u.u),u].sort((a,b)=>b.tipped-a.tipped),mx=list[0].tipped||1;
    const pod=i=>{const w=list[i];if(!w)return'';return `<div class="pod r${i+1}"><span class="md" style="background:${medal[i]}">${i+1}</span><span class="ring">${avatar(w.h,i?64:84,w.n)}</span><span class="nm">${esc(w.n)}${w===u?' (you)':''}</span><span class="sub">@${esc(w.u)}</span><span class="sc">${xlm(w.tipped)}<small>XLM tipped</small></span></div>`};
    body.innerHTML=`<div class="whead"><div><h2>Top watchers</h2><p>The biggest supporters, ranked by XLM tipped.</p></div></div>
    <div class="podium">${pod(1)}${pod(0)}${pod(2)}</div>
    <div class="lb">${list.slice(3).map((w,j)=>`<div class="lbr" ${w===u?'style="border-color:var(--blue)"':''}><span class="rk">${j+4}</span>${avatar(w.h,44,w.n)}<div><div class="nm">${esc(w.n)}${w===u?' (you)':''}</div><div class="sub">@${esc(w.u)}${w.c?' · '+esc(w.c):''} · ${fmt(w.likes)} likes · ${fmt(w.cms)} comments</div><div class="bar"><i style="width:${(w.tipped/mx*100).toFixed(1)}%"></i></div></div><div class="sc">${xlm(w.tipped)}<small>XLM tipped</small></div></div>`).join('')}</div>`;
  }else if(S.wtab==='tasks'){
    const mine=TASKS.filter(t=>t.from.u===u.u).sort((a,b)=>b.at-a.at),sum=st=>mine.filter(t=>st.includes(t.status)).reduce((a,t)=>a+t.amt,0);
    body.innerHTML=`<div class="whead"><div><h2>My tasks</h2><p>Tasks you sent to players during live streams. Rewards stay locked until you approve the proof.</p></div></div>
    <div class="tsum"><div class="card"><div class="l">${ic('lock')}Locked in escrow</div><div class="v">${xlm(sum(['pending','accepted','proof']))} <small style="font-size:14px;color:var(--gold)">XLM</small></div></div><div class="card"><div class="l">${ic('unlock')}Released to players</div><div class="v">${xlm(sum(['released']))} <small style="font-size:14px;color:var(--ok)">XLM</small></div></div><div class="card"><div class="l">${ic('proof')}Waiting for your approval</div><div class="v">${mine.filter(t=>t.status==='proof').length}</div></div></div>
    ${mine.length?`<div class="tgrid">${mine.map(t=>taskCard(t,true)).join('')}</div>`:`<div class="empty">You haven't sent any tasks yet. Open a live stream, go to the Tasks tab and send one.<div style="margin-top:14px"><button class="btn p" data-tab-go="live">${ic('live')}Browse live streams</button></div></div>`}`;
    const g=body.querySelector('[data-tab-go]');if(g)g.onclick=e=>{e.stopPropagation();S.wtab='live';renderWatcher()};
  }else if(S.wtab==='search'){
    body.innerHTML=`<div class="whead"><div><h2>Search</h2><p>Find any player or watcher by name, username or city.</p></div></div><div class="srch"><div class="sbox">${ic('search')}<input id="q" type="search" placeholder="Name, @username or city" value="${esc(S.q)}" aria-label="Search"></div><div class="seg" id="qSeg"><button data-t="player" class="${S.qt==='player'?'on':''}">Players</button><button data-t="watcher" class="${S.qt==='watcher'?'on':''}">Watchers</button></div></div><div class="lb" id="qRes" style="margin-top:16px"></div>`;
    const run=()=>{const q=S.q.toLowerCase().replace(/^@/,''),src=S.qt==='player'?P:W;
      const r=src.filter(x=>!q||[x.n,x.u,x.c].some(s=>s.toLowerCase().includes(q)));
      $('qRes').innerHTML=r.length?r.map(x=>S.qt==='player'?`<button class="lbr" data-prof="${x.id}" style="grid-template-columns:auto minmax(0,1fr) auto"><span class="ring ${x.live?'live':''}">${avatar(x.h,44,x.n)}</span><div><div class="nm">${esc(x.n)}${x.live?'<span class="lvtag">● live</span>':''}</div><div class="sub">@${esc(x.u)} · ${esc(x.c)} · ${fmt(x.fol)} followers</div></div><div class="sc">${xlm(x.earned)}<small>XLM earned</small></div></button>`:`<div class="lbr" style="grid-template-columns:auto minmax(0,1fr) auto">${avatar(x.h,44,x.n)}<div><div class="nm">${esc(x.n)}</div><div class="sub">@${esc(x.u)} · ${esc(x.c)}</div></div><div class="sc">${xlm(x.tipped)}<small>XLM tipped</small></div></div>`).join(''):`<div class="empty">No ${S.qt}s match “${esc(S.q)}”.</div>`};
    $('q').oninput=e=>{S.q=e.target.value;run()};
    $('qSeg').onclick=e=>{const b=e.target.closest('[data-t]');if(b){S.qt=b.dataset.t;[...$('qSeg').children].forEach(x=>x.classList.toggle('on',x===b));run()}};
    run();
  }else{
    body.innerHTML=`<div class="whead"><div><h2>Wallet</h2><p>Your XLM for tipping players.</p></div></div><div class="grid2" style="margin-top:0">${walletHTML(u)}<div class="card panel"><h2 style="margin-bottom:10px">How tipping works</h2><p style="color:var(--soft);margin:0">Open any live stream or video and pick a tip amount. The XLM moves from your wallet to the player's wallet on Stellar, and players can cash out to local money through a Stellar anchor.</p></div></div>`;
    bindWallet(u);
  }
  bindVids(body);
}

/* ---------------- shared: open videos / profiles ---------------- */
function bindVids(root){
  root.onclick=e=>{const v=e.target.closest('[data-v]'),l=e.target.closest('[data-live]'),pr=e.target.closest('[data-prof]');
    if(v)openVideo(V.find(x=>x.id===v.dataset.v));else if(l)openLive(pById(l.dataset.live)||S.user);else if(pr)openProfile(pById(pr.dataset.prof))};
}
let timer;
function closeModal(){curTaskP=null;$('mbox').querySelectorAll('video').forEach(x=>x.pause());$('modal').classList.add('hide');clearInterval(timer);if(S.user){S.user.role==='watcher'?renderWatcher():renderPlayer();renderWho()}}
$('modal').onclick=e=>{if(e.target.id==='modal')closeModal()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').classList.contains('hide'))closeModal()});

function openLive(p){
  const v=V.find(x=>x.p===p.id)||{id:'live',p:p.id,t:p.live.t,s:'city',likes:0,views:0,cms:[]};
  openVideo({...v,t:p.live.t,live:true,views:p.live.v},p);
}
function floatHeart(){const box=$('hearts');if(!box)return;const s=document.createElement('span');s.style.setProperty('--x',(Math.random()*50-25).toFixed(0)+'px');s.innerHTML='<svg viewBox="0 0 24 24"><use href="#i-heart"/></svg>';box.appendChild(s);setTimeout(()=>s.remove(),1900)}
function openVideo(v,pOverride){
  const p=pOverride||pById(v.p)||v.owner||S.user,u=S.user,isW=u.role==='watcher',liked={on:false};
  const real=V.find(x=>x.id===v.id)||v;
  $('mbox').innerHTML=`<button class="mclose" id="mx" aria-label="Close">×</button><div class="vgrid">
   <div class="screen" id="scr">${v.src?`<video class="sc" src="${esc(v.src)}" controls playsinline autoplay></video>`:scene(v.s,p.h,'sc')}<div class="scap">${v.live?`<span class="pill" style="background:var(--live);border-color:var(--live);color:#fff">● LIVE · ${fmt(v.views)}</span>`:`<span class="pill">${esc(v.m||'Mission')}</span>`}</div><div class="hearts" id="hearts"></div>${v.src?'':'<div class="prog"><i id="pg"></i></div>'}</div>
   <div class="vside"><h3>${esc(v.t)}</h3>
    <button class="by" id="byP"><span class="ring ${p.live?'live':''}">${avatar(p.h,42,p.n)}</span><div><b>${esc(p.n)}</b><br><span>@${esc(p.u)} · ${esc(p.c||'')}</span></div></button>
    <div class="react"><button class="btn g sm" id="like">${ic('heart')}<span id="lc">${fmt(real.likes)}</span></button><span class="pill">${ic('eye')}${fmt(v.views)} ${v.live?'watching':'views'}</span></div>
    ${isW?`<div class="tipbox"><div class="h">Tip ${esc(p.n.split(' ')[0])}<span id="tipNote">Wallet: ${xlm(u.wallet.xlm)} XLM</span></div><div class="tips">${[1,5,10,25].map(a=>`<button data-tip="${a}">${a}<small>XLM</small></button>`).join('')}</div></div>`:`<div class="note">You're viewing as a player.</div>`}
    ${v.live?`<div class="seg vtabs" id="vtabs"><button type="button" data-pn="chat" class="on">${ic('chat')}Chat</button><button type="button" data-pn="tasks">${ic('tasks')}Tasks<span class="tc" id="tcount"></span></button></div>`:''}
    <div class="pane" id="paneChat"><div class="cms" id="cms">${(real.cms||[]).map(cmHTML).join('')||'<div class="note">No comments yet.</div>'}</div>
    <form class="cform" id="cf"><input id="ct" placeholder="Add a comment" aria-label="Comment" maxlength="200"><button class="btn p sm" type="submit">Post</button></form></div>
    ${v.live?`<div class="pane hide" id="paneTasks">${taskPaneHTML(p)}</div>`:''}
   </div></div>`;
  curTaskP=v.live?p:null;
  if(v.live){renderTaskList();bindTaskForm(p);$('vtabs').onclick=e=>{const b=e.target.closest('[data-pn]');if(!b)return;[...$('vtabs').children].forEach(x=>x.classList.toggle('on',x===b));$('paneChat').classList.toggle('hide',b.dataset.pn!=='chat');$('paneTasks').classList.toggle('hide',b.dataset.pn!=='tasks')};if(pOverride&&pOverride._tasks)$('vtabs').children[1].click()}
  $('modal').classList.remove('hide');$('mx').onclick=closeModal;
  $('byP').onclick=()=>{if(pById(p.id))openProfile(p)};
  const vid=$('scr').querySelector('video');if(vid)vid.play?.().catch(()=>{});
  let t=0,k=0;clearInterval(timer);timer=setInterval(()=>{t=(t+.6)%100;if($('pg'))$('pg').style.width=(v.live?100:t)+'%';if(v.live&&++k%7===0)floatHeart()},120);
  $('like').onclick=()=>{liked.on=!liked.on;real.likes+=liked.on?1:-1;$('lc').textContent=fmt(real.likes);$('like').classList.toggle('on',liked.on);if(liked.on)for(let i=0;i<5;i++)setTimeout(floatHeart,i*90);if(isW){u.likes+=liked.on?1:-1;persist()}};
  $('cf').onsubmit=e=>{e.preventDefault();const tx=$('ct').value.trim();if(!tx)return;const c={by:u.u,n:u.n,h:u.h,t:tx,ago:'now'};(real.cms=real.cms||[]).unshift(c);if(isW)u.cms++;persist();$('ct').value='';$('cms').innerHTML=real.cms.map(cmHTML).join('')};
  if(isW)$('mbox').querySelector('.tips').onclick=e=>{const b=e.target.closest('[data-tip]');if(!b)return;const a=+b.dataset.tip;
    if(a>u.wallet.xlm){$('tipNote').textContent='Not enough XLM. Add funds first.';return}
    u.wallet.xlm-=a;u.tipped+=a;p.earned+=a;u.wallet.tx.unshift({t:'Tip to '+p.u,a:-a,d:now()});persist();
    const bu=document.createElement('div');bu.className='burst';bu.textContent='+'+a+' XLM';$('scr').appendChild(bu);setTimeout(()=>bu.remove(),1500);
    $('tipNote').textContent=`Wallet: ${xlm(u.wallet.xlm)} XLM`;renderWho();toast(`Tipped ${a} XLM to @${p.u}`)};
}
const cmHTML=c=>`<div class="cm">${avatar(c.h,34,c.n)}<div><b>@${esc(c.by)}</b> ${esc(c.t)}<div class="on">${esc(c.ago)}${c.ago==='now'?'':' ago'}</div></div></div>`;
function openProfile(p){
  const st=playerStats(p),vs=V.filter(v=>v.p===p.id);
  $('mbox').innerHTML=`<button class="mclose" id="mx" aria-label="Close">×</button><div class="ppage">
   ${bannerHTML(p,p.live?`<button class="btn p" data-live="${p.id}">${ic('play')}Watch live</button>`:'',`<span>@${esc(p.u)}</span><span>${esc(p.c)}</span><span>${ic('users')}${fmt(p.fol)} followers</span>`).replace('class="banner"','class="banner" style="border:0;border-radius:0"')}
   <div class="in"><div class="stats">
    ${statCard('Videos',st.videos,'video','rgba(46,139,255,.15)','#2E8BFF',p.u+'v')}
    ${statCard('Likes',fmt(st.likes),'heart','rgba(255,77,106,.14)','#FF6F8A',p.u+'l')}
    ${statCard('Comments',fmt(st.cms),'chat','rgba(139,123,255,.16)','#8B7BFF',p.u+'c')}
    ${statCard('Earned',xlm(p.earned),'coin','rgba(111,227,255,.14)','#6FE3FF',p.u+'e')}
   </div>
   <h2 style="font-size:24px;margin:24px 0 14px">Videos</h2><div class="vids">${vs.map(v=>vidCard(v,false)).join('')}</div></div></div>`;
  $('modal').classList.remove('hide');$('mx').onclick=closeModal;
  $('mbox').querySelector('.ppage').onclick=e=>{const v=e.target.closest('[data-v]'),l=e.target.closest('[data-live]');if(v)openVideo(V.find(x=>x.id===v.dataset.v));else if(l)openLive(p)};
}

/* keep the session across a page update (no passwords are ever stored) */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({view:S.view,role:S.role,wtab:S.wtab,user:S.user}));
const boot=d=>{if(!d||!d.user){if(d&&d.view==='auth'&&d.role)openAuth(d.role);return}S.user=d.user;S.wtab=d.wtab||'live';if(d.user.role==='player'){renderPlayer();show('player')}else{renderWatcher();show('watcher')}};
hot?.ready?hot.ready(boot):boot(hot?.data);
}
