"use strict";

const main = document.querySelector("#main");
const announcer = document.createElement("div");
announcer.className = "sr";
announcer.setAttribute("role", "status");
document.body.append(announcer);

const topics = COURSE.flatMap((track, ti) => track.lessons.map((t, li) => ({ ...t, track, ti, li })));
const byId = new Map(topics.map(t => [t.id, t]));
const byLab = new Map(LABS.map(l => [l.id, l]));
const searchText = new Map(topics.map(t => [t.id, [t.track.title, t.title, t.idea, t.sample, ...t.trace.flat()].join(" ").toLowerCase()]));
const mapFilter = { query: "", level: "All levels" };
const attempts = new Map();
const storageKey = "terraform-atlas.progress.v1";
const caseStorageKey = "terraform-atlas.cases.v1";
let completed = new Set(), solvedCases = new Set(), lastTopic = "", storageOK = true;
let heroStep = 1, traceStep = 0, route = { page: "map" };

function stored(key) {
  const raw = localStorage.getItem(key);
  try { return JSON.parse(raw); } catch { return null; }
}

try {
  const data = stored(storageKey), cases = stored(caseStorageKey);
  if (Array.isArray(data?.done)) completed = new Set(data.done.filter(id => byId.has(id)));
  if (byId.has(data?.last)) lastTopic = data.last;
  if (Array.isArray(cases)) solvedCases = new Set(cases.filter(id => byCase.has(id)));
} catch { storageOK = false; }

function persist(key, value) {
  if (storageOK) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { storageOK = false; }
  }
  updateProgress();
}

function save() { persist(storageKey, { done: [...completed], last: lastTopic }); }

