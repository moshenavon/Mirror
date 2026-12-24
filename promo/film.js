/* Scenes. Times (seconds) follow CUES.md; the soundtrack is built on the same table.
   One thing at a time: a title has the screen to itself, then the demo runs without words.
   Only one insight is ever spelled out; everything around it is drawn as plain bars. */
const film = document.getElementById("film");
film.dir = L.dir;
document.body.classList.toggle("sq", SQ);
const E = { happy: "1f604", sad: "1f622", idea: "1f4a1", warn: "26a0_fe0f", party: "1f389", think: "1f914", rocket: "1f680", strong: "1f4aa" };
const emo = (k, style = "") => `<span data-e="${E[k]}" style="${style}"></span>`;
const PALE = ["#d9467a", "#2a83c6", "#3d2fb3", "#12805c", "#e0671e", "#8e44ad"];
const av = (i) => `<span class="av" style="background:${PALE[i]}">${L.initials[i]}</span>`;
const bar = (w, h = 24, style = "") => `<i class="sk" style="width:${w};height:${h}px;${style}"></i>`; // stands in for a line of text
const KINDS = ["happy", "sad", "idea", "warn"];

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
const topbar = `<div class="top"><span class="brand"><img src="../public/logo.png"></span><span style="font-size:36px">${av(0)}</span></div>`;
const nav = `<div class="nav">${["✍️", "🏆", "🔍", "🎯", "⚙️"].map((icon) => `<span>${icon}</span>`).join("")}</div>`;
const words = (text) => text.split(" ").map((w) => `<span class="w${w.startsWith("*") ? " hl" : ""}">${w.replaceAll("*", "")} </span>`).join("");
const mark = (id, size, left, topPx, depth) => `<div class="mark p3" id="${id}" style="width:${size}px;height:${size}px;left:${left}px;top:${topPx}px">${
  Array.from({ length: depth }, (_, i) => `<div class="layer" style="transform:translateZ(${-(i + 1) * 7}px);background:${i % 2 ? "#0c2260" : "#122e7a"}"></div>`).join("")
}<svg viewBox="0 0 256 256"><defs><clipPath id="${id}r"><rect width="256" height="256" rx="56"/></clipPath><clipPath id="${id}a"><rect width="128.5" height="256"/></clipPath><clipPath id="${id}b"><rect x="128" width="128" height="256"/></clipPath></defs><g clip-path="url(#${id}r)"><rect width="129" height="256" fill="#0A1A44"/><rect x="128" width="128" height="256" fill="#7CC8FF"/>${
  [["a", "#7CC8FF"], ["b", "#0A1A44"]].map(([c, f]) => `<g clip-path="url(#${id}${c})"><g class="starpath"><path d="M128 20C128 95 70 128 5 128C70 128 128 161 128 236C128 161 186 128 251 128C186 128 128 95 128 20Z" fill="${f}"/></g></g>`).join("")
}</g><rect x="1.5" y="1.5" width="253" height="253" rx="55" fill="none" stroke="#a9dcff" stroke-width="2" opacity=".7"/></svg></div>`;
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


/** A word that has the whole screen to itself. */
function title(id, text, from) {
  scene(id, from, from + 1.6, `<div class="stage"><div class="title" id="${id}w">${text}</div></div>`);
  K(`#${id}w`, {
    z: [[from, -900], [from + 0.5, 0, "expo"], [from + 1.25, 45, "lin"], [from + 1.6, 1300, "in"]], rx: [[from, -50], [from + 0.55, 0, "out"]],
    ry: [[from, D * 30], [from + 0.6, D * -7, "out"], [from + 1.25, D * -3]], o: [[from, 0], [from + 0.15, 1, "lin"], [from + 1.35, 1], [from + 1.57, 0, "lin"]],
  });
}

