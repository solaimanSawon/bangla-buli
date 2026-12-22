if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('load',()=>{if(!location.hash)window.scrollTo(0,0);});
const $=s=>document.querySelector(s);let region='',category='',favOnly=false,allWords=[],mode='forward',wordType='dialect',statsData=null;const PAGE_SIZE=24;let shownWords=[],totalWords=0;
const favs=new Set(JSON.parse(localStorage.getItem('bangla-buli-favs')||'[]'));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function api(p){const r=await fetch(p);return r.json();}
function card(w){return `<article class="card"><div class="word">${esc(w.word)}</div><div class="roman">${esc(w.roman)}</div>
<div class="meaning">বইয়ের অর্থ: ${esc(w.meaning)}</div><p><span class="badge">${esc(w.type==='indigenous'?w.language+' ভাষা':w.region)}</span><span class="badge">${esc(w.category)}</span></p>
<p class="meta">${esc(w.example)}<br>${esc(w.exampleStandard)}</p>
<div class="actions"><button onclick="openWord(${w.id})">বিস্তারিত</button>
<button class="fav ${favs.has(w.id)?'on':''}" onclick="toggleFav(${w.id},this)">★</button>
<button onclick="shareWord(${w.id})">শেয়ার</button></div></article>`;}
let loadSeq=0,suggestions=[],activeSuggestion=-1;
function scrollToResults(){$('#words').scrollIntoView({behavior:'smooth',block:'start'});}
function hideSuggestions(){$('#suggestions').hidden=true;$('#search').setAttribute('aria-expanded','false');activeSuggestion=-1;}
function renderSuggestions(list,raw){const box=$('#suggestions');suggestions=list.slice(0,8);activeSuggestion=-1;
 if(!raw){hideSuggestions();return;}
 box.innerHTML=suggestions.length?suggestions.map((w,i)=>mode==='reverse'
 ?`<button type="button" role="option" class="suggestion" data-i="${i}"><span class="s-word">${esc(w.meaning)}</span><span class="s-meaning">${esc(w.items.slice(0,4).map(x=>x.word).join(', '))}</span><span class="s-region">${w.regions.length} অঞ্চল</span></button>`
 :`<button type="button" role="option" class="suggestion" data-i="${i}"><span class="s-word">${esc(w.word)}</span><span class="s-meaning">বইয়ের অর্থ: ${esc(w.meaning)}</span><span class="s-region">${esc(w.region)}</span></button>`).join('')
 +((mode==='forward'?totalWords:list.length)>suggestions.length?`<button type="button" class="suggestion-more">আরও ${(mode==='forward'?totalWords:list.length)-suggestions.length}টি ফলাফল — সব দেখুন</button>`:'')
 :`<div class="suggestion-empty">“${esc(raw)}” — কোনো শব্দ পাওয়া যায়নি</div>`;
 box.hidden=false;$('#search').setAttribute('aria-expanded','true');
 box.querySelectorAll('.suggestion').forEach(b=>b.onclick=()=>selectSuggestion(suggestions[+b.dataset.i]));
 const more=box.querySelector('.suggestion-more');if(more)more.onclick=()=>submitSearch();}
async function selectSuggestion(w){if(!w)return;hideSuggestions();
 if(mode==='reverse'){$('#search').value=w.meaning;await load();hideSuggestions();scrollToResults();return;}
 $('#search').value=w.word;await load();hideSuggestions();openWord(w.id);}
function setActiveSuggestion(i){const items=[...document.querySelectorAll('.suggestion')];if(!items.length)return;
 activeSuggestion=(i+items.length)%items.length;
 items.forEach((b,j)=>b.classList.toggle('active',j===activeSuggestion));
 items[activeSuggestion].scrollIntoView({block:'nearest'});}
