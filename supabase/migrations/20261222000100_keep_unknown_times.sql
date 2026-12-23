-- least() skips nulls, so a past day filled in later was stamped with the current
-- time. Its real time is unknown and has to stay null.
create or replace function public.add_seals(p_key text, p_events jsonb) returns integer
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
    select v_person.id, e.id, e.amount, e.day, coalesce(btrim(e.note), ''), case when e.seen_at is not null then least(e.seen_at, now()) end
      from jsonb_to_recordset(p_events)
           as e(id uuid, amount integer, day date, note text, seen_at timestamptz)
    on conflict do nothing;
    get diagnostics v_added = row_count;
    return v_added;
end $$;
