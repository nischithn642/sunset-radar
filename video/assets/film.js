// The whole video as one timeline. Music is 120 beats a minute, so one beat is half a second and cuts land on beats.
const $ = (s) => document.querySelector(s), D = window.DATA, f = D.meta.funnel;
const el = (tag, cls, css, html = "") => { const e = document.createElement(tag); e.className = cls; e.style.cssText = css; e.innerHTML = html; return e; };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const mark = (s) => esc(s).replace(/lemon[-_ ]?squeezy/gi, "<em>$&</em>");
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Tunnel: four walls of real code lines from the scan.
const cam = $("#cam"), LEN = 6400; let n = 0;
const next = () => D.lines[n++ % D.lines.length];
for (const [turn, w] of [["translate3d(-3200px,-520px,0) translate3d(-790px,0,-2500px) rotateY(90deg)", 1040], ["translate3d(-3200px,-520px,0) translate3d(790px,0,-2500px) rotateY(-90deg)", 1040]]) {
  const wall = el("div", "wall", `width:${LEN}px;height:${w}px;transform:${turn}`);
  for (let row = 0; row < 5; row++) for (let x = -rnd() * 500; x < LEN - 300;) { const l = next(), cw = Math.max(l.code.length * 20.5 + 60, l.path.length * 15.8 + 60); wall.append(el("div", "card", `left:${x}px;top:${row * 212}px;width:${cw}px;height:158px`, `<i>${esc(l.path)}</i><b>${mark(l.code)}</b>`)); x += cw + 60 + rnd() * 160; }
  cam.append(wall);
}
for (const turn of ["translate3d(-760px,-3200px,0) translate3d(0,520px,-2500px) rotateX(90deg)", "translate3d(-760px,-3200px,0) translate3d(0,-520px,-2500px) rotateX(-90deg)"]) {
  const wall = el("div", "wall", `width:1520px;height:${LEN}px;transform:${turn}`);
  for (let y = 0; y < LEN - 200; y += 230) { const l = next(), cw = Math.max(l.code.length * 20.5 + 60, l.path.length * 15.8 + 60); wall.append(el("div", "card", `left:${Math.max(0, rnd() * (1520 - cw))}px;top:${y}px;width:${cw}px;height:158px`, `<i>${esc(l.path)}</i><b>${mark(l.code)}</b>`)); }
  cam.append(wall);
}

// Proof card: one real line. The other lines are drawn as plain bars, because only this one is quoted.
const file = $("#file"), rows = [[118, 420], [118, 610], [160, 0], [160, 520], [160, 690], [118, 60]];
file.append(el("div", "path", "", esc(`${D.top.repo} / ${D.top.path.split("/").slice(-2).join("/")}`)), Object.assign(el("div", "", "top:216px"), { id: "hit" }));
rows.forEach(([x, w], i) => { const y = 112 + i * 64, real = i === 2; file.append(el("div", "n", `top:${y + 3}px`, String(D.top.line - 2 + i)), real ? el("div", "real", `top:${y}px`, esc(D.top.code)) : el("div", "bar", `left:${x}px;top:${y + 8}px;width:${w}px`)); });

// 100 dots, one for each team, placed on the radar rings. Bigger dots have a higher score.
const ctx = $("#dots").getContext("2d"), HOR = -.62, dots = D.scores.map((s, i) => { let x, y, r, a, k = 0; do { r = .42 + rnd() * 1.42; a = (.05 + rnd() * .9) * Math.PI; x = Math.cos(a) * r; y = HOR + Math.sin(a) * r; k++; } while (k < 400 && (Math.abs(x) > 1.68 || y > .92 || (x / 1.08) ** 2 + ((y - .16) / .60) ** 2 < 1)); return { x, y, r, s: 5 + s / 14 }; });
const W = { ring: 0, a: 0, out: 0 };
const drawDots = () => { ctx.clearRect(0, 0, 1920, 1080); if (W.a <= 0) return;
  for (const d of dots) { const lit = Math.min(1, Math.max(0, (W.ring - d.r) * 5)); if (!lit) continue; const pop = 1 + 1.6 * Math.exp(-(W.ring - d.r) * 6), px = 960 + d.x * 540, py = 540 - d.y * 540, r = d.s * pop;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r * 5); g.addColorStop(0, `rgba(255,150,80,${.5 * lit * W.a})`); g.addColorStop(1, "rgba(255,120,60,0)"); ctx.fillStyle = g; ctx.fillRect(px - r * 5, py - r * 5, r * 10, r * 10);
    ctx.fillStyle = `rgba(255,${236 - 20 * (1 - lit)},205,${lit * W.a})`; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); } };

