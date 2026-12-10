-- Applied after the Kyoto-only release.
begin;
insert into public.postcards values
  ('hong-kong','Hong Kong','Hong Kong SAR','Standard Chartered Hong Kong Marathon','Western Harbour Crossing',
   'Run beneath Victoria Harbour, then climb back into the daylight on Hong Kong Island.',
   'Save some effort for the exit. Late in the marathon the road drops below the harbour and climbs back to street level on the island side.',
   'https://www.hkmarathon.com/course-maps/',
   'An imagined cutaway of the Western Harbour Crossing, with warm tunnel lights giving way to the towers of Hong Kong Island.'),
  ('gold-coast','Gold Coast','Australia','ASICS Gold Coast Marathon','Main Beach',
   'Follow the beach road south from Main Beach, with Pacific surf beside you and the high-rises of Surfers Paradise ahead.',
   'The beach stretch gives you a long, flat rhythm on pavement. Choose this race if running beside the surf is part of the trip you want.',
   'https://goldcoastmarathon.com.au/races/marathon/',
   'A sunlit Gold Coast beach road with dune grasses, Pacific breakers and the skyline of Surfers Paradise in the distance.')
on conflict (slug) do update set city=excluded.city, country=excluded.country, race=excluded.race,
  section=excluded.section, introduction=excluded.introduction, takeaway=excluded.takeaway,
  official_url=excluded.official_url, artwork_alt=excluded.artwork_alt;

insert into public.moments values
  ('hong-kong',1,'Leave the daylight','The road tips down on the Kowloon side. The daylight behind you gives way to rows of tunnel lights.'),
  ('hong-kong',2,'Under the harbour','The skyline disappears. Listen in your imagination to footfalls bouncing off the tunnel walls.'),
  ('hong-kong',3,'Climb to the island','The ceiling brightens ahead. The road climbs out toward the towers of western Hong Kong Island.'),
  ('gold-coast',1,'Pick up the beach road','Turn your attention seaward. Low dunes separate the road from the first white lines of surf.'),
  ('gold-coast',2,'Settle into the straight','Run with the Pacific on your left. The beach stretches ahead while the towers draw closer.'),
  ('gold-coast',3,'Meet the skyline','Surfers Paradise rises beyond the dunes. The buildings change the view while the road keeps its rhythm.')
on conflict (postcard_slug, position) do update set title=excluded.title, caption=excluded.caption;
commit;