async function load(append=false){const raw=$('#search').value.trim(),q=encodeURIComponent(raw),seq=++loadSeq;
 if(mode==='reverse'){const sel=$('#reverseRegion').value;
  if(!raw){$('#count').textContent='';$('#searchCount').textContent='বইয়ের শব্দ লিখুন — যেমন আমি, পানি, কী';
   shownWords=[];totalWords=0;$('#showMore').hidden=true;$('#grid').innerHTML='';$('#empty').textContent='বইয়ের শব্দ লিখলে অঞ্চল ধরে আঞ্চলিক শব্দ দেখাবে।';$('#empty').hidden=false;hideSuggestions();return;}
  const d=await api(`/api/reverse?q=${q}&region=${encodeURIComponent(sel)}`);
  if(seq!==loadSeq)return;
  allWords=d.groups.flatMap(g=>g.items);shownWords=allWords;totalWords=d.total;$('#showMore').hidden=true;
  $('#count').textContent=d.total+'টি ফলাফল';
  $('#searchCount').textContent=raw?`“${raw}” — ${d.total}টি আঞ্চলিক শব্দ, ${d.groups.length}টি বইয়ের অর্থ`:'বইয়ের শব্দ লিখুন, অঞ্চলভেদে কী বলে দেখুন';
  $('#grid').innerHTML=d.groups.map(g=>`<div class="reverse-group"><h3>বইয়ের অর্থ: ${esc(g.meaning)}</h3>
   ${sel?(g.selected.length?g.selected.map(w=>`<article class="card selected-region"><div class="selected-label">আপনার বাছাই করা অঞ্চল: ${esc(sel)}</div><div class="word">${esc(w.word)}</div><div class="roman">${esc(w.roman)}</div><p class="meta">${esc(w.example)}<br>${esc(w.exampleStandard)}</p><div class="actions"><button onclick="openWord(${w.id})">বিস্তারিত</button></div></article>`).join(''):`<p class="muted">${esc(sel)} অঞ্চলে এই অর্থের শব্দ তালিকায় নেই।</p>`):''}
   ${g.regions.map(r=>`<div class="reverse-region-name">${esc(r.region)}</div><div class="grid">${r.words.map(card).join('')}</div>`).join('')}</div>`).join('');
  $('#empty').textContent=raw?`“${raw}” — এই বইয়ের অর্থের কোনো আঞ্চলিক শব্দ পাওয়া যায়নি।`:'কোনো শব্দ পাওয়া যায়নি।';
  $('#empty').hidden=d.total>0;
  if(document.activeElement===$('#search'))renderSuggestions(d.groups,raw);
  return;}
 const offset=append?shownWords.length:0;
 const ids=favOnly?`&ids=${encodeURIComponent([...favs].join(','))}`:'';
 const d=await api(`/api/words?q=${q}&region=${encodeURIComponent(region)}&category=${encodeURIComponent(category)}${raw?'':`&type=${wordType}`}${ids}&limit=${PAGE_SIZE}&offset=${offset}`);
 if(seq!==loadSeq)return;
 shownWords=append?[...shownWords,...d.words]:d.words;
 totalWords=d.total;allWords=shownWords;const list=shownWords;
 $('#count').textContent=totalWords?`${totalWords}টির মধ্যে ${list.length}টি দেখাচ্ছে`:'০টি শব্দ';
 $('#searchCount').textContent=raw?`“${raw}” খুঁজে ${totalWords}টি ফলাফল`:'';
 $('#grid').innerHTML=list.map(card).join('');
 $('#showMore').hidden=list.length>=totalWords;
 $('#empty').textContent=raw?`“${raw}” — কোনো শব্দ পাওয়া যায়নি। অন্য বানানে চেষ্টা করুন।`:(favOnly?'এখনো পছন্দের শব্দ নেই। শব্দে ★ চাপলে এখানে আসবে।':'কোনো শব্দ পাওয়া যায়নি। অন্য বানানে চেষ্টা করুন।');
 $('#empty').hidden=list.length>0;
 if(document.activeElement===$('#search'))renderSuggestions(list,raw);}
