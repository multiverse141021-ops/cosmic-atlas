"use strict";
const $=id=>document.getElementById(id);
const groups=[
 ["별자리","✦",["오리온자리","카시오페이아자리","큰곰자리","작은곰자리","백조자리","거문고자리","전갈자리","사자자리","쌍둥이자리","페가수스자리","황소자리","안드로메다자리","처녀자리","독수리자리"]],
 ["달","◐",["초승달","상현달","차오르는 달","보름달","기우는 달","하현달","그믐달"]],
 ["행성","◎",["수성","금성","화성","목성","토성","천왕성","해왕성"]],
 ["성운","✺",["오리온 대성운 M42","고리 성운 M57","석호 성운 M8","게 성운 M1","독수리 성운 M16","삼렬 성운 M20"]],
 ["은하","◉",["안드로메다은하 M31","삼각형은하 M33","소용돌이은하 M51","솜브레로은하 M104"]],
 ["성단","⁙",["플레이아데스성단 M45","헤르쿨레스 구상성단 M13","프레세페성단 M44","이중성단 NGC 869/884"]]
];
const objects=groups.flatMap(([group,icon,names],g)=>names.map((name,i)=>({id:g+"-"+i,group,icon,name})));
const objectById=id=>objects.find(o=>o.id===id);
let records=[],db=null,photo="",category="전체",page="home",imageToken=0,writing=false;
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
const distinct=()=>new Set(records.map(r=>r.objectId));
const dateToday=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
function showPage(p){
 page=p;document.querySelectorAll(".page").forEach(s=>s.hidden=s.id!==p);
 document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("active",b.dataset.page===p));
 if(p==="home"||p==="atlas"||p==="profile") render();
 window.scrollTo(0,0);
}
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
function openDB(){return new Promise((resolve,reject)=>{
 const req=indexedDB.open("universe-lab-alpha03",1);
 req.onupgradeneeded=()=>req.result.createObjectStore("data");
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
})}
function getRecords(){return new Promise((resolve,reject)=>{
 const req=db.transaction("data").objectStore("data").get("observations");
 req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);
})}
function persist(next){return new Promise((resolve,reject)=>{
 if(!db){$("storageNotice").hidden=false;resolve();return}
 const tx=db.transaction("data","readwrite");tx.objectStore("data").put(next,"observations");
 tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("저장 실패"));
})}
function recordTile(r,deletable=false){
 const o=objectById(r.objectId),tile=make("article","tile found");
 const img=make("img");img.src=r.photo;img.alt=o.name+" 관측 사진";img.loading="lazy";tile.append(img,make("h3","",o.name),make("small","",r.date+(r.place?" · "+r.place:"")));
 if(r.note)tile.append(make("p","muted",r.note));
 if(deletable){const b=make("button","","기록 삭제");b.onclick=async()=>{
  if(writing||!confirm("이 관측 기록을 삭제할까요?"))return;
  writing=true;try{const next=records.filter(x=>x.id!==r.id);await persist(next);records=next;render()}catch(e){alert("삭제하지 못했습니다.")}finally{writing=false}
 };tile.append(b)}
 return tile;
}
function render(){
 const found=distinct(),n=found.size;
 $("homeCount").textContent=n+" / "+objects.length;$("homeBar").style.width=(n/objects.length*100)+"%";
 $("atlasCount").textContent=n+" / "+objects.length+" 발견";
 $("profileCount").textContent=n;$("photoCount").textContent=records.length;
 $("homeCategories").replaceChildren();
 for(const [g,icon] of groups){
  const matching=objects.filter(o=>o.group===g),b=make("button","tile");
  b.append(make("span","object-icon",icon),make("h3","",g),make("small","",matching.filter(o=>found.has(o.id)).length+" / "+matching.length+" 발견"));
  b.onclick=()=>{category=g;showPage("atlas")};$("homeCategories").append(b);
 }
 const sorted=[...records].reverse();
 $("recent").replaceChildren(...sorted.slice(0,3).map(r=>recordTile(r)));
 $("journal").replaceChildren(...sorted.map(r=>recordTile(r,true)));
 if(!records.length){$("recent").append(make("p","muted","아직 관측 기록이 없어요."));$("journal").append(make("p","muted","첫 천체를 기록해 보세요."))}
 renderAtlas();
}
function renderAtlas(){
 $("filters").replaceChildren();
 for(const name of ["전체",...groups.map(g=>g[0])]){
  const b=make("button",name===category?"active":"",name);b.onclick=()=>{category=name;renderAtlas()};$("filters").append(b);
 }
 const found=distinct(),q=$("search").value.trim().toLowerCase();
 const list=objects.filter(o=>(category==="전체"||o.group===category)&&(!q||o.name.toLowerCase().includes(q))&&(!$("onlyFound").checked||found.has(o.id)));
 $("catalog").replaceChildren();
 for(const o of list){
  const latest=[...records].reverse().find(r=>r.objectId===o.id),tile=make("article","tile"+(latest?" found":""));
  if(latest){const img=make("img");img.src=latest.photo;img.alt=o.name;img.loading="lazy";tile.append(img)}
  else tile.append(make("div","empty-photo",o.icon));
  tile.append(make("small","",o.group),make("h3","",o.name),make("span",latest?"tag":"muted",latest?"발견 완료":"미발견"));
  const b=make("button","",latest?"추가 관측 기록":"관측 사진 등록");b.onclick=()=>{$("objectSelect").value=o.id;showPage("capture")};tile.append(b);$("catalog").append(tile);
 }
 if(!list.length)$("catalog").append(make("p","muted","해당하는 천체가 없어요."));
}
$("search").oninput=renderAtlas;$("onlyFound").onchange=renderAtlas;
$("objectSelect").append(new Option("천체를 선택하세요",""));
for(const [g] of groups){const optgroup=document.createElement("optgroup");optgroup.label=g;objects.filter(o=>o.group===g).forEach(o=>optgroup.append(new Option(o.name,o.id)));$("objectSelect").append(optgroup)}
$("date").value=dateToday();
async function selectPhoto(file){
 if(!file)return;
 const token=++imageToken;photo="";$("saveObservation").disabled=true;$("photoPreview").hidden=true;$("photoHint").hidden=false;$("captureMessage").textContent="사진 준비 중...";
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const ratio=Math.min(1,1200/Math.max(img.width,img.height)),c=document.createElement("canvas");
  c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));
  const ctx=c.getContext("2d");ctx.fillStyle="#000";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  if(token!==imageToken)return;photo=c.toDataURL("image/jpeg",.87);
  $("photoPreview").src=photo;$("photoPreview").hidden=false;$("photoHint").hidden=true;$("captureMessage").textContent="";
 }catch(e){if(token===imageToken)$("captureMessage").textContent="사진을 열지 못했어요. JPEG 또는 PNG 사진을 선택해 주세요."}
 finally{URL.revokeObjectURL(url);if(token===imageToken)$("saveObservation").disabled=false}
}
["camera","gallery"].forEach(id=>$(id).onchange=e=>selectPhoto(e.target.files[0]));
$("captureForm").onsubmit=async e=>{
 e.preventDefault();if(writing)return;
 if(!photo){$("captureMessage").textContent="먼저 사진을 선택해 주세요.";return}
 if(!objectById($("objectSelect").value))return;
 writing=true;$("saveObservation").disabled=true;
 const r={id:crypto.randomUUID?.()||Date.now()+"-"+Math.random(),objectId:$("objectSelect").value,date:$("date").value,place:$("place").value.trim(),note:$("note").value.trim(),photo};
 try{
  const next=[...records,r];await persist(next);records=next;
  photo="";imageToken++;$("captureForm").reset();$("date").value=dateToday();$("photoPreview").hidden=true;$("photoPreview").removeAttribute("src");$("photoHint").hidden=false;$("captureMessage").textContent="";
  category=objectById(r.objectId).group;$("search").value="";showPage("atlas");
 }catch(err){$("captureMessage").textContent="저장하지 못했어요. 기기의 저장 공간을 확인해 주세요."}
 finally{writing=false;$("saveObservation").disabled=false}
};
$("backup").onclick=()=>{
 const blob=new Blob([JSON.stringify({version:1,records})],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="universe-lab-backup-"+dateToday()+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
 $("backupMessage").textContent="백업 파일을 생성했어요.";
};
const isRecord=r=>r&&typeof r.id==="string"&&objectById(r.objectId)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&typeof r.place==="string"&&typeof r.note==="string"&&typeof r.photo==="string"&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo);
$("restore").onchange=async e=>{
 const file=e.target.files[0];e.target.value="";if(!file||writing)return;writing=true;
 try{
  const data=JSON.parse(await file.text());
  if(data.version!==1||!Array.isArray(data.records)||!data.records.every(isRecord))throw Error("invalid");
  if(!confirm("백업 기록을 현재 도감에 합칠까요?"))return;
  const merged=new Map(records.map(r=>[r.id,r]));data.records.forEach(r=>merged.set(r.id,r));
  const next=[...merged.values()];await persist(next);records=next;render();$("backupMessage").textContent="백업 복원 완료!";
 }catch(err){$("backupMessage").textContent="백업 파일을 복원하지 못했어요."}finally{writing=false}
};
// 간단한 태양계 공전 시뮬레이터
const canvas=$("solar"),ctx=canvas.getContext("2d"),periods=[88,225,365.25,687,4333,10759,30687,60190],colors=["#b4b0ab","#ecc77e","#65a5ed","#dc8660","#d4b088","#e0c487","#90dce3","#5a83d9"];
let days=0,playing=true,last=performance.now();
$("play").onclick=()=>{playing=!playing;$("play").textContent=playing?"일시정지":"재생"};
$("resetSim").onclick=()=>{days=0};
function orbitFrame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(page==="simulator"){
  if(playing)days+=dt*20*Number($("speed").value);
  ctx.fillStyle="#050913";ctx.fillRect(0,0,800,420);ctx.save();ctx.translate(400,210);
  for(let i=0;i<8;i++){
   const rad=35+i*23,angle=days/periods[i]*2*Math.PI+i*.7;
   ctx.beginPath();ctx.ellipse(0,0,rad,rad*.72,0,0,Math.PI*2);ctx.strokeStyle="#29374d";ctx.stroke();
   const x=Math.cos(angle)*rad,y=Math.sin(angle)*rad*.72;
   ctx.beginPath();ctx.arc(x,y,i===4||i===5?8:5,0,Math.PI*2);ctx.fillStyle=colors[i];ctx.fill();
  }
  ctx.shadowBlur=26;ctx.shadowColor="#ffb94a";ctx.fillStyle="#ffd37e";ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.fillStyle="#91a5c5";ctx.font="16px system-ui";ctx.fillText("경과 일수: "+Math.floor(days),15,27);
 }
 requestAnimationFrame(orbitFrame);
}
requestAnimationFrame(orbitFrame);
(async()=>{try{db=await openDB();records=await getRecords()}catch(e){db=null;$("storageNotice").hidden=false}render();showPage("home")})();

