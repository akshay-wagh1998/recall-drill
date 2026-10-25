// Recall Drill: spaced-repetition MCQ drill for UPSC/IFoS prelims.
// Plain HTML/CSS/JS, no framework, no build step.
const STORE = "recall-drill-state-v1";
const DUE_STEP_MS = 3 * 24 * 60 * 60 * 1000; // correct answer reschedules +3 days
const REAPPEAR_GAP = 3;                      // wrong answer reappears after 3 more cards

let state = load();
let session = null;

function load() {
  try { return JSON.parse(localStorage.getItem(STORE)) || fresh(); }
  catch (e) { return fresh(); }
}
function fresh() {
  return { cards: {}, stats: { answered: 0, correct: 0, streak: 0, best: 0, sessions: 0 } };
}
function save() { localStorage.setItem(STORE, JSON.stringify(state)); }

function card(id) {
  if (!state.cards[id]) state.cards[id] = { due: 0, seen: 0, right: 0, wrong: 0 };
  return state.cards[id];
}
function dueCards() {
  const now = Date.now();
  return BANK.filter(q => card(q.id).due <= now);
}

function startSession() {
  const queue = dueCards().slice(0, 25);
  if (!queue.length) { showAllDone(); return; }
  session = { queue, idx: 0, roundRight: 0, roundWrong: 0, requeue: [] };
  state.stats.sessions++; save();
  renderQuestion();
}

function renderQuestion() {
  if (session.idx >= session.queue.length) {
    // reinsert wrong answers after a gap before the round can end
    if (session.requeue.length) {
      session.queue = session.queue.concat(session.requeue.splice(0));
      session.idx = session.queue.length - session.requeue.length - 1 >= 0 ? session.queue.length - 0 : session.idx;
    }
  }
  const el = document.getElementById("view");
  if (session.idx >= session.queue.length) { showSummary(); return; }
  const item = session.queue[session.idx];
  const c = card(item.id);
  const progress = Math.round((session.roundRight + session.roundWrong) /
    (session.roundRight + session.roundWrong + session.queue.length - session.idx) * 100);
  el.innerHTML = `
    <div class="card">
      <div class="tag">Question ${session.roundRight + session.roundWrong + 1}</div>
      <div class="progress"><i style="width:${progress}%"></i></div>
      <div class="q">${item.q}</div>
      <div class="opts">${item.options.map((o, i) =>
        `<button class="opt" data-i="${i}">${o}</button>`).join("")}</div>
      <div id="feedback"></div>
      <div class="row"><button class="btn ghost" id="again">Restart</button>
      <button class="btn" id="next" style="visibility:hidden">Next →</button></div>
    </div>`;
  el.querySelectorAll(".opt").forEach(b =>
    b.addEventListener("click", () => answer(parseInt(b.dataset.i, 10), item)));
  document.getElementById("again").addEventListener("click", () => { session = null; renderHome(); });
  document.getElementById("next").addEventListener("click", () => { session.idx++; renderQuestion(); });
  paintChips();
}

function answer(pick, item) {
  const c = card(item.id);
  const right = pick === item.answer;
  const buttons = document.querySelectorAll(".opt");
  buttons.forEach(b => b.disabled = true);
  buttons[pick].classList.add(right ? "right" : "wrong");
  if (!right) buttons[item.answer].classList.add("right");
  c.seen++; c[right ? "right" : "wrong"]++;
  state.stats.answered++;
  if (right) {
    state.stats.correct++; state.stats.streak++;
    state.stats.best = Math.max(state.stats.best, state.stats.streak);
    c.due = Date.now() + DUE_STEP_MS;          // correct: reschedule +3 days
    session.roundRight++;
  } else {
    state.stats.streak = 0;
    session.roundWrong++;
    session.requeue.push(item);                // wrong: reappear later this session
  }
  save();
  const fb = document.getElementById("feedback");
  fb.innerHTML = `<div class="verdict ${right ? "good" : "bad"}">${right ? "Correct" : "Not quite"}</div>
    <div class="why">${item.explain}</div>`;
  document.getElementById("next").style.visibility = "visible";
  paintChips();
}

function paintChips() {
  const due = dueCards().length;
  document.getElementById("chips").innerHTML = `
    <span class="chip">Streak <b>${state.stats.streak}</b></span>
    <span class="chip">Best <b>${state.stats.best}</b></span>
    <span class="chip">Accuracy <b>${state.stats.answered ? Math.round(100 * state.stats.correct / state.stats.answered) : 0}%</b></span>
    <span class="chip">Due now <b>${due}</b></span>`;
}

function renderHome() {
  document.getElementById("chips").innerHTML = "";
  const due = dueCards().length;
  document.getElementById("view").innerHTML = `
    <div class="card panel">
      <div class="tag">Spaced revision for prelims</div>
      <div class="q" style="margin-top:10px">Practise what you keep getting wrong.</div>
      <div class="stats">
        <div class="stat"><b>${state.stats.streak}</b><span>Current streak</span></div>
        <div class="stat"><b>${state.stats.best}</b><span>Best streak</span></div>
        <div class="stat"><b>${state.stats.answered ? Math.round(100 * state.stats.correct / state.stats.answered) : 0}%</b><span>Accuracy</span></div>
        <div class="stat"><b>${due}</b><span>Questions due now</span></div>
      </div>
      <div class="row"><span></span><button class="btn" id="start">${due ? "Start drilling" : "Nothing due yet"}</button></div>
    </div>
    <footer>Recall Drill. Wrong answers come back in the same session; correct ones reschedule +3 days. Progress is saved in your browser.</footer>`;
  const b = document.getElementById("start");
  if (due) b.addEventListener("click", startSession); else b.disabled = true;
}

function showSummary() {
  const el = document.getElementById("view");
  el.innerHTML = `
    <div class="card panel">
      <div class="tag">Session done</div>
      <div class="q" style="margin-top:10px">${session.roundRight} right, ${session.roundWrong} to revisit.</div>
      <div class="stats">
        <div class="stat"><b>${state.stats.streak}</b><span>Current streak</span></div>
        <div class="stat"><b>${state.stats.best}</b><span>Best streak</span></div>
        <div class="stat"><b>${Math.round(100 * state.stats.correct / Math.max(1, state.stats.answered))}%</b><span>Accuracy</span></div>
      </div>
      <div class="row"><span></span><button class="btn" id="home">Back home</button></div>
    </div>`;
  document.getElementById("home").addEventListener("click", renderHome);
  paintChips();
}

function showAllDone() {
  document.getElementById("view").innerHTML =
    `<div class="card panel"><div class="tag">All clear</div>
     <div class="q" style="margin-top:10px">Nothing is due. Come back in a few days.</div></div>`;
}

renderHome();
