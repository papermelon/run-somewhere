import { courses, layout } from './courses.js';
import { pathThrough, pointAt } from './course-map.js';
import { createRouteFlight } from './route-flight.js';
import { createFlyover } from './flyover.js';
import { createElevation, filmKmAt, filmTimeAt } from './elevation.js';

const byId = id => document.getElementById(id);
const finish = 42.195;
const fmt = km => km === finish ? '42.195' : Number(km.toFixed(2)).toString();
export function createLocator(race) {
  const course = courses[race.slug];
  const {points} = layout(course);
  const [first,,last] = race.moments.map(moment => moment.course_km);
  byId('mini-route').setAttribute('d', pathThrough(points.map(p => p.slice(1))));
  byId('mini-section').setAttribute('d', pathThrough([pointAt(points,first), ...points.filter(p => p[0]>first && p[0]<last).map(p => p.slice(1)), pointAt(points,last)]));
  const ends = [points[0],points.at(-1)];
  ends.forEach((p,i) => { const dot = byId(i ? 'mini-finish' : 'mini-start'); dot.setAttribute('cx', p[1]); dot.setAttribute('cy',p[2]); });
  function position(km) {
    const [x,y] = pointAt(points,km);
    byId('mini-pin').setAttribute('cx',x);
    byId('mini-pin').setAttribute('cy',y);
  }
  return {
    position,
    label(mode, step, mark) {
      const preview = mode === 'preview', running = mode === 'run';
      const text = running ? mark.title : preview ? race.moments[step].place_name : race.section;
      const distance = running ? fmt((mark.courseMeters ?? mark.meters)/1000) : preview ? fmt(race.moments[step].course_km) : fmt(first) + '–' + fmt(last);
      byId('locator-place').textContent = text;
      byId('locator-km').textContent = 'Approx. km ' + distance;
      byId('map-key').textContent = 'Postcard · km ' + fmt(first) + '–' + fmt(last);
      byId('art-label').textContent = running && race.course_geometry && /-(?:start|finish|km-\d+)$/.test(mark.artwork) ? 'Geographic course reconstruction' : 'Illustrated reconstruction';
    }
  };
}