;
// ===== COSMIC ATLAS · explorer object details (local, offline data) =====
const caExplorerDetails=(()=>{
  const nasa="https://science.nasa.gov/";
  const planetSource="https://nssdc.gsfc.nasa.gov/planetary/factsheet/";
  const galaxies=nasa+"universe/galaxies/";
  const messier=nasa+"mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/";
  const stars=nasa+"svs/alpha-centauri-stellar-system/";
  const web=galaxies+"large-scale-structures/";
  // In order: English name, classification, description, two or three labeled facts, source.
  const entries={
    "태양":["Sun","항성","태양계의 중심을 이루는 별이야. 핵융합으로 에너지를 내보내며 행성들을 중력으로 붙잡고 있어.",[["지름","약 140만 km"],["표면 온도","약 5,500 °C"],["지구에서 거리","약 1 AU"]],nasa+"sun/facts/"],
    "수성":["Mercury","암석 행성","태양에 가장 가깝고 태양계에서 가장 작은 행성이야. 표면에 충돌구가 많아.",[["적도 지름","약 4,879 km"],["평균 태양 거리","0.39 AU"],["공전 주기","약 88일"]],planetSource],
    "금성":["Venus","암석 행성","두꺼운 이산화탄소 대기가 강한 온실 효과를 일으켜 태양계 행성 중 표면이 가장 뜨거워.",[["적도 지름","약 12,104 km"],["평균 태양 거리","0.72 AU"],["공전 주기","약 225일"]],planetSource],
    "지구":["Earth","암석 행성","액체 상태의 물이 풍부한 우리의 고향 행성이야. 지금까지 생명체가 확인된 유일한 행성이기도 해.",[["적도 지름","약 12,756 km"],["평균 태양 거리","1 AU"],["공전 주기","약 365.25일"]],planetSource],
    "화성":["Mars","암석 행성","산화철을 포함한 먼지 때문에 붉게 보이는 행성이야. 거대한 화산과 협곡, 극지 얼음이 있어.",[["적도 지름","약 6,792 km"],["평균 태양 거리","1.52 AU"],["공전 주기","약 687일"]],planetSource],
    "목성":["Jupiter","거대 가스 행성","태양계에서 가장 큰 행성이야. 구름 띠와 거대한 폭풍인 대적점으로 유명해.",[["적도 지름","약 142,984 km"],["평균 태양 거리","5.20 AU"],["공전 주기","약 11.9년"]],planetSource],
    "토성":["Saturn","거대 가스 행성","얼음과 암석 조각으로 이루어진 밝은 고리로 유명해. 목성 다음으로 큰 행성이야.",[["적도 지름","약 120,536 km"],["평균 태양 거리","9.54 AU"],["공전 주기","약 29.5년"]],planetSource],
    "천왕성":["Uranus","거대 얼음 행성","자전축이 크게 기울어진 행성이야. 대기 속 메테인이 청록색을 띠게 해.",[["적도 지름","약 51,118 km"],["평균 태양 거리","19.2 AU"],["공전 주기","약 84년"]],planetSource],
    "해왕성":["Neptune","거대 얼음 행성","태양에서 가장 멀리 있는 주요 행성이야. 강한 바람과 폭풍이 관측돼.",[["적도 지름","약 49,528 km"],["평균 태양 거리","30.1 AU"],["공전 주기","약 165년"]],planetSource],
    "프록시마 센타우리":["Proxima Centauri","적색왜성","태양을 제외하면 지구에서 가장 가까운 별이야. 알파 센타우리 항성계에 속하고 외계 행성이 발견되었어.",[["거리","약 4.25광년"],["항성계","알파 센타우리"]],nasa+"exoplanets/other-stars-other-worlds/our-nearest-celestial-neighbor-an-exotic-3-star-system/"],
    "알파 센타우리 A":["Alpha Centauri A","항성","태양과 비슷한 항성이야. B와 쌍성계를 이루며 프록시마 센타우리와 함께 삼중성계를 구성해.",[["거리","약 4.3광년"],["항성계","알파 센타우리"]],stars],
    "알파 센타우리 B":["Alpha Centauri B","항성","알파 센타우리 A의 동반성이야. 태양보다 작고 차가운 별이며 서로의 중력으로 공전해.",[["거리","약 4.3광년"],["동반성","알파 센타우리 A"]],stars],
    "바너드별":["Barnard’s Star","적색왜성","태양계 가까이에 있는 작고 어두운 별이야. 주변에서 여러 외계 행성이 발견되었어.",[["거리","약 6광년"],["위치","뱀주인자리"]],nasa+"universe/exoplanets/discovery-alert-four-little-planets-one-big-step/"],
    "시리우스":["Sirius","쌍성계","밤하늘에서 가장 밝게 보이는 별이야. 밝은 시리우스 A와 어두운 백색왜성 시리우스 B로 이루어져 있어.",[["거리","약 8.6광년"],["별자리","큰개자리"]],nasa+"missions/hubble/measuring-a-white-dwarf-star/"],
    "울프 359":["Wolf 359","적색왜성","태양계 이웃에 있는 작고 희미한 별이야. 활동성 플레어가 자주 관측돼.",[["거리","약 7.9광년"],["분류","저질량 항성"]],"https://iopscience.iop.org/article/10.3847/2515-5172/aabaf4"],
    "베가":["Vega","항성","밤하늘에서 매우 밝게 보이는 이웃 별이야. 북반구의 여름철 밤하늘에서 볼 수 있어.",[["거리","약 25광년"],["별자리","거문고자리"]],"https://www.nasa.gov/missions/dart/nasas-dart-captures-one-of-night-skys-brightest-stars/"],
    "은하 중심":["Galactic Center","은하 중심부","우리 은하 중심에는 수많은 별과 가스, 먼지가 모여 있어. 중심에는 초대질량 블랙홀 궁수자리 A*가 있어.",[["지구에서 거리","약 2.7만 광년"],["궁수자리 A* 질량","태양 약 400만 배"]],nasa+"svs/the-milky-way-galaxys-circumnuclear-ring/"],
    "태양계":["Solar System","행성계","태양과 8개 행성, 왜행성 및 작은 천체들로 이루어진 행성계야. 우리 은하의 오리온 팔 부근에 있어.",[["나이","약 46억 년"],["주요 행성","8개"],["소속 은하","우리 은하"]],nasa+"solar-system/solar-system-facts/"],
    "우리 은하":["Milky Way","막대나선은하","태양계가 속한 은하야. 밤하늘의 은하수는 은하 원반을 내부에서 바라본 모습이야.",[["지름","약 10만 광년"],["별의 수","약 1,000억~4,000억 개"],["소속","국부 은하군"]],galaxies],
    "안드로메다은하 M31":["Andromeda Galaxy · M31","나선은하","우리 은하와 이웃한 큰 나선은하야. 아주 어두운 하늘에서는 맨눈으로도 희미하게 볼 수 있어.",[["거리","약 250만 광년"],["별자리","안드로메다자리"],["소속","국부 은하군"]],messier+"messier-31/"],
    "삼각형은하 M33":["Triangulum Galaxy · M33","나선은하","국부 은하군에서 세 번째로 큰 은하야. 나선팔에서 많은 별이 태어나고 있어.",[["거리","약 300만 광년"],["별자리","삼각형자리"],["소속","국부 은하군"]],messier+"messier-33/"],
    "대마젤란은하":["Large Magellanic Cloud","불규칙 왜소은하","우리 은하의 위성 은하로, 남반구에서 잘 보이고 별이 활발하게 만들어지는 영역이 많아.",[["거리","약 16만 광년"],["소속","국부 은하군"]],nasa+"image-article/apod-2023-february-11-magellanic-clouds-over-chile/"],
    "소마젤란은하":["Small Magellanic Cloud","불규칙 왜소은하","우리 은하의 작은 위성 은하 중 하나야. 대마젤란은하와 중력적으로 상호작용하고 있어.",[["거리","약 21만 광년"],["소속","국부 은하군"]],nasa+"image-article/apod-2023-february-11-magellanic-clouds-over-chile/"],
    "처녀자리 은하단":["Virgo Cluster","은하단","처녀자리 방향의 은하들이 중력으로 모여 있는 큰 은하단이야. M87과 M49 등이 포함돼.",[["대표 은하","M87 · M49"],["구성","약 2,000개 은하"],["국부 은하군","은하단 바깥"]],messier+"messier-87/"],
    "M87":["Messier 87","거대 타원은하","처녀자리 은하단의 대표적인 은하야. 중심의 초대질량 블랙홀 주위에서 강력한 제트가 뻗어나와.",[["거리","약 5,400만 광년"],["별자리","처녀자리"],["소속","처녀자리 은하단"]],messier+"messier-87/"],
    "M49":["Messier 49","거대 타원은하","처녀자리 은하단에 있는 밝은 타원은하야. 중심부에 초대질량 블랙홀이 있는 것으로 알려져 있어.",[["거리","약 6,000만 광년"],["별자리","처녀자리"],["소속","처녀자리 은하단"]],messier+"messier-49/"],
    "국부 은하군":["Local Group","은하군","우리 은하와 안드로메다은하, 삼각형은하 및 많은 왜소은하가 함께 속한 은하들의 집단이야.",[["주요 은하","우리 은하 · M31 · M33"],["소속","라니아케아 초은하단"]],galaxies],
    "센타우루스 은하단":["Centaurus Cluster","은하단","센타우루스자리 방향으로 보이는 은하단이야. 여러 은하가 중력으로 모여 큰 구조를 형성해.",[["별자리","센타우루스자리"],["분류","은하단"]],null],
    "노르마 은하단":["Norma Cluster · Abell 3627","은하단","거대 인력원 방향에 있는 큰 은하단이야. 우리 은하 원반의 가스와 먼지 때문에 가시광선 관측이 어려워.",[["거리","약 2억 2천만 광년"],["분류","은하단"]],nasa+"missions/hubble/hubble-focuses-on-the-great-attractor/"],
    "은하 필라멘트":["Galaxy Filament","우주 거대 구조","수많은 은하와 물질이 길게 이어진 구조야. 필라멘트가 교차하는 곳에 은하단 같은 큰 구조가 형성될 수 있어.",[["구조","우주 거미줄"],["구성","은하 · 가스 · 암흑물질"]],web],
    "보이드":["Cosmic Void","우주 거대 구조","은하 필라멘트 사이에서 은하와 물질의 밀도가 비교적 낮은 넓은 공간이야. 완전히 텅 빈 공간은 아니야.",[["특징","낮은 물질 밀도"],["위치","필라멘트 사이"]],web]
  };
  let dialog=null,focusAction=null;
  function init(){
    if(dialog)return;
    dialog=document.createElement("dialog");dialog.id="caObjectDetails";dialog.setAttribute("aria-labelledby","caObjectName");
    dialog.innerHTML=`<div class="ca-detail-top"><div><p id="caObjectType"></p><h2 id="caObjectName"></h2><p id="caObjectEnglish"></p></div><button type="button" id="caObjectClose" aria-label="정보 닫기">×</button></div>
      <div id="caObjectStats"></div><p id="caObjectDescription"></p>
      <a id="caObjectSource" target="_blank" rel="noopener noreferrer" hidden>참고 자료 보기</a>
      <button type="button" id="caObjectFocus" class="primary">가까이 보기</button>`;
    document.body.append(dialog);
    dialog.querySelector("#caObjectClose").onclick=()=>close();
    dialog.querySelector("#caObjectFocus").onclick=()=>{const action=focusAction;close();if(action)action();};
    dialog.addEventListener("click",e=>{
      if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}
    });
    dialog.addEventListener("close",()=>{if(!dialog.open)focusAction=null;});
  }
  function close(){
    if(!dialog||!dialog.open)return;
    if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");
  }
  function open(name,desc,onFocus){
    init();
    const entry=Object.hasOwn(entries,name)?entries[name]:["","탐험 대상",desc||"이 대상은 교육용 모형에 표시된 관찰 지점이야.",[],null];
    const [english,type,description,facts,source]=entry;
    dialog.querySelector("#caObjectName").textContent=name;
    dialog.querySelector("#caObjectEnglish").textContent=english;
    dialog.querySelector("#caObjectEnglish").hidden=!english;
    dialog.querySelector("#caObjectType").textContent=type;
    dialog.querySelector("#caObjectDescription").textContent=description;
    const list=dialog.querySelector("#caObjectStats");
    list.replaceChildren();
    list.hidden=!facts.length;
    for(const [key,value] of facts){
      const row=document.createElement("div"),label=document.createElement("small"),v=document.createElement("strong");
      label.textContent=key;v.textContent=value;row.append(label,v);list.append(row);
    }
    const a=dialog.querySelector("#caObjectSource");a.hidden=!source;
    if(source)a.href=source;else a.removeAttribute("href");
    focusAction=onFocus;dialog.querySelector("#caObjectFocus").hidden=typeof onFocus!=="function";
    if(!dialog.open){
      if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
    }
  }
  return {open,close,isOpen:()=>!!dialog?.open};
})();

