/* ===== INIT ===== */
const ALL_WORDS = [];
Object.entries(DICT).forEach(([listName, words])=>{
  words.forEach((w,i)=>ALL_WORDS.push({...w, list:listName, id:listName+'#'+i}));
});

/* ===== STATE ===== */
const state = {
  view:'selection',
  expanded:new Set(),
  selected:new Set(),
  session:null,
  wrongBook:loadLS('wrongBook',[]),
  records:loadLS('records',[])
};

function loadLS(key, def){
  try{const v=localStorage.getItem('ielts_'+key);return v?JSON.parse(v):def}
  catch(e){return def}
}
function saveLS(key, val){
  try{localStorage.setItem('ielts_'+key, JSON.stringify(val))}catch(e){}
}

/* ===== NAV ===== */
function renderNav(){
  const nav=document.getElementById('nav');
  const items=[
    ['selection','📚 选词背'],
    ['wrong','✏️ 错词本 ('+state.wrongBook.length+')'],
    ['records','📊 学习记录']
  ];
  nav.innerHTML=items.map(([v,l])=>
    `<button class="nav-btn ${state.view===v?'active':''}" onclick="goView('${v}')">${l}</button>`
  ).join('');
}
function goView(v){
  if(state.session && state.session.timerId){
    clearInterval(state.session.timerId);
    state.session.timerId=null;
  }
  if('speechSynthesis' in window){speechSynthesis.cancel();}
  state.view=v;
  if(v==='selection') state.session=null;
  render();
}

/* ===== RENDER ROUTER ===== */
function render(){
  renderNav();
  const main=document.getElementById('main');
  if(state.view==='selection'){main.innerHTML=viewSelection();updateIndeterminate();}
  else if(state.view==='study'){main.innerHTML=viewStudy();}
  else if(state.view==='result'){main.innerHTML=viewResult();}
  else if(state.view==='wrong'){main.innerHTML=viewWrong();}
  else if(state.view==='records'){main.innerHTML=viewRecords();}
}

/* ===== SELECTION VIEW ===== */
function viewSelection(){
  return `
    <div class="card">
      <h2>挑词背诵</h2>
      <div class="toolbar">
        <div class="toolbar-group">
          <span style="font-weight:600;color:var(--ink-soft)">随机抽</span>
          <input type="number" id="randomN" value="20" min="1" max="6000">
          <span style="font-weight:600;color:var(--ink-soft)">个词</span>
          <button class="btn btn-sm btn-ghost" onclick="randomFromAll()">从全部</button>
          <button class="btn btn-sm btn-ghost" onclick="randomFromSelected()">从已勾</button>
        </div>
        <div class="counter">已选 <strong id="selCount">${state.selected.size}</strong> 词</div>
      </div>
      <div class="list-controls">
        <button class="btn btn-sm btn-ghost" onclick="selectAllLists()">✓ 全选 60 个 list</button>
        <button class="btn btn-sm btn-ghost" onclick="clearAll()">✕ 清空</button>
        <button class="btn btn-sm btn-ghost" onclick="expandAll(true)">展开全部</button>
        <button class="btn btn-sm btn-ghost" onclick="expandAll(false)">收起全部</button>
        <button class="btn" onclick="startStudy()" style="margin-left:auto" ${state.selected.size===0?'disabled':''}>开始背词 →</button>
      </div>
      <div class="lists-grid" id="listsGrid">
        ${Object.keys(DICT).map(renderListItem).join('')}
      </div>
    </div>
  `;
}
function renderListItem(listName){
  const words=DICT[listName];
  const selectedInList=words.filter((_,i)=>state.selected.has(listName+'#'+i)).length;
  const expanded=state.expanded.has(listName);
  const wordsHTML = expanded ? words.map((w,i)=>{
    const id=listName+'#'+i;
    const checked=state.selected.has(id)?'checked':'';
    return `<label class="word-item">
      <input type="checkbox" class="word-checkbox" ${checked} onchange="toggleWord('${id}',this.checked)">
      <span class="word-en">${escapeHTML(w.w)}</span>
      <span class="word-zh">${escapeHTML(w.m)}</span>
    </label>`;
  }).join('') : '';
  return `
    <div class="list-item ${expanded?'expanded':''}" data-list="${listName}">
      <div class="list-header">
        <input type="checkbox" class="list-checkbox" id="lc-${listName.replace(/\s/g,'_')}"
          ${selectedInList===words.length?'checked':''}
          onchange="toggleList('${listName}',this.checked)" onclick="event.stopPropagation()">
        <span class="list-title" onclick="toggleExpand('${listName}')">${listName}</span>
        <span class="list-count" onclick="toggleExpand('${listName}')">${selectedInList}/${words.length}</span>
        <span class="list-arrow" onclick="toggleExpand('${listName}')">▶</span>
      </div>
      <div class="list-words">${wordsHTML}</div>
    </div>
  `;
}
function updateIndeterminate(){
  Object.keys(DICT).forEach(listName=>{
    const cb=document.getElementById('lc-'+listName.replace(/\s/g,'_'));
    if(!cb)return;
    const words=DICT[listName];
    const sel=words.filter((_,i)=>state.selected.has(listName+'#'+i)).length;
    cb.indeterminate = sel>0 && sel<words.length;
  });
}

