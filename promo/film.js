/* Scenes. Times (seconds) follow CUES.md; the soundtrack is built on the same table. */
const film = document.getElementById("film");
film.dir = L.dir;
document.body.classList.toggle("sq", SQ);
const E = { happy: "1f604", sad: "1f622", idea: "1f4a1", warn: "26a0_fe0f", party: "1f389", think: "1f914", rocket: "1f680", star: "1f31f", strong: "1f4aa", clap: "1f44f" };
const emo = (k, style = "") => `<span data-e="${E[k]}" style="${style}"></span>`;
const PALE = ["#d9467a", "#2a83c6", "#3d2fb3", "#12805c", "#e0671e", "#8e44ad"];
const [N1, N2, N3, N4, N5, N6] = L.names, ANON = L.anonymous;
const HAT = `<svg viewBox="0 0 24 24" fill="none"><path d="M6.2 9.6 7.6 4.3c.2-.8 1-1.2 1.8-.9l1.5.6c.7.3 1.5.3 2.2 0l1.5-.6c.8-.3 1.6.1 1.8.9l1.4 5.3Z" fill="currentColor"/><rect x="1.5" y="9.6" width="21" height="2.2" rx="1.1" fill="currentColor"/><circle cx="7" cy="17" r="3.3" stroke="currentColor" stroke-width="1.9"/><circle cx="17" cy="17" r="3.3" stroke="currentColor" stroke-width="1.9"/><path d="M10.3 16.4c1.1-.8 2.3-.8 3.4 0" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`;
const av = (name) => name === ANON ? `<span class="av" style="background:#0a1a44">${HAT}</span>` : `<span class="av" style="background:${PALE[L.names.indexOf(name)]}">${name[0]}</span>`;
const INSIGHT = L.insight;
const FIELDS = [["happy", 7], ["sad", 4], ["idea", 6], ["warn", 5]].map(([k, n], i) => [k, L.fields[i], n]);
const TOTAL = FIELDS.reduce((sum, f) => sum + f[2], 0);

function scene(id, from, to, html) {
  const el = document.createElement("section");
  el.id = id;
  el.innerHTML = html;
  film.append(el);
  sections.push({ el, from, to });
}
const phone = (id, screen) => `<div class="stage"><div class="phone" id="${id}"><div class="ground" style="transform:translateZ(-70px)"></div>${
  [-44, -36, -28, -20, -12, -6].map((z) => `<div class="slab" style="transform:translateZ(${z}px)"></div>`).join("")
}<div class="slab front"></div><div class="screen">${screen}<div class="dim"></div><div class="glare"></div></div><div class="lifts"></div></div></div>`;
const topbar = `<div class="top"><span class="brand"><img src="../public/logo.png">Mirror</span><span style="font-size:36px">${av(N1)}</span></div>`;
const nav = (on) => `<div class="nav">${["✍️", "🏆", "🔍", "🎯", "⚙️"].map((icon, i) => `<span class="${i === on ? "on" : ""}">${icon} ${L.nav[i]}</span>`).join("")}</div>`;
const words = (text) => text.split(" ").map((w) => `<span class="w${w.startsWith("*") ? " hl" : ""}">${w.replaceAll("*", "")} </span>`).join("");
const cap = (id, { n, title, sub }) => `<div class="cap${title.length <= 26 ? " short" : ""}" id="${id}">${n ? `<span class="num">${n}</span>` : ""}${title.split("|").map((l) => `<span class="line">${words(l)}</span>`).join("")}${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;
function capMotion(id, from, to) {
  if (document.querySelector(`#${id} .num`)) K(`#${id} .num`, { s: [[from, 0], [from + 0.5, 1, "back"]], ry: [[from, -180], [from + 0.7, 0, "out"]] });
  K(`#${id} .w`, { y: [[from + 0.05, 70], [from + 0.6, 0, "back"]], rx: [[from + 0.05, -90], [from + 0.6, 0, "out"]], o: [[from + 0.05, 0], [from + 0.25, 1, "lin"]] }, { stagger: 0.07 });
  if (document.querySelector(`#${id} .sub`)) K(`#${id} .sub`, { y: [[from + 0.45, 30], [from + 0.95, 0, "out"]], o: [[from + 0.45, 0], [from + 0.8, 1, "lin"]] });
  K(`#${id}`, { o: [[from, 1], [to - 0.3, 1], [to, 0, "lin"]], y: [[to - 0.3, 0], [to, -50, "in"]] });
}
const mark = (id, size, left, topPx, depth) => `<div class="mark p3" id="${id}" style="width:${size}px;height:${size}px;left:${left}px;top:${topPx}px">${
  Array.from({ length: depth }, (_, i) => `<div class="layer" style="transform:translateZ(${-(i + 1) * 7}px);background:${i % 2 ? "#0c2260" : "#122e7a"}"></div>`).join("")
}<svg viewBox="0 0 256 256"><defs><clipPath id="${id}r"><rect width="256" height="256" rx="56"/></clipPath><clipPath id="${id}a"><rect width="128.5" height="256"/></clipPath><clipPath id="${id}b"><rect x="128" width="128" height="256"/></clipPath></defs><g clip-path="url(#${id}r)"><rect width="129" height="256" fill="#0A1A44"/><rect x="128" width="128" height="256" fill="#7CC8FF"/>${
  [["a", "#7CC8FF"], ["b", "#0A1A44"]].map(([c, f]) => `<g clip-path="url(#${id}${c})"><g class="starpath"><path d="M128 20C128 95 70 128 5 128C70 128 128 161 128 236C128 161 186 128 251 128C186 128 128 95 128 20Z" fill="${f}"/></g></g>`).join("")
}</g><rect x="1.5" y="1.5" width="253" height="253" rx="55" fill="none" stroke="#a9dcff" stroke-width="2" opacity=".7"/></svg></div>`;
const note = (cls, k, text, who) => `<div class="note ${cls}"><span class="em">${emo(k)}</span>${text}<div class="who">${av(who)} ${who}</div></div>`;

const tap = (t, x, y, z, parent) => { // finger dot that presses at time t
  const el = document.createElement("div");
  el.className = "finger";
  el.style.cssText = `left:${x}%;top:${y}%`;
  parent.append(el);
  K(el, {
    o: [[t - 0.5, 0], [t - 0.3, 1, "lin"], [t + 0.18, 1], [t + 0.4, 0, "lin"]],
    x: [[t - 0.5, 160], [t - 0.08, 0, "out"]], y: [[t - 0.5, 220], [t - 0.08, 0, "out"]],
    z: [[t - 0.5, z + 160], [t - 0.1, z + 70, "out"], [t, z + 8, "in"], [t + 0.12, z + 40, "out"]],
    s: [[t - 0.1, 1.1], [t, 0.78, "in"], [t + 0.35, 1.15, "out"]],
  });
};
const press = (base, t) => [[t - 0.08, base], [t, base * 0.93, "in"], [t + 0.2, base, "back"]];

/* ---------- 1 · hook ---------- */
const NOTES = [
  ["happy", L.notes[0], N1], ["sad", L.notes[1], N3], ["idea", INSIGHT, ANON], ["warn", L.notes[2], N6],
  ["happy", L.notes[3], N2], ["sad", L.notes[4], N4], ["idea", L.notes[5], N5], ["warn", L.notes[6], ANON],
];
scene("s1", 0, 6.05, `<div class="stage">
  <div class="big" id="h1" style="top:800px;font-size:158px"><span class="w">${L.hook[0][0]}</span><br><span class="hl">${L.hook[0][1]}</span></div>
  <div class="notif" id="nt"><span class="ic">📅</span><div><b>${L.notif[0]}</b>${L.notif[1]}</div></div>
  <div class="big" id="h2" style="top:470px;font-size:124px">${L.hook[1]}</div>
  <div class="abs" id="think" style="left:290px;top:860px;font-size:416px">${emo("think")}</div>
  ${NOTES.slice(0, 6).map(([, t, w], i) => `<div class="note old lost" style="left:${[60, 560, 330, 40, 570, 300][i]}px;top:${[480, 610, 800, 1010, 1130, 1320][i]}px">${t}<div class="who">${av(w)} ${w}</div></div>`).join("")}
  <div class="big" id="h3" style="top:810px;font-size:136px">${L.hook[2][0]}<br><span class="hl">${L.hook[2][1]}</span></div>