const sun = window.makeSun($("#sun"));
const main = gsap.timeline({ paused: true }), part = () => gsap.timeline({ defaults: { ease: "power3.out" } });
window.__timelines = window.__timelines || {}; window.__timelines["main"] = main;
let tl = part(); // helpers below always write into the current part
const show = (id, t, d = .7) => { tl.set(id, { opacity: 1 }, t); tl.fromTo(id, { filter: "blur(16px)", y: 26 }, { filter: "blur(0px)", y: 0, duration: d }, t); const L = $(id).querySelectorAll(".lit"); if (L.length) tl.fromTo(L, { "--p": 0 }, { "--p": 1, duration: d + .25, stagger: .16, ease: "power2.out" }, t); };
const hide = (id, t, to = {}) => tl.to(id, { opacity: 0, filter: "blur(14px)", y: -22, duration: .32, ease: "power2.in", ...to }, t - .32);
// The light is worked out from the time alone, never from the frame before. Several workers render the film at once,
// each taking every third frame, so anything that depends on the frame before would flicker.
const moves = [], S = (t, d, to, ease = "sine.inOut") => moves.push({ part: tl.to({}, { duration: d }, t), at: t, d, to, ease: gsap.parseEase(ease) });
const count = (sel, a, b, t, d, fmt = (v) => Math.round(v).toLocaleString("en-US").replace(",", "<u>,</u>"), ease = "expo.out") => { const o = { v: a }, e = $(sel); tl.to(o, { v: b, duration: d, ease, onUpdate: () => { e.innerHTML = fmt(o.v); } }, t); };

