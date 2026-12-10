import config from './config.js';
import { updateRunnerBadge } from './runner-badge.js';
import { setupProfile } from './profile.js';
import { courses } from './courses.js';
import { createCourseMap } from './course-map.js';
import { createLocator, createRouteTour } from './route-tour.js';
import { metersFor, saved, stopRun, toggleSaved, tracking, watchRun } from './tracker.js';
import { guideText, playGuide, registerGuides, stopGuide } from './voice.js';

const el = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const FULL = 42195;
const MOMENT_MS = 8000;
const featured = ['kyoto', 'hong-kong', 'gold-coast'];
const titles = {kyoto:'Along the Katsura.', 'hong-kong':'Under the harbour.', 'gold-coast':'Beside the Pacific.'};
let races = [];
let race;
let map;
let tour;
let locator;
let mapOverride;
let mode = 'cover';
let view = 'landscape';
let step = 0;
let elapsed = 0;
let lastFrame = 0;
let animation = 0;
let lastPaint = 0;
let playing = false;
let speaking = false;
let voiceEnabled = false;
let speechVersion = 0;
let savedOnly = false;
let expanded = false;
let startPending = false;
let runMotion;
let displayedMeters = 0;
let runCourse;

function marathonRun(race) {
  return {key:race.slug, start:0, length:FULL, marks:race.landmarks, stretch:false};
}
function featuredRun(race) {
  const start = Math.round(race.moments[0].course_km * 1000);
  const marks = race.moments.map((moment, index) => {
    const courseMeters = Math.round(moment.course_km * 1000);
    return {meters:courseMeters - start, courseMeters, title:moment.place_name,
      guidance:moment.caption, artwork:moment.artwork, cue:'moment-' + (index + 1)};
  });
  const length = marks.at(-1).meters;
  return {key:race.slug + ':section:' + start + '-' + (start + length), start, length, marks, stretch:true};
}