function toggleExpand(listName){
  if(state.expanded.has(listName)) state.expanded.delete(listName);
  else state.expanded.add(listName);
  refreshSelection();
}
function toggleList(listName, checked){
  const words=DICT[listName];
  words.forEach((_,i)=>{
    const id=listName+'#'+i;
    if(checked) state.selected.add(id);
    else state.selected.delete(id);
  });
  refreshSelection();
}
function toggleWord(id, checked){
  if(checked) state.selected.add(id);
  else state.selected.delete(id);
  refreshSelection();
}
function selectAllLists(){
  Object.entries(DICT).forEach(([listName,words])=>{
    words.forEach((_,i)=>state.selected.add(listName+'#'+i));
  });
  refreshSelection();
}
function clearAll(){
  state.selected.clear();
  refreshSelection();
}
function expandAll(yes){
  if(yes) Object.keys(DICT).forEach(n=>state.expanded.add(n));
  else state.expanded.clear();
  refreshSelection();
}
function randomFromAll(){
  const n=Math.min(parseInt(document.getElementById('randomN').value)||0, ALL_WORDS.length);
  if(n<=0)return;
  state.selected.clear();
  const shuffled=shuffle([...ALL_WORDS]);
  shuffled.slice(0,n).forEach(w=>state.selected.add(w.id));
  refreshSelection();
}
function randomFromSelected(){
  const n=parseInt(document.getElementById('randomN').value)||0;
  if(n<=0||state.selected.size===0)return;
  const pool=[...state.selected];
  const keep=shuffle(pool).slice(0,Math.min(n,pool.length));
  state.selected=new Set(keep);
  refreshSelection();
}
function refreshSelection(){
  const inputVal=document.getElementById('randomN')?.value;
  document.getElementById('main').innerHTML=viewSelection();
  if(inputVal) document.getElementById('randomN').value=inputVal;
  document.getElementById('selCount').textContent=state.selected.size;
  updateIndeterminate();
}

/* ===== STUDY ===== */
function startStudy(){
  if(state.selected.size===0)return;
  const words=ALL_WORDS.filter(w=>state.selected.has(w.id));
  state.session={
    words:shuffle([...words]),
    idx:0,answers:[],startTime:Date.now(),
    answered:false,timerId:null,timeLeft:10,
    options:null,correctIdx:null,chosenIdx:null,isReview:false
  };
  goView('study');
  setTimeout(presentQuestion,50);
}
function startWrongReview(){
  if(state.wrongBook.length===0)return;
  state.session={
    words:shuffle([...state.wrongBook]),
    idx:0,answers:[],startTime:Date.now(),
    answered:false,timerId:null,timeLeft:10,
    options:null,correctIdx:null,chosenIdx:null,isReview:true
  };
  goView('study');
  setTimeout(presentQuestion,50);
}