/* ---------- 1 · hook ---------- */
scene("s1", 0, 6.05, `<div class="stage">
  <div class="big" id="h1" style="top:800px;font-size:168px">${L.hook[0]}<br><span class="hl">${L.hook[1]}</span></div>
  <div class="notif" id="nt"><span class="ic">📅</span><div>${bar("430px", 36, "background:#8fa3c4")}${bar("280px", 26, "margin-top:22px")}</div></div>
  <div class="big" id="h2" style="top:470px;font-size:140px">${L.hook[2]}<br><span class="hl">${L.hook[3]}</span></div>
  <div class="abs" id="think" style="left:290px;top:880px;font-size:416px">${emo("think")}</div>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<div class="note old lost" style="left:${[60, 560, 330, 40, 570, 300][i]}px;top:${[430, 580, 800, 1030, 1160, 1360][i]}px">${bar("88%")}${bar("56%")}<div class="who">${av(i)}</div></div>`).join("")}
</div>`);
K("#h1", { z: [[0, -260], [0.7, 0, "expo"], [2.45, 60, "lin"]], o: [[0, 0.75], [0.15, 1], [2.25, 1], [2.45, 0, "lin"]], rx: [[0, 14], [0.7, 0, "out"]], blur: [[2.25, 0], [2.45, 14]] });
K("#nt", { y: [[0.3, -520], [0.95, 0, "back"], [2.1, 0], [2.4, -500, "in"]], z: [[0.3, 420], [0.95, 130, "out"]], rx: [[0.3, 60], [0.95, 8, "out"]], o: [[0.3, 0], [0.42, 1, "lin"], [2.2, 1], [2.4, 0, "lin"]] });
F("#nt", { rz: (t) => (t > 0.4 && t < 1 ? Math.sin(t * 75) * 1.3 * (1 - t) : 0), ry: (t) => Math.sin(t * 2.2) * 7, y: (t) => Math.sin(t * 2.6) * 10 });
K("#h2", { z: [[2.5, -500], [3, 0, "expo"], [4.6, 50, "lin"]], o: [[2.48, 0], [2.62, 1, "lin"], [4.3, 1], [4.55, 0, "lin"]] });
K("#think", { z: [[2.6, -900], [3.3, 160, "back"], [4.3, 200], [4.6, -900, "in"]], ry: [[2.6, -140], [3.3, 0, "out"]], o: [[2.6, 0], [2.7, 1, "lin"], [4.4, 1], [4.58, 0, "lin"]] });
F("#think", { ry: (t) => Math.sin(t * 2.4) * 16, rz: (t) => Math.sin(t * 1.9) * 5, y: (t) => Math.sin(t * 3) * 14 });
$$("#s1 .lost").forEach((el, i) => {
  const t = 4.4 + i * 0.05, a = i * 2.1;
  K(el, { o: [[t, 0], [t + 0.2, 0.95, "lin"], [t + 0.6, 0.85], [t + 1.2, 0, "lin"]], z: [[t, 330], [t + 1.3, -1700, "in"]], rx: [[t, 0], [t + 1.3, 40 * Math.sin(a)]], ry: [[t, 12 * Math.cos(a)], [t + 1.3, 70 * Math.cos(a)]], rz: [[t, 5 * Math.sin(a)], [t + 1.3, 24 * Math.sin(a + 1)]], blur: [[t + 0.45, 0], [t + 1.2, 12, "lin"]] });
});

/* ---------- 2 · logo ---------- */
scene("s2", 5.95, 10, `<div class="stage"><div class="p3 abs s2w" style="inset:0">
  ${[0, 1, 2].map(() => `<div class="ring" style="left:350px;top:480px;width:380px;height:380px"></div>`).join("")}
  ${mark("m1", 380, 350, 480, 9)}</div></div><div class="stage"><div class="p3 abs s2w" style="inset:0">
  <div class="word" id="w1" style="top:930px">${[..."Mirror"].map((c) => `<span class="w" style="display:inline-block">${c}</span>`).join("")}</div>
  <div class="big" id="tag" style="top:1210px;font-size:112px">${words(L.tag)}</div>
