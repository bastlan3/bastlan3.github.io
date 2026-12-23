'use strict';

/* Seal Day: the page itself. The log lives in seal-store.js, the sums in
 * seal-stats.js and the drawings in seal-scene.js. */

const LOG_PAGE = 10;

/* --- seal lore ----------------------------------------------------------- */

const FRENCH_NUMBERS = [
    'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six',
    'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function phoques(count) {
    const number = FRENCH_NUMBERS[count] || String(count);
    // zéro takes the singular in French, same as un.
    return count <= 1 ? `${number} phoque` : `${number} phoques`;
}

function seals(count) { return count === 1 ? '1 seal' : `${count.toLocaleString('en')} seals`; }

// The five pictures that ship with the site. Anything above three is kaos.
function localImageFor(count) {
    if (count <= 0) return 'images/cry.jpeg';
    if (count === 1) return 'images/oneseal.jpeg';
    if (count === 2) return 'images/twoseal.jpeg';
    if (count === 3) return 'images/threeseal.jpeg';
    return 'images/kaos.jpeg';
}

function capitalise(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

function captionFor(count) {
    const head = capitalise(phoques(count));
    if (count <= 0) return `${head}. Not a single one given.`;
    if (count >= 4) return `${head}. C'est le kaos.`;
    return `${head}.`;
}

function longDay(day) {
    const [y, m, d] = day.split('-').map(Number);
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    if (y !== new Date().getFullYear()) options.year = 'numeric';
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', options);
}
function shortDay(day) {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const ERRORS = {
    offline: 'The seal database did not answer. Try again in a moment.',
    nickname_taken: 'That nickname is taken. Try another, or open your device link if it is yours.',
    bad_nickname: 'Use 1 to 24 characters for the nickname.',
    too_many: 'Too many requests right now. Try again in an hour.',
    unknown_key: 'That device link does not open any history. It may have been deleted.'
};
function explain(error) { return ERRORS[error.message] || ERRORS.offline; }

/* --- the page ------------------------------------------------------------ */

document.addEventListener('DOMContentLoaded', function () {
    const $ = function (id) { return document.getElementById(id); };
    let sealImage = $('sealImage');
    let blockedStorage = null;
    try { blockedStorage = window.localStorage; } catch (error) { /* cookies refused */ }
    const storage = blockedStorage || { getItem: function () { return null; }, setItem: function () {} };
    const store = createSealStore({ storage: storage, fetch: window.fetch.bind(window) });

    let today = SealStats.localDay(new Date());
    let previousCount = null;
    let earned = null;           // medals seen so far, to announce only new ones
    let logDays = LOG_PAGE;
    let request = 0;             // cancels an image load when a newer one starts
    let soundOn = false;
    let toastTimer = null;

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }
    function say(id, message) {
        $(id).textContent = message || '';
        $(id).hidden = !message;
    }
    function toast(message) {
        say('toast', message);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { say('toast', ''); }, 4500);
    }

    /* --- the picture --- */

    // Loads off-screen first, so the current picture stays up until the next
    // one is ready. A newer request overtakes an older one still loading.
    function displayImage(url, alt) {
        const token = ++request;
        const next = new Image();
        next.id = 'sealImage';
        next.alt = alt;
        next.width = next.height = 640;
        next.onload = next.onerror = function () {
            if (token !== request) return;
            sealImage.replaceWith(next);
            sealImage = next;
        };
        next.src = url;
    }

    function showOriginal(count) {
        $('restoreBtn').hidden = true;
        displayImage(localImageFor(count), captionFor(count));
    }

    const nextTheme = SealScene.dealer();
    function drawPicture() {
        const count = previousCount;
        const title = phoques(count).toUpperCase();
        const seed = Math.floor(Math.random() * 1000000000);
        displayImage(SealScene.pictureUrl(count, title, seed, nextTheme(count)), `New picture for ${phoques(count)}`);
        $('restoreBtn').hidden = false;
    }

    /* --- rendering --- */

    function render() {
        const state = store.read();
        const summary = SealStats.summarise(state.events, today);
        const count = summary.today;

        if (count !== previousCount) {
            const before = previousCount;
            previousCount = count;
            $('count').textContent = count.toLocaleString('en');
            $('caption').textContent = captionFor(count);
            showOriginal(count);
            SealScene.setSeals($('sea'), count);
            document.body.classList.toggle('kaos', count >= 4);
            if (before !== null && before < 4 && count >= 4) {
                SealScene.shake($('poster'));
                SealScene.confetti();
            }
        }
        $('undoBtn').disabled = !lastToday(state);
        renderLog(state);
        renderStats(state, summary);
        renderMe(state);
    }

    function lastToday(state) {
        return state.events.filter(function (e) { return e.day === today && !e.undone_at; })
            .sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; })[0];
    }

    function renderLog(state) {
        const byDay = new Map();
        state.events.forEach(function (e) {
            if (!byDay.has(e.day)) byDay.set(e.day, []);
            byDay.get(e.day).push(e);
        });
        const days = Array.from(byDay.keys()).sort().reverse();
        const list = $('logList');
        const focused = document.activeElement && document.activeElement.dataset.undo;
        list.replaceChildren();
        if (!days.length) list.append(make('p', 'empty', 'No seals yet. The sea is waiting.'));

        days.slice(0, logDays).forEach(function (day) {
            const entries = byDay.get(day).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; });
            const total = SealStats.dailyTotals(entries).get(day) || 0;
            const group = make('div', 'log-day');
            const head = make('h3', '', day === today ? 'Today' : longDay(day));
            head.append(make('span', 'log-total', seals(total)));
            const rows = make('ul');
            entries.forEach(function (e) { rows.append(logRow(e)); });
            group.append(head, rows);
            list.append(group);
        });
        $('moreBtn').hidden = days.length <= logDays;
        if (focused) {
            const again = list.querySelector(`[data-undo="${focused}"]`);
            if (again) again.focus();
        }
    }

    function logRow(e) {
        const row = make('li', e.undone_at ? 'undone' : '');
        const time = e.seen_at
            ? new Date(e.seen_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
            : 'No time';
        const when = make('span', 'log-time', time);
        if (!e.seen_at) when.title = 'Filled in afterwards';
        row.append(when, make('span', 'log-amount', `+${e.amount}`), make('span', 'log-note', e.note));
        if (e.refused) row.append(make('span', 'log-flag', 'Not saved online'));
        if (e.undone_at) {
            row.append(make('span', 'log-flag', 'Undone'));
        } else {
            const button = make('button', 'link', 'Undo');
            button.type = 'button';
            button.dataset.undo = e.id;
            button.setAttribute('aria-label', `Undo ${seals(e.amount)}, ${e.seen_at ? time : longDay(e.day)}`);
            row.append(button);
        }
        return row;
    }

    function level(count) { return String(Math.min(4, count)); }

    function renderStats(state, s) {
        const hour = s.favouriteHour;
        const tiles = [
            ['Seals in total', s.total.toLocaleString('en')],
            ['Average per day', s.average.toFixed(1)],
            ['Record day', s.record ? s.record.count.toLocaleString('en') : 'None yet', s.record ? shortDay(s.record.day) : ''],
            ['Current streak', s.currentStreak === 1 ? '1 day' : `${s.currentStreak} days`, `Longest: ${s.longestStreak}`],
            ['Seal-free days', s.sealFreeDays.toLocaleString('en'), s.trackedDays ? `out of ${s.trackedDays}` : ''],
            ['Prime seal time', s.favouriteWeekday === null ? 'None yet' : WEEKDAYS[s.favouriteWeekday],
                hour === null ? '' : `around ${String(hour).padStart(2, '0')}:00`]
        ];
        $('tiles').replaceChildren.apply($('tiles'), tiles.map(function (t) {
            const tile = make('div', 'tile');
            tile.append(make('dt', '', t[0]), make('dd', '', t[1]));
            if (t[2]) tile.append(make('dd', 'tile-extra', t[2]));
            return tile;
        }));

        const month = SealStats.lastDays(state.events, today, 30);
        const max = Math.max.apply(null, month.map(function (d) { return d.count; }));
        const scale = Math.max(4, max);
        const plot = make('div', 'plot');
        plot.setAttribute('role', 'img');
        plot.setAttribute('aria-label', `Last 30 days: ${seals(month.reduce(function (n, d) { return n + d.count; }, 0))}, at most ${max} in a day.`);
        const peak = max > 0 ? month.map(function (d) { return d.count; }).lastIndexOf(max) : -1;
        month.forEach(function (d, i) {
            const slot = make('div', 'slot');
            slot.dataset.tip = `${longDay(d.day)}: ${seals(d.count)}`;
            const bar = make('div', 'bar');
            bar.style.height = `${(d.count / scale) * 100}%`;
            if (i === peak) bar.append(make('span', 'peak', d.count.toLocaleString('en')));
            slot.append(bar);
            plot.append(slot);
        });
        const axis = make('div', 'axis');
        [0, 10, 20, 29].forEach(function (i) {
            axis.append(make('span', '', i === 29 ? 'Today' : shortDay(month[i].day)));
        });
        $('bars').replaceChildren(plot, axis);

        renderYear(state);

        const totals = SealStats.dailyTotals(state.events);
        const rows = Array.from(totals.keys()).sort().reverse().map(function (day) {
            const row = make('tr');
            row.append(make('td', '', day), make('td', '', totals.get(day).toLocaleString('en')));
            return row;
        });
        $('dayTable').replaceChildren.apply($('dayTable'), rows);

        const medals = SealStats.badges(s);
        $('medals').replaceChildren.apply($('medals'), medals.map(function (b) {
            const item = make('li', b.earned ? 'earned' : '');
            item.append(make('strong', '', b.name), make('span', '', b.how), make('em', '', b.earned ? 'Earned' : 'Not yet'));
            return item;
        }));
        const now = new Set(medals.filter(function (b) { return b.earned; }).map(function (b) { return b.id; }));
        if (earned) {
            const fresh = medals.filter(function (b) { return b.earned && !earned.has(b.id); });
            if (fresh.length) toast(`New medal: ${fresh.map(function (b) { return b.name; }).join(', ')}`);
        }
        earned = now;
    }

    // Weeks run Monday to Sunday, one column each, ending with this week.
    function renderYear(state) {
        const year = $('year');
        const sinceMonday = (SealStats.weekday(today) + 6) % 7;
        const days = SealStats.lastDays(state.events, today, 52 * 7 + sinceMonday + 1);
        const nodes = [];
        days.forEach(function (d, i) {
            if (i % 7 === 0) {
                const starts = days.slice(i, i + 7).find(function (x) { return x.day.endsWith('-01'); });
                const label = make('span', 'month', starts ? shortDay(starts.day).split(' ')[1] : '');
                label.style.gridColumn = String(i / 7 + 1);
                nodes.push(label);
            }
            const cell = make('i');
            cell.dataset.level = level(d.count);
            cell.dataset.tip = `${longDay(d.day)}: ${seals(d.count)}`;
            cell.style.gridColumn = String(Math.floor(i / 7) + 1);
            cell.style.gridRow = String((i % 7) + 2);
            nodes.push(cell);
        });
        const first = !year.childElementCount;
        year.setAttribute('role', 'img');
        year.setAttribute('aria-label', 'One square per day, darker with more seals. The table below has the same numbers.');
        year.replaceChildren.apply(year, nodes);
        if (first) $('yearScroll').scrollLeft = $('yearScroll').scrollWidth;
    }

    const SAVED = {
        syncing: 'Saving…',
        saved: 'Saved online.',
        offline: 'Offline. Your seals are safe on this device and will be sent later.',
        busy: 'Daily limit reached. New seals stay on this device and will be sent later.',
        gone: 'This log was deleted from another device. This browser still has its copy.'
    };
    function renderMe(state) {
        const known = !!state.key;
        const status = store.status();
        $('anonymous').hidden = known;
        $('known').hidden = !known;
        $('whoName').textContent = state.nickname || '';
        $('meLink').textContent = state.nickname || 'Me';
        $('savedLine').textContent = known
            ? `${state.nickname}'s log. ${SAVED[status] || ''}`
            : SAVED[status] || 'Your log is only on this device. Pick a nickname below to keep it safe.';
        $('keepRow').hidden = !state.events.length;
        $('keepText').textContent = 'Bring along the seals already logged on this device (otherwise they are removed)';
        $('deleteBtn').disabled = !known && !state.events.length;
        $('exportBtn').disabled = !state.events.length;
    }

    /* --- events --- */

    function addNow(amount) {
        checkDay();
        const input = $('note');
        store.add(amount, today, input.value, new Date().toISOString());
        input.value = '';
        if (soundOn) SealScene.bark();
    }
    document.querySelectorAll('[data-add]').forEach(function (button) {
        button.addEventListener('click', function () { addNow(Number(button.dataset.add)); });
    });
    $('note').addEventListener('keydown', function (event) {
        if (event.key === 'Enter' && !event.isComposing) addNow(1);
    });
    $('undoBtn').addEventListener('click', function () {
        const last = lastToday(store.read());
        if (last) store.undo(last.id);
    });
    $('logList').addEventListener('click', function (event) {
        const id = event.target.dataset.undo;
        if (id) store.undo(id);
    });
    $('moreBtn').addEventListener('click', function () { logDays += LOG_PAGE * 3; renderLog(store.read()); });
    $('pictureBtn').addEventListener('click', drawPicture);
    $('restoreBtn').addEventListener('click', function () { showOriginal(previousCount); });
    $('soundBtn').addEventListener('click', function () {
        soundOn = !soundOn;
        this.setAttribute('aria-pressed', String(soundOn));
        this.textContent = soundOn ? 'Sound on' : 'Sound off';
        if (soundOn) SealScene.bark();
    });

    $('pastForm').addEventListener('submit', function (event) {
        event.preventDefault();
        const day = $('pastDay').value;
        const amount = Number($('pastAmount').value);
        store.add(amount, day, $('pastNote').value, null);
        toast(`${seals(amount)} added to ${day === today ? 'today' : longDay(day)}`);
        $('pastNote').value = '';
    });

    $('claimForm').addEventListener('submit', async function (event) {
        event.preventDefault();
        const button = this.querySelector('button');
        button.disabled = true;
        say('meStatus', '');
        try {
            await store.claim($('nickname').value, $('keepLocal').checked);
            say('meStatus', 'The nickname is yours. Copy the device link now and keep it safe.');
            $('copyLinkBtn').focus();
        } catch (error) {
            say('meStatus', explain(error));
        }
        button.disabled = false;
    });

    $('copyLinkBtn').addEventListener('click', async function () {
        const link = `${location.href.split('#')[0]}#device=${store.read().key}`;
        try {
            await navigator.clipboard.writeText(link);
            say('meStatus', 'Device link copied.');
        } catch (error) {
            $('linkField').hidden = false;
            $('linkField').value = link;
            $('linkField').select();
            say('meStatus', 'Copy the link from the box above.');
        }
    });

    $('exportBtn').addEventListener('click', function () {
        const url = URL.createObjectURL(new Blob(['\ufeff', SealStats.toCsv(store.read().events)], { type: 'text/csv' }));
        const link = make('a');
        link.href = url;
        link.download = `seals-${today}.csv`;
        link.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    });

    document.querySelectorAll('dialog [data-close]').forEach(function (button) {
        button.addEventListener('click', function () { button.closest('dialog').close(); });
    });
    $('deleteBtn').addEventListener('click', function () {
        const state = store.read();
        $('deleteText').textContent = state.key
            ? `This removes ${state.nickname}'s nickname and whole log, here and online. It cannot be undone.`
            : 'This removes the log from this device. It cannot be undone.';
        say('deleteStatus', '');
        $('deleteDialog').showModal();
    });
    $('deleteConfirm').addEventListener('click', async function () {
        this.disabled = true;
        try {
            await store.deleteEverything();
            $('deleteDialog').close();
            $('linkField').hidden = true;
            $('linkField').value = '';
            say('meStatus', 'Everything is deleted.');
        } catch (error) {
            say('deleteStatus', `Nothing was deleted. ${explain(error)}`);
        }
        this.disabled = false;
    });

    /* --- device links --- */

    async function openDeviceLink() {
        const match = location.hash.match(/^#device=([0-9a-f]{64})$/);
        if (!match) return;
        // Out of the address bar and the history right away: it is a key.
        history.replaceState(null, '', location.pathname + location.search);
        const key = match[1];
        const state = store.read();
        if (state.key === key) { toast(`This is already ${state.nickname}'s log`); return; }
        let log;
        try { log = await store.peek(key); } catch (error) { toast(explain(error)); return; }

        const extra = !state.key && state.events.length > 0;
        $('adoptTitle').textContent = `Open ${log.nickname}'s log here?`;
        $('adoptText').textContent = state.key
            ? `This browser currently holds ${state.nickname}'s log. Copy that device link first, or this browser will lose access to it.`
            : 'This browser will be able to see and change it.';
        $('adoptKeepRow').hidden = !extra;
        $('adoptKeep').checked = true;
        $('adoptKeepText').textContent = 'Add the seals already logged on this device (otherwise they are removed)';
        $('adoptConfirm').onclick = function () {
            $('adoptDialog').close();
            store.adopt(key, log, extra && $('adoptKeep').checked);
        };
        $('adoptDialog').showModal();
    }

    /* --- chart tooltip --- */

    const tip = $('tip');
    function moveTip(event) {
        const text = event.target.dataset && event.target.closest('[data-tip]') && event.target.closest('[data-tip]').dataset.tip;
        tip.hidden = !text;
        if (!text) return;
        tip.textContent = text;
        const width = tip.offsetWidth;
        tip.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, event.clientX - width / 2))}px`;
        tip.style.top = `${event.clientY - tip.offsetHeight - 14}px`;
    }
    ['bars', 'year'].forEach(function (id) {
        $(id).addEventListener('pointermove', moveTip);
        $(id).addEventListener('pointerdown', moveTip);
        $(id).addEventListener('pointerleave', function () { tip.hidden = true; });
    });
    window.addEventListener('scroll', function () { tip.hidden = true; }, { passive: true });

    /* --- time passing --- */

    function checkDay() {
        const now = new Date();
        document.body.dataset.sky = SealScene.phase(now.getHours());
        const day = SealStats.localDay(now);
        $('pastDay').max = day;
        if (day !== today) { today = day; render(); }
    }
    setInterval(checkDay, 15000);
    setInterval(function () { if (!document.hidden) store.sync(); }, 120000);
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { checkDay(); store.sync(); }
    });
    window.addEventListener('online', function () { store.sync(); });
    window.addEventListener('storage', function (event) { store.changedElsewhere(event.key); });
    window.addEventListener('hashchange', openDeviceLink);

    /* --- background life --- */

    const ambient = SealAmbient.create($('scene'), $('sea'));
    SealAmbient.current = ambient;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = false;
    try { paused = storage.getItem('sealday:paused') === '1'; } catch (error) { /* blocked */ }
    function applyMotion() {
        $('motionBtn').hidden = reduced.matches;
        $('motionBtn').textContent = paused ? 'Play animations' : 'Pause animations';
        document.body.classList.toggle('still', paused);
        ambient.setOn(!paused && !reduced.matches);
    }
    $('motionBtn').addEventListener('click', function () {
        paused = !paused;
        try { storage.setItem('sealday:paused', paused ? '1' : '0'); } catch (error) { /* blocked */ }
        applyMotion();
    });
    reduced.addEventListener('change', applyMotion);

    /* --- start --- */

    applyMotion();
    checkDay();
    $('pastDay').value = SealStats.addDays(today, -1);
    store.onChange(render);
    render();
    store.sync();
    openDeviceLink();
});