// 0 to 5 s. The sun goes down on the shutdown date.
Object.assign(sun, { x1: 0, y1: -.15, w1: .3, h1: .3, a1: 0, x2: 0, y2: -.62, w2: 1.2, h2: .3, a2: 0, dx: 0, dy: -.10, dr: .34, da: 0, hor: -.42, sea: 0, line: 0, ring: 0, ringA: 0, dim: 1 });
S(0, .6, { a1: .92, w1: 1.2, h1: .82, da: 1, sea: 1, line: .5 }, "expo.out");
S(.2, 4.5, { dy: -.80, y1: -.50 }, "sine.inOut"); S(.7, 2.0, { h1: .58, w1: 1.5, a1: .84 }); S(3.0, 1.9, { h1: .30, w1: 1.35, a1: .64 });
show("#a1", .35, .8); hide("#a1", 3.05); show("#a2", 3.0, .6); show("#a3", 3.12, .8); hide("#a2", 5.0); hide("#a3", 5.0);
main.add(tl, 0); tl = part(); // The next part is written from second 4 and starts one second later.
// 4 to 6 s. Dark. One radar pulse.
S(3.7, .8, { a1: .30, h1: .12, w1: 1.0, da: 0, line: .9 }); show("#b1", 4.05, .6);
S(4.4, 0, { ring: 0, hor: -.42 }); S(4.5, .2, { ringA: .9 }); S(4.5, 1.5, { ring: 2.4 }, "power1.in"); S(5.6, .4, { ringA: 0, line: 0, sea: 0, a1: 0 });
tl.to("#b1", { scale: 5.5, opacity: 0, filter: "blur(18px)", duration: .5, ease: "power3.in" }, 5.55);
// 6 to 10 s. Through the code.
S(5.94, 0, { x1: 0, y1: 0, w1: .2, h1: .2, a1: 0, x2: 0, y2: -1.1, w2: 1.6, h2: .5, a2: 0 });
S(5.95, .9, { a1: 1.0, w1: .95, h1: .72 }, "expo.out"); S(7.4, .5, { a1: .72, w1: .75, h1: .5 }); S(7.95, .35, { a1: 1.12, w1: 1.2, h1: .9 }, "power3.out"); S(8.4, .6, { a1: .75, w1: .8, h1: .55 }); S(8.95, .35, { a1: 1.0, w1: 1.0, h1: .75 }, "power3.out");
tl.to("#tunnel", { opacity: 1, duration: .35, ease: "none" }, 5.85); tl.to("#fog", { opacity: 1, duration: .5 }, 5.95);
tl.fromTo("#cam", { z: -900, rotationZ: -7 }, { z: 2700, rotationZ: 5, duration: 3.75, ease: "power1.in" }, 5.85); tl.to("#cam", { z: 4300, duration: .6, ease: "power2.in" }, 9.55);
show("#c1", 6.05, .6); hide("#c1", 7.5);
tl.set("#c2", { opacity: 1 }, 7.5); tl.fromTo("#c2", { filter: "blur(20px)", scale: .7 }, { filter: "blur(0px)", scale: 1, duration: .6, ease: "expo.out" }, 7.5);
count("#big", 0, f.candidates, 7.5, .75); show("#c3", 7.6, .5); hide("#c3", 8.75);
count("#big", f.candidates, f.read, 8.7, .55, undefined, "power4.inOut"); show("#c4", 8.85, .5); hide("#c4", 9.95);
count("#big", f.read, f.listed, 9.7, .6, undefined, "power4.inOut");
tl.to(["#tunnel", "#fog"], { opacity: 0, duration: .35, ease: "power1.in" }, 9.8);
// 10 to 12 s. The radar finds 100 teams.
tl.to("#c2", { y: -124, duration: .7, ease: "expo.out" }, 9.95);
S(9.75, .45, { a1: .0, w1: 1.6, h1: 1.2 }, "power2.in"); S(10.0, 0, { hor: HOR, dx: 0, dy: HOR - .02, dr: .14, ring: .1, y2: HOR, w2: 1.5, h2: .34, a2: 0 });
S(10.0, .5, { da: 1, sea: 1, line: .9, a2: .55 }, "expo.out"); S(10.0, .15, { ringA: 1 }); S(10.05, 1.35, { ring: 2.3 }, "power1.inOut");
tl.set(W, { a: 1, ring: .1 }, 10.0); tl.to(W, { ring: 2.4, duration: 1.4, ease: "power1.inOut" }, 10.05); show("#c5", 10.2, .7);
hide("#c2", 12.0, { y: -160 }); hide("#c5", 12.0); tl.to(W, { a: 0, duration: .3 }, 11.7); S(11.65, .4, { ringA: 0, da: 0, sea: 0, line: 0, a2: 0 });
// 12 to 15 s. Proof for one real team.
S(11.94, 0, { x1: 0, y1: .2, w1: .5, h1: .3, a1: 0, x2: 0, y2: -1.05, w2: 1.9, h2: .55, a2: 0 });
S(11.95, .6, { a1: .75, a2: .95, w1: 1.5, h1: .55 }, "expo.out"); S(12.8, 2.2, { a1: .35, y1: .55, a2: .85, h2: .42 }); show("#d1", 12.0, .6);
tl.to("#proof", { opacity: 1, duration: .3, ease: "none" }, 12.1); tl.fromTo("#pcard", { rotationX: 58, rotationY: -16, z: -900, y: 520 }, { rotationX: 9, rotationY: -7, z: 0, y: 0, duration: .95, ease: "expo.out" }, 12.1); tl.to("#pcard", { rotationY: 6, rotationX: 4, duration: 2.2, ease: "sine.inOut" }, 12.95);
tl.fromTo("#hit", { scaleX: 0 }, { scaleX: 1, duration: .45, ease: "expo.out" }, 13.55);
tl.fromTo("#cur", { x: 1560, y: 1010, opacity: 0, scale: 1 }, { x: 1130, y: 640, opacity: 1, duration: .75, ease: "power3.inOut" }, 12.75); tl.to("#cur", { scale: .8, duration: .09, ease: "none", yoyo: true, repeat: 1 }, 13.47); tl.to("#cur", { opacity: 0, x: 1190, y: 700, duration: .3 }, 14.1);
for (const [id, t] of [["#k1", 13.75], ["#k2", 14.0]]) tl.fromTo(id, { opacity: 0, y: 40, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: .45, ease: "expo.out" }, t);
hide("#d1", 15.05); tl.to("#pcard", { rotationX: -35, z: 500, y: -500, duration: .42, ease: "power3.in" }, 14.63); tl.to("#proof", { opacity: 0, duration: .22, ease: "power1.in" }, 14.83); hide("#k1", 15.0); hide("#k2", 15.05);
// 15 to 17.5 s. Every line checked.
S(14.94, 0, { x1: -1.0, y1: .1, w1: .5, h1: .3 }); S(14.95, .4, { a1: .7, a2: .35 }, "power2.out"); S(15.05, 1.35, { x1: .75, w1: .85, h1: .5, a1: .66 }, "power2.inOut"); S(16.4, .9, { x1: .2, w1: 1.9, h1: .6, a1: .62, a2: .7 });
tl.fromTo("#pillbox", { opacity: 0, scale: .82, filter: "blur(14px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .45, ease: "expo.out" }, 14.95); tl.fromTo("#pill", { width: 300 }, { width: 1260, duration: 1.3, ease: "power2.inOut" }, 15.1);
count("#pn", 0, 474, 15.1, 1.3, (v) => `${Math.round(v)}`, "power2.inOut"); show("#e1", 15.55, .7); tl.to("#pillbox", { opacity: 0, scale: 1.12, filter: "blur(16px)", duration: .32, ease: "power2.in" }, 17.18); hide("#e1", 17.5);
// 17.5 to 22.5 s. The site itself, then the guide on its back.
S(17.44, 0, { x1: .7, y1: -.3, w1: .6, h1: .5, a1: 0, x2: -1.2, y2: -1.1, w2: 1.4, h2: .6, a2: 0 }); S(17.45, .7, { a1: 1.0, w1: 1.25, h1: .95, a2: .6 }, "expo.out"); S(18.3, 1.7, { a1: .8, x1: .45, y1: .1 }); S(19.95, .5, { a1: 1.15, w1: 1.6, h1: 1.2 }, "power2.inOut"); S(20.5, 1.7, { a1: .78, w1: 1.2, h1: .8, x1: .8, y1: -.2 });
tl.to("#site", { opacity: 1, duration: .3, ease: "none" }, 17.45); tl.fromTo("#flip", { rotationY: -62, rotationX: 26, z: -1300, x: 700 }, { rotationY: -17, rotationX: 7, z: -60, x: 0, duration: 1.0, ease: "expo.out" }, 17.45); tl.to("#flip", { rotationY: -10, rotationX: 4, duration: 1.7, ease: "sine.inOut" }, 18.4);
tl.fromTo("#page", { y: 0 }, { y: -737.2, duration: .8, ease: "power3.inOut" }, 18.05); // The page opens on its first picture, then scrolls to the list.
show("#f1", 17.6, .65); hide("#f1", 20.1);
tl.fromTo("#cur", { x: 1500, y: 940, opacity: 0 }, { x: 1240, y: 337, opacity: 1, duration: .8, ease: "power3.inOut", immediateRender: false }, 18.1); tl.to("#cur", { scale: .8, duration: .09, ease: "none", yoyo: true, repeat: 1 }, 18.92); tl.to("#sector", { opacity: 1, duration: .12, ease: "none" }, 19.0); tl.to("#cur", { opacity: 0, x: 1310, y: 450, duration: .3 }, 19.6);
tl.to("#flip", { rotationY: 170, rotationX: 5, duration: .95, ease: "power3.inOut" }, 19.75); tl.to("#flip", { rotationY: 164, duration: 1.6, ease: "sine.inOut" }, 20.7); show("#f2", 20.3, .65);
hide("#f2", 22.05); tl.to("#flip", { z: -2400, rotationX: 40, x: -500, duration: .5, ease: "power3.in" }, 21.7); tl.to("#site", { opacity: 0, duration: .2, ease: "none" }, 22.0);
S(21.8, .6, { x1: 0, y1: -.95, w1: 1.9, h1: .7, a1: 1.0, x2: 0, y2: .1, w2: 1.3, h2: .5, a2: .22 }, "power2.inOut");
main.add(tl, 1); tl = part(); // Same again: written from second 22, starts one second later.
// 23 to 25.5 s. The same fixes as one file for a coding agent.
show("#g1", 22.0, .6); tl.fromTo("#ask", { opacity: 0, y: 120, scale: .94, filter: "blur(14px)" }, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: .6, ease: "expo.out" }, 22.1);
tl.fromTo("#doc", { y: -560, x: 420, rotation: 9, opacity: 0 }, { y: 0, x: 0, rotation: 0, opacity: 1, duration: .75, ease: "back.out(1.25)" }, 22.35);
{ const words = "Plan our move off Lemon Squeezy", o = { n: 0 }, say = $("#say"), caret = $("#caret"); tl.to(o, { n: words.length, duration: .7, ease: "none", onUpdate: () => { say.textContent = words.slice(0, Math.round(o.n)); caret.style.left = 56 + say.offsetWidth + "px"; } }, 22.95); }
tl.to("#go", { scale: .86, duration: .1, yoyo: true, repeat: 1, ease: "none" }, 24.05);
hide("#g1", 24.6); tl.to("#ask", { opacity: 0, scale: 1.1, filter: "blur(16px)", duration: .32, ease: "power2.in" }, 24.28);
main.add(tl, 1); tl = part(); // The last part is written from second 22 and starts three seconds later.
// 22.5 to 26 s. The light becomes the logo.
S(22.0, .42, { x1: 0, y1: 0, w1: 2.2, h1: 1.7, a1: 1.15, a2: 0 }, "power2.in"); S(22.42, 0, { hor: -.02, dx: 0, dy: .75, dr: .30, x2: 0, y2: 0, w2: 1.4, h2: .3, a2: 0 });
S(22.45, .5, { da: 1, sea: 1 }, "none"); S(22.45, 1.15, { w1: 1.25, h1: .42, a1: .66, y1: 0, dy: -.02 }, "expo.out"); S(22.6, .6, { line: 1.0 }); S(22.5, 0, { ring: .3 }); S(23.1, .2, { ringA: .75 }); S(23.1, 1.9, { ring: 2.6 }, "power1.out"); S(24.4, .8, { ringA: 0 });
show("#name", 22.95, .8); show("#url", 23.35, .7); tl.fromTo("#note", { opacity: 0 }, { opacity: 1, duration: .5 }, 23.7);
tl.to(["#name", "#url", "#note"], { opacity: 0, duration: .45, ease: "power1.in" }, 25.5); S(25.45, .5, { dim: 0 }, "power1.in"); tl.set({}, {}, 26); main.add(tl, 3);

const first = { ...sun }, tracks = {};
const lightAt = (k, t) => { let m; for (const x of tracks[k]) { if (x.t > t + 1e-6) break; m = x; } return !m ? first[k] : m.d ? m.from + (m.to - m.from) * m.ease(Math.min(1, Math.max(0, (t - m.t) / m.d))) : m.to; };
for (const m of moves.map((m) => ({ ...m, t: m.part.startTime() + m.at })).sort((a, b) => a.t - b.t)) for (const k in m.to) { const list = (tracks[k] ??= []); const from = lightAt(k, m.t); list.push({ t: m.t, d: m.d, ease: m.ease, from, to: m.to[k] }); }
for (let t = 0; t < main.duration(); t += 1 / 60) main.seek(t, true); main.seek(0, true); // Fix every start value now, for the same reason.
const draw = () => { for (const k in tracks) sun[k] = lightAt(k, main.time()); sun.draw(main.time()); drawDots(); }; main.eventCallback("onUpdate", draw); draw();
