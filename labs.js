"use strict";

const LABS = [
  { id: "plan", title: "The plan bench", tag: "Workflow & drift", lesson: "drift",
    intro: "You want a set of numbered files. Terraform has a record of them. The disk may tell a different story. Keep these three views separate as you plan and apply.",
    task: "Create two files, plan again, then delete one outside Terraform. Predict which index the next plan will recreate." },
  { id: "graph", title: "The dependency graph", tag: "Order & parallelism", lesson: "graph",
    intro: "Schedule a small network one wave at a time. An arrow points from a prerequisite to its consumer. Watch which resources become ready together.",
    task: "Find the two resources that can run together. Add a dependency between them, then introduce a cycle and see why work stops." },
  { id: "identity", title: "The address book", tag: "count vs. for_each", lesson: "instances",
    intro: "Start with three workers: api, jobs and web. Keep their inputs identical in two configurations; change only how Terraform assigns instance addresses.",
    task: "Remove jobs from the middle. Which address is destroyed on each side? Restore it and reverse the list to isolate the effect of order." },
  { id: "values", title: "The expression lens", tag: "Collections & filtering", lesson: "transform",
    intro: "Follow a collection through a for expression. Change the inputs, watch each predicate, and compare the selected names with the output value.",
    task: "Return only API. Then choose an environment and minimum that produce an empty collection, not null." },
  { id: "refactor", title: "The ownership desk", tag: "State & refactoring", lesson: "moves",
    intro: "A network already exists. Explore the difference between renaming its declaration, moving its address, giving it up, and importing it.",
    task: "Compare rename and move. Find the operation that keeps the network alive but leaves no Terraform address responsible for it." },
  { id: "aws", title: "Find the AWS subnet", tag: "AWS account & region", lesson: "aws-placement",
    intro: "The network team gave you a subnet in the development account in us-east-1. Your task is to read its location with Terraform, not create it.",
    task: "Fix the initial wrong-region lookup. Then switch to the production role without changing the region. Predict which check stops the plan first." }
];

const WORKERS = ["api", "jobs", "web"];
const SERVICES = [
  { name: "api", env: "prod", replicas: 3 }, { name: "jobs", env: "prod", replicas: 1 },
  { name: "portal", env: "dev", replicas: 2 }, { name: "mail", env: "dev", replicas: 1 }
];
const GRAPH = { net: "Network", subnet: "Subnet", firewall: "Security group", vm: "VM" };
const AWS_ACCOUNTS = { dev: "111111111111", prod: "222222222222" };
const AWS_SUBNET = { id: "subnet-0abcd000000000001", region: "us-east-1", az: "us-east-1a", vpc: "vpc-0abcd000000000002" };

function freshLab(id) {
  switch (id) {
    case "plan": return { count: 2, recorded: [], live: [], pending: null, note: "Nothing has run. Compare the three rows, then plan." };
    case "graph": return { extra: false, cycle: false, done: [], waves: 0 };
    case "identity": return { included: [...WORKERS], reverse: false };
    case "values": return { env: "prod", min: 1 };
    case "refactor": return { mode: "rename" };
    case "aws": return { account: "dev", region: "us-west-2" };
  }
}

const labState = Object.fromEntries(LABS.map(lab => [lab.id, freshLab(lab.id)]));

function control(action, text, { choice, selected, disabled = false, primary = false } = {}) {
  return `<button type="button" class="${primary ? "btn primary" : "control"}" data-act="${action}"${choice === undefined ? "" : ` data-choice="${esc(choice)}"`}${selected === undefined ? "" : ` aria-pressed="${selected}"`}${disabled ? " disabled" : ""}>${esc(text)}</button>`;
}

function labBox(title, body, className = "") {
  return `<section class="panel lab-box ${className}"><h2>${esc(title)}</h2>${body}</section>`;
}

function indexList(n) {
  return Array.from({ length: n }, (_, i) => i);
}

function fileDiff(desired, live) {
  return [
    ...desired.filter(i => !live.includes(i)).map(i => ({ kind: "add", i })),
    ...live.filter(i => !desired.includes(i)).map(i => ({ kind: "del", i }))
  ];
}

