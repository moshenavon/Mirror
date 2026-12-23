/* Tiny deterministic timeline: every frame is a pure function of t (seconds). */
/* eslint-disable @typescript-eslint/no-unused-vars -- shared with film.js as page globals */
const EASE = {
  lin: (p) => p,
  in: (p) => p * p * p,
  out: (p) => 1 - (1 - p) ** 3,
  io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  expo: (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p)),
  expoIn: (p) => (p <= 0 ? 0 : 2 ** (10 * p - 10)),
  back: (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2,
  spring: (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(9.5 * p)),
};
const tracks = new Map(); // element -> { prop: keyframes }
const floats = new Map(); // element -> { prop: fn(t) }
const hooks = [];
const lifts = [];
const $$ = (sel) => (typeof sel === "string" ? [...document.querySelectorAll(sel)] : Array.isArray(sel) ? sel : [sel]);

/** K(".card", { y: [[1, 80], [1.6, 0, "back"]] }, { stagger: 0.1 }) – keyframes per property. */
function K(sel, props, { stagger = 0 } = {}) {
  const els = $$(sel);
  if (!els.length) throw new Error("no element for " + sel);
  els.forEach((el, i) => {
    const own = tracks.get(el) ?? tracks.set(el, {}).get(el);
    for (const [prop, keys] of Object.entries(props)) {
      const shifted = keys.map(([t, v, e]) => [t + i * stagger, v, e]);
      own[prop] = (own[prop] ?? []).concat(shifted).sort((a, b) => a[0] - b[0]);
    }
  });
}
/** Continuous motion added on top of the keyframes. */
function F(sel, props) {
  $$(sel).forEach((el, i) => {
    const own = floats.get(el) ?? floats.set(el, {}).get(el);
    for (const [prop, fn] of Object.entries(props)) own[prop] = (t) => fn(t, i);
    if (!tracks.has(el)) tracks.set(el, {});
  });
}
const onFrame = (fn) => hooks.push(fn);

function valueAt(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, ease = "io"] = keys[i];
    if (t < t1) {
      const [t0, v0] = keys[i - 1];
      return v0 + (v1 - v0) * EASE[ease]((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

const TRANSFORM = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
function apply(el, t) {
  const v = {};
  const own = tracks.get(el);
  for (const p in own) v[p] = valueAt(own[p], t);
  const add = floats.get(el);
  if (add) for (const p in add) v[p] = (v[p] ?? TRANSFORM[p] ?? 0) + add[p](t);
  el._v = v;
  const g = (p) => v[p] ?? TRANSFORM[p];
  if (Object.keys(v).some((p) => p in TRANSFORM)) {
    el.style.transform =
      `translate3d(${g("x")}px,${g("y")}px,${g("z")}px) rotateX(${g("rx")}deg) rotateY(${g("ry")}deg) rotateZ(${g("rz")}deg) scale(${g("s")})`;
  }
  if ("o" in v) {
    el.style.opacity = v.o;
    el.style.visibility = v.o <= 0.001 ? "hidden" : "";
  }
  if ("blur" in v) el.style.filter = v.blur > 0.05 ? `blur(${v.blur}px)` : "none";
  for (const p in v) if (p.startsWith("--")) el.style.setProperty(p, v[p]);
}

/**
 * Lift an element off its phone's flat screen: a clone floats in 3D above the glass,
 * the original leaves an empty slot, and a soft shadow falls on the screen.
 */
function lift(sel, from, to) {
  const src = document.querySelector(sel);
  const phone = src.closest(".phone");
  const screen = phone.querySelector(".screen");
  let x = 0, y = 0;
  for (let n = src; n !== screen; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  const box = `left:${x}px;top:${y}px;width:${src.offsetWidth}px;height:${src.offsetHeight}px;`;
  const el = src.cloneNode(true);
  el.removeAttribute("id");
  el.classList.add("lifted");
  el.style.cssText = `position:absolute;margin:0;${box}`;
  phone.querySelector(".lifts").append(el);
  // a few layers behind the clone give it real thickness when it turns
  const edges = [5, 10, 15, 20].map((z) => {
    const edge = document.createElement("div");
    edge.className = "edge";
    edge.style.cssText = `transform:translateZ(${-z}px);background:${z < 20 ? "#8fc6ec" : "#4d86b8"}`;
    el.append(edge);
    return edge;
  });
  const shadow = document.createElement("div");
  shadow.className = "lift-shadow";
  shadow.style.cssText = `${box}border-radius:${getComputedStyle(src).borderRadius}`;
  screen.append(shadow);
  lifts.push({ src, el, edges, shadow, from, to });
  return el;
}

const sections = [];
const lotties = [];
async function loadEmojis() {
  const cache = {};
  await Promise.all($$("[data-e]").map(async (box) => {
    const code = box.dataset.e;
    cache[code] ??= fetch(`/public/emoji/${code}.json`).then((r) => r.json());
    const data = structuredClone(await cache[code]);
    const anim = lottie.loadAnimation({ container: box, renderer: "svg", loop: true, autoplay: false, animationData: data });
    lotties.push({ box, anim, frames: code.startsWith("26a0") ? 1 : data.op - data.ip, // the warning sign spins edge-on: keep it still
      section: box.closest("section") });
  }));
}

function seek(t) {
  for (const s of sections) s.el.style.display = t >= s.from && t < s.to ? "" : "none";
  const visible = (el) => { const s = el.closest("section"); return !s || s.style.display !== "none"; };
  for (const el of tracks.keys()) if (visible(el)) apply(el, t);
  for (const l of lifts) {
    const on = t >= l.from && t < l.to;
    l.el.style.display = on ? "" : "none";
    l.src.style.visibility = on || (t >= l.to && l.src.dataset.gone !== undefined) ? "hidden" : "";
    const z = on ? Math.max(0, l.el._v?.z ?? 0) : 0;
    const v = l.el._v ?? {};
    // opacity below 1 flattens the clone, which would paint the edges over it
    for (const edge of l.edges) edge.style.display = (v.o ?? 1) > 0.999 && z > 4 ? "" : "none";
    l.shadow.style.opacity = Math.min(0.42, z / 260) * (v.o ?? 1);
    l.shadow.style.transform = `translate(${(v.x ?? 0) * 0.9}px,${(v.y ?? 0) * 0.9 + z * 0.3}px) scale(${1 + z / 2600})`;
  }
  for (const l of lotties) {
    if (l.section?.style.display === "none") continue;
    l.anim.goToAndStop((t * 60) % l.frames, true);
  }
  for (const fn of hooks) fn(t);
}