// ===== UNIVERSE LAB · ALPHA 0.4 =====
// 기존 script.js 맨 아래에 한 번 추가
(() => {
  if (document.getElementById("explore")) return;
  const byId = id => document.getElementById(id);
  const navButton = document.querySelector('nav button[data-page="simulator"]');
  const main = document.querySelector("main");
  if (!navButton || !main || typeof showPage !== "function") return;

  const levels = [
    ["태양계", "SOLAR SYSTEM", "태양과 8개 행성의 평균 공전 주기를 표현한 모형."],
    ["주변 항성계", "NEARBY STARS", "태양 주변에 있는 여러 항성. 별의 위치는 이해를 위한 예시 배치야."],
    ["우리 은하", "MILKY WAY", "태양계가 속한 막대나선은하의 원반과 중심부를 표현했어."],
    ["국부 은하군", "LOCAL GROUP", "우리 은하, 안드로메다은하, 삼각형은하와 여러 위성 은하가 속한 은하군."],
    ["은하단", "VIRGO CLUSTER REGION", "처녀자리 은하단 주변을 탐험해. 국부 은하군은 처녀자리 은하단의 구성원이 아니야."],
    ["초은하단", "LANIAKEA", "국부 은하군이 포함된 라니아케아 초은하단을 개념적으로 표현했어."],
    ["관측 가능한 우주", "COSMIC WEB", "은하 필라멘트와 은하가 드문 보이드로 이루어진 대규모 구조의 개념 모형."]
  ];

  // 기존 HTML과 CSS를 변경하지 않고 탐험 화면을 추가
  const style = document.createElement("style");
  style.textContent = `
    #explore .ux-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    #explore .ux-levels{display:flex;gap:7px;overflow-x:auto;padding:10px 0}
    #explore .ux-levels button{white-space:nowrap;font-size:12px;padding:9px 12px}
    #explore .ux-levels .active{background:#abc5ff;color:#111c30}
    #explore .ux-stage{position:relative;overflow:hidden;border:1px solid #30466b;border-radius:16px;background:#02050d}
    #explore canvas{width:100%;height:clamp(340px,56vh,580px);display:block;touch-action:none;cursor:grab;outline:none}
    #explore canvas:active{cursor:grabbing}
    #explore canvas:focus-visible{outline:2px solid #abc5ff;outline-offset:-2px}
    #explore .ux-overlay{position:absolute;top:12px;left:12px;pointer-events:none;color:#afc5e9;font-size:11px;letter-spacing:1.6px}
    #uxMovePad{position:absolute;z-index:5;left:10px;bottom:10px;display:grid;
      grid-template-areas:". forward . ascend" "left back right descend";
      grid-template-columns:repeat(4,42px);gap:5px;touch-action:none}
    #uxMovePad[hidden]{display:none!important}
    #uxMovePad button{width:42px;height:42px;padding:0;font-size:21px;line-height:1;background:#14243be8;
      border:1px solid #7894bf;border-radius:9px;color:#e4efff;touch-action:none;user-select:none;-webkit-user-select:none}
    #uxMovePad button:active,#uxMovePad button[data-held="true"]{background:#476da9}
    #uxMovePad [data-key="KeyW"]{grid-area:forward}#uxMovePad [data-key="KeyS"]{grid-area:back}
    #uxMovePad [data-key="KeyA"]{grid-area:left}#uxMovePad [data-key="KeyD"]{grid-area:right}
    #uxMovePad [data-key="KeyE"]{grid-area:ascend}#uxMovePad [data-key="KeyQ"]{grid-area:descend}
    #uxMode{position:absolute;right:10px;bottom:10px;z-index:5;font-size:12px;padding:10px;
      min-height:42px;background:#14243be8;border:1px solid #7894bf}
    #uxMode[aria-pressed="true"]{background:#254568}
    @media(max-width:360px){
      #uxMovePad{grid-template-columns:repeat(4,36px);gap:4px;left:7px;bottom:7px}
      #uxMovePad button{width:36px;height:38px}
      #uxMode{right:7px;bottom:7px;padding:8px;font-size:11px}
    }
    #explore .ux-controls{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:12px 0}
    #explore .ux-controls button{font-size:12px;padding:9px 12px}
    #explore .ux-controls button:disabled{opacity:.35;cursor:default}
    #explore .ux-controls select{width:auto;max-width:100%;font-size:12px}
    #explore .ux-info{display:flex;align-items:flex-start;gap:16px;flex-wrap:wrap}
    #explore .ux-info>div{flex:1;min-width:180px}
    #explore .ux-info p{margin:8px 0}
    #explore .ux-info select{margin-top:10px}
  `;
  document.head.append(style);

  const section = document.createElement("section");
  section.id = "explore";
  section.className = "page";
  section.hidden = true;

  section.innerHTML = `
    <div class="ux-head">
      <h1>우주 탐험</h1>
      <span class="muted">3D 개념 모형</span>
    </div>
    <div class="ux-levels" id="uxLevels"></div>
    <div class="ux-stage">
      <canvas id="uxCanvas" tabindex="0" aria-label="3차원 우주 탐험 화면"></canvas>
      <div class="ux-overlay" id="uxOverlay"></div>
      <div id="uxMovePad" role="group" aria-label="자유 이동 방향" hidden>
        <button type="button" data-key="KeyW" aria-label="앞으로" title="앞으로">↑</button>
        <button type="button" data-key="KeyS" aria-label="뒤로" title="뒤로">↓</button>
        <button type="button" data-key="KeyA" aria-label="왼쪽" title="왼쪽">←</button>
        <button type="button" data-key="KeyD" aria-label="오른쪽" title="오른쪽">→</button>
        <button type="button" data-key="KeyE" aria-label="위로" title="위로">⤒</button>
        <button type="button" data-key="KeyQ" aria-label="아래로" title="아래로">⤓</button>
      </div>
      <button type="button" id="uxMode" aria-pressed="false">✥ 자유 이동</button>
    </div>
    <div class="ux-controls">
      <button id="uxPrev">← 가까운 영역</button>
      <button id="uxNext">더 넓은 영역 →</button>
      <button id="uxMinus">－</button>
      <button id="uxPlus">＋</button>
      <button id="uxReset">시점 초기화</button>
      <button id="uxLabels">이름: 켜짐</button>
    </div>
    <div class="ux-controls" id="uxSolarControls">
      <button id="uxPause">일시정지</button>
      <select id="uxSpeed" aria-label="시간 배속">
        <option value="1">시간 1배</option>
        <option value="10">10배</option>
        <option value="50">50배</option>
        <option value="100">100배</option>
      </select>
      <button id="uxDistance">거리: 관찰용</button>
    </div>
    <p class="muted" id="uxHelp">드래그: 회전 · 휠: 확대/축소 · 천체 클릭: 정보 확인</p>
    <div class="panel ux-info">
      <div>
        <small id="uxEnglish"></small>
        <h2 id="uxTitle"></h2>
        <p id="uxDescription" class="muted"></p>
      </div>
      <div>
        <label>관찰 대상
          <select id="uxTarget"></select>
        </label>
        <div class="ux-controls">
          <button id="uxFocus">선택 천체 중심으로 이동</button>
        </div>
      </div>
    </div>
    <p class="muted">실제 천체 위치 데이터가 아닌 교육용 모형입니다. 천체 크기와 거리, 은하의 분포는 보기 쉽게 표현했습니다.</p>
    <button id="uxOldLab">기존 태양계 공전 실험실 열기</button>
  `;

  main.append(section);
  navButton.dataset.page = "explore";
  navButton.innerHTML = "◎<span>우주 탐험</span>";
  document.querySelector(".version").textContent = "ALPHA 0.4";
  byId("uxOldLab").onclick = () => showPage("simulator");

  const c = byId("uxCanvas"), g = c.getContext("2d");
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let seed = 420;
  const rnd = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const noise = () => rnd() + rnd() + rnd() + rnd() - 2;
  const sky = Array.from({length:170}, () => [rnd(),rnd(),rnd()]);

  let level = 0, yaw = .6, pitch = .62, zoom = 1;
  let center = [0,0,0], free = false, labels = true;
  let paused = false, realistic = false, days = 0;
  let chosen = null, follow = false;
  let markers = [], particles = [], links = [], hits = [];
  let width = 800, height = 420;
  const heldKeys = new Map(), heldPointers = new Map();
  const movePad = byId("uxMovePad");
  const canExplore = () => !section.hidden && !section.classList.contains("hd-ready") && !main.inert && !document.hidden;
  const canMove = () => canExplore() && free && !caExplorerDetails.isOpen();
  const moving = key => [...heldKeys.values(),...heldPointers.values()].includes(key);
  const updatePad = () => {
    movePad.querySelectorAll("button").forEach(b=>b.dataset.held=String(moving(b.dataset.key)));
  };
  function releaseMovement(){
    heldKeys.clear();heldPointers.clear();updatePad();
  }
  function modeUI(){
    byId("uxMode").textContent=free?"◎ 관찰 모드":"✥ 자유 이동";
    byId("uxMode").setAttribute("aria-pressed",String(free));
    movePad.hidden=!free;
    byId("uxHelp").textContent=free
      ?"자유 탐험 모드 · 화면 방향 버튼이나 키보드 방향키로 이동 · 스페이스바: 위 · Shift: 아래 · 드래그: 시점 회전"
      :"드래그: 회전 · 휠: 확대/축소 · 천체 클릭: 정보 확인";
  }
  const planets = [
    ["수성", .387, 88, "#a6a4a3", 2.5],
    ["금성", .723, 225, "#e6c281", 3.8],
    ["지구", 1, 365.25, "#4d9ff2", 4],
    ["화성", 1.524, 687, "#d58058", 3.2],
    ["목성", 5.203, 4333, "#d2a781", 7.5],
    ["토성", 9.54, 10759, "#e8cf99", 6.8],
    ["천왕성", 19.19, 30687, "#91d7df", 5.4],
    ["해왕성", 30.07, 60190, "#557de3", 5.4]
  ];

  function mark(name,x,y,z,color,size,desc,kind="star"){
    const m = {name,x,y,z,color,size,desc,kind};
    markers.push(m);
    return m;
  }

  function point(x,y,z,color,size=.8){
    particles.push({x,y,z,color,size});
  }

  function spiral(cx,cy,cz,r,amount,color,tilt=0){
    for(let i=0;i<amount;i++){
      const arm = i%4;
      const radius = r*Math.sqrt(rnd());
      const angle = arm*TAU/4 + radius/r*4.6 + noise()*.4;
      const x = Math.cos(angle)*radius;
      const z = Math.sin(angle)*radius;
      const y = noise()*r*.035;
      point(cx+x,cy+y+z*tilt,cz+z,color,.5+rnd()*1.4);
    }
  }

  function cloud(cx,cy,cz,r,amount,color){
    for(let i=0;i<amount;i++){
      point(cx+noise()*r,cy+noise()*r,cz+noise()*r,color,.7+rnd()*1.6);
    }
  }

  function filament(a,b,n,color){
    links.push([a,b]);
    for(let i=0;i<n;i++){
      const t=rnd();
      point(
        a[0]+(b[0]-a[0])*t+noise()*5,
        a[1]+(b[1]-a[1])*t+noise()*5,
        a[2]+(b[2]-a[2])*t+noise()*5,
        color,.7+rnd()*1.4
      );
    }
  }

  function build(){
    markers=[]; particles=[]; links=[]; hits=[];
    seed=420+level*77;
    if(level===0){
      mark("태양",0,0,0,"#ffc26b",11,"태양계 중심에 있는 항성.","sun");
      planets.forEach(([name,au,period,color,size],i)=>{
        const m=mark(name,0,0,0,color,size,
          "평균 거리 약 "+au+" AU · 공전 주기 약 "+period+"일",
          name==="토성"?"saturn":"planet");
        m.orbit=realistic?au/30.07*110:20+i*12.5;
        m.period=period;
        m.phase=i*.92;
      });
      updateSolar();
    }else if(level===1){
      mark("태양",0,0,0,"#ffd281",8,"우리 태양계의 중심 항성.");
      mark("프록시마 센타우리",25,-14,15,"#ff9a7d",4,"태양에서 가장 가까운 별.");
      mark("알파 센타우리 A",34,-10,21,"#ffe4ab",6,"알파 센타우리 항성계의 별.");
      mark("알파 센타우리 B",42,-8,18,"#f1b17b",5,"알파 센타우리 항성계의 별.");
      mark("바너드별",-43,32,14,"#fa927e",4,"태양 근처의 적색왜성.");
      mark("시리우스",58,22,-48,"#cce3ff",7,"밤하늘에서 매우 밝게 보이는 별.");
      mark("울프 359",-55,-30,-42,"#fb8d70",4,"태양 주변의 적색왜성.");
      mark("베가",-75,51,26,"#b5d3ff",7,"거문고자리의 밝은 별.");
      cloud(0,0,0,90,180,"#829cc7");
    }else if(level===2){
      spiral(0,0,0,108,2400,"#a8c5f7");
      spiral(0,0,0,78,850,"#e0bd94");
      cloud(0,0,0,13,350,"#ffdcac");
      mark("은하 중심",0,0,0,"#ffd49b",8,"궁수자리 A*가 자리한 우리 은하 중심부.");
      mark("태양계",55,0,35,"#8fe7ff",5,"우리 은하의 원반 속 태양계 위치를 단순화한 표시.");
    }else if(level===3){
      const data=[
        ["우리 은하",-55,0,15,22],
        ["안드로메다은하 M31",53,13,-20,30],
        ["삼각형은하 M33",82,-23,19,15],
        ["대마젤란은하",-64,-15,32,8],
        ["소마젤란은하",-81,-10,17,6]
      ];
      data.forEach(([name,x,y,z,r],i)=>{
        spiral(x,y,z,r,220+i*30,"#b8cef5",.2);
        mark(name,x,y,z,"#edddc6",4,"국부 은하군에 포함된 은하.");
      });
      cloud(10,0,0,83,120,"#6d86b0");
    }else if(level===4){
      cloud(40,0,0,48,1250,"#cec7ef");
      mark("처녀자리 은하단",44,0,0,"#cabaff",8,"많은 은하가 중력으로 묶여 있는 은하단.");
      mark("M87",49,7,4,"#f9dcb4",5,"처녀자리 은하단의 대표적인 거대 타원은하.");
      mark("M49",26,-23,15,"#e8d8cf",5,"처녀자리 은하단에 있는 타원은하.");
      cloud(-89,17,0,8,70,"#a7d9ff");
      mark("국부 은하군",-89,17,0,"#83ddff",5,"처녀자리 은하단 바깥쪽의 우리 은하군.");
    }else if(level===5){
      const nodes=[[-91,20,10],[-44,-15,-10],[2,10,0],[54,25,-30],[95,-32,15],[12,-40,56],[-30,42,54]];
      nodes.forEach(n=>cloud(...n,14,140,"#b3c6fa"));
      for(let i=0;i<nodes.length-1;i++)filament(nodes[i],nodes[i+1],95,"#9c9ee6");
      filament(nodes[1],nodes[5],90,"#b4b0f0");
      filament(nodes[2],nodes[6],90,"#a3bae8");
      mark("국부 은하군",...nodes[0],"#88e6ff",4,"우리 은하가 속한 은하군.");
      mark("처녀자리 은하단",...nodes[1],"#d6d5ff",5,"국부 은하군과 이웃한 은하단.");
      mark("센타우루스 은하단",...nodes[3],"#ead6fd",5,"라니아케아 영역의 은하단.");
      mark("노르마 은하단",...nodes[4],"#ffd3a8",5,"거대 인력원 방향의 은하단.");
    }else{
      const nodes=Array.from({length:24},()=>[noise()*118,noise()*105,noise()*118]);
      nodes.forEach(a=>cloud(...a,8,65,"#c4d6ff"));
      for(let i=0;i<nodes.length;i++){
        const nearest=nodes.map((b,j)=>({j,d:Math.hypot(...b.map((v,k)=>v-nodes[i][k]))}))
          .filter(v=>v.j!==i).sort((a,b)=>a.d-b.d).slice(0,2);
        nearest.forEach(v=>{if(v.j>i)filament(nodes[i],nodes[v.j],70,"#94a8f0")});
      }
      mark("은하 필라멘트",...nodes[0],"#c4b9ff",5,"은하가 길게 이어지는 대규모 우주 구조.");
      mark("보이드",14,-35,26,"#81c9fc",4,"은하 밀도가 주변보다 낮은 넓은 공간.");
    }
  }

  function updateSolar(){
    markers.forEach(m=>{
      if(!m.orbit)return;
      const a=days/m.period*TAU+m.phase;
      m.x=Math.cos(a)*m.orbit;
      m.z=Math.sin(a)*m.orbit;
      m.y=0;
    });
  }

  function inverse(x,y,z){
    const cy=Math.cos(yaw),sy=Math.sin(yaw);
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    const v=y*cp+z*sp,w=-y*sp+z*cp;
    return [x*cy+w*sy,v,-x*sy+w*cy];
  }

  function project(x,y,z){
    x-=center[0]; y-=center[1]; z-=center[2];
    const a=x*Math.cos(yaw)-z*Math.sin(yaw);
    const b=x*Math.sin(yaw)+z*Math.cos(yaw);
    const v=y*Math.cos(pitch)-b*Math.sin(pitch);
    const depth=y*Math.sin(pitch)+b*Math.cos(pitch);
    const d=260/zoom-depth;
    if(d<5)return null;
    const s=Math.min(width,height)*.94/d;
    return {x:width/2+a*s,y:height/2-v*s,s,depth};
  }

  function strokeLine(a,b,color){
    const p=project(...a),q=project(...b);
    if(!p||!q)return;
    g.strokeStyle=color;
    g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke();
  }

  function draw(){
    const rect=c.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    width=rect.width;height=rect.height;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(c.width!==Math.round(width*dpr)||c.height!==Math.round(height*dpr)){
      c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);
    }
    g.setTransform(dpr,0,0,dpr,0,0);
    const bg=g.createRadialGradient(width*.5,height*.5,0,width*.5,height*.5,width*.7);
    bg.addColorStop(0,"#101b33");bg.addColorStop(1,"#02040b");
    g.fillStyle=bg;g.fillRect(0,0,width,height);
    for(const [x,y,r] of sky){
      g.fillStyle=r>.92?"#d2e3ff":"#6c809f";
      g.globalAlpha=.18+r*.5;g.fillRect(x*width,y*height,r>.94?2:1,r>.94?2:1);
    }
    g.globalAlpha=1;
    if(level===0&&labels){
      for(const m of markers){
        if(!m.orbit)continue;
        let prev=[m.orbit,0,0];
        for(let i=1;i<=80;i++){
          const a=i/80*TAU,next=[Math.cos(a)*m.orbit,0,Math.sin(a)*m.orbit];
          strokeLine(prev,next,"#263650");prev=next;
        }
      }
    }
    for(const [a,b] of links)strokeLine(a,b,"#5c6eab55");
    for(const p of particles){
      const v=project(p.x,p.y,p.z);
      if(!v||v.x<0||v.y<0||v.x>width||v.y>height)continue;
      g.globalAlpha=.56;
      g.fillStyle=p.color;
      const s=clamp(p.size*v.s,.5,3.1);
      g.fillRect(v.x,v.y,s,s);
    }
    g.globalAlpha=1;
    hits=[];
    const displaySize=document.documentElement?.dataset.caSize;
    const compact=width<700||displaySize==="large"||displaySize==="xlarge";
    const labelSize=displaySize==="xlarge"?21:displaySize==="large"?18:compact?16:12;
    const touchRadius=compact?Math.max(16,labelSize):13;
    const ordered=markers.map(m=>({m,p:project(m.x,m.y,m.z)}))
      .filter(v=>v.p).sort((a,b)=>a.p.depth-b.p.depth);
    for(const {m,p} of ordered){
      const r=clamp(m.size*p.s,2.8,28);
      if(p.x<-40||p.y<-40||p.x>width+40||p.y>height+40)continue;
      if(m.kind==="saturn"){
        g.strokeStyle="#cbba9588";g.lineWidth=3;
        g.beginPath();g.ellipse(p.x,p.y,r*1.8,r*.57,-.26,0,TAU);g.stroke();
      }
      const body=g.createRadialGradient(p.x-r*.3,p.y-r*.3,.1,p.x,p.y,r);
      body.addColorStop(0,"#ffffff");body.addColorStop(.27,m.color);
      body.addColorStop(1,m.kind==="sun"?m.color:"#26354d");
      g.fillStyle=body;
      if(m.kind==="sun"){g.shadowColor=m.color;g.shadowBlur=25}
      g.beginPath();g.arc(p.x,p.y,r,0,TAU);g.fill();g.shadowBlur=0;
      if(m===chosen){
        g.strokeStyle="#a4ddff";g.lineWidth=1.5;
        g.beginPath();g.arc(p.x,p.y,r+5,0,TAU);g.stroke();
      }
      let labelBox=null;
      if(labels||m===chosen){
        g.font=(compact?"600 ":"")+labelSize+"px system-ui";g.fillStyle="#e4efff";
        g.textAlign="center";
        if(compact){
          g.strokeStyle="#050913";g.lineWidth=4;g.lineJoin="round";
          g.strokeText(m.name,p.x,p.y-r-8);
        }
        g.fillText(m.name,p.x,p.y-r-8);
        const hw=g.measureText(m.name).width/2+6;
        labelBox={left:p.x-hw,right:p.x+hw,top:p.y-r-8-labelSize-4,bottom:p.y-r-2,y:p.y-r-8-labelSize/2};
      }
      hits.push({m,x:p.x,y:p.y,r:Math.max(r,touchRadius),labelBox});
    }
    g.textAlign="left";g.lineWidth=1;
    if(level===0){
      g.fillStyle="#b8c9e2";g.font=(compact?Math.max(14,labelSize-2):12)+"px system-ui";
      g.fillText("경과: "+Math.floor(days)+"일",12,compact?60:height-12);
    }
  }

  function updateInfo(){
    byId("uxEnglish").textContent=levels[level][1];
    byId("uxTitle").textContent=chosen?chosen.name:levels[level][0];
    byId("uxDescription").textContent=chosen?chosen.desc:levels[level][2];
    byId("uxTarget").value=chosen?chosen.name:"";
    byId("uxFocus").disabled=!chosen;
  }

  function resetView(){
    yaw=.6;pitch=.62;zoom=1;center=[0,0,0];follow=false;
  }

  function setLevel(n){
    releaseMovement();
    level=clamp(n,0,levels.length-1);
    chosen=null;resetView();build();modeUI();
    byId("uxOverlay").textContent=levels[level][1];
    byId("uxSolarControls").hidden=level!==0;
    byId("uxPrev").disabled=level===0;
    byId("uxNext").disabled=level===levels.length-1;
    [...byId("uxLevels").children].forEach((b,i)=>b.classList.toggle("active",i===level));
    const select=byId("uxTarget");
    select.replaceChildren(new Option("전체 영역",""));
    markers.forEach(m=>select.append(new Option(m.name,m.name)));
    updateInfo();
  }

  levels.forEach(([name],i)=>{
    const b=document.createElement("button");b.textContent=name;
    b.onclick=()=>setLevel(i);byId("uxLevels").append(b);
  });

  byId("uxPrev").onclick=()=>setLevel(level-1);
  byId("uxNext").onclick=()=>setLevel(level+1);
  byId("uxReset").onclick=()=>{chosen=null;resetView();updateInfo()};
  byId("uxMinus").onclick=()=>{zoom=clamp(zoom/1.22,.48,5)};
  byId("uxPlus").onclick=()=>{zoom=clamp(zoom*1.22,.48,5)};
  byId("uxLabels").onclick=()=>{
    labels=!labels;byId("uxLabels").textContent="이름: "+(labels?"켜짐":"꺼짐");
  };
  byId("uxPause").onclick=()=>{
    paused=!paused;byId("uxPause").textContent=paused?"재생":"일시정지";
  };
  byId("uxDistance").onclick=()=>{
    realistic=!realistic;
    byId("uxDistance").textContent=realistic?"거리: 실제 평균 비율":"거리: 관찰용";
    setLevel(0);
  };
  byId("uxTarget").onchange=e=>{
    chosen=markers.find(m=>m.name===e.target.value)||null;
    follow=false;updateInfo();
    if(chosen)showDetails(chosen);
  };
  function showDetails(target){
    releaseMovement();chosen=target;follow=false;updateInfo();
    caExplorerDetails.open(target.name,target.desc,()=>{
      if(chosen===target)byId("uxFocus").click();
    });
  }
  byId("uxFocus").onclick=()=>{
    if(!chosen)return;
    releaseMovement();free=false;modeUI();
    center=[chosen.x,chosen.y,chosen.z];follow=true;zoom=2.4;
  };
  byId("uxMode").onclick=()=>{
    releaseMovement();free=!free;follow=false;modeUI();
    c.focus({preventScroll:true});
  };

  function move(x,y,z){
    const v=inverse(x,y,z);center=center.map((c,i)=>clamp(c+v[i],-450,450));
    follow=false;
  }

  let drag=null;
  c.addEventListener("pointerdown",e=>{
    c.focus({preventScroll:true});
    if(drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
    c.setPointerCapture(e.pointerId);
  });
  c.addEventListener("pointermove",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.travel+=Math.abs(dx)+Math.abs(dy);
    const old=inverse(0,0,260/zoom);
    yaw+=dx*.008;pitch=clamp(pitch+dy*.008,-1.48,1.48);
    if(free){
      const next=inverse(0,0,260/zoom);
      center=center.map((v,i)=>clamp(v+old[i]-next[i],-450,450));
      follow=false;
    }
    drag.x=e.clientX;drag.y=e.clientY;
  });
  c.addEventListener("pointerup",e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.travel<9){
      const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const labelsHit=hits.filter(h=>h.labelBox&&x>=h.labelBox.left&&x<=h.labelBox.right&&y>=h.labelBox.top&&y<=h.labelBox.bottom)
        .sort((a,b)=>Math.hypot(a.x-x,a.labelBox.y-y)-Math.hypot(b.x-x,b.labelBox.y-y));
      const bodiesHit=hits.filter(h=>Math.hypot(h.x-x,h.y-y)<h.r+7)
        .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
      const hit=labelsHit[0]||bodiesHit[0];
      if(hit)showDetails(hit.m);
    }
    drag=null;
  });
  c.addEventListener("pointercancel",e=>{if(drag&&drag.id===e.pointerId)drag=null});
  c.addEventListener("lostpointercapture",e=>{if(drag&&drag.id===e.pointerId)drag=null});
  c.addEventListener("wheel",e=>{
    e.preventDefault();
    if(free)move(0,0,clamp(e.deltaY*.3,-40,40));
    else zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.48,5);
  },{passive:false});
  // For all seven regions (including the solar fallback), support both
  // real keyboard input and multitouch controls without synthesized key events.
  const keyMap={
    ArrowUp:"KeyW",ArrowDown:"KeyS",ArrowLeft:"KeyA",ArrowRight:"KeyD",
    Space:"KeyE",ShiftLeft:"KeyQ",ShiftRight:"KeyQ"," ":"KeyE",Shift:"KeyQ",
    KeyW:"KeyW",KeyA:"KeyA",KeyS:"KeyS",KeyD:"KeyD",KeyQ:"KeyQ",KeyE:"KeyE"
  };
  window.addEventListener("keydown",e=>{
    const source=e.code||e.key,key=keyMap[source]||keyMap[e.key];
    if(!canMove()||!key||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.target instanceof Element&&e.target.closest("input,textarea,select,[contenteditable]"))return;
    e.preventDefault();heldKeys.set(source,key);updatePad();
  });
  window.addEventListener("keyup",e=>{
    if(heldKeys.delete(e.code||e.key)){if(canMove())e.preventDefault();updatePad();}
  });
  movePad.querySelectorAll("button").forEach(b=>{
    b.addEventListener("pointerdown",e=>{
      if(!canMove()||(e.pointerType==="mouse"&&e.button!==0))return;
      e.preventDefault();b.setPointerCapture(e.pointerId);
      heldPointers.set(e.pointerId,b.dataset.key);updatePad();
    });
    const release=e=>{if(heldPointers.delete(e.pointerId))updatePad();};
    ["pointerup","pointercancel","lostpointercapture"].forEach(name=>b.addEventListener(name,release));
    // Accessible one-step movement when a movement button is activated by keyboard.
    b.addEventListener("click",e=>{
      if(e.detail!==0||!canMove())return;
      const key=b.dataset.key;
      move(key==="KeyD"?8:key==="KeyA"?-8:0,key==="KeyE"?8:key==="KeyQ"?-8:0,key==="KeyS"?8:key==="KeyW"?-8:0);
    });
  });
  window.addEventListener("blur",releaseMovement);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)releaseMovement();});
  new MutationObserver(()=>{if(!canMove())releaseMovement();}).observe(section,{attributes:true,attributeFilter:["hidden","class"]});
  document.addEventListener("focusin",e=>{
    if(e.target instanceof Element&&e.target.closest("input,textarea,select,[contenteditable]"))releaseMovement();
  });

  let last=performance.now();
  function frame(now){
    const dt=Math.min(.045,(now-last)/1000);last=now;
    if(canExplore()){
      if(level===0){
        if(!paused)days+=dt*14*Number(byId("uxSpeed").value);
        updateSolar();
      }
      if(follow&&chosen)center=[chosen.x,chosen.y,chosen.z];
      if(canMove()&&(heldKeys.size||heldPointers.size)){
        const x=Number(moving("KeyD"))-Number(moving("KeyA"));
        const y=Number(moving("KeyE"))-Number(moving("KeyQ"));
        const z=Number(moving("KeyS"))-Number(moving("KeyW"));
        const speed=80*dt/Math.sqrt(zoom)/Math.max(1,Math.hypot(x,y,z));
        if(x||y||z)move(x*speed,y*speed,z*speed);
      }
      draw();
    }else if(heldKeys.size||heldPointers.size)releaseMovement();
    requestAnimationFrame(frame);
  }

  setLevel(0);
  requestAnimationFrame(frame);
})();

