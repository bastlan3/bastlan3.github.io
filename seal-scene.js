'use strict';

/* Everything drawn: the seals, the sea, the splash and the confetti, plus the
 * full pictures the page draws on request. */
const SealScene = (function () {
    const INK = '#14112b';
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
        return '';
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
        const mouth = laughing
            ? `<path d="M47 74c4 5 22 5 26 0 2 18-5 24-13 24s-15-6-13-24z" fill="#5a1226" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M52 88c4-5 12-5 16 0-2 6-14 6-16 0z" fill="#ff7a70"/>`
            : `<path d="M60 70v7c-4 6-11 6-14 2m14-2c4 6 11 6 14 2" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
        return `<path d="M10 140C12 60 26 20 60 20s48 40 50 120z" fill="${coat}"/>`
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
            + (sad ? `<path d="M36 62c-6 9-7 16 0 16s6-7 0-16z" fill="#8fd8f0" stroke="${INK}" stroke-width="2.5"/><path d="M30 38l16-5M90 38l-16-5" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : '')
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
     * Eight settings; the seed varies colours, seals, hats and details. */

    function escapeXml(text) {
        return text.replace(/[<>&"']/g, function (c) { return `&#${c.charCodeAt(0)};`; });
    }
    function many(count, draw) { return Array.from({ length: count }, function (_, i) { return draw(i); }).join(''); }
    const LINE = `stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
    const BRIGHT = ['#ee4327', '#ffb52e', '#2f8f8a', '#fff4dc', '#ff8fa0', '#4a6fc4'];
    const WAVES = 'M-40 600q34-34 68 0t68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0 68 0V800H-40z';

    function fill(colour) { return `<rect width="768" height="768" fill="${colour}"/>`; }
    function choose(r, list) { return list[Math.floor(r() * list.length)]; }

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
        }
    };

    function pictureUrl(count, caption, seed, theme) {
        const r = random(seed);
        const scene = THEMES[theme](r);
        const lonely = count === 0;                       // zéro phoque: one of them minds
        const shown = lonely ? 1 : Math.min(count, 25);
        const perRow = Math.min(shown, Math.max(3, Math.ceil(Math.sqrt(shown * 1.6))));
        const rows = Math.ceil(shown / perRow);
        const width = lonely ? 230 : shown === 1 ? 400 : Math.min(290, 860 / perRow);
        const seals = many(shown, function (i) {
            const row = Math.floor(i / perRow);
            const inRow = Math.min(perRow, shown - row * perRow);
            const x = 384 + ((i % perRow) - (inRow - 1) / 2) * (690 / Math.max(perRow, 2)) - width / 2;
            const y = 612 - width * 1.08 - (rows - 1 - row) * width * 0.55 + r() * 18;
            const look = { hat: scene.hats ? choose(r, scene.hats) : undefined, sad: lonely };
            return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(width / 120).toFixed(3)}) rotate(${(r() * 12 - 6).toFixed(1)} 60 130)">${sealMarkup(Math.floor(r() * 1e6), look)}</g>`;
        });
        const size = Math.min(92, 1150 / caption.length);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 768" width="768" height="768">${scene.back}${seals}${scene.front}`
            + `<text x="384" y="716" text-anchor="middle" font-family="Impact, 'Arial Black', sans-serif" font-weight="900" font-size="${size.toFixed(0)}" fill="#fff4dc" stroke="${INK}" stroke-width="14" paint-order="stroke" stroke-linejoin="round">${escapeXml(caption)}</text></svg>`;
        return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    // Deals the settings like cards: all of them once before any comes back,
    // and never the same one twice in a row.
    function dealer() {
        let deck = [];
        let last = null;
        return function () {
            if (!deck.length) {
                deck = Object.keys(THEMES);
                for (let i = deck.length - 1; i > 0; i -= 1) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [deck[i], deck[j]] = [deck[j], deck[i]];
                }
                if (deck[deck.length - 1] === last) deck.unshift(deck.pop());
            }
            last = deck.pop();
            return last;
        };
    }

    return { setSeals, confetti, shake, phase, bark, pictureUrl, dealer, THEMES: Object.keys(THEMES) };
})();
