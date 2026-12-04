const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const context = vm.createContext({});
for (const name of ["course", "labs", "cases", "expedition", "voyage"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", `${name}.js`), "utf8"), context);
}
const { v, quests, course } = vm.runInContext("({ v: Voyage, quests: EXPEDITION_QUESTS, course: COURSE })", context);
const captain = () => ({ ...v.blank(), role: "scout" });

function solve(p, d) {
  if (p.kind === "rune") { for (const [k, answer] of p.slots) d[k] = answer; return; }
  if (p.kind === "trail") { d.queue = p.steps.map(([action]) => action); return; }
  switch (p.model) {
    case "lamps": case "drift":
      d.count = 2; if (p.model === "drift") v.operateLamp(d, "lose");
      for (const action of ["plan", "apply", "plan"]) v.operateLamp(d, action);
      break;
    case "lookup": Object.assign(d, { account: "dev", region: "us-east-1" }); break;
    case "identity": Object.assign(d, { keyed: true, names: ["api", "web"] }); break;
    case "graph": Object.assign(d, { cycle: false, extra: false }); break;
    case "filter": Object.assign(d, { env: "prod", min: 2 }); break;
  }
}

test("every curriculum topic has a playable, initially unsolved contract, and every gate has multiple trials", () => {
  assert.deepEqual(Object.keys(quests).sort(), Array.from(course.flatMap(t => t.lessons.map(l => l.id))).sort());
  for (const c of v.islands) {
    assert.ok(c.rounds.length >= 2);
    for (const p of [...c.topics.map(id => quests[id]), ...c.rounds]) {
      assert.equal(v.judge(p, v.initial(p)).ok, false, p.title);
      if (p.kind === "rune") {
        assert.deepEqual(Array.from(new Set([...p.script.matchAll(/\[\[(\w+)\]\]/g)].map(m => m[1]))).sort(), Array.from(p.slots, s => s[0]).sort());
        for (const [, expected, decoy] of p.slots) assert.notEqual(expected, decoy);
      }
      if (p.kind === "trail") assert.equal(new Set(v.options(p)).size, v.options(p).length, p.title);
    }
  }
});

test("award only proven repairs; keep edits, stages, relics and XP across checkpoint restores", () => {
  let s = captain();
  assert.equal(v.turnIn(s, v.room(s, "quest", "aws-placement")).ok, false);
  assert.equal(v.turnIn(s, v.room(s, "gate", "harbor")).ok, false);
  for (const c of v.islands) {
    for (const id of c.topics) {
      const r = v.room(s, "quest", id); s.last = r.href; solve(r.p, v.draft(s, r));
      s = v.restore(JSON.parse(JSON.stringify(s)));
      assert.equal(s.last, r.href);
      assert.equal(v.turnIn(s, r).earned, 25, id);
      solve(r.p, v.draft(s, r)); assert.equal(v.turnIn(s, r).earned, 0);
    }
    for (let i = 0; i < c.rounds.length; i++) {
      const r = v.room(s, "gate", c.id); assert.equal(r.stage, i); assert.equal(r.allowed, true);
      solve(r.p, v.draft(s, r));
      const out = v.turnIn(s, r); assert.equal(out.earned, i === c.rounds.length - 1 ? 75 : 0);
      assert.equal(v.turnIn(s, r).ok, false, "stale gate submit");
      s = v.restore(JSON.parse(JSON.stringify(s)));
    }
  }
  assert.equal(s.seals.length, 11); assert.equal(s.wins.length, 52); assert.equal(v.xp(s), 2125);
  assert.equal(v.rank(s), "Atlas Keeper"); assert.equal(v.next(s), "game");
});

test("changing reality requires a new reviewed plan; an apply alone is not proof of convergence", () => {
  const p = quests.drift, d = v.initial(p); v.operateLamp(d, "plan"); v.operateLamp(d, "lose");
  assert.equal(d.preview, false); v.operateLamp(d, "apply"); assert.equal(d.live.length, 1);
  v.operateLamp(d, "plan"); assert.match(d.log, /Create.*\[1\]/); v.operateLamp(d, "apply");
  assert.equal(v.judge(p, d).ok, false); v.operateLamp(d, "plan"); assert.equal(v.judge(p, d).ok, true);
});

test("invalid saves cannot unlock later regions; token checks permit formatting but not split operators", () => {
  assert.throws(() => v.restore({ done: ["init"] }));
  const s = v.restore({ ...captain(), wins: ["aws-placement"], seals: ["last-light"], last: "gate=last-light" });
  assert.equal(s.wins.length, 0); assert.equal(s.seals.length, 0); assert.equal(s.last, "quest=desired-state");
  const p = quests.conditions, d = { rule: "var.replicas>=1", monitor: "check" };
  assert.equal(v.judge(p, d).ok, true); d.rule = "var.replicas > = 1"; assert.equal(v.judge(p, d).ok, false);
});
