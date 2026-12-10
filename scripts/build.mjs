import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(SUPABASE_URL ?? '') ||
    !/^sb_publishable_[\w-]+$/.test(SUPABASE_PUBLISHABLE_KEY ?? '')) {
  throw new Error('Set the project URL and its browser publishable key.');
}

const files = [
  'index.html', 'credits.html', 'style.css', 'course-map.css', 'app.js', 'profile.js', 'runner-badge.js', 'profile.css',
  'courses.js', 'course-map.js', 'flyover.js', 'route-tour.js', 'route-tour.css', 'elevation.js', 'elevation.css', 'route-flight.js', 'tracker.js', 'voice.js',
];
const sources = new Map(await Promise.all(files.map(async name => [name, await readFile(name, 'utf8')])));
sources.set('config.js', 'export default ' + JSON.stringify({
  url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY,
}) + ';\n');

// Keep the entry document and its module graph on the same release if a runner
// revisits during an update. The host may cache each static URL independently.
const hash = createHash('sha256');
for (const [name, source] of sources) hash.update(name).update(source);
const version = hash.digest('hex').slice(0, 12);
await mkdir('dist', { recursive: true });
for (let [name, source] of sources) {
  if (name.endsWith('.html') || name.endsWith('.js')) {
    source = source.replace(/(['"])(\.\/[\w-]+\.(?:js|css))\1/g,
      (match, quote, path) => quote + path + '?v=' + version + quote);
  }
  await writeFile('dist/' + name, source);
}
await cp('assets', 'dist/assets', { recursive: true });
