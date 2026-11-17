-- Landing page: visitors reading the page at the same moment can see each other's light (an anonymous
-- cursor). One fixed topic, broadcast and presence only, no database rows. Room topics are untouched:
-- their policies still require room membership.

grant select, insert on realtime.messages to anon;

create policy duo_lobby_receive on realtime.messages for select to anon, authenticated
  using (
    (select realtime.topic()) = 'landing:lobby'
    and realtime.messages.topic = 'landing:lobby'
    and realtime.messages.extension in ('broadcast', 'presence')
  );

create policy duo_lobby_send on realtime.messages for insert to anon, authenticated
  with check (
    (select realtime.topic()) = 'landing:lobby'
    and realtime.messages.topic = 'landing:lobby'
    and realtime.messages.extension in ('broadcast', 'presence')
  );
