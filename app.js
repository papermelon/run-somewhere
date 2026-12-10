import config from './config.js';

const byId = (id) => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const raceSlug = new URL(location.href).searchParams.get('race') || 'kyoto';
let race;
let index = -1;
let timer;
let playing = false;
let mapVisible = false;

const mapShapes = {
  kyoto: {
    water: 'M-30 95 Q150 65 239 170 T380 320 T560 475',
    route: 'M514 377 Q455 333 399 302 T292 214 Q269 181 254 165 L259 135 Q280 111 325 100',
    bridge: 'M161 181 L238 108',
    waterLabel: [170, 270, 'Katsura River'],
    landmark: [102, 90, 'Togetsukyo'],
    inland: [345, 83, 'Sagano'],
    stops: [0.04, .52, .97]
  }
};

function prepareMap() {
  const shape = mapShapes[race.slug];
  const label = ([x, y, name]) => `<text x="${x}" y="${y}">${name}</text>`;
  byId('map-panel').innerHTML = `<svg viewBox="0 0 600 430" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Schematic of the ${race.section} course segment">
  <defs><pattern id="roads" width="76" height="84" patternTransform="rotate(-16)" patternUnits="userSpaceOnUse"><rect width="76" height="84" fill="#d7d8b5"/><path d="M0 0H76V84 M0 41H76 M35 0V41 M48 41V84" fill="none" stroke="#eee6cb" stroke-width="5"/></pattern></defs>
  <rect x="-900" y="-500" width="2400" height="1600" fill="url(#roads)"/>
  <path d="M-10 52 Q78 116 130 198T245 326 Q292 394 345 450H-10Z" fill="#81947e"/>
  <g fill="none" stroke="#acb697" stroke-width="2" opacity=".9"><path d="M-10 110Q49 125 96 206T234 377"/><path d="M-10 136Q40 142 78 221T209 394"/><path d="M-10 161Q26 170 60 237T185 408"/><path d="M-10 187Q11 194 42 254T158 419"/></g>
  <path d="${shape.water}" fill="none" stroke="#498c92" stroke-width="58"/>
  <path d="${shape.water}" fill="none" stroke="#8db9b9" stroke-width="42"/>
  <path d="${shape.bridge}" fill="none" stroke="#646855" stroke-width="11"/><path d="${shape.bridge}" fill="none" stroke="#f4ebca" stroke-width="6"/>
  <path d="${shape.route}" fill="none" stroke="#23392e" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  <path id="route" d="${shape.route}" fill="none" stroke="#ebfa9f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <g font-family="Georgia,serif" font-style="italic" font-size="19" fill="#263b32" stroke="#e3e1c4" stroke-width="4" paint-order="stroke">${label(shape.waterLabel)}${label(shape.landmark)}${label(shape.inland)}</g>
  <g id="runner-pin"><circle r="17" fill="#203a30" stroke="#f4ffd6" stroke-width="2"/><g stroke="#edfbab" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="4" cy="-7" r="2" fill="#edfbab"/><path d="M-7 -1l4-4 5 2 4 4 4-1 M1 -3l-4 7 5 3-1 4 M-3 4l-4 5h-4"/></g></g>
  </svg>`;
}

function positionRunner() {
  const route = byId('route');
  const fraction = mapShapes[race.slug].stops[Math.min(Math.max(index, 0), 2)];
  const point = route.getPointAtLength(route.getTotalLength() * fraction);
  byId('runner-pin').style.transform = `translate(${point.x}px,${point.y}px)`;
}

function createStops() {
  const buttons = race.moments.map((moment, i) => {
    const button = document.createElement('button');
    button.className = 'step';
    button.setAttribute('aria-label', 'Moment ' + (i + 1) + ', ' + moment.title);
    const number = document.createElement('span');
    number.textContent = String(i + 1);
    button.append(number);
    button.onclick = () => go(i, false);
    return button;
  });
  byId('progress').replaceChildren(...buttons);
}

function toggleMap(show) {
  mapVisible = show;
  byId('map-panel').hidden = !show;
  byId('scene').hidden = show;
  byId('map').setAttribute('aria-pressed', String(show));
  byId('landscape').setAttribute('aria-pressed', String(!show));
  byId('art-label').textContent = show ? 'Schematic · not to scale' : 'Illustrated reconstruction';
  if (show) positionRunner();
}

function go(next, autoplay) {
  clearTimeout(timer);
  index = next;
  const total = race.moments.length;
  const cover = index < 0;
  const done = index >= total;
  playing = autoplay && !cover && !done;
  const moment = race.moments[index];
  byId('chapter').textContent = cover ? 'Three moments on the course' : done ? 'What to take away' : `Moment 0${index+1} / 0${total}`;
  byId('moment').textContent = cover ? 'Try the approach.' : done ? 'Race-day note' : moment.title;
  byId('caption').textContent = cover ? race.introduction : done ? race.takeaway : moment.caption;
  const advance = byId('advance');
  advance.textContent = cover ? 'Start preview →' : index === total - 1 ? 'Race-day note →' : 'Next moment →';
  advance.hidden = done;
  byId('official').hidden = !done;
  byId('playback').hidden = cover;
  byId('playback').textContent = done ? 'Replay ↺' : playing ? 'Pause' : 'Play';
  byId('scene').style.setProperty('--zoom', [1, 1.08, 1.32, 1.12, 1][index+1]);
  byId('scene').style.setProperty('--origin', ['50% 50%', '90% 75%', '40% 58%', '93% 54%', '50% 50%'][index+1]);
  [...byId('progress').children].forEach((el, i) => {
    if (index === i) el.setAttribute('aria-current', 'step');
    else el.removeAttribute('aria-current');
  });
  if (mapVisible) positionRunner();
  if (playing) timer = setTimeout(() => go(index + 1, true), 8000);
}

async function openPostcard() {
  const url = new URL('/rest/v1/postcards', config.url);
  url.search = new URLSearchParams({slug: 'eq.' + raceSlug, select:'*,moments(position,title,caption)', 'moments.order':'position.asc'});
  const response = await fetch(url, {headers:{apikey:config.key}, signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error('Unavailable');
  [race] = await response.json();
  if (!race || !mapShapes[race.slug] || race.moments.length !== 3) throw Error('Missing postcard');
  document.title = race.race + ' · Run Somewhere';
  byId('city').textContent = race.city;
  byId('location').textContent = race.country + ' / ' + race.section;
  byId('race').textContent = race.race;
  byId('scene').src = './assets/' + race.slug + '.webp';
  byId('scene').alt = race.artwork_alt;
  byId('section-name').textContent = race.section;
  byId('official').href = race.official_url;
  prepareMap();
  createStops();
  byId('landscape').onclick = () => toggleMap(false);
  byId('map').onclick = () => toggleMap(true);
  byId('advance').onclick = () => go(index + 1, index === -1 ? !reducedMotion.matches : playing);
  byId('playback').onclick = () => index >= race.moments.length ? go(0, !reducedMotion.matches) : go(index, !playing);
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) go(index, false); });
  go(-1, false);
  byId('status').hidden = true;
  byId('card').hidden = false;
}

openPostcard().catch(() => {
  byId('status').innerHTML = '<h1>Postcard unavailable</h1><p>The course could not be loaded.</p><button class="primary">Try again</button> <a href="./">Open Kyoto</a>';
  byId('status').querySelector('button').onclick = () => location.reload();
}).finally(() => byId('postcard').setAttribute('aria-busy','false'));
