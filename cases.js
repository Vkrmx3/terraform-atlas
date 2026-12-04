"use strict";

const CASES = [
  {
    id: "vpc-rename", title: "The VPC nobody meant to delete", headline: ["One line renamed.", "One VPC to destroy."],
    brief: "A teammate says only a Terraform label changed. The plan wants to delete a healthy AWS network. Can you keep its original VPC ID?",
    source: "plan excerpt", signal: "- destroy  aws_vpc.shared\n+ create   aws_vpc.core", summary: "1 to add, 0 to change, 1 to destroy.",
    note: "The network team did not ask for a new network. They still use the same VPC ID.",
    goal: "Keep the new label and the existing VPC. Get the plan to zero remote creates and destroys.",
    clues: [
      ["Yesterday's state", `aws_vpc.shared\n  id         = "${AWS_SUBNET.vpc}"\n  cidr_block = "10.40.0.0/16"`, "State records an address and an object ID. Which one changed in the pull request?"],
      ["The pull request", '- resource "aws_vpc" "shared" {\n+ resource "aws_vpc" "core" {\n    cidr_block = "10.40.0.0/16"\n  }', "This is the entire change. The account, region and network settings are identical."]
    ],
    hint: "A moved block reads like a forwarding address: from the old entry in state, to the new label in configuration.",
    lesson: "moves", lab: "refactor", related: ["desired-state", "plan-apply", "resources", "bindings", "moves"],
    initial: { from: "", to: "" }, editor: renameEditor, review: reviewRename
  },
  {
    id: "missing-subnet", title: "The subnet that vanished in CI", headline: ["Same subnet ID.", "Different result."],
    brief: "The network team's subnet lookup works on a laptop. In CI, it fails before returning a single attribute. What changed between the two runs?",
    source: "CI run excerpt", signal: "Provider account check: failed\nSubnet lookup: not reached", summary: "No infrastructure changes were proposed.",
    note: "The subnet is not missing from AWS. The runner was rebuilt yesterday.",
    goal: "Read the development subnet from CI. Keep the account guard in place and create nothing.",
    clues: [
      ["Network inventory", `Account: development (${AWS_ACCOUNTS.dev})\nRegion:  ${AWS_SUBNET.region}\nSubnet:  ${AWS_SUBNET.id}`, "The lookup is by ID in one region. No one asked Terraform to own this subnet."],
      ["Runner handoff", `Session: production (${AWS_ACCOUNTS.prod})\nRegion:  us-west-2\nAllowed: ${AWS_ACCOUNTS.dev} only`, "The CI job can use either approved training role. Switching role does not switch region."]
    ],
    hint: "Match both the effective account and the provider region to the inventory. Fixing one does not fix the other.",
    lesson: "aws-placement", lab: "aws", related: ["data", "aliases", "aws-identity", "aws-placement"],
    initial: { account: "prod", region: "us-west-2" }, editor: runnerEditor, review: reviewRunner
  },
  {
    id: "blocked-rollout", title: "The rollout where nothing can start", headline: ["Four resources.", "None can start."],
    brief: "A reviewer added two wait rules to a new AWS environment. Now Terraform cannot find a first resource to create. Which waits does the workload actually need?",
    source: "dependency check", signal: "Error: cycle in the creation graph\nReady to start: 0 of 4 resources", summary: "The rollout stopped before any creation.",
    note: "The VM consumes both a subnet ID and a security group ID. Neither of those needs the VM.",
    goal: "Schedule the VM in wave three. The subnet and security group should become ready together.",
    clues: [
      ["Resource references", "Subnet         reads Network.id\nSecurity group reads Network.id\nVM             reads Subnet.id and Security group.id", "These are real prerequisites. They stay in the graph even if you remove every explicit wait."],
      ["Reviewer's changes", "Network: depends_on = [aws_instance.app]\nSubnet:  depends_on = [aws_security_group.app]", "In this workload there are no hidden dependencies. The reviewer added both waits for ordering, not for an API requirement."]
    ],
    hint: "First find the wait that points back to the VM. Then check whether the subnet actually consumes the security group.",
    lesson: "graph", lab: "graph", related: ["graph", "module-design", "aws-network", "aws-compute"],
    initial: { cycle: true, extra: true }, editor: rolloutEditor, review: reviewRollout
  }
];

const byCase = new Map(CASES.map(c => [c.id, c]));
const caseRuns = new Map();
const caseURL = id => `#case=${id}`;
const caseNumber = c => pad(CASES.indexOf(c) + 1);
const nextOpenCase = () => CASES.find(c => !solvedCases.has(c.id));