;
// ===== UNIVERSE LAB · ALPHA 0.5 =====
// ALPHA 0.4가 설치된 script.js의 맨 아래에 한 번 추가
(() => {
  const $ = id => document.getElementById(id);
  const root = $("explore"), old = $("uxCanvas");
  if (!root || !old || $("hdSolar")) return;
  const first = $("uxLevels").firstElementChild;
  const version = document.querySelector(".version");
  version.textContent = "ALPHA 0.5";

  const css = document.createElement("style");
  css.textContent = `
  #explore.hd-ready > .ux-stage,
  #explore.hd-ready > .ux-controls,
  #explore.hd-ready > .ux-info,
  #explore.hd-ready > #uxHelp {display:none!important}
  #hdSolar{border:1px solid #344968;border-radius:16px;overflow:hidden;background:#070b14;margin:8px 0 16px}
  #hdView{position:relative;height:clamp(370px,58vh,650px);overflow:hidden;background:#02040a}
  #hdView canvas{height:100%;width:100%;border-radius:0;touch-action:none}
  #hdLabels{position:absolute;inset:0;pointer-events:none}
  #hdLabels button{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;white-space:nowrap;background:#081322bd;border:1px solid #9ab6dc50;padding:4px 8px;font-size:12px;color:#e2edff}
  #hdLabels button.sel{background:#adc7ff;color:#101a2d}
  #hdStatus{position:absolute;top:12px;left:12px;color:#afc8ed;font-size:11px;pointer-events:none;text-shadow:0 2px 5px black}
  #hdFull{position:absolute;right:10px;top:10px;background:#152235dd}
  #hdPanel{padding:14px}
  #hdPanel h2{margin:0 0 6px}
  #hdPanel p{margin:7px 0}
  #hdPanel select{width:auto;max-width:100%;font-size:12px;padding:9px}
  #hdPanel button{font-size:12px;padding:9px 12px}
  #hdPanel a{color:#adc7ff}
  #hdSolar.hd-full{position:fixed;inset:0;z-index:9999;margin:0;border:0;border-radius:0;overflow:auto;background:#070b14}
  #hdSolar.hd-full #hdView{height:68vh}
  #hdLoad{color:#aec5e5;font-size:13px}
  `;
  document.head.append(css);
  const load = document.createElement("p");
  load.id = "hdLoad";
  old.parentElement.before(load);
  const box = document.createElement("div");
  box.id = "hdSolar";
  box.hidden = true;
  box.innerHTML = `
    <div id="hdView">
      <div id="hdLabels"></div>
      <div id="hdStatus">SOLAR SYSTEM · 3D</div>
      <button id="hdFull" aria-label="전체 화면">⛶ 전체 화면</button>
    </div>
    <div id="hdPanel">
      <h2 id="hdName">태양계</h2>
      <p class="muted" id="hdInfo">태양과 8개 행성의 3D 모형</p>
      <div class="actions">
        <select id="hdTarget" aria-label="관찰 대상"></select>
        <button id="hdReset">전체 보기</button>
        <button id="hdPlus">＋</button><button id="hdMinus">－</button>
        <button id="hdMode">관찰 모드</button>
        <button id="hdNames">이름 켜짐</button>
      </div>
      <div class="actions">
        <button id="hdPause">일시정지</button>
        <select id="hdSpeed" aria-label="공전 속도">
          <option value="1">시간 1배</option><option value="10">10배</option>
          <option value="50">50배</option><option value="100">100배</option>
        </select>
        <select id="hdQuality" aria-label="그래픽 품질">
          <option value="2.5">고화질</option><option value="1.5" selected>일반</option><option value=".8">저화질</option>
        </select>
        <button id="hdScale">거리: 관찰용</button>
        <button id="hdNext">주변 항성계 →</button>
      </div>
      <div class="actions" id="hdMove" hidden>
        <button data-key="KeyW">앞</button><button data-key="KeyS">뒤</button>
        <button data-key="KeyA">왼쪽</button><button data-key="KeyD">오른쪽</button>
        <button data-key="KeyE">위</button><button data-key="KeyQ">아래</button>
      </div>
      <p class="muted" id="hdHelp">드래그: 회전 · 휠: 확대/축소 · 천체 클릭: 정보 확인</p>
      <small id="hdTextures">텍스처 불러오는 중</small>
      <small>이미지: <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a> / <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> (2K 표면 지도, 3D 조명 적용)</small>
      <small>공전은 원형 궤도 모형입니다. 현시점의 실제 위치가 아니며 크기는 보기 좋게 조정했습니다.</small>
    </div>`;
  old.parentElement.before(box);
  let ready = false, starting = false, failed = false;
  let renderer, frameCount = 0;
  const solar = () => first.classList.contains("active");
  function sync(){
    const on = solar() && ready;
    root.classList.toggle("hd-ready", on);
    box.hidden = !on;
    if (!on || root.hidden) {box.classList.remove("hd-full");$("hdFull").textContent="⛶ 전체 화면";}
    load.hidden = !solar() || ready;
    if (solar() && !root.hidden && !ready && !starting && !failed) start();
  }
  const observer = new MutationObserver(sync);
  observer.observe(first,{attributes:true,attributeFilter:["class"]});
  observer.observe(root,{attributes:true,attributeFilter:["hidden"]});

  async function start(){
    starting = true;
    load.textContent = "고화질 3D 엔진 불러오는 중…";
    try {
      let T;
      try { T = await import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js"); }
      catch(e){ T = await import("https://unpkg.com/three@0.160.1/build/three.module.js"); }
      init(T);
      ready = true;
    } catch(e){
      failed = true;
      load.textContent = "3D 엔진을 열 수 없어 기존 태양계 화면을 유지합니다. 인터넷 연결과 WebGL 사용 가능 여부를 확인해 주세요.";
      console.warn("UNIVERSE LAB 3D:",e);
      if(renderer) renderer.dispose();
    } finally {
      starting = false;
      sync();
    }
  }

  function init(T){
    const view = $("hdView");
    renderer = new T.WebGLRenderer({antialias:true,alpha:false});
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(0x02040a);
    renderer.domElement.tabIndex = 0;
    view.prepend(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", e=>{
      e.preventDefault(); ready=false; failed=true;
      load.textContent="3D 그래픽 연결이 끊겨 기존 태양계 화면으로 전환했어요. 새로고침하면 재시도합니다.";
      sync();
    });
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(46,1,.015,1600);
    const center = new T.Vector3(), offset = new T.Vector3();
    const ray = new T.Raycaster(), pointer = new T.Vector2();
    scene.add(new T.AmbientLight(0xa9c5ff,.36));
    scene.add(new T.PointLight(0xfff1d7,3.2,0,0));

    // 이름, 표면 지도, Wikimedia 경로, 평균 거리 AU, 공전 일수, 표시 크기, 색, 자전 일수
    const data = [
      ["태양","sun","c/cb",0,0,3.3,0xffb22f,25],
      ["수성","mercury","9/92",.387,88,.48,0xa39b91,58.6],
      ["금성","venus_atmosphere","6/63",.723,225,.75,0xf0cf93,-243],
      ["지구","earth_daymap","c/c3",1,365.25,.82,0x367cb4,1],
      ["화성","mars","4/46",1.524,687,.60,0xbd6038,1.03],
      ["목성","jupiter","b/be",5.203,4333,1.9,0xd4ac86,.414],
      ["토성","saturn","e/ea",9.54,10759,1.60,0xe4c68c,.444],
      ["천왕성","uranus","9/95",19.19,30687,1.12,0x90d8df,-.718],
      ["해왕성","neptune","1/1e",30.07,60190,1.06,0x4a70bd,.671]
    ];
    const distances = [0,8,12,17,23,34,45,56,67];
    const descriptions = ["태양계의 중심 항성","태양에 가장 가까운 암석 행성","두꺼운 구름과 대기로 덮인 행성","우리가 살고 있는 행성","붉은 산화철 표면이 특징인 행성","태양계에서 가장 큰 행성","얼음과 암석으로 이루어진 아름다운 고리","자전축이 크게 기울어진 얼음 거대 행성","태양계의 가장 바깥쪽 주요 행성"];
    const loader = new T.TextureLoader().setCrossOrigin("anonymous");
    let loaded = 0, missing = 0;
    const report = () => {$("hdTextures").textContent = "2K 표면 지도 "+loaded+"/9 · 대체 표면 "+missing;};
    function texture(row,mat){
      const url="https://upload.wikimedia.org/wikipedia/commons/"+row[2]+"/Solarsystemscope_texture_2k_"+row[1]+".jpg";
      loader.load(url, tex=>{
        tex.colorSpace=T.SRGBColorSpace;
        tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true;
        loaded++;report();
      },undefined,()=>{missing++;report();});
    }

    function canvasTexture(w,h,paint){
      const c=document.createElement("canvas");c.width=w;c.height=h;
      paint(c.getContext("2d"),w,h);
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
    }
    // 로딩 실패 시에도 색과 표면 무늬가 있는 대체 텍스처
    function fallback(row,i){
      return canvasTexture(512,256,(g,w,h)=>{
        const base=new T.Color(row[6]);g.fillStyle="#"+base.getHexString();g.fillRect(0,0,w,h);
        let seed=137+i*79;
        const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        if(i===5||i===6||i===7||i===8){
          for(let y=0;y<h;y++){
            const b=Math.sin(y*.18)*.12+Math.sin(y*.61)*.07;
            g.fillStyle=b>0?"rgba(255,240,213,"+b+")":"rgba(31,15,37,"+(-b)+")";
            g.fillRect(0,y,w,1);
          }
        }
        for(let n=0;n<2800;n++){
          g.fillStyle=random()>.5?"#ffffff11":"#160e2915";
          const x=random()*w,y=random()*h,r=1+random()*9;
          g.beginPath();g.ellipse(x,y,r,i>=5?r*.2:r,0,0,Math.PI*2);g.fill();
        }
      });
    }

    const geometry = new T.SphereGeometry(1,64,48);
    const bodies = data.map((row,i)=>{
      const group = new T.Group();scene.add(group);
      const surface = fallback(row,i);
      const mat = i===0?new T.MeshBasicMaterial({map:surface}):
        new T.MeshStandardMaterial({map:surface,roughness:.95,metalness:0});
      const mesh = new T.Mesh(geometry,mat);
      mesh.scale.setScalar(row[5]);group.add(mesh);
      mesh.userData.index=i;
      texture(row,mat);
      const label=document.createElement("button");
      label.textContent=row[0];label.onclick=()=>showDetails(i);
      $("hdLabels").append(label);
      const body={row,group,mesh,label,radius:row[5],orbit:null};
      if(i){
        const points=Array.from({length:193},(_,j)=>{
          const a=j/192*Math.PI*2;
          return new T.Vector3(Math.cos(a),0,Math.sin(a));
        });
        body.orbit=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x526787,transparent:true,opacity:.32}));
        scene.add(body.orbit);
      }
      return body;
    });

    // 토성의 여러 층의 고리
    const ringGeo = new T.RingGeometry(2.0,3.45,160,1);
    const ringUV = ringGeo.attributes.uv;
    const ringPos = ringGeo.attributes.position;
    for(let i=0;i<ringUV.count;i++){
      const r=Math.hypot(ringPos.getX(i),ringPos.getY(i));
      ringUV.setXY(i,(r-2)/1.45,.5);
    }
    const ringTex=canvasTexture(1024,8,(g,w,h)=>{
      for(let x=0;x<w;x++){
        const t=x/w;
        const gap=t>.63&&t<.70;
        const a=gap?.05:.45+.27*Math.sin(x*.17)+.16*Math.cos(x*.085);
        g.fillStyle="rgba(224,199,157,"+Math.max(.04,Math.min(.95,a))+")";
        g.fillRect(x,0,1,h);
      }
    });
    const ring=new T.Mesh(ringGeo,new T.MeshStandardMaterial({map:ringTex,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:1}));
    ring.rotation.x=-Math.PI/2;ring.userData.index=6;
    const ringGroup=new T.Group();ringGroup.rotation.z=.44;ringGroup.add(ring);bodies[6].group.add(ringGroup);

    // 태양의 코로나와 지구의 대기
    const glow = canvasTexture(256,256,(g,w,h)=>{
      const grad=g.createRadialGradient(w/2,h/2,8,w/2,h/2,w/2);
      grad.addColorStop(0,"rgba(255,246,175,.9)");
      grad.addColorStop(.22,"rgba(255,186,54,.74)");
      grad.addColorStop(.48,"rgba(255,110,17,.20)");
      grad.addColorStop(1,"rgba(255,80,0,0)");
      g.fillStyle=grad;g.fillRect(0,0,w,h);
    });
    const corona=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    corona.scale.set(19,19,1);bodies[0].group.add(corona);
    const atmosphere=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:{},vertexShader:"varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
      fragmentShader:"varying vec3 n;varying vec3 v;void main(){float a=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(.23,.57,1.,a*.65);}",
      transparent:true,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false
    }));
    atmosphere.scale.setScalar(.86);bodies[3].group.add(atmosphere);

    // 배경 별: 3차원 위치, 서로 다른 색과 밝기
    let seed=505;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const starPos=[],starColors=[];
    for(let i=0;i<3500;i++){
      const y=rand()*2-1,a=rand()*Math.PI*2,r=420+rand()*90,s=Math.sqrt(1-y*y);
      starPos.push(r*s*Math.cos(a),r*y,r*s*Math.sin(a));
      const color=new T.Color().setHSL(.55+rand()*.13,.1+rand()*.35,.42+rand()*.5);
      starColors.push(color.r,color.g,color.b);
    }
    const starGeo=new T.BufferGeometry();
    starGeo.setAttribute("position",new T.Float32BufferAttribute(starPos,3));
    starGeo.setAttribute("color",new T.Float32BufferAttribute(starColors,3));
    const stars=new T.Points(starGeo,new T.PointsMaterial({size:1.15,vertexColors:true,transparent:true,opacity:.85,sizeAttenuation:true}));
    scene.add(stars);
    loader.load("https://upload.wikimedia.org/wikipedia/commons/0/0e/Solarsystemscope_texture_2k_stars_milky_way.jpg",tex=>{
      tex.colorSpace=T.SRGBColorSpace;
      scene.add(new T.Mesh(new T.SphereGeometry(650,48,32),new T.MeshBasicMaterial({map:tex,side:T.BackSide,color:0x909db6})));
    },undefined,()=>{});
    let clouds=null;
    loader.load("https://upload.wikimedia.org/wikipedia/commons/e/ed/Solarsystemscope_texture_2k_earth_clouds.jpg",tex=>{
      clouds=new T.Mesh(geometry,new T.MeshStandardMaterial({alphaMap:tex,color:0xffffff,transparent:true,opacity:.69,depthWrite:false,roughness:1}));
      clouds.scale.setScalar(.835);bodies[3].group.add(clouds);
    },undefined,()=>{});

    let yaw=.8,pitch=.57,distance=178,wanted=178,selected=-1;
    let day=0,paused=false,labels=true,free=false,real=false;
    let last=performance.now(),width=0,height=0,quality=1.5;
    const keys=new Set();
    const select=$("hdTarget");
    select.append(new Option("태양계 전체","-1"));
    bodies.forEach((b,i)=>select.append(new Option(b.row[0],String(i))));
    const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    const scale=()=>real?.15:1;
    const orbit=i=>real?data[i][3]/30.07*67:distances[i];
    const direction=()=>new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    function info(){
      const b=bodies[selected];
      select.value=String(selected);
      $("hdName").textContent=b?b.row[0]:"태양계";
      $("hdInfo").textContent=b?descriptions[selected]+(selected?" · 평균 거리 "+b.row[3]+" AU · 공전 약 "+b.row[4]+"일":""):"태양과 8개 행성 · 3D 관찰 모형";
      bodies.forEach((b,i)=>b.label.classList.toggle("sel",i===selected));
    }
    function updateBodies(){
      bodies.forEach((b,i)=>{
        const r=orbit(i),a=i*.81+(i?day/b.row[4]*Math.PI*2:0);
        b.group.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
        b.group.scale.setScalar(scale());
        b.mesh.rotation.y=(day/b.row[7]*Math.PI*2)%(Math.PI*2);
        if(b.orbit)b.orbit.scale.setScalar(r);
        if(i===3&&clouds)clouds.rotation.y=b.mesh.rotation.y+day*.015;
      });
    }
    function allDistance(){return Math.max(178,178/Math.max(.4,Math.min(1,camera.aspect)));}
    function reset(){
      selected=-1;center.set(0,0,0);offset.set(0,0,0);yaw=.8;pitch=.57;wanted=allDistance();info();
    }
    function showDetails(i){
      if(!bodies[i])return;
      keys.clear();
      caExplorerDetails.open(bodies[i].row[0],descriptions[i],()=>focus(i));
    }
    function focus(i){
      if(i<0){reset();return;}
      free=false;modeUI();
      offset.copy(center).sub(bodies[i].group.position);
      selected=i;
      wanted=bodies[i].radius*scale()*(i===6?7:5);
      info();
    }
    function modeUI(){
      $("hdMode").textContent=free?"자유 탐험 모드":"관찰 모드";
      $("hdMove").hidden=!free;
      $("hdHelp").textContent=free?"화면 클릭 후 WASD 이동 · Q/E 상하 · 드래그 회전 · 아래 이동 버튼도 사용 가능":"드래그: 회전 · 휠: 확대/축소 · 천체 클릭: 정보 확인";
    }
    function zoom(f){const min=selected<0?.20:Math.max(.025,bodies[selected].radius*scale()*1.7);wanted=clamp(wanted*f,min,520);}
    $("hdTarget").onchange=()=>{const i=Number(select.value);if(i<0)reset();else{select.value=String(selected);showDetails(i);}};
    $("hdReset").onclick=reset;
    $("hdPlus").onclick=()=>zoom(.78);
    $("hdMinus").onclick=()=>zoom(1.28);
    $("hdPause").onclick=()=>{paused=!paused;$("hdPause").textContent=paused?"재생":"일시정지";};
    $("hdNames").onclick=()=>{labels=!labels;$("hdNames").textContent=labels?"이름 켜짐":"이름 꺼짐";};
    $("hdMode").onclick=()=>{free=!free;if(free){selected=-1;offset.set(0,0,0);info();}modeUI();canvas.focus({preventScroll:true});};
    $("hdScale").onclick=()=>{real=!real;$("hdScale").textContent=real?"거리: 평균 비율":"거리: 관찰용";updateBodies();reset();};
    $("hdNext").onclick=()=>{box.classList.remove("hd-full");$("hdFull").textContent="⛶ 전체 화면";$("uxNext").click();};
    $("hdQuality").onchange=()=>{quality=Number($("hdQuality").value);width=0;};
    $("hdFull").onclick=()=>{box.classList.toggle("hd-full");$("hdFull").textContent=box.classList.contains("hd-full")?"× 전체 화면 종료":"⛶ 전체 화면";width=0;};
    document.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&!caExplorerDetails.isOpen()&&box.classList.contains("hd-full"))$("hdFull").click();
    });

    let drag=null;
    canvas.addEventListener("pointerdown",e=>{
      if(drag)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};
    });
    canvas.addEventListener("pointermove",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y,oldDir=direction();
      drag.moved+=Math.abs(dx)+Math.abs(dy);
      yaw-=dx*.006;pitch=clamp(pitch+dy*.006,-1.48,1.48);
      if(free)center.addScaledVector(oldDir.sub(direction()),distance);
      drag.x=e.clientX;drag.y=e.clientY;
    });
    canvas.addEventListener("pointerup",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(drag.moved<7){
        const r=canvas.getBoundingClientRect();
        pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
        ray.setFromCamera(pointer,camera);
        const hits=ray.intersectObjects([...bodies.map(b=>b.mesh),ring],false);
        if(hits.length)showDetails(hits[0].object.userData.index);
      }drag=null;
    });
    canvas.addEventListener("pointercancel",()=>{drag=null;});
    canvas.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
    canvas.addEventListener("keydown",e=>{if(free&&/^Key[WASDQE]$/.test(e.code)){e.preventDefault();keys.add(e.code);}});
    window.addEventListener("keyup",e=>keys.delete(e.code));
    window.addEventListener("blur",()=>keys.clear());
    canvas.addEventListener("blur",()=>keys.clear());
    $("hdMove").querySelectorAll("button").forEach(b=>{
      b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};
      b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key);
      b.onlostpointercapture=()=>keys.delete(b.dataset.key);
    });

    function frame(now){
      const dt=Math.min(.05,(now-last)/1000);last=now;
      if(!ready){if(!failed)requestAnimationFrame(frame);return;}
      if(!root.hidden&&!box.hidden){
        if(!paused)day+=dt*14*Number($("hdSpeed").value);
        updateBodies();
        const w=view.clientWidth,h=view.clientHeight;
        if(w&&h){
          if(width!==w||height!==h){
            width=w;height=h;renderer.setPixelRatio(Math.min(quality,(window.devicePixelRatio||1)*(quality>2?1.5:1)));
            renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
            if(selected===-1&&!free&&frameCount===0){wanted=distance=allDistance();}
          }
          if(selected>=0){
            offset.multiplyScalar(Math.exp(-dt*5));
            center.copy(bodies[selected].group.position).add(offset);
          }
          distance+=(wanted-distance)*(1-Math.exp(-dt*7));
          const dir=direction();
          if(free&&keys.size){
            const speed=Math.max(.7,distance*.45)*dt;
            const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
            center.addScaledVector(dir,((keys.has("KeyS")?1:0)-(keys.has("KeyW")?1:0))*speed);
            center.addScaledVector(right,((keys.has("KeyD")?1:0)-(keys.has("KeyA")?1:0))*speed);
            center.y+=((keys.has("KeyE")?1:0)-(keys.has("KeyQ")?1:0))*speed;
            center.clampLength(0,300);
          }
          camera.position.copy(center).addScaledVector(dir,distance);camera.lookAt(center);
          camera.updateMatrixWorld();
          renderer.render(scene,camera);
          bodies.forEach((b,i)=>{
            const pos=b.group.position.clone();pos.y+=b.radius*scale()*1.25;
            pos.project(camera);
            const show=(labels||selected===i)&&pos.z>-1&&pos.z<1&&Math.abs(pos.x)<.96&&Math.abs(pos.y)<.94;
            b.label.hidden=!show;
            if(show){b.label.style.left=(pos.x*.5+.5)*100+"%";b.label.style.top=(-pos.y*.5+.5)*100+"%";}
          });
          $("hdStatus").textContent="SOLAR SYSTEM · "+Math.floor(day)+"일 경과";
          frameCount++;
        }
      }else keys.clear();
      requestAnimationFrame(frame);
    }
    updateBodies();reset();modeUI();
    requestAnimationFrame(frame);
  }
  sync();
})();