</div>`);
K("#h1", { z: [[0, -260], [0.7, 0, "expo"], [2, 60, "lin"]], o: [[0, 0.75], [0.15, 1], [1.8, 1], [2, 0, "lin"]], rx: [[0, 14], [0.7, 0, "out"]], blur: [[1.8, 0], [2, 14]] });
K("#nt", { y: [[0.3, -520], [0.95, 0, "back"], [1.75, 0], [2, -500, "in"]], z: [[0.3, 420], [0.95, 130, "out"]], rx: [[0.3, 60], [0.95, 8, "out"]], o: [[0.3, 0], [0.42, 1, "lin"], [1.8, 1], [1.98, 0, "lin"]] });
F("#nt", { rz: (t) => (t > 0.4 && t < 1 ? Math.sin(t * 75) * 1.3 * (1 - t) : 0), ry: (t) => Math.sin(t * 2.2) * 7, y: (t) => Math.sin(t * 2.6) * 10 });
K("#h2", { z: [[2, -500], [2.5, 0, "expo"], [4, 50, "lin"]], o: [[1.98, 0], [2.12, 1, "lin"], [3.75, 1], [4, 0, "lin"]] });
K("#think", { z: [[2.1, -900], [2.8, 160, "back"], [3.8, 200], [4.05, -900, "in"]], ry: [[2.1, -140], [2.8, 0, "out"]], o: [[2.1, 0], [2.2, 1, "lin"], [3.85, 1], [4.02, 0, "lin"]] });
F("#think", { ry: (t) => Math.sin(t * 2.4) * 16, rz: (t) => Math.sin(t * 1.9) * 5, y: (t) => Math.sin(t * 3) * 14 });
$$("#s1 .lost").forEach((el, i) => {
  const t = 3.85 + i * 0.07, a = i * 2.1;
  K(el, { o: [[t, 0], [t + 0.2, 0.95, "lin"], [t + 0.75, 0.8], [t + 1.4, 0, "lin"]], z: [[t, 330], [t + 1.5, -1500, "in"]], rx: [[t, 0], [t + 1.5, 40 * Math.sin(a)]], ry: [[t, 12 * Math.cos(a)], [t + 1.5, 70 * Math.cos(a)]], rz: [[t, 5 * Math.sin(a)], [t + 1.5, 24 * Math.sin(a + 1)]], blur: [[t + 0.35, 0], [t + 1.4, 12, "lin"]] });
});
K("#h3", { z: [[4.35, 300], [4.85, 0, "expo"], [5.25, 0], [5.9, -3800, "in"]], o: [[4.35, 0], [4.55, 1, "lin"], [5.6, 1], [5.88, 0, "lin"]], rz: [[5.25, 0], [5.9, 70, "in"]] });

/* ---------- 2 · logo ---------- */
scene("s2", 5.95, 10.2, `<div class="stage"><div class="p3 abs s2w" style="inset:0">
  ${[0, 1, 2].map(() => `<div class="ring" style="left:350px;top:480px;width:380px;height:380px"></div>`).join("")}
  ${mark("m1", 380, 350, 480, 9)}</div></div><div class="stage"><div class="p3 abs s2w" style="inset:0">
  <div class="word" id="w1" style="top:930px">${[..."Mirror"].map((c) => `<span class="w" style="display:inline-block">${c}</span>`).join("")}</div>
  <div class="big" id="tag" style="top:1200px;font-size:80px;line-height:1.24;letter-spacing:-1px">${L.tag.map((l) => `<div>${words(l)}</div>`).join("")}</div>
