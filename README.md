# Run Somewhere

Try a stretch of an overseas marathon before booking the trip. Start with a 24-second illustrated postcard, switch between a runner’s view, a course map and an aerial flyover, then hear what the scene tells you about race day. Or run the marathon virtually from home, one GPS outing at a time.

**[Open Run Somewhere](https://papermelon.github.io/run-somewhere/)** · Singapore Builder Day, 10 December 2026 · Supabase project `run-somewhere` (`ylpvmmqdzgmvscngvhgl`)

![Three live mobile views of Run Somewhere](docs/mobile-postcards.jpg)

| Open a race | Try this stretch | Official details |
| --- | --- | --- |
| [Kyoto](https://papermelon.github.io/run-somewhere/?race=kyoto) | Follow the Katsura River toward Togetsukyo Bridge, then turn inland for Sagano. | [Kyoto Marathon course](https://kyoto-marathon.com/en/info/course/) |
| [Hong Kong](https://papermelon.github.io/run-somewhere/?race=hong-kong) | Drop below Victoria Harbour and climb toward daylight on Hong Kong Island. | [Standard Chartered Hong Kong Marathon](https://www.hkmarathon.com/course-maps/) |
| [Gold Coast](https://papermelon.github.io/run-somewhere/?race=gold-coast) | Run south from Main Beach toward the towers of Surfers Paradise. The postcard uses the 2026 reference course. | [ASICS Gold Coast Marathon](https://goldcoastmarathon.com.au/races/marathon/) |

## Try the demo

1. Pick **Start preview** on a postcard. Three illustrations take you along the featured stretch. Each has a place name, approximate kilometer and a small map showing its position on the marathon. Tap that map for the entire route, then use **Postcard section** to zoom in. The last caption links to the organizer.
2. Open [Kyoto Flyover](https://papermelon.github.io/run-somewhere/?race=kyoto&view=flyover) for the 28-second Katsura reconstruction at km 3–7. Drag the distance slider or the elevation chart to seek. **Whole course** follows the 42.195 km route on a moving aerial map. **Illustrated section** shows the featured scenery from above. Hong Kong and Gold Coast also have both map and illustrated flights. [Terrain sources and coverage](docs/elevation-sources.md)
3. Switch **Audio guide** on for original coaching and short histories of the places you pass. The transcript is available on screen. Narration can extend a moment beyond eight seconds so the guide can finish speaking.
4. Choose **Runner profile** to set a name, character and kit. That character appears on the course map, in the profile and in the landscape. Choose **Run where I am**, then **Start GPS run** outdoors. Your local distance advances the same distance toward the virtual finish. The runner shows this outing’s distance and the total. Stop and return in the same browser to continue and unlock landmarks, illustrations and audio.

Location is requested when you start GPS. Position fixes stay in memory. The app saves cumulative meters, favorites and your runner profile in this browser. Tracking pauses when the page is hidden. Clearing site data clears local progress. The course lines, images and landmark positions are reconstructions.

## Builder Day provenance

The first public Pages deployment served Kyoto alone. The live site was checked signed out before Hong Kong and Gold Coast were added. This repo began with an empty Git history and uses an independent Supabase Postgres project.

| Material | Origin and use |
| --- | --- |
| Existing runby.design work | The destination-preview idea and the Kyoto subject informed the entry. The only file redistributed intact is the unmodified `public/media/kyoto-2027/katsura-river.mp4`, published here as `assets/katsura-river.mp4` with the owner’s permission. Its SHA-256 is `f85719220b567e8088bfec83e337ffa346a5472359de7e6c8f569df1ce31a7c6`. The Kyoto elevation chart and film timing also derive from the numeric readouts accompanying the film in `progress.vtt`. The in-app credit page records the route, models, imagery, photographers, adaptations and licenses. [Film credits](https://papermelon.github.io/run-somewhere/credits.html) |
| Thru | The supplied recordings informed the landscape, map, character continuity and progress interactions. All visible interface elements, the runner artwork and the brand mark were created for this web app. |
| Built during the event | All app code, mobile layouts, GPS tracking and resume logic, map and flyover renderers, race selection, milestones, original prose, narration scripts, tests, database schema and seeds, and deployment workflow. The project uses GitHub Pages and reads the separate Supabase database at runtime. |
| Illustrations and voice | New AI-illustrated cover, moment, landmark and aerial plates, with responsive renditions. Twenty-four prerecorded ElevenLabs guides use a stock voice and the original scripts in Postgres. The browser loads static audio when enabled. [Image briefs](docs/artwork.md) · [Narration and cultural sources](docs/guide-sources.md) |
| Geographic data and route interpretation | Basemaps rendered from OpenFreeMap vector tiles using OpenMapTiles and © OpenStreetMap contributors. The full course lines use geographic anchors aligned with organizer maps and streets. [Route sources and accuracy](docs/route-accuracy.md). The aerial flight extrudes a selection of route-adjacent building footprints with approximate heights. Regeneration code lives in `scripts/maps.mjs` and `scripts/flight-buildings.mjs`. [OpenFreeMap](https://openfreemap.org/) · [OpenMapTiles](https://openmaptiles.org/) · [OSM attribution](https://www.openstreetmap.org/copyright) · [Gold Coast 2026 community map](https://goldcoastmarathon.com.au/wp-content/uploads/2026/06/GCM26-Community_Guide_Digital.pdf) |

## Run locally

1. Use a fresh Supabase project with the Data API enabled. Run the SQL files in `db/` in numeric order. The first migration creates and seeds one race and three moments. Later migrations add the other destinations, milestones and recorded-guide metadata. Migration 007 pins each moment to a course kilometer, place name and illustration, and aligns the Miami cue with the official 2026 turnaround.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for that project in your shell. Use its browser-publishable key. The app needs no password, service-role key or ElevenLabs key.
3. Run `npm run build`, then `python3 -m http.server 8080 --directory dist`. Open `http://localhost:8080`. The static build uses Node 22 and its standard library. For GPS on a remote host, serve over HTTPS.
4. Run `npm test` for the GPS regression suite. Install the optional development dependencies with `npm ci` to regenerate basemaps or run `node scripts/responsive-art.mjs`.

The app reads `postcards`, `moments`, `landmarks` and `guides` from Postgres through PostgREST. Row-level security and explicit SELECT-only grants give visitors access to the public content. Staff seed or edit it through the private dashboard. The live deployment contains three races, nine moments, twelve milestones and twenty-four guide recordings.

## Publish

Set GitHub Pages to **GitHub Actions**. Add the repository variable `SUPABASE_URL` and Actions secret `SUPABASE_PUBLISHABLE_KEY`. A push to `main` assembles a static site in `dist/` and deploys it. The generated browser configuration contains only the project URL and publishable key. It is excluded from Git history.

## Verification

The public app was exercised signed out at desktop and mobile widths and opened in iOS Safari on an iPhone simulator. Simulated GPS runs covered distance accumulation across outings and reloads, route-marker movement, milestone artwork and actual audio playback, blocked-audio fallback, denied location access, and the finish cap. Anonymous write probes against all four live content tables returned HTTP 401. Outdoor GPS accuracy depends on the browser and device and has not been field-tested.