;
// ===== UNIVERSE LAB · 방향키 및 화면 이동 버튼 =====
(() => {
  const $ = id => document.getElementById(id);
  const root = $("explore");
  const solar = $("hdSolar");
  const view = $("hdView");
  const move = $("hdMove");
  const mode = $("hdMode");
  if (!root || !solar || !view || !move || !mode || $("hdModeQuick")) return;

  const style = document.createElement("style");
  style.textContent = `
    #hdView #hdMove {
      position:absolute;
      left:10px;
      bottom:10px;
      margin:0;
      z-index:5;
      display:grid;
      grid-template-areas:
        ". forward . ascend"
        "left back right descend";
      grid-template-columns:repeat(4,42px);
      gap:5px;
      touch-action:none;
    }
    #hdView #hdMove button {
      padding:0;
      width:42px;
      height:42px;
      font-size:20px;
      background:#14243be8;
      border:1px solid #7894bf;
      touch-action:none;
      user-select:none;
      -webkit-user-select:none;
    }
    #hdView #hdMove button:active {background:#476da9}
    #hdView [data-key="KeyW"]{grid-area:forward}
    #hdView [data-key="KeyS"]{grid-area:back}
    #hdView [data-key="KeyA"]{grid-area:left}
    #hdView [data-key="KeyD"]{grid-area:right}
    #hdView [data-key="KeyE"]{grid-area:ascend}
    #hdView [data-key="KeyQ"]{grid-area:descend}
    #hdModeQuick {
      position:absolute;
      right:10px;
      bottom:10px;
      z-index:5;
      padding:10px;
      font-size:12px;
      background:#14243be8;
    }
    @media(max-width:360px){
      #hdView #hdMove {
        grid-template-columns:repeat(4,36px);
      }
      #hdView #hdMove button {
        width:36px;height:38px;
      }
    }
  `;
  document.head.append(style);

  view.append(move);

  const symbols = {
    KeyW:["↑","앞으로"],
    KeyS:["↓","뒤로"],
    KeyA:["←","왼쪽"],
    KeyD:["→","오른쪽"],
    KeyE:["⤒","위로"],
    KeyQ:["⤓","아래로"]
  };

  move.querySelectorAll("button").forEach(b=>{
    const [symbol,label] = symbols[b.dataset.key];
    b.textContent = symbol;
    b.title = label;
    b.setAttribute("aria-label",label);
  });

  const quick = document.createElement("button");
  quick.id = "hdModeQuick";
  quick.onclick = ()=>mode.click();
  view.append(quick);

  const active = () => !root.hidden && !solar.hidden && !move.hidden && !caExplorerDetails.isOpen();

  function update(){
    quick.textContent = move.hidden ? "✥ 자유 이동" : "◎ 관찰 모드";
    if(!move.hidden){
      const help = $("hdHelp");
      const message = "방향키: 이동 · 스페이스바: 위 · Shift: 아래 · 드래그: 시점 회전";
      if(help.textContent !== message) help.textContent = message;
    }
  }

  new MutationObserver(update).observe(move,{
    attributes:true,attributeFilter:["hidden"]
  });
  update();

  const keyMap = {
    ArrowUp:"KeyW",
    ArrowDown:"KeyS",
    ArrowLeft:"KeyA",
    ArrowRight:"KeyD",
    Space:"KeyE",
    ShiftLeft:"KeyQ",
    ShiftRight:"KeyQ",
    " ":"KeyE",
    Shift:"KeyQ"
  };
  const held = new Map();

  window.addEventListener("keydown",e=>{
    const source = e.code || e.key;
    const key = keyMap[source] || keyMap[e.key];
    if(!key || !active() || e.metaKey || e.ctrlKey || e.altKey) return;
    if(e.target instanceof Element &&
      e.target.closest("input,textarea,select,[contenteditable]")) return;
    const canvas = view.querySelector("canvas");
    if(!canvas) return;
    e.preventDefault();
    if(held.has(source)) return;
    held.set(source,key);
    canvas.dispatchEvent(new KeyboardEvent("keydown",{
      code:key,bubbles:true,cancelable:true
    }));
  },true);

  window.addEventListener("keyup",e=>{
    const source = e.code || e.key;
    const key = held.get(source);
    if(!key) return;
    held.delete(source);
    if(active()) e.preventDefault();
    if(![...held.values()].includes(key)){
      window.dispatchEvent(new KeyboardEvent("keyup",{code:key}));
    }
  },true);

  function release(){
    for(const key of new Set(held.values())){
      window.dispatchEvent(new KeyboardEvent("keyup",{code:key}));
    }
    held.clear();
  }

  window.addEventListener("blur",release);
  new MutationObserver(()=>{if(!active()) release();}).observe(root,{
    attributes:true,attributeFilter:["hidden"]
  });
  new MutationObserver(()=>{if(!active()) release();}).observe(solar,{
    attributes:true,attributeFilter:["hidden"]
  });
  new MutationObserver(()=>{if(!active()) release();}).observe(move,{
    attributes:true,attributeFilter:["hidden"]
  });
})();

