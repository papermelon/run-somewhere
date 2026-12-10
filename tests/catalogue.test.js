import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {catalogueRaces,guideRows,landmarkArt,momentArt} from '../scripts/catalogue-data.mjs';

test('each worldwide postcard has local media for all of its published stops',async()=>{
  const races=await catalogueRaces();
  for (const slug of ['singapore','seoul']) assert(races.some(race => race.slug === slug), slug);
  for (const r of races) {
    const images=new Set([r.slug,...r.moments.map((_,i)=>momentArt(r.slug,i)),...r.landmarks.map(m=>landmarkArt(r,m))]);
    const files=[...images].flatMap(stem=>[stem+'.webp',stem+'-small.webp']);
    files.push('map-'+r.slug+'.webp','flight-buildings-'+r.slug+'.json',...guideRows(r).map(([cue])=>'audio/'+r.slug+'/'+cue+'-coach.mp3'));
    await Promise.all(files.map(async file=>assert((await stat(new URL('../assets/'+file,import.meta.url))).size>100,file)));
  }
});
