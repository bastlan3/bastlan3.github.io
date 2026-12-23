// Stands in for the Supabase functions. The real ones are tested in seal_log_test.sql.
function memoryStorage() {
    const m = new Map();
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
}
function fakeServer() {
    const server = { people: new Map(), calls: [], down: false, loseAnswers: 0 };
    const fail = m => { throw new Error(m); };
    const who = k => server.people.get(k) || fail('unknown_key');
    const api = {
        claim_nickname({ p_nickname, p_key }) {
            const name = p_nickname.trim(); const mine = server.people.get(p_key);
            if (!name || name.length > 24) fail('bad_nickname');
            if (mine) return mine.nickname.toLowerCase() === name.toLowerCase() ? { nickname: mine.nickname } : fail('bad_key');
            if ([...server.people.values()].some(p => p.nickname.toLowerCase() === name.toLowerCase())) fail('nickname_taken');
            server.people.set(p_key, { nickname: name, events: new Map() });
            return { nickname: name };
        },
        get_my_log({ p_key }) { const p = who(p_key); return { nickname: p.nickname, events: [...p.events.values()] }; },
        add_seals({ p_key, p_events }) {
            const p = who(p_key);
            if (p_events.some(e => e.day > '2900')) fail('bad_events');
            p_events.forEach(e => { if (!p.events.has(e.id)) p.events.set(e.id, { ...e, created_at: new Date().toISOString(), undone_at: null }); });
            return p_events.length;
        },
        undo_seals({ p_key, p_id }) { const e = who(p_key).events.get(p_id); if (e) e.undone_at = new Date().toISOString(); return !!e; },
        delete_me({ p_key }) { who(p_key); return server.people.delete(p_key); }
    };
    server.handle = (name, args) => {
        server.calls.push(name);
        try { return { status: 200, body: JSON.parse(JSON.stringify(api[name](args))) }; }
        catch (e) { return { status: 400, body: { code: 'P0001', message: e.message } }; }
    };
    server.fetch = async (url, init) => {
        if (server.down) throw new TypeError('Failed to fetch');
        const r = server.handle(url.split('/').pop(), JSON.parse(init.body));
        if (server.loseAnswers > 0) { server.loseAnswers -= 1; throw new TypeError('Failed to fetch'); }
        return { ok: r.status === 200, json: async () => r.body };
    };
    return server;
}
module.exports = { fakeServer, memoryStorage };