</div></div>`);
K("#m1", { s: [[6, 0], [6.55, 1.08, "out"], [6.9, 1, "io"]], ry: [[6, -220], [7.1, -16, "out"], [9.6, 18, "io"]], rx: [[6, 50], [7.1, 10, "out"], [9.6, -6, "io"]], z: [[6, -300], [6.9, 140, "out"]] });
F("#m1", { y: (t) => Math.sin(t * 2) * 10 });
K("#m1 .starpath", { s: [[6.25, 0], [7.15, 1, "spring"]], rz: [[6.25, -120], [7.15, 0, "back"]] });
K("#s2 .ring", { s: [[6.9, 1], [8.1, 4.4, "out"]], o: [[6.88, 0], [6.9, 0.8], [8, 0, "lin"]] }, { stagger: 0.16 });
K("#w1 .w", { y: [[6.9, 90], [7.4, 0, "back"]], o: [[6.9, 0], [7.05, 1, "lin"]], rx: [[6.9, -80], [7.4, 0, "out"]] }, { stagger: 0.05 });
K("#tag .w", { y: [[7.55, 50], [8, 0, "out"]], o: [[7.55, 0], [7.8, 1, "lin"]] }, { stagger: 0.09 });
K(".s2w", { z: [[9.55, 0], [10.15, 1500, "in"]], o: [[9.8, 1], [10.12, 0, "lin"]] });

/* ---------- 3 · step 1: write ---------- */
scene("s3", 9.9, 20.1, cap("c1", { n: 1, title: L.write[0], sub: L.write[1] }) + cap("c1b", { title: L.anon[0], sub: L.anon[1] }) + phone("p1", `
  <div class="view">${topbar}<div class="team">${L.team}</div><p class="hey">${L.hey}</p>
  <div class="grid2">${FIELDS.map(([k, l], i) => `<div class="tile" id="t${i}">${emo(k, "font-size:158px")}<span>${l}</span></div>`).join("")}</div>${nav(0)}</div>
  <div class="dialog ghost p3" id="dlg"><h3>${emo("idea", "font-size:70px")} ${L.fields[2]}</h3><div class="ta"><span class="typed"></span><i class="caret"></i></div><div class="count">0/2000</div>
    <div class="anon" style="--on:0"><span class="sw"><i></i></span>${HAT} ${L.sendAnon}</div>
    <div class="row p3"><span class="btn sec">${L.cancel}</span><span class="btn pri send" style="flex:1">${L.send}</span></div></div>
  <div class="toast ghost" id="tst">${emo("party", "font-size:64px")} ${L.sent}</div>`));
capMotion("c1", 10.1, 16.3);
capMotion("c1b", 16.4, 19.8);
K("#p1", {
  y: [[9.95, 1500], [10.75, 0, "out"], [12, 0], [13, -30], [19.3, -20], [20, 1700, "in"]],
  z: [[9.95, -700], [10.75, -60, "out"], [13.2, -60], [14, -230], [18.2, -230], [18.8, -60]],
  rx: [[9.95, 70], [10.9, 14, "out"], [13.2, 20], [16.4, 14], [18.3, 24], [19.2, 8]],
  ry: [[9.95, -70], [10.9, -22, "out"], [12.1, -26], [13.6, 18], [16.4, 24], [17.4, -14], [18.2, -16], [19.5, 12]],
  rz: [[9.95, 20], [10.9, 4, "out"], [13.6, -3], [16.4, -4], [17.4, 2]],
});
K("#p1 .tile", { s: [[10.62, 0], [10.95, 1, "back"]], o: [[10.6, 0], [10.7, 1, "lin"]] }, { stagger: 0.25 });
K("#p1 .dim", { o: [[11.95, 0], [12.4, 0.42, "lin"], [18.2, 0.42], [18.6, 0.25], [19.2, 0.25]] });
K("#p1 .view", { blur: [[12, 0], [12.5, 5, "lin"], [18.2, 5], [18.7, 3]] });
const ltile = lift("#t2", 12, 13.45);
K(ltile, { z: [[12, 0], [12.6, 230, "back"], [13.2, 230], [13.42, 300]], s: [[12, 1], [12.6, 1.22, "out"], ...press(1.22, 13)], y: [[12, 0], [12.6, -190, "out"]], x: [[12, 0], [12.6, D * -40, "out"]], ry: [[12, 0], [12.7, 20, "out"]], rx: [[12, 0], [12.7, -10, "out"]], o: [[13.2, 1], [13.43, 0, "lin"]] });
F(ltile, { ry: (t) => Math.sin((t - 12) * 3) * 4 });
const ldlg = lift("#dlg", 13.2, 19);
ldlg.classList.remove("ghost");
K(ldlg, {
  z: [[13.22, 330], [18.1, 330], [18.75, 620, "in"]], s: [[13.22, 0.3], [13.85, 1.0, "back"]],
  o: [[13.22, 0], [13.4, 1, "lin"], [18.55, 1], [18.75, 0, "lin"]], y: [[13.22, 60], [13.85, -20, "out"], [18.1, -20], [18.75, -2100, "in"]],
  ry: [[13.22, 25], [13.95, -12, "out"], [16.4, -19], [17.4, 10], [18.1, 12], [18.7, 40, "in"]], rx: [[13.22, -20], [13.95, -11, "out"], [18.1, -9], [18.7, 35, "in"]], rz: [[18.1, 0], [18.7, 26, "in"]],
});
F(ldlg, { y: (t) => Math.sin(t * 1.9) * 7, ry: (t) => Math.sin(t * 1.4) * 2 });
K(ldlg.querySelector(".anon"), { z: [[16.4, 0], [16.85, 130, "back"], [17.5, 130], [17.8, 0]], s: [[16.4, 1], [16.85, 1.08, "out"], ...press(1.08, 17), [17.5, 1.08], [17.8, 1]], "--on": [[17, 0], [17.18, 1, "out"]] });
K(ldlg.querySelector(".send"), { z: [[17.55, 0], [17.85, 80, "back"], [18, 40], [18.2, 0]], s: press(1, 18) });
tap(13, 50, 60, 0, ltile);
tap(17, D === 1 ? 88 : 12, 50, 0, ldlg.querySelector(".anon"));
tap(18, 45, 55, 0, ldlg.querySelector(".send"));
const ltst = lift("#tst", 18.3, 20.1);
ltst.classList.remove("ghost");
K(ltst, { z: [[18.35, 200], [18.9, 260, "back"]], s: [[18.35, 0.3], [18.9, 1.04, "back"]], o: [[18.35, 0], [18.5, 1, "lin"]], ry: [[18.35, 25], [19, -8, "out"]] });
F(ltst, { y: (t) => Math.sin(t * 2.4) * 10 });
onFrame((t) => {
  if (t < 9.9 || t > 20.1) return;
  const n = Math.round(Math.min(1, Math.max(0, (t - 13.75) / 2.25)) * INSIGHT.length);
  const typing = t > 13.75 && t < 16;
  $$("#p1 .dialog").forEach((d) => {
    d.querySelector(".typed").textContent = INSIGHT.slice(0, n);
    d.querySelector(".count").textContent = `${n}/2000`;
    d.querySelector(".caret").style.opacity = typing || Math.floor(t * 2) % 2 ? 1 : 0;
  });
});

/* ---------- 4 · collect ---------- */
const CHAOS = [[40, 640, -14, 20], [560, 600, 9, -24], [300, 830, 5, 14], [20, 1050, -9, 28], [590, 1010, 13, -18], [330, 1220, -6, 22], [30, 1420, 10, -26], [560, 1380, -12, 16]];
// A 3D context per card: Chromium loses pieces of layers whose planes cross inside one context.
const apart = (html) => `<div class="stage"><div class="p3 abs s4w" style="inset:0">${html}</div></div>`;
scene("s4", 19.8, 24.15, cap("c2", { title: L.collect[0], sub: L.collect[1] }) + `<div class="sprint" style="--p:0"><span class="day"></span><div class="bar"><i></i></div></div>
  ${NOTES.map(([k, t, w]) => apart(note("fly", k, t, w))).join("")}
  ${FIELDS.map(([k, l], i) => apart(`<div class="group" style="inset-inline-start:${SQ && i % 2 ? 560 : 50}px;top:${SQ ? 584 + (i >> 1) * 478 : 590 + i * 310}px">${emo(k, "font-size:44px")} ${l}</div>`)).join("")}`);
if (!SQ) document.querySelector("#c2").style.top = "150px";
capMotion("c2", 19.95, 24);
K("#s4 .sprint", { o: [[20, 0], [20.3, 1, "lin"], [22.4, 1], [22.65, 0, "lin"]], "--p": [[20.1, 0], [22.2, 1, "lin"]] });
onFrame((t) => { document.querySelector("#s4 .day").textContent = L.day(Math.min(14, Math.max(1, Math.ceil(((t - 20.1) / 2.1) * 14)))); });
$$("#s4 .fly").forEach((el, i) => {
  const land = 20.25 + i * 0.25, [x, y0, rz, ry] = CHAOS[i], y = SQ ? 640 + (y0 - 600) * 0.8 : y0, row = i % 4, col = i < 4 ? 0 : 1,
    [toCol, toY] = SQ ? [row % 2, 658 + (row >> 1) * 478 + col * 203] : [col, 672 + row * 310], side = i % 2 ? 1 : -1, snap = 22.4 + row * 0.03;
  K(el, {
    x: [[land - 0.45, x + side * 900], [land, x, "out"], [snap, x], [snap + 0.4, (toCol === 1) === (D === 1) ? 50 : 560, "back"]],
    y: [[land - 0.45, y - 700], [land, y, "out"], [snap, y], [snap + 0.4, toY, "back"]],
    z: [[land - 0.45, 1000], [land, (i % 3) * 110 - 60, "out"], [snap, (i % 3) * 110], [snap + 0.4, 30, "back"]],
    rz: [[land - 0.45, rz * 5], [land + 0.1, rz, "out"], [snap, rz * 0.7], [snap + 0.4, 0, "back"]], ry: [[land - 0.45, ry * 4], [land + 0.1, ry, "out"], [snap, -ry * 0.6], [snap + 0.4, 0, "out"]],
    o: [[land - 0.45, 0], [land - 0.3, 1, "lin"]],
  });
  F(el, { y: (t) => Math.sin(t * 2.2 + i) * 9 * Math.max(0, Math.min(1, (22.4 - t) * 3)) });
});
K("#s4 .group", { s: [[22.5, 0], [22.9, 1, "back"]], o: [[22.5, 0], [22.6, 1, "lin"]], z: [[22.5, 300], [22.9, 70, "out"]] }, { stagger: 0.05 });
K(".s4w", { ry: [[20, -10], [22.4, 10], [23, -7, "out"], [23.6, -4]], rx: [[20, 8], [22.4, 4], [23, 9, "out"]], z: [[20, -100], [22.4, -40], [23, -60], [23.55, -60], [24.1, -2400, "in"]], o: [[23.85, 1], [24.1, 0, "lin"]] });

/* ---------- 5 · step 2: present ---------- */
const slide = (id, k, l, who, text) => `<div class="slide" id="${id}"><span class="pill">${emo(k, "font-size:46px")} ${l}</span><div class="who2">${av(who)} ${who}</div></div><div class="quote ghost" id="${id}q"><span>${text}</span></div>`;
scene("s5", 23.9, 34.25, cap("c3", { n: 2, title: L.ready[0], sub: L.ready[1] }) + cap("c3b", { n: 2, title: L.together }) + cap("c3c", { title: L.improve[0], sub: L.improve[1] }) + phone("p2", `
  <div class="view" id="v1">${topbar}<div class="team" style="margin-bottom:30px">${L.team}</div>
    <div class="card sum"><h3>${L.summary}</h3><div class="mut" id="tot"></div><div class="btn pri start" id="start"><i class="play"></i> ${L.start}</div>
    ${FIELDS.map(([k, l]) => `<div class="frow">${emo(k)}<span>${l}</span><em></em></div>`).join("")}</div>${nav(2)}</div>
  <div class="view pres" id="v2"><div class="head">${L.team}</div><div class="prog" style="--p:0"><i></i></div>
    ${slide("sl1", "happy", L.fields[0], N1, L.quote)}${slide("sl2", "idea", L.fields[2], ANON, INSIGHT)}
    <div class="btn sec mk" id="mk">🎯 ${L.create}</div>
    <div class="foot"><span class="btn sec">${L.prev}</span><span class="btn pri" id="nx">${L.next}</span></div></div>`));
capMotion("c3", 24.05, 26.9);
capMotion("c3b", 27, 31.7);
capMotion("c3c", 31.8, 34);
K("#p2", {
  y: [[23.95, 1500], [24.75, 0, "out"], [33.6, 0], [34.15, 1500, "in"]], z: [[23.95, -700], [24.75, -60, "out"], [27, -60], [27.6, -170]],
  rx: [[23.95, 60], [24.9, 14, "out"], [26, 17], [27.6, 15], [32, 19]], ry: [[23.95, 70], [24.9, 22, "out"], [26.2, 25], [27.6, -20], [29.6, -24], [30.4, 19], [31.8, 22], [32.6, -12]], rz: [[23.95, -18], [24.9, -4, "out"], [27.6, 3], [30.4, -3], [32.6, 2]],
});
K("#p2 .frow", { x: [[24.35, D * 260], [24.85, 0, "back"]], o: [[24.35, 0], [24.55, 1, "lin"]] }, { stagger: 0.12 });
onFrame((t) => {
  if (t < 23.9 || t > 34.3) return;
  const p = EASE.out(Math.min(1, Math.max(0, (t - 24.7) / 0.95)));
  $$("#p2 .frow em").forEach((el, i) => (el.textContent = Math.round(FIELDS[i][2] * p)));
  document.querySelector("#tot").textContent = L.total(Math.round(TOTAL * p));
});
K("#v1", { blur: [[26, 0], [26.4, 5, "lin"]], o: [[26.7, 1], [26.95, 0, "lin"]] });
K("#v2", { o: [[26.7, 0], [26.95, 1, "lin"]] });
K("#p2 .dim", { o: [[25.95, 0], [26.35, 0.4, "lin"], [26.7, 0.4], [27, 0.14, "lin"], [31.95, 0.14], [32.3, 0.4, "lin"]] });
K("#p2 .prog", { "--p": [[27, 0], [27.5, 0.2, "out"], [29.6, 0.2], [30.2, 0.56, "out"]] });
const lstart = lift("#start", 26, 26.95);
K(lstart, { z: [[26, 0], [26.42, 260, "back"]], s: [[26, 1], [26.42, 1.12, "out"], ...press(1.12, 26.5), [26.95, 1.7, "in"]], ry: [[26, 0], [26.42, -18, "out"]], rx: [[26, 0], [26.42, -10, "out"]], o: [[26.72, 1], [26.94, 0, "lin"]] });
K("#sl1", { x: [[29.6, 0], [30, D * 700, "in"]], o: [[27, 0], [27.2, 1, "lin"], [29.7, 1], [29.95, 0, "lin"]] });
K("#sl2", { x: [[29.85, D * -700], [30.3, 0, "out"]], o: [[29.85, 0], [30.1, 1, "lin"]] });
const lq1 = lift("#sl1q", 27, 30.15), lq2 = lift("#sl2q", 29.8, 34.25), lnx = lift("#nx", 29.1, 29.85), lmk = lift("#mk", 32, 33);
[lq1, lq2].forEach((el) => el.classList.remove("ghost"));
K(lq1, { z: [[27, 230], [27.6, 260, "back"], [29.6, 290]], s: [[27, 0.5], [27.6, 1.08, "back"]], o: [[27, 0], [27.15, 1, "lin"], [29.85, 1], [30.12, 0, "lin"]], ry: [[27, -30], [27.7, 13, "out"], [29.6, 17], [30.12, 40, "in"]], rx: [[27, -20], [27.7, -10, "out"]], x: [[29.6, 0], [30.12, D * 1100, "in"]] });
K(lq2, {
  z: [[29.85, 420], [30.5, 260, "back"], [31.9, 260], [32.3, 110], [32.95, 110], [33.2, 540, "out"], [33.4, 560], [33.75, 430]], s: [[29.85, 0.9], [30.4, 1.08, "out"]], o: [[29.85, 0], [30.05, 1, "lin"]],
  x: [[29.85, D * -1100], [30.4, 0, "out"]], ry: [[29.85, D * -45], [30.5, -13, "out"], [31.9, -17], [32.6, 8], [33, 12], [33.6, 180, "io"]], rx: [[29.85, 0], [30.5, -10, "out"], [33, -10], [33.6, 0]],
  y: [[31.9, 0], [32.3, SQ ? -190 : 0, "out"], [33.1, SQ ? -190 : 0], [33.6, -140, "out"], [33.78, -150], [34.2, -3000, "in"]],
});
[lq1, lq2].forEach((el, i) => F(el, { y: (t) => Math.sin(t * 2.1 + i) * 9 }));
// the back of the second quote card is the new task: the insight literally turns into it
lq2.style.transformStyle = "preserve-3d";
lq2.insertAdjacentHTML("beforeend", `<div class="abs" id="back" style="inset:0;transform:rotateY(180deg) translateZ(26px);backface-visibility:hidden;display:grid;place-content:center;gap:16px;border-radius:58px;background:#0a1a44;color:#fff;font-weight:800;font-size:60px"><div style="font-size:120px;line-height:1">🎯</div>${L.newTaskBack}</div>`);
K(lnx, { y: [[29.1, 0], [29.4, SQ ? -420 : 0, "out"], [29.65, SQ ? -420 : 0], [29.85, 0]], z: [[29.1, 0], [29.2, SQ ? 420 : 60], [29.4, SQ ? 440 : 170, "back"], [29.8, 0]], s: [[29.1, 1], [29.4, 1.2, "out"], ...press(1.2, 29.5), [29.8, 1]] });
K(lmk, { z: [[32, 0], [32.4, 340, "back"]], s: [[32, 1], [32.4, 1.45, "back"], ...press(1.45, 32.5), [32.95, 1.9, "in"]], y: [[32, 0], [32.4, SQ ? -170 : 50, "out"]], ry: [[32, 0], [32.45, 10, "out"]], rx: [[32, 0], [32.45, -12, "out"]], o: [[32.7, 1], [32.95, 0, "lin"]] });
tap(26.5, 40, 60, 0, lstart);
tap(29.5, 50, 60, 0, lnx);
tap(32.5, 45, 60, 0, lmk);

/* ---------- 6 · step 3: tasks ---------- */
const task = (id, title, src, who, done) => `<div class="task" ${id ? `id="${id}"` : ""} style="--d:${done ? 1 : 0}"><span class="ck"><svg viewBox="0 0 24 24" width="44" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div><h4><span>${title}</span></h4>${src ? `<div class="src">💡 ${L.fields[2]}: "${src}"</div>` : ""}<div class="meta"><span class="badge" ${done ? "" : `style="display:none"`}>${L.done}</span><span>👤 ${who}</span></div></div></div>`;
scene("s6", 33.95, 40.1, cap("c4", { n: 3, title: L.tasksCap, sub: "" }) + cap("c4b", { title: L.doneCap, sub: "" }) + phone("p3", `<div class="view">${topbar}<div class="team">${L.tasks}</div>
  <div class="card prg" style="--p:.3333"><p></p><div><i></i></div></div>
  ${task("newtask", L.newTask, INSIGHT, N3, false)}${task("", L.otherTasks[0], "", N4, false)}${task("", L.otherTasks[1], "", N6, true)}${nav(3)}</div>`));
capMotion("c4", 34.1, 36.4);
capMotion("c4b", 36.55, 39.6);
K("#p3", { y: [[33.95, 1500], [34.65, 0, "out"], [39.05, 0], [39.85, 1800, "in"]], z: [[33.95, -700], [34.65, -80, "out"], [36.4, -80], [39, -150]], rx: [[33.95, 60], [34.8, 15, "out"], [36.4, 18], [38.6, 12]], ry: [[33.95, -70], [34.8, -23, "out"], [36.3, -26], [37.6, 20], [39, 24]], rz: [[33.95, 18], [34.8, 4, "out"], [37.6, -3]] });
K("#p3 .dim", { o: [[34.4, 0], [34.8, 0.32, "lin"], [37.6, 0.32], [38.2, 0.1]] });
const ltask = lift("#newtask", 33.95, 40.1);
K(ltask, { z: [[34.05, 1200], [34.55, 190, "out"], [35.2, 270, "io"], [38.6, 270], [39.3, 120]], s: [[34.05, 1], [34.55, 1.06, "out"], [35.2, 1.1], ...press(1.1, 36.5)], y: [[34.05, -900], [34.55, 75, "out"]], rx: [[34.05, 70], [34.75, -10, "back"]], ry: [[34.05, 0], [34.9, 15, "out"], [36.3, 19], [37.6, -13]], o: [[34.05, 0], [34.15, 1, "lin"]], "--d": [[36.5, 0], [36.95, 1, "io"]] });
F(ltask, { y: (t) => Math.sin(t * 2.1) * 9 });
K("#p3 .prg", { "--p": [[36.6, 0.3333], [37.2, 0.6667, "back"]] });
K("#p3 .task:not(.lifted)", { y: [[34.5, 60], [35, 0, "out"]] });
onFrame((t) => {
  if (t < 33.9 || t > 40.1) return;
  document.querySelector("#p3 .prg p").textContent = L.progress(t > 36.6 ? 2 : 1);
  ltask.querySelector(".badge").style.display = t > 36.8 ? "" : "none";
});
tap(36.5, D === 1 ? 91 : 9, 24, 0, ltask);

/* ---------- 7 · recap ---------- */
const STEPS = ["idea", "clap", "rocket"].map((k, i) => [k, ...L.steps[i]]);
scene("s7", 39.7, 44.05, `${STEPS.map(([k, h, p], i) => `<div class="stage"><div class="p3 abs s7w" style="inset:0"><div class="step p3" style="top:${350 + i * 400}px"><span class="em">${emo(k)}</span><div><h2>${h}</h2><p>${p}</p></div></div></div></div>`).join("")}`);
$$("#s7 .step").forEach((el, i) => {
  const t = 40 + i, side = i % 2 ? -1 : 1;
  K(el, { z: [[t - 0.22, 1050], [t, 60, "in"], [t + 0.25, 130, "out"], [t + 1, 40]], ry: [[t - 0.22, side * 60], [t + 0.05, side * 16, "out"], [43, side * -8]], rx: [[t - 0.22, -30], [t + 0.05, 6, "out"]], o: [[t - 0.22, 0], [t - 0.08, 1, "lin"]] });
  K(el.querySelector(".em"), { z: [[t, 0], [t + 0.5, 120, "back"]], s: [[t, 0.3], [t + 0.5, 1, "back"]] });
  F(el, { y: (s) => Math.sin(s * 2 + i) * 8 });
});
K(".s7w", { z: [[43.2, 0], [43.95, -5200, "in"]], rz: [[43.2, 0], [43.95, 50, "in"]], o: [[43.8, 1], [43.95, 0, "lin"]] });

/* ---------- 8 · call to action ---------- */
const ORBIT = ["happy", "idea", "party", "rocket", "strong"];
scene("s8", 43.9, 48.1, `<div class="stage"><div class="p3 abs" style="inset:0">
  ${[0, 1].map(() => `<div class="ring" style="left:370px;top:400px;width:340px;height:340px"></div>`).join("")}
  ${ORBIT.map((k) => `<div class="abs orb" style="left:481px;top:500px;font-size:117px">${emo(k)}</div>`).join("")}
  ${mark("m2", 340, 370, 400, 9)}</div></div><div class="stage"><div class="p3 abs" style="inset:0">
  <div class="word" id="w2" style="top:785px;font-size:150px">Mirror</div>
  <div class="big" id="end" style="top:1015px;font-size:104px">${L.end[0]}<br><span class="hl">${L.end[1]}</span></div>
  <div class="url" id="goog" style="top:1600px;font-size:46px;color:#b9def9;direction:${L.dir}">${L.google}</div></div></div><div class="stage"><div class="cta" id="cta">${L.cta}</div></div>`);
K("#m2", { s: [[43.95, 0], [44.4, 1, "back"]], ry: [[43.95, -260], [45, -14, "out"], [48, 16, "io"]], rx: [[43.95, 40], [45, 8, "out"]], z: [[43.95, 0], [44.5, 170, "out"]] });
F("#m2", { y: (t) => Math.sin(t * 2) * 9 });
K("#s8 .ring", { s: [[44.05, 1], [45.4, 5, "out"]], o: [[44, 0], [44.05, 0.8], [45.3, 0, "lin"]] }, { stagger: 0.18 });
K("#w2", { o: [[44.2, 0], [44.4, 1, "lin"]], y: [[44.2, 50], [44.7, 0, "back"]] });
K("#end", { o: [[44.45, 0], [44.7, 1, "lin"]], y: [[44.45, 60], [45, 0, "back"]] });
K("#cta", { o: [[45, 0], [45.15, 1, "lin"]], s: [[45, 0.5], [45.5, 1, "back"]], z: [[45, 0], [45.6, 130, "back"]], rx: [[45, -60], [45.6, 0, "out"]] });
F("#cta", { ry: (t) => Math.sin((t - 45) * 1.7) * 9, y: (t) => Math.sin(t * 2.2) * 8 });
K("#goog", { o: [[45.8, 0], [46.2, 1, "lin"]] });
$$("#s8 .orb").forEach((el, i) => {
  K(el, { o: [[44.05, 0], [44.3, 1, "lin"]], s: [[44.05, 0], [44.7, 1, "back"]] });
  const a = (t) => (i / ORBIT.length) * Math.PI * 2 + (t - 44) * 0.75, r = (t) => 400 * EASE.out(Math.min(1, Math.max(0, (t - 44) / 0.9)));
  F(el, { x: (t) => Math.cos(a(t)) * r(t), z: (t) => Math.sin(a(t)) * r(t) * 0.8, y: (t) => Math.sin(a(t)) * 125 + Math.sin(t * 2 + i) * 10 });
});

/* ---------- square: place each 1080x1920 scene inside 1080x1080 ---------- */
if (SQ) {
  const framing = { s1: [0.95, -300], s2: [0.84, -278], s3: [0.76, -140], s4: [0.85, -262], s5: [0.76, -140], s6: [0.76, -140], s7: [0.82, -210], s8: [0.74, -200] };
  for (const [id, [scale, y]] of Object.entries(framing)) K(`#${id} .stage`, { s: [[0, scale]], y: [[0, y]] });
}

