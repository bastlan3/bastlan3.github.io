'use strict';

/* Background life. Ten characters wander through the sky and the sea at random,
 * and the rules below decide what happens when two of them meet. To add one:
 * give it a drawing, a birth and a move, then as many rules as you like. */
const SealAmbient = (function () {
    const INK = '#14112b';
    const o = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
    const GRAVITY = 620;

    // Each drawing: [width, height, markup]. Colours in {a} and {b} vary per visit.
    const ART = {
        cloud: [150, 74, `<path d="M28 62C4 62 6 36 28 38 28 14 62 8 72 26 90 10 122 20 118 42c22-2 22 20 4 20z" fill="#fffaf0" ${o}/>`],
        storm: [170, 150, `<g class="rain" stroke="#6fb3d9" stroke-width="4" stroke-linecap="round"><path d="M40 78l-8 20M66 78l-8 20M92 78l-8 20M118 78l-8 20M52 108l-8 20M78 108l-8 20M104 108l-8 20"/></g><path d="M30 72C2 72 6 40 32 42 32 14 72 6 82 28 104 8 138 22 134 48c26-2 26 24 4 24z" fill="#5d5a78" ${o}/><path class="bolt" d="M86 70L66 104h18l-12 40 40-54H92l12-20z" fill="#ffd84a" ${o}/>`],
        gust: [260, 90, `<g fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"><path d="M6 30h170c34 0 30-28 8-22"/><path d="M50 50h180c34 0 28 30 4 24"/><path d="M20 70h110"/></g>`],
        gull: [74, 46, `<path class="wing" d="M36 24C24 2 8 4 2 12c14-2 20 6 26 16z" fill="#dfe6ee" ${o}/><path d="M12 28c14-12 36-10 46-4 8 4 6 14-6 16-16 4-34 0-40-12z" fill="#fff" ${o}/><path d="M60 27l13 4-13 4z" fill="#ffb52e" ${o}/><circle cx="52" cy="27" r="3" fill="${INK}"/><path class="wing" d="M34 26C32 0 48-2 56 4c-12 4-12 14-10 24z" fill="#fff" ${o}/>`],
        fish: [56, 32, `<path d="M16 16L2 4v24z" fill="{b}" ${o}/><path d="M12 16C22 0 44 0 54 16 44 32 22 32 12 16z" fill="{a}" ${o}/><circle cx="43" cy="13" r="3" fill="${INK}"/>`],
        boat: [130, 128, `<path d="M64 6v84" ${o}/><path d="M70 12c34 18 44 44 46 68H70z" fill="{a}" ${o}/><path d="M58 22C40 40 28 60 24 80h34z" fill="#fff4dc" ${o}/><path d="M8 90h114c-6 24-18 34-32 34H38C22 124 12 112 8 90z" fill="{b}" ${o}/>`],
        whale: [190, 100, `<path d="M168 40c-4-18-14-26-22-26 0 12 6 18 14 24-2 14-14 22-26 22" fill="#35626f" ${o}/><path d="M8 70C8 30 50 18 88 24c34 6 48 34 74 30-6 34-40 44-84 44C34 98 8 92 8 70z" fill="#35626f" ${o}/><path d="M12 78c24 12 66 12 92 4-10 14-60 20-80 10z" fill="#ffe3b0" ${o}/><circle cx="42" cy="58" r="5" fill="${INK}"/>`],
        balloon: [92, 132, `<path d="M32 82l6 24M60 82l-6 24" ${o}/><path d="M46 4c-26 0-42 18-42 40 0 20 18 30 28 40h28c10-10 28-20 28-40C88 22 72 4 46 4z" fill="{a}" ${o}/><path d="M46 4c-14 12-18 60-8 80h16c10-20 6-68-8-80z" fill="{b}" ${o}/><rect x="33" y="104" width="26" height="22" rx="4" fill="#8a5a4a" ${o}/>`],
        ball: [48, 48, `<circle cx="24" cy="24" r="21" fill="#fff4dc" ${o}/><path d="M24 3c-14 10-14 32 0 42-28-2-28-40 0-42z" fill="{a}" ${o}/><path d="M24 3c14 10 14 32 0 42 28-2 28-40 0-42z" fill="{b}" ${o}/>`],
        ufo: [130, 62, `<path d="M38 28C38-6 92-6 92 28z" fill="#a9e6da" ${o}/><circle cx="65" cy="20" r="8" fill="#7bbf5a" ${o}/><ellipse cx="65" cy="38" rx="61" ry="20" fill="#8c86a8" ${o}/><g fill="#ffd84a"><circle cx="28" cy="40" r="5"/><circle cx="65" cy="47" r="5"/><circle cx="102" cy="40" r="5"/></g>`]
    };
    const KINDS = Object.keys(ART);
    const COLOURS = ['#ee4327', '#ffb52e', '#2f8f8a', '#d9659a', '#4a6fc4', '#8b5fb0'];
    const FLOATS = ['boat', 'ball', 'fish', 'whale'];

    function create(scene, sea, options) {
        const random = (options && options.random) || Math.random;
        const layer = document.createElement('div');
        layer.className = 'ambient';
        layer.setAttribute('aria-hidden', 'true');
        scene.prepend(layer);

        let actors = [];
        let met = new Set();          // pairs that have already had their moment
        let nextBirth = 1.2;
        let serial = 0;
        let frame = 0;
        let last = 0;
        let on = false;
        let inView = true;
        let width = 0, water = 0, scale = 1;
        const happened = [];          // recent meetings, for tests and the curious

        function between(a, b) { return a + random() * (b - a); }
        function pick(list) { return list[Math.floor(random() * list.length)]; }

        function measure() {
            width = scene.clientWidth;
            scale = width < 700 ? 0.68 : 1;
            water = sea.offsetTop + 92;
        }
        function find(kind) { return actors.find(function (a) { return a.kind === kind && !a.gone; }); }

        /* --- births --- */

        function spawn(kind, given) {
            const [w, h, markup] = ART[kind];
            const el = document.createElement('div');
            const a = pick(COLOURS);
            const b = pick(COLOURS.filter(function (c) { return c !== a; }));
            el.className = `actor actor-${kind}`;
            el.style.width = `${w * scale}px`;
            el.innerHTML = `<svg viewBox="-3 -3 ${w + 6} ${h + 6}">${markup.replaceAll('{a}', a).replaceAll('{b}', b)}</svg>`;
            const dir = random() < 0.5 ? -1 : 1;
            const low = random() < 0.55;       // half of the flyers keep close to the water
            const actor = {
                id: ++serial, kind: kind, el: el, w: w * scale, h: h * scale, dir: dir, age: 0, tilt: 0,
                x: dir > 0 ? -w * scale : width + w * scale,
                y: low ? water - between(90, 190) * scale - h * scale / 3 : between(70, Math.max(120, water * 0.45)),
                vx: 0, vy: 0, push: 0,
                lift: 0, liftV: 0, spin: 0     // what being thrown in the air adds on top
            };
            ({
                cloud: function () { actor.vx = between(14, 34); },
                storm: function () { actor.vx = between(22, 40); actor.x = between(0.15, 0.85) * width; actor.dir = 1; actor.bolt = 2; el.style.opacity = 0; },
                gust: function () { actor.vx = between(420, 560); },
                gull: function () { actor.vx = between(80, 130); actor.base = actor.y; },
                fish: function () { actor.x = between(0.12, 0.88) * width; actor.y = water + 30; actor.vx = between(60, 120); actor.vy = -between(380, 520); actor.leaps = 4; },
                boat: function () { actor.vx = between(32, 56); actor.y = water - actor.h * 0.4; },
                whale: function () { actor.x = between(0.2, 0.8) * width; actor.y = water + actor.h; actor.vx = between(12, 24); },
                balloon: function () { actor.vx = between(20, 36); actor.base = actor.y; },
                ball: function () { actor.vx = between(60, 100); actor.y = water - 170 * scale; },
                ufo: function () { actor.vx = 170; actor.y = between(70, 130); actor.base = actor.y; }
            })[kind]();
            Object.assign(actor, given);
            layer.append(el);
            actors.push(actor);
            draw(actor);
            return actor;
        }

        function remove(actor) {
            if (actor.gone) return;
            actor.gone = true;
            actors.forEach(function (x) { if (x.holder === actor) x.holder = null; if (x.target === actor) x.target = null; });
            actor.el.remove();
        }

        /* --- small effects --- */

        function effect(className, x, y, life) {
            const el = document.createElement('div');
            el.className = `effect ${className}`;
            el.style.transform = `translate(${x}px, ${y}px)`;
            layer.append(el);
            setTimeout(function () { el.remove(); }, life);
            return el;
        }
        function drops(x, y, count, power) {
            for (let i = 0; i < count; i += 1) {
                const el = effect('ambient-drop', x, y, 900);
                const side = (i - (count - 1) / 2) * 9;
                el.animate([
                    { transform: `translate(${x}px, ${y}px)`, opacity: 1 },
                    { transform: `translate(${x + side}px, ${y - power * between(0.6, 1)}px)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
                    { transform: `translate(${x + side * 1.7}px, ${y + 20}px)`, opacity: 0 }
                ], { duration: 850, easing: 'ease-out', fill: 'forwards' });
            }
        }
        function toss(actor, speed) { actor.liftV = -speed; actor.lift = Math.min(actor.lift, -1); actor.spin = 0; }
        function zap(actor) { actor.el.classList.add('zapped'); actor.sinking = true; actor.vy = -60; }
        function release(ufo) {
            if (ufo.target) { ufo.target.beamed = false; if (FLOATS.includes(ufo.target.kind)) toss(ufo.target, 0); else ufo.target.base = ufo.target.y; }
            ufo.target = null;
            ufo.el.classList.remove('beaming');
        }

        /* --- how each one moves --- */

        const MOVE = {
            cloud: straight,
            gust: straight,
            balloon: function (a, dt) { straight(a, dt); a.y = a.base + Math.sin(a.age * 0.8) * 12; a.tilt = Math.sin(a.age * 1.1) * 4; },
            storm: function (a, dt) {
                a.x += (a.vx + a.push) * dt;
                a.el.style.opacity = Math.min(1, a.age, Math.max(0, 15 - a.age));
                a.bolt -= dt;
                if (a.bolt < 0) {
                    a.bolt = between(2, 4);
                    a.striking = 0.35;
                    a.el.classList.add('strike');
                    setTimeout(function () { a.el.classList.remove('strike'); }, 350);
                }
                a.striking = Math.max(0, (a.striking || 0) - dt);
                if (a.age > 15) {
                    remove(a);
                    if (document.body.dataset.sky !== 'night') { effect('rainbow', width / 2, water, 8000); happened.push('storm+sun'); }
                }
            },
            gull: function (a, dt) {
                if (a.holder) {                          // sitting on a mast
                    a.x = a.holder.x; a.y = a.holder.y + a.holder.lift - a.holder.h * 0.55; a.tilt = a.holder.tilt; a.dir = a.holder.dir;
                    a.rest -= dt;
                    if (a.rest < 0) { a.holder = null; a.base = a.y; a.el.classList.remove('resting'); }
                    return;
                }
                a.el.classList.remove('resting');
                if (a.target && !a.target.gone && !a.target.beamed) {   // after a fish
                    const dx = a.target.x - a.x, dy = a.target.y - a.y, far = Math.hypot(dx, dy) || 1;
                    a.x += dx / far * 330 * dt; a.y += dy / far * 330 * dt;
                    a.dir = dx < 0 ? -1 : 1;
                    if (far < 26) {
                        a.target.holder = a; a.target = null; a.base = Math.max(80, water - 230 * scale);
                        happened.push('gull catches fish');
                    } else if (a.y > water - 10) { a.target = null; a.base = water - 120; }
                    return;
                }
                straight(a, dt);
                a.y += ((a.base + Math.sin(a.age * 2) * 14) - a.y) * Math.min(1, dt * 2.5);
                a.tilt = Math.sin(a.age * 2) * 5;
            },
            fish: function (a, dt) {
                if (a.holder) { a.x = a.holder.x; a.y = a.holder.y + 30 * scale; a.tilt = 75; a.dir = a.holder.dir; if (a.holder.gone) remove(a); return; }
                if (a.wait > 0) { a.wait -= dt; return; }
                a.x += (a.vx * a.dir + a.push) * dt; a.y += a.vy * dt; a.vy += GRAVITY * dt;
                a.tilt = Math.atan2(a.vy, a.vx * 2) * 57;
                if (a.y > water + 32 && a.vy > 0) {
                    a.leaps -= 1; a.wait = between(0.4, 1.4); a.vy = -between(380, 520);
                    if (a.leaps < 1 || a.x < -60 || a.x > width + 60) remove(a);
                }
            },
            boat: function (a, dt) { straight(a, dt); a.y = water - a.h * 0.4 + Math.sin(a.age * 1.6) * 5; a.tilt = Math.sin(a.age * 1.3) * (find('storm') ? 13 : 4); },
            whale: function (a, dt) {
                a.x += a.vx * a.dir * dt;
                const up = Math.min(1, a.age / 2.5, Math.max(0, (12 - a.age) / 2.5));
                a.y = water + a.h * (1 - up) - a.h * 0.16 + Math.sin(a.age * 1.4) * 4;
                a.spouting = a.age > 3 && a.age % 3.2 < 1.1;
                if (a.spouting && !a.wasSpouting) { drops(a.x - a.dir * -a.w * 0.12, a.y - a.h * 0.4, 13, 170 * scale); }
                a.wasSpouting = a.spouting;
                if (a.age > 12) remove(a);
            },
            ball: function (a, dt) {
                a.x += (a.vx * a.dir + a.push) * dt; a.y += a.vy * dt; a.vy += GRAVITY * dt; a.tilt += a.vx * a.dir * dt * 1.5;
                if (a.y > water - 6 && a.vy > 0) { a.y = water - 6; a.vy = -between(270, 380); drops(a.x, water, 5, 40); }
                leave(a);
            },
            ufo: function (a, dt) {
                a.tilt = Math.sin(a.age * 5) * 4;
                if (a.leaving) { a.y -= 420 * dt; a.x += a.dir * 260 * dt; if (a.y < -90) { remove(a); } return; }
                if (a.target && a.target.gone) release(a);
                if (!a.target) {
                    a.target = actors.filter(function (x) { return !x.gone && !x.holder && !x.sinking && x.x > 40 && x.x < width - 40 && ['fish', 'ball', 'boat', 'gull', 'whale', 'balloon'].includes(x.kind); })
                        .sort(function (p, q) { return Math.abs(p.x - a.x) - Math.abs(q.x - a.x); })[0] || null;
                }
                const goal = a.target ? a.target.x : width / 2 + Math.sin(a.age * 0.7) * width * 0.3;
                a.x += Math.max(-230, Math.min(230, (goal - a.x) * 3)) * dt;
                a.y += (a.base + Math.sin(a.age * 1.7) * 8 - a.y) * Math.min(1, dt * 3);
                if (a.target && Math.abs(goal - a.x) < 48 && a.age > 1.5) {
                    const t = a.target;
                    if (!t.beamed) { t.beamed = true; t.size = 1; a.el.classList.add('beaming'); t.y += t.lift; t.lift = t.liftV = 0; }
                    t.x += (a.x - t.x) * Math.min(1, dt * 6);
                    t.y -= 150 * dt; t.tilt += 130 * dt;
                    if (t.y < a.y + 110) t.size = Math.max(0.1, (t.y - a.y) / 110);
                    if (t.y < a.y + 16) { happened.push(`ufo takes ${t.kind}`); remove(t); release(a); a.leaving = true; }
                }
                if (a.age > 16) { release(a); a.leaving = true; }
            }
        };
        function leave(a) { if (a.x < -a.w * 1.5 || a.x > width + a.w * 1.5) remove(a); }
        function straight(a, dt) { a.x += (a.vx * a.dir + a.push) * dt; leave(a); }

        /* --- what happens when two meet --- */

        // [first, second, how close counts, what happens]. Returning false means "not yet".
        const RULES = [
            ['gull', 'fish', 260, function (g, f) { if (g.holder || g.target || f.y > water - 40) return false; g.target = f; }],
            ['gull', 'boat', 170, function (g, b) { if (g.target || b.lift) return false; g.holder = b; g.rest = between(5, 10); g.el.classList.add('resting'); }],
            ['gull', 'balloon', 80, function (g, b) { g.dir *= -1; toss(b, 90); }],
            ['gull', 'ball', 60, function (g, b) { b.vy = -330; b.dir = g.dir; toss(g, 120); }],
            ['whale', 'boat', 120, function (w, b) { if (!w.spouting) return false; toss(b, 430); }],
            ['whale', 'ball', 110, function (w, b) { if (!w.spouting) return false; b.vy = -620; }],
            ['whale', 'gull', 200, function (w, g) { if (!w.spouting || g.holder) return false; toss(g, 330); }],
            ['whale', 'fish', 120, function (w, f) { f.vy = -560; f.leaps += 2; }],
            ['whale', 'balloon', 130, function (w, b) { if (!w.spouting) return false; toss(b, 260); }],
            ['storm', 'balloon', 150, function (s, b) { if (!s.striking) return false; zap(b); }],
            ['storm', 'ufo', 190, function (s, u) { if (!s.striking) return false; release(u); u.el.classList.add('zapped'); u.leaving = true; }],
            ['storm', 'gull', 130, function (s, g) { if (g.holder) return false; g.vx *= 1.9; g.dir = g.x < s.x ? -1 : 1; }],
            ['storm', 'cloud', 170, function (s, c) { s.age = Math.min(s.age, 5); s.size = Math.min(1.5, (s.size || 1) + 0.3); remove(c); }],
            ['ball', 'boat', 70, function (b, s) { b.dir *= -1; b.vy = -400; s.spin = 0; toss(s, 90); }],
            ['ball', 'fish', 54, function (b, f) { b.vy = -470; b.dir = f.dir; f.vy = 80; }],
            ['ball', 'balloon', 70, function (b, a) { b.vy = 120; toss(a, 140); }],
            ['ufo', 'cloud', 110, function (u, c) { c.push = u.x < c.x ? 130 : -130; }],
            ['balloon', 'cloud', 90, function (b) { b.el.classList.add('foggy'); setTimeout(function () { b.el.classList.remove('foggy'); }, 2500); }],
            ['boat', 'fish', 80, function (b, f) { f.dir = b.dir; f.leaps += 1; f.vx = Math.max(f.vx, b.vx + 30); }]
        ];

        function meet(dt) {
            RULES.forEach(function (rule) {
                const a = find(rule[0]), b = find(rule[1]);
                if (!a || !b || a.beamed || b.beamed || a.sinking || b.sinking || b.holder === a) return;
                const key = `${a.id}:${b.id}`;
                if (met.has(key)) return;
                if (Math.hypot(a.x - b.x, (a.y + a.lift) - (b.y + b.lift)) > rule[2] * scale) return;
                if (rule[3](a, b) === false) return;
                met.add(key);
                happened.push(`${a.kind}+${b.kind}`);
            });

            // A gust carries along everything light enough that it passes over.
            const gust = find('gust');
            actors.forEach(function (a) {
                if (gust && a !== gust && Math.abs(a.x - gust.x) < gust.w * 0.6) {
                    const weight = { cloud: 150, storm: 90, balloon: 190, boat: 130, ball: 230, gull: 110, fish: 60 }[a.kind];
                    if (weight) {
                        if (!met.has(`${gust.id}:${a.id}`)) { met.add(`${gust.id}:${a.id}`); happened.push(`gust+${a.kind}`); }
                        a.push = gust.dir * weight;
                    }
                }
                a.push *= Math.pow(0.45, dt);
            });

            // The visitor's own seals head the ball back up.
            const ball = find('ball');
            if (ball && ball.vy > 0 && !ball.beamed && ball.y > water - 46 * scale) {
                sea.querySelectorAll('.sea-seal:not(.leaving)').forEach(function (seal) {
                    if (ball.vy > 0 && Math.abs(seal.offsetLeft + seal.offsetWidth / 2 - ball.x) < 44 * scale) {
                        ball.vy = -between(430, 560);
                        happened.push('seal+ball');
                        seal.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-34%)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
                    }
                });
            }
        }

        /* --- the loop --- */

        function step(dt) {
            nextBirth -= dt;
            if (nextBirth < 0) {
                nextBirth = between(2.5, 7);
                const absent = KINDS.filter(function (k) { return !find(k); });
                if (KINDS.length - absent.length < (scale < 1 ? 4 : 6)) spawn(pick(absent));
            }
            actors.slice().forEach(function (a) {
                if (a.gone) return;
                a.age += dt;
                if (a.sinking) {
                    a.vy += GRAVITY * 0.6 * dt; a.y += a.vy * dt; a.tilt += 60 * dt;
                    if (a.y > water + a.h) { drops(a.x, water, 9, 90); remove(a); }
                } else if (!a.beamed) {
                    MOVE[a.kind](a, dt);
                    if (a.lift < 0 || a.liftV < 0) {
                        a.liftV += GRAVITY * dt; a.lift += a.liftV * dt; a.spin = a.lift * 0.09 * a.dir;
                        if (a.lift >= 0) { a.lift = a.liftV = a.spin = 0; if (a.kind === 'boat') drops(a.x, water, 9, 70); }
                    }
                }
            });
            meet(dt);
            actors = actors.filter(function (a) { return !a.gone; });
            actors.forEach(draw);
            if (happened.length > 200) happened.splice(0, 100);
            if (!actors.length) met = new Set();
        }

        function draw(a) {
            const flip = ['gull', 'fish', 'boat', 'gust'].includes(a.kind) ? a.dir : a.kind === 'whale' ? -a.dir : 1;
            const size = a.size || 1;
            a.el.style.transform = `translate(${(a.x - a.w / 2).toFixed(1)}px, ${(a.y + a.lift - a.h / 2).toFixed(1)}px) rotate(${(a.tilt * (flip < 0 ? -1 : 1) + a.spin).toFixed(1)}deg) scale(${flip * size}, ${size})`;
        }

        function tick(now) {
            frame = requestAnimationFrame(tick);
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (dt > 0) step(dt);
        }
        // Nothing runs while paused, in a hidden tab, or scrolled out of sight.
        function update() {
            const run = on && inView && !document.hidden;
            if (run && !frame) { measure(); last = performance.now(); frame = requestAnimationFrame(tick); }
            if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
        }
        document.addEventListener('visibilitychange', update);
        window.addEventListener('resize', measure);
        new IntersectionObserver(function (entries) { inView = entries[entries.length - 1].isIntersecting; update(); }).observe(scene);
        measure();

        return {
            setOn: function (value) {
                on = value;
                if (!on) { actors.forEach(remove); actors = []; layer.replaceChildren(); }
                update();
            },
            spawn: spawn, step: step, happened: happened, measure: measure,
            actors: function () { return actors; },
            clear: function () { actors.forEach(remove); actors = []; met = new Set(); happened.length = 0; nextBirth = 1e9; },
            view: function () { return { width: width, water: water }; }
        };
    }

    return { create: create, KINDS: KINDS };
})();