const imagePath = stem => './assets/' + stem + '.webp';
const sceneSizes = '(max-width:720px) calc(100vw - 40px), (min-width:1640px) 960px, 62vw';
function imageChoices(stem) {
  const fullWidth = featured.includes(stem) || stem === 'kyoto-run' ? 1536 : 1080;
  return imagePath(stem + '-small') + ' 720w, ' + imagePath(stem) + ' ' + fullWidth + 'w';
}
const kmLabel = meters => meters === FULL ? '42.195' : (meters / 1000).toFixed(2);
function currentLandmark(meters = metersFor(runCourse.key)) {
  return runCourse.marks.filter(mark => mark.meters <= meters).at(-1);
}
function stopAudio() {
  speechVersion++;
  speaking = false;
  stopGuide();
}
function currentGuide() {
  if (mode === 'run') {
    const mark = currentLandmark();
    return [mark.cue ?? 'km-' + mark.meters, mark.guidance];
  }
  if (mode === 'preview') {
    return ['moment-' + (step + 1), race.moments[step].caption];
  }
  return ['intro', race.introduction];
}
function narrate() {
  stopAudio();
  if (!voiceEnabled || mode === 'recap') return;
  const [key, words] = currentGuide();
  const version = speechVersion;
  speaking = true;
  Promise.resolve(playGuide(race.slug, key, words)).catch(() => {}).finally(() => {
    if (version === speechVersion) speaking = false;
  });
}
function updateTranscript() {
  const [key, words] = currentGuide();
  el('transcript').textContent = guideText(race.slug, key, words) || words;
  el('guide-transcript').hidden = mode === 'recap';
}
function setScene(stem, alt) {
  const sizes = expanded ? '(min-width:1320px) 1244px, calc(100vw - 24px)' : sceneSizes;
  el('scene-small').sizes = sizes;
  el('scene').sizes = sizes;
  if (el('scene').getAttribute('src') !== imagePath(stem)) {
    el('scene-small').srcset = imagePath(stem + '-small') + ' 720w';
    el('scene').srcset = imageChoices(stem);
    el('scene').src = imagePath(stem);
  }
  el('scene').alt = alt;
}
function setView(next, refit = false) {
  const changed = next !== view;
  if (next !== 'flyover' && view === 'flyover') tour?.leave();
  view = next;
  const mapping = next === 'map', flying = next === 'flyover';
  if (!mapping || refit) mapOverride = undefined;
  el('map-panel').hidden = !mapping;
  el('scene-picture').hidden = el('scene').hidden = mapping || flying;
  el('locator').hidden = mapping || flying;
  el('map-legend').hidden = !mapping;
  el('map-earned').hidden = mode !== 'run';
  el('tour-controls').hidden = !flying;
  el('film-open').hidden = flying;
  el('map-edition').textContent = courses[race.slug].edition + ' · Approximate line';
  for (const id of ['landscape', 'map', 'flyover']) el(id).setAttribute('aria-pressed', String(id === next));
  el('runner').hidden = next !== 'landscape' || !['preview','run'].includes(mode);
  el('frame').dataset.view = el('card').dataset.view = next;
  if (flying) {
    if (changed) {
      stopPlayback();
      el('playback').textContent = 'Play';
    }
    if (!tour) tour = createRouteTour(race, km => locator.position(km));
    tour.enter(refit);
  } else {
    locator.label(mode,step,currentLandmark());
    if (mapping && refit) map.showAll();
  }
  paintPosition();
}
function paintPosition() {
  const segment = race.moments.map(moment => moment.course_km);
  let km = segment[0], progress = 0;
  if (mode === 'run') {
    km = (runCourse.start + displayedMeters) / 1000;
    const here = currentLandmark(displayedMeters);
    const next = runCourse.marks.find(mark => mark.meters > displayedMeters);
    progress = next ? (displayedMeters - here.meters) / (next.meters - here.meters) : 1;
  } else if (mode === 'preview') {
    const part = Math.min(elapsed / MOMENT_MS, 1);
    km = segment[step] + ((segment[step + 1] ?? segment[step]) - segment[step]) * part;
    progress = (step + part) / race.moments.length;
  } else if (mode === 'recap') {
    km = segment.at(-1);
    progress = 1;
  }
  const frame = el('frame');
  frame.style.setProperty('--runner-left', (19 + 53 * progress) + '%');
  updateRunnerBadge(mode === 'run' ? displayedMeters / 1000 : km, mode, runCourse.key, tracking() === runCourse.key, runCourse.stretch ? 'Stretch total' : 'Marathon total');
  frame.style.setProperty('--pan', (55 + 20 * progress) + '%');
  frame.style.setProperty('--terrain-shift', (3.5 - 7 * progress) + '%');
  frame.style.setProperty('--flight-x', (-4 + 8 * progress) + '%');
  frame.style.setProperty('--flight-y', (3 - 6 * progress) + '%');
  frame.style.setProperty('--flight-scale', (1.18 + progress * .13).toFixed(3));
  el('progress').style.setProperty('--line-progress', ((mode === 'cover' ? 0 : progress) * 100) + '%');
  if (view === 'map') {
    const virtualKm = mapOverride ?? km;
    const trackingPin = mode === 'run' && mapOverride === undefined;
    map.setKm(virtualKm, trackingPin, trackingPin ? runCourse.start / 1000 : 0);
    el('map-position').textContent = (trackingPin ? 'Your run' : 'Preview') + ' · km ' + Number(virtualKm.toFixed(2));
    el('map-earned').hidden = !trackingPin;
  }
  if (view === 'landscape') locator.position(km);
}
function stopPlayback() {
  cancelAnimationFrame(animation);
  playing = false;
  el('frame').classList.remove('striding');
  stopAudio();
}
function animate(now) {
  if (!playing || mode !== 'preview') return;
  elapsed = Math.min(MOMENT_MS, elapsed + Math.min(now - lastFrame, 250));
  lastFrame = now;
  if (now - lastPaint >= 80) {
    lastPaint = now;
    paintPosition();
  }
  if (elapsed >= MOMENT_MS && !speaking) {
    startMoment(step + 1, true);
    return;
  }
  animation = requestAnimationFrame(animate);
}
function startPlayback() {
  playing = true;
  lastFrame = performance.now();
  el('playback').textContent = 'Pause';
  el('frame').classList.add('striding');
  animation = requestAnimationFrame(animate);
}
function startMoment(i, auto) {
  stopPlayback();
  if (view === 'flyover') setView('landscape');
  mapOverride = undefined;
  step = i;
  elapsed = 0;
  mode = i >= race.moments.length ? 'recap' : 'preview';
  renderStory();
  if (mode === 'preview') {
    narrate();
    if (auto) startPlayback();
  }
}
function renderStory() {
  const cover = mode === 'cover', preview = mode === 'preview', recap = mode === 'recap', run = mode === 'run';
  const mark = currentLandmark();
  const moment = race.moments[step];
  el('card').dataset.mode = mode;
  el('view-heading').textContent = race.city + ' · ' + (run ? (runCourse.stretch ? 'Featured stretch' : 'Virtual marathon') : preview ? 'Course preview' : recap ? 'Race-day note' : 'Race postcard');
  el('chapter').textContent = cover ? 'Three moments on the course' : recap ? 'What to take away' : run ? (runCourse.stretch ? race.section : 'Your virtual marathon') : 'Moment 0' + (step + 1) + ' / 03';
  el('moment').textContent = cover ? (titles[race.slug] ?? race.section) : recap ? 'Race-day note' : run ? mark.title : moment.title;
  el('caption').textContent = cover ? race.introduction : recap ? race.takeaway : run ? mark.guidance : moment.caption;
  if (run) {
    setScene(mark.artwork, race.course_geometry && /-(?:start|finish|km-\d+)$/.test(mark.artwork)
      ? 'Course map showing ' + mark.title : 'Illustration of ' + mark.title);
  } else if (preview) {
    setScene(moment.artwork, moment.place_name + '. ' + moment.caption);
  } else {
    setScene(race.slug,race.artwork_alt);
  }
  el('advance').hidden = recap || run;
  el('advance').textContent = cover ? 'Start preview →' : step === 2 ? 'Race-day note →' : 'Next moment →';
  el('official').hidden = !recap && !run;
  el('official').className = run ? 'text-link' : 'primary';
  el('playback').hidden = cover || run;
  el('playback').textContent = recap ? 'Replay ↺' : playing ? 'Pause' : 'Play';
  el('open-run').hidden = !cover && !recap;
  el('open-run').textContent = metersFor(race.slug) > 0 ? 'My virtual run' : 'Run where I am';
  el('back').hidden = !run && !preview;
  el('gps-toggle').hidden = !run;
  el('distance').hidden = !run;
  el('run-progress').hidden = !run;
  el('progress').hidden = run;
  el('journal').hidden = !run;
  el('race-details').hidden = !cover && !run;
  el('gps-status').hidden = !run;
  el('voice').hidden = recap;

  const nextLandmark = runCourse.marks.find(item => item.meters > displayedMeters);
  el('course-label').textContent = run ? nextLandmark ? 'Next at ' + nextLandmark.meters / 1000 + ' km' : 'Finish line' : 'Postcard section';
  el('section-name').textContent = run ? (nextLandmark || mark).title : race.section;
  [...el('progress').children].forEach((button, i) => {
    if (preview && i === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  updateTranscript();
  if (run) updateRun(displayedMeters);
  setView(view);
}
function stopRunView() {
  if (tracking() === runCourse?.key) stopRun();
  clearTimeout(runMotion);
  el('frame').classList.remove('striding');
}
function updateRun(meters) {
  const moved = meters > displayedMeters;
  displayedMeters = meters;
  el('meters').textContent = kmLabel(meters) + ' km';
  el('run-goal').textContent = 'of ' + (runCourse.length / 1000) + ' km';
  el('run-fill').style.width = Math.min(meters / runCourse.length * 100, 100) + '%';
  const active = tracking() === runCourse.key;
  el('gps-toggle').disabled = startPending || meters >= runCourse.length;
  el('gps-toggle').textContent = meters >= runCourse.length ? (runCourse.stretch ? 'Stretch complete' : 'Marathon complete') : active ? 'Stop GPS run' : meters > 0 ? 'Continue GPS run' : 'Start GPS run';
  if (moved && active) {
    el('frame').classList.add('striding');
    clearTimeout(runMotion);
    runMotion = setTimeout(() => el('frame').classList.remove('striding'), 4000);
  }
  paintPosition();
}
function showRun(course) {
  stopRunView();
  stopPlayback();
  if (view === 'flyover') setView('landscape');
  runCourse = course;
  mode = 'run';
  displayedMeters = Math.min(course.length, metersFor(course.key));
  el('gps-status').textContent = course.stretch ? 'Start outdoors wherever you are. Each meter you cover moves you along this stretch. You can finish it across outings on this device.' : 'Run outdoors with this page visible. Each GPS kilometer adds to this marathon across outings. Only distance is saved on this device.';
  renderStory();
  renderLandmarks();
  setView(view, true);
  narrate();
}
async function toggleRun() {
  if (tracking() === runCourse.key) {
    stopRunView();
    updateRun(metersFor(runCourse.key));
    return;
  }
  if (startPending) return;
  startPending = true;
  const course = runCourse;
  const slug = course.key;
  const relevant = () => mode === 'run' && runCourse === course;
  updateRun(metersFor(slug));
  try {
    await watchRun(slug, {
      onUpdate(meters) { if (relevant()) updateRun(meters); },
      onStatus(message) {
        if (!relevant()) return;
        el('gps-status').textContent = message;
        updateRun(metersFor(slug));
      },
      onLandmark() {
        if (!relevant()) return;
        renderStory();
        renderLandmarks();
        narrate();
      }
    }, course.marks, course.length);
  } catch {
    if (relevant()) el('gps-status').textContent = 'GPS could not start. Check location access in your browser, then try again.';
  } finally {
    startPending = false;
    if (relevant()) updateRun(metersFor(slug));
  }
}
function renderLandmarks() {
  const meters = metersFor(runCourse.key);
  const cards = runCourse.marks.map(mark => {
    const earned = mark.meters <= meters;
    const article = document.createElement('article');
    article.className = earned ? 'landmark earned' : 'landmark upcoming';
    if (earned) {
      const img = document.createElement('img');
      img.sizes = '(max-width:900px) 44vw, 22vw';
      img.srcset = imageChoices(mark.artwork);
      img.src = imagePath(mark.artwork);
      img.alt = '';
      img.loading = 'lazy';
      article.append(img);
    }
    const box = document.createElement('div');
    const line = document.createElement('span');
    line.className = 'kicker';
    line.textContent = mark.meters === 0 ? 'Start line' : (mark.meters / 1000) + ' km' + (earned ? ' · Reached' : ' · Ahead');
    const title = document.createElement('h3');
    title.textContent = mark.title;
    box.append(line, title);
    if (earned) {
      const words = document.createElement('p');
      words.textContent = guideText(race.slug, mark.cue ?? 'km-' + mark.meters, mark.guidance);
      box.append(words);
    }
    article.append(box);
    return article;
  });
  el('milestones').replaceChildren(...cards);
}
function selectRace(slug, focus = false) {
  if (expanded) setExpanded(false);
  if (race) {
    stopPlayback();
    stopRunView();
    map.destroy();
    tour?.destroy();
    tour = undefined;
    mapOverride = undefined;
  }
  race = races.find(item => item.slug === slug) || races[0];
  runCourse = marathonRun(race);
  mode = 'cover';
  view = 'landscape';
  step = 0;
  elapsed = 0;
  displayedMeters = metersFor(race.slug);
  document.title = race.race + ' · Run Somewhere';
  el('city').textContent = race.city;
  el('location').textContent = race.country + ' / ' + race.section;
  el('race').textContent = race.race;
  el('official').href = race.official_url;
  el('race-source').href = race.official_url;
  const field = race.course_geometry?.field;
  el('race-field').hidden = !field;
  if (field) {
    el('race-field').href = field.source;
    el('race-field').textContent = field.note + ' ↗';
  }
  const courseLink = el('course-source');
  courseLink.href = courses[race.slug].source;
  el('tour-source').href = courseLink.href;
  const replay = race.course_geometry?.replay;
  el('tour-replay').hidden = !replay;
  if (replay) el('tour-replay').href = replay;
  courseLink.textContent = (race.course_edition || courses[race.slug].edition) + ' · View course source ↗';
  el('film-open').textContent = race.course_geometry ? 'Fly the featured stretch ↗' : 'Open route flyover ↗';
  el('race-details').open = false;
  const date = race.event_date ? new Date(race.event_date + 'T12:00:00Z') : null;
  const facts = [
    ['Next race', date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}) : ''],
    ['Distance', '42.195 km'],
    ['Course reference', race.course_edition || courses[race.slug].edition],
    ['Start', race.start_place || race.landmarks[0].title],
    ['Finish', race.finish_place || race.landmarks.at(-1).title]
  ];
  el('race-facts').replaceChildren(...facts.filter(([,value]) => value).flatMap(([label,value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    return [dt, dd];
  }));
  el('fly-scene').removeAttribute('src');
  el('guide-transcript').open = false;
  locator = createLocator(race);
  map = createCourseMap(el('map-panel'), race.slug, race.moments.map(moment => moment.course_km));
  const stops = race.moments.map((moment, i) => {
    const button = document.createElement('button');
    button.className = 'step';
    button.setAttribute('aria-label', 'Moment ' + (i + 1) + ', ' + moment.title);
    const number = document.createElement('span');
    number.textContent = i + 1;
    button.append(number);
    button.onclick = () => startMoment(i, false);
    return button;
  });
  el('progress').replaceChildren(...stops);
  renderStory();
  renderGallery();
  if (focus) {
    window.scrollTo({top: 0, behavior:'instant'});
    el('city').focus({preventScroll:true});
  }
}
function renderGallery() {
  const country = el('country-filter').value;
  const visible = races.filter(item => (!country || item.country === country) && (!savedOnly || saved(item.slug)));
  el('race-count').textContent = visible.length + (visible.length === 1 ? ' marathon' : ' marathons');
  el('no-saved').hidden = visible.length > 0;
  const cards = visible.map(item => {
    const card = document.createElement('article');
    card.className = 'race-card';
    const link = document.createElement('a');
    link.className = 'choose-link';
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.set('race', item.slug);
    url.searchParams.delete('view');
    link.href = url.href;
    link.setAttribute('aria-label', 'Open ' + item.race + ' postcard');
    link.onclick = evt => {
      if (evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey) return;
      evt.preventDefault();
      history.pushState(null,'',link.href);
      selectRace(item.slug, true);
    };
    const photo = document.createElement('img');
    photo.sizes = '(max-width:720px) 32vw, (min-width:1640px) 470px, 30vw';
    photo.srcset = imageChoices(item.slug);
    photo.src = imagePath(item.slug);
    photo.alt = '';
    photo.loading = 'lazy';
    const text = document.createElement('div');
    const country = document.createElement('span');
    country.className = 'kicker';
    country.textContent = [item.city === item.country ? '' : item.city,item.country].filter(Boolean).join(' · ');
    const title = document.createElement('h3');
    title.textContent = item.race;
    const subtitle = document.createElement('p');
    subtitle.textContent = item.section + ' ↗';
    const edition = document.createElement('small');
    edition.className = 'race-edition';
    const year = (item.course_edition || courses[item.slug].edition).match(/\d{4}/)?.[0];
    edition.textContent = (year ? year + ' course · ' : '') + 'km ' + item.moments[0].course_km + '–' + item.moments.at(-1).course_km;
    text.append(country, title, subtitle, edition);
    link.append(photo, text);
    const button = document.createElement('button');
    button.className = 'save';
    const reflect = () => {
      const selected = saved(item.slug);
      button.textContent = selected ? '✓ Saved' : '+ Save';
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', (selected ? 'Unsave ' : 'Save ') + item.race);
    };
    reflect();
    button.onclick = () => {
      toggleSaved(item.slug);
      if (savedOnly) renderGallery(); else reflect();
    };
    card.append(link,button);
    return card;
  });
  el('race-grid').replaceChildren(...cards);
}
function setExpanded(value) {
  expanded = value;
  document.body.classList.toggle('expanded-view', value);
  const sizes = value ? '(min-width:1320px) 1244px, calc(100vw - 24px)' : sceneSizes;
  el('scene-small').sizes = sizes;
  el('scene').sizes = sizes;
  el('expand-view').setAttribute('aria-expanded', String(value));
  el('expand-label').textContent = value ? 'Exit expanded view' : 'Expand view';
  el('expand-view').title = el('expand-label').textContent;
  el('expand-icon').setAttribute('d', value ? 'M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5' : 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5');
  window.scrollTo({top:0,behavior:'instant'});
  if (view === 'map') requestAnimationFrame(() => map.showAll());
}
function bindControls() {
  el('expand-view').onclick = () => setExpanded(!expanded);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded && !el('profile-dialog').open) {
      setExpanded(false);
      el('expand-view').focus({preventScroll:true});
    }
  });
  el('advance').onclick = () => startMoment(mode === 'cover' ? 0 : step + 1, mode === 'cover' ? !reduced.matches : playing);
  el('playback').onclick = () => {
    if (mode === 'recap') return startMoment(0, !reduced.matches);
    if (playing) { stopPlayback(); el('playback').textContent = 'Play'; }
    else { if (view === 'flyover') setView('landscape'); narrate(); startPlayback(); }
  };
  for (const id of ['landscape','map','flyover']) el(id).onclick = () => setView(id,true);
  el('open-run').onclick = () => showRun(marathonRun(race));
  el('run-stretch').onclick = () => {
    if (expanded) setExpanded(false);
    showRun(featuredRun(race));
    el('gps-toggle').focus();
  };
  el('back').onclick = () => {
    stopRunView();
    stopPlayback();
    runCourse = marathonRun(race);
    mode = 'cover';
    renderStory();
    setView(view, true);
  };
  el('gps-toggle').onclick = toggleRun;
  el('voice').onclick = () => {
    voiceEnabled = !voiceEnabled;
    el('voice').setAttribute('aria-pressed',String(voiceEnabled));
    el('voice').textContent = voiceEnabled ? '◖ Audio guide on' : '◖ Audio guide off';
    if (voiceEnabled) narrate(); else stopAudio();
  };
  el('film-open').onclick = () => {
    setView('flyover',true);
    if (race.course_geometry) tour.feature();
    el('flyover').focus({preventScroll:true});
    requestAnimationFrame(() => el('frame').scrollIntoView({block:'start',behavior:'instant'}));
  };
  el('locator').onclick = () => { setView('map',true); el('map').focus({preventScroll:true}); };
  el('tour-map').onclick = () => {
    const km = tour.getKm();
    setView('map',true);
    mapOverride = km;
    paintPosition();
    el('map').focus({preventScroll:true});
  };
  el('country-filter').onchange = renderGallery;
  el('saved-filter').onclick = () => {
    savedOnly = !savedOnly;
    el('saved-filter').setAttribute('aria-pressed', String(savedOnly));
    el('saved-filter').textContent = savedOnly ? 'Show all races' : 'Saved races';
    renderGallery();
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    tour?.pause();
    if (playing) { stopPlayback(); el('playback').textContent = 'Play'; }
    else stopAudio();
  });
  window.addEventListener('popstate', () => {
    const target = new URL(location.href).searchParams.get('race') || 'kyoto';
    if (target !== race.slug) selectRace(target, true);
    const targetView = new URL(location.href).searchParams.get('view');
    openView(targetView);
  });
}
function openView(target) {
  if (target === 'stretch') {
    setView('flyover',true);
    tour.feature();
  } else {
    setView(['map','flyover'].includes(target) ? target : 'landscape',true);
  }
}
async function openApp() {
  const url = new URL('/rest/v1/postcards', config.url);
  url.search = new URLSearchParams({
    select:'*,moments(position,title,caption,course_km,place_name,artwork),landmarks(meters,title,guidance,artwork),guides(cue,transcript,recording)',
    'moments.order':'position.asc', 'landmarks.order':'meters.asc'
  });
  const response = await fetch(url, {headers:{apikey:config.key}, signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error('Unavailable');
  const rows = await response.json();
  for (const row of rows) {
    if (/^[a-z0-9-]+$/.test(row.slug) && row.course_geometry?.points?.length && row.course_geometry?.labels?.length) {
      courses[row.slug] = row.course_geometry;
    }
  }
  const priority = slug => featured.includes(slug) ? featured.indexOf(slug) : featured.length;
  races = rows.filter(row => Object.hasOwn(courses,row.slug) && row.moments?.length === 3 && row.landmarks?.length)
    .sort((a,b) => priority(a.slug)-priority(b.slug) || a.city.localeCompare(b.city));
  const countries = [...new Set(races.map(item => item.country))].sort((a,b)=>a.localeCompare(b));
  el('country-filter').replaceChildren(new Option('All destinations',''),...countries.map(name => new Option(name,name)));
  if (!races.length) throw Error('Missing postcards');
  for (const item of races) registerGuides(item.slug, item.guides);
  bindControls();
  selectRace(new URL(location.href).searchParams.get('race') || 'kyoto');
  el('status').hidden = true;
  el('card').hidden = false;
  el('races').hidden = false;
  const initial = new URL(location.href).searchParams.get('view');
  if (initial) openView(initial);
}
setupProfile(() => races, () => {
  tour?.pause();
  if (playing) {
    stopPlayback();
    el('playback').textContent = 'Play';
  } else stopAudio();
});
openApp().catch(error => {
  console.error('Postcard could not open', error.message);
  el('status').innerHTML = '<h1>Postcard unavailable</h1><p>The course could not be loaded.</p><button class="primary">Try again</button>';
  el('status').querySelector('button').onclick = () => location.reload();
}).finally(() => el('postcard').setAttribute('aria-busy','false'));
