begin;
create table if not exists public.landmarks (
  postcard_slug text not null references public.postcards(slug) on delete cascade,
  meters integer not null check (meters between 0 and 42195),
  title text not null,
  guidance text not null,
  artwork text not null,
  primary key (postcard_slug, meters)
);
alter table public.landmarks enable row level security;
revoke all on public.landmarks from public, anon, authenticated;
grant select on public.landmarks to anon, authenticated;
drop policy if exists public_read on public.landmarks;
create policy public_read on public.landmarks for select to anon, authenticated using (true);
insert into public.landmarks values
  ('kyoto',0,'Takebishi Stadium','Your virtual Kyoto Marathon starts on the stadium track. The course heads west toward the Katsura River.','kyoto-start'),
  ('kyoto',6000,'Togetsukyo in sight','Look upstream toward Togetsukyo. This is the view from the riverbank before the course turns into Sagano.','kyoto-run'),
  ('kyoto',30000,'Kamo River','You have reached the Kamo riverbank. After the city streets, this long stretch puts open water beside your shoulder again.','kyoto-kamo'),
  ('kyoto',42195,'Heian-jingu finish','You have covered 42.195 kilometers. Your Kyoto finish lies near the great vermilion torii of Heian-jingu Shrine.','kyoto-finish'),
  ('hong-kong',0,'Nathan Road','Your Hong Kong Marathon begins in Tsim Sha Tsui. The course heads north through Kowloon before turning toward the harbour crossings.','hong-kong-start'),
  ('hong-kong',10000,'Stonecutters Bridge','On the virtual course, the cable fans of Stonecutters Bridge rise above the container port. The crossing opens the view toward Tsing Yi.','hong-kong-bridge'),
  ('hong-kong',34000,'Under Victoria Harbour','You have reached the Western Harbour Crossing. The course dips below the water and climbs out onto Hong Kong Island.','hong-kong'),
  ('hong-kong',42195,'Victoria Park finish','You have completed the virtual Hong Kong Marathon. Victoria Park in Causeway Bay is the finish on the island side.','hong-kong-finish'),
  ('gold-coast',0,'Southport start','Your Gold Coast Marathon begins at Southport. The sheltered Broadwater gives way to the beach suburbs on the southern leg.','gold-coast-broadwater'),
  ('gold-coast',4000,'Main Beach','You have reached the beach side of the course. Sand, surf and the towers of Surfers Paradise sit beyond the road.','gold-coast'),
  ('gold-coast',14500,'Miami coastline','The southern beach suburbs bring the headland into view. The return leg takes the coastline back toward Southport.','gold-coast-miami'),
  ('gold-coast',42195,'Broadwater finish','You have covered the full marathon distance. Your virtual finish is back beside the sheltered water at Southport.','gold-coast-broadwater')
on conflict (postcard_slug,meters) do update set title=excluded.title, guidance=excluded.guidance, artwork=excluded.artwork;
commit;
