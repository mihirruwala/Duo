-- Room look: a wallpaper and an accent colour for a room's chat, picked by either person and seen by both.
-- The ids name looks defined in the app (src/shared/room-look.ts); the app falls back to the default for
-- any id it doesn't know, so new looks never need a migration.

create table public.room_looks (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  wallpaper text not null default 'none' check (wallpaper ~ '^[a-z0-9-]{1,32}$'),
  accent text not null default 'coral' check (accent ~ '^[a-z0-9-]{1,32}$'),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.room_looks enable row level security;

create or replace function public.room_looks_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.enforce_user_rate_limit('room.look', 60, 60);
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.room_looks_before_write() from public, anon, authenticated;
create trigger room_looks_before_write before insert or update on public.room_looks
  for each row execute function public.room_looks_before_write();

create trigger room_looks_broadcast after insert or update or delete on public.room_looks
  for each row execute function public.broadcast_room_change();

revoke all on table public.room_looks from anon, authenticated;
grant select on public.room_looks to authenticated;
grant insert (room_id, wallpaper, accent) on public.room_looks to authenticated;
grant update (wallpaper, accent) on public.room_looks to authenticated;

create policy room_looks_select on public.room_looks for select to authenticated
  using (public.is_room_member(room_id));
create policy room_looks_insert on public.room_looks for insert to authenticated
  with check (public.is_room_member(room_id));
create policy room_looks_update on public.room_looks for update to authenticated
  using (public.is_room_member(room_id)) with check (public.is_room_member(room_id));
