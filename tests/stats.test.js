const test = require('node:test');
const assert = require('node:assert');
const S = require('../seal-stats.js');
let n = 0;
const ev = (day, amount = 1, extra = {}) => ({ id: String(n++), day, amount, note: '', seen_at: null, created_at: '', undone_at: null, ...extra });

test('empty history', () => {
    const s = S.summarise([], '2026-12-22');
    assert.equal(s.total, 0); assert.equal(s.record, null); assert.equal(s.average, 0);
    assert.ok(S.badges(s).every(b => !b.earned));
});
test('one day', () => {
    const s = S.summarise([ev('2026-12-22', 2), ev('2026-12-22')], '2026-12-22');
    assert.deepEqual([s.total, s.today, s.average, s.sealFreeDays, s.currentStreak], [3, 3, 3, 0, 1]);
});
test('gaps, streaks and seal-free days', () => {
    const s = S.summarise(['2026-01-30', '2026-01-31', '2026-02-01', '2026-02-04'].map(d => ev(d)), '2026-02-05');
    assert.equal(s.longestStreak, 3);
    assert.equal(s.currentStreak, 1, 'an unfinished today does not break the streak');
    assert.equal(s.trackedDays, 7);
    assert.equal(s.sealFreeDays, 2, 'today is not counted as seal-free yet');
    assert.equal(S.summarise([ev('2026-02-03')], '2026-02-05').currentStreak, 0);
});
test('days stay whole across clock changes and leap years', () => {
    assert.equal(S.addDays('2026-03-28', 2), '2026-03-30');
    assert.equal(S.addDays('2026-10-24', 2), '2026-10-26');
    assert.equal(S.addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(S.summarise(['2026-03-28', '2026-03-29', '2026-03-30'].map(d => ev(d)), '2026-03-30').currentStreak, 3);
});
test('undone entries do not count', () => {
    const s = S.summarise([ev('2026-12-20', 9, { undone_at: 'x' }), ev('2026-12-22')], '2026-12-22');
    assert.equal(s.total, 1); assert.equal(s.trackedDays, 1); assert.equal(s.record.count, 1);
});
test('favourites; unknown times are left out of the hour', () => {
    const at = new Date(2026, 11, 22, 15, 5).toISOString();
    const s = S.summarise([ev('2026-12-21', 9), ev('2026-12-22', 1, { seen_at: at })], '2026-12-22');
    assert.equal(s.favouriteWeekday, 1); assert.equal(s.favouriteHour, 15);
    assert.equal(S.summarise([ev('2026-12-21')], '2026-12-22').favouriteHour, null);
});
test('last days', () => {
    const d = S.lastDays([ev('2026-12-22', 4)], '2026-12-22', 30);
    assert.equal(d.length, 30); assert.equal(d[0].day, '2026-11-23'); assert.equal(d[29].count, 4);
});
test('csv escapes quotes and defuses formulas', () => {
    const csv = S.toCsv([ev('2026-12-22', 1, { note: 'a "b", c' }), ev('2026-12-22', 1, { note: '=1+1' })]);
    assert.match(csv, /"a ""b"", c"/); assert.match(csv, /,'=1\+1,/);
});