function viewStudy(){
  if(!state.session){return '<div class="empty">没有进行中的练习</div>';}
  const s=state.session;
  if(s.idx>=s.words.length){return '<div class="empty">加载中...</div>';}
  const w=s.words[s.idx];
  const progress=Math.round((s.idx)/s.words.length*100);
  return `
    <div class="study-wrap">
      <div class="progress-bar">
        <span>第 <strong>${s.idx+1}</strong> / ${s.words.length}</span>
        <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
        <button class="btn btn-sm btn-ghost" onclick="exitStudy()">退出</button>
      </div>
      <div class="study-card">
        <div class="timer-ring">
          <svg viewBox="0 0 56 56">
            <circle class="timer-track" cx="28" cy="28" r="24"/>
            <circle class="timer-fill" id="timerFill" cx="28" cy="28" r="24"
              stroke-dasharray="150.8" stroke-dashoffset="0"/>
          </svg>
          <div class="timer-num" id="timerNum">10</div>
        </div>
        <div class="list-tag">${w.list}</div>
        <div class="word-display">${escapeHTML(w.w)}</div>
        <button class="replay-btn" onclick="speakCurrent()" title="重新朗读">🔊 重听</button>
        <div class="options" id="options"></div>
        <div class="feedback-row hidden" id="feedback">
          <div class="feedback-msg" id="feedbackMsg"></div>
          <button class="btn" onclick="nextQuestion()">下一题 →</button>
        </div>
      </div>
    </div>
  `;
}
function exitStudy(){
  if(confirm('确定退出本次练习?')) goView('selection');
}

function presentQuestion(){
  const s=state.session;
  if(!s||s.idx>=s.words.length)return;
  const w=s.words[s.idx];
  const distractors=[];
  const usedMeanings=new Set([w.m]);
  const pool=shuffle([...ALL_WORDS]);
  for(const cand of pool){
    if(distractors.length>=3)break;
    if(usedMeanings.has(cand.m))continue;
    usedMeanings.add(cand.m);
    distractors.push(cand);
  }
  const opts=shuffle([w,...distractors]);
  s.options=opts;
  s.correctIdx=opts.findIndex(o=>o.id===w.id);
  s.chosenIdx=null;
  s.answered=false;
  s.timeLeft=10;
  const optsEl=document.getElementById('options');
  if(!optsEl)return;
  const letters=['A','B','C','D'];
  optsEl.innerHTML=opts.map((o,i)=>
    `<button class="option" data-i="${i}" onclick="chooseAnswer(${i})">
      <span class="option-letter">${letters[i]}</span>
      <span class="option-text">${escapeHTML(o.m)}</span>
    </button>`
  ).join('');
  document.getElementById('feedback').classList.add('hidden');
  speak(w.w);
  const ring=document.getElementById('timerFill');
  if(ring){
    ring.style.transition='none';
    ring.setAttribute('stroke-dashoffset','0');
    ring.classList.remove('warn');
    setTimeout(()=>{ring.style.transition='stroke-dashoffset 1s linear,stroke .3s ease'},20);
  }
  document.getElementById('timerNum').textContent='10';
  if(s.timerId)clearInterval(s.timerId);
  s.timerId=setInterval(tick,1000);
}

function tick(){
  const s=state.session;
  if(!s||s.answered)return;
  s.timeLeft--;
  document.getElementById('timerNum').textContent=s.timeLeft;
  const ring=document.getElementById('timerFill');
  if(ring){
    const offset=150.8*(1-s.timeLeft/10);
    ring.setAttribute('stroke-dashoffset', offset);
    if(s.timeLeft<=3)ring.classList.add('warn');
  }
  if(s.timeLeft<=0){
    clearInterval(s.timerId);
    handleTimeout();
  }
}

function handleTimeout(){
  const s=state.session;
  if(s.answered)return;
  s.answered=true;
  s.chosenIdx=-1;
  recordAnswer(false);
  showFeedback(false, true);
}
function chooseAnswer(i){
  const s=state.session;
  if(!s||s.answered)return;
  s.answered=true;
  clearInterval(s.timerId);
  s.chosenIdx=i;
  const correct=(i===s.correctIdx);
  recordAnswer(correct);
  showFeedback(correct, false);
}

function recordAnswer(correct){
  const s=state.session;
  const w=s.words[s.idx];
  s.answers.push({word:w, correct});
  if(!correct){
    const exists=state.wrongBook.find(x=>x.w===w.w && x.m===w.m);
    if(!exists){
      state.wrongBook.push({w:w.w, m:w.m, list:w.list, addedAt:Date.now()});
      saveLS('wrongBook', state.wrongBook);
    }
  } else if(s.isReview){
    state.wrongBook=state.wrongBook.filter(x=>!(x.w===w.w && x.m===w.m));
    saveLS('wrongBook', state.wrongBook);
  }
}

