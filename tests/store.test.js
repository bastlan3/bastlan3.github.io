const test = require('node:test');
const assert = require('node:assert');
const { createSealStore } = require('../seal-store.js');
const { fakeServer, memoryStorage } = require('./fake-server.js');

test('works without a nickname, then uploads on claim, undone entries included', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    const a = s.add(1, '2026-12-22'); s.add(2, '2026-12-22'); s.undo(a.id); await s.sync();
    assert.equal(server.calls.length, 0);
    await s.claim('Bo', true);
    const [person] = server.people.values();
    assert.equal(person.events.size, 2); assert.ok(person.events.get(a.id).undone_at);
    assert.equal(s.status(), 'saved'); assert.equal(s.read().queue.length, 0);
});
test('claim can leave local seals behind', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    s.add(1, '2026-12-22'); await s.claim('Bo', false);
    assert.equal(s.read().events.length, 0);
});
test('a lost answer never loses the nickname or counts twice', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    server.loseAnswers = 1;
    await assert.rejects(s.claim('Bo', true), /offline/);
    await s.claim('Bo', true);
    server.loseAnswers = 1;
    s.add(1, '2026-12-22'); await s.sync();
    await s.sync();
    assert.equal(s.read().events.length, 1); assert.equal([...server.people.values()][0].events.size, 1);
});
test('after a lost claim, a different nickname still works', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    server.loseAnswers = 1;
    await assert.rejects(s.claim('Bo', true), /offline/);
    await s.claim('Else', true);
    assert.equal(s.read().nickname, 'Else');
});
test('offline work is kept and sent later', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    await s.claim('Bo', true); server.down = true;
    const e = s.add(3, '2026-12-22'); s.add(1, '2026-12-22'); s.undo(e.id); await s.sync();
    assert.equal(s.status(), 'offline'); assert.equal(s.read().events.length, 2);
    server.down = false; await s.sync();
    const [p] = server.people.values(); assert.equal(p.events.size, 2); assert.ok(p.events.get(e.id).undone_at);
});
test('a second device sees the same log, and can bring its own seals', async () => {
    const server = fakeServer();
    const one = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    const two = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    await one.claim('Bo', true); one.add(1, '2026-12-22'); await one.sync();
    two.add(2, '2026-12-22');
    const key = one.read().key;
    await two.adopt(key, await two.peek(key), true);
    await one.sync();
    assert.equal(one.read().events.length, 2); assert.equal(two.read().events.length, 2);
    await assert.rejects(two.peek('nope'), /unknown_key/);
});
test('one refused entry does not block the rest', async () => {
    const server = fakeServer(); const s = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    await s.claim('Bo', true);
    s.add(1, '2999-01-01'); s.add(1, '2026-12-22'); await s.sync();
    assert.equal(s.status(), 'saved'); assert.equal([...server.people.values()][0].events.size, 1);
    assert.ok(s.read().events.some(e => e.refused));
});
test('deleting clears both sides; the other device keeps its copy and is told', async () => {
    const server = fakeServer();
    const one = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    const two = createSealStore({ storage: memoryStorage(), fetch: server.fetch });
    await one.claim('Bo', true); one.add(1, '2026-12-22'); await one.sync();
    const key = one.read().key; await two.adopt(key, await two.peek(key), true);
    server.down = true; await assert.rejects(one.deleteEverything(), /offline/); assert.equal(one.read().nickname, 'Bo');
    server.down = false; await one.deleteEverything();
    assert.equal(server.people.size, 0); assert.equal(one.read().events.length, 0);
    await two.sync(); assert.equal(two.status(), 'gone'); assert.equal(two.read().events.length, 1);
});
test('storage being blocked is survivable', () => {
    const s = createSealStore({ storage: { getItem() { throw 1; }, setItem() { throw 1; } }, fetch: null });
    s.add(1, '2026-12-22'); assert.equal(s.read().events.length, 1);
});
