"use strict";

const Voyage = (() => {
  const islands = DRIFT_ISLES.map((c, i) => ({ ...c, index: i, subject: COURSE[i].title, topics: COURSE[i].lessons.map(t => t.id) }));
  const islandById = new Map(islands.map(c => [c.id, c]));
  const islandByQuest = new Map(islands.flatMap(c => c.topics.map(id => [id, c])));
  const roles = {
    scout: { name: "Wayfinder", tool: "Survey", detail: "Read a keeper's clue about the next missing piece." },
    scribe: { name: "Runesmith", tool: "Blueprint", detail: "Consult a worked Terraform example beside your draft." },
    warden: { name: "Tidewarden", tool: "Sounding", detail: "Probe your current proposal without claiming the checkpoint." }
  };
  const key = "terraform-atlas.drift-isles.v1";
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const blank = () => ({ game: "drift-isles", version: 1, role: "", wins: [], seals: [], stages: {}, drafts: {}, last: "game" });
  const open = (s, c) => c.index === 0 || s.seals.includes(islands[c.index - 1].id);
  const gateOpen = (s, c) => open(s, c) && c.topics.every(id => s.wins.includes(id));
  const xp = s => s.wins.length * 25 + s.seals.length * 75;
  const rank = s => s.seals.length === islands.length ? "Atlas Keeper" : xp(s) >= 1200 ? "Master Navigator" : xp(s) >= 650 ? "Beacon Warden" : xp(s) >= 250 ? "Chart Captain" : xp(s) >= 75 ? "Coast Runner" : "Deckhand";
  const firstOpen = s => islands.find(c => !s.seals.includes(c.id)) || islands[islands.length - 1];
  const next = s => {
    if (s.seals.length === islands.length) return "game";
    const c = firstOpen(s), id = c.topics.find(q => !s.wins.includes(q));
    return id ? `quest=${id}` : `gate=${c.id}`;
  };

  function room(s, page, id) {
    const c = page === "quest" ? islandByQuest.get(id) : page === "gate" ? islandById.get(id) : null;
    if (!c) return null;
    const gate = page === "gate", stage = gate ? Math.min(s.stages[id] || 0, c.rounds.length - 1) : 0;
    const p = gate ? c.rounds[stage] : EXPEDITION_QUESTS[id];
    return { c, p, id, gate, stage, key: gate ? `g.${id}.${stage}` : `q.${id}`, href: `${page}=${id}`,
      allowed: Boolean(s.role) && (gate ? gateOpen(s, c) : open(s, c)), cleared: (gate ? s.seals : s.wins).includes(id) };
  }

  function initial(p) {
    if (p.kind === "rune") return Object.fromEntries(p.slots.map(slot => [slot[0], ""]));
    if (p.kind === "trail") return { queue: [] };
    switch (p.model) {
      case "lamps": case "drift": {
        const n = p.model === "drift" ? 2 : 0;
        return { count: n || 1, recorded: indexList(n), live: indexList(n), preview: false, applied: false, lost: false, log: "No new plan has been reviewed." };
      }
      case "graph": return { cycle: true, extra: true };
      case "filter": return { env: "dev", min: 1 };
      case "identity": return { keyed: false, names: [...WORKERS] };
      case "lookup": return { account: "prod", region: "us-west-2" };
    }
  }
  const draft = (s, r) => s.drafts[r.key] || (s.drafts[r.key] = initial(r.p));
  const tokens = x => String(x).trim().match(/"(?:\\.|[^"\\])*"|=>|>=|<=|==|!=|&&|\|\||~>|[a-zA-Z0-9_-]+|[^\s]/g)?.join("\x1f") || "";
  const options = p => p.kind === "trail" ? [...p.steps.map(s => s[0]), ...p.decoys] : [...new Set(p.slots.flatMap(slot => [slot[1], slot[2]]))];
  function shuffle(items, seed) {
    let h = 2166136261;
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const j = h % (i + 1); [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  const filterResult = d => SERVICES.filter(x => x.env === d.env && x.replicas >= d.min).map(x => x.name.toUpperCase());
  function operateLamp(d, op) {
    if (op === "plan") {
      d.preview = true;
      const diff = fileDiff(indexList(d.count), d.live);
      d.log = diff.length ? diff.map(x => `${x.kind === "add" ? "+ Create" : "- Destroy"}  local_file.lamp[${x.i}]`).join("\n") : "Plan: 0 to add, 0 to change, 0 to destroy.";
    } else if (op === "apply" && d.preview) {
      d.live = indexList(d.count); d.recorded = [...d.live]; d.preview = false; d.applied = true;
      d.log = "Reviewed plan applied. Run Plan again to test convergence.";
    } else if (op === "lose" && d.live.length) {
      const i = d.live.pop(); d.lost = true; d.applied = false; d.preview = false;
      d.log = `Lamp ${i} went missing outside Terraform. The saved ledger did not change.`;
    }
  }
  function judge(p, d) {
    const ok = log => ({ ok: true, log, why: p.proof });
    const fail = (log, why) => ({ ok: false, log, why });
    if (p.kind === "rune") {
      for (const [name, value, , tip, equivalents = []] of p.slots) {
        if (![value, ...equivalents].some(x => tokens(x) === tokens(d[name] || ""))) return fail(`Slot "${name}": ${d[name] ? "not yet matched" : "empty"}.`, tip);
      }
      return ok(fill(p, d));
    }
    if (p.kind === "trail") {
      const wrong = p.steps.findIndex(([text], i) => d.queue[i] !== text);
      if (wrong >= 0) return fail(`Station ${wrong + 1}: ${d.queue[wrong] || "(missing action)"}`, p.steps[wrong][1]);
      return d.queue.length === p.steps.length ? ok(d.queue.map((a, i) => `${i + 1}. ${a}`).join("\n")) : fail("Extra actions remain.", "Remove unnecessary operations from this rehearsal.");
    }
    switch (p.model) {
      case "lamps": case "drift":
        if (p.model === "drift" && !d.lost) return fail("The original dock is still intact.", "Use the external-deletion control first; inspect how the ledger and dock diverge.");
        if (d.count !== 2) return fail(`Configuration requests ${d.count} lamp(s).`, "The harbor contract calls for exactly two.");
        if (!d.applied || d.live.length !== 2 || d.recorded.length !== 2) return fail(d.log, "Preview the difference, inspect it, and apply that reviewed plan.");
        return d.preview && !fileDiff(indexList(d.count), d.live).length ? ok(d.log) : fail(d.log, "The dock changed. Run another plan to prove it is stable.");
      case "graph": { const result = reviewRollout(d); return result.ok ? ok(result.log) : result; }
      case "lookup": { const result = reviewRunner(d); return result.ok ? ok(result.log) : result; }
      case "filter": {
        const names = filterResult(d);
        return names.length === 1 && names[0] === "API" ? ok('output = ["API"]') : fail(`output = ${JSON.stringify(names)}`, "Inspect each service's environment and replica count; both predicates must pass.");
      }
      case "identity": {
        const changes = addressChanges(WORKERS, d.names, d.keyed).filter(c => c.kind !== "same");
        return d.keyed && changes.length === 1 && changes[0].kind === "del" && changes[0].from === "jobs" ? ok('- worker["jobs"]\n= worker["api"]\n= worker["web"]') : fail(`${changes.length} address change(s) with ${d.keyed ? "keys" : "positions"}.`, "Keep api and web, remove jobs, and give each survivor its own stable name-key.");
      }
    }
  }
  const fill = (p, d) => p.script.replace(/\[\[(\w+)\]\]/g, (_, k) => d[k] || `<${k}>`);

  function turnIn(s, r) {
    const now = room(s, r.gate ? "gate" : "quest", r.id);
    if (!now?.allowed || now.key !== r.key || (r.gate && now.cleared)) return { ok: false, log: "Checkpoint not available.", why: "Return to the chart for your current assignment." };
    const result = judge(r.p, draft(s, r));
    if (!result.ok) return result;
    const before = xp(s);
    if (r.gate) {
      s.stages[r.id] = r.stage + 1;
      if (s.stages[r.id] === r.c.rounds.length) s.seals.push(r.id);
    } else if (!s.wins.includes(r.id)) s.wins.push(r.id);
    delete s.drafts[r.key];
    s.last = next(s);
    return { ...result, earned: xp(s) - before, relic: r.gate && s.seals.includes(r.id), next: s.last };
  }

  function cleanDraft(p, raw) {
    const d = initial(p);
    if (!raw || typeof raw !== "object") return d;
    if (p.kind === "rune") {
      for (const [k] of p.slots) if (typeof raw[k] === "string") d[k] = raw[k].slice(0, 180);
    } else if (p.kind === "trail") {
      if (Array.isArray(raw.queue)) d.queue = [...new Set(raw.queue.filter(x => options(p).includes(x)))].slice(0, p.steps.length);
    } else {
      for (const k of Object.keys(d)) {
        if (typeof d[k] === "boolean" && typeof raw[k] === "boolean") d[k] = raw[k];
      }
      if (p.model === "lamps" || p.model === "drift") {
        if (p.model === "lamps" && Number.isInteger(raw.count)) d.count = Math.min(3, Math.max(0, raw.count));
        for (const k of ["live", "recorded"]) if (Array.isArray(raw[k])) d[k] = [0, 1, 2].filter(i => raw[k].includes(i));
        if (typeof raw.log === "string") d.log = raw.log.slice(0, 440);
      }
      if (p.model === "filter") { d.env = raw.env === "prod" ? "prod" : "dev"; d.min = [1, 2, 3].includes(raw.min) ? raw.min : 1; }
      if (p.model === "identity" && Array.isArray(raw.names)) d.names = WORKERS.filter(w => raw.names.includes(w));
      if (p.model === "lookup") { d.account = raw.account === "dev" ? "dev" : "prod"; d.region = raw.region === AWS_SUBNET.region ? raw.region : "us-west-2"; }
    }
    return d;
  }
  function restore(raw) {
    if (!raw || raw.game !== "drift-isles" || raw.version !== 1 || !Array.isArray(raw.wins) || !Array.isArray(raw.seals) || typeof raw.role !== "string" || (raw.role && !own(roles, raw.role))) throw Error("Not a Drift Isles v1 save.");
    const s = blank(); s.role = raw.role;
    if (!s.role) return s;
    for (const c of islands) {
      if (!open(s, c)) break;
      for (const id of c.topics) {
        if (raw.wins.includes(id)) s.wins.push(id);
        const k = `q.${id}`; if (raw.drafts?.[k]) s.drafts[k] = cleanDraft(EXPEDITION_QUESTS[id], raw.drafts[k]);
      }
      if (!gateOpen(s, c)) break;
      if (raw.seals.includes(c.id)) { s.seals.push(c.id); s.stages[c.id] = c.rounds.length; }
      else {
        const n = raw.stages?.[c.id], i = Number.isInteger(n) ? Math.min(c.rounds.length - 1, Math.max(0, n)) : 0;
        s.stages[c.id] = i;
        const k = `g.${c.id}.${i}`; if (raw.drafts?.[k]) s.drafts[k] = cleanDraft(c.rounds[i], raw.drafts[k]);
      }
    }
    const [page, id] = String(raw.last || "").split("="), r = room(s, page, id);
    s.last = r?.allowed && !r.cleared ? r.href : next(s);
    return s;
  }
  return { key, islands, islandById, islandByQuest, roles, blank, open, gateOpen, xp, rank, firstOpen, next, room, draft, initial, fill, options, shuffle, judge, filterResult, operateLamp, turnIn, restore };
})();
