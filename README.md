# Run Somewhere

Choose from 13 marathons across twelve countries plus Hong Kong SAR. Try a stretch before booking the trip. Start with a 24-second illustrated postcard, switch between a runner’s view, a course map and an aerial flyover, then hear what the scene tells you about race day. Or run the marathon virtually from home, one GPS outing at a time.

**[Open Run Somewhere](https://papermelon.github.io/run-somewhere/)** · Singapore Builder Day, 10 December 2026 · Supabase project `run-somewhere` (`ylpvmmqdzgmvscngvhgl`)

![Three live mobile views of Run Somewhere](docs/mobile-postcards.jpg)

| Open a marathon | Try this stretch | Official details |
| --- | --- | --- |
| [Kyoto Marathon](https://papermelon.github.io/run-somewhere/?race=kyoto) | Follow the Katsura River toward Togetsukyo Bridge, then turn inland for Sagano. | [Kyoto Marathon course](https://kyoto-marathon.com/en/info/course/) |
| [Standard Chartered Hong Kong Marathon](https://papermelon.github.io/run-somewhere/?race=hong-kong) | Drop below Victoria Harbour and climb toward daylight on Hong Kong Island. | [Standard Chartered Hong Kong Marathon](https://www.hkmarathon.com/course-maps/) |
| [ASICS Gold Coast Marathon](https://papermelon.github.io/run-somewhere/?race=gold-coast) | Run south from Main Beach toward the towers of Surfers Paradise. The postcard uses the 2026 reference course. | [ASICS Gold Coast Marathon](https://goldcoastmarathon.com.au/races/marathon/) |
| [TCS Amsterdam Marathon](https://papermelon.github.io/run-somewhere/?race=amsterdam) | The Rijksmuseum passage · Netherlands. | [Organizer’s course guide](https://www.tcsamsterdammarathon.eu/tcs-marathon) |
| [BMW BERLIN-MARATHON](https://papermelon.github.io/run-somewhere/?race=berlin) | Through Brandenburg Gate · Germany. | [Organizer’s course guide](https://www.generali-berlin-marathon.com/en/race-weekend/course) |
| [Copenhagen Marathon](https://papermelon.github.io/run-somewhere/?race=copenhagen) | Between the harbour bridges · Denmark. | [Organizer’s course guide](https://copenhagenmarathon.dk/en/the-course/) |
| [TCS London Marathon](https://papermelon.github.io/run-somewhere/?race=london) | Across Tower Bridge · United Kingdom. | [Organizer’s course guide](https://www.londonmarathonevents.co.uk/london-marathon/course) |
| [TCS New York City Marathon](https://papermelon.github.io/run-somewhere/?race=new-york) | Queensboro Bridge · United States. | [Organizer’s course guide](https://www.nyrr.org/tcsnycmarathon/the-course) |
| [Schneider Electric Marathon de Paris](https://papermelon.github.io/run-somewhere/?race=paris) | Down the Champs-Élysées · France. | [Organizer’s course guide](https://www.schneiderelectricparismarathon.com/en/) |
| [Acea Run Rome The Marathon](https://papermelon.github.io/run-somewhere/?race=rome) | The Vatican approach · Italy. | [Organizer’s course guide](https://www.runromethemarathon.com/) |
| [TCS Toronto Waterfront Marathon](https://papermelon.github.io/run-somewhere/?race=toronto) | Sunnyside on Lake Ontario · Canada. | [Organizer’s course guide](https://www.torontowaterfrontmarathon.com/event-info/) |
| [BYD Singapore International Marathon presented by adidas](https://papermelon.github.io/run-somewhere/?race=singapore) | Cross Marina Barrage from Marina East. Fresh water is on the right, the sea on the left. | [2026 marathon course](https://singaporeinternationalmarathon.com/events/byd-marathon/?tab=the-course) |
| [Seoul Marathon (Dong-A)](https://papermelon.github.io/run-somewhere/?race=seoul) | Cross the Han on Jamsil Bridge, then turn west beneath Lotte World Tower. | [2026 course and road sequence](https://global.seoul.go.kr/web/news/senw/bordContDetail.do?brd_no=5&lang=EN&mode=W&post_no=4CA4F48B062F01BEE063C0A8A0239971) |

## Try the demo

1. Open **Choose a marathon** and select a country or region. Pick **Start preview** on a postcard. Three illustrations take you along the featured stretch. Each has a place name, approximate kilometer and a small map showing its position on the marathon. Tap that map for the entire route, then use **Postcard section** to zoom in. The last caption links to the organizer.
2. Open [Kyoto Flyover](https://papermelon.github.io/run-somewhere/?race=kyoto&view=flyover) for the 28-second Katsura reconstruction at km 3–7. Drag the distance slider or the elevation chart to seek. **Whole course** follows the 42.195 km route on a moving aerial map. **Illustrated section** shows the featured scenery from above. Hong Kong and Gold Coast also have illustrated flights. For the ten additional races, **Featured stretch** follows the course line over the local map. Choose **Run this stretch** to start a local GPS outing on just that section. The flight slider lets you look around the course. Only distance you cover while GPS is running advances your saved stretch total. [Terrain sources and coverage](docs/elevation-sources.md)
3. Switch **Audio guide** on for original coaching and short histories of the places you pass. The transcript is available on screen. Narration can extend a moment beyond eight seconds so the guide can finish speaking.
4. Choose **Runner profile** to set a name, character and kit. That character appears on the course map, in the profile and in the landscape. Choose **Run where I am**, then **Start GPS run** outdoors. Your local distance advances the same distance toward the virtual finish. The runner shows this outing’s distance and the total. The full race and its featured stretch each have a separate total, so an outing advances only the mode you started. Stop and return in the same browser to continue and unlock landmarks, illustrations and audio.

Location is requested when you start GPS. Position fixes stay in memory. The app saves cumulative meters, favorites and your runner profile in this browser. Tracking pauses when the page is hidden. Clearing site data clears local progress. The course lines, images and landmark positions are reconstructions.

The Singapore and Seoul flyovers link to race-day broadcasts for the same editions. [Singapore organizer’s broadcast](https://www.youtube.com/watch?v=myZ3jQZATRo) · [Seoul on Channel A](https://www.youtube.com/watch?v=OpkE6huOQ7k)

## How it works

Supabase Postgres serves the 13 postcards, their 39 geolocated scenes, distance milestones and recorded guides. Each scene links its illustration and caption to a place and kilometer on the course. GitHub Pages hosts the web app and media.

The course maps follow organizer references. The aerial view draws nearby buildings from OpenFreeMap and OpenMapTiles data, with attribution to OpenStreetMap contributors. [Kyoto, Hong Kong and Gold Coast routes](docs/route-accuracy.md) · [World course references](docs/world-courses.md) · [Map attribution](https://www.openstreetmap.org/copyright)

The entry reuses the supplied [SVG mark](assets/runby-mark.svg) for its header and favicon and the [28-second Kyoto film](assets/katsura-river.mp4), published with permission. The postcard interface, Postgres records, GPS tracker, runner characters, maps and browser flyovers, illustrations, scripts and recordings were built for this entry.

The Kyoto flyover follows the Katsura River from km 3 to km 7. Its distance and elevation readouts synchronize with the scrubber. [Kyoto film sources](https://papermelon.github.io/run-somewhere/credits.html) · [Elevation sources](docs/elevation-sources.md) · [Illustration briefs](docs/artwork.md) · [Audio guide sources](docs/guide-sources.md)

## Run locally

1. Use a fresh Supabase project with the Data API enabled. Run the SQL files in `db/` in numeric order to create the tables and load the race content.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for that project in your shell. Use its browser-publishable key. The app needs no password, service-role key or ElevenLabs key.
3. Run `npm run build`, then `python3 -m http.server 8080 --directory dist`. Open `http://localhost:8080`. The static build uses Node 22 and its standard library. For GPS on a remote host, serve over HTTPS.
4. Run `npm test` for the GPS regression suite. Install the optional development dependencies with `npm ci` to regenerate basemaps or run `node scripts/responsive-art.mjs`.

The app reads `postcards`, `moments`, `landmarks` and `guides` from Postgres through PostgREST. Row-level security and explicit SELECT-only grants give visitors access to the public content. Staff seed or edit it through the private dashboard. The ten additional catalogue records add 30 illustrated scenes and 70 narrated cues. Kyoto, Hong Kong and Gold Coast contribute nine more scenes and 24 cues. Its `course_geometry` JSONB column holds each new race’s route, labels, source and terrain note.

The ten additional course records live in [catalogue/](catalogue/). Run `node scripts/seed-catalogue.mjs world` for the eight-race migration and `node scripts/seed-catalogue.mjs asia` for Singapore and Seoul. Toronto road locations also use the [City of Toronto Centreline](https://open.toronto.ca/dataset/toronto-centreline-tcl/) under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/).

## Publish

Set GitHub Pages to **GitHub Actions**. Add the repository variable `SUPABASE_URL` and Actions secret `SUPABASE_PUBLISHABLE_KEY`. A push to `main` assembles a static site in `dist/` and deploys it. The generated browser configuration contains only the project URL and publishable key. It is excluded from Git history.

## Verification

The public app was exercised signed out at desktop and mobile widths and opened in iOS Safari on an iPhone simulator. Simulated GPS runs covered distance accumulation across outings and reloads, route-marker movement, milestone artwork and actual audio playback, blocked-audio fallback, denied location access, and the finish cap. Anonymous write probes against all four live content tables returned HTTP 401. Outdoor GPS accuracy depends on the browser and device and has not been field-tested.