window.toggleFav=(id,btn)=>{favs.has(id)?favs.delete(id):favs.add(id);localStorage.setItem('bangla-buli-favs',JSON.stringify([...favs]));btn.classList.toggle('on');if(favOnly)load();};
window.shareWord=async id=>{const w=allWords.find(x=>x.id===id)||await api('/api/words/'+id);const text=`${w.word} (${w.region}) — বইয়ের অর্থ: ${w.meaning}`;
 if(navigator.share)await navigator.share({title:'বাংলা বুলি',text,url:location.href});else{await navigator.clipboard.writeText(text+' '+location.href);alert('কপি হয়েছে');}};
window.openWord=async id=>{const w=await api('/api/words/'+id);
 $('#modalBody').innerHTML=`<div class="word">${esc(w.word)}</div><div class="roman">${esc(w.roman)}</div>
 <div class="meaning">বইয়ের অর্থ: ${esc(w.meaning)}</div><p><span class="badge">${esc(w.region)}</span><span class="badge">${esc(w.category)}</span></p>
 <p>${esc(w.example)}<br><span class="muted">${esc(w.exampleStandard)}</span></p>
 <div class="feedback"><h3>মন্তব্য</h3><div id="commentList"><p class="muted">লোড হচ্ছে…</p></div>
 <form id="commentForm" class="mini-form">
 <input name="name" maxlength="60" placeholder="আপনার নাম">
 <textarea name="comment" maxlength="500" rows="2" required placeholder="এই শব্দ নিয়ে আপনার মন্তব্য"></textarea>
 <button class="primary" type="submit">মন্তব্য করুন</button><p class="form-msg" id="commentMsg"></p></form>
 <p class="muted">মন্তব্য পর্যালোচনার পর প্রকাশিত হয়।</p></div>
 <h3>অন্য অঞ্চলে একই অর্থ</h3>${w.sameMeaning.map(x=>`<p><b>${esc(x.word)}</b> — ${esc(x.region)}</p>`).join('')||'<p>নেই</p>'}
 <div class="feedback"><button class="primary" id="openCorr" type="button">সংশোধন জানান</button></div>`;
 $('#modal').hidden=false;
 const post=async(url,data,msgEl)=>{msgEl.textContent='পাঠানো হচ্ছে…';
  try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const d=await r.json();msgEl.textContent=d.message||d.error||'হয়ে গেছে';return r.ok;}
  catch(e){msgEl.textContent='পাঠানো যায়নি, আবার চেষ্টা করুন';return false;}};
 $('#openCorr').onclick=()=>{let m=$('#corrModal');
  if(!m){m=document.createElement('div');m.className='modal corr-modal';m.id='corrModal';
   m.innerHTML='<div class="modalbox"><button class="close" id="closeCorr">✕</button><div id="corrBody"></div></div>';
   document.body.appendChild(m);
   m.onclick=e=>{if(e.target.id==='corrModal')m.hidden=true;};
   m.querySelector('#closeCorr').onclick=()=>m.hidden=true;}
  $('#corrBody').innerHTML=`<p class="muted">${esc(w.word)} (${esc(w.region)}) — বইয়ের অর্থ: ${esc(w.meaning)}</p><div class="feedback"><h3>সংশোধন জানান</h3>
 <p class="muted">অর্থ বা উদাহরণে ভিন্নতা থাকলে জানান। পর্যালোচনার পর সংগ্রহে যোগ হবে।</p>
 <form id="corrForm" class="mini-form">
 <input name="name" maxlength="60" placeholder="আপনার নাম (ঐচ্ছিক)">
 <input name="suggestedMeaning" maxlength="200" placeholder="সঠিক বইয়ের অর্থ">
 <input name="suggestedExample" maxlength="300" placeholder="উদাহরণ বাক্য">
 <textarea name="note" maxlength="500" rows="2" placeholder="আরও কিছু জানাতে চাইলে"></textarea>
 <button class="primary" type="submit">সংশোধন পাঠান</button><p class="form-msg" id="corrMsg"></p></form></div>`;
  m.hidden=false;
  $('#corrForm').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target).entries());
   if(await post('/api/words/'+id+'/corrections',f,$('#corrMsg')))e.target.reset();};};
 $('#commentForm').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target).entries());
  if(await post('/api/words/'+id+'/comments',f,$('#commentMsg')))e.target.reset();};
 const cd=await api('/api/words/'+id+'/comments');
 $('#commentList').innerHTML=cd.comments&&cd.comments.length?cd.comments.map(c=>`<div class="comment"><b>${esc(c.name||'অতিথি')}</b><p>${esc(c.comment)}</p></div>`).join(''):'<p class="muted">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি আপনার হোক।</p>';};