</div></div>`);
K("#m1", { s: [[6, 0], [6.55, 1.08, "out"], [6.9, 1, "io"]], ry: [[6, -220], [7.1, -16, "out"], [9.6, 18, "io"]], rx: [[6, 50], [7.1, 10, "out"], [9.6, -6, "io"]], z: [[6, -300], [6.9, 140, "out"]] });
F("#m1", { y: (t) => Math.sin(t * 2) * 10 });
K("#m1 .starpath", { s: [[6.25, 0], [7.15, 1, "spring"]], rz: [[6.25, -120], [7.15, 0, "back"]] });
K("#s2 .ring", { s: [[6.9, 1], [8.1, 4.4, "out"]], o: [[6.88, 0], [6.9, 0.8], [8, 0, "lin"]] }, { stagger: 0.16 });
K("#w1 .w", { y: [[6.9, 90], [7.4, 0, "back"]], o: [[6.9, 0], [7.05, 1, "lin"]], rx: [[6.9, -80], [7.4, 0, "out"]] }, { stagger: 0.05 });
K("#tag .w", { y: [[7.55, 50], [8, 0, "out"]], o: [[7.55, 0], [7.8, 1, "lin"]] }, { stagger: 0.09 });
K(".s2w", { z: [[9.4, 0], [9.98, 1500, "in"]], o: [[9.65, 1], [9.95, 0, "lin"]] });

/* ---------- 3 · write ---------- */
title("t1", L.titles[0], 10);
scene("s3", 11.4, 18, phone("p1", `
  <div class="view">${topbar}${bar("52%", 50, "background:#a9bcd6")}${bar("74%", 28, "margin:26px 0 44px")}
  <div class="grid2">${KINDS.map((k, i) => `<div class="tile" id="k${i}">${emo(k, "font-size:170px")}${k === "idea" ? `<span>${L.learned}</span>` : bar("62%", 32)}</div>`).join("")}</div>${nav}</div>
  <div class="dialog ghost p3" id="dlg"><h3>${emo("idea", "font-size:84px")} ${L.learned}</h3><div class="ta"><span class="typed"></span><i class="caret"></i></div>
    <div class="btn pri send">${L.send}</div></div>`));
K("#p1", {
  y: [[11.4, 1700], [12.2, 0, "out"], [17.35, 0], [17.95, 1900, "in"]], z: [[11.4, -700], [12.2, -60, "out"], [12.5, -60], [13.6, -220]],
  rx: [[11.4, 60], [12.35, 12, "out"], [17.3, 9]], ry: [[11.4, -50], [12.35, -17, "out"], [13.4, -14], [15.2, 13], [17.3, 16]], rz: [[11.4, 12], [12.35, 2, "out"], [15.2, -2]],
});
K("#p1 .dim", { o: [[12.45, 0], [12.9, 0.55, "lin"], [17.2, 0.55], [17.5, 0.2]] });
K("#p1 .view", { blur: [[12.5, 0], [12.95, 7, "lin"]] });
const ltile = lift("#k2", 12.5, 13.75);
K(ltile, { z: [[12.5, 0], [13.05, 230, "back"], [13.45, 230], [13.72, 300]], s: [[12.5, 1], [13.05, 1.4, "out"], ...press(1.4, 13.35)], y: [[12.5, 0], [13.05, -230, "out"]], x: [[12.5, 0], [13.05, D * -196, "out"]], ry: [[12.5, 0], [13.15, 18, "out"]], rx: [[12.5, 0], [13.15, -8, "out"]], o: [[13.5, 1], [13.72, 0, "lin"]] });
F(ltile, { ry: (t) => Math.sin((t - 12.5) * 3) * 4 });
const ldlg = lift("#dlg", 13.5, 18);
ldlg.classList.remove("ghost");
K(ldlg, {
  z: [[13.52, 330], [17.05, 330], [17.7, 620, "in"]], s: [[13.52, 0.3], [14.1, 1.06, "back"]], o: [[13.52, 0], [13.7, 1, "lin"], [17.5, 1], [17.7, 0, "lin"]],
  y: [[13.52, 40], [14.1, 0, "out"], [17.05, 0], [17.7, -2100, "in"]], ry: [[13.52, 25], [14.2, -11, "out"], [16.6, 9], [17.05, 10], [17.65, 36, "in"]],
  rx: [[13.52, -20], [14.2, -9, "out"], [17.05, -8], [17.65, 30, "in"]], rz: [[17.05, 0], [17.65, 20, "in"]],
});
F(ldlg, { y: (t) => Math.sin(t * 1.9) * 7 });
K(ldlg.querySelector(".send"), { z: [[16.3, 0], [16.65, 80, "back"], [17, 40], [17.2, 0]], s: press(1, 17) });
tap(13.35, 50, 90, 0, ltile);
tap(17, 50, 55, 0, ldlg.querySelector(".send"));
onFrame((t) => {
  if (t < 11.4 || t > 18) return;
  const n = Math.round(Math.min(1, Math.max(0, (t - 14.1) / 1.4)) * L.insight.length), typing = t > 14.1 && t < 15.5;
  $$("#p1 .dialog").forEach((d) => {
    d.querySelector(".typed").textContent = L.insight.slice(0, n);
    d.querySelector(".caret").style.opacity = typing || Math.floor(t * 2) % 2 ? 1 : 0;
  });
});

/* ---------- 4 · collect: no words, only our insight is readable ---------- */
const CARDS = [["idea", 0], ["happy", 1], ["sad", 2], ["warn", 5], ["happy", 3], ["sad", 4], ["warn", 0], ["idea", 4]];
const WIDTHS = [[], ["82%", "50%"], ["70%", "38%"], ["88%", "56%"], ["76%", "44%"], ["84%", "30%"], ["68%", "52%"], ["80%", "40%"]];
const CHAOS = [[310, 760, -6, 14], [40, 480, -13, 20], [570, 520, 9, -24], [20, 1010, -8, 26], [590, 930, 12, -18], [320, 1210, 6, 20], [30, 1380, 10, -26], [570, 1340, -11, 16]];
const ROWS = ["idea", "happy", "sad", "warn"];
// A 3D context per card: Chromium loses pieces of layers whose planes cross inside one context.
const apart = (cls, html) => `<div class="stage"><div class="p3 abs s4w ${cls}" style="inset:0">${html}</div></div>`;
scene("s4", 17.9, 24, ROWS.map((_, i) => apart("rest", `<div class="lane" style="top:${392 + i * 292}px"></div>`)).join("") +
  CARDS.map(([k, who], i) => apart(i ? "rest" : "mine", `<div class="note fly"><span class="em">${emo(k)}</span>${i ? WIDTHS[i].map((w) => bar(w)).join("") : L.insight}<div class="who">${av(who)}</div></div>`)).reverse().join(""));
$$("#s4 .fly").reverse().forEach((el, i) => {
  const land = 18.5 + i * 0.3, [x, y, rz, ry] = CHAOS[i], row = ROWS.indexOf(CARDS[i][0]), second = CARDS.findIndex(([k]) => k === CARDS[i][0]) !== i,
    side = i % 2 ? -1 : 1, snap = 21 + row * 0.04, toX = second === (D === 1) ? 56 : 554;
  K(el, {
    x: [[land - 0.5, x + side * 800], [land, x, "out"], [snap, x], [snap + 0.45, toX, "back"]], y: [[land - 0.5, y - 600], [land, y, "out"], [snap, y], [snap + 0.45, 424 + row * 292, "back"]],
    z: [[land - 0.5, 900], [land, (i % 3) * 90 - 40, "out"], [snap, (i % 3) * 90], [snap + 0.45, 30, "back"]],
    rz: [[land - 0.5, rz * 4], [land + 0.1, rz, "out"], [snap, rz * 0.8], [snap + 0.45, 0, "back"]], ry: [[land - 0.5, ry * 3], [land + 0.1, ry, "out"], [snap, -ry * 0.4], [snap + 0.45, 0, "out"]],
    o: [[land - 0.5, 0], [land - 0.35, 1, "lin"]],
  });
  if (!i) K(el, { x: [[22.2, toX], [22.7, 305, "back"]], y: [[22.2, 424], [22.7, 810, "back"]], z: [[22.2, 30], [22.7, 560, "back"]], ry: [[22.2, 0], [22.8, 9, "out"], [23.5, -4]] });
  F(el, { y: (t) => Math.sin(t * 2.2 + i) * 7 * (i ? Math.max(0, Math.min(1, (21 - t) * 3)) : 1) });
});
K("#s4 .lane", { o: [[21.2, 0], [21.5, 1, "lin"]], s: [[21.2, 0.9], [21.6, 1, "out"]] });
K("#s4 .rest", { o: [[22.2, 1], [22.6, 0.22, "lin"], [23.5, 0.22], [23.8, 0, "lin"]], blur: [[22.2, 0], [22.6, 7, "lin"]], z: [[18, -60], [22.2, -60], [22.7, -260, "out"], [23.95, -700, "in"]] });
K("#s4 .mine", { z: [[23.45, 0], [23.98, 1100, "in"]], o: [[23.7, 1], [23.95, 0, "lin"]] });

/* ---------- 5 · talk: the insight turns into a task ---------- */
title("t2", L.titles[1], 24);
scene("s5", 25.4, 30, phone("p2", `<div class="view pres"><div class="head">${bar("44%", 38, "background:#a9bcd6")}</div><div class="prog" style="--p:.45"><i></i></div>
    <div class="slide"><span class="pill">${emo("idea", "font-size:62px")}${bar("190px", 28, "background:#a5cdec")}</span><div class="who2">${av(0)}</div></div>
    <div class="quote ghost" id="qt"><span>${L.insight}</span></div><div class="btn sec mk ghost" id="mk">🎯 ${L.create}</div>
    <div class="foot">${bar("170px", 60)}${bar("210px", 76, "background:#0a1a44")}</div></div>`));
K("#p2", {
  y: [[25.4, 1700], [26.2, 0, "out"], [29.35, 0], [29.95, 1900, "in"]], z: [[25.4, -700], [26.2, -130, "out"]], rx: [[25.4, 60], [26.35, 12, "out"], [29.3, 9]],
  ry: [[25.4, 50], [26.35, 17, "out"], [27.2, 14], [28.6, -11], [29.4, -13]], rz: [[25.4, -12], [26.35, -2, "out"], [28.6, 2]],
});
K("#p2 .dim", { o: [[25.9, 0], [26.3, 0.3, "lin"], [27.3, 0.3], [27.6, 0.55, "lin"]] });
const lq = lift("#qt", 25.8, 30), lmk = lift("#mk", 27.2, 28.2);
[lq, lmk].forEach((el) => el.classList.remove("ghost"));
K(lq, {
  z: [[25.85, 420], [26.45, 270, "back"], [27.2, 270], [27.5, 110], [28.05, 110], [28.3, 540, "out"], [28.5, 560], [28.85, 330]], x: [[27.6, 0], [28.3, 90], [28.85, 60]], s: [[25.85, 0.5], [26.45, 1.12, "back"]], o: [[25.85, 0], [26, 1, "lin"]],
  ry: [[25.85, -30], [26.5, -12, "out"], [27.2, -14], [27.6, 8], [28.05, 10], [28.7, 180, "io"]], rx: [[25.85, -10], [26.5, -8, "out"], [28.05, -8], [28.7, 0]],
  y: [[25.85, 120], [27.2, 120], [27.5, SQ ? -190 : 20, "out"], [28.05, SQ ? -190 : 20], [28.7, 60, "out"], [29.45, 60], [29.92, -2600, "in"]],
});
F(lq, { y: (t) => Math.sin(t * 2.1) * 9 });
// the back of the quote card is the new task: the insight literally turns into it
lq.insertAdjacentHTML("beforeend", `<div class="abs" id="back" style="inset:0;transform:rotateY(180deg) translateZ(26px);backface-visibility:hidden;display:grid;place-content:center;gap:16px;border-radius:58px;background:#0a1a44;color:#fff;font-weight:800;font-size:72px"><div style="font-size:120px;line-height:1">🎯</div>${L.taskBack}</div>`);
K(lmk, { z: [[27.2, 0], [27.55, 340, "back"]], s: [[27.2, 0.7], [27.55, 1.4, "back"], ...press(1.4, 27.75), [28.15, 1.8, "in"]], y: [[27.2, 0], [27.55, SQ ? -170 : 90, "out"]], ry: [[27.2, 0], [27.6, 9, "out"]], rx: [[27.2, 0], [27.6, -10, "out"]], o: [[27.2, 0], [27.35, 1, "lin"], [27.92, 1], [28.15, 0, "lin"]] });
tap(27.75, D === 1 ? 12 : 88, 62, 0, lmk);

/* ---------- 6 · improve: the task gets done ---------- */
title("t3", L.titles[2], 30);
const task = (id, html, who, done) => `<div class="task" ${id ? `id="${id}"` : ""} style="--d:${done ? 1 : 0}"><span class="ck"><svg viewBox="0 0 24 24" width="50" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div style="flex:1">${html}</div>${av(who)}</div>`;
scene("s6", 31.4, 36, phone("p3", `<div class="view">${topbar}${bar("52%", 50, "background:#a9bcd6")}
  <div class="card prg" style="--p:.3333"><div><i></i></div></div>
  ${task("newtask", `<h4><span>${L.task}</span></h4>`, 2, false)}${task("", bar("78%", 28) + bar("46%", 22, "margin-top:20px"), 3, false)}${task("", bar("70%", 28, "background:#9bcbb8") + bar("40%", 22, "margin-top:20px;background:#b9ddd0"), 5, true)}${task("", bar("84%", 28) + bar("52%", 22, "margin-top:20px"), 1, false)}${nav}</div>`));
K("#p3", { y: [[31.4, 1700], [32.15, 0, "out"], [35.3, 0], [35.9, 1900, "in"]], z: [[31.4, -700], [32.15, -110, "out"]], rx: [[31.4, 60], [32.3, 12, "out"], [35.2, 9]], ry: [[31.4, -50], [32.3, -16, "out"], [33.4, -14], [35.2, 13]], rz: [[31.4, 12], [32.3, 2, "out"], [35.2, -2]] });
K("#p3 .dim", { o: [[32.1, 0], [32.5, 0.45, "lin"]] });
const ltask = lift("#newtask", 31.95, 36);
K(ltask, { z: [[32, 1200], [32.5, 200, "out"], [33.1, 280, "io"]], s: [[32, 1], [32.5, 1.06, "out"], [33.1, 1.14], ...press(1.14, 33.5)], y: [[32, -900], [32.5, 90, "out"]], rx: [[32, 70], [32.7, -9, "back"]], ry: [[32, 0], [32.8, 13, "out"], [33.4, 14], [35.2, -9]], o: [[32, 0], [32.1, 1, "lin"]], "--d": [[33.5, 0], [33.95, 1, "io"]] });
F(ltask, { y: (t) => Math.sin(t * 2.1) * 9 });
K("#p3 .prg", { "--p": [[33.6, 0.3333], [34.2, 0.6667, "back"]] });
tap(33.5, D === 1 ? 90 : 10, 50, 0, ltask);

/* ---------- 7 · call to action ---------- */
const ORBIT = ["happy", "idea", "party", "rocket", "strong"];
scene("s7", 35.9, 40.1, `<div class="stage"><div class="p3 abs" style="inset:0">
  ${[0, 1].map(() => `<div class="ring" style="left:370px;top:400px;width:340px;height:340px"></div>`).join("")}
  ${ORBIT.map((k) => `<div class="abs orb" style="left:481px;top:500px;font-size:117px">${emo(k)}</div>`).join("")}
  ${mark("m2", 340, 370, 400, 9)}</div></div><div class="stage"><div class="p3 abs" style="inset:0">
  <div class="word" id="w2" style="top:785px;font-size:150px">Mirror</div>
  <div class="big" id="end" style="top:1015px;font-size:104px">${L.end[0]}<br><span class="hl">${L.end[1]}</span></div>
  <div class="url" id="goog" style="top:1600px;font-size:46px;color:#b9def9;direction:${L.dir}">${L.google}</div></div></div><div class="stage"><div class="cta" id="cta">${L.cta}</div></div>`);
K("#m2", { s: [[35.95, 0], [36.4, 1, "back"]], ry: [[35.95, -260], [37, -14, "out"], [40, 16, "io"]], rx: [[35.95, 40], [37, 8, "out"]], z: [[35.95, 0], [36.5, 170, "out"]] });
F("#m2", { y: (t) => Math.sin(t * 2) * 9 });
K("#s7 .ring", { s: [[36.05, 1], [37.4, 5, "out"]], o: [[36, 0], [36.05, 0.8], [37.3, 0, "lin"]] }, { stagger: 0.18 });
K("#w2", { o: [[36.2, 0], [36.4, 1, "lin"]], y: [[36.2, 50], [36.7, 0, "back"]] });
K("#end", { o: [[36.45, 0], [36.7, 1, "lin"]], y: [[36.45, 60], [37, 0, "back"]] });
K("#cta", { o: [[37, 0], [37.15, 1, "lin"]], s: [[37, 0.5], [37.5, 1, "back"]], z: [[37, 0], [37.6, 130, "back"]], rx: [[37, -60], [37.6, 0, "out"]] });
F("#cta", { ry: (t) => Math.sin((t - 37) * 1.7) * 9, y: (t) => Math.sin(t * 2.2) * 8 });
K("#goog", { o: [[37.8, 0], [38.2, 1, "lin"]] });
$$("#s7 .orb").forEach((el, i) => {
  K(el, { o: [[36.05, 0], [36.3, 1, "lin"]], s: [[36.05, 0], [36.7, 1, "back"]] });
  const a = (t) => (i / ORBIT.length) * Math.PI * 2 + (t - 36) * 0.75, r = (t) => 400 * EASE.out(Math.min(1, Math.max(0, (t - 36) / 0.9)));
  F(el, { x: (t) => Math.cos(a(t)) * r(t), z: (t) => Math.sin(a(t)) * r(t) * 0.8, y: (t) => Math.sin(a(t)) * 125 + Math.sin(t * 2 + i) * 10 });
});

/* ---------- square: place each 1080x1920 scene inside 1080x1080 ---------- */
if (SQ) {
  const framing = { s1: [0.95, -300], s2: [0.84, -278], t1: [1, -420], s3: [0.76, 60], s4: [0.8, -230], t2: [1, -420], s5: [0.76, 60], t3: [1, -420], s6: [0.76, 60], s7: [0.74, -200] };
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
  for (let i = 0; i < 45; i++) { // specks moving towards the viewer
    const z = 1 - ((rand(i) + t * 0.05 + warp * 0.2) % 1), a = rand(i + 200) * 6.283, d = (120 + rand(i + 400) * 420) / (z + 0.12);
    dust.globalAlpha = (1 - z) * 0.4 * Math.min(1, z * 6);
    dust.fillStyle = "#a9dcff";
    dust.beginPath();
    dust.arc(540 + Math.cos(a) * d, 900 + Math.sin(a) * d * 1.4, 1.2 + (1 - z) * 4.5, 0, 7);
    dust.fill();
  }
});
const BURSTS = SQ
  ? [[33.55, 540 + D * 245, 510, 50, 0.55], [36.05, 540, 200, 100, 0.9]]
  : [[33.55, 540 + D * 330, 800, 50, 0.65], [36.05, 540, 590, 100, 1.1]];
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
