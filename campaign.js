"use strict";

const Campaign = (() => {
  const V = Voyage;
  const gateGuides = [
    ["init", "plan-apply"], ["types", "transform"], ["aliases", "graph"], ["instances", "lifecycle"],
    ["module-interface", "module-sources"], ["drift", "secrets"], ["import", "remove"], ["tests", "debug"],
    ["automation", "stacks"], ["provider-dev", "provider-versions"], ["aws-placement", "aws-compute", "aws-state"]
  ];
  const emblems = {
    scout: '<circle cx="20" cy="20" r="13"/><path d="m25 11-2 12-10 6 4-13zM18 18l5 5"/>',
    scribe: '<path d="M8 32l5-12L27 6l7 7-14 14-12 5zm5-12 7 7m4-18 7 7M7 35h23"/>',
    warden: '<path d="m20 4 14 6-2 13c-2 5-7 9-12 13-5-4-10-8-12-13L6 10zM12 19h16m-14 4h12m-9-9h6"/>',
    lamp: '<path d="M10 15h20l-3 15H13zM9 33h22M13 12l7-7 7 7M20 17v9m-4-3h8"/>',
    gem: '<path d="m4 15 8-8h16l8 8-16 20zM4 15h32m-16 20-6-20 6-8 6 8z"/>',
    book: '<path d="M3 9q9-3 17 2 8-5 17-2v23q-9-3-17 1-8-4-17-1zM20 11v22M7 15l8 1m10 0 8-2"/>',
    anvil: '<path d="M3 12h26v5l-8 4 2 7 6 1v3H9v-3l6-1 2-7-8-2zM29 12h8l-8 5"/>',
    bridge: '<path d="M3 17h34v15h-6v-6a5 5 0 0 0-10 0v6h-3v-6a5 5 0 0 0-10 0v6H3zM5 10v7m9-7v7m10-7v7m10-7v7M4 12h31"/>',
    glass: '<path d="M9 5h22M9 35h22M12 6c0 10 3 10 8 14-5 4-8 5-8 14m16-28c0 10-3 10-8 14 5 4 8 5 8 14M15 11h10m-9 19 4-5 4 5z"/>',
    seal: '<circle cx="20" cy="15" r="10"/><path d="m14 23-5 12 7-3 4 3 2-10m4-2 5 11-7-3M15 15l3 3 7-8"/>',
    scope: '<path d="m5 17 21-10 5 9-21 11zM25 7l4-2 6 11-4 2M17 24l4 4m0-4v12m0-9-9 9m9-9 9 9"/>',
    writ: '<path d="M9 6h21a4 4 0 0 1 4 4v3h-6m0-3v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3h17v3a4 4 0 0 0 7 2M9 6v21m5-13h9m-9 5h8"/>',
    press: '<path d="M6 34h28M9 31V7h22v24M6 7h28M20 7v11m-6-5h12m-13 6h14v4H13zM10 28h20"/>',
    crown: '<path d="m3 13 9 7 8-13 8 13 9-7-5 17H8zM8 34h24m-15-9 3-4 3 4-3 3z"/>'
  };
  const marks = ["lamp","book","scout","anvil","bridge","glass","seal","scope","writ","press","crown"];
  const landmarks = [
    '<path d="m-20 4 10-4m-8 4v4m5-6v4M-5 3l2-19h6L6 3z"/><path class="fire" d="M-5-16h10l-5-9z"/>',
    '<path d="M-15 2v-11l7-7 8 5 8-7 8 8v12l-15 3z"/><path class="roof" d="m-17-9 9-10 9 7-2 3-7-5-6 7zm17-2 8-10 11 11-3 2-8-7-6 7z"/>',
    '<path d="m-14 3 3-19h4l3 18m4 0 3-26h5l4 25"/><path class="fire" d="m0-23 5-8 6 8z"/><path class="roof" d="m-13-16 4-6 5 6z"/>',
    '<path d="M-17 3v-12l7 3v-5l8 4 8-3 2-10h5l1 22z"/><path class="roof" d="M7-20h7v3H7z"/><path class="fire" d="M-6 2v-6a4 4 0 0 1 8 0v6z"/>',
    '<path d="M-21-4h39v9h-5V1a5 5 0 0 0-10 0v5h-5V1a5 5 0 0 0-10 0v5h-6z"/><path d="M-17-11v8m10-8v8m12-8v8m10-8v8" fill="none"/>',
    '<path d="M-15 2v-10a15 15 0 0 1 30 0V2z"/><path class="roof" d="M-17-7q3-15 17-16 14 2 17 16z"/><path class="door" d="M-4 3v-9a4 4 0 0 1 8 0v9z"/>',
    '<path d="M-16 4v-7H4v7M-10-3v-18l24 3-1 3-18-1v13"/><path d="M10-15v8q-5 5-6 0" fill="none"/><path class="roof" d="m-18-3 5-6h10l6 6z"/>',
    '<path d="M-13 3v-9h23v9z"/><path class="roof" d="M-15-6a14 14 0 0 1 28 0z"/><path d="m-1-18 17-8 3 6-16 8z"/>',
    '<path d="M-17-7h34v3h-34zm4 3h4v8h-4zm11 0h4v8h-4zm11 0h4v8H9zM-17 4h34v3h-34z"/><path class="roof" d="m-19-7 19-14 19 14z"/>',
    '<path d="M-14 3v-16h28v16M-6-13v-7h13v7"/><path class="roof" d="M-17-14h34v4h-34z"/><path class="door" d="M-8 2v-8H7v8z"/>',
    '<path d="M-15 4v-14l5 4 4-4v-9l6-9 5 9v9l5 4 5-4v14z"/><path class="fire" d="m-5-18 5-11 5 11z"/><path class="door" d="M-4 4v-8l4-3 4 3v8z"/>'
  ];
  const icon = (id, size = 32) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${emblems[id] || emblems.gem}</svg>`;
  const points = [[57,205],[145,252],[246,216],[348,252],[465,216],[535,144],[432,117],[327,152],[202,115],[276,50],[401,49]];
  let player, storeOK = true, saveNote = "", active = null, pendingImport = null, selectedSlot = "";
  const a = (text, href, cls = "btn primary") => `<a class="${cls}" href="#${esc(href)}">${esc(text)}</a>`;
  const btn = (label, action, value = "", cls = "control", disabled = false) => `<button type="button" class="${cls}" data-rpg="${action}" data-value="${esc(value)}"${disabled ? " disabled" : ""}>${esc(label)}</button>`;
  const chapterURL = c => `chapter=${c.id}`;

  function load() {
    if (player) return;
    player = V.blank();
    let raw;
    try { raw = localStorage.getItem(V.key); } catch { storeOK = false; }
    if (raw) {
      try { player = V.restore(JSON.parse(raw)); } catch { saveNote = "The existing voyage save could not be read. You can import a backup from the satchel."; }
    }
  }
  function write() {
    if (storeOK) {
      try { localStorage.setItem(V.key, JSON.stringify(player)); saveNote = ""; }
      catch { storeOK = false; }
    }
    document.querySelectorAll("[data-save-label]").forEach(el => { el.textContent = saveLabel(); });
    updateProgress();
  }
  const saveLabel = () => !storeOK ? "Tab-only checkpoint. Export your save from the satchel." : saveNote || "Checkpoint kept in this browser.";
  function progress() { load(); return { count: player.seals.length, max: V.islands.length, stored: storeOK }; }
  function go(where) {
    if (location.hash === `#${where}`) render(true);
    else location.hash = where;
  }
  function chart() {
    const current = V.firstOpen(player);
    const path = points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
    const sites = V.islands.map((c, i) => {
      const [x,y] = points[i], lit = player.seals.includes(c.id), here = !lit && c === current, state = lit ? "lit" : here ? "current" : "charted";
      return `<a href="#${chapterURL(c)}" aria-label="Chapter ${i + 1}: ${esc(c.name)}, ${state}" class="isle-pin ${state}"><title>${esc(c.name)} / ${state}</title><g transform="translate(${x} ${y})">
        <ellipse class="shoal" cx="0" cy="4" rx="33" ry="15"/><path class="cliff" d="m-26 3 12-9 24-2 17 10-5 8-20 6-21-5z"/><path class="grass" d="m-26 3 12-11 24-3 17 13-26 8z"/>
        <g class="landmark">${landmarks[i]}</g>${lit ? '<circle class="beacon-star" cx="14" cy="-19" r="2.8"/>' : ""}
        ${here ? '<ellipse class="isle-ring" cx="0" cy="3" rx="34" ry="16"/>' : ""}<text text-anchor="middle" y="31">${pad(i + 1)}</text></g></a>`;
    }).join("");
    return `<svg class="sea-map" viewBox="0 0 600 305" role="group" aria-label="Chart of eleven selectable islands, also listed below">
      <defs><pattern id="tides" width="56" height="37" patternUnits="userSpaceOnUse"><path d="M8 20q4-3 8 0t8 0m14 10h6" fill="none" stroke="#719e97" opacity=".29"/></pattern></defs>
      <rect width="600" height="305" rx="14" fill="#143d47"/><rect width="600" height="305" rx="14" fill="url(#tides)"/>
      <g fill="none" stroke="#5d8c86" opacity=".42"><path d="M15 72q46-55 107-38t82-20M15 80q54-50 105-38t83-20M400 294q63-39 121-40t68-30M408 298q50-31 117-37t65-25"/></g>
      <path d="${path}" fill="none" stroke="#e4cb93" stroke-width="2" stroke-dasharray="3 7" opacity=".8"/>
      <polyline points="${points.slice(0, Math.min(points.length,player.seals.length + 1)).map(p => p.join(",")).join(" ")}" fill="none" stroke="#e8c27e" stroke-width="2.5"/>${sites}
      <g transform="translate(${points[current.index][0] - 33} ${points[current.index][1] + 26})" aria-hidden="true"><path d="m-12 0 22-1-5 5H-7z" fill="#c39261"/><path d="M0-15v14m0-13L-9-3h9z" fill="#fff0bd" stroke="#d7bb88"/><path d="m2-11 6 8H2z" fill="#de9768"/></g>
      <g transform="translate(537 45)" fill="none" stroke="#e6cc98"><circle r="16" opacity=".55"/><path d="m0-14 4 14-4 14-4-14zM-13 0h26"/><text y="-22" text-anchor="middle" stroke="none" fill="#e6cc98" font-size="9">N</text></g>
      <text x="27" y="282" fill="#aacbc2" font-family="Georgia, serif" font-style="italic" font-size="13">The Drift Sea</text></svg>`;
  }
  function crew() {
    return `<section id="crew" class="voy-section"><div class="voy-kicker">CREW ROSTER / CHOOSE A STARTING TOOL</div><h2>Who are you on deck?</h2>
      <p class="voy-muted">Every role can finish every quest. Your role determines which tool you carry until the first beacon unlocks the full set.</p>
      <div class="crew-grid">${Object.entries(V.roles).map(([id, r]) => `<button class="crew-card" data-rpg="enlist" data-value="${id}">${icon(id, 39)}<span><small>${esc(r.tool)}</small><strong>${esc(r.name)}</strong><span>${esc(r.detail)}</span></span></button>`).join("")}</div></section>`;
  }
  function hud() {
    const role = V.roles[player.role];
    return `<div class="voy-hud"><span>${icon(player.role || "scout", 24)}<b>${role ? esc(role.name) : "Unassigned crew"}</b></span><span>${esc(V.rank(player))} <b>${V.xp(player)} XP</b></span><span><b>${player.wins.length}/${V.islandByQuest.size}</b> quest checkpoints</span>${a("Open satchel", "journal", "text-link")}</div>`;
  }
  const statusOf = c => player.seals.includes(c.id) ? "Beacon lit" : V.open(player, c) ? "Harbor open" : "In the mist";
  function world() {
    const ended = player.seals.length === V.islands.length;
    const resume = player.last !== "game" ? player.last : V.next(player);
    return `<section class="voy-hero"><div><div class="voy-kicker">TERRAFORM ATLAS PRESENTS / AN OFFLINE RPG</div><h1>The Drift <em>Isles</em></h1>
      <p>${ended ? "Eleven beacons burn from Lantern Harbor to the Crown. Your fleet is home. Revisit any island or open the journal of the coast you restored." : "Eleven beacons once guided ships through the Drift Sea. Now the charts and the coastline disagree. Join the keepers: repair real Terraform patterns to bring each light back."}</p>
      <div class="voy-actions">${!player.role ? btn("Choose your role", "crew", "", "btn honey") : ended ? a("See your relics", "journal", "btn honey") : a("Resume expedition", resume, "btn honey")}
      ${a("Field guide", "map", "btn ghost")}</div><small class="hero-caption">No cloud login. No real infrastructure. No penalty for experimenting.</small></div>
      <figure class="voy-chart">${chart()}<figcaption><span>THE KEEPERS' CHART</span><span>${player.seals.length} / 11 beacons lit</span></figcaption></figure></section>
      ${hud()}${!player.role ? crew() : ""}
      <section class="voy-section"><div class="voy-kicker">SAILING ORDERS</div><h2>Your chapters</h2><p class="voy-muted">Explore quests within an open island in any order. Finish them to face its gate. Each gate stage is a checkpoint; clearing the gate lights the next route.</p>
      <div class="isle-grid">${V.islands.map(c => `<a class="isle-card ${V.open(player, c) ? "accessible" : ""}" href="#${chapterURL(c)}"><span class="chapter-no">${pad(c.index + 1)}</span><div><small>${esc(statusOf(c))} / ${c.topics.filter(id => player.wins.includes(id)).length} of ${c.topics.length} quests</small><h3>${esc(c.name)}</h3><span>${esc(c.subject)}</span></div></a>`).join("")}</div></section>`;
  }
  function topbar(c) {
    return `<div class="voy-topbar">${a("World chart", "game", "back-link")}${c ? `<span>/</span>${a(c.name, chapterURL(c), "back-link")}` : ""}<span class="voy-spacer"></span>${a("Satchel", "journal", "text-link")}</div>`;
  }
  function chapter(c) {
    const access = Boolean(player.role) && V.open(player, c), ready = V.gateOpen(player, c), cleared = player.seals.includes(c.id);
    return `${topbar()}<section class="chapter-banner"><div class="voy-kicker">CHAPTER ${pad(c.index + 1)} / ${esc(statusOf(c))}</div><h1>${esc(c.name)}</h1>
      <blockquote>${esc(c.arrival)}<cite>${esc(c.keeper)}</cite></blockquote><div class="chapter-insignia" aria-hidden="true">${icon(marks[c.index], 78)}</div></section>
      ${hud()}${!access ? `<div class="voy-notice">${player.role ? `Light the beacon at ${esc(V.islands[c.index - 1]?.name || c.name)} to land here.` : "Enlist a keeper before starting missions."} ${a(player.role ? "Resume the open route" : "Choose a role", player.role ? V.next(player) : "game", "text-link")} &middot; The field guide is always open.</div>` : ""}
      <div class="voy-section"><div class="voy-kicker">${esc(c.subject)} / QUEST BOARD</div><h2>Work on this island</h2><div class="quest-board">${c.topics.map((id, i) => {
        const q = EXPEDITION_QUESTS[id], done = player.wins.includes(id);
        return `<div class="quest-line"><span class="quest-seal ${done ? "won" : ""}">${done ? "&#10003;" : pad(i + 1)}</span><div><strong>${esc(q.title)}</strong><small>${esc(byId.get(id).title)}</small></div>${access ? a(done ? "Rehearse" : "Enter", `quest=${id}`, "btn plain") : a("Read", `lesson=${id}`, "text-link")}</div>`;
      }).join("")}</div></div><div class="gate-card">${icon("lamp", 48)}<div><div class="voy-kicker">CHAPTER HURDLE / ${c.rounds.length} STAGES</div><h2>${esc(c.gate)}</h2><p>${cleared ? `Relic earned: ${esc(c.relic)}` : `Reward: ${esc(c.relic)} + 75 XP. ${ready ? "The gate is ready." : "Finish this island's quests to enter."}`}</p></div>
      ${access && ready ? a(cleared ? "View relic" : "Enter the gate", `gate=${c.id}`, "btn honey") : ""}</div>`;
  }
  function journal() {
    const earned = V.islands.filter(c => player.seals.includes(c.id));
    return `${topbar()}<header class="page-heading"><div class="voy-kicker">KEEPER'S SATCHEL</div><h1>Your voyage journal</h1><p>${esc(V.rank(player))} &middot; ${V.xp(player)} XP &middot; ${earned.length} of 11 relics. Every inscription is a rule you can take back to a real Terraform project.</p></header>
      <div class="relic-grid">${earned.length ? earned.map(c => `<article class="relic-card">${icon(marks[c.index], 35)}<div><small>CHAPTER ${pad(c.index + 1)}</small><h3>${esc(c.relic)}</h3><p>${esc(c.inscription)}</p>${a("Return to island", chapterURL(c), "text-link")}</div></article>`).join("") : `<div class="voy-notice">Your first keepsake is the Pilot's Lantern. Earn it at the Fog Bell to unlock the other crew tools.</div>`}</div>
      <section class="panel save-panel"><div class="voy-kicker">CHECKPOINT ARCHIVE</div><h2>Carry your save with you</h2><p>Drafts, gate stages and relics are saved locally. Export a JSON copy before changing browsers or moving the guide. Import replaces only the RPG campaign, not your classic lessons or AWS cases.</p>
      <div class="voy-actions">${btn("Export checkpoint", "export", "", "btn primary", !player.role)}${btn("Import checkpoint", "import")}<input type="file" id="voy-import" accept=".json,application/json" hidden></div>
      <small data-save-label>${esc(saveLabel())}</small><div id="import-outcome" role="status"></div></section>${a(player.role ? "Return to the expedition" : "Choose your role", "game", "btn plain")}`;
  }

  function picks(key, label, pairs, selected) {
    return `<fieldset class="voy-picks"><legend>${esc(label)}</legend>${pairs.map(([v, t]) => `<button type="button" data-rpg="pick" data-key="${key}" data-value="${esc(v)}" aria-pressed="${String(selected) === String(v)}">${esc(t)}</button>`).join("")}</fieldset>`;
  }
  function simEditor(p, d) {
    if (p.model === "lamps" || p.model === "drift") {
      const markers = (name, members) => `<div class="dock-strip"><span>${name}</span><div>${[0, 1, 2].map(i => `<i class="${members.includes(i) ? "on" : ""}" aria-hidden="true">${members.includes(i) ? "&#9670;" : "&middot;"}</i>`).join("")}</div><small>${members.length} lamp${members.length === 1 ? "" : "s"}</small></div>`;
      return `${p.model === "lamps" ? picks("count", "Configured lamp count", [0,1,2,3].map(n => [n, String(n)]), d.count) : btn("Remove one lamp outside Terraform", "lamp", "lose", "control", !d.live.length)}
        ${markers("Configuration", indexList(d.count))}${markers("Saved ledger", d.recorded)}${markers("Actual dock", d.live)}
        <div class="voy-actions">${btn("Plan", "lamp", "plan")}${btn("Apply reviewed plan", "lamp", "apply", "control", !d.preview)}</div>${codeBlock(d.log)}
        <details class="crew-notes"><summary>See the Terraform behind the lamps</summary>${codeBlock(`resource "local_file" "lamp" {\n  count    = ${d.count}\n  filename = "\${path.module}/lamp-\${count.index}.txt"\n  content  = "lit"\n}`)}<p class="fine">The trainer models whether each file exists; it never writes these files.</p></details>`;
    }
    if (p.model === "graph") return `${graphFigure({ ...d, done: [] }).svg}
      ${picks("cycle", "VPC waits for VM", [["true","Keep wait"],["false","Remove wait"]], d.cycle)}
      ${picks("extra", "Subnet waits for security group", [["true","Keep wait"],["false","Remove wait"]], d.extra)}<p class="fine">Solid edges are references and cannot be removed. Dashed edges are optional waits.</p>`;
    if (p.model === "lookup") return `${picks("account","Effective role",[["dev","Development"],["prod","Production"]], d.account)}
      ${picks("region","Provider region",[["us-east-1","us-east-1"],["us-west-2","us-west-2"]], d.region)}
      ${codeBlock(`provider "aws" {\n  region              = "${d.region}"\n  allowed_account_ids = ["${AWS_ACCOUNTS.dev}"]\n}\n# Caller account: ${AWS_ACCOUNTS[d.account]}`)}`;
    if (p.model === "filter") return `${picks("env","Environment",[["dev","dev"],["prod","prod"]], d.env)}${picks("min","Minimum replicas",[1,2,3].map(i => [i,String(i)]), d.min)}
      <table class="services"><caption class="sr">Service filter inputs</caption><thead><tr><th>Signal</th><th>Env</th><th>Replicas</th></tr></thead><tbody>${SERVICES.map(s => `<tr class="${s.env === d.env && s.replicas >= d.min ? "pass" : ""}"><td>${s.name}</td><td>${s.env}</td><td>${s.replicas}</td></tr>`).join("")}</tbody></table>
      ${codeBlock(`output = ${JSON.stringify(V.filterResult(d))}`)}`;
    const changes = addressChanges(WORKERS, d.names, d.keyed);
    return `${picks("keyed","Instance addresses",[["false","count / index"],["true","for_each / key"]], d.keyed)}
      <fieldset class="voy-picks"><legend>Keep these ferries</legend>${WORKERS.map(w => `<button type="button" data-rpg="ferry" data-value="${w}" aria-pressed="${d.names.includes(w)}">${w}</button>`).join("")}</fieldset>
      ${codeBlock(changes.map(c => `${({same:"= Keep",del:"- Destroy",edit:"~ Update",add:"+ Create"})[c.kind]} worker${c.address} : ${c.from || ""}${c.kind === "edit" ? " -> " + c.to : ""}`).join("\n"))}`;
  }
  function editor(r, d) {
    const p = r.p;
    if (p.kind === "sim") return simEditor(p, d);
    const bag = V.shuffle(V.options(p), p.title);
    if (p.kind === "trail") return `<div class="voy-kicker">BUILD THE WORKFLOW / ${d.queue.length} OF ${p.steps.length} STATIONS</div>
      <ol class="trail-queue">${p.steps.map((_, i) => `<li class="${d.queue[i] ? "filled" : ""}"><span>${pad(i + 1)}</span>${esc(d.queue[i] || "Empty station")}</li>`).join("")}</ol>
      <div class="token-bag">${bag.map((t, i) => btn(t, "enqueue", i, "token", d.queue.includes(t) || d.queue.length >= p.steps.length)).join("")}</div>${btn("Undo last station", "undo", "", "control", !d.queue.length)}`;
    return `<div class="voy-kicker">CONFIGURATION PATCH</div><div id="rune-preview">${codeBlock(V.fill(p, d))}</div>
      <p class="fine">Type into a slot or focus it and pick a token below. This trainer matches the requested forms; it does not run HCL or shell commands.</p>
      <div class="rune-slots">${p.slots.map(([k]) => `<label>${esc(k)}<input data-rune="${k}" value="${esc(d[k])}" maxlength="180" autocomplete="off" spellcheck="false" placeholder="Fill ${esc(k)}"></label>`).join("")}</div>
      <div class="voy-kicker">TOKEN POUCH</div><div class="token-bag">${bag.map((t, i) => btn(t, "token", i, "token")).join("")}</div>`;
  }
  function reference(r) {
    return byId.get(r.gate ? gateGuides[r.c.index][r.stage] : r.id);
  }
  function workshop(r) {
    const p = r.p, d = V.draft(player, r), topic = reference(r);
    const kits = player.seals.length ? Object.keys(V.roles) : [player.role];
    return `${topbar(r.c)}<header class="quest-heading"><div class="voy-kicker">${r.gate ? `CHAPTER HURDLE: ${esc(r.c.gate)} / STAGE ${r.stage + 1} OF ${r.c.rounds.length}` : `CHAPTER ${pad(r.c.index + 1)} / ${r.cleared ? "REHEARSAL / ALREADY EARNED" : "QUEST CONTRACT"}`}</div><h1>${esc(p.title)}</h1><p>${esc(p.task)}</p></header>
      <div class="quest-work"><aside class="evidence-box"><div class="voy-kicker">DISPATCH FROM ${esc(r.c.keeper.split(",")[0])}</div><h2>What you know</h2>${codeBlock(p.evidence)}
        <details class="crew-notes"><summary>Learn the concept first</summary><p>${esc(topic.idea)}</p>${codeBlock(topic.sample)}${a(`Open lesson: ${topic.title}`, `lesson=${topic.id}`, "text-link")}</details>
        <div class="voy-kicker tool-label">YOUR CREW TOOLS</div><div class="voy-actions">${kits.map(id => btn(V.roles[id].tool, "kit", id)).join("")}</div><div id="kit-answer" aria-live="polite"></div></aside>
      <section class="panel work-panel"><div class="panel-heading"><h2>${({sim:"Operate the model",rune:"Mend the blueprint",trail:"Plot the course"})[p.kind]}</h2><span class="tag">${r.gate ? "Gate checkpoint" : r.cleared ? "Practice" : "+25 XP"}</span></div>
      <form id="voy-work"><div id="voy-editor">${editor(r, d)}</div><div class="turn-in"><button type="submit" class="btn primary">${r.gate ? "Test the gate seal" : "Check my work"} &#8594;</button>${btn("Reset this attempt", "reset")}</div></form>
      <div id="voy-feedback" role="status"></div><small class="checkpoint-note" data-save-label>${esc(saveLabel())}</small></section></div>`;
  }
  function receipt(r, result) {
    const finished = player.seals.length === V.islands.length;
    const heading = result.relic ? `${r.c.relic} recovered` : r.gate ? "Gate checkpoint reached" : result.earned ? "Quest checkpoint reached" : "Rehearsal complete";
    return `${topbar(r.c)}<section class="reward-room"><div class="reward-sigil">${icon(result.relic ? marks[r.c.index] : "lamp", 68)}</div><div class="voy-kicker">${finished && result.relic ? "CAMPAIGN COMPLETE / ATLAS KEEPER" : `CHAPTER ${pad(r.c.index + 1)} / KEEPER'S LOG`}</div><h1>${esc(heading)}</h1>
      <p>${esc(result.why)}</p>${result.relic ? `<blockquote>${esc(r.c.inscription)}</blockquote>` : ""}${codeBlock(result.log)}
      <div class="loot-strip"><b>${result.earned ? `+${result.earned} XP` : r.gate ? "Stage saved" : "Already banked"}</b><span>${V.xp(player)} total XP</span><span>${esc(V.rank(player))}</span></div>
      <div class="voy-actions">${btn(finished ? "Sail home" : r.gate && !result.relic ? "Face the next stage" : result.relic ? "Sail to the next island" : result.next.startsWith("gate=") ? "Challenge the island gate" : "Take the next quest", "continue", result.relic && !finished ? chapterURL(V.firstOpen(player)) : result.next, "btn honey")}${a("View satchel", "journal", "btn ghost")}</div><small data-save-label>${esc(saveLabel())}</small></section>`;
  }
  function view(page, id) {
    load(); active = null; pendingImport = null; selectedSlot = "";
    if (page === "journal") { main.innerHTML = journal(); return; }
    if (page === "chapter" && V.islandById.has(id)) { main.innerHTML = chapter(V.islandById.get(id)); return; }
    const r = V.room(player, page, id);
    if (r) {
      if (!r.allowed) { main.innerHTML = chapter(r.c); return; }
      if (r.gate && r.cleared) { main.innerHTML = `${topbar(r.c)}<section class="reward-room"><div class="reward-sigil">${icon(marks[r.c.index],65)}</div><div class="voy-kicker">GATE CLEARED</div><h1>${esc(r.c.relic)}</h1><p>${esc(r.c.inscription)}</p>${a("Open satchel", "journal", "btn honey")}</section>`; return; }
      active = r; if (!r.cleared) { player.last = r.href; write(); } main.innerHTML = workshop(r); return;
    }
    main.innerHTML = world();
  }
  function paintEditor() {
    document.querySelector("#voy-editor").innerHTML = editor(active, V.draft(player, active));
    document.querySelector("#voy-feedback").textContent = "";
    document.querySelector("#kit-answer").textContent = "";
    write();
  }
  function tool(id) {
    if (!active || (!player.seals.length && player.role !== id)) return;
    const p = active.p, d = V.draft(player, active), target = document.querySelector("#kit-answer");
    if (id === "scribe") target.innerHTML = `<p>From the guild blueprint:</p>${codeBlock(reference(active).sample)}`;
    else if (id === "warden") { const out = V.judge(p, d); target.innerHTML = `<p>${out.ok ? "Your draft meets the contract." : esc(out.why)}</p>${codeBlock(out.log)}`; }
    else {
      const hint = p.kind === "trail" ? p.steps[Math.min(d.queue.length, p.steps.length - 1)][1] : p.kind === "rune" ? (p.slots.find(([k]) => !d[k]) || p.slots[0])[3] : V.judge(p, d).why;
      target.innerHTML = `<p><b>Scout's bearing:</b> ${esc(hint)}</p>`;
    }
  }
  function change(action, value, button) {
    if (action === "crew") { const first = document.querySelector(".crew-card"); first?.focus(); return; }
    if (action === "enlist" && !player.role && Object.hasOwn(V.roles, value)) { player.role = value; player.last = V.next(player); write(); go(player.last); return; }
    if (action === "continue") { go(value); return; }
    if (action === "export" && player.role) {
      const url = URL.createObjectURL(new Blob([JSON.stringify(player, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "drift-isles-save.json"; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
    }
    if (action === "import") { document.querySelector("#voy-import").click(); return; }
    if (action === "accept-import" && pendingImport) { player = pendingImport; pendingImport = null; write(); go("game"); return; }
    if (action === "cancel-import") { pendingImport = null; document.querySelector("#import-outcome").textContent = "Import canceled. Current checkpoint unchanged."; return; }
    if (!active) return;
    if (action === "kit") { tool(value); return; }
    const r = active, p = r.p, d = V.draft(player, r), k = button.dataset.key;
    if (action === "reset") { player.drafts[r.key] = V.initial(p); selectedSlot = ""; }
    else if (action === "lamp") V.operateLamp(d, value);
    else if (action === "pick") {
      d[k] = ["count","min"].includes(k) ? Number(value) : ["cycle","extra","keyed"].includes(k) ? value === "true" : value;
      if (k === "count") { d.preview = false; d.applied = false; d.log = "Desired count edited. Run a fresh plan."; }
    } else if (action === "ferry") d.names = WORKERS.filter(w => w === value ? !d.names.includes(w) : d.names.includes(w));
    else if (action === "undo") d.queue.pop();
    else if (action === "enqueue") {
      const token = V.shuffle(V.options(p), p.title)[Number(value)];
      if (d.queue.length < p.steps.length && !d.queue.includes(token)) d.queue.push(token);
    } else if (action === "token") {
      const field = selectedSlot || (p.slots.find(([n]) => !d[n]) || p.slots[0])[0];
      d[field] = V.shuffle(V.options(p), p.title)[Number(value)]; selectedSlot = (p.slots.find(([n]) => !d[n]) || [field])[0];
    } else return;
    paintEditor();
    if (action === "token") document.querySelector(`[data-rune="${selectedSlot}"]`)?.focus({ preventScroll: true });
    else {
      const controls = [...main.querySelectorAll(`[data-rpg="${action}"]`)];
      const focus = controls.find(b => b.dataset.value === value && b.dataset.key === k && !b.disabled) || controls.find(b => !b.disabled) || main.querySelector("#voy-work [type=submit]");
      focus?.focus({ preventScroll: true });
    }
  }
  async function importFile(input) {
    const out = document.querySelector("#import-outcome"), file = input.files[0]; input.value = ""; pendingImport = null;
    if (!file) return;
    try {
      if (file.size > 256000) throw Error();
      const candidate = V.restore(JSON.parse(await file.text()));
      if (!candidate.role) throw Error();
      if (!out.isConnected) return;
      pendingImport = candidate;
      out.innerHTML = `<p>Replace this RPG save with a ${esc(V.roles[candidate.role].name)} voyage: ${candidate.wins.length} quests, ${candidate.seals.length} relics?</p>${btn("Replace RPG checkpoint", "accept-import")}${btn("Cancel", "cancel-import")}`;
    } catch { out.textContent = "No changes made. Choose a valid Drift Isles v1 checkpoint JSON file (under 256 KB)."; }
  }
  function attach(root) {
    root.addEventListener("click", e => { const b = e.target.closest("button[data-rpg]"); if (b && !b.disabled) change(b.dataset.rpg, b.dataset.value || "", b); });
    root.addEventListener("focusin", e => { if (e.target.dataset.rune) selectedSlot = e.target.dataset.rune; });
    root.addEventListener("input", e => {
      const k = e.target.dataset.rune; if (!active || !k) return;
      const d = V.draft(player, active); d[k] = e.target.value; document.querySelector("#rune-preview").innerHTML = codeBlock(V.fill(active.p, d));
      document.querySelector("#voy-feedback").textContent = ""; document.querySelector("#kit-answer").textContent = ""; write();
    });
    root.addEventListener("change", e => { if (e.target.id === "voy-import") importFile(e.target); });
    root.addEventListener("submit", e => {
      if (e.target.id !== "voy-work" || !active) return;
      e.preventDefault(); const r = active, result = V.turnIn(player, r);
      if (!result.ok) {
        document.querySelector("#voy-feedback").innerHTML = `<div class="feedback retry"><b>Not yet.</b> ${esc(result.why)}</div>${codeBlock(result.log)}`; return;
      }
      active = null; write(); main.innerHTML = receipt(r, result); document.title = `${main.querySelector("h1").textContent} | Terraform Atlas`;
      main.focus({ preventScroll: true }); window.scrollTo(0,0); announcer.textContent = `${result.why} ${result.earned} XP earned.`;
    });
  }
  return { view, attach, progress };
})();