function fileRow(label, sub, items) {
  const slots = indexList(5).map(i => `<span class="slot${items.includes(i) ? " filled" : ""}">${items.includes(i) ? i : "&middot;"}</span>`).join("");
  return `<div class="file-row"><div><strong>${label}</strong><small>${sub}</small></div><div class="slots" aria-hidden="true">${slots}</div><span class="sr">Indices: ${items.length ? items.join(", ") : "none"}</span></div>`;
}

function renderPlan(s) {
  const desired = indexList(s.count);
  const proposal = s.pending === null
    ? `<p class="placeholder">No current preview. Choose <b>Plan</b> to compare the requested files with the simulated disk.</p>`
    : s.pending.length
      ? `<ul class="diff">${s.pending.map(x => `<li class="${x.kind}"><b>${x.kind === "add" ? "+ Create" : "- Destroy"}</b> <code>local_file.note[${x.i}]</code></li>`).join("")}</ul>`
      : `<p class="result ok">= No resource changes. The disk already matches the configuration.</p>`;
  const actions = `<div class="control-row">${control("plan-preview", "Plan", { primary: true })}${control("plan-apply", "Apply reviewed plan", { disabled: s.pending === null })}</div>`;
  return `<div class="bench-grid">${labBox("1. Set the desired configuration",
    `<div class="stepper"><span>File count</span>${control("plan-less", "Fewer files", { disabled: s.count === 0 })}<output>${s.count}</output>${control("plan-more", "More files", { disabled: s.count === 5 })}</div>
     ${codeBlock(`resource "local_file" "note" {\n  count    = ${s.count}\n  filename = "\${path.module}/note-\${count.index}.txt"\n  content  = "field notes"\n}`)}
     <p class="fine">This excerpt uses the local provider. The model tracks existence only; it never creates files.</p>`)}
    ${labBox("2. Compare the three views",
    `${fileRow("Configuration", "What you want", desired)}${fileRow("Saved state", "What the last apply recorded", s.recorded)}${fileRow("Simulated disk", "What exists now", s.live)}
     <div class="control-row">${control("plan-drift", "Delete one file outside Terraform", { disabled: !s.live.length })}</div>`)}
    </div>${labBox("3. Review the proposed actions",
    `${proposal}${actions}<p class="run-note">${esc(s.note)}</p><p class="fine">A normal plan refreshes its working view without saving it as the new state. This lab drops its preview after any edit so you always review again.</p>`)}`;
}

function graphDeps(s) {
  return { net: s.cycle ? ["vm"] : [], subnet: s.extra ? ["net", "firewall"] : ["net"], firewall: ["net"], vm: ["subnet", "firewall"] };
}

function readyNodes(s) {
  const deps = graphDeps(s);
  return Object.keys(deps).filter(k => !s.done.includes(k) && deps[k].every(p => s.done.includes(p)));
}

function graphFigure(s) {
  const ready = readyNodes(s);
  const status = k => s.done.includes(k) ? "Done" : ready.includes(k) ? "Ready" : "Waiting";
  const positions = { net: [78, 123], subnet: [292, 62], firewall: [292, 183], vm: [510, 123] };
  const edges = ["M141 117 L226 71", "M141 130 L226 176", "M356 70 L444 116", "M356 176 L444 131"];
  if (s.extra) edges.push("M292 157 V93");
  if (s.cycle) edges.push("M510 150 V238 H78 V154");
  const svg = `<svg class="graph" viewBox="0 0 590 260" role="img" aria-label="Creation graph. Arrows point from prerequisites to consumers. ${ready.length ? `Ready: ${ready.map(k => GRAPH[k]).join(", ")}.` : "No resources are ready."}">
    <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M1 1L7 4L1 7" fill="none" stroke="#50756d" stroke-width="1.5"/></marker></defs>
    ${edges.map((d, i) => `<path d="${d}" fill="none" stroke="#64857e" stroke-width="2"${i >= 4 ? ' stroke-dasharray="5 4"' : ""} marker-end="url(#arrow)"/>`).join("")}
    ${Object.entries(positions).map(([k, [x, y]]) => `<g class="node ${status(k).toLowerCase()}" transform="translate(${x} ${y})"><rect x="-62" y="-25" width="124" height="50" rx="8"/><text text-anchor="middle" y="-2">${GRAPH[k]}</text><text class="node-state" text-anchor="middle" y="15">${status(k)}</text></g>`).join("")}</svg>`;
  return { svg, ready, status };
}

