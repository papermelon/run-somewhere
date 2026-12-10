import { cp, mkdir, writeFile } from 'node:fs/promises';

const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env;
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(SUPABASE_URL ?? '') ||
    !/^sb_publishable_[\w-]+$/.test(SUPABASE_PUBLISHABLE_KEY ?? '')) {
  throw new Error('Set the project URL and its browser publishable key.');
}
await mkdir('dist', { recursive: true });
const publicFiles = [
  'index.html', 'credits.html', 'style.css', 'course-map.css', 'app.js',
  'courses.js', 'course-map.js', 'flyover.js', 'tracker.js', 'voice.js', 'assets',
];
for (const name of publicFiles) {
  await cp(name, 'dist/' + name, { recursive: true });
}
await writeFile('dist/config.js', 'export default ' + JSON.stringify({
  url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY
}) + ';\n');
