import { courses } from './courses.js';
// Reconstructed heights and segment provenance are documented in docs/elevation-sources.md.
const profiles = {
  kyoto: {
    start: 3, end: 7, bounds: [25, 50], ticks: [3, 4, 5, 6, 7],
    heights: [28,28,28,29,29,29,29,29,29,30,31,32,34,35,35,35,35,35,35,35,35,35,36,36,36,37,37,36,36,36,36,36,38,38,40,42,43,44,46,48,49],
    title: 'Katsura River elevation',
    note: 'The riverbank stays near 36 m before the rise into Sagano.',
    source: './credits.html', credit: 'Film reconstruction'
  },
  'hong-kong': {
    start: 32, end: 36, bounds: [-30, 20], ticks: [32,33,34,35,36],
    heights: [5,0,-30,0,15],
    title: 'Harbour tunnel elevation',
    note: 'The road drops below sea level, then climbs toward Hong Kong Island.',
    source: "https://resources.hkmarathon.com/file/SCHKM2026_Runner%27s%20Guide_Marathon_FINAL_v3.pdf#page=41",
    credit: '2026 organizer chart'
  },
  'gold-coast': {
    start: 6.8, end: 9, bounds: [0, 12], ticks: [6.8,7.8,9], band: [1,10],
    title: 'Coastal course terrain',
    note: 'The 2025 course ranged from 1 to 10 m over the full marathon.',
    source: 'https://goldcoastmarathon.com.au/wp-content/uploads/2025/03/GCM25-Course-Map.pdf#page=1',
    credit: '2025 organizer chart'
  }
};

// First quarter-second cue for each displayed tenth of a kilometer, from 3.0 to 7.0.
const filmCues = [
  0,.25,.75,1,1.5,2,2.25,2.75,3,3.5,4,4.5,4.75,5.25,5.75,6.75,8.25,9.25,
  9.5,10,10.25,10.75,11.25,11.5,12,12.25,12.5,13,13.5,14,14.75,17.75,24,
  24.5,24.75,25.25,25.75,26.25,26.5,27,27.5
];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Preserve the camera holds. Between cues, only smooth the final quarter-second.
export function filmKmAt(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return 3;
  const next = filmCues.findIndex(t => t > seconds);
  if (next === -1) return 7;
  const part = clamp((seconds - filmCues[next] + .25) / .25, 0, 1);
  return 3 + (next - 1 + part) / 10;
}

export function filmTimeAt(km) {
  if (!Number.isFinite(km)) return 0;
  const tenths = Math.round((clamp(km, 3, 7) - 3) * 1e7) / 1e6;
  const lower = Math.floor(tenths);
  if (tenths === lower) return filmCues[lower];
  return filmCues[lower + 1] - (1 - tenths + lower) * .25;
}

function sampleHeight(profile, fraction) {
  const point = clamp(fraction, 0, 1) * (profile.heights.length - 1);
  const i = Math.floor(point), a = profile.heights[i], b = profile.heights[Math.min(i+1,profile.heights.length-1)];
  return a + (b - a) * (point-i);
}

function heightLabel(n) {
  return Math.round(n).toString().replace('-', '−') + ' m';
}

export function createElevation(container, slug, onSeekKm) {
  const profile = profiles[slug];
  if (!profile) {
    const course = courses[slug];
    const root = document.createElement('section');
    root.className = 'elevation-profile';
    const heading = document.createElement('h3'), text = document.createElement('p'), source = document.createElement('a');
    heading.textContent = 'Course terrain';
    text.textContent = course.terrain;
    source.textContent = 'Organizer’s course guide ↗';
    source.href = course.source;
    root.append(heading,text,source);
    container.replaceChildren(root);
    return {setKm() {},destroy() {root.remove();}};
  }
  const { start, end, bounds, heights, band } = profile;
  const toY = height => 96 - (height - bounds[0]) / (bounds[1]-bounds[0]) * 88;
  const xPercent = km => (km-start)/(end-start)*100;
  const line = heights?.map((h,i) => (i ? 'L' : 'M') + (i/(heights.length-1)*1000).toFixed(2) + ',' + toY(h).toFixed(2)).join(' ');
  const shape = line
    ? `<path class="ep-fill" d="${line} L1000,100 L0,100 Z"/><path class="ep-line" d="${line}" vector-effect="non-scaling-stroke"/>`
    : `<rect class="ep-band" x="0" width="1000" y="${toY(band[1])}" height="${toY(band[0])-toY(band[1])}"/>`;
  const zero = bounds[0] < 0 ? `<line class="ep-zero" x1="0" y1="${toY(0)}" x2="1000" y2="${toY(0)}" vector-effect="non-scaling-stroke"/>` : '';
  const axis = band ?? bounds;
  const ticks = profile.ticks.map((km, i) => `<span class="ep-tick${i===0?' first':i===profile.ticks.length-1?' last':''}" style="left:${xPercent(km)}%">${km} km</span>`).join('');
  const root=document.createElement('section');
  root.className='elevation-profile';
  root.setAttribute('aria-label',profile.title);
  root.innerHTML = `<div class="ep-head"><h3>${profile.title}</h3><span class="ep-reading"></span></div>
    <div class="ep-grid"><div class="ep-y" aria-hidden="true"><span style="top:${toY(axis[1])}%">${heightLabel(axis[1])}</span><span style="top:${toY(axis[0])}%">${heightLabel(axis[0])}</span></div>
    <div class="ep-plot"><svg aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none">${shape}${zero}</svg>
    <div class="ep-cursor" aria-hidden="true"></div>${heights?'<i class="ep-dot" aria-hidden="true"></i>':''}
    ${onSeekKm?'<input class="ep-seek" type="range" step="0.1">':''}</div>
    <div class="ep-axis" aria-hidden="true">${ticks}</div></div>
    <div class="ep-source"><p>${profile.note}</p><a href="${profile.source}" target="_blank" rel="noopener">${profile.credit} ↗</a></div>`;
  container.replaceChildren(root);
  const reading = root.querySelector('.ep-reading');
  const cursor = root.querySelector('.ep-cursor');
  const dot = root.querySelector('.ep-dot');
  const seek = root.querySelector('.ep-seek');
  if (seek) {
    seek.min=start; seek.max=end;
    seek.setAttribute('aria-label','Seek '+profile.title+' by course kilometer');
    seek.addEventListener('input', () => {
      const km = Number(seek.value);
      setKm(km);
      onSeekKm(km);
    });
  }
  let previousKm;
  function setKm(value) {
    if (!Number.isFinite(value) || value === previousKm) return;
    previousKm=value;
    const km=clamp(value,start,end), fraction=(km-start)/(end-start), inRange=km===value;
    const x=(fraction*100)+'%';
    cursor.hidden=!inRange;
    cursor.style.left=x;
    let altitude;
    if(dot) {
      altitude=sampleHeight(profile,fraction);
      dot.hidden=!inRange;
      dot.style.left=x;
      dot.style.top=toY(altitude)+'%';
    }
    const text = !inRange ? (value<start?'Ahead at km '+start:'Passed at km '+end)
      : 'Km '+km.toFixed(1)+(heights?' · ≈ '+heightLabel(altitude):' · coastal plain');
    if (reading.textContent!==text) reading.textContent=text;
    if (seek) {
      seek.value=km;
      seek.setAttribute('aria-valuetext', text);
    }
  }
  setKm(start);
  return {setKm, destroy(){root.remove();}};
}