function renderGraph(s) {
  const { svg, ready, status } = graphFigure(s);
  const deps = graphDeps(s);
  const verdict = s.done.length === 4 ? "All four resources are done." : ready.length ? `Ready next: ${ready.map(k => GRAPH[k]).join(" + ")}.` : "Cycle: the network waits for the VM, which indirectly waits for the network. No node is ready.";
  return `<div class="bench-grid wide-left">${labBox("Creation graph", `${svg}<p class="run-note">Wave ${s.waves} &middot; ${esc(verdict)}</p>
    <div class="control-row">${control("graph-step", "Advance one wave", { primary: true, disabled: !ready.length })}</div>`)}
    ${labBox("Change the edges", `<p>The solid arrows are value references. Each switch adds an explicit prerequisite and restarts the schedule.</p>
    <div class="control-stack">${control("graph-extra", "Subnet must wait for security group", { selected: s.extra })}${control("graph-cycle", "Network must wait for VM", { selected: s.cycle })}</div>
    <ul class="edge-list">${Object.keys(deps).map(k => `<li><b>${GRAPH[k]}</b><span>${status(k)} &middot; needs ${deps[k].length ? deps[k].map(p => GRAPH[p]).join(" + ") : "nothing"}</span></li>`).join("")}</ul>`)}
    </div><p class="fine">A wave groups everything ready at the same instant for teaching. Real runs can start each consumer as soon as its prerequisites finish, subject to parallelism limits.</p>`;
}

function addressChanges(before, after, keyed) {
  const entries = names => new Map(names.map((name, i) => [keyed ? `["${name}"]` : `[${i}]`, name]));
  const old = entries(before), next = entries(after);
  return [...new Set([...old.keys(), ...next.keys()])].map(address => ({
    address, from: old.get(address), to: next.get(address),
    kind: !next.has(address) ? "del" : !old.has(address) ? "add" : old.get(address) === next.get(address) ? "same" : "edit"
  }));
}

function identityPanel(after, keyed) {
  const changes = addressChanges(WORKERS, after, keyed);
  const labels = { del: "- Destroy", add: "+ Create", same: "= Keep", edit: "~ Update" };
  return labBox(keyed ? "Keyed identity: for_each" : "Positional identity: count",
    `${codeBlock(keyed ? "for_each = toset(var.names)\ninput    = each.key" : "count = length(var.names)\ninput = var.names[count.index]")}
    <ul class="address-list">${changes.map(c => `<li class="${c.kind}"><div><b>${labels[c.kind]}</b> <code>worker${esc(c.address)}</code></div><small>${esc(c.kind === "edit" ? `${c.from} -> ${c.to}` : c.to || c.from)}</small></li>`).join("")}</ul>`);
}

function renderIdentity(s) {
  const after = WORKERS.filter(w => s.included.includes(w));
  if (s.reverse) after.reverse();
  return `${labBox("Edit the desired worker list", `<p>Toggle a worker to include or remove it. Both plans below compare against the original list.</p>
    <div class="control-row">${WORKERS.map(w => control("identity-item", w, { choice: w, selected: after.includes(w) })).join("")}${control("identity-order", "Reverse order", { selected: s.reverse })}</div>
    <div class="comparison"><span>Before <code>${esc(JSON.stringify(WORKERS))}</code></span><span>After <code>${esc(JSON.stringify(after))}</code></span></div>`)}
    <div class="bench-grid">${identityPanel(after, false)}${identityPanel(after, true)}</div>
    <p class="fine">Both examples use terraform_data.worker, whose input can update in place. A different provider attribute might require replacement instead. Keys are shown as addresses, not as list positions.</p>`;
}

