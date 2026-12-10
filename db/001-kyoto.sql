begin;

create table if not exists public.postcards (
  slug text primary key,
  city text not null,
  country text not null,
  race text not null,
  section text not null,
  introduction text not null,
  takeaway text not null,
  official_url text not null check (official_url like 'https://%'),
  artwork_alt text not null
);

create table if not exists public.moments (
  postcard_slug text not null references public.postcards(slug) on delete cascade,
  position smallint not null check (position between 1 and 3),
  title text not null,
  caption text not null,
  primary key (postcard_slug, position)
);

alter table public.postcards enable row level security;
alter table public.moments enable row level security;
revoke all on public.postcards, public.moments from public, anon, authenticated;
grant select on public.postcards, public.moments to anon, authenticated;
drop policy if exists public_read on public.postcards;
create policy public_read on public.postcards for select to anon, authenticated using (true);
drop policy if exists public_read on public.moments;
create policy public_read on public.moments for select to anon, authenticated using (true);

insert into public.postcards values (
  'kyoto', 'Kyoto', 'Japan', 'Kyoto Marathon', 'Katsura River',
  'Follow the Katsura River into Arashiyama for a glimpse of Togetsukyo Bridge.',
  'Look for Togetsukyo from the riverbank. The marathon turns inland toward Sagano, so the view of the bridge comes on the approach.',
  'https://kyoto-marathon.com/en/info/course/',
  'An illustrated winter morning on the Katsura River. Runners follow the bank toward a low bridge beneath wooded hills.'
) on conflict (slug) do update set city = excluded.city, country = excluded.country,
  race = excluded.race, section = excluded.section, introduction = excluded.introduction,
  takeaway = excluded.takeaway, official_url = excluded.official_url, artwork_alt = excluded.artwork_alt;

insert into public.moments values
  ('kyoto', 1, 'Find the river', 'The road opens beside the Katsura. Follow the bend with the water on your left.'),
  ('kyoto', 2, 'Sight the bridge', 'Look upstream. A long, low line of timber railings comes into view against the wooded hills.'),
  ('kyoto', 3, 'Turn toward Sagano', 'Carry the river view for another moment. Then the course turns away from the water toward Sagano.')
on conflict (postcard_slug, position) do update set title = excluded.title, caption = excluded.caption;

commit;