function caseSelect(key, label, options, value) {
  return `<label class="patch-field"><span>${esc(label)}</span><select data-patch="${key}">${options.map(([v, text]) => `<option value="${esc(v)}"${v === value ? " selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;
}

function renameEditor(s) {
  const addresses = [["", "Choose an address"], ["aws_vpc.core", "aws_vpc.core"], ["aws_vpc.shared", "aws_vpc.shared"]];
  return `<p>Tell Terraform which address now represents the same object. Leave both blank to preview the unpatched plan.</p>
    <div class="patch-hcl"><code>moved {</code>${caseSelect("from", "from =", addresses, s.from)}${caseSelect("to", "to =", addresses, s.to)}<code>}</code></div>`;
}

function reviewRename(s) {
  if (!s.from && !s.to) return { ok: false, log: CASES[0].signal, why: "The rename still looks like two independent objects. Compare the state address with the new label." };
  if (!s.from || !s.to) return { ok: false, log: "Incomplete move: both addresses are required.", why: "One address tells Terraform where to look in state. The other tells it where the binding belongs." };
  if (s.from === s.to) return { ok: false, log: "Invalid move: source and destination are identical.", why: "Sending an address to itself does not connect the old label to the new one." };
  if (s.from !== "aws_vpc.shared") return { ok: false, log: "Invalid direction: aws_vpc.core is still declared.", why: "This patch moves away from today's configuration. Look for the source in yesterday's state instead." };
  if (s.to !== "aws_vpc.core") return { ok: false, log: "The destination does not match the new resource address.", why: "Look at the resource declaration in the pull request for the destination." };
  return { ok: true, log: `${s.from} -> ${s.to}\nVPC ID retained: ${AWS_SUBNET.vpc}\nPlan: 0 to add, 0 to change, 0 to destroy.`, why: "You kept the VPC by changing its address, not its infrastructure. The reviewed move would update the state binding on apply." };
}

function runnerEditor(s) {
  return `<p>Change the simulated CI session and provider region. The provider still allows the development account only.</p>
    ${caseSelect("account", "Run as", [["dev", "Development role"], ["prod", "Production role"]], s.account)}
    ${caseSelect("region", "Provider region", [["us-east-1", "us-east-1"], ["us-west-2", "us-west-2"]], s.region)}`;
}

function reviewRunner(s) {
  const r = awsLookup(s);
  const lookup = !r.allowed ? "not reached" : r.found ? `found in ${AWS_SUBNET.az}` : `not found in ${s.region}`;
  return { ok: r.found, log: `Provider account: ${AWS_ACCOUNTS[s.account]} (${r.allowed ? "allowed" : "blocked"})\nSubnet lookup: ${lookup}${r.found ? `\nRoot output: vpc_id = "${AWS_SUBNET.vpc}"` : ""}`, why: r.message };
}

function rolloutEditor(s) {
  return `<p>Keep or remove the two explicit waits. Solid arrows are fixed value references; dashed arrows are the waits you can change.</p>
    <div id="case-graph">${graphFigure({ ...s, done: [] }).svg}</div>
    ${[["cycle", "Network must wait for VM"], ["extra", "Subnet must wait for security group"]].map(([key, text]) => `<label class="edge-switch"><input type="checkbox" data-patch="${key}"${s[key] ? " checked" : ""}> ${text}</label>`).join("")}`;
}

function reviewRollout(s) {
  const done = [], waves = [];
  while (done.length < Object.keys(GRAPH).length) {
    const ready = readyNodes({ ...s, done });
    if (!ready.length) return { ok: false, log: "Cycle: Network -> Subnet -> VM -> Network\nNo resource is ready.", why: "The VM needs the network indirectly. Making the network wait for that VM prevents either from starting." };
    waves.push(ready.map(k => GRAPH[k]).join(" + ")); done.push(...ready);
  }
  const ok = waves.length === 3;
  return { ok, log: waves.map((wave, i) => `Wave ${i + 1}: ${wave}`).join("\n"), why: ok ? "Both branches can start after the network, and the VM still waits for both. You removed only unnecessary ordering." : "The cycle is gone, but the subnet still waits an extra wave. Does it read anything from the security group?" };
}

function caseHero(c, lessonLink) {
  return `<section class="hero"><div class="hero-copy"><div class="eyebrow light"><i></i> AWS change desk / Case ${caseNumber(c)}</div>
    <h1>${esc(c.headline[0])}<br><em>${esc(c.headline[1])}</em></h1><p>${esc(c.brief)}</p>
    <div class="hero-actions"><a class="btn honey" href="${caseURL(c.id)}">${solvedCases.has(c.id) ? "Replay this case" : "Investigate the case"} ${arrow}</a>${lessonLink}</div></div>
    <div class="hero-figure case-dispatch"><div class="figure-label"><span>INCOMING / ${caseNumber(c)}</span><span>SIMULATION</span></div>
    <small>${esc(c.source)}</small><pre>${c.signal.split("\n").map(line => `<span class="${line.startsWith("-") ? "dispatch-remove" : line.startsWith("+") ? "dispatch-add" : ""}">${esc(line)}</span>`).join("\n")}</pre><strong>${esc(c.summary)}</strong>
    <details><summary>Open the handoff note</summary><p>${esc(c.note)}</p></details></div></section>`;
}

function showCases() {
  main.innerHTML = `<header class="page-heading"><div class="eyebrow"><i></i> AWS change desk</div><h1>Which change would you unblock?</h1>
    <p>Three short cases from the same fictional AWS team. Inspect what they left behind, change the proposal, then see the consequence. No prerequisites, countdown or live infrastructure.</p></header>
    <p class="match-total">${solvedCases.size} / ${CASES.length} cases solved &middot; separate from lesson progress</p>
    <div class="lab-cards">${CASES.map(c => `<a class="lab-card" href="${caseURL(c.id)}"><div class="lab-card-top"><span class="track-number">${caseNumber(c)}</span><span class="eyebrow">${solvedCases.has(c.id) ? "Solved" : "Open case"}</span></div><h2>${esc(c.title)}</h2><p>${esc(c.brief)}</p><span class="text-link">Inspect the evidence ${arrow}</span></a>`).join("")}</div>`;
}

function resultHTML(c, result) {
  if (!result) return `<p class="fine">Run your proposal to see the revised outcome. You can try as many times as you like.</p>`;
  const next = nextOpenCase();
  return `<div class="feedback ${result.ok ? "ok" : "retry"}"><strong>${result.ok ? "Case solved." : "Not there yet."}</strong> ${esc(result.why)}</div>
    ${codeBlock(result.log)}${result.ok ? `<div class="control-row"><a class="btn primary" href="${next ? caseURL(next.id) : "#cases"}">${next ? `Next case: ${esc(next.title)}` : "All cases solved. View the case desk"} ${arrow}</a>
    <a class="text-link" href="${lessonURL(c.lesson)}">Why this works: ${esc(byId.get(c.lesson).title)}</a></div>` : ""}`;
}

function showCase(c) {
  if (!caseRuns.has(c.id)) caseRuns.set(c.id, { patch: { ...c.initial }, result: null });
  const run = caseRuns.get(c.id);
  main.innerHTML = `<article class="lab-page"><a class="back-link" href="#cases">${back} All AWS cases</a>
    <header class="page-heading"><div class="eyebrow"><i></i> AWS change desk / Case ${caseNumber(c)} <b>/</b> <span id="case-status">${solvedCases.has(c.id) ? "Solved" : "Open"}</span></div><h1>${esc(c.title)}</h1><p>${esc(c.brief)}</p></header>
    <div class="challenge"><div><span class="eyebrow">What a good fix looks like</span><p>${esc(c.goal)}</p></div><span class="tag">Offline simulation</span></div>
    <div class="bench-grid case-desk">${labBox("1. Inspect the evidence", `${codeBlock(c.signal)}${c.clues.map(([label, code, note]) => `<details class="case-clue"><summary>${esc(label)}</summary>${codeBlock(code)}<p class="fine">${esc(note)}</p></details>`).join("")}`)}
    ${labBox("2. Try a change", `<form id="case-patch">${c.editor(run.patch)}<div class="control-row"><button type="submit" class="btn primary">Run simulated plan ${arrow}</button></div></form><details class="case-clue"><summary>Give me a hint</summary><p>${esc(c.hint)}</p></details>`)}</div>
    <section class="panel case-outcome" aria-labelledby="outcome-title"><div class="panel-heading"><h2 id="outcome-title" tabindex="-1">3. Read the outcome</h2>${control("case-reset", "Reset attempt")}</div><div id="case-result">${resultHTML(c, run.result)}</div></section>
    <div class="lesson-links"><a class="text-link" href="${lessonURL(c.lesson)}">Read the concept: ${esc(byId.get(c.lesson).title)}</a><a class="text-link" href="${labURL(c.lab)}">Explore the practice lab ${arrow}</a></div></article>`;
}

function editCase(c, input) {
  const run = caseRuns.get(c.id);
  run.patch[input.dataset.patch] = input.type === "checkbox" ? input.checked : input.value;
  run.result = null;
  document.querySelector("#case-result").innerHTML = resultHTML(c, null);
  if (c.id === "blocked-rollout") document.querySelector("#case-graph").innerHTML = graphFigure({ ...run.patch, done: [] }).svg;
}

function submitCase(c) {
  const run = caseRuns.get(c.id);
  run.result = c.review(run.patch);
  if (run.result.ok && !solvedCases.has(c.id)) { solvedCases.add(c.id); persist(caseStorageKey, [...solvedCases]); }
  document.querySelector("#case-status").textContent = solvedCases.has(c.id) ? "Solved" : "Open";
  document.querySelector("#case-result").innerHTML = resultHTML(c, run.result);
  document.querySelector("#outcome-title").focus();
  announcer.textContent = `${run.result.ok ? "Case solved." : "Try another change."} ${run.result.why}`;
}