function renderValues(s) {
  const passes = r => r.env === s.env && r.replicas >= s.min;
  const result = SERVICES.filter(passes).map(r => r.name.toUpperCase());
  return `<div class="bench-grid">${labBox("1. Choose input values",
    `<fieldset><legend>var.env</legend><div class="control-row">${["dev", "prod"].map(v => control("values-env", v, { choice: v, selected: v === s.env })).join("")}</div></fieldset>
     <fieldset><legend>var.minimum</legend><div class="control-row">${[1, 2, 3].map(v => control("values-min", String(v), { choice: v, selected: v === s.min })).join("")}</div></fieldset>
     ${codeBlock(`[for s in var.services : upper(s.name)\n  if s.env == var.env && s.replicas >= var.minimum\n]`)}`)}
    ${labBox("2. Trace the filter", `<table class="services"><caption class="sr">Service filter outcomes</caption><thead><tr><th>Name</th><th>Env</th><th>Replicas</th><th>Result</th></tr></thead><tbody>${SERVICES.map(r => `<tr class="${passes(r) ? "pass" : ""}"><td>${r.name}</td><td>${r.env}</td><td>${r.replicas}</td><td>${passes(r) ? "Keep" : "Skip"}</td></tr>`).join("")}</tbody></table>
     <p class="fine">Both conditions must be true. The projection upper(s.name) runs for the kept items.</p>`)}
    </div>${labBox("3. Read the resulting collection", `<div class="value-output"><code>${esc(JSON.stringify(result))}</code><small>${result.length} of ${SERVICES.length} names kept</small></div>`)}`;
}

const NETWORK = `resource "aws_vpc" "new" {\n  cidr_block = "10.0.0.0/16"\n}`;
const REFACTORS = {
  rename: { label: "Rename only", before: "aws_vpc.old -> existing VPC", code: NETWORK, plan: "- Destroy old; + create new", after: "aws_vpc.new -> different VPC", why: "Matching CIDRs do not tell Terraform two addresses mean the same object. With no mapping it plans separate destruction and creation." },
  move: { label: "Declare a move", before: "aws_vpc.old -> existing VPC", code: `${NETWORK}\n\nmoved {\n  from = aws_vpc.old\n  to   = aws_vpc.new\n}`, plan: "Move old to new; no remote actions", after: "aws_vpc.new -> same VPC", why: "The moved block transfers the binding. Unchanged compatible arguments mean the VPC itself need not change." },
  forget: { label: "Stop managing", before: "aws_vpc.old -> existing VPC", code: `removed {\n  from = aws_vpc.old\n  lifecycle {\n    destroy = false\n  }\n}`, plan: "Forget old; do not destroy", after: "No binding; same VPC still exists", why: "The declaration was removed and destroy = false preserves the VPC. Arrange a handoff so another owner can manage it." },
  import: { label: "Import an unbound VPC", before: "Existing VPC; no binding", code: `${NETWORK}\n\nimport {\n  to = aws_vpc.new\n  id = "vpc-0abc123456789def0"\n}`, plan: "Import existing VPC at new", after: "aws_vpc.new -> same VPC", why: "This scenario starts without any owner. Import attaches the supplied ID to the address; it does not clone the VPC." }
};

function renderRefactor(s) {
  const v = REFACTORS[s.mode];
  return `<div class="control-row mode-row" role="group" aria-label="Ownership scenario">${Object.entries(REFACTORS).map(([id, r]) => control("refactor-mode", r.label, { choice: id, selected: s.mode === id })).join("")}</div>
    <div class="bench-grid">${labBox("Configuration change", codeBlock(v.code))}
    ${labBox("Predicted outcome", `<ol class="timeline">${[["Before", v.before], ["Plan", v.plan], ["After apply", v.after]].map(([k, t]) => `<li><small>${k}</small><strong>${esc(t)}</strong></li>`).join("")}</ol><p>${esc(v.why)}</p>`)}</div>
    <p class="fine">This model assumes a supported provider, matching arguments, no dependencies and no other owner. Always inspect the full plan in a real project.</p>`;
}

function awsLookup(s) {
  const allowed = AWS_ACCOUNTS[s.account] === AWS_ACCOUNTS.dev;
  const found = allowed && s.region === AWS_SUBNET.region;
  const message = !allowed ? "Plan stopped: the provider rejected the account. The subnet was never read."
    : !found ? "Plan stopped: the account is allowed, but the subnet was not found in this region."
    : "Plan succeeds: one output changes; no resources are created, updated or destroyed.";
  return { allowed, found, message };
}

