const $=s=>document.querySelector(s);let region='',category='',favOnly=false,allWords=[];
const favs=new Set(JSON.parse(localStorage.getItem('bangla-buli-favs')||'[]'));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function api(p){const r=await fetch(p);return r.json();}
function card(w){return `<article class="card"><div class="word">${esc(w.word)}</div><div class="roman">${esc(w.roman)}</div>
<div class="meaning">বইয়ের অর্থ: ${esc(w.meaning)}</div><p><span class="badge">${esc(w.region)}</span><span class="badge">${esc(w.category)}</span></p>
<p class="meta">${esc(w.example)}<br>${esc(w.exampleStandard)}</p>
<div class="actions"><button onclick="openWord(${w.id})">বিস্তারিত</button>
<button class="fav ${favs.has(w.id)?'on':''}" onclick="toggleFav(${w.id},this)">★</button>
<button onclick="shareWord(${w.id})">শেয়ার</button></div></article>`;}
async function load(){const q=encodeURIComponent($('#search').value.trim());
 const d=await api(`/api/words?q=${q}&region=${encodeURIComponent(region)}&category=${encodeURIComponent(category)}`);
 allWords=d.words;let list=favOnly?allWords.filter(w=>favs.has(w.id)):allWords;
 $('#count').textContent=list.length+'টি শব্দ';$('#grid').innerHTML=list.map(card).join('');$('#empty').hidden=list.length>0;}
window.toggleFav=(id,btn)=>{favs.has(id)?favs.delete(id):favs.add(id);localStorage.setItem('bangla-buli-favs',JSON.stringify([...favs]));btn.classList.toggle('on');if(favOnly)load();};
window.shareWord=async id=>{const w=allWords.find(x=>x.id===id)||await api('/api/words/'+id);const text=`${w.word} (${w.region}) — বইয়ের অর্থ: ${w.meaning}`;
 if(navigator.share)await navigator.share({title:'বাংলা বুলি',text,url:location.href});else{await navigator.clipboard.writeText(text+' '+location.href);alert('কপি হয়েছে');}};
window.openWord=async id=>{const w=await api('/api/words/'+id);
 $('#modalBody').innerHTML=`<div class="word">${esc(w.word)}</div><div class="roman">${esc(w.roman)}</div>
 <div class="meaning">বইয়ের অর্থ: ${esc(w.meaning)}</div><p><span class="badge">${esc(w.region)}</span><span class="badge">${esc(w.category)}</span></p>
 <p>${esc(w.example)}<br><span class="muted">${esc(w.exampleStandard)}</span></p>
 <h3>অন্য অঞ্চলে একই অর্থ</h3>${w.sameMeaning.map(x=>`<p><b>${esc(x.word)}</b> — ${esc(x.region)}</p>`).join('')||'<p>নেই</p>'}`;
 $('#modal').hidden=false;};
$('#closeModal').onclick=()=>$('#modal').hidden=true;$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').hidden=true;};
let timer;$('#search').oninput=()=>{clearTimeout(timer);timer=setTimeout(load,250);};$('#searchBtn').onclick=load;
$('#favOnly').onclick=()=>{favOnly=!favOnly;$('#favOnly').classList.toggle('fav',favOnly);load();};
function chips(el,items,cb){el.innerHTML='<button class="chip active">সব</button>'+items.map(([k,v])=>`<button class="chip" data-v="${esc(k)}">${esc(k)} (${v})</button>`).join('');
 el.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));b.classList.add('active');cb(b.dataset.v||'');load();});}
async function init(){const s=await api('/api/stats');
 $('#stats').innerHTML=`<div class="stat"><b>${s.total}</b>শব্দ</div><div class="stat"><b>${Object.keys(s.regions).length}</b>অঞ্চল</div><div class="stat"><b>${s.meanings}</b>বইয়ের অর্থ</div>`;
 chips($('#regions'),Object.entries(s.regions),v=>region=v);chips($('#categories'),Object.entries(s.categories),v=>category=v);
 const wod=await api('/api/word-of-day');$('#wod').innerHTML=`<div class="tag">আজকের শব্দ</div><div class="word">${esc(wod.word)}</div><div>${esc(wod.region)} — বইয়ের অর্থ: <b>${esc(wod.meaning)}</b></div>`;
 const cmp=await api('/api/compare');$('#meaningSelect').innerHTML=cmp.groups.map(g=>`<option>${esc(g.meaning)}</option>`).join('');
 const showCompare=async()=>{const d=await api('/api/compare?meaning='+encodeURIComponent($('#meaningSelect').value));
  $('#compareGrid').innerHTML=d.groups[0].items.map(card).join('');allWords=[...allWords,...d.groups[0].items];};
 $('#meaningSelect').onchange=showCompare;await showCompare();await load();renderMine();}
let quiz=[],qi=0,score=0;
$('#startQuiz').onclick=async()=>{quiz=(await api('/api/quiz')).questions;qi=0;score=0;showQ();};
function showQ(){if(qi>=quiz.length){$('#quizBody').innerHTML=`<h3>স্কোর: ${score}/${quiz.length}</h3><button class="primary" onclick="document.querySelector('#startQuiz')?.click()||location.reload()">আবার খেলুন</button>`;return;}
 const q=quiz[qi];$('#quizBody').innerHTML=`<p class="muted">প্রশ্ন ${qi+1}/${quiz.length} · স্কোর ${score}</p><div class="word">${esc(q.word)}</div><p>${esc(q.region)} অঞ্চলের এই শব্দের বইয়ের অর্থ কী?</p>`+
 q.options.map(o=>`<button class="opt" onclick="answer(this,'${esc(o)}')">${esc(o)}</button>`).join('');}
window.answer=(btn,val)=>{const q=quiz[qi];document.querySelectorAll('.opt').forEach(b=>{b.disabled=true;if(b.textContent===q.answer)b.classList.add('right');});
 if(val===q.answer)score++;else btn.classList.add('wrong');setTimeout(()=>{qi++;showQ();},900);};
function mine(){return JSON.parse(localStorage.getItem('bangla-buli-mine')||'[]');}
function renderMine(){$('#myWords').innerHTML=mine().map(w=>`<p><b>${esc(w.word)}</b> (${esc(w.region)}) — ${esc(w.meaning)}</p>`).join('');}
$('#addForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const list=mine();
 list.push(Object.fromEntries(f.entries()));localStorage.setItem('bangla-buli-mine',JSON.stringify(list));e.target.reset();renderMine();alert('যোগ হয়েছে');};
$('#exportBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(mine(),null,2)],{type:'application/json'}));a.download='my-words.json';a.click();};
init();
