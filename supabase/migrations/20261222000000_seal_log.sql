-- Seal Day: a private log of seals per nickname.
--
-- The tables live in a schema the web API does not expose. The browser can only
-- reach them through the functions at the bottom, and each of those needs the
-- secret key that the first device made when it claimed the nickname. Only a
-- SHA-256 hash of the key is stored; it is 256 random bits, so a plain hash is
-- enough (there is nothing to guess, unlike with a password).

create schema if not exists private;
revoke all on schema private from public;

create table private.people (
    id            uuid primary key default gen_random_uuid(),
    nickname      text not null check (char_length(nickname) between 1 and 24),
    nickname_key  text not null unique,
    key_hash      bytea not null unique,
    created_at    timestamptz not null default now()
);

create table private.seal_events (
    person_id   uuid not null references private.people (id) on delete cascade,
    id          uuid not null,                       -- made by the browser: retries never count twice
    amount      smallint not null check (amount between 1 and 99),
    day         date not null,                       -- the visitor's own local day
    note        text not null default '' check (char_length(note) <= 140),
    seen_at     timestamptz,                         -- null when a past day was filled in later
    created_at  timestamptz not null default now(),
    undone_at   timestamptz,                         -- undone entries are kept as a trace
    primary key (person_id, id)
);
create index seal_events_recent on private.seal_events (person_id, created_at);
create index people_recent on private.people (created_at);

alter table private.people enable row level security;
alter table private.seal_events enable row level security;
-- No policies on purpose: nobody reads or writes these tables directly.
revoke all on private.people, private.seal_events from public;

-- Who does this key belong to? Raises when it belongs to nobody.
create function private.person_for(p_key text) returns private.people
language plpgsql stable security definer set search_path = '' as $$
declare
    v_person private.people;
begin
    select * into v_person from private.people
     where key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'));
    if not found then
        raise exception 'unknown_key' using errcode = 'P0001';
    end if;
    return v_person;
end $$;

-- The key is made by the browser, so repeating a claim whose answer got lost
-- simply succeeds again instead of locking the visitor out of the nickname.
create function public.claim_nickname(p_nickname text, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    v_nickname text := btrim(regexp_replace(normalize(coalesce(p_nickname, ''), NFKC), '\s+', ' ', 'g'));
    v_hash     bytea := sha256(convert_to(coalesce(p_key, ''), 'UTF8'));
    v_person   private.people;
begin
    if coalesce(p_key, '') !~ '^[0-9a-f]{64}$' then
        raise exception 'bad_key';
    end if;
    if char_length(v_nickname) not between 1 and 24 or v_nickname ~ '[[:cntrl:]]' then
        raise exception 'bad_nickname';
    end if;

    select * into v_person from private.people where key_hash = v_hash;
    if found then
        if v_person.nickname_key <> lower(v_nickname) then
            raise exception 'bad_key';
        end if;
        return jsonb_build_object('nickname', v_person.nickname);
    end if;

    if (select count(*) from private.people where created_at > now() - interval '1 hour') >= 60 then
        raise exception 'too_many';
    end if;

    insert into private.people (nickname, nickname_key, key_hash)
    values (v_nickname, lower(v_nickname), v_hash)
    on conflict do nothing;
    if not found then
        raise exception 'nickname_taken';
    end if;
    return jsonb_build_object('nickname', v_nickname);
end $$;

create function public.get_my_log(p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
    v_person private.people := private.person_for(p_key);
begin
    return jsonb_build_object(
        'nickname', v_person.nickname,
        'events', coalesce((
            select jsonb_agg(jsonb_build_object(
                       'id', e.id, 'amount', e.amount, 'day', e.day, 'note', e.note,
                       'seen_at', e.seen_at, 'created_at', e.created_at, 'undone_at', e.undone_at
                   ) order by e.day, e.created_at, e.id)
              from private.seal_events e where e.person_id = v_person.id
        ), '[]'::jsonb));
end $$;

-- Takes a batch, so that seals logged offline arrive in one go.
create function public.add_seals(p_key text, p_events jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
    v_person private.people := private.person_for(p_key);
    v_added  integer;
begin
    if p_events is null or jsonb_typeof(p_events) <> 'array'
       or jsonb_array_length(p_events) not between 1 and 200 then
        raise exception 'bad_events';
    end if;

    -- One batch at a time per person, so the limit below cannot be raced.
    perform 1 from private.people where id = v_person.id for update;
    if (select count(*) from private.seal_events
         where person_id = v_person.id and created_at > now() - interval '1 day')
       + jsonb_array_length(p_events) > 2000 then
        raise exception 'too_many';
    end if;

    if exists (
        select 1 from jsonb_to_recordset(p_events) as e(id uuid, amount integer, day date, note text)
         where e.id is null or e.amount is null or e.day is null
            or e.amount not between 1 and 99
            or e.day not between date '2000-01-01' and (now() at time zone 'UTC')::date + 1
            or char_length(coalesce(e.note, '')) > 140
    ) then
        raise exception 'bad_events';
    end if;

    insert into private.seal_events (person_id, id, amount, day, note, seen_at)
    select v_person.id, e.id, e.amount, e.day, coalesce(btrim(e.note), ''), least(e.seen_at, now())
      from jsonb_to_recordset(p_events)
           as e(id uuid, amount integer, day date, note text, seen_at timestamptz)
    on conflict do nothing;
    get diagnostics v_added = row_count;
    return v_added;
end $$;

create function public.undo_seals(p_key text, p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
    v_person private.people := private.person_for(p_key);
begin
    update private.seal_events set undone_at = coalesce(undone_at, now())
     where person_id = v_person.id and id = p_id;
    return found;
end $$;

create function public.delete_me(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
    v_person private.people := private.person_for(p_key);
begin
    delete from private.people where id = v_person.id;
    return found;
end $$;

-- Called once a day so the free project is not paused for inactivity.
create function public.seal_ping() returns boolean
language sql stable security definer set search_path = '' as $$
    select count(*) >= 0 from private.people;
$$;

revoke all on function private.person_for(text) from public;
revoke all on function
    public.claim_nickname(text, text), public.get_my_log(text), public.add_seals(text, jsonb),
    public.undo_seals(text, uuid), public.delete_me(text), public.seal_ping()
    from public, anon, authenticated;
grant execute on function
    public.claim_nickname(text, text), public.get_my_log(text), public.add_seals(text, jsonb),
    public.undo_seals(text, uuid), public.delete_me(text), public.seal_ping()
    to anon;