;
// ===== COSMIC ATLAS · ALPHA 0.6 =====
// ALPHA 0.5 script.js 맨 아래에 한 번 추가
(() => {
  if (typeof groups === "undefined" || typeof objects === "undefined") return;
  if (document.getElementById("ca06Notice")) return;

  function add(group, icon, list) {
    let g = groups.findIndex(row => row[0] === group);
    if (g < 0) {
      g = groups.length;
      groups.push([group, icon, []]);
    }
    const row = groups[g];
    list.forEach(name => {
      if (row[2].includes(name)) return;
      const i = row[2].length;
      row[2].push(name);
      objects.push({id:g+"-"+i,group,icon:row[1],name});
    });
  }

  // 공식 별자리 88개 (기존 14개는 유지)
  const constellations = [
    "안드로메다","공기펌프","극락조","물병","독수리","제단",
    "양","마차부","목동","조각칼","기린","게",
    "사냥개","큰개","작은개","염소","용골","카시오페이아",
    "센타우루스","세페우스","고래","카멜레온","컴퍼스","비둘기",
    "머리털","남쪽왕관","북쪽왕관","까마귀","컵","남십자",
    "백조","돌고래","황새치","용","조랑말","에리다누스",
    "화로","쌍둥이","두루미","헤르쿨레스","시계","바다뱀",
    "물뱀","인디언","도마뱀","사자","작은사자","토끼",
    "천칭","이리","살쾡이","거문고","멘사","현미경",
    "외뿔소","파리","직각자","팔분의","뱀주인","오리온",
    "공작","페가수스","페르세우스","봉황","화가","물고기",
    "남쪽물고기","고물","나침반","그물","화살","궁수",
    "전갈","조각가","방패","뱀","육분의","황소",
    "망원경","삼각형","남쪽삼각형","큰부리새","큰곰","작은곰",
    "돛","처녀","날치","여우"
  ];
  add("별자리","✦",constellations.map(n=>n+"자리"));

  // 대표 항성: 태양 및 밤하늘의 별 50개
  add("항성","✧",[
    "태양","시리우스 (Sirius)","카노푸스 (Canopus)",
    "아르크투루스 (Arcturus)","베가 (Vega)","카펠라 (Capella)",
    "리겔 (Rigel)","프로키온 (Procyon)","베텔게우스 (Betelgeuse)",
    "아케르나르 (Achernar)","하다르 (Hadar)","알타이르 (Altair)",
    "아크룩스 (Acrux)","알데바란 (Aldebaran)","안타레스 (Antares)",
    "스피카 (Spica)","폴룩스 (Pollux)","포말하우트 (Fomalhaut)",
    "데네브 (Deneb)","미모사 (Mimosa)","레굴루스 (Regulus)",
    "아다라 (Adhara)","카스토르 (Castor)","가크룩스 (Gacrux)",
    "샤울라 (Shaula)","벨라트릭스 (Bellatrix)","엘나트 (Elnath)",
    "미아플라키두스 (Miaplacidus)","알닐람 (Alnilam)","알나이르 (Alnair)",
    "알니탁 (Alnitak)","알리오트 (Alioth)","두베 (Dubhe)",
    "미르파크 (Mirfak)","웨젠 (Wezen)","카우스 아우스트랄리스 (Kaus Australis)",
    "사르가스 (Sargas)","아비오르 (Avior)","알카이드 (Alkaid)",
    "북극성 (Polaris)","알페라츠 (Alpheratz)","메라크 (Merak)",
    "페크다 (Phecda)","메그레즈 (Megrez)","미자르 (Mizar)",
    "알비레오 (Albireo)","코카브 (Kochab)","라살하게 (Rasalhague)",
    "알골 (Algol)","마르카브 (Markab)","셰다르 (Schedar)"
  ]);

  add("왜행성","◍",[
    "세레스 (Ceres)","명왕성 (Pluto)","하우메아 (Haumea)",
    "마케마케 (Makemake)","에리스 (Eris)"
  ]);

  add("위성","◐",[
    "이오 (Io)","유로파 (Europa)","가니메데 (Ganymede)",
    "칼리스토 (Callisto)","타이탄 (Titan)","레아 (Rhea)",
    "이아페투스 (Iapetus)","디오네 (Dione)","트리톤 (Triton)"
  ]);

  add("소행성","◈",[
    "베스타 (4 Vesta)","팔라스 (2 Pallas)","히기에이아 (10 Hygiea)",
    "유노 (3 Juno)","에로스 (433 Eros)"
  ]);

  add("혜성","☄",[
    "핼리 혜성 (1P/Halley)","엥케 혜성 (2P/Encke)",
    "템펠 1 혜성 (9P/Tempel 1)","비르타넨 혜성 (46P/Wirtanen)",
    "추류모프-게라시멘코 혜성 (67P)",
    "헤일-밥 혜성 (C/1995 O1)","니오와이즈 혜성 (C/2020 F3)"
  ]);

  // 메시에 목록 분류. 기존 메시에 항목은 건너뜀.
  const messierGroups = [
    ["성운","✺",[1,8,16,17,20,27,42,43,57,76,78,97]],
    ["은하","◉",[31,32,33,49,51,58,59,60,61,63,64,65,66,74,77,
      81,82,83,84,85,86,87,88,89,90,91,94,95,96,98,99,100,101,
      102,104,105,106,108,109,110]],
    ["성단","⁙",[2,3,4,5,6,7,9,10,11,12,13,14,15,18,19,21,22,23,
      25,26,28,29,30,34,35,36,37,38,39,41,44,45,46,47,48,50,52,
      53,54,55,56,62,67,68,69,70,71,72,75,79,80,92,93,103,107]],
    ["기타 천체","⋆",[24,40,73]]
  ];

  const globular = new Set([2,3,4,5,9,10,12,13,14,15,19,22,28,30,
    53,54,55,56,62,68,69,70,71,72,75,79,80,92,107]);

  const messierNames = {
    6:"나비 성단",7:"프톨레마이오스 성단",11:"야생오리 성단",
    17:"오메가 성운",24:"작은 궁수자리 별구름",27:"아령 성운",
    40:"비네케 4 이중성",43:"드 메랑 성운",
    63:"해바라기 은하",64:"검은눈 은하",
    73:"네 별의 별무리",76:"작은 아령 성운",
    81:"보데 은하",82:"시가 은하",83:"남쪽 바람개비 은하",
    87:"처녀자리 A 은하",97:"올빼미 성운",
    101:"바람개비 은하",102:"스핀들 은하 (NGC 5866, 후보)",
    110:"안드로메다 위성 은하"
  };

  const messierSeen = new Set();
  objects.forEach(o=>{
    const match = o.name.match(/\bM\s*(\d{1,3})\b/i);
    if(match) messierSeen.add(Number(match[1]));
  });

  messierGroups.forEach(([group,icon,numbers])=>{
    const names = [];
    numbers.forEach(n=>{
      if(messierSeen.has(n)) return;
      const name = messierNames[n] ||
        (group==="성단"?(globular.has(n)?"구상성단":"산개성단"):group);
      names.push("M"+n+" "+name);
      messierSeen.add(n);
    });
    add(group,icon,names);
  });

  // 메시에 목록 이외의 대표 심우주 천체
  add("성운","✺",[
    "말머리 성운 (B33)","불꽃 성운 (NGC 2024)",
    "카리나 성운 (NGC 3372)","타란툴라 성운 (NGC 2070)",
    "나선 성운 (NGC 7293)","고양이눈 성운 (NGC 6543)",
    "북아메리카 성운 (NGC 7000)"
  ]);

  add("은하","◉",[
    "대마젤란은하 (LMC)","소마젤란은하 (SMC)",
    "조각가 은하 (NGC 253)","센타우루스 A (NGC 5128)",
    "바늘 은하 (NGC 4565)"
  ]);

  add("성단","⁙",[
    "오메가 센타우리 (NGC 5139)",
    "보석상자 성단 (NGC 4755)",
    "47 투카나이 (NGC 104)"
  ]);

  // 천문 현상
  add("천문 현상","◒",[
    "개기일식","부분일식","금환일식","혼성일식",
    "개기월식","부분월식","반영월식",
    "유성","사분의자리 유성우","거문고자리 유성우",
    "페르세우스자리 유성우","오리온자리 유성우",
    "사자자리 유성우","쌍둥이자리 유성우",
    "오로라","행성의 합","달과 행성의 근접",
    "달에 의한 별·행성 엄폐",
    "수성의 태양면 통과","금성의 태양면 통과","슈퍼문"
  ]);

  // 기존 기록 ID는 유지하면서 카테고리 순으로 표시
  const order = new Map(groups.map((row,i)=>[row[0],i]));
  objects.sort((a,b)=>order.get(a.group)-order.get(b.group));

  // 관측 대상 선택 목록 갱신
  const select = document.getElementById("objectSelect");
  const previous = select.value;
  select.replaceChildren(new Option("천체 또는 현상을 선택하세요",""));

  groups.forEach(([group])=>{
    const options = document.createElement("optgroup");
    options.label = group;
    objects.filter(o=>o.group===group).forEach(o=>{
      options.append(new Option(o.name,o.id));
    });
    select.append(options);
  });

  if(objects.some(o=>o.id===previous)){
    select.value = previous;
  }

  // 이름 및 버전 변경
  document.title = "COSMIC ATLAS";
  const brand = document.querySelector(".brand");
  if(brand) brand.textContent = "✦ COSMIC ATLAS";
  const version = document.querySelector(".version");
  if(version) version.textContent = "ALPHA 0.6";
  const hero = document.querySelector(".hero h1");
  if(hero) hero.innerHTML = "COSMIC<br>ATLAS";

  // 지역, 장비, 시기에 따라 관측할 수 없는 대상이 있음을 안내
  const notice = document.createElement("p");
  notice.id = "ca06Notice";
  notice.className = "muted";
  notice.style.fontSize = "12px";
  notice.textContent =
    "전 세계 관측 대상 도감입니다. 일부는 남반구, 특정 시기 또는 전문 관측 장비가 필요합니다.";
  const catalog = document.getElementById("catalog");
  catalog.before(notice);

  // 태양 및 일식 관측 안전 안내
  const safety = document.createElement("p");
  safety.className = "muted";
  safety.style.fontSize = "12px";
  safety.style.color = "#ffd18f";
  safety.innerHTML =
    '☀ 태양·일식은 맨눈이나 일반 선글라스로 직접 보지 마세요. 카메라·망원경은 전문가 안내에 따라 장비 앞쪽에 전용 태양 필터를 장착하거나, 간접 투영된 영상만 촬영하세요. <a href="https://science.nasa.gov/eclipses/safety/" target="_blank" rel="noopener noreferrer" style="color:inherit">NASA 안전 안내</a>';
  const form = document.getElementById("captureForm");
  form.prepend(safety);

  // IndexedDB의 이름이나 기존 기록은 변경하지 않음
  render();
})();

