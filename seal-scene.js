'use strict';

/* Everything drawn: the seals, the sea, the splash and the confetti, plus the
 * full pictures the page draws on request. */
const SealScene = (function () {
    const INK = '#14112b';
    const THIN = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
    const COATS = [
        ['#4f8f93', '#ffe3b0'], ['#35626f', '#a9d3c8'], ['#8a5a4a', '#ffcf9a'],
        ['#5b6b8c', '#dfe6ee'], ['#d9653b', '#ffd9a0'], ['#6f6a78', '#efe3d2']
    ];
    const HATS = ['', '', '', 'beret', 'party', 'sailor', ''];

    // Small repeatable random generator: the same seed always draws the same thing.
    function random(seed) {
        let a = seed >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function hat(kind) {
        if (kind === 'beret') {
            return `<path d="M32 27C28 12 78 4 88 20c4 8-8 12-24 11-14-1-28 2-32-4z" fill="#ee4327" stroke="${INK}" stroke-width="4"/>`
                + `<path d="M62 10l3-7" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
        }
        if (kind === 'party') {
            return `<path d="M44 24L62-10 77 24c-10 5-23 5-33 0z" fill="#ffb52e" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`
                + `<circle cx="62" cy="-10" r="5" fill="#ee4327" stroke="${INK}" stroke-width="3"/>`
                + `<circle cx="58" cy="10" r="3" fill="#ee4327"/><circle cx="67" cy="17" r="3" fill="#2f8f8a"/>`;
        }
        if (kind === 'sailor') {
            return `<path d="M38 24c-4-16 48-16 44 0-12 6-32 6-44 0z" fill="#fff" stroke="${INK}" stroke-width="4"/>`
                + `<path d="M39 22c12 5 30 5 42 0" stroke="#2b5fa8" stroke-width="5" fill="none"/>`;
        }
        if (kind === 'bobble') {
            return `<path d="M30 30C30-4 90-4 90 30z" fill="#2f8f8a" stroke="${INK}" stroke-width="4"/><rect x="26" y="24" width="68" height="12" rx="6" fill="#fff4dc" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="0" r="8" fill="#fff4dc" stroke="${INK}" stroke-width="4"/>`;
        }
        if (kind === 'tophat') {
            return `<path d="M42 24V-12h38v36" fill="#2b2540" stroke="${INK}" stroke-width="4"/><path d="M42 14h38" stroke="#ee4327" stroke-width="8"/><path d="M28 25h66" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
        }
        if (kind === 'afro') {
            return `<path d="M26 38C4 18 24-12 44-6 56-20 78-16 84-4c22-2 28 28 10 42C84 22 40 20 26 38z" fill="#6b2f1a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
        }
        if (kind === 'shades') {
            return `<path d="M26 42h30l-3 16c-8 8-20 6-24-2zM64 42h30l-3 14c-4 8-16 10-24 2zM56 45h8" fill="${INK}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M33 47l8-1M71 47l8-1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
        }
        if (kind === 'helmet') {
            return `<circle cx="60" cy="58" r="55" fill="#bfe6f2" fill-opacity=".28" stroke="${INK}" stroke-width="5"/><path d="M24 34c6-10 14-15 24-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
        }
        const more = {
            snorkel: `<path d="M26 40h68v24H26z" fill="#bfe6f2" fill-opacity=".45" ${THIN}/><path d="M60 40v12M94 60h10V0" fill="none" stroke="#ee4327" stroke-width="7"/>`,
            explorer: `<path d="M34 26C34-8 86-8 86 26z" fill="#d9b679" ${THIN}/><path d="M35 18h50" stroke="#8a5a4a" stroke-width="7"/><path d="M16 29q44-14 88 0-44 10-88 0z" fill="#d9b679" ${THIN}/>`,
            headband: `<path d="M27 38Q60 22 93 38l-3-11Q60 10 30 27z" fill="#ee4327" ${THIN}/>`,
            chef: `<path d="M38 26V8C18 4 24-20 42-14 48-30 74-30 78-14 98-20 102 4 82 8v18z" fill="#fff" ${THIN}/><path d="M39 17h42" stroke="${INK}" stroke-width="3"/>`,
            witch: `<path d="M38 24L66-26l-6 14 24 36z" fill="#4b2a6b" ${THIN}/><path d="M14 27q46-14 92 0-46 12-92 0z" fill="#4b2a6b" ${THIN}/><path d="M42 18q20 6 38 0" fill="none" stroke="#ffb52e" stroke-width="6"/>`,
            cowboy: `<path d="M36 24C36-12 50-8 60-2 70-8 84-12 84 24z" fill="#8a5a4a" ${THIN}/><path d="M8 18q12 12 52 10 40 2 52-10-6 22-52 20Q14 40 8 18z" fill="#8a5a4a" ${THIN}/>`,
            crown: `<path d="M32 28L28-8l18 16L60-14 74 8 92-8l-4 36z" fill="#ffd84a" ${THIN}/><circle cx="60" cy="16" r="5" fill="#ee4327" ${THIN}/>`,
            veil: `<path d="M34 24C2 50 2 110 0 138h26c-2-50 6-80 22-104zM86 24c32 26 32 86 34 114H94c2-50-6-80-22-104z" fill="#fff" fill-opacity=".85" ${THIN}/>${[36, 48, 60, 72, 84].map(function (x) { return `<circle cx="${x}" cy="${20 + Math.abs(x - 60) / 6}" r="7" fill="#ff8fa0" ${THIN}/>`; }).join('')}`,
            plume: `<path d="M38 22C38-2 82-2 82 22z" fill="#2b5fa8" ${THIN}/><path d="M12 20q48 20 96 0-10 18-48 18T12 20z" fill="#2b5fa8" ${THIN}/><path d="M78 18C84-14 106-20 116-8c-8 0-6 8-12 12-8 6-14 6-20 18z" fill="#fff" ${THIN}/>`,
            mop: `<path d="M24 48C18 4 102 4 96 48 88 34 32 34 24 48z" fill="#4a2a1a" ${THIN}/>`,
            cap: `<path d="M32 30C32 0 88 0 88 30z" fill="#ee4327" ${THIN}/><path d="M60 30h50q-8-12-26-11" fill="#ee4327" ${THIN}/>`
        };
        return more[kind] || '';
    }

    // One seal looking out of the water, drawn in a 120 x 130 box.
    function sealMarkup(seed, look) {
        const sad = !!look && look.sad;
        const r = random(seed * 7919 + 13);
        const [coat, belly] = COATS[Math.floor(r() * COATS.length)];
        const laughing = r() > 0.45 && !sad;
        const spots = Array.from({ length: 5 }, function () {
            return `<ellipse cx="${(28 + r() * 64).toFixed(1)}" cy="${(92 + r() * 34).toFixed(1)}" rx="2.6" ry="4" fill="${INK}" opacity=".35"/>`;
        }).join('');
        const open = `<path d="M47 74c4 5 22 5 26 0 2 18-5 24-13 24s-15-6-13-24z" fill="#5a1226" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M52 88c4-5 12-5 16 0-2 6-14 6-16 0z" fill="#ff7a70"/>`;
        const smile = `<path d="M42 76q18 21 36 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
        const frown = `<path d="M46 94q14-17 28 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
        const mouth = sad ? frown : laughing ? open : smile;
        const tear = function (x, y, k) { return `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0c-7 10-8 18 0 18s7-8 0-18z" fill="#8fd8f0" stroke="${INK}" stroke-width="2.5"/>`; };
        // In a picture the back rows stand higher, so their bodies go on further down.
        // Seals flying through the air need a tail instead.
        const tail = `<path d="M14 120C-14 132-22 152-16 162 0 160 12 154 20 146zM106 120c28 12 36 32 30 42-16-2-28-8-36-16z" fill="${coat}" ${THIN}/><path d="M10 136c2 50 26 60 38 76-14 6-24 16-26 28 16 2 30-2 38-12 8 10 22 14 38 12-2-12-12-22-26-28 12-16 36-26 38-76z" fill="${coat}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
        const base = look && look.whole ? tail : look && !look.short ? `<path d="M10 136h100v150H10z" fill="${coat}"/><path d="M72 136h38v150H72z" fill="${belly}" opacity=".85"/><path d="M10 136v150M110 136v150" stroke="${INK}" stroke-width="5"/>` : '';
        return base + `<path d="M10 140C12 60 26 20 60 20s48 40 50 120z" fill="${coat}"/>`
            + `<path d="M60 20c34 0 48 40 50 120H72C84 100 84 44 60 20z" fill="${belly}" opacity=".85"/>`
            + spots
            + `<path d="M10 140C12 60 26 20 60 20s48 40 50 120" fill="none" stroke="${INK}" stroke-width="5"/>`
            + `<circle cx="41" cy="51" r="8" fill="${INK}"/><circle cx="79" cy="51" r="8" fill="${INK}"/>`
            + `<circle cx="44" cy="48" r="2.8" fill="#fff"/><circle cx="82" cy="48" r="2.8" fill="#fff"/>`
            + `<ellipse cx="50" cy="69" rx="12" ry="9.5" fill="${belly}" stroke="${INK}" stroke-width="3"/>`
            + `<ellipse cx="70" cy="69" rx="12" ry="9.5" fill="${belly}" stroke="${INK}" stroke-width="3"/>`
            + mouth
            + `<path d="M52 58c0-6 16-6 16 0 0 5-5 9-8 9s-8-4-8-9z" fill="${INK}"/>`
            + `<path d="M42 68l-26-5m26 10l-26 3m62-8l26-5m-26 10l26 3" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
            + (sad ? tear(33, 60, 1.2) + tear(87, 60, 1.2) + tear(28, 88, 0.9) + tear(93, 92, 0.9)
                + `<path d="M27 41l19-10M93 41l-19-10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '')
            + hat(look && look.hat !== undefined ? look.hat : HATS[Math.floor(r() * HATS.length)]);
    }

    function sealElement(seed) {
        const box = document.createElement('div');
        box.className = 'sea-seal';
        // Static markup built from numbers above; nothing typed by a visitor gets here.
        box.innerHTML = `<svg viewBox="0 -18 120 150" aria-hidden="true">${sealMarkup(seed)}</svg>`;
        return box;
    }

    function calm() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

    /* --- the sea band ---------------------------------------------------- */

    const MAX_SEALS = 25;

    // Scatter over the width by the golden ratio: any number of seals ends up
    // evenly spread, and the ones already there never have to move.
    function place(box, index) {
        const row = index % 3;
        box.style.left = `${4 + ((index * 0.618034 + 0.42) % 1) * 92}%`;
        box.style.setProperty('--size', `${[104, 82, 64][row]}px`);
        box.style.setProperty('--sink', `${[2, 38, 66][row]}px`);
        box.style.setProperty('--delay', `${-(index * 1.37) % 5}s`);
        box.style.zIndex = String(3 - row);
    }

    function setSeals(sea, count) {
        const wanted = Math.min(count, MAX_SEALS);
        const present = sea.querySelectorAll('.sea-seal:not(.leaving)');
        for (let i = present.length; i < wanted; i += 1) {
            const box = sealElement(i + 1);
            place(box, i);
            sea.appendChild(box);
            if (!calm()) splash(sea, box);
        }
        for (let i = present.length - 1; i >= wanted; i -= 1) {
            present[i].classList.add('leaving');
            setTimeout(function () { present[i].remove(); }, calm() ? 0 : 500);
        }
    }

    function splash(sea, box) {
        const inner = box.firstElementChild;
        inner.animate([
            { transform: 'translateY(105%) rotate(-14deg)' },
            { transform: 'translateY(-42%) rotate(9deg)', offset: 0.45, easing: 'ease-in' },
            { transform: 'translateY(12%) rotate(-3deg)', offset: 0.8 },
            { transform: 'none' }
        ], { duration: 950, easing: 'ease-out' });
        for (let i = 0; i < 9; i += 1) {
            const drop = document.createElement('i');
            drop.className = 'drop';
            drop.style.left = box.style.left;
            sea.appendChild(drop);
            const x = (i - 4) * 15;
            const up = 55 + ((i * 37) % 50);
            drop.animate([
                { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                { transform: `translate(${x * 0.7}px, -${up}px) scale(1.1)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
                { transform: `translate(${x}px, 24px) scale(.5)`, opacity: 0 }
            ], { duration: 780, easing: 'ease-out' }).onfinish = function () { drop.remove(); };
        }
    }

    function confetti() {
        if (calm()) return;
        const layer = document.createElement('div');
        layer.className = 'confetti';
        layer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(layer);
        const colours = ['#ee4327', '#ffb52e', '#2f8f8a', '#fff4dc', '#ff8fa0'];
        for (let i = 0; i < 70; i += 1) {
            const bit = document.createElement('i');
            bit.style.background = colours[i % colours.length];
            bit.style.left = `${Math.random() * 100}%`;
            layer.appendChild(bit);
            bit.animate([
                { transform: 'translateY(-8vh) rotate(0)' },
                { transform: `translate(${(Math.random() - 0.5) * 220}px, 108vh) rotate(${Math.random() * 1400 - 700}deg)` }
            ], { duration: 1700 + Math.random() * 1500, delay: Math.random() * 350, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' });
        }
        setTimeout(function () { layer.remove(); }, 3700);
    }

    function shake(element) {
        if (calm()) return;
        element.animate([0, -9, 8, -6, 5, -3, 0].map(function (x) {
            return { transform: `translateX(${x}px) rotate(${x / 5}deg)` };
        }), { duration: 520 });
    }

    // Sky colours by the visitor's own clock.
    function phase(hour) {
        if (hour >= 6 && hour < 9) return 'dawn';
        if (hour >= 9 && hour < 17) return 'day';
        if (hour >= 17 && hour < 21) return 'dusk';
        return 'night';
    }

    /* --- a bark, only when sound is switched on --------------------------- */

    let audio = null;
    function bark() {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        audio = audio || new Context();
        audio.resume();
        [0, 0.19].forEach(function (delay) {
            const start = audio.currentTime + delay;
            const voice = audio.createOscillator();
            const throat = audio.createBiquadFilter();
            const volume = audio.createGain();
            voice.type = 'sawtooth';
            voice.frequency.setValueAtTime(330, start);
            voice.frequency.exponentialRampToValueAtTime(170, start + 0.14);
            throat.type = 'bandpass';
            throat.frequency.value = 850;
            throat.Q.value = 2.5;
            volume.gain.setValueAtTime(0.0001, start);
            volume.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
            volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
            voice.connect(throat).connect(volume).connect(audio.destination);
            voice.start(start);
            voice.stop(start + 0.16);
        });
    }

    /* --- new pictures, drawn here ------------------------------------------
     * Settings that suit any number, plus a few made for one number only. The
     * seed varies colours, seals, hats and details within each. */

    function escapeXml(text) {
        return text.replace(/[<>&"']/g, function (c) { return `&#${c.charCodeAt(0)};`; });
    }
    function many(count, draw) { return Array.from({ length: count }, function (_, i) { return draw(i); }).join(''); }
    const LINE = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
    const BRIGHT = ['#ee4327', '#ffb52e', '#2f8f8a', '#fff4dc', '#ff8fa0', '#4a6fc4'];
    const WAVES = 'M-40 600q34-34 68 0t68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0V800H-40z';

    function fill(colour) { return `<rect width="768" height="768" fill="${colour}"/>`; }
    function choose(r, list) { return list[Math.floor(r() * list.length)]; }

    // One seal centred on a point, for scenes that arrange their own.
    function seal(r, x, y, scale, turn, look) {
        return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${turn.toFixed(0)}) scale(${scale.toFixed(3)}) translate(-60 -80)">${sealMarkup(Math.floor(r() * 1e6), look || {})}</g>`;
    }

    // Each gives what is behind the seals, what is in front, and what they wear.
    const THEMES = {
        sunburst: function (r) {
            const [sky, ray, sea] = choose(r, [['#ee4327', '#ffa31f', '#1d5a66'], ['#ffb52e', '#ffd98a', '#c93a2a'], ['#2f8f8a', '#7cc9b5', '#14304a'], ['#ff8f6b', '#ffd2a8', '#3c4f8f']]);
            const at = function (angle, length) { return `${(384 + Math.cos(angle) * length).toFixed(0)},${(380 + Math.sin(angle) * length).toFixed(0)}`; };
            return {
                back: fill(sky) + many(20, function (i) {
                    const a = (i / 20) * Math.PI * 2 + r() * 0.12;
                    return `<polygon points="${at(a - 0.1, 90)} ${at(a, 400 + r() * 230)} ${at(a + 0.1, 90)}" fill="${ray}"/>`;
                }) + `<circle cx="384" cy="380" r="150" fill="${ray}"/>`,
                front: `<path d="${WAVES}" fill="${sea}" ${LINE}/>`
            };
        },
        party: function (r) {
            const wall = choose(r, ['#5a1a4a', '#1d4a66', '#7a2418']);
            return {
                hats: ['party', 'party', 'party', ''],
                back: fill(wall) + `<circle cx="384" cy="330" r="270" fill="#ffb52e" opacity=".55"/>`
                    + `<path d="M-10 60Q190 190 384 90T780 60" fill="none" ${LINE}/>`
                    + many(9, function (i) {
                        const x = 22 + i * 84, y = [92, 118, 124, 106, 86, 74, 72, 68, 62][i];
                        return `<path d="M${x} ${y}h56l-28 62z" fill="${BRIGHT[i % 6]}" ${LINE}/>`;
                    })
                    + many(4, function (i) {
                        const x = [70, 690, 150, 610][i], y = 230 + r() * 90;
                        return `<path d="M${x} ${y + 60}q22 70-6 210" fill="none" stroke="${INK}" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="44" ry="56" fill="${choose(r, BRIGHT)}" ${LINE}/>`;
                    }),
                front: `<path d="M-10 590h790v200H-10z" fill="#2f8f8a" ${LINE}/>`
                    + many(46, function () { return `<rect x="${(r() * 768).toFixed(0)}" y="${(r() * 600).toFixed(0)}" width="11" height="18" fill="${choose(r, BRIGHT)}" transform="rotate(${(r() * 90).toFixed(0)} 384 300)"/>`; })
            };
        },
        paris: function (r) {
            const [sky, ground] = choose(r, [['#ffc9a3', '#5b6b8c'], ['#8fc7d6', '#8a5a4a'], ['#3b2a5c', '#1d5a66']]);
            return {
                hats: ['beret'],
                back: fill(sky) + `<circle cx="${130 + r() * 90}" cy="150" r="62" fill="#fff4dc"/>`
                    + `<path d="M470 600c60-120 84-260 92-500h12c8 240 32 380 92 500h-52c-10-50-24-70-46-70s-36 20-46 70z" fill="#8a4a35" ${LINE}/>`
                    + `<path d="M532 420h72M548 290h40M512 500h112" ${LINE}/>`
                    + many(4, function (i) { return `<path d="M${-30 + i * 118} 600V${430 - (i % 2) * 40}l54-44 54 44v${170 + (i % 2) * 40}z" fill="${choose(r, ['#ffe3b0', '#efe3d2', '#ffcf9a'])}" ${LINE}/><path d="M${6 + i * 118} 500v40M${42 + i * 118} 500v40" ${LINE}/>`; }),
                front: `<path d="M-10 596h790v200H-10z" fill="${ground}" ${LINE}/><g transform="translate(24 505) rotate(-24)"><rect width="150" height="34" rx="17" fill="#e8a75a" ${LINE}/><path d="M34 6l12 20M68 6l12 20M102 6l12 20" stroke="${INK}" stroke-width="5"/></g>`
            };
        },
        space: function (r) {
            const planet = choose(r, ['#ee4327', '#2f8f8a', '#d9659a']);
            return {
                hats: ['helmet'],
                back: fill('#1b1238') + many(60, function () { return `<circle cx="${(r() * 768).toFixed(0)}" cy="${(r() * 560).toFixed(0)}" r="${(1.5 + r() * 3.5).toFixed(1)}" fill="#fff4dc"/>`; })
                    + `<circle cx="600" cy="150" r="84" fill="${planet}" ${LINE}/><ellipse cx="600" cy="150" rx="140" ry="26" fill="none" stroke="#ffb52e" stroke-width="14" transform="rotate(-18 600 150)"/>`
                    + `<g transform="translate(120 70) rotate(28)"><path d="M30 0c34 30 34 90 20 130H10C-4 90-4 30 30 0z" fill="#fff4dc" ${LINE}/><circle cx="30" cy="58" r="13" fill="#6fb3d9" ${LINE}/><path d="M10 100l-22 40h22M50 100l22 40H50" fill="#ee4327" ${LINE}/><path d="M16 134l14 50 14-50z" fill="#ffb52e" ${LINE}/></g>`,
                front: `<path d="M-10 610q394-70 790 0v190H-10z" fill="#a9a3bd" ${LINE}/><ellipse cx="90" cy="680" rx="44" ry="13" fill="#847d9c"/><ellipse cx="690" cy="660" rx="52" ry="15" fill="#847d9c"/>`
            };
        },
        snow: function (r) {
            return {
                hats: ['bobble', 'bobble', ''],
                back: fill(choose(r, ['#8fc7d6', '#b9a9dc', '#2a4a7a'])) + `<path d="M-60 600L150 210 300 440 440 170 640 460 720 340 900 600z" fill="#5b7fa6" ${LINE}/><path d="M104 296l46-86 60 92-32-10-22 26-20-28zM384 278l56-108 72 104-36-12-28 30-26-28z" fill="#fff" ${LINE}/>`
                    + many(3, function (i) { const x = [40, 640, 706][i]; return `<path d="M${x} 600l-44-70h26l-34-60h28l32-60 32 60h28l-34 60h26l-44 70z" fill="#1f6b52" ${LINE}/>`; }),
                front: `<path d="M-10 606q190-44 394 0t394-6v200H-10z" fill="#fff" ${LINE}/>`
                    + many(55, function () { return `<circle cx="${(r() * 768).toFixed(0)}" cy="${(r() * 600).toFixed(0)}" r="${(3 + r() * 5).toFixed(1)}" fill="#fff"/>`; })
            };
        },
        beach: function (r) {
            const [one, two] = choose(r, [['#ee4327', '#fff4dc'], ['#2f8f8a', '#ffb52e'], ['#d9659a', '#fff4dc']]);
            return {
                hats: ['shades', 'shades', 'sailor'],
                back: fill('#7fd0d8') + `<circle cx="620" cy="140" r="80" fill="#ffd84a" ${LINE}/><path d="M-10 420h790v200H-10z" fill="#2f8f9a" ${LINE}/>`
                    + `<path d="M160 190v430" stroke="${INK}" stroke-width="16"/><path d="M-20 290C10 130 310 130 340 290z" fill="${one}" ${LINE}/><path d="M76 290c4-90 60-120 84-120s80 30 84 120z" fill="${two}" ${LINE}/>`,
                front: `<path d="M-10 604q200-34 400 0t390-10v210H-10z" fill="#ffd98a" ${LINE}/><g transform="translate(676 560)"><circle r="40" fill="#fff4dc" ${LINE}/><path d="M0-40c-26 20-26 60 0 80M0-40c26 20 26 60 0 80" fill="none" ${LINE}/></g>`
            };
        },
        disco: function (r) {
            return {
                hats: ['shades', 'afro', 'afro', ''],
                back: fill('#2a0f3d') + many(5, function (i) { const x = 60 + i * 162; return `<path d="M384 130L${x - 70} 620h140z" fill="${BRIGHT[(i + Math.floor(r() * 6)) % 6]}" opacity=".5"/>`; })
                    + `<path d="M384-10v70" ${LINE}/><circle cx="384" cy="130" r="74" fill="#d5dbe6" ${LINE}/><path d="M312 116h144M314 146h140M352 64q-30 66 0 132M416 64q30 66 0 132M384 56v148" fill="none" stroke="${INK}" stroke-width="4"/>`,
                front: `<path d="M-10 600h790v200H-10z" fill="#14112b" ${LINE}/>` + many(16, function (i) { return `<rect x="${(i % 8) * 98 - 6}" y="${606 + Math.floor(i / 8) * 86}" width="90" height="78" fill="${choose(r, BRIGHT)}" opacity=".6"/>`; })
            };
        },
        theatre: function (r) {
            const cloth = choose(r, ['#c2271a', '#5b2a7a', '#1f6b52']);
            return {
                hats: ['tophat', 'tophat', ''],
                back: fill('#3a1420') + `<ellipse cx="384" cy="420" rx="330" ry="300" fill="#ffd98a" opacity=".8"/>`,
                front: `<path d="M-10 600h790v200H-10z" fill="#8a5a4a" ${LINE}/>`
                    + [0, 1].map(function (side) { return `<g transform="${side ? 'translate(768 0) scale(-1 1)' : ''}"><path d="M-10-10h180c10 190-20 330-110 420 40 60 40 130 30 200H-10z" fill="${cloth}" ${LINE}/><path d="M50 0c4 160-6 290-40 390M110 0c4 150-14 280-70 380" fill="none" stroke="${INK}" stroke-width="5" opacity=".55"/><path d="M-10 396q50 26 84 6" fill="none" stroke="#ffb52e" stroke-width="16"/></g>`; }).join('')
                    + `<path d="M-10-10h790v70q-49 50-98 0-49 50-98 0-49 50-98 0-49 50-98 0-49 50-98 0-49 50-98 0-49 50-98 0-49 50-104 0z" fill="${cloth}" ${LINE}/>`
                    + many(9, function (i) { return `<circle cx="${i * 96}" cy="604" r="15" fill="#ffe9a8" ${LINE}/>`; })
            };
        },
        reef: function (r) {
            const [water, floor] = choose(r, [['#1f7f97', '#ffd98a'], ['#17496b', '#d9b679'], ['#2f9a8f', '#ffe3b0']]);
            const weed = function (x, h, c) { return `<path d="M${x} 620q-34-${h / 4} 0-${h / 2}t0-${h / 2}q26 ${h / 4} 8 ${h / 2}t18 ${h / 2}z" fill="${c}" ${LINE}/>`; };
            return {
                hats: ['snorkel', 'snorkel', ''],
                back: fill(water) + `<path d="M120-10h90L80 620H-70zM400-10h70l60 630H350zM640-10h80l190 630H760z" fill="#fff" opacity=".12"/>`
                    + weed(50, 330, '#2f8f5a') + weed(120, 210, '#1f6b52') + weed(690, 300, '#2f8f5a')
                    + many(5, function (i) { const x = 90 + r() * 560, y = 60 + i * 46, f = r() > 0.5 ? 1 : -1; return `<g transform="translate(${x.toFixed(0)} ${y}) scale(${f} 1)"><path d="M-28 0l-24-16v32z" fill="${choose(r, BRIGHT)}" ${LINE}/><ellipse rx="34" ry="19" fill="${choose(r, BRIGHT)}" ${LINE}/><circle cx="16" cy="-4" r="4" fill="${INK}"/></g>`; }),
                front: `<path d="M-10 604q200-26 400 0t390-6v210H-10z" fill="${floor}" ${LINE}/><path d="M640 612v-70q-30-4-30-44M640 560q34-4 34-60M640 542v-60" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="M640 612v-70q-30-4-30-44M640 560q34-4 34-60M640 542v-60" fill="none" stroke="#ff7a70" stroke-width="18" stroke-linecap="round"/>`
                    + many(16, function () { return `<circle cx="${(r() * 768).toFixed(0)}" cy="${(r() * 560).toFixed(0)}" r="${(5 + r() * 11).toFixed(0)}" fill="#fff" fill-opacity=".3" stroke="#fff" stroke-width="3"/>`; })
            };
        },
        museum: function (r) {
            const wall = choose(r, ['#1f6b52', '#7a2418', '#2a3f6b']);
            return {
                hats: ['beret', 'tophat', 'plume', ''],
                back: fill('#d9b679') + `<path d="M-10 420q200-90 400-20t400-40v300H-10z" fill="#8f9a5a"/><path d="M-10 330q120-90 230-30t240-40 320 40v90q-200-50-400 20T-10 420z" fill="#7fa3a0"/><circle cx="560" cy="170" r="46" fill="#fff4dc"/>`,
                front: `<path fill-rule="evenodd" d="M-10-10h790v790H-10zM96 96v508h576V96z" fill="${wall}"/><path fill-rule="evenodd" d="M56 56h656v588H56zM108 108v484h552V108z" fill="#ffb52e" ${LINE}/><path d="M82 82h604v536H82z" fill="none" stroke="#a8641a" stroke-width="7" stroke-dasharray="4 20" stroke-linecap="round"/>`
            };
        },
        jungle: function (r) {
            const leaf = function (x, y, a, k, c) { return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0C-70-60-60-170 0-230 60-170 70-60 0 0z" fill="${c}" ${LINE}/><path d="M0-6v-190M0-60l-34-30M0-60l34-30M0-110l-34-30M0-110l34-30" fill="none" stroke="${INK}" stroke-width="4"/></g>`; };
            const greens = ['#2f8f5a', '#1f6b52', '#5fa33f'];
            return {
                hats: ['explorer', 'explorer', ''],
                back: fill(choose(r, ['#ffd98a', '#bfe0a0', '#f7a65a'])) + `<circle cx="384" cy="250" r="150" fill="#fff4dc" opacity=".7"/>`
                    + many(10, function (i) { return leaf(-10 + i * 88, 470 + r() * 60, r() * 40 - 20, 1.25, greens[i % 3]); })
                    + `<path d="M150-10q30 160-20 260M610-10q-20 120 30 220" fill="none" stroke="${INK}" stroke-width="13"/><path d="M150-10q30 160-20 260M610-10q-20 120 30 220" fill="none" stroke="#5fa33f" stroke-width="6"/>`,
                front: leaf(-10, 650, 50, 1.3, greens[0]) + leaf(778, 650, -50, 1.3, greens[1]) + leaf(40, 20, 150, 1, greens[2]) + leaf(730, 20, 210, 1, greens[0])
                    + `<path d="M-10 604q394-30 790 0v200H-10z" fill="#5a3a2a" ${LINE}/>`
            };
        },
        football: function (r) {
            const shirt = choose(r, BRIGHT);
            return {
                hats: ['headband', 'headband', 'cap', ''],
                back: fill('#7fc4e0') + `<path d="M-10 170h790v260H-10z" fill="#5d5a78" ${LINE}/>`
                    + many(96, function (i) { return `<circle cx="${(i % 24) * 33 + (Math.floor(i / 24) % 2) * 16}" cy="${200 + Math.floor(i / 24) * 46}" r="13" fill="${r() > 0.5 ? shirt : choose(r, BRIGHT)}" stroke="${INK}" stroke-width="3"/>`; })
                    + `<path d="M-10 390h790v260H-10z" fill="#4fa86b" ${LINE}/><path d="M130 600V290h508v310" fill="none" stroke="${INK}" stroke-width="24"/><path d="M130 600V290h508v310" fill="none" stroke="#fff" stroke-width="13"/>`
                    + many(11, function (i) { return `<path d="M${172 + i * 42} 300v300M138 ${326 + i * 26}h492" stroke="#fff" stroke-width="2" opacity=".6"/>`; }),
                front: `<path d="M-10 600h790v200H-10z" fill="#3a8f56" ${LINE}/>` + many(4, function (i) { return `<path d="M${i * 210 - 30} 604h105l-20 170H${i * 210 - 70}z" fill="#4fa86b"/>`; })
                    + `<g transform="translate(${r() > 0.5 ? 96 : 672} 580)"><circle r="42" fill="#fff" ${LINE}/><path d="M0-18l18 13-7 21h-22l-7-21zM0-18v-22M18-5l22-8M11 16l13 20M-11 16l-13 20M-18-5l-22-8" fill="${INK}" stroke="${INK}" stroke-width="5"/></g>`
            };
        },
        kitchen: function (r) {
            const tile = choose(r, ['#bfe6f2', '#ffd2a8', '#c9e3b4']);
            return {
                hats: ['chef'],
                back: fill('#fff4dc') + many(64, function (i) { return `<rect x="${(i % 8) * 98 - 4}" y="${Math.floor(i / 8) * 98 - 4}" width="92" height="92" rx="6" fill="${(i + Math.floor(i / 8)) % 2 ? tile : '#fff'}"/>`; })
                    + `<path d="M30 180h708v20H30z" fill="#8a5a4a" ${LINE}/>`
                    + many(6, function (i) { const x = 70 + i * 116; return i % 2 ? `<path d="M${x} 180v-70h64v70z" fill="${choose(r, BRIGHT)}" ${LINE}/><path d="M${x - 5} 110h74V92h-74z" fill="#8a5a4a" ${LINE}/>` : `<path d="M${x} 180q-16-60 10-84V56h34v40q26 24 10 84z" fill="${choose(r, BRIGHT)}" ${LINE}/>`; }),
                front: `<path d="M-10 600h790v200H-10z" fill="#b5653a" ${LINE}/>`
                    + `<g transform="translate(${r() > 0.5 ? 40 : 580} 500)"><path d="M10 30h130v52q0 28-28 28H38q-28 0-28-28zM10 46h-22M140 46h22" fill="#5d5a78" ${LINE}/><path d="M2 30h146" ${LINE}/><path d="M48 12q-16-18 0-34t0-34M92 12q-16-18 0-34t0-34" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>`
            };
        },
        haunted: function (r) {
            const sky = choose(r, ['#3b1a4f', '#1f2a52', '#7a3a1a']);
            return {
                hats: ['witch', 'witch', ''],
                back: fill(sky) + `<circle cx="560" cy="180" r="118" fill="#ffd98a"/>`
                    + `<path d="M40 620V330l-14-10 50-110 50 110-14 10v70h70V250l-14-10 60-140 60 140-14 10v150h70v220z" fill="#14112b" ${LINE}/><path d="M66 370h22v36H66zM218 290h22v40h-22zM160 470h22v36h-22z" fill="#ffb52e"/>`
                    + many(5, function (i) { return `<path transform="translate(${(400 + r() * 320).toFixed(0)} ${(60 + i * 58 + r() * 20).toFixed(0)}) scale(${(0.7 + r() * 0.6).toFixed(2)})" d="M0 0q-14-20-46-14 10 6 8 20 14-6 22 4 8-10 16 4 8-14 16-4 8-10 22-4-2-14 8-20Q14-20 0 0z" fill="${INK}"/>`; }),
                front: `<path d="M-10 610q200-40 394-6t396-10v210H-10z" fill="#2a4a3a" ${LINE}/>`
                    + [70, 700].map(function (x) { return `<g transform="translate(${x} 580)"><path d="M0-44q4-20 20-24" fill="none" stroke="#4fa86b" stroke-width="11"/><ellipse rx="58" ry="44" fill="#ff8a2e" ${LINE}/><path d="M-30-10l12-16 12 16zM6-10l12-16 12 16zM-34 8q34 26 68 0-8 26-34 26T-34 8z" fill="${INK}"/></g>`; }).join('')
            };
        },
        western: function (r) {
            const [sky, rock, sand] = choose(r, [['#ffb648', '#c2512a', '#f2b566'], ['#ff8f6b', '#8a3a2a', '#e8a75a'], ['#8fc7d6', '#d9653b', '#ffd98a']]);
            const cactus = function (x, k) { return `<g transform="translate(${x} 610) scale(${k})"><path d="M-22 0v-120h-26q-34 0-34-36v-44h36v38h24v-92q0-26 22-26t22 26v132h24v-48h36v54q0 36-34 36H22V0z" fill="#2f8f5a" ${LINE}/><path d="M0-20v-210" stroke="${INK}" stroke-width="4" stroke-dasharray="10 16"/></g>`; };
            return {
                hats: ['cowboy'],
                back: fill(sky) + `<circle cx="384" cy="250" r="110" fill="#fff4dc"/><path d="M-10 600V260h150l24 110h40l20 230zM780 600V210H610l-30 150h-50l-30 240z" fill="${rock}" ${LINE}/><path d="M-10 310h160M-10 360h172M600 270h180M588 330h192" stroke="${INK}" stroke-width="4" opacity=".5"/>` + cactus(90, 1) + cactus(690, 0.8),
                front: `<path d="M-10 604q394-34 790 0v200H-10z" fill="${sand}" ${LINE}/><circle cx="${(200 + r() * 360).toFixed(0)}" cy="604" r="26" fill="none" stroke="#8a5a2a" stroke-width="7" stroke-dasharray="26 7"/>`
            };
        },

        /* made for one number */

        wanted: function (r) {   // zéro: only the poster is left
            return {
                hideSeals: true,
                back: fill('#8a5a4a') + many(7, function (i) { return `<path d="M-10 ${i * 112}h790" stroke="${INK}" stroke-width="6"/>`; })
                    + `<g transform="rotate(${(r() * 8 - 4).toFixed(1)} 384 320)"><path d="M190 60h388v510H190z" fill="#ffe9bd" ${LINE}/><text x="384" y="136" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-weight="900" font-size="58" fill="${INK}">DISPARU</text><path d="M228 160h312v290H228z" fill="${choose(r, ['#a5d2c6', '#ffb52e', '#d9a0b8'])}" ${LINE}/><svg x="228" y="163" width="312" height="284" viewBox="-6 8 132 120">${sealMarkup(Math.floor(r() * 1e6), { hat: '', sad: true })}</svg><path d="M240 484h288M270 516h228M300 546h168" stroke="${INK}" stroke-width="8" opacity=".6"/><circle cx="384" cy="76" r="11" fill="#ee4327" ${LINE}/></g>`,
                front: ''
            };
        },
        iceberg: function (r) {   // zéro: one tear-stained visitor
            return {
                hats: [''],
                back: fill(choose(r, ['#8fc7d6', '#ffc9a3', '#3a2f6b'])) + `<circle cx="150" cy="140" r="58" fill="#fff4dc"/><path d="M110 620l70-170 90-40 60-130 90 60 70-40 70 160 110 160z" fill="#fff" ${LINE}/><path d="M330 280l30 130-60 90 40 120M420 340l-10 110 60 170" fill="none" stroke="#8fc7d6" stroke-width="9"/>`
                    + `<path d="M590 610V430" stroke="${INK}" stroke-width="16"/><g transform="rotate(-5 590 410)"><path d="M480 360h220v88H480z" fill="#e8a75a" ${LINE}/><text x="590" y="419" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-size="42" textLength="184" lengthAdjust="spacingAndGlyphs" fill="${INK}">PERSONNE</text></g>`,
                front: `<path d="${WAVES}" fill="#1d5a66" ${LINE}/>`
            };
        },
        king: function (r) {   // un: alone at the top
            const cloth = choose(r, ['#c2271a', '#5b2a7a', '#1d4a8a']);
            return {
                wear: ['crown'],
                back: fill('#3a1f3f') + many(6, function (i) { return `<path d="M${i * 140 - 20}-10h70v640h-70z" fill="#4a2a52"/>`; })
                    + `<path d="M150 620V170q0-60 70-60 30-80 164-80t164 80q70 0 70 60v450z" fill="#ffb52e" ${LINE}/><path d="M200 620V190q0-40 50-40 40-60 134-60t134 60q50 0 50 40v430z" fill="${cloth}" ${LINE}/>`
                    + many(12, function (i) { return `<circle cx="${250 + (i % 4) * 90}" cy="${170 + Math.floor(i / 4) * 110}" r="8" fill="#ffd84a" ${LINE}/>`; }),
                front: `<path d="M-10 600h790v200H-10z" fill="${cloth}" ${LINE}/><path d="M-10 612h790" stroke="#fff" stroke-width="22"/>` + many(14, function (i) { return `<path d="M${i * 58 + 6} 606l7 14" stroke="${INK}" stroke-width="7"/>`; })
            };
        },
        wedding: function (r) {   // deux
            const sky = choose(r, ['#ffc9d2', '#bfe6f2', '#ffe3a6']);
            const heart = function (x, y, k) { return `<path transform="translate(${x} ${y}) scale(${k})" d="M0 30C-50-6-30-40 0-18 30-40 50-6 0 30z" fill="#ee4327" ${LINE}/>`; };
            return {
                wear: ['veil', 'tophat'],
                back: fill(sky) + `<path d="M90 620V330C90 90 678 90 678 330v290" fill="none" stroke="${INK}" stroke-width="42"/><path d="M90 620V330C90 90 678 90 678 330v290" fill="none" stroke="#fff" stroke-width="30"/>`
                    + many(15, function (i) { const a = Math.PI * (1 - i / 14); return `<circle cx="${(384 + Math.cos(a) * 296).toFixed(0)}" cy="${(345 - Math.sin(a) * 195).toFixed(0)}" r="${(19 + r() * 11).toFixed(0)}" fill="${choose(r, ['#ff8fa0', '#ffb52e', '#fff4dc', '#ee4327'])}" ${LINE}/>`; })
                    + heart(384, 240, 1.5) + heart(290, 290, 0.7) + heart(478, 290, 0.7),
                front: `<path d="M-10 600h790v200H-10z" fill="#5fa36b" ${LINE}/>` + many(30, function () { return `<circle cx="${(r() * 768).toFixed(0)}" cy="${(r() * 590).toFixed(0)}" r="6" fill="#fff" stroke="#ff8fa0" stroke-width="3"/>`; })
            };
        },
        musketeers: function (r) {   // trois: tous pour un
            const sword = function (x, a) { return `<g transform="translate(${x} 330) rotate(${a})"><path d="M-7 0L0-290 7 0z" fill="#e6ebf2" ${LINE}/><path d="M-34 0h68" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M-34 0h68" stroke="#ffb52e" stroke-width="8" stroke-linecap="round"/></g>`; };
            return {
                wear: ['plume', 'plume', 'plume'],
                back: fill(choose(r, ['#ffb648', '#8fc7d6', '#e88a6a']))
                    + `<path d="M40 620V300h90v60h120v-80h268v80h120v-60h90v320z" fill="#efe3d2" ${LINE}/><path d="M26 300l59-120 59 120zM624 300l59-120 59 120zM240 280l40-90h208l40 90z" fill="#4a6f9a" ${LINE}/><path d="M85 180v-50l40 14-40 14M683 180v-50l40 14-40 14" fill="#ee4327" ${LINE}/>`
                    + sword(384, 0) + sword(300, 32) + sword(468, -32),
                front: `<path d="M-10 600h790v200H-10z" fill="#5a3a2a" ${LINE}/>`
            };
        },
        crossing: function (r) {   // quatre: on the way to the studio
            return {
                wear: ['mop', 'mop', 'mop', 'mop'],
                inRow: true,
                back: fill('#a9d8ea') + `<path d="M-10 420h790v200H-10z" fill="#8c8a9a" ${LINE}/>`
                    + many(6, function (i) { const x = [30, 130, 235, 540, 640, 745][i]; return `<path d="M${x} 430V260" stroke="${INK}" stroke-width="18"/><circle cx="${x}" cy="${200 + (i % 2) * 24}" r="92" fill="${choose(r, ['#2f8f5a', '#5fa33f', '#1f6b52'])}" ${LINE}/>`; })
                    + `<g transform="translate(76 410)"><path d="M0 60V26q0-14 16-16l30-36h74l30 36q22 2 22 20v30z" fill="${choose(r, ['#fff', '#ffb52e', '#ee4327'])}" ${LINE}/><path d="M34 8l20-24h28V8zM92 8v-24h22l20 24z" fill="#bfe6f2" ${LINE}/><circle cx="42" cy="62" r="20" fill="${INK}"/><circle cx="132" cy="62" r="20" fill="${INK}"/></g>`,
                front: `<path d="M-10 590h790v200H-10z" fill="#4a4860" ${LINE}/>` + many(7, function (i) { return `<path d="M${i * 116 - 10} 604h72l-16 160h-86z" fill="#fff" opacity=".9"/>`; })
            };
        },
        club: function (r) {   // cinq: le Club des Cinq
            return {
                wear: ['explorer', 'cap', '', 'headband', 'beret'],
                back: fill(choose(r, ['#2a3f6b', '#3b1a4f', '#1d5a66'])) + many(26, function () { return `<circle cx="${(r() * 768).toFixed(0)}" cy="${(r() * 300).toFixed(0)}" r="3" fill="#fff4dc"/>`; })
                    + `<path d="M600 160L-20 30v210z" fill="#ffd98a" opacity=".55"/><path d="M560 610l22-400h76l22 400z" fill="#fff" ${LINE}/><path d="M576 330h88l6 90H570zM562 510h116l5 90H556z" fill="#ee4327" ${LINE}/><path d="M580 210v-84h80v84z" fill="#ffd84a" ${LINE}/><path d="M568 126l52-56 52 56z" fill="#ee4327" ${LINE}/>`
                    + `<path d="M-10 610V430q90-60 160 20t120 160z" fill="#4a3a52" ${LINE}/>`,
                front: `<path d="M-10 604q200-30 400 0t390-6v210H-10z" fill="#d9b679" ${LINE}/><g transform="translate(700 560)"><path d="M-46 40V-4q0-30 46-30t46 30v44z" fill="#8a5a4a" ${LINE}/><path d="M-46 4h92" ${LINE}/><path d="M-9-6H9v22H-9z" fill="#ffd84a" ${LINE}/></g>`
            };
        },

        /* kaos: far more seals than anyone logged */

        kaosBall: function (r) {
            const [sky, ray] = choose(r, [['#2b0d22', '#5a1a4a'], ['#ee4327', '#ffa31f'], ['#14304a', '#2f8f8a']]);
            const ring = function (n, radius, k, turn, look) {
                return many(n, function (i) {
                    const a = (i / n) * 360 + turn;
                    return seal(r, 384 + Math.sin(a * Math.PI / 180) * radius, 325 - Math.cos(a * Math.PI / 180) * radius, k, a + r() * 16 - 8, look);
                });
            };
            return {
                back: fill(sky) + many(24, function (i) { return `<path d="M384 325L${(384 + Math.cos(i / 24 * 6.283) * 800).toFixed(0)} ${(325 + Math.sin(i / 24 * 6.283) * 800).toFixed(0)} ${(384 + Math.cos((i + 0.5) / 24 * 6.283) * 800).toFixed(0)} ${(325 + Math.sin((i + 0.5) / 24 * 6.283) * 800).toFixed(0)}z" fill="${ray}"/>`; })
                    + ring(20, 262, 0.82, r() * 18) + ring(13, 165, 0.86, r() * 20) + ring(7, 98, 0.8, r() * 40, { short: true })
                    + `<clipPath id="middle"><circle cx="384" cy="325" r="72"/></clipPath><circle cx="384" cy="325" r="72" fill="#ffb52e"/><g clip-path="url(#middle)">${seal(r, 384, 344, 1.05, r() * 20 - 10, { hat: '' })}</g><circle cx="384" cy="325" r="72" fill="none" ${LINE}/>`,
                front: ''
            };
        },
        kaosTornado: function (r) {
            const [sky, wind] = choose(r, [['#8fb0a0', '#5d6b78'], ['#e8a75a', '#8a5a4a'], ['#4a3f6b', '#8c86a8']]);
            const levels = [[70, 330], [145, 285], [220, 235], [295, 185], [370, 140], [445, 100], [520, 66]];
            const swirl = function (level) { return `<ellipse cx="${384 + Math.sin(level[0] / 70) * 24}" cy="${level[0]}" rx="${level[1]}" ry="${level[1] * 0.2 + 14}" fill="${wind}" ${LINE}/><path d="M${384 - level[1] * 0.6} ${level[0] + 8}q${level[1] * 0.6} 34 ${level[1] * 1.2} 0" fill="none" stroke="#fff4dc" stroke-width="5" stroke-linecap="round" opacity=".6"/>`; };
            return {
                back: fill(sky) + `<path d="M-10 540q200-60 394-20t396-20v200H-10z" fill="#5f8f4a" ${LINE}/>`
                    + levels.slice().reverse().map(function (level, i) {
                        const n = Math.max(2, Math.round(level[1] / 46));
                        return swirl(level) + many(n, function (k) {
                            return seal(r, 384 + ((k + 0.5) / n * 2 - 1) * level[1] * 1.02 + r() * 20 - 10, level[0] + r() * 34 - 17, 0.42 + level[1] / 900, r() * 360, { whole: true });
                        });
                    }).join('')
                    + `<g transform="translate(${r() > 0.5 ? 60 : 590} 490) rotate(-14)"><path d="M0 0h110v80H0z" fill="#fff4dc" ${LINE}/><path d="M-14 4L55-54 124 4z" fill="#ee4327" ${LINE}/><path d="M42 80V36h28v44" fill="#8a5a4a" ${LINE}/></g>`,
                front: `<path d="M-10 612h790v170H-10z" fill="#4a7a3a" ${LINE}/>`
            };
        },
        kaosVolcano: function (r) {
            const sky = choose(r, ['#3a1420', '#1f2a52', '#ff8f6b']);
            return {
                back: fill(sky) + `<circle cx="384" cy="330" r="250" fill="#ffb52e" opacity=".35"/><path d="M300 380Q290 170 150 90 330 110 350 20q34 60 34-40 10 100 40 40 10 100 190 60-130 100-146 300z" fill="#ff8a2e" ${LINE}/>`
                    + many(26, function (i) {
                        const a = (i / 25 - 0.5) * 2.7, far = 130 + ((i * 7) % 5) * 52 + r() * 24;
                        return seal(r, 384 + Math.sin(a) * far * 1.12, 345 - Math.cos(a) * far * 0.95, 0.4 + far / 900, a * 57 + r() * 50 - 25, { whole: true });
                    }) + many(5, function (i) { return seal(r, 300 + i * 42, 312 + (i % 2) * 12, 0.62, r() * 30 - 15); })
                    + `<path d="M-30 640L270 350q114 40 228 0L800 640z" fill="#5a3a3f" ${LINE}/><path d="M270 350q114 44 228 0l40 40q-20 70-44 16-14 110-52 30-26 150-60 10-30 70-50-20-40 60-102-36z" fill="#ee4327" ${LINE}/>`,
                front: `<path d="M-10 606q394-24 790 0v180H-10z" fill="#2b1a2a" ${LINE}/>`
            };
        },
        kaosWave: function (r) {
            const [sky, sea, light] = choose(r, [['#ffe3b0', '#1d4a7a', '#4a8fb0'], ['#ffb6a0', '#14304a', '#2f7a8f'], ['#bfe6f2', '#1d5a66', '#3f9a96']]);
            return {
                back: fill(sky) + `<circle cx="600" cy="150" r="70" fill="#ee4327" ${LINE}/>`
                    + `<path d="M-20 640V250C40 90 230 10 400 60c110 30 170 120 150 200-30-60-90-84-140-60-70 34-60 150 10 230 60 70 200 110 370 90v140z" fill="${sea}" ${LINE}/>`
                    + `<path d="M20 600C10 380 90 180 320 130M90 620C90 440 150 280 330 220M180 630c0-120 20-220 110-290" fill="none" stroke="${light}" stroke-width="18" stroke-linecap="round"/>`
                    + many(15, function (i) { const a = i / 14; return `<circle cx="${(250 + a * 310).toFixed(0)}" cy="${(60 + Math.pow(a, 2.4) * 190 - Math.sin(a * 3) * 18).toFixed(0)}" r="${(17 + r() * 13).toFixed(0)}" fill="#fff" ${LINE}/>`; })
                    + many(20, function (i) { const row = Math.floor(i / 5), x = 50 + (i % 5) * 72 + row * 22 + r() * 18; return seal(r, x, 200 + row * 112 - (i % 5) * 15 + r() * 24, 0.6, r() * 90 - 25, { whole: true }); })
                    + many(7, function (i) { return seal(r, 440 + (i % 4) * 88, 330 + Math.floor(i / 4) * 105 + r() * 40, 0.55, r() * 360, { whole: true }); }),
                front: many(9, function (i) { return seal(r, 20 + i * 92, 590 + r() * 16, 0.72, r() * 24 - 12); }) + `<path d="${WAVES}" transform="translate(0 20)" fill="${sea}" ${LINE}/>`
            };
        },
        kaosMetro: function (r) {
            const paint = choose(r, ['#2f8f8a', '#4a6fc4', '#1f6b52']);
            const windows = [[60, 220], [294, 180], [488, 220]];
            return {
                back: fill('#fff4dc') + many(120, function (i) { return `<rect x="${(i % 12) * 68 - ((Math.floor(i / 12) % 2) * 34)}" y="${Math.floor(i / 12) * 34}" width="64" height="30" rx="4" fill="#fff" stroke="#d9cdb0" stroke-width="3"/>`; })
                    + `<path d="M214 22h340v76H214z" fill="#1d3f8a" ${LINE}/><text x="384" y="76" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-size="42" textLength="290" lengthAdjust="spacingAndGlyphs" fill="#fff">PHOQUE-CITY</text>`
                    + seal(r, 50, 96, 0.6, -10) + seal(r, 140, 88, 0.6, 7) + seal(r, 630, 92, 0.6, -6) + seal(r, 712, 100, 0.6, 9)
                    + `<path d="M-20 170q0-44 44-44h720q44 0 44 44v440H-20z" fill="${paint}" ${LINE}/>`
                    + windows.map(function (w, n) {
                        const h = n === 1 ? 400 : 220;
                        return `<svg x="${w[0]}" y="190" width="${w[1]}" height="${h}" viewBox="0 0 ${w[1]} ${h}">${`<rect width="${w[1]}" height="${h}" fill="#ffd98a"/>`}${many(n === 1 ? 15 : 12, function (i) { const cols = n === 1 ? 3 : 4; return seal(r, 24 + (i % cols) * 60 + (Math.floor(i / cols) % 2) * 16, 78 + Math.floor(i / cols) * 74 + r() * 14, 0.68, r() * 40 - 20); })}</svg><rect x="${w[0]}" y="190" width="${w[1]}" height="${h}" rx="10" fill="none" stroke="${INK}" stroke-width="9"/>`;
                    }).join('')
                    + `<path d="M-20 440h302v26H-20zM486 440h302v26H486z" fill="#fff4dc" ${LINE}/>`,
                front: `<path d="M-20 590h808v200H-20z" fill="#5d5a78" ${LINE}/><path d="M-20 606h808" stroke="#ffd84a" stroke-width="12"/>`
            };
        },
        kaosRain: function (r) {
            const sky = choose(r, ['#6f8fb0', '#8c7fae', '#7fa3a0']);
            return {
                back: fill(sky) + many(7, function (i) { const h = 130 + r() * 170; return `<path d="M${i * 116 - 20} 620V${620 - h}h104v${h}z" fill="${choose(r, ['#ffe3b0', '#ffcf9a', '#d9a0b8', '#a5d2c6'])}" ${LINE}/>${many(6, function (k) { return `<rect x="${i * 116 + 2 + (k % 2) * 38}" y="${(640 - h + Math.floor(k / 2) * 46).toFixed(0)}" width="20" height="26" fill="${INK}"/>`; })}`; })
                    + many(30, function () { const x = r() * 768, y = r() * 560; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-8 30" stroke="#d8f3ee" stroke-width="5" stroke-linecap="round"/>`; })
                    + many(30, function (i) { return seal(r, 60 + (i % 6) * 130 + (Math.floor(i / 6) % 2) * 50 + r() * 40 - 20, 130 + Math.floor(i / 6) * 92 + r() * 40 - 20, 0.5, r() * 300 - 150, { whole: true }); })
                    + many(5, function (i) { const x = i * 190 + 4; return `<ellipse cx="${x}" cy="40" rx="130" ry="58" fill="#5d5a78" ${LINE}/>`; }) + `<path d="M-10-10h790v56H-10z" fill="#5d5a78"/>`,
                front: seal(r, 384, 560, 1.05, 0, { hat: '' }) + `<path d="M452 600V400" ${LINE}/><path d="M250 420c10-150 260-150 270 0-24-20-46-20-66 0-22-20-46-20-68 0-22-20-46-20-68 0-20-20-44-20-68 0z" transform="translate(50 0)" fill="#ee4327" ${LINE}/><path d="M-10 610h790v180H-10z" fill="#4a4860" ${LINE}/>`
            };
        },
        kaosConcert: function (r) {
            const lights = choose(r, [['#ee4327', '#ffb52e'], ['#d9659a', '#4a6fc4'], ['#2f8f8a', '#ffd84a']]);
            return {
                back: fill('#1b1238') + many(6, function (i) { return `<path d="M${i * 154} -10L${i * 154 - 150 + r() * 80} 600h190z" fill="${lights[i % 2]}" opacity=".5"/>`; })
                    + `<path d="M110 300h548v110H110z" fill="#5a3a4a" ${LINE}/>` + [20, 638].map(function (x) { return `<path d="M${x} 130h110v270H${x}z" fill="#2b2540" ${LINE}/><circle cx="${x + 55}" cy="190" r="34" fill="#8c86a8" ${LINE}/><circle cx="${x + 55}" cy="310" r="44" fill="#8c86a8" ${LINE}/>`; }).join('')
                    + [210, 384, 558].map(function (x, i) { return seal(r, x, 225, 1, i * 8 - 8, { hat: ['afro', 'shades', 'mop'][i] }) + `<g transform="translate(${x} 292) rotate(-28)"><path d="M20-7h100v14H20z" fill="#8a5a4a" ${LINE}/><path d="M-44 0c0-36 30-30 40-20s24-8 34 0 4 40-8 38-20-8-30 2-36 14-36-20z" fill="${lights[i % 2]}" ${LINE}/></g>`; }).join('')
                    + `<path d="M-10 372h790v300H-10z" fill="#5a3a4a" ${LINE}/>`,
                front: many(33, function (i) { const row = Math.floor(i / 11); return seal(r, i % 11 * 78 - 6 + (row % 2) * 36, 442 + row * 70 + r() * 26, 0.62 + row * 0.08, r() * 36 - 18); })
                    + seal(r, 200, 412, 0.72, 82, { whole: true }) + seal(r, 580, 418, 0.72, -80, { whole: true })
            };
        },
        kaosPyramid: function (r) {
            const [one, two] = choose(r, [['#ee4327', '#fff4dc'], ['#2f8f8a', '#ffd98a'], ['#5b2a7a', '#ffb52e']]);
            const lean = r() > 0.5 ? 1 : -1;
            return {
                back: fill(two) + many(12, function (i) { return `<path d="M384-60L${i * 128 - 340} 640h64z" fill="${one}"/>`; })
                    + `<path d="M-10 560q394-60 790 0v80H-10z" fill="#d9b679" ${LINE}/>`
                    + many(7, function (row) {
                        const n = row + 1;
                        return many(n, function (i) { return seal(r, 384 + (i - (n - 1) / 2) * 98 + lean * Math.pow(6 - row, 2) * 3, 92 + row * 76, 0.78, lean * (6 - row) * 4 + r() * 14 - 7, row ? undefined : { hat: 'crown' }); });
                    })
                    + many(4, function (i) { return seal(r, lean > 0 ? 640 + (i % 2) * 80 : 128 - (i % 2) * 80, 100 + i * 92, 0.55, r() * 360, { whole: true }); }),
                front: `<path d="M-10 606h790v190H-10z" fill="#c2271a" ${LINE}/>` + many(8, function (i) { return `<path d="M${i * 100 + 10} 612l18 26 18-26z" fill="#ffd84a" ${LINE}/>`; })
            };
        }
    };

    // Everything not listed here suits any number.
    const ONLY = { wanted: 0, iceberg: 0, king: 1, wedding: 2, musketeers: 3, crossing: 4, club: 5 };
    const KAOS_FROM = 4;
    function isKaos(theme) { return theme.startsWith('kaos'); }
    function settingsFor(count) {
        return Object.keys(THEMES).filter(function (t) {
            return isKaos(t) ? count >= KAOS_FROM : !(t in ONLY) || ONLY[t] === count;
        });
    }

    function pictureUrl(count, caption, seed, theme) {
        const r = random(seed);
        const scene = THEMES[theme](r);
        const lonely = count === 0;                       // zéro phoque: the only one who ever cries
        const shown = lonely ? 1 : Math.min(count, 25);
        const perRow = scene.inRow ? shown : Math.min(shown, Math.max(3, Math.ceil(Math.sqrt(shown * 1.6))));
        const rows = Math.ceil(shown / perRow);
        const width = lonely ? 230 : shown === 1 ? 400 : Math.min(290, 860 / perRow);
        const seals = scene.hideSeals || isKaos(theme) ? '' : many(shown, function (i) {
            const row = Math.floor(i / perRow);
            const inRow = Math.min(perRow, shown - row * perRow);
            const x = 384 + ((i % perRow) - (inRow - 1) / 2) * (690 / Math.max(perRow, 2)) - width / 2;
            const y = 612 - width * 1.08 - (rows - 1 - row) * width * 0.55 + r() * 18;
            const hats = scene.hats && scene.hats.filter(function (h) { return !lonely || !['shades', 'snorkel'].includes(h); });
            const look = { hat: scene.wear ? scene.wear[i] : hats ? choose(r, hats) || '' : undefined, sad: lonely };
            return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(width / 120).toFixed(3)}) rotate(${(r() * 12 - 6).toFixed(1)} 60 130)">${sealMarkup(Math.floor(r() * 1e6), look)}</g>`;
        });
        if (isKaos(theme)) caption = 'KAOS !';
        const size = isKaos(theme) ? 132 : Math.min(92, 1010 / caption.length);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 768" width="768" height="768">${scene.back}${seals}${scene.front}`
            + `<text x="384" y="${isKaos(theme) ? 738 : 716}" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-weight="900" font-size="${size.toFixed(0)}" fill="#fff4dc" stroke="${INK}" stroke-width="14" paint-order="stroke" stroke-linejoin="round">${escapeXml(caption)}</text></svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    // Deals the settings like cards, with a separate deck for every number: all
    // of them once before any comes back, and never the same one twice in a row.
    function dealer() {
        const decks = new Map();
        let last = null;
        return function (count) {
            let deck = decks.get(count);
            if (!deck || !deck.length) {
                deck = settingsFor(count);
                for (let i = deck.length - 1; i > 0; i -= 1) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [deck[i], deck[j]] = [deck[j], deck[i]];
                }
                // From four seals up, every other card is kaos until those run out.
                const wild = deck.filter(isKaos), calmer = deck.filter(function (t) { return !isKaos(t); });
                if (wild.length) {
                    deck = [];
                    while (wild.length || calmer.length) {
                        if (wild.length) deck.unshift(wild.pop());
                        if (calmer.length) deck.unshift(calmer.pop());
                    }
                }
                decks.set(count, deck);
            }
            if (deck[deck.length - 1] === last && deck.length > 1) deck.unshift(deck.pop());
            last = deck.pop();
            return last;
        };
    }

    return { setSeals, confetti, shake, phase, bark, pictureUrl, dealer, settingsFor };
})();