function showFeedback(correct, timedOut){
  const s=state.session;
  document.querySelectorAll('.option').forEach((el,i)=>{
    el.disabled=true;
    if(i===s.correctIdx) el.classList.add('correct');
    if(i===s.chosenIdx && !correct) el.classList.add('wrong');
  });
  const fb=document.getElementById('feedback');
  const msg=document.getElementById('feedbackMsg');
  if(correct){msg.textContent='✓ 答对啦';msg.className='feedback-msg ok';}
  else if(timedOut){msg.textContent='⏰ 超时啦,记住正确答案';msg.className='feedback-msg bad';}
  else{msg.textContent='✗ 答错啦,记住正确答案';msg.className='feedback-msg bad';}
  fb.classList.remove('hidden');
}

function nextQuestion(){
  const s=state.session;
  s.idx++;
  if(s.idx>=s.words.length){
    finishSession();
  } else {
    document.getElementById('main').innerHTML=viewStudy();
    setTimeout(presentQuestion,50);
  }
}

function finishSession(){
  const s=state.session;
  if(s.timerId)clearInterval(s.timerId);
  const correct=s.answers.filter(a=>a.correct).length;
  const total=s.answers.length;
  const today=new Date().toISOString().slice(0,10);
  const existing=state.records.find(r=>r.date===today);
  if(existing){
    existing.total+=total;
    existing.correct+=correct;
  } else {
    state.records.push({date:today, total, correct});
  }
  saveLS('records', state.records);
  state.view='result';
  render();
}

/* ===== RESULT VIEW ===== */
function viewResult(){
  if(!state.session) return '<div class="empty">没有结果可以显示</div>';
  const s=state.session;
  const correct=s.answers.filter(a=>a.correct).length;
  const total=s.answers.length;
  const acc=Math.round(correct/total*100);
  const elapsed=Math.round((Date.now()-s.startTime)/1000);
  const wrong=s.answers.filter(a=>!a.correct).map(a=>a.word);
  const emoji=acc>=90?'🎉':acc>=70?'👍':acc>=50?'💪':'📚';
  const title=acc>=90?'太棒啦!':acc>=70?'不错哦':acc>=50?'继续加油':'多复习几遍';
  return `
    <div class="result-wrap">
      <div class="card">
        <div class="result-emoji">${emoji}</div>
        <div class="result-title">${title}</div>
        <div class="result-sub">本次背了 ${total} 个词</div>
        <div class="stats">
          <div class="stat"><div class="stat-num">${acc}%</div><div class="stat-label">正确率</div></div>
          <div class="stat"><div class="stat-num">${correct}/${total}</div><div class="stat-label">答对</div></div>
          <div class="stat"><div class="stat-num">${formatTime(elapsed)}</div><div class="stat-label">用时</div></div>
        </div>
        ${wrong.length>0?`
          <h3 style="margin-top:18px;text-align:left">错词 (${wrong.length})</h3>
          <div class="wrong-list">
            ${wrong.map(w=>`<div class="wrong-list-item">
              <span class="word-en">${escapeHTML(w.w)}</span>
              <span class="word-zh">${escapeHTML(w.m)}</span>
            </div>`).join('')}
          </div>
        `:'<p style="color:var(--ink-soft);margin-top:10px">全部答对啦,完美!</p>'}
        <div class="action-row">
          ${wrong.length>0?`<button class="btn" onclick="reviewWrongFromResult()">再背一遍错词</button>`:''}
          <button class="btn btn-ghost" onclick="goView('selection')">回到选词</button>
        </div>
      </div>
    </div>
  `;
}
function reviewWrongFromResult(){
  const wrong=state.session.answers.filter(a=>!a.correct).map(a=>a.word);
  if(wrong.length===0)return;
  state.session={
    words:shuffle([...wrong]),
    idx:0,answers:[],startTime:Date.now(),
    answered:false,timerId:null,timeLeft:10,
    options:null,correctIdx:null,chosenIdx:null,isReview:false
  };
  goView('study');
  setTimeout(presentQuestion,50);
}