;
// ===== COSMIC ATLAS · ALPHA 0.7 =====
// 후면 카메라 + 기기 내 천체 위치 대조 + 참고 이미지 해금
(() => {
  const $=id=>document.getElementById(id);
  const capture=$("capture"), form=$("captureForm");
  if(!$("ca06Notice")||!capture||!form||$("caScanner"))return;
  document.querySelector(".version").textContent="ALPHA 0.7";

  const el=(tag,cls,txt)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(txt!==undefined)node.textContent=txt;
    return node;
  };
  const css=el("style");
  css.textContent=`
    #caScanner .ca-view{position:relative;background:#02040a;border:1px solid #405679;border-radius:16px;overflow:hidden;aspect-ratio:4/3;display:grid;place-items:center}
    #caScanner video{width:100%;height:100%;position:absolute;inset:0;object-fit:contain}
    #caReticle{position:absolute;top:50%;left:50%;width:62px;height:62px;transform:translate(-50%,-50%);border:1px solid #a8d7ff;border-radius:50%;pointer-events:none}
    #caReticle:before,#caReticle:after{content:"";position:absolute;top:50%;left:50%;background:#a8d7ff;transform:translate(-50%,-50%)}
    #caReticle:before{width:14px;height:1px}#caReticle:after{width:1px;height:14px}
    #caStatus{padding:11px;border:1px solid #344966;border-radius:10px}
    #caResult .ca-reference img{max-height:340px;object-fit:contain}
    .ca-reference{width:100%;min-width:0}
    .ca-reference img{width:100%;aspect-ratio:4/3;object-fit:contain;background:#040710;border-radius:9px}
    .ca-reference small{overflow-wrap:anywhere}
    .ca-reference a{color:#a8c4ff;font-size:11px}
    #caScan{width:100%}
  `;
  document.head.append(css);

  // 기존 사진 저장 화면은 비활성화. 기존 관측 기록은 삭제하지 않는다.
  form.hidden=true;
  form.onsubmit=e=>e.preventDefault();
  ["camera","gallery"].forEach(id=>{if($(id)){$(id).onchange=null;$(id).disabled=true;}});
  photo="";
  imageToken++;
  if($("photoPreview"))$("photoPreview").removeAttribute("src");
  capture.querySelector("h1").textContent="천체 스캔";
  const intro=capture.querySelector("p");
  if(intro)intro.textContent="밤하늘의 천체를 중앙에 맞춘 뒤 촬영하세요. 촬영된 영상은 저장하거나 전송하지 않습니다.";

  const scanner=el("div","panel");
  scanner.id="caScanner";
  scanner.innerHTML=`
    <div class="ca-view">
      <video id="caVideo" playsinline muted autoplay hidden></video>
      <span id="caStartHint" class="muted">카메라를 켜 주세요.</span>
      <div id="caReticle" hidden></div>
    </div>
    <div class="actions">
      <button id="caCamera">후면 카메라 켜기</button>
      <button id="caSensors">위치 · 방향 센서 허용</button>
    </div>
    <p id="caStatus" role="status" class="muted">스마트폰 후면 카메라와 위치·방향 권한이 필요합니다.</p>
    <button id="caScan" class="primary" disabled>◎ 촬영 및 인식</button>
    <p class="muted" style="font-size:12px">실험적 위치 기반 인식: 달의 위상, 밝은 행성, 주요 밝은 별. 센서 오차와 촬영 조건에 따라 인식되지 않거나 잘못 추정할 수 있습니다. 별자리·성운·은하·일식 등은 추후 지원 예정입니다.</p>
    <p style="color:#ffd18f;font-size:12px">☀ 이 스캐너는 밤에만 사용하세요. 태양을 직접 보거나 필터 없이 카메라·망원경을 향하게 하지 마세요. <a style="color:inherit" href="https://science.nasa.gov/eclipses/safety/" target="_blank" rel="noopener noreferrer">NASA 안전 안내</a></p>
    <div id="caResult" hidden></div>`;
  form.before(scanner);

  // 공개 참고 이미지: Wikimedia의 자유 라이선스 이미지만 요청
  const moonFiles={
    "초승달":"A waxing crescent Moon is pictured from the station 2.jpg",
    "상현달":"First Quarter Moon in Kurseong September 2026 by Paramanu Sarkar.jpg",
    "차오르는 달":"Waxing Gibbous Moon ISS068-E-14553.jpg",
    "보름달":"AS11-44-6667 - Full Moon Photographed From Apollo 11 Spacecraft.jpg",
    "기우는 달":"The waning gibbous Moon.jpg",
    "하현달":"Last Quarter Moon at Ramadan.jpg",
    "그믐달":"A Waning Crescent Moon Above Italy (iss071e256627).jpg"
  };
  const planetWiki={
    "수성":"Mercury (planet)","금성":"Venus","화성":"Mars",
    "목성":"Jupiter","토성":"Saturn","천왕성":"Uranus",
    "해왕성":"Neptune","태양":"Sun"
  };
  const starWiki={
    Mimosa:"Mimosa (star)",Hadar:"Beta Centauri",
    Acrux:"Acrux",Pollux:"Pollux (star)",Castor:"Castor (star)"
  };
  const references=new Map();
  async function wiki(host,params){
    const url="https://"+host+"/w/api.php?"+new URLSearchParams({
      action:"query",format:"json",formatversion:"2",origin:"*",...params
    });
    const response=await fetch(url,{credentials:"omit"});
    if(!response.ok)throw Error("이미지 서비스 연결 실패");
    const data=await response.json();
    return data.query?.pages?.[0];
  }
  const textOnly=s=>new DOMParser().parseFromString(s||"","text/html").body.textContent.trim();
  function reference(o){
    if(references.has(o.id))return references.get(o.id);
    const promise=(async()=>{
      let file=moonFiles[o.name],host="en.wikipedia.org";
      if(!file){
        const m=o.name.match(/\bM\s*(\d{1,3})\b/);
        const star=o.name.match(/\(([^()]+)\)$/);
        let title=planetWiki[o.name]||(m?"Messier "+m[1]:null);
        if(!title&&o.group==="항성"&&star)title=starWiki[star[1]]||star[1];
        if(!title){host="ko.wikipedia.org";title=o.name.replace(/\s*\([^()]+\)$/,"");}
        const page=await wiki(host,{
          titles:title,redirects:"1",prop:"pageimages|pageprops",
          piprop:"name",pilicense:"free"
        });
        if(!page||page.missing||page.pageprops?.disambiguation!==undefined||!page.pageimage)return null;
        file=page.pageimage;
      }
      const pg=await wiki("commons.wikimedia.org",{
        titles:"File:"+file.replace(/^File:/,""),
        prop:"imageinfo",iiprop:"url|extmetadata",iiurlwidth:"640"
      });
      const info=pg?.imageinfo?.[0],meta=info?.extmetadata;
      if(!info||!meta)return null;
      const src=info.thumburl||info.url;
      const license=textOnly(meta.LicenseShortName?.value);
      if(!/^https:\/\/upload\.wikimedia\.org\//.test(src||""))return null;
      if(!/^(CC BY(?:-SA)?(?: |$)|CC0|Public domain|PDM)/i.test(license))return null;
      const artist=textOnly(meta.Artist?.value)||textOnly(meta.Credit?.value)||"Wikimedia Commons";
      const title=pg.title||"File:"+file;
      return {src,license,artist,link:"https://commons.wikimedia.org/wiki/"+encodeURIComponent(title.replace(/ /g,"_"))};
    })().catch(()=>null);
    references.set(o.id,promise);
    return promise;
  }

  function refPicture(o){
    const area=el("div","ca-reference");
    const preview=el("div","empty-photo",o.icon);
    const caption=el("small","","대표 이미지 불러오는 중…");
    area.append(preview,caption);
    reference(o).then(ref=>{
      if(!ref){
        caption.textContent="참고 이미지를 찾지 못했어요.";
        const b=el("button","","다시 불러오기");
        b.onclick=()=>{
          references.delete(o.id);
          area.replaceWith(refPicture(o));
        };
        area.append(b);return;
      }
      const img=el("img");
      img.alt=o.name+" 참고 이미지";
      img.loading="lazy";
      img.referrerPolicy="no-referrer";
      img.onerror=()=>{
        img.replaceWith(el("div","empty-photo",o.icon));
        caption.textContent="이미지를 표시하지 못했어요.";
      };
      img.src=ref.src;
      preview.replaceWith(img);
      caption.textContent="도감 참고 이미지 · "+ref.artist;
      const link=el("a","",ref.license+" · 원본/출처");
      link.href=ref.link;link.target="_blank";link.rel="noopener noreferrer";
      area.append(link);
    });
    return area;
  }

  // 카탈로그와 관측 일지는 촬영 사진 대신 대표 이미지를 표시
  recordTile=function(r,deletable=false){
    const o=objectById(r.objectId),tile=el("article","tile found");
    tile.append(refPicture(o),el("h3","",o.name),el("small","",r.date));
    if(r.place||r.note)tile.append(el("p","muted",[r.place,r.note].filter(Boolean).join(" · ")));
    if(deletable){
      const b=el("button","","발견 기록 삭제");
      b.onclick=async()=>{
        if(writing||!confirm("이 발견 기록을 삭제할까요?"))return;
        writing=true;
        try{const next=records.filter(x=>x.id!==r.id);await persist(next);records=next;render();}
        catch(e){alert("삭제하지 못했어요.");}finally{writing=false;}
      };
      tile.append(b);
    }
    return tile;
  };
  renderAtlas=function(){
    $("filters").replaceChildren();
    for(const name of ["전체",...groups.map(g=>g[0])]){
      const b=el("button",name===category?"active":"",name);
      b.onclick=()=>{category=name;renderAtlas();};
      $("filters").append(b);
    }
    const found=distinct(),q=$("search").value.trim().toLowerCase();
    const list=objects.filter(o=>(category==="전체"||o.group===category)&&
      (!q||o.name.toLowerCase().includes(q))&&(!$("onlyFound").checked||found.has(o.id)));
    $("catalog").replaceChildren();
    for(const o of list){
      const unlocked=found.has(o.id);
      const tile=el("article","tile"+(unlocked?" found":""));
      tile.append(unlocked?refPicture(o):el("div","empty-photo","🔒"),
        el("small","",o.group),el("h3","",o.name),
        el("span",unlocked?"tag":"muted",unlocked?"발견 완료":"미발견"));
      const b=el("button","",unlocked?"다시 관측하기":"천체 스캔");
      b.onclick=()=>showPage("capture");
      tile.append(b);$("catalog").append(tile);
    }
    if(!list.length)$("catalog").append(el("p","muted","해당하는 천체가 없어요."));
  };
  $("search").oninput=renderAtlas;
  $("onlyFound").onchange=renderAtlas;
  // 기존 백업과 새 백업 모두 지원. 새 백업에는 사진을 넣지 않는다.
  const clean=r=>({id:r.id,objectId:r.objectId,date:r.date,
    place:typeof r.place==="string"?r.place:"",
    note:typeof r.note==="string"?r.note:""});
  $("backup").onclick=()=>{
    const blob=new Blob([JSON.stringify({version:2,records:records.map(clean)})],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=el("a");
    a.href=url;a.download="cosmic-atlas-"+dateToday()+".json";
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
    $("backupMessage").textContent="사진 없는 발견 기록을 백업했어요.";
  };
  $("restore").onchange=async e=>{
    const f=e.target.files[0];e.target.value="";
    if(!f||writing)return;writing=true;
    try{
      const data=JSON.parse(await f.text());
      if(![1,2].includes(data.version)||!Array.isArray(data.records)||
        !data.records.every(r=>r&&typeof r.id==="string"&&objectById(r.objectId)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)))throw Error("invalid");
      if(!confirm("발견 기록을 합칠까요? 사진은 가져오지 않습니다."))return;
      const merged=new Map(records.map(r=>[r.id,r]));
      data.records.forEach(r=>{if(!merged.has(r.id))merged.set(r.id,clean(r));});
      const next=[...merged.values()];await persist(next);records=next;render();
      $("backupMessage").textContent="발견 기록 복원 완료!";
    }catch(e){$("backupMessage").textContent="백업 파일을 복원하지 못했어요.";}
    finally{writing=false;}
  };

  // 실제 천체의 위치를 계산하는 무료 Astronomy Engine
  let enginePromise=null;
  function engine(){
    if(window.Astronomy)return Promise.resolve(window.Astronomy);
    if(enginePromise)return enginePromise;
    enginePromise=new Promise((resolve,reject)=>{
      const script=el("script");
      script.src="https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js";
      script.onload=()=>window.Astronomy?resolve(window.Astronomy):reject(Error("엔진 없음"));
      script.onerror=()=>reject(Error("천문 계산 엔진 연결 실패"));
      document.head.append(script);
    }).catch(e=>{enginePromise=null;throw e;});
    return enginePromise;
  }
  // RA(시간), Dec(도), J2000. 대표 밝은 별을 대조 대상으로 사용.
  const bright=[
    ["시리우스",6.7525,-16.7161],["카노푸스",6.3992,-52.6957],
    ["아르크투루스",14.2610,19.1824],["베가",18.6156,38.7837],
    ["카펠라",5.2782,45.998],["리겔",5.2423,-8.2016],
    ["프로키온",7.6550,5.225],["아케르나르",1.6286,-57.2368],
    ["베텔게우스",5.9195,7.407],["하다르",14.0637,-60.373],
    ["아크룩스",12.4433,-63.0991],["알타이르",19.8464,8.8683],
    ["알데바란",4.5987,16.5093],["스피카",13.4199,-11.1613],
    ["안타레스",16.4901,-26.432],["폴룩스",7.7553,28.0262],
    ["포말하우트",22.9608,-29.6222],["미모사",12.7953,-59.6888],
    ["데네브",20.6905,45.2803],["레굴루스",10.1395,11.9672],
    ["북극성",2.5303,89.2641],["카스토르",7.5767,31.8883],
    ["벨라트릭스",5.4189,6.3497],["엘나트",5.4382,28.607],
    ["알닐람",5.6036,-1.2019],["알니탁",5.6793,-1.9426],
    ["알파 센타우리",14.6601,-60.835] // 혼동 방지용, 현재 등록 대상 아님
  ];
  const planets=[
    ["수성","Mercury"],["금성","Venus"],["화성","Mars"],
    ["목성","Jupiter"],["토성","Saturn"],["천왕성","Uranus"],["해왕성","Neptune"]
  ];
  const deg=Math.PI/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const unit=(az,alt)=>[Math.cos(alt*deg)*Math.sin(az*deg),Math.cos(alt*deg)*Math.cos(az*deg),Math.sin(alt*deg)];
  const angle=(a,b)=>Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1))/deg;
  const moonName=p=>["","초승달","상현달","차오르는 달","보름달","기우는 달","하현달","그믐달"][Math.round(p/45)%8];

  function targets(A,date,location,aim){
    const obs=new A.Observer(location.latitude,location.longitude,0);
    const result=[];
    function position(body){
      const eq=A.Equator(body,date,obs,true,true);
      return A.Horizon(date,obs,eq.ra,eq.dec,"normal");
    }
    const sun=position(A.Body.Sun);
    if(sun.altitude>-6)return {daylight:true,list:[]};
    function push(name,h,allowed){
      if(h.altitude<10)return;
      const o=objects.find(x=>x.name===name||x.name.startsWith(name+" ("));
      result.push({name,object:o,allowed:!!o&&allowed,distance:angle(aim,unit(h.azimuth,h.altitude))});
    }
    const phase=A.MoonPhase(date);
    const moon=position(A.Body.Moon);
    push(moonName(phase)||"삭 (관측 제외)",moon,!!moonName(phase));
    planets.forEach(([name,body])=>{
      push(name,position(A.Body[body]),!["Uranus","Neptune"].includes(body));
    });
    bright.forEach(([name,ra,dec])=>{
      A.DefineStar(A.Body.Star1,ra,dec,1000);
      push(name,position(A.Body.Star1),true);
    });
    result.sort((a,b)=>a.distance-b.distance);
    return {daylight:false,list:result};
  }

  // 카메라와 방향 센서: GPS는 세션 동안만 메모리에 유지한다.
  const video=$("caVideo"),status=$("caStatus");
  let stream=null,location=null,sensor=false,samples=[],scanning=false,epoch=0,rear=false,cameraStarting=false;
  function say(text){status.textContent=text;}
  function stopCamera(){
    epoch++;
    if(stream)stream.getTracks().forEach(t=>t.stop());
    stream=null;rear=false;video.srcObject=null;video.hidden=true;
    $("caReticle").hidden=true;$("caStartHint").hidden=false;
    $("caCamera").textContent="후면 카메라 켜기";$("caScan").disabled=true;
  }
  $("caCamera").onclick=async()=>{
    if(stream){stopCamera();return;}
    if(cameraStarting)return;
    if(!navigator.mediaDevices?.getUserMedia){say("카메라를 지원하는 HTTPS 브라우저에서 실행하세요.");return;}
    const ticket=epoch;
    cameraStarting=true;
    $("caCamera").disabled=true;
    try{
      const next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
      if(ticket!==epoch||capture.hidden){next.getTracks().forEach(t=>t.stop());return;}
      stream=next;rear=true;
      video.srcObject=stream;video.hidden=false;
      $("caStartHint").hidden=true;$("caReticle").hidden=false;
      await video.play();
      if(ticket!==epoch||capture.hidden)return;
      $("caCamera").textContent="카메라 끄기";$("caScan").disabled=false;
      say("천체를 십자선 중앙에 맞춰 주세요. 위치·방향 센서도 허용해야 합니다.");
    }catch(e){
      stopCamera();
      say("후면 카메라에 접근하지 못했어요. 스마트폰에서 앱을 열고 카메라 권한을 확인해 주세요.");
    }finally{cameraStarting=false;$("caCamera").disabled=false;}
  };
  function direction(e){
    if(!sensor||capture.hidden||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    let a=e.alpha,accuracy=5;
    if(Number.isFinite(e.webkitCompassHeading)){
      accuracy=e.webkitCompassAccuracy;
      if(!Number.isFinite(accuracy)||accuracy<0||accuracy>15||Math.abs(e.gamma)>15||e.beta<60)return;
      a=-e.webkitCompassHeading;
    }else if(!e.absolute)return;
    if(!Number.isFinite(a))return;
    const b=e.beta*deg,g=e.gamma*deg; a*=deg;
    const v=[-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),
      -Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g),
      -Math.cos(b)*Math.cos(g)];
    const t=Date.now();
    samples.push({v,t,accuracy});
    samples=samples.filter(s=>t-s.t<900).slice(-20);
  }
  window.addEventListener("deviceorientationabsolute",direction);
  window.addEventListener("deviceorientation",direction);
  $("caSensors").onclick=async()=>{
    const ticket=epoch;
    location=null;sensor=false;samples=[];
    try{
      if(typeof DeviceOrientationEvent==="undefined")throw Error("센서 없음");
      let permission="granted";
      if(typeof DeviceOrientationEvent.requestPermission==="function"){
        permission=await DeviceOrientationEvent.requestPermission(true);
      }
      if(ticket!==epoch||capture.hidden)return;
      sensor=permission==="granted";samples=[];
      if(!sensor)throw Error("센서 권한 거부");
      if(!navigator.geolocation)throw Error("위치 기능 없음");
      say("위치 확인 중… 위치와 방향은 저장하거나 서버로 보내지 않습니다.");
      navigator.geolocation.getCurrentPosition(p=>{
        if(ticket!==epoch||capture.hidden)return;
        if(!Number.isFinite(p.coords.latitude)||!Number.isFinite(p.coords.longitude)||p.coords.accuracy>5000){say("위치 정확도가 낮아 인식을 시작할 수 없어요.");return;}
        location=p.coords;
        say("센서 준비 완료. 휴대폰을 세로로 들고 밤하늘의 목표를 중앙에 맞추세요.");
      },()=>{
        if(ticket===epoch)say("위치 권한이 필요합니다. 브라우저 설정을 확인해 주세요.");
      },{enableHighAccuracy:true,maximumAge:60000,timeout:15000});
      engine().catch(()=>{});
    }catch(e){say("방향 센서를 사용할 수 없어요. 권한과 휴대폰 지원 여부를 확인하세요.");}
  };
  function stableAim(){
    const now=Date.now(),s=samples.filter(x=>now-x.t<900);
    if(s.length<4||now-s[s.length-1].t>400)return null;
    const avg=s.reduce((v,x)=>v.map((a,i)=>a+x.v[i]),[0,0,0]);
    const len=Math.hypot(...avg);if(!len)return null;
    const v=avg.map(a=>a/len);
    if(Math.max(...s.map(x=>angle(v,x.v)))>2.5)return null;
    if(Math.max(...s.map(x=>x.accuracy))>10)return null;
    if(v[2]<Math.sin(10*deg))return null;
    return v;
  }

  // 사진 대신 두 프레임의 중앙 밝기만 분석하고 즉시 버린다.
  function evidence(){
    if(!video.videoWidth||!video.videoHeight)return null;
    const size=Math.min(320,video.videoWidth,video.videoHeight);
    const c=el("canvas");c.width=c.height=size;
    const ctx=c.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(video,(video.videoWidth-size)/2,(video.videoHeight-size)/2,size,size,0,0,size,size);
    const data=ctx.getImageData(0,0,size,size).data;
    const hist=new Uint32Array(256),luma=new Uint8Array(size*size);
    for(let i=0;i<luma.length;i++){
      const k=i*4;
      const l=Math.round(data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722);
      luma[i]=l;hist[l]++;
    }
    let bg=0,n=0;
    while(bg<255&&(n+=hist[bg])<luma.length*.5)bg++;
    const threshold=Math.max(74,bg+43);
    let count=0,sx=0,sy=0;
    const r=size*.28,mid=size/2;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      if(Math.hypot(x-mid,y-mid)<=r&&luma[y*size+x]>=threshold){
        count++;sx+=x;sy+=y;
      }
    }
    c.width=c.height=0;
    return {ok:bg<95&&count>=2&&count<luma.length*.20&&Math.hypot(sx/count-mid,sy/count-mid)<size*.16,
      x:count?sx/count:0,y:count?sy/count:0};
  }

  async function unlock(o){
    const result=$("caResult");
    result.hidden=false;result.replaceChildren();
    const already=records.some(r=>r.objectId===o.id);
    if(!already){
      if(writing)throw Error("기록 처리 중");
      writing=true;
      try{
        const r={id:crypto.randomUUID?.()||Date.now()+"-"+Math.random(),objectId:o.id,date:dateToday(),place:"",note:""};
        const next=[...records,r];await persist(next);records=next;
      }finally{writing=false;}
    }
    result.append(el("h2","",already?"이미 발견한 천체":(db?"✦ 새로운 천체 발견!":"✦ 이번 세션에서 발견!")),
      el("h2","",o.name),el("p","muted","방향·시간 및 중앙 밝은 점을 대조한 추정 결과입니다. 촬영 사진은 저장하지 않았습니다."),
      refPicture(o));
    const button=el("button","primary","도감에서 보기");
    button.onclick=()=>{category=o.group;$("search").value="";showPage("atlas");};
    result.append(button);render();stopCamera();
  }

  $("caScan").onclick=async()=>{
    if(scanning||!stream||!rear)return;
    $("caResult").hidden=true;
    if(!location||!sensor){say("먼저 위치·방향 센서를 허용하세요.");return;}
    const aim=stableAim();
    if(!aim){say("방향 센서가 불안정해요. 휴대폰을 세로로 들고 목표를 중앙에 맞춘 채 잠시 멈춰 주세요.");return;}
    scanning=true;$("caScan").disabled=true;
    const ticket=epoch,date=new Date();
    try{
      say("천체의 예상 위치와 영상의 밝은 점을 비교하는 중…");
      const A=await engine();
      if(ticket!==epoch||capture.hidden||!stream)return;
      const currentAim=stableAim();
      if(!currentAim||angle(aim,currentAim)>2||Date.now()-date.getTime()>15000){say("카메라 방향이나 시간이 바뀌었어요. 다시 촬영해 주세요.");return;}
      const prediction=targets(A,date,location,aim);
      if(prediction.daylight){say("안전을 위해 밤하늘에서만 인식합니다. 해가 충분히 진 뒤 사용하세요.");return;}
      const [best,second]=prediction.list;
      if(!best||best.distance>3.5||!best.allowed||
        (second&&second.distance-best.distance<7)){
        say(best&&best.distance<18?"가능한 대상: "+best.name+" · 아직 확신할 수 없어 등록하지 않았어요.":"일치하는 밝은 천체를 찾지 못했어요.");
        return;
      }
      const a=evidence();
      await new Promise(r=>setTimeout(r,150));
      if(ticket!==epoch||capture.hidden||!stream)return;
      const b=evidence(),nowAim=stableAim();
      if(!a?.ok||!b?.ok||!nowAim||angle(aim,nowAim)>2||Math.hypot(a.x-b.x,a.y-b.y)>20){
        say("중앙에서 안정적인 밝은 점을 확인하지 못했어요. "+best.name+" 후보는 등록하지 않습니다.");return;
      }
      await unlock(best.object);
      say("인식 완료 · "+best.name+" · 사진은 저장하지 않았어요.");
    }catch(e){say("인식 또는 저장에 실패했어요. 연결이나 저장소를 확인한 뒤 다시 시도해 주세요.");console.warn("COSMIC ATLAS scan:",e);}
    finally{scanning=false;$("caScan").disabled=!stream;}
  };
  new MutationObserver(()=>{
    if(capture.hidden){
      epoch++;stopCamera();location=null;sensor=false;samples=[];
    }
  }).observe(capture,{attributes:true,attributeFilter:["hidden"]});
  window.addEventListener("pagehide",()=>{epoch++;stopCamera();location=null;sensor=false;samples=[];});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){epoch++;stopCamera();location=null;sensor=false;samples=[];}
  });

  const profileText=document.querySelector("#profile .panel p");
  if(profileText)profileText.textContent="새로운 기록에는 천체와 발견 날짜만 저장합니다. 촬영 사진 및 위치 정보는 저장하지 않습니다. 기존 버전에서 저장한 사진은 자동 삭제하지 않았습니다.";
  render();
})();