function updateProgress() {
  const bar = document.querySelector("#progress-bar");
  const game = route.page === "game" ? Campaign.progress() : null;
  bar.max = game ? game.max : topics.length;
  bar.value = game ? game.count : completed.size;
  bar.setAttribute("aria-label", game ? "Island beacons lit" : "Lessons completed");
  document.querySelector("#progress-label").textContent = `${bar.value} / ${bar.max} ${game ? "beacons lit" : "learned"}`;
  document.querySelector("#storage-note").textContent = game
    ? game.stored ? "Voyage checkpoints stay in this browser." : "Tab-only voyage. Export from the satchel to keep it."
    : storageOK ? "Lesson and case progress are saved in this browser." : "Browser storage is unavailable. Progress lasts for this tab only.";
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function codeBlock(text) {
  const pieces = text.split(/(#[^\n]*|"(?:\\.|[^"\\])*"|\b(?:terraform|resource|data|module|provider|variable|output|locals|for_each|for|in|if|dynamic|content|lifecycle|moved|removed|import|run|assert|action|true|false|null)\b|\b\d+(?:\.\d+)?\b)/g);
  return `<pre class="code-block"><code>${pieces.map((p, i) => {
    if (i % 2 === 0) return esc(p);
    const cls = p[0] === "#" ? "comment" : p[0] === '"' ? "string" : /^\d/.test(p) ? "number" : "keyword";
    return `<span class="tok-${cls}">${esc(p)}</span>`;
  }).join("")}</code></pre>`;
}

const pad = n => String(n).padStart(2, "0");
const trackNo = t => pad(t.ti + 1);
const lessonURL = id => `#lesson=${id}`;
const labURL = id => `#lab=${id}`;
const docURL = path => path.startsWith("https://") ? path : `https://developer.hashicorp.com/terraform/${path}`;
const external = (path, title) => `<a class="text-link" href="${esc(docURL(path))}" target="_blank" rel="noopener noreferrer">${esc(title)} <span aria-hidden="true">&#8599;</span></a>`;
const arrow = '<span aria-hidden="true">&#8594;</span>';
const back = '<span aria-hidden="true">&#8592;</span>';
const check = '<span aria-hidden="true">&#10003;</span>';

const HERO = [
  { title: "Write", caption: "Describe the destination.", line: 'input = "hello"', detail: "The configuration describes what should exist, not the commands for getting there." },
  { title: "Plan", caption: "Preview the difference.", line: "+ terraform_data.card", detail: "With no card in state, Terraform proposes one creation. Nothing has changed yet." },
  { title: "Apply", caption: "Make the reviewed change.", line: "1 added  /  next plan: no changes", detail: "Apply creates the card and records it in state. Plan again to see whether intent and reality agree." }
];

function heroFigure() {
  const h = HERO[heroStep];
  return `<div class="figure-label"><span>FIG. 01</span><span>THE TERRAFORM LOOP</span></div>
    <div class="hero-steps" role="group" aria-label="Explore the Terraform loop">${HERO.map((v, i) => `<button type="button" data-act="hero-step" data-choice="${i}" aria-pressed="${i === heroStep}"><small>0${i + 1}</small>${v.title}</button>`).join("")}</div>
    <div class="hero-readout"><strong>${esc(h.caption)}</strong><code>${esc(h.line)}</code><p>${esc(h.detail)}</p></div>`;
}

function showMap() {
  const next = lastTopic && !completed.has(lastTopic) ? byId.get(lastTopic) : topics.find(t => !completed.has(t.id)) || topics[0];
  const start = completed.size === topics.length ? "Revisit the guide" : lastTopic ? "Continue learning" : "Start the first lesson";
  main.innerHTML = `${caseHero(nextOpenCase() || CASES[0], `<a class="btn ghost" href="${lessonURL(next.id)}">${start}</a>`)}
    <div class="map-routes"><details class="loop-info"><summary>New to Terraform? Try the write / plan / apply loop</summary><div class="hero-figure" id="hero-figure">${heroFigure()}</div></details><a class="text-link" href="${lessonURL("aws-identity")}">Start the AWS path ${arrow}</a></div>
    <section class="catalogue" aria-labelledby="map-title">
      <div class="section-top"><div><div class="eyebrow"><i></i> Curriculum index</div><h2 id="map-title">Your topic map</h2></div>
      <span class="count-label">${COURSE.length} tracks <b>/</b> ${topics.length} lessons <b>/</b> ${LABS.length} labs</span></div>
      <p class="section-desc">Start at track 01 or jump to a concept. Each lesson has a worked example, a visual walkthrough and a prediction to check your understanding.</p>
      <div class="map-tools"><label class="search-wrap"><span aria-hidden="true" class="search-icon"></span><span class="sr">Search the topic map</span><input id="topic-search" type="search" placeholder="Find a topic, command or concept..." value="${esc(mapFilter.query)}"></label>
      <label class="level-picker"><span>Level</span><select id="level">${["All levels", "Foundation", "Practitioner", "Advanced"].map(l => `<option${mapFilter.level === l ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <p class="match-total" id="match-total" role="status"></p><div class="tracks" id="tracks"></div>
      <p class="scope-note"><b>Scope:</b> the Terraform language, CLI, state, testing, team workflows and extensibility. Provider-specific resources and release-specific options have their own references, linked throughout. Unless marked as a complete project, examples are excerpts.</p>
    </section>`;
  showMatches();
}

function showMatches() {
  const words = mapFilter.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let matches = 0;
  const cards = COURSE.map((track, ti) => {
    if (mapFilter.level !== "All levels" && mapFilter.level !== track.level) return "";
    const hits = track.lessons.filter(t => words.every(w => searchText.get(t.id).includes(w)));
    if (!hits.length) return "";
    matches += hits.length;
    const count = track.lessons.filter(t => completed.has(t.id)).length;
    return `<section class="track-card"><div class="track-head"><span class="track-number">${pad(ti + 1)}</span><div><div class="eyebrow">${track.level}</div><h3>${esc(track.title)}</h3></div></div><p>${esc(track.summary)}</p>
      <ul class="topic-list">${hits.map(t => `<li><a href="${lessonURL(t.id)}"><span class="dot ${completed.has(t.id) ? "learned" : ""}">${completed.has(t.id) ? check + '<span class="sr">Learned: </span>' : ""}</span><span>${esc(t.title)}</span><span class="row-arrow" aria-hidden="true">&#8599;</span></a></li>`).join("")}</ul>
      <div class="track-foot"><span>TRACK ${pad(ti + 1)}</span><span>${count} / ${track.lessons.length} learned</span></div></section>`;
  });
  document.querySelector("#match-total").textContent = `${matches} of ${topics.length} lessons shown`;
  document.querySelector("#tracks").innerHTML = matches ? cards.join("") : `<div class="empty"><h3>No matching lessons</h3><p>Try a shorter term or clear the level filter.</p><button class="control" data-act="clear-search">Clear filters</button></div>`;
}

function lessonRail(t) {
  return `<a class="back-link" href="#map">${back} Topic map</a><div class="rail-section"><span class="eyebrow">Track ${trackNo(t)}</span><h2>${esc(t.track.title)}</h2>
    <ol class="rail-list">${t.track.lessons.map((v, i) => `<li><a href="${lessonURL(v.id)}"${v.id === t.id ? ' aria-current="page"' : ""}><span class="rail-num">${completed.has(v.id) ? check + '<span class="sr">Learned</span>' : pad(i + 1)}</span>${esc(v.title)}</a></li>`).join("")}</ol></div>`;
}

function traceHTML(t) {
  return `<div class="trace-path" role="group" aria-label="Walk through the example">${t.trace.map(([label], i) => `<button data-act="trace" data-choice="${i}" aria-pressed="${i === traceStep}"><small>0${i + 1}</small><strong>${esc(label)}</strong></button>`).join("")}</div>
    <div class="trace-detail"><span class="eyebrow">Step 0${traceStep + 1} / 0${t.trace.length}</span><p>${esc(t.trace[traceStep][1])}</p></div>`;
}

function quizHTML(t) {
  const answer = attempts.has(t.id) ? attempts.get(t.id) : completed.has(t.id) ? t.correct : null;
  const right = answer === t.correct;
  const challenge = right && CASES.find(c => c.related.includes(t.id) && !solvedCases.has(c.id));
  return `<div class="eyebrow"><i></i> Prediction check</div><h2>${esc(t.question)}</h2>
    <div class="choices" role="group" aria-label="Answer choices">${t.answers.map((v, i) => `<button data-act="answer" data-choice="${i}" aria-pressed="${i === answer}" class="choice${i === answer ? right ? " right" : " wrong" : ""}"><span>${"ABC"[i]}</span>${esc(v)}</button>`).join("")}</div>
    ${answer === null ? '<p class="fine">Choose an answer. A correct prediction marks this lesson learned.</p>' : `<div class="feedback ${right ? "ok" : "retry"}"><strong>${right ? "Correct. Lesson learned." : "Not quite. Try another answer."}</strong> ${esc(t.why)}</div>`}
    ${challenge ? `<p class="case-invite"><a class="text-link" href="${caseURL(challenge.id)}">Put this to work: ${esc(challenge.title)} ${arrow}</a></p>` : ""}`;
}

function showLesson(t) {
  const ix = topics.indexOf(t), prev = topics[ix - 1], next = topics[ix + 1], lab = byLab.get(t.lab);
  main.innerHTML = `<div class="lesson-layout"><aside class="lesson-rail" aria-label="Lessons in this track" id="lesson-rail">${lessonRail(t)}</aside>
    <article class="lesson-body"><header class="lesson-heading"><div class="eyebrow"><i></i> Lesson ${trackNo(t)}.${pad(t.li + 1)} <b>/</b> ${t.track.level}</div><h1>${esc(t.title)}</h1><p>${esc(t.idea)}</p></header>
    <section class="panel example-panel"><div class="panel-heading"><h2>Worked example</h2><span class="tag">Field note ${trackNo(t)}.${pad(t.li + 1)}</span></div>
      ${codeBlock(t.sample)}${t.id === "first-run" ? `<p class="fine">Run these commands in <code>first-run</code> beside this guide. <a class="text-link" href="first-run/main.tf" download="main.tf">Get the complete main.tf</a>.</p>` : ""}
      ${t.id === "aws-placement" ? `<details><summary>Optional: try a read-only plan in your AWS development account</summary><p class="fine">Use only an account and subnet you are authorized to inspect. In the <code>aws-readonly</code> folder beside this guide, use your team's approved credentials and run <code>terraform init</code>, then <code>terraform plan</code>. Enter the expected development account ID, region and existing subnet ID in your terminal. Unlike the lab, this downloads the provider and reads AWS. There are no managed resources and no apply is needed. <a class="text-link" href="aws-readonly/main.tf" download="main.tf">View the complete project file</a>.</p></details>` : ""}
      <h3 class="trace-title">Follow the example</h3><div id="trace">${traceHTML(t)}</div>
    </section><section class="panel quiz" id="quiz-body">${quizHTML(t)}</section>
    <div class="lesson-links">${external(t.doc, "Official reference")}<a class="text-link" href="#game">Return to voyage ${arrow}</a>${lab ? `<a class="text-link" href="${labURL(lab.id)}">Try lab: ${esc(lab.title)} ${arrow}</a>` : ""}</div>
    <nav class="pager" aria-label="Lesson navigation">${prev ? `<a class="btn plain" href="${lessonURL(prev.id)}">${back} Previous</a>` : `<a class="btn plain" href="#map">${back} Map</a>`}${next ? `<a class="btn primary" href="${lessonURL(next.id)}">Next: ${esc(next.title)} ${arrow}</a>` : `<a class="btn primary" href="#map">Return to topic map ${arrow}</a>`}</nav>
    </article></div>`;
}

const iconPaths = {
  plan: '<path d="M5 5h14v5H5zM10 15h15v5H10zM15 25h13M3 17h3m-2-2v4"/>',
  graph: '<path d="m8 16 8-8 9 8-9 8z"/><circle cx="7" cy="16" r="3"/><circle cx="16" cy="6" r="3"/><circle cx="26" cy="16" r="3"/><circle cx="16" cy="26" r="3"/>',
  identity: '<path d="M5 6h22v20H5zM11 6v20M14 12h9m-9 7h7"/>',
  values: '<path d="M4 6h24L19 17v8l-6 3V17z"/>',
  refactor: '<path d="M3 9h20l-5-5m5 5-5 5M29 23H9l5 5m-5-5 5-5"/>',
  aws: '<path d="M16 28s9-9 9-16a9 9 0 0 0-18 0c0 7 9 16 9 16z"/><circle cx="16" cy="12" r="3"/>'
};

function labIcon(id) {
  return `<svg class="lab-icon" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[id]}</svg>`;
}

function showLabs() {
  main.innerHTML = `<header class="page-heading"><div class="eyebrow"><i></i> Practice room</div><h1>See what changes before you apply.</h1><p>Pick a bench. Make a prediction before each click, then compare it with the result. These are browser simulations: no CLI, credentials, files or cloud resources are touched.</p></header>
    <div class="lab-cards">${LABS.map((l, i) => `<a class="lab-card" href="${labURL(l.id)}"><div class="lab-card-top">${labIcon(l.id)}<span class="eyebrow">Bench 0${i + 1}</span></div><small>${esc(l.tag)}</small><h2>${esc(l.title)}</h2><p>${esc(l.intro)}</p><span class="text-link">Open the bench ${arrow}</span></a>`).join("")}</div>`;
}

function showLab(l) {
  main.innerHTML = `<div class="lab-page"><a class="back-link" href="#labs">${back} All practice labs</a>
    <header class="page-heading"><div class="eyebrow"><i></i> Bench 0${LABS.indexOf(l) + 1} <b>/</b> ${esc(l.tag)}</div><h1>${esc(l.title)}</h1><p>${esc(l.intro)}</p></header>
    <div class="challenge"><div><span class="eyebrow">Your experiment</span><p>${esc(l.task)}</p></div>${control("lab-reset", "Reset lab")}</div>
    <div id="bench">${labViews[l.id](labState[l.id])}</div>
    <div class="lesson-links"><a class="text-link" href="${lessonURL(l.lesson)}">${back} Related lesson: ${esc(byId.get(l.lesson).title)}</a><span class="tag">Simulation only</span></div></div>`;
}

function render(focus = false) {
  const hash = location.hash.slice(1);
  const [page, id] = hash.split("=");
  traceStep = 0;
  const voyage = !hash || ["game", "chapter", "quest", "gate", "journal"].includes(page);
  main.classList.toggle("voyage-page", voyage);
  if (voyage) {
    route = { page: "game" }; Campaign.view(page || "game", id);
  } else if (page === "lesson" && byId.has(id)) {
    route = { page, id }; lastTopic = id; save(); showLesson(byId.get(id));
  } else if (page === "lab" && byLab.has(id)) {
    route = { page, id }; showLab(byLab.get(id));
  } else if (hash === "labs") {
    route = { page: "labs" }; showLabs();
  } else if (page === "case" && byCase.has(id)) {
    route = { page, id }; showCase(byCase.get(id));
  } else if (hash === "cases") {
    route = { page: "cases" }; showCases();
  } else {
    route = { page: "map" }; showMap();
  }
  for (const [selector, pages] of [["#nav-game", ["game"]], ["#nav-map", ["map", "lesson"]], ["#nav-cases", ["case", "cases"]], ["#nav-labs", ["lab", "labs"]]]) {
    const link = document.querySelector(selector);
    if (pages.includes(route.page)) link.setAttribute("aria-current", "location"); else link.removeAttribute("aria-current");
  }
  document.title = `${main.querySelector("h1").textContent} | Terraform Atlas`;
  updateProgress();
  if (focus) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

function focusAction(action, choice) {
  const btn = [...main.querySelectorAll("button[data-act]")].find(b => b.dataset.act === action && b.dataset.choice === choice && !b.disabled);
  (btn || main.querySelector("#bench button:not(:disabled)") || main).focus({ preventScroll: true });
}

main.addEventListener("click", event => {
  const button = event.target.closest("button[data-act]");
  if (!button || button.disabled) return;
  const { act, choice } = button.dataset;
  if (act === "clear-search") {
    mapFilter.query = ""; mapFilter.level = "All levels"; showMap(); document.querySelector("#topic-search").focus(); return;
  }
  if (act === "hero-step") {
    heroStep = Number(choice); document.querySelector("#hero-figure").innerHTML = heroFigure(); announcer.textContent = HERO[heroStep].detail;
  } else if (route.page === "lesson") {
    const t = byId.get(route.id);
    if (act === "trace") {
      traceStep = Number(choice); document.querySelector("#trace").innerHTML = traceHTML(t); announcer.textContent = t.trace[traceStep][1];
    } else if (act === "answer") {
      const selected = Number(choice); attempts.set(t.id, selected);
      if (selected === t.correct) { completed.add(t.id); save(); document.querySelector("#lesson-rail").innerHTML = lessonRail(t); }
      document.querySelector("#quiz-body").innerHTML = quizHTML(t);
      announcer.textContent = document.querySelector(".feedback").textContent;
    }
  } else if (route.page === "lab") {
    announcer.textContent = changeLab(route.id, act, choice);
    document.querySelector("#bench").innerHTML = labViews[route.id](labState[route.id]);
  } else if (route.page === "case" && act === "case-reset") {
    caseRuns.delete(route.id); showCase(byCase.get(route.id));
    main.querySelector("[data-patch]").focus();
    announcer.textContent = "Attempt reset. Previously solved cases stay solved.";
    return;
  }
  focusAction(act, choice);
});

main.addEventListener("input", e => {
  if (e.target.id === "topic-search") { mapFilter.query = e.target.value; showMatches(); }
});
main.addEventListener("change", e => {
  if (e.target.id === "level") { mapFilter.level = e.target.value; showMatches(); }
  if (route.page === "case" && e.target.hasAttribute("data-patch")) editCase(byCase.get(route.id), e.target);
});
main.addEventListener("submit", e => {
  if (route.page === "case" && e.target.id === "case-patch") {
    e.preventDefault(); submitCase(byCase.get(route.id));
  }
});
document.querySelector(".skip").addEventListener("click", e => { e.preventDefault(); main.focus(); });
window.addEventListener("hashchange", () => render(true));
Campaign.attach(main);
render();
