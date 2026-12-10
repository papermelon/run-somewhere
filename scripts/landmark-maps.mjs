import sharp from 'sharp';
import {layout} from '../courses.js';
import {pointAt, pathThrough} from '../course-map.js';
import {catalogueRaces,geometry,landmarkArt} from './catalogue-data.mjs';
for (const race of await catalogueRaces()) {
  if (process.argv.length>2 && !process.argv.slice(2).includes(race.slug)) continue;
  const {points} = layout(geometry(race));
  const line = pathThrough(points.map(p=>p.slice(1)));
  const base = await sharp('assets/map-'+race.slug+'.webp').resize(1080,756).toBuffer();
  for (const mark of race.landmarks) {
    const stem = landmarkArt(race,mark);
    if (!/-(?:start|finish|km-\d+)$/.test(stem)) continue;
    const [x,y]=pointAt(points,mark.meters/1000);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="756" viewBox="0 0 1000 700">'+
      '<path d="'+line+'" fill="none" stroke="#192e27" stroke-width="9" stroke-linejoin="round"/>'+
      '<path d="'+line+'" fill="none" stroke="#e2ecaa" stroke-width="4" stroke-linejoin="round"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="18" fill="#fc9270" stroke="#20332a" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="#fff0cd"/>'+
      '<rect x="0" y="665" width="1000" height="35" fill="#203027"/><text x="18" y="690" font-family="sans-serif" font-size="17" fill="#efefd3">OpenFreeMap · OpenMapTiles · © OpenStreetMap contributors</text></svg>';
    const full=await sharp(base).composite([{input:Buffer.from(svg)}]).webp({quality:86}).toBuffer();
    await sharp(full).toFile('assets/'+stem+'.webp');
    await sharp(full).resize({width:720}).webp({quality:80}).toFile('assets/'+stem+'-small.webp');
  }
}
