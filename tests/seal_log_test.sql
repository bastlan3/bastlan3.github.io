-- Run with tests/run-sql.sh. Everything runs as the role the browser gets.
\set ON_ERROR_STOP on
\set QUIET on
create function pg_temp.fails(p_sql text, p_expect text) returns void language plpgsql as $$
begin
    begin
        execute p_sql;
    exception when others then
        if sqlerrm like '%' || p_expect || '%' then return; end if;
        raise exception 'wrong error for %: %', p_sql, sqlerrm;
    end;
    raise exception 'should have failed: %', p_sql;
end $$;
create function pg_temp.ok(p_what text, p_ok boolean) returns void language plpgsql as $$
begin if p_ok is not true then raise exception 'FAILED: %', p_what; end if; raise notice 'ok  %', p_what; end $$;
create function pg_temp.ev(p_id int, p_amount int, p_day text, p_note text default '') returns jsonb language sql as
$$ select jsonb_build_array(jsonb_build_object('id', lpad(p_id::text, 32, '0')::uuid, 'amount', p_amount, 'day', p_day, 'note', p_note, 'seen_at', now() + interval '9 days')) $$;
select repeat('a', 64) as a, repeat('b', 64) as b \gset
set role anon;

select pg_temp.fails('select * from private.people', 'permission denied');
select pg_temp.fails('select * from private.seal_events', 'permission denied');
select pg_temp.fails('select private.person_for(''x'')', 'permission denied');
select pg_temp.ok('tables and helper closed to the browser', true);

select pg_temp.ok('claim', claim_nickname('  Phoque   Émile ', :'a') ->> 'nickname' = 'Phoque Émile');
select pg_temp.ok('same claim again succeeds', claim_nickname('phoque émile', :'a') ->> 'nickname' = 'Phoque Émile');
select pg_temp.fails(format('select claim_nickname(%L, %L)', 'PHOQUE ÉMILE', :'b'), 'nickname_taken');
select pg_temp.fails(format('select claim_nickname(%L, %L)', 'other', :'a'), 'bad_key');
select pg_temp.fails(format('select claim_nickname(%L, %L)', '   ', :'b'), 'bad_nickname');
select pg_temp.fails(format('select claim_nickname(%L, %L)', repeat('x', 25), :'b'), 'bad_nickname');
select pg_temp.fails('select claim_nickname(''short'', ''123'')', 'bad_key');
select claim_nickname('Bob', :'b') \g /dev/null
select pg_temp.ok('nickname rules', true);

select pg_temp.ok('add', add_seals(:'a', pg_temp.ev(1, 2, '2026-01-31', 'dock')) = 1);
select pg_temp.ok('a repeated id counts once', add_seals(:'a', pg_temp.ev(1, 2, '2026-01-31')) = 0);
select pg_temp.ok('ids do not clash between people', add_seals(:'b', pg_temp.ev(1, 5, '2026-01-31')) = 1);
select pg_temp.ok('own log only', jsonb_array_length(get_my_log(:'a') -> 'events') = 1 and get_my_log(:'a') #>> '{events,0,amount}' = '2');
select pg_temp.ok('future times are capped', (get_my_log(:'a') #>> '{events,0,seen_at}')::timestamptz <= now());

select add_seals(:'b', '[{"id":"00000000-0000-0000-0000-0000000000ff","amount":1,"day":"2026-01-30"}]') \g /dev/null
select pg_temp.ok('unknown time stays unknown', get_my_log(:'b') -> 'events' -> 0 -> 'seen_at' = 'null');
select pg_temp.fails(format('select add_seals(%L, %L)', :'a', pg_temp.ev(2, 100, '2026-01-31')), 'bad_events');
select pg_temp.fails(format('select add_seals(%L, %L)', :'a', pg_temp.ev(2, 0, '2026-01-31')), 'bad_events');
select pg_temp.fails(format('select add_seals(%L, %L)', :'a', pg_temp.ev(2, 1, '2999-01-01')), 'bad_events');
select pg_temp.fails(format('select add_seals(%L, %L)', :'a', pg_temp.ev(2, 1, '2026-01-01', repeat('n', 141))), 'bad_events');
select pg_temp.fails(format('select add_seals(%L, %L)', :'a', '[]'), 'bad_events');
select pg_temp.fails(format('select add_seals(%L, null)', :'a'), 'bad_events');
select pg_temp.ok('bad input refused', true);

select pg_temp.fails('select get_my_log(''nope'')', 'unknown_key');
select pg_temp.fails('select get_my_log(null)', 'unknown_key');
select pg_temp.fails('select delete_me(''nope'')', 'unknown_key');
select pg_temp.ok('a wrong key gets nothing', true);

select pg_temp.ok('bob adds a second', add_seals(:'b', pg_temp.ev(7, 1, '2026-02-01')) = 1);
select pg_temp.ok('cannot undo someone else''s', not undo_seals(:'a', lpad('7', 32, '0')::uuid));
select pg_temp.ok('undo', undo_seals(:'a', lpad('1', 32, '0')::uuid));
select pg_temp.ok('undone entry is kept', get_my_log(:'a') #>> '{events,0,undone_at}' is not null);
select pg_temp.ok('undo left bob alone', get_my_log(:'b') #>> '{events,1,undone_at}' is null);

do $$ begin for i in 1..9 loop
    perform public.add_seals(repeat('a', 64), (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'amount', 1, 'day', '2026-03-01')) from generate_series(1, 200)));
end loop; end $$;
select pg_temp.fails(format('select add_seals(%L, (select jsonb_agg(jsonb_build_object(''id'', gen_random_uuid(), ''amount'', 1, ''day'', ''2026-03-01'')) from generate_series(1, 200)))', :'a'), 'too_many');
select pg_temp.ok('daily limit holds', true);

select pg_temp.ok('delete', delete_me(:'a'));
select pg_temp.fails(format('select get_my_log(%L)', :'a'), 'unknown_key');
select pg_temp.ok('ping', seal_ping());
reset role;
select pg_temp.ok('nothing of theirs is left', (select count(*) from private.seal_events) = 3);
insert into private.people (nickname, nickname_key, key_hash) select 'n' || i, 'n' || i, sha256(i::text::bytea) from generate_series(1, 60) i;
set role anon;
select pg_temp.fails(format('select claim_nickname(%L, %L)', 'late', :'a'), 'too_many');
select pg_temp.ok('hourly nickname limit holds', true);
