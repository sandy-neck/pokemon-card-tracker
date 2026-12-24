-- Turn on row-level security for the three app tables.
--
-- The app has no sign-in: the browser talks to Supabase with the public anon
-- key. These policies allow exactly what the app does and nothing more, so it
-- keeps working. They do NOT stop someone who has the anon key from doing the
-- same things the app can do. That needs authentication.

begin;

alter table public.cards enable row level security;
alter table public.price_snapshots enable row level security;
alter table public.portfolio_snapshots enable row level security;

-- Trim table privileges to what the app uses. TRUNCATE ignores RLS.
revoke all on public.cards, public.price_snapshots, public.portfolio_snapshots from anon, authenticated;
grant select, insert, update, delete on public.cards to anon, authenticated;
grant select, insert on public.price_snapshots to anon, authenticated;
grant select, insert on public.portfolio_snapshots to anon, authenticated;

create policy "app reads cards" on public.cards
  for select to anon, authenticated using (true);
create policy "app adds cards" on public.cards
  for insert to anon, authenticated
  with check (char_length(name) between 1 and 200 and coalesce(current_value, 0) >= 0);
create policy "app edits cards" on public.cards
  for update to anon, authenticated
  using (true)
  with check (char_length(name) between 1 and 200 and coalesce(current_value, 0) >= 0);
create policy "app removes cards" on public.cards
  for delete to anon, authenticated using (true);

-- History is append-only. Deleting a card still cascades to its snapshots.
create policy "app reads price history" on public.price_snapshots
  for select to anon, authenticated using (true);
create policy "app adds price history" on public.price_snapshots
  for insert to anon, authenticated with check (estimated_value >= 0);

create policy "app reads portfolio history" on public.portfolio_snapshots
  for select to anon, authenticated using (true);
create policy "app adds portfolio history" on public.portfolio_snapshots
  for insert to anon, authenticated with check (total_value >= 0 and card_count >= 0);

commit;
