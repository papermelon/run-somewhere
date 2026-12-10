begin;

create table if not exists public.guides (
  postcard_slug text not null references public.postcards(slug) on delete cascade,
  cue text not null,
  transcript text not null,
  recording text,
  primary key (postcard_slug, cue)
);
alter table public.guides enable row level security;
revoke all on public.guides from public, anon, authenticated;
grant select on public.guides to anon, authenticated;
drop policy if exists public_read on public.guides;
create policy public_read on public.guides for select to anon, authenticated using (true);

insert into public.guides (postcard_slug, cue, transcript, recording) values
  ('kyoto', 'intro', 'Kyoto was Japan’s capital for more than a thousand years. The marathon takes you out to its western hills, where the Katsura River runs past Arashiyama. Watch the tree line ahead. That low stroke across the water is Togetsukyo Bridge.', 'assets/audio/kyoto/intro.mp3'),
  ('kyoto', 'moment-1', 'The river opens on your left. The western hills rise beyond the far bank, and the road begins to bend upstream. Follow the water with your eyes.', 'assets/audio/kyoto/moment-1.mp3'),
  ('kyoto', 'moment-2', 'Togetsukyo means moon crossing. A story tells of an emperor watching from a boat as the moon seemed to travel across the bridge. Those railings are cypress. The piers beneath them are concrete.', 'assets/audio/kyoto/moment-2.mp3'),
  ('kyoto', 'moment-3', 'Keep the bridge on the skyline as the course turns inland toward Sagano. If you come for this view, look upstream while you are still on the riverbank.', 'assets/audio/kyoto/moment-3.mp3'),
  ('kyoto', 'km-0', 'Your Kyoto run begins at Takebishi Stadium. This athletics park also hosts the national high school ekiden, a relay in which teams pass a sash from runner to runner. Today, the road out of the stadium leads west toward the Katsura River.', 'assets/audio/kyoto/km-0.mp3'),
  ('kyoto', 'km-6000', 'Six kilometers. There is Togetsukyo, low against the wooded slope of Arashiyama. The present bridge dates to 1934. From the course you get a riverbank view of its cypress railings before the road bends inland.', 'assets/audio/kyoto/km-6000.mp3'),
  ('kyoto', 'km-30000', 'Thirty kilometers brings you to the Kamo River. Farther downstream in summer, restaurants set tables on raised wooden terraces to catch the breeze. Kyoto traces this riverside dining tradition back to the seventeenth century.', 'assets/audio/kyoto/km-30000.mp3'),
  ('kyoto', 'km-42195', 'You have run a marathon. The great vermilion gate near the finish belongs to Heian Jingu. Kyoto built the shrine in 1895 to mark eleven hundred years since the city became Japan’s capital.', 'assets/audio/kyoto/km-42195.mp3'),
  ('hong-kong', 'intro', 'Hong Kong’s marathon makes you cross its harbour twice in very different ways. Out west, cable towers rise over a working container port. Later, the road disappears beneath Victoria Harbour. This postcard takes you into that second crossing.', 'assets/audio/hong-kong/intro.mp3'),
  ('hong-kong', 'moment-1', 'The last patch of daylight draws away behind you on the Kowloon side. The Western Harbour Crossing opened in 1997 and gave Hong Kong its third road tunnel under the harbour.', 'assets/audio/hong-kong/moment-1.mp3'),
  ('hong-kong', 'moment-2', 'Imagine the footsteps echoing along these walls. Engineers fitted twelve concrete sections together for the immersed part of the tunnel. Above the ceiling is Victoria Harbour.', 'assets/audio/hong-kong/moment-2.mp3'),
  ('hong-kong', 'moment-3', 'Light gathers at the island end, near Sai Ying Pun. The same road that dropped you below the water has to lift you back to the streets. Leave something in your legs for this climb.', 'assets/audio/hong-kong/moment-3.mp3'),
  ('hong-kong', 'km-0', 'Your start is Nathan Road in Tsim Sha Tsui. When this road was first built in 1860, its name was Robinson Road. Today its shopfronts stretch north through Kowloon, and the marathon takes the street for its opening stretch.', 'assets/audio/hong-kong/km-0.mp3'),
  ('hong-kong', 'km-10000', 'Ten kilometers. The fans of cables above the container port belong to Stonecutters Bridge. Its main span stretches more than a kilometer across the Rambler Channel, leaving room for ships to pass beneath.', 'assets/audio/hong-kong/km-10000.mp3'),
  ('hong-kong', 'km-34000', 'Thirty-four kilometers, beneath Victoria Harbour. Each of the twelve immersed concrete sections of the Western Harbour Crossing once had to be lowered into place. Ahead is the climb back into daylight on Hong Kong Island.', 'assets/audio/hong-kong/km-34000.mp3'),
  ('hong-kong', 'km-42195', 'You have finished in Victoria Park, Causeway Bay. The park opened in 1957. At Lunar New Year, the same grounds that welcome runners fill with market stalls for the city’s flower fair.', 'assets/audio/hong-kong/km-42195.mp3'),
  ('gold-coast', 'intro', 'On Australia’s Gold Coast, a short stretch of road separates two kinds of water. Southport faces the sheltered Broadwater. Main Beach faces the open Pacific. This postcard follows the beach road south, toward the towers of Surfers Paradise.', 'assets/audio/gold-coast/intro.mp3'),
  ('gold-coast', 'moment-1', 'Main Beach earned its name as Southport’s main place to surf. Before a bridge opened in 1925, visitors took a ferry over the Nerang River to get to these waves.', 'assets/audio/gold-coast/moment-1.mp3'),
  ('gold-coast', 'moment-2', 'The Pacific is on your left as the beach road runs south. On the seaward side, the view comes in bands. Dune grass, pale sand, then the white edge of a breaker.', 'assets/audio/gold-coast/moment-2.mp3'),
  ('gold-coast', 'moment-3', 'The towers of Surfers Paradise draw closer. The road holds its rhythm beside the dunes. If your idea of a race trip includes sea air and long stretches of pavement, picture this part.', 'assets/audio/gold-coast/moment-3.mp3'),
  ('gold-coast', 'km-0', 'Your Gold Coast run starts beside the Broadwater in Southport. In 1979, the first full marathon here drew 124 runners to a six-lap course in Evandale. Today your virtual route leaves the sheltered water for the ocean suburbs.', 'assets/audio/gold-coast/km-0.mp3'),
  ('gold-coast', 'km-4000', 'Four kilometers brings you to Main Beach, once Southport’s main surf beach. Visitors used to cross the river by ferry. By 1934, the town had opened a bathing pavilion for beachgoers.', 'assets/audio/gold-coast/km-4000.mp3'),
  ('gold-coast', 'km-14500', 'Fourteen and a half kilometers. Near Miami, the low rise by the shore goes by two local names, Miami Hill and Little Burleigh Head. From the lookout above the beach you can trace the coastline back north to Main Beach.', 'assets/audio/gold-coast/km-14500.mp3'),
  ('gold-coast', 'km-42195', 'You have finished your Gold Coast Marathon beside the Broadwater. The winners of the first race in 1979 took home a trip to run the Honolulu Marathon. This coast has been sending runners off to the next one ever since.', 'assets/audio/gold-coast/km-42195.mp3')
on conflict (postcard_slug,cue) do update
set transcript=excluded.transcript, recording=excluded.recording;

commit;