function renderAWS(s) {
  const { allowed, found, message } = awsLookup(s);
  const settings = `<fieldset><legend>Simulated role's account</legend><div class="control-row">${Object.keys(AWS_ACCOUNTS).map(a => control("aws-account", a === "dev" ? "Development" : "Production", { choice: a, selected: s.account === a })).join("")}</div></fieldset>
    <fieldset><legend>AWS provider region</legend><div class="control-row">${["us-west-2", AWS_SUBNET.region].map(r => control("aws-region", r, { choice: r, selected: s.region === r })).join("")}</div></fieldset>`;
  const hcl = `provider "aws" {\n  region              = "${s.region}"\n  allowed_account_ids = ["${AWS_ACCOUNTS.dev}"]\n}\n\ndata "aws_subnet" "app" {\n  id = "${AWS_SUBNET.id}"\n}`;
  const trace = `<ol class="timeline">
    <li><small>01 / Provider account guard</small><strong>${allowed ? "Pass" : "Blocked"}: role account ${AWS_ACCOUNTS[s.account]}</strong></li>
    <li><small>02 / Regional subnet lookup</small><strong>${!allowed ? "Skipped: provider guard failed" : found ? `Found in ${AWS_SUBNET.az}` : `Not found in ${s.region}`}</strong></li>
    <li><small>03 / Root output</small><strong>${found ? "Ready: preview subnet_location" : "Unavailable: no successful lookup"}</strong></li></ol>`;
  return `<div class="bench-grid">${labBox("1. Choose the provider context", settings + codeBlock(hcl))}
    ${labBox("2. Follow the plan", `${trace}<p class="feedback ${found ? "ok" : "retry"}">${message}</p>
    ${found ? codeBlock(`Changes to Outputs:\n  + subnet_location = {\n      availability_zone = "${AWS_SUBNET.az}"\n      vpc_id            = "${AWS_SUBNET.vpc}"\n    }`) : ""}`)}</div>
    <p class="fine">All IDs are fictional. This models one readable development subnet, no prior state, and a root with a data source and an output only. Nothing here contacts AWS.</p>`;
}

const labViews = { plan: renderPlan, graph: renderGraph, identity: renderIdentity, values: renderValues, refactor: renderRefactor, aws: renderAWS };

function changeLab(id, action, choice) {
  const s = labState[id];
  if (action === "lab-reset") { labState[id] = freshLab(id); return "Lab reset to its starting scenario."; }
  switch (action) {
    case "plan-less": case "plan-more":
      s.count = Math.max(0, Math.min(5, s.count + (action === "plan-more" ? 1 : -1)));
      s.pending = null; s.note = `Configuration now requests ${s.count} files. Plan to preview; nothing on disk has changed.`; break;
    case "plan-drift":
      if (!s.live.length) return "";
      s.note = `File ${s.live.pop()} disappeared from the disk. Saved state did not change. Plan to observe the drift.`; s.pending = null; break;
    case "plan-preview":
      s.pending = fileDiff(indexList(s.count), s.live);
      s.note = `Reviewed ${s.pending.length} proposed resource action${s.pending.length === 1 ? "" : "s"}. Planning did not change the disk or saved state.`; break;
    case "plan-apply":
      if (s.pending === null) return "";
      s.live = indexList(s.count); s.recorded = [...s.live]; s.pending = null;
      s.note = "Applied the reviewed plan. The disk and state now match the request. Plan again to check convergence."; break;
    case "graph-extra": case "graph-cycle": {
      const prop = action === "graph-extra" ? "extra" : "cycle";
      s[prop] = !s[prop]; s.done = []; s.waves = 0;
      return s.cycle ? "Cycle detected. No node can start." : "Edges changed. The schedule starts again at the network.";
    }
    case "graph-step": {
      const ready = readyNodes(s);
      if (!ready.length) return "";
      s.done.push(...ready); s.waves++;
      return `Wave ${s.waves} completed: ${ready.map(k => GRAPH[k]).join(", ")}.`;
    }
    case "identity-item":
      s.included = s.included.includes(choice) ? s.included.filter(w => w !== choice) : [...s.included, choice]; return "Both address plans updated.";
    case "identity-order": s.reverse = !s.reverse; return "List order changed. Both address plans updated.";
    case "values-env": s.env = choice; return `Environment is ${choice}. Filter results updated.`;
    case "values-min": s.min = Number(choice); return `Minimum is ${choice}. Filter results updated.`;
    case "refactor-mode": s.mode = choice; return REFACTORS[choice].plan;
    case "aws-account": s.account = choice; return awsLookup(s).message;
    case "aws-region": s.region = choice; return awsLookup(s).message;
    default: return "";
  }
  return s.note;
}