;
// ===== COSMIC ATLAS · 천체 스캔 메뉴 간소화 =====
(() => {
  const nav = document.querySelector('nav button[data-page="capture"]');
  const scanner = document.getElementById("caScanner");
  const camera = document.getElementById("caCamera");
  const sensors = document.getElementById("caSensors");
  const video = document.getElementById("caVideo");
  const capture = document.getElementById("capture");
  if(!nav || !scanner || !camera || !sensors || !video || !capture ||
    document.getElementById("caRetry")) return;

  nav.innerHTML = "⌖<span>천체 스캔</span>";
  nav.setAttribute("aria-label","천체 스캔");

  // 기존 버튼은 숨기되, 내부의 카메라/센서 처리 코드는 재사용
  const actions = camera.closest(".actions");
  if(actions) actions.hidden = true;

  const retry = document.createElement("button");
  retry.id = "caRetry";
  retry.textContent = "천체 스캔 시작";
  retry.className = "link";
  retry.style.cssText = "width:100%;margin:8px 0;font-size:12px;";
  document.getElementById("caScan").after(retry);

  let opening = false;
  const status = document.getElementById("caStatus");

  function updateRetry(){
    const issue = /권한이 필요|센서를 사용할 수 없|위치 정확도가 낮아|먼저 위치|카메라에 접근하지 못|카메라를 지원하는/.test(status.textContent);
    retry.hidden = opening || (!!video.srcObject && !issue);
  }

  const observer = new MutationObserver(updateRetry);
  observer.observe(video,{attributes:true,attributeFilter:["hidden"]});
  observer.observe(status,{childList:true,subtree:true,characterData:true});

  async function start(){
    if(opening || capture.hidden) return;
    opening = true;
    retry.disabled = true;
    retry.textContent = "카메라 연결 중…";
    updateRetry();

    try{
      // 사용자 클릭 중에 센서 권한을 먼저 요청한다.
      // 카메라가 이미 켜져 있다면 다시 끄지 않는다.
      const sensorTask = sensors.onclick();
      const cameraTask = video.srcObject ? Promise.resolve() : camera.onclick();
      await Promise.allSettled([sensorTask,cameraTask]);
    }finally{
      opening = false;
      retry.disabled = false;
      retry.textContent = video.srcObject ? "권한 다시 연결" : "스캔 시작 / 다시 연결";
      updateRetry();
    }
  }

  nav.addEventListener("click",()=>{
    if(!video.srcObject)start();
  });

  retry.onclick=start;
  updateRetry();
})();

// ===== COSMIC ATLAS · ALPHA 0.9.4 =====
(() => {
  document.querySelector(".version").textContent = "ALPHA 0.9.4";
  const homeScan=document.querySelector('.hero [data-page="capture"]');
  if(homeScan) {
    homeScan.textContent="⌖ 천체 스캔";
    homeScan.addEventListener("click",()=>{
      const retry=document.getElementById("caRetry");
      if(retry && !document.getElementById("caVideo").srcObject) retry.click();
    });
  }
  const profile=document.getElementById("profile");
  const panel=document.createElement("section");
  panel.className="panel";panel.id="caInstallPanel";
  panel.innerHTML='<h2>앱 설치</h2><p class="muted" id="caInstallHelp"></p><button id="caInstallButton" hidden>홈 화면에 설치</button><p class="muted" id="caOfflineStatus" role="status"></p>';
  profile.querySelector(".stats").after(panel);
  const help=panel.querySelector("#caInstallHelp"),btn=panel.querySelector("#caInstallButton"),status=panel.querySelector("#caOfflineStatus");
  const installed=()=>window.matchMedia("(display-mode: standalone)").matches || navigator.standalone===true;
  let pending=null;
  function update(){
    btn.hidden=installed()||!pending;
    help.textContent=installed()?"홈 화면에 설치된 앱으로 실행 중입니다.":pending?"버튼을 눌러 홈 화면에 설치하세요.":"아이폰: Safari 공유 메뉴에서 ‘홈 화면에 추가’를 선택하세요. 안드로이드: Chrome 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.";
  }
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();pending=event;update();
  });
  btn.onclick=async()=>{
    if(!pending)return;
    const prompt=pending;pending=null;
    try{await prompt.prompt();await prompt.userChoice;}catch(e){}
    update();
  };
  window.addEventListener("appinstalled",()=>{pending=null;update();});
  update();
  if("serviceWorker" in navigator && window.isSecureContext && location.protocol!=="file:"){
    navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(()=>{
      status.textContent="기본 도감과 기록 화면을 오프라인에서도 열 수 있어요. 천체 인식 엔진·고화질 행성·참고 사진은 인터넷 연결이 필요할 수 있습니다.";
    }).catch(()=>{status.textContent="오프라인 준비에 실패했습니다. 인터넷에 연결한 뒤 다시 열어 주세요.";});
  }else{
    status.textContent="홈 화면 설치 및 오프라인 실행은 HTTPS 웹사이트에서 지원됩니다.";
  }
})();

// ===== COSMIC ATLAS · 4-second procedural cinematic =====
// The opening is drawn on device; it uses no video file, network request or audio.
(() => {
  const layer=document.getElementById("caOpening");
  const canvas=document.getElementById("caOpeningCanvas");
  const logo=document.getElementById("caOpeningLogo");
  const skip=document.getElementById("caOpeningSkip");
  if(!layer||!canvas||!logo||!skip)return;
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx){layer.hidden=true;return;}
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const lerp=(a,b,t)=>a+(b-a)*t;
  let seed=195381;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(.000001,random())))*Math.cos(TAU*random());
  const farStars=Array.from({length:260},()=>({x:random(),y:random(),r:.35+random()**3*1.5,a:.18+random()*.8,c:random()}));
  const flight=Array.from({length:170},()=>({angle:random()*TAU,r:.035+random()*1.2,z:random(),a:.25+random()*.65}));
  let w=1,h=1,dpr=1,raf=0,timeout=0,closed=false,started=null;

  // Build a soft, original spiral galaxy sprite with dusty blue and violet arms.
  // Drawing this once keeps per-frame cost low.
  const galaxy=document.createElement("canvas");
  galaxy.width=1000;galaxy.height=680;
  const g=galaxy.getContext("2d");
  const gx=500,gy=340;
  const glow=(c,x,y,r,stops)=>{
    const q=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach(([p,col])=>q.addColorStop(p,col));
    c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);
  };
  if(g&&!reduce){
    g.save();g.translate(gx,gy);g.rotate(-.37);g.scale(1,.6);
    glow(g,0,0,410,[[0,"rgba(67,88,180,.32)"],[.45,"rgba(56,78,163,.12)"],[1,"rgba(14,20,59,0)"]]);
    g.globalCompositeOperation="lighter";
    for(let i=0;i<2300;i++){
      const r=12+random()**.77*410;
      const arm=i%4;
      const a=arm*TAU/4+r*.014+gaussian()*(.1+r*.00075);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      const size=2+random()**2*17+(r/410)*3;
      const opacity=(1-r/485)*(.01+random()*.05);
      const tone=i%7===0?"196,112,188":i%3===0?"110,126,255":"80,150,244";
      glow(g,x,y,size,[[0,"rgba("+tone+","+opacity+")"],[1,"rgba("+tone+",0)"]]);
    }
    for(let i=0;i<5200;i++){
      const r=10+random()**.9*425;
      const a=(i%4)*TAU/4+r*.014+gaussian()*.25;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      const opacity=(1-r/490)*(.12+random()*.57);
      g.fillStyle=i%7===0?"rgba(246,189,186,"+opacity+")":"rgba(173,206,255,"+opacity+")";
      const s=.35+random()**5*1.45;
      g.fillRect(x,y,s,s);
    }
    glow(g,0,0,135,[[0,"rgba(255,243,218,.97)"],[.08,"rgba(255,221,185,.82)"],[.22,"rgba(189,147,214,.36)"],[.48,"rgba(89,132,242,.10)"],[1,"rgba(70,100,220,0)"]]);
    g.restore();
  }

  // Layered atmosphere and cloud bands on a conceptual Earth-like sphere.
  const planet=document.createElement("canvas");
  planet.width=420;planet.height=420;
  const pc=planet.getContext("2d");
  if(pc&&!reduce){
    const n=420,R=183,cx=210,cy=210;
    // Precompute the noise lattice rather than evaluating trigonometric hashes for each pixel.
    const lattice=new Float32Array(256*256);
    for(let i=0;i<lattice.length;i++)lattice[i]=random();
    const hash=(x,y)=>lattice[((y&255)<<8)|(x&255)];
    function noise(x,y){
      const ix=Math.floor(x),iy=Math.floor(y),fx=ease(x-ix),fy=ease(y-iy);
      return lerp(lerp(hash(ix,iy),hash(ix+1,iy),fx),lerp(hash(ix,iy+1),hash(ix+1,iy+1),fx),fy);
    }
    const fb=(x,y)=>noise(x,y)*.54+noise(x*2.1+7,y*2.1)*.27+noise(x*4.4,y*4.4+5)*.13+noise(x*9.7,y*9.7)*.06;
    const im=pc.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=(x-cx)/R,v=(y-cy)/R,rr=u*u+v*v;
      const k=(y*n+x)*4;
      if(rr>1.055)continue;
      if(rr>1){const a=Math.exp(-(Math.sqrt(rr)-1)*82);im.data[k]=62;im.data[k+1]=148;im.data[k+2]=255;im.data[k+3]=Math.round(a*150);continue;}
      const z=Math.sqrt(1-rr);
      const lon=Math.atan2(u,z),lat=Math.asin(v);
      const px=lon*4.6+12,py=lat*4.6+5;
      const land=fb(px*.78,py*.92);
      const cloud=fb(px*2.4+3*Math.sin(py*.72),py*3.2);
      const detail=fb(px*3.1,py*3.4);
      const base=land>.58?[37+detail*46,62+detail*53,57+detail*48]:[9+detail*14,38+detail*37,73+detail*79];
      const white=clamp((cloud-.48)*2.8)*.84;
      const sun=clamp(-u*.62-v*.55+z*.42);
      const lit=.10+.90*sun;
      const rim=(1-z)**3.0*Math.max(.12,sun);
      for(let j=0;j<3;j++)im.data[k+j]=clamp(lerp(base[j],[190,216,242][j],white)*lit+[19,84,164][j]*rim,0,255);
      im.data[k+3]=255;
    }
    pc.putImageData(im,0,0);
  }

  function resize(){
    w=Math.max(1,layer.clientWidth);h=Math.max(1,layer.clientHeight);
    dpr=Math.min(1.75,window.devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  function draw(elapsed){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle="#02040a";ctx.fillRect(0,0,w,h);
    const cx=w*.5,cy=h*.48,short=Math.min(w,h),long=Math.max(w,h);
    const reveal=ease(elapsed/.8);
    for(const s of farStars){
      ctx.globalAlpha=s.a*reveal;
      ctx.fillStyle=s.c<.22?"#9bbfff":s.c>.89?"#ffdeb9":"#eaf1ff";
      ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
    const arrival=ease((elapsed-.75)/1.34);
    if(arrival>0 && g){
      const size=long*lerp(.50,1.50,arrival);
      ctx.globalAlpha=arrival*(1-.47*ease((elapsed-2.7)/.72));
      ctx.save();ctx.translate(cx,cy);ctx.rotate(-.07*(1-arrival));
      ctx.drawImage(galaxy,-size/2,-size*.34,size,size*.68);
      ctx.restore();ctx.globalAlpha=1;
    }
    const thrust=ease((elapsed-.64)/.48)*(1-ease((elapsed-1.57)/.49));
    if(thrust>0){
      ctx.lineCap="round";
      for(const s of flight){
        const v=(s.r+elapsed*.39+s.z*.4)%1.1;
        const length=(5+v*58)*thrust;
        const rad=long*v;
        const dx=Math.cos(s.angle),dy=Math.sin(s.angle);
        ctx.globalAlpha=s.a*thrust*clamp(v*3);
        ctx.strokeStyle=s.z>.66?"#91bdfc":"#c9e4ff";ctx.lineWidth=.6+v*.85;
        ctx.beginPath();ctx.moveTo(cx+dx*rad,cy+dy*rad);ctx.lineTo(cx+dx*(rad+length),cy+dy*(rad+length));ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    const p=ease((elapsed-2.94)/.66);
    if(p>0 && pc){
      const size=Math.max(short*1.42,long*.59);
      ctx.globalAlpha=p*.98;
      ctx.drawImage(planet,w*.64-size*.26,h*lerp(1.22,.60,p),size,size);
      ctx.globalAlpha=1;
    }
    const a=ease((elapsed-1.88)/.48)*(1-ease((elapsed-3.36)/.43));
    logo.style.opacity=String(a);
    logo.style.transform="translateY("+((1-a)*10)+"px) scale("+lerp(.95,1,a)+")";
  }
  function finish(immediate=false){
    if(closed)return;
    closed=true;cancelAnimationFrame(raf);clearTimeout(timeout);
    window.removeEventListener("resize",resize);
    document.removeEventListener("keydown",onKey);
    document.removeEventListener("visibilitychange",onVisibility);
    const done=()=>{layer.hidden=true;layer.classList.remove("ca-opening-exit");for(const el of document.querySelectorAll("header,main,nav"))el.inert=false;};
    if(immediate||reduce){done();return;}
    layer.classList.add("ca-opening-exit");
    setTimeout(done,250);
  }
  function onKey(e){if(e.key==="Escape"){e.preventDefault();finish();}}
  function onVisibility(){if(document.hidden)finish(true);}
  function frame(now){
    if(closed)return;
    if(started===null)started=now;
    const t=(now-started)/1000;
    if(t>=3.80){finish();return;}
    draw(t);raf=requestAnimationFrame(frame);
  }
  layer.dataset.started="true";layer.hidden=false;
  for(const el of document.querySelectorAll("header,main,nav"))el.inert=true;
  skip.addEventListener("click",()=>finish());
  document.addEventListener("keydown",onKey);
  document.addEventListener("visibilitychange",onVisibility);
  window.addEventListener("resize",resize);
  resize();
  if(reduce){
    logo.style.opacity="1";logo.style.transform="none";
    timeout=setTimeout(()=>finish(true),750);
  }else{
    raf=requestAnimationFrame(frame);
    // A failed or throttled animation must never leave the app inaccessible.
    timeout=setTimeout(()=>finish(),5000);
  }
})();