/* ---------- backdrop, dust, confetti ---------- */
F("#bg .g1", { x: (t) => Math.sin(t * 0.35) * 220, y: (t) => Math.cos(t * 0.3) * 160 });
F("#bg .g2", { x: (t) => Math.cos(t * 0.28) * 240, y: (t) => Math.sin(t * 0.33) * 180 });
F("#bg .g3", { x: (t) => Math.sin(t * 0.22 + 2) * 260 });
K("#bg .dark", { o: [[0, 1], [5.95, 1], [6.3, 0, "out"]] });
const rand = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const dust = document.getElementById("dust").getContext("2d"), conf = document.getElementById("confetti").getContext("2d");
onFrame((t) => {
  dust.clearRect(0, 0, 1080, 1920);
  const warp = t > 5 && t < 6 ? ((t - 5) ** 2) * 3 : 0;
  for (let i = 0; i < 90; i++) { // specks moving towards the viewer
    const z = 1 - ((rand(i) + t * 0.05 + warp * 0.2) % 1), a = rand(i + 200) * 6.283, d = (120 + rand(i + 400) * 420) / (z + 0.12);
    dust.globalAlpha = (1 - z) * 0.55 * Math.min(1, z * 6);
    dust.fillStyle = "#a9dcff";
    dust.beginPath();
    dust.arc(540 + Math.cos(a) * d, 900 + Math.sin(a) * d * 1.4, 1.2 + (1 - z) * 4.5, 0, 7);
    dust.fill();
  }
});
const BURSTS = SQ
  ? [[18.3, 540, 730, 130, 0.8], [36.55, 540 + D * 245, 510, 60, 0.55], [44.05, 540, 200, 150, 0.9]]
  : [[18.3, 540, 1150, 130, 1], [36.55, 540 + D * 320, 860, 60, 0.65], [44.05, 540, 590, 150, 1.1]];
