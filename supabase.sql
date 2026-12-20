-- Shop Day shared saving. Run once in a Supabase project, then put its URL + publishable key in config.js.
-- Nothing is readable or writable directly: the page only calls shop_sync() with the room code from its link.
create table if not exists shop_rooms (code text primary key, config jsonb not null default '{}', created_at timestamptz default now());
create table if not exists shop_items (id uuid primary key, room text not null references shop_rooms(code) on delete cascade, data jsonb not null, updated_at timestamptz default now());
create index if not exists shop_items_room on shop_items(room);
alter table shop_rooms enable row level security;
alter table shop_items enable row level security;
create or replace function shop_sync(p_code text, p_config jsonb default null, p_items jsonb default '[]', p_force_config boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare it jsonb;
begin
  if p_code is null or length(p_code) < 12 or length(p_code) > 64 then raise exception 'bad code'; end if;
  if p_config is not null and pg_column_size(p_config) > 20000 then raise exception 'config too big'; end if;
  insert into shop_rooms(code, config) values (p_code, coalesce(p_config, '{}'))
    on conflict (code) do update set config = case when p_config is not null and (p_force_config or shop_rooms.config = '{}'::jsonb) then excluded.config else shop_rooms.config end;
  if (select count(*) from shop_items where room = p_code) < 3000 then
    for it in select * from jsonb_array_elements(coalesce(p_items, '[]')) loop
      if pg_column_size(it) < 4000 then
        insert into shop_items(id, room, data) values ((it->>'id')::uuid, p_code, it)
          on conflict (id) do update set data = excluded.data, updated_at = now() where shop_items.room = p_code;
      end if;
    end loop;
  end if;
  return jsonb_build_object('config', (select config from shop_rooms where code = p_code),
                            'items', coalesce((select jsonb_agg(data) from shop_items where room = p_code), '[]'::jsonb));
end $$;
revoke all on function shop_sync(text, jsonb, jsonb, boolean) from public;
grant execute on function shop_sync(text, jsonb, jsonb, boolean) to anon, authenticated;