/* ===== WRONG BOOK VIEW ===== */
function viewWrong(){
  if(state.wrongBook.length===0){
    return `<div class="card"><div class="empty">
      <div class="empty-emoji">✨</div>
      <h3>错词本是空的</h3>
      <p style="margin-top:6px">背词时答错的单词会自动加进来</p>
    </div></div>`;
  }
  const byList={};
  state.wrongBook.forEach((w,i)=>{
    if(!byList[w.list])byList[w.list]=[];
    byList[w.list].push({...w, _idx:i});
  });
  return `
    <div class="card">
      <h2>错词本</h2>
      <div style="display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap">
        <button class="btn" onclick="startWrongReview()">背全部错词 (${state.wrongBook.length})</button>
        <button class="btn btn-ghost" onclick="clearWrongBook()">清空</button>
      </div>
      ${Object.entries(byList).map(([list,words])=>`
        <h3 style="margin-top:14px">${list} <span style="color:var(--ink-soft);font-weight:500">(${words.length})</span></h3>
        ${words.map(w=>`<div class="wrong-list-item">
          <span class="word-en">${escapeHTML(w.w)}</span>
          <span class="word-zh">${escapeHTML(w.m)}</span>
          <button class="btn btn-sm btn-ghost" onclick="removeFromWrongIdx(${w._idx})">已掌握</button>
        </div>`).join('')}
      `).join('')}
    </div>
  `;
}
function removeFromWrongIdx(idx){
  if(idx<0||idx>=state.wrongBook.length)return;
  state.wrongBook.splice(idx,1);
  saveLS('wrongBook', state.wrongBook);
  render();
}
function clearWrongBook(){
  if(!confirm('确定清空错词本?'))return;
  state.wrongBook=[];
  saveLS('wrongBook',[]);
  render();
}

/* ===== RECORDS VIEW ===== */
function viewRecords(){
  if(state.records.length===0){
    return `<div class="card"><div class="empty">
      <div class="empty-emoji">📊</div>
      <h3>还没有学习记录</h3>
      <p style="margin-top:6px">每天背完词,这里会自动记录</p>
    </div></div>`;
  }
  const sorted=[...state.records].sort((a,b)=>b.date.localeCompare(a.date));
  const totalWords=sorted.reduce((s,r)=>s+r.total,0);
  const totalCorrect=sorted.reduce((s,r)=>s+r.correct,0);
  const overallAcc=totalWords?Math.round(totalCorrect/totalWords*100):0;
  const maxDay=Math.max(...sorted.map(r=>r.total));
  return `
    <div class="card">
      <h2>学习记录</h2>
      <div class="stats" style="margin-bottom:18px">
        <div class="stat"><div class="stat-num">${sorted.length}</div><div class="stat-label">学习天数</div></div>
        <div class="stat"><div class="stat-num">${totalWords}</div><div class="stat-label">累计词数</div></div>
        <div class="stat"><div class="stat-num">${overallAcc}%</div><div class="stat-label">总正确率</div></div>
      </div>
      <div class="records-list">
        ${sorted.map(r=>{
          const acc=Math.round(r.correct/r.total*100);
          const w=Math.round(r.total/maxDay*100);
          return `<div class="record-item">
            <div class="record-date">${r.date}</div>
            <div class="record-bar"><div class="record-bar-fill" style="width:${w}%"></div></div>
            <div class="record-num">${r.correct}/${r.total} 词</div>
            <div class="record-acc">${acc}%</div>
          </div>`;
        }).join('')}
      </div>
      <div style="text-align:center;margin-top:18px">
        <button class="btn btn-ghost btn-sm" onclick="clearRecords()">清空记录</button>
      </div>
    </div>
  `;
}
function clearRecords(){
  if(!confirm('确定清空所有学习记录?'))return;
  state.records=[];
  saveLS('records',[]);
  render();
}

/* ===== SPEECH ===== */
let speechReady=false;
function initSpeech(){
  if(!('speechSynthesis' in window))return;
  speechReady=true;
  speechSynthesis.getVoices();
  if(speechSynthesis.onvoiceschanged !== undefined){
    speechSynthesis.onvoiceschanged=()=>{};
  }
}
function speak(text){
  if(!speechReady||!('speechSynthesis' in window))return;
  try{
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang='en-US';
    u.rate=0.9;
    u.pitch=1.0;
    const voices=speechSynthesis.getVoices();
    const enVoice=voices.find(v=>v.lang.startsWith('en'));
    if(enVoice)u.voice=enVoice;
    speechSynthesis.speak(u);
  }catch(e){console.warn('TTS error',e)}
}
function speakCurrent(){
  const s=state.session;
  if(!s||s.idx>=s.words.length)return;
  speak(s.words[s.idx].w);
}

/* ===== UTILS ===== */
function shuffle(arr){
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function formatTime(sec){
  if(sec<60)return sec+'秒';
  return Math.floor(sec/60)+'分'+(sec%60)+'秒';
}

/* ===== START ===== */
initSpeech();
render();