const PALETTE = ["#7CC8FF", "#FF6B7D", "#4FD6A2", "#8B7FF0", "#ffffff", "#ffd166"];
onFrame((t) => {
  conf.clearRect(0, 0, 1080, 1920);
  for (const [t0, x0, y0, n, power] of BURSTS) {
    const a = t - t0;
    if (a <= 0 || a > 3) continue;
    for (let i = 0; i < n; i++) {
      const r = (k) => rand(i * 7 + k + t0 * 13), ang = -Math.PI / 2 + (r(1) - 0.5) * 2.6, v = (900 + r(2) * 2300) * power, drag = 2.6, q = (1 - Math.exp(-drag * a)) / drag, size = (12 + r(3) * 20) * (0.7 + power * 0.4);
      conf.save();
      conf.globalAlpha = Math.min(1, Math.max(0, (2.7 - a) * 1.6));
      conf.translate(x0 + Math.cos(ang) * v * q + Math.sin(a * 5 + i) * 14, y0 + Math.sin(ang) * v * q + 560 * (a - q));
      conf.rotate(r(4) * 6 + a * (r(5) - 0.5) * 12);
      conf.scale(1, Math.cos(a * (6 + r(6) * 9) + i));
      conf.fillStyle = PALETTE[i % PALETTE.length];
      conf.fillRect(-size / 2, -size / 3, size, size * 0.66);
      conf.restore();
    }
  }
});

loadEmojis().then(() => { seek(0); window.ready = true; });
