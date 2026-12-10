import { courses } from '../courses.js';
import { catalogueRaces, geometry } from './catalogue-data.mjs';
const all = {...courses};
for (const race of await catalogueRaces()) all[race.slug] = geometry(race);
const requested = process.argv.slice(2);
for (const slug of requested) if (!(slug in all)) throw Error('Unknown course '+slug);
export const mapCourses = requested.length ? Object.fromEntries(requested.map(slug=>[slug,all[slug]])) : all;
