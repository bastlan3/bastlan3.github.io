'use strict';

/* Pure functions over the seal log. No page, no network, no clock: whoever
 * calls says what "today" is, which is what makes this testable.
 * Days are 'YYYY-MM-DD' strings in the visitor's own time zone. */
const SealStats = (function () {
    function pad(n) { return String(n).padStart(2, '0'); }

    function localDay(date) {
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    }

    // Through UTC on purpose: local days are 23 or 25 hours long twice a year.
    function toUtc(day) {
        const [y, m, d] = day.split('-').map(Number);
        return Date.UTC(y, m - 1, d);
    }
    function addDays(day, n) {
        return new Date(toUtc(day) + n * 86400000).toISOString().slice(0, 10);
    }
    function daysBetween(from, to) { return Math.round((toUtc(to) - toUtc(from)) / 86400000); }
    function weekday(day) { return new Date(toUtc(day)).getUTCDay(); }   // 0 = Sunday

    function live(events) { return events.filter(function (e) { return !e.undone_at; }); }

    function dailyTotals(events) {
        const totals = new Map();
        live(events).forEach(function (e) { totals.set(e.day, (totals.get(e.day) || 0) + e.amount); });
        return totals;
    }

    function lastDays(events, today, count) {
        const totals = dailyTotals(events);
        return Array.from({ length: count }, function (_, i) {
            const day = addDays(today, i - count + 1);
            return { day: day, count: totals.get(day) || 0 };
        });
    }

    // Index of the biggest value, or null when everything is zero.
    function top(values) {
        const max = Math.max.apply(null, values);
        return max > 0 ? values.indexOf(max) : null;
    }

    function summarise(events, today) {
        const totals = dailyTotals(events);
        const days = Array.from(totals.keys()).sort();
        const empty = {
            total: 0, today: 0, average: 0, trackedDays: 0, sealFreeDays: 0, record: null,
            currentStreak: 0, longestStreak: 0, favouriteWeekday: null, favouriteHour: null, kaosDays: 0
        };
        if (!days.length) return empty;

        const first = days[0];
        const last = days[days.length - 1] > today ? days[days.length - 1] : today;
        const trackedDays = daysBetween(first, last) + 1;
        const weekdays = new Array(7).fill(0);
        const hours = new Array(24).fill(0);
        let total = 0, record = null, longest = 0, run = 0, previous = null, kaosDays = 0;

        days.forEach(function (day) {
            const count = totals.get(day);
            total += count;
            weekdays[weekday(day)] += count;
            if (count >= 4) kaosDays += 1;
            if (!record || count > record.count) record = { day: day, count: count };
            run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
            longest = Math.max(longest, run);
            previous = day;
        });
        live(events).forEach(function (e) {
            if (e.seen_at) hours[new Date(e.seen_at).getHours()] += e.amount;
        });

        // Today is not over, so an empty today does not break the streak yet.
        let cursor = totals.has(today) ? today : addDays(today, -1);
        let current = 0;
        while (totals.has(cursor)) { current += 1; cursor = addDays(cursor, -1); }

        return {
            total: total,
            today: totals.get(today) || 0,
            average: total / trackedDays,
            trackedDays: trackedDays,
            sealFreeDays: trackedDays - days.length - (totals.has(today) || last > today ? 0 : 1),
            record: record,
            currentStreak: current,
            longestStreak: longest,
            favouriteWeekday: top(weekdays),
            favouriteHour: top(hours),
            kaosDays: kaosDays
        };
    }

    const BADGES = [
        { id: 'first', name: 'Premier phoque', how: 'Log your first seal', got: function (s) { return s.total >= 1; } },
        { id: 'kaos', name: 'Kaos', how: '4 seals in one day', got: function (s) { return s.kaosDays >= 1; } },
        { id: 'ten', name: 'Dix phoques', how: '10 seals in total', got: function (s) { return s.total >= 10; } },
        { id: 'week', name: 'La semaine', how: 'A 7-day streak', got: function (s) { return s.longestStreak >= 7; } },
        { id: 'fifty', name: 'La colonie', how: '50 seals in total', got: function (s) { return s.total >= 50; } },
        { id: 'horde', name: 'Grand kaos', how: '10 seals in one day', got: function (s) { return !!s.record && s.record.count >= 10; } },
        { id: 'month', name: 'Le mois', how: 'A 30-day streak', got: function (s) { return s.longestStreak >= 30; } },
        { id: 'hundred', name: 'Cent phoques', how: '100 seals in total', got: function (s) { return s.total >= 100; } }
    ];
    function badges(summary) {
        return BADGES.map(function (b) { return { id: b.id, name: b.name, how: b.how, earned: b.got(summary) }; });
    }

    // A leading = + - @ would be run as a formula by spreadsheet programs.
    function csvCell(value) {
        let text = value === null || value === undefined ? '' : String(value);
        if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
        return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }
    function toCsv(events) {
        const rows = events.map(function (e) {
            return [e.day, e.amount, e.note, e.seen_at, e.created_at, e.undone_at].map(csvCell).join(',');
        });
        return ['day,seals,note,seen_at,logged_at,undone_at'].concat(rows).join('\r\n') + '\r\n';
    }

    return { localDay, addDays, daysBetween, weekday, dailyTotals, lastDays, summarise, badges, toCsv };
})();

if (typeof module !== 'undefined') module.exports = SealStats;
