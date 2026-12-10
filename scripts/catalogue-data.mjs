import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../catalogue/', import.meta.url);
export async function catalogueRaces() {
  const names = (await readdir(root)).filter(name => name.endsWith('.json')).sort();
  return Promise.all(names.map(async name => {
    const race = JSON.parse(await readFile(new URL(name,root),'utf8'));
    const {points, moments, landmarks} = race;
    if (name !== race.slug+'.json' || !/^[a-z0-9-]+$/.test(race.slug)
      || points.length < 20 || points[0][0] !== 0 || points.at(-1)[0] !== 42.195
      || !points.every(([k,lat,lon],i) => Number.isFinite(k) && (!i || points[i-1][0] < k) && Math.abs(lat)<=90 && Math.abs(lon)<=180)
      || moments.length !== 3 || !moments.every((m,i) => m.course_km>=0 && m.course_km<=42.195 && (!i || m.course_km>moments[i-1].course_km) && m.place_name && m.caption)
      || landmarks[0].meters !== 0 || landmarks.at(-1).meters !== 42195
      || !landmarks.every((m,i) => Number.isInteger(m.meters) && (!i || m.meters>landmarks[i-1].meters))
      || !race.source.startsWith('https://') || !race.official_url.startsWith('https://')) throw Error('Invalid postcard data in '+name);
    return race;
  }));
}
export function geometry(race) {
  return {points:race.points,labels:race.labels,segment:race.moments.map(m=>m.course_km),
    source:race.source,edition:race.course_edition,city:race.city,terrain:race.terrain_note,
    ...(race.replay ? {replay:race.replay} : {}),
    ...(race.field_note && race.field_source ? {field:{note:race.field_note,source:race.field_source}} : {})};
}
export function momentArt(slug,i) {return [slug+'-approach',slug,slug+'-exit'][i];}
export function guideRows(race) {
  return [['intro',race.introduction], ...race.moments.map((m,i)=>['moment-'+(i+1),m.caption]),
    ...race.landmarks.map(m=>['km-'+m.meters,m.guidance])];
}
export function landmarkArt(race,mark) {
  if (!mark.meters) return race.slug+'-start';
  if (mark.meters===42195) return race.slug+'-finish';
  const closest = race.moments.reduce((best,m,i,a) => Math.abs(m.course_km-mark.meters/1000)<Math.abs(a[best].course_km-mark.meters/1000)?i:best,0);
  if (Math.abs(race.moments[closest].course_km-mark.meters/1000)<0.5) return momentArt(race.slug,closest);
  return race.slug+'-km-'+mark.meters;
}
