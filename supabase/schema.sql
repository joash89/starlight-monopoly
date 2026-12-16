-- Realtime Broadcast needs no database tables. Lock down the prototype
-- tables if installed, preserving existing records.
begin;
do $$
begin
  if to_regclass('public.game_rooms') is not null then
    revoke all on public.game_rooms from anon, authenticated, public;
    drop policy if exists "rooms are readable" on public.game_rooms;
    drop policy if exists "rooms can be created" on public.game_rooms;
    drop policy if exists "room state can be updated" on public.game_rooms;
  end if;
  if to_regclass('public.game_room_players') is not null then
    revoke all on public.game_room_players from anon, authenticated, public;
    drop policy if exists "players are readable" on public.game_room_players;
    drop policy if exists "players can join" on public.game_room_players;
  end if;
end $$;
commit;