$('#closeModal').onclick=()=>$('#modal').hidden=true;$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').hidden=true;};
let timer;$('#search').oninput=()=>{clearTimeout(timer);timer=setTimeout(load,250);};
async function submitSearch(){hideSuggestions();await load();hideSuggestions();scrollToResults();}
$('#searchBtn').onclick=submitSearch;
$('#search').onkeydown=e=>{
 if(e.key==='ArrowDown'){e.preventDefault();setActiveSuggestion(activeSuggestion+1);}
 else if(e.key==='ArrowUp'){e.preventDefault();setActiveSuggestion(activeSuggestion-1);}
 else if(e.key==='Escape'){hideSuggestions();}
 else if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);
  if(activeSuggestion>=0&&suggestions[activeSuggestion])selectSuggestion(suggestions[activeSuggestion]);
  else submitSearch();}};
$('#search').onfocus=()=>{if($('#search').value.trim())load();};
document.addEventListener('click',e=>{if(!e.target.closest('.searchwrap'))hideSuggestions();});
function setMode(m){mode=m;$('#modeForward').classList.toggle('active',m==='forward');
 $('#modeReverse').classList.toggle('active',m==='reverse');
 $('#reverseRegionWrap').hidden=m!=='reverse';
 $('#search').placeholder=m==='reverse'?'বইয়ের শব্দ লিখুন — যেমন আমি, পানি, কী, ভালো…':'শব্দ বা অর্থ খুঁজুন — যেমন কিতা, kita, পানি, ভালো…';
 hideSuggestions();load();$('#search').focus();}
$('#modeForward').onclick=()=>setMode('forward');
$('#modeReverse').onclick=()=>setMode('reverse');
$('#reverseRegion').onchange=()=>load();
$('#favOnly').onclick=()=>{favOnly=!favOnly;$('#favOnly').classList.toggle('fav',favOnly);load();};
$('#showMore').onclick=()=>load(true);
function chips(el,items,cb){el.innerHTML='<button class="chip active">সব</button>'+items.map(([k,v])=>`<button class="chip" data-v="${esc(k)}">${esc(k)} (${v})</button>`).join('');
 el.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{el.querySelectorAll('.chip').forEach(x=>x.classList.remove('active'));b.classList.add('active');cb(b.dataset.v||'');load();});}
function renderChips(){const s=statsData;
 chips($('#regions'),Object.entries(wordType==='indigenous'?s.languages:s.regions),v=>region=v);
 chips($('#categories'),Object.entries(s.categories),v=>category=v);}
function setType(t){wordType=t;region='';category='';
 $('#typeDialect').classList.toggle('active',t==='dialect');
 $('#typeIndigenous').classList.toggle('active',t==='indigenous');
 $('#indigenousIntro').hidden=t!=='indigenous';renderChips();load();}
async function init(){const s=await api('/api/stats');statsData=s;
 $('#stats').innerHTML=`<div class="stat"><b>${s.total}</b>শব্দ</div><div class="stat"><b>${Object.keys(s.regions).length}</b>অঞ্চল</div><div class="stat"><b>${Object.keys(s.languages||{}).length}</b>আদিবাসী ভাষা</div><div class="stat"><b>${s.meanings}</b>বইয়ের অর্থ</div>`;
 renderChips();
 $('#typeDialect').onclick=()=>setType('dialect');
 $('#typeIndigenous').onclick=()=>setType('indigenous');
 $('#navIndigenous').onclick=()=>setType('indigenous');
 $('#reverseRegion').innerHTML='<option value="">সব অঞ্চল</option>'+Object.keys(s.regions).map(r=>`<option>${esc(r)}</option>`).join('');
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