export function createRouteTour(race, onPosition) {
  const slug = race.slug, section = race.moments.map(moment => moment.course_km);
  const video = byId('film-player'), range = byId('tour-scrub'), play = byId('tour-play');
  const kinds = ['route', race.course_geometry ? 'section' : 'art', ...(slug === 'kyoto' ? ['film'] : [])];
  const modes = byId('tour-modes');
  modes.replaceChildren();
  let kind = slug === 'kyoto' ? 'film' : 'route', km = kind === 'film' ? 3 : 0;
  let running = false, frame = 0, prev = 0, open = false;
  let flight, painting, elevation, version = 0;
  const bounds = () => kind === 'route' ? [0,finish] : kind === 'film' ? [3,7] : [section[0],section.at(-1)];
  const buttons = kinds.map(key => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = {route:'Whole course', art:'Illustrated section', section:'Featured stretch', film:'Kyoto 3D film'}[key];
    btn.onclick = () => choose(key,true);
    modes.append(btn);
    return btn;
  });
  function draw() {
    const [lo,hi] = bounds();
    range.value = km;
    range.setAttribute('aria-valuetext', 'Course kilometer ' + fmt(km));
    byId('tour-km').textContent = 'km ' + km.toFixed(1);
    byId('tour-start').textContent = 'km ' + fmt(lo);
    byId('tour-end').textContent = fmt(hi) + ' km';
    if (kind === 'route' || kind === 'section') flight?.setKm(km);
    if (kind === 'art') painting?.setProgress((km-lo)/(hi-lo));
    elevation?.setKm(km);
    onPosition(km);
    const near = section.reduce((best,v,i) => Math.abs(km-v)<Math.abs(km-section[best])? i : best,0);
    let where = race.moments[near].place_name;
    if (km < section[0]-.2 || km > section.at(-1)+.2) {
      if (kind === 'film') where = km < section[0] ? 'Approaching the Katsura River' : 'Toward Sagano';
      else {
        const last = race.landmarks.filter(m => m.meters/1000 <= km).at(-1);
        where = last && km-last.meters/1000 < .35 ? last.title : 'Next landmark · ' + (race.landmarks.find(m => m.meters/1000 > km)?.title || race.finish_place);
      }
    }
    byId('tour-place').textContent = where;
  }
  function pause() {
    version++;
    running = false;
    cancelAnimationFrame(frame);
    video.pause();
    play.textContent = 'Play';
    play.setAttribute('aria-label','Play flyover');
  }
  function seek(value) {
    const [lo,hi] = bounds();
    km = Math.max(lo,Math.min(hi,value));
    if (kind === 'film' && Number.isFinite(video.duration)) video.currentTime = Math.min(video.duration,filmTimeAt(km));
    draw();
  }
  function tick(now) {
    if (!running || !open) return;
    const [lo,hi] = bounds();
    if (kind === 'film') km = filmKmAt(video.currentTime);
    else km = Math.min(hi,km + Math.min(now-prev,200)*(hi-lo)/(kind === 'route' ? 65000 : 18000));
    prev = now;
    draw();
    if (km >= hi && kind !== 'film') pause();
    else frame = requestAnimationFrame(tick);
  }
  async function start() {
    if (!open || running) return;
    const [lo,hi] = bounds();
    if (km >= hi-.001 || (kind === 'film' && video.ended)) seek(lo);
    running = true;
    play.textContent = 'Pause';
    play.setAttribute('aria-label','Pause flyover');
    const attempt = ++version;
    if (kind === 'film') {
      try { await video.play(); } catch { if (attempt === version) pause(); return; }
    }
    if (attempt !== version || !open) return;
    prev = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function choose(next, autoplay,reset=true) {
    pause();
    kind = next;
    const [lo,hi] = bounds();
    if (reset) km=lo;
    range.min = lo; range.max = hi; range.step = '0.01';
    buttons.forEach((btn,i) => btn.setAttribute('aria-pressed',String(kinds[i]===kind)));
    byId('run-stretch').hidden = kind !== 'section' && kind !== 'art';
    byId('run-stretch').textContent = 'Run this stretch · ' + fmt(section.at(-1) - section[0]) + ' km';
    const aerialMap = kind === 'route' || kind === 'section';
    byId('flight-canvas').hidden = !aerialMap;
    byId('fly-canvas').hidden = byId('fly-scene').hidden = kind !== 'art';
    video.hidden = kind !== 'film';
    byId('flight-credit').hidden = !aerialMap;
    byId('film-credit').hidden = kind !== 'film';
    if (aerialMap && !flight) flight=createRouteFlight(byId('flight-canvas'),slug);
    if (kind === 'art' && !painting) {
      byId('fly-scene').src='./assets/fly-'+slug+'.webp';
      byId('fly-scene').alt='Illustrated aerial of '+race.section;
      painting=createFlyover(byId('fly-canvas'),slug);
    }
    if (kind === 'film' && !video.hasAttribute('src')) video.src='./assets/katsura-river.mp4';
    if (kind === 'film' && reset && video.readyState) video.currentTime=0;
    byId('art-label').textContent = {film:'3D reconstruction · Katsura River',route:'Approximate route · aerial map',section:'Featured stretch · aerial map',art:'Illustrated aerial reconstruction'}[kind];
    draw();
    if (autoplay && !matchMedia('(prefers-reduced-motion: reduce)').matches) start();
  }
  play.onclick = () => running ? pause() : start();
  range.oninput = () => { pause(); seek(Number(range.value)); };
  video.onended = () => { km=7; draw(); pause(); };
  video.onloadedmetadata = () => { if (open && kind==='film' && km>3) seek(km); };
  video.onerror = () => { if (open && kind==='film') { choose('route',false); byId('tour-place').textContent='Film unavailable · whole course ready'; } };
  function enter(auto) {
    if (open) return;
    open=true;
    if (!elevation) elevation = createElevation(byId('tour-elevation'),slug,value => {
      const [lo,hi] = bounds();
      if (value < lo || value > hi) choose('route',false);
      pause(); seek(value);
    });
    choose(kind,auto,false);
  }
  function leave() {
    open=false;
    pause();
    for (const id of ['flight-canvas','fly-canvas','fly-scene','film-player']) byId(id).hidden=true;
  }
  return { enter,leave,pause,feature() { choose(race.course_geometry ? 'section' : 'art',true); },getKm:()=>km,destroy() {
    leave(); video.onloadedmetadata=null; video.onended=null; video.onerror=null;
    video.removeAttribute('src'); video.load();
    elevation?.destroy(); flight?.destroy(); painting?.destroy();
  }};
}
