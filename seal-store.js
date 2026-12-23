'use strict';

/* The seal log: kept in this browser, and copied to Supabase once the visitor
 * has a nickname. Every change is written here first and queued, so the page
 * works offline and the queue empties when the connection returns. Events carry
 * an id made here, so sending the same one twice never counts twice. */
const SEAL_API = 'https://uwrzlurttigvcpxnexcd.supabase.co/rest/v1/rpc/';
// Publishable by design. It only opens the functions in supabase/migrations,
// and those all ask for the visitor's own secret key.
const SEAL_API_KEY = 'sb_publishable_-dqvjT1aPYRaDP_ey9-Szg_IPmPbSXH';

function createSealStore(options) {
    const storage = options.storage;
    const send = options.fetch;
    const STORAGE_KEY = 'sealday:v2';
    const BATCH = 200;
    const listeners = [];
    let memory = null;           // used when the browser refuses to store anything
    let status = 'local';        // local | syncing | saved | offline | busy | gone
    let running = null;
    let again = false;

    function blank() { return { nickname: null, key: null, pendingKey: null, events: [], queue: [] }; }

    // Always read before changing: another tab may have written since.
    function load() {
        try {
            const raw = storage.getItem(STORAGE_KEY);
            if (raw) return Object.assign(blank(), JSON.parse(raw));
        } catch (error) { /* unreadable or blocked: fall through */ }
        return memory ? JSON.parse(memory) : blank();
    }
    function save(state) {
        memory = JSON.stringify(state);
        try { storage.setItem(STORAGE_KEY, memory); } catch (error) { /* private browsing or full */ }
        notify();
    }
    function notify() { listeners.forEach(function (fn) { fn(); }); }
    function setStatus(next) { if (status !== next) { status = next; notify(); } }

    function newKey() {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        return Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    function newId() {
        if (crypto.randomUUID) return crypto.randomUUID();
        const h = newKey();
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
    }

    // Rejects with an Error whose message is a code: one of the database's own
    // (unknown_key, nickname_taken, …) or "offline".
    async function call(name, args) {
        let response;
        try {
            response = await send(SEAL_API + name, {
                method: 'POST',
                headers: { apikey: SEAL_API_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify(args)
            });
        } catch (error) {
            throw new Error('offline');
        }
        const body = await response.json().catch(function () { return null; });
        if (response.ok) return body;
        const known = ['unknown_key', 'nickname_taken', 'bad_nickname', 'bad_key', 'bad_events', 'too_many'];
        throw new Error(body && known.includes(body.message) ? body.message : 'offline');
    }

    function add(amount, day, note, seenAt) {
        const state = load();
        const event = {
            id: newId(), amount: amount, day: day, note: (note || '').trim().slice(0, 140),
            seen_at: seenAt || null, created_at: new Date().toISOString(), undone_at: null
        };
        state.events.push(event);
        if (state.key) state.queue.push({ type: 'add', id: event.id });
        save(state);
        sync();
        return event;
    }

    function undo(id) {
        const state = load();
        const event = state.events.find(function (e) { return e.id === id; });
        if (!event || event.undone_at) return;
        event.undone_at = new Date().toISOString();
        if (state.key) state.queue.push({ type: 'undo', id: id });
        save(state);
        sync();
    }

    function queueEverything(state) {
        state.queue = [];
        state.events.forEach(function (e) {
            state.queue.push({ type: 'add', id: e.id });
            if (e.undone_at) state.queue.push({ type: 'undo', id: e.id });
        });
    }

    async function claim(nickname, keepLocal) {
        let state = load();
        // Kept until the answer arrives: if it gets lost, the retry sends the
        // same key and the nickname is still ours.
        if (!state.pendingKey) { state.pendingKey = newKey(); save(state); }
        const key = state.pendingKey;
        let result;
        try {
            result = await call('claim_nickname', { p_nickname: nickname, p_key: key });
        } catch (error) {
            if (error.message === 'bad_key') {   // an earlier, different attempt did get through
                state = load(); state.pendingKey = null; save(state);
                return claim(nickname, keepLocal);
            }
            throw error;
        }
        state = load();
        state.nickname = result.nickname;
        state.key = key;
        state.pendingKey = null;
        if (!keepLocal) state.events = [];
        queueEverything(state);
        save(state);
        return sync();
    }

    // Opens the history a device link points to. Changes nothing if it fails.
    async function peek(key) { return call('get_my_log', { p_key: key }); }
    function adopt(key, log, keepLocal) {
        const state = load();
        const mine = keepLocal && !state.key ? state.events : [];
        state.key = key;
        state.nickname = log.nickname;
        state.pendingKey = null;
        state.events = mine;
        queueEverything(state);
        state.events = log.events.concat(mine);
        save(state);
        return sync();
    }

    async function push(state) {
        const byId = new Map(state.events.map(function (e) { return [e.id, e]; }));
        const adds = state.queue.filter(function (q) { return q.type === 'add' && byId.has(q.id); });
        for (let i = 0; i < adds.length; i += BATCH) {
            await sendAdds(state.key, adds.slice(i, i + BATCH), byId);
        }
        for (const op of state.queue.filter(function (q) { return q.type === 'undo'; })) {
            await call('undo_seals', { p_key: state.key, p_id: op.id });
            settle(state.key, [op]);
        }
    }

    async function sendAdds(key, ops, byId) {
        const events = ops.map(function (q) {
            const e = byId.get(q.id);
            return { id: e.id, amount: e.amount, day: e.day, note: e.note, seen_at: e.seen_at };
        });
        try {
            await call('add_seals', { p_key: key, p_events: events });
        } catch (error) {
            if (error.message !== 'bad_events') throw error;
            // One bad entry must not hold up the others.
            if (ops.length > 1) {
                for (const op of ops) await sendAdds(key, [op], byId);
                return;
            }
            const state = load();
            const refused = state.events.find(function (e) { return e.id === ops[0].id; });
            if (refused) refused.refused = true;
            save(state);
        }
        settle(key, ops);
    }

    // Takes finished work off the queue, leaving whatever was added meanwhile.
    function settle(key, ops) {
        const state = load();
        if (state.key !== key) return;
        state.queue = state.queue.filter(function (q) {
            return !ops.some(function (o) { return o.type === q.type && o.id === q.id; });
        });
        save(state);
    }

    function sync() {
        if (running) { again = true; return running; }
        running = (async function () {
            do { again = false; await syncOnce(); } while (again);
        })().finally(function () { running = null; });
        return running;
    }

    async function syncOnce() {
        const state = load();
        if (!state.key) { setStatus(status === 'gone' ? 'gone' : 'local'); return; }
        setStatus('syncing');
        try {
            await push(state);
            const log = await call('get_my_log', { p_key: state.key });
            const now = load();
            if (now.key !== state.key) return;
            const known = new Map(log.events.map(function (e) { return [e.id, e]; }));
            const waiting = new Set(now.queue.map(function (q) { return `${q.type}:${q.id}`; }));
            now.events.forEach(function (e) {
                if (waiting.has(`undo:${e.id}`) && known.has(e.id)) known.get(e.id).undone_at = e.undone_at;
                if (!known.has(e.id) && (waiting.has(`add:${e.id}`) || e.refused)) known.set(e.id, e);
            });
            now.events = Array.from(known.values());
            now.nickname = log.nickname;
            save(now);
            setStatus('saved');
        } catch (error) {
            if (error.message === 'unknown_key') {
                // Deleted from another device. This copy stays until the visitor decides.
                const now = load();
                if (now.key === state.key) {
                    now.key = null; now.nickname = null; now.queue = [];
                    save(now);
                }
                setStatus('gone');
            } else {
                setStatus(error.message === 'too_many' ? 'busy' : 'offline');
            }
        }
    }

    async function deleteEverything() {
        const state = load();
        if (state.key) {
            try {
                await call('delete_me', { p_key: state.key });
            } catch (error) {
                if (error.message !== 'unknown_key') throw error;   // already gone is fine
            }
        }
        save(blank());
        setStatus('local');
    }

    return {
        read: load,
        status: function () { return status; },
        onChange: function (fn) { listeners.push(fn); },
        changedElsewhere: function (key) { if (key === STORAGE_KEY || key === null) notify(); },
        add, undo, claim, peek, adopt, sync, deleteEverything
    };
}

if (typeof module !== 'undefined') module.exports = { createSealStore };
