import { courses, layout, projected } from './courses.js';

const finishKm = 42.195;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const ink = '#263a31';
const districts = {
  kyoto: { roof: '#c5bc92', light: '#aaa480', dark: '#73775e', haze: '#c0cdb3' },
  'hong-kong': { roof: '#c9c6b4', light: '#98aca6', dark: '#697d7b', haze: '#b6d1c6' },
  'gold-coast': { roof: '#e1d2ab', light: '#bcbeaa', dark: '#899182', haze: '#bbd9cf' }
};

function location(points, km) {
  let i = 1;
  while (i < points.length - 1 && km > points[i][0]) i++;
  const [a, b] = [points[i - 1], points[i]];
  const t = clamp((km - a[0]) / (b[0] - a[0]), 0, 1);
  return { x: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t, i };
}

function anglesFor(points) {
  // Unwrap headings so that the camera can bank gently through a north crossing.
  const angles = [0];
  for (let i = 1; i < points.length; i++) {
    let angle = Math.atan2(points[i][2] - points[i - 1][2], points[i][1] - points[i - 1][1]);
    if (i > 1) {
      while (angle - angles[i - 1] > Math.PI) angle -= 2 * Math.PI;
      while (angle - angles[i - 1] < -Math.PI) angle += 2 * Math.PI;
    }
    angles.push(angle);
  }
  return angles;
}

function cameraHeading(points, angles, km) {
  // Weight each segment by the distance it occupies inside a moving window.
  // This gives continuous yaw on both sides of a sharp turnaround.
  const lo = Math.max(0, km - .55), hi = Math.min(finishKm, km + .85);
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const weight = Math.max(0, Math.min(hi, points[i][0]) - Math.max(lo, points[i - 1][0]));
    total += weight * angles[i];
  }
  return total / (hi - lo);
}

function path(ctx, vertices, close = true) {
  ctx.beginPath();
  vertices.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (close) ctx.closePath();
}

export function createRouteFlight(canvas, slug) {
  const course = courses[slug];
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!course || !ctx) return { setKm() {}, destroy() {} };
  const {points, pixel} = layout(course);
  const angles = anglesFor(points);
  const palette = districts[slug] ?? districts.kyoto;
  const labels = course.labels.map(([lat, lon, name]) => [...pixel(...projected(lat, lon)), name]);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const map = new Image();
  const abort = new AbortController();
  let buildings = [], km = 0, frame = 0, disposed = false;
  const city = course.city ?? { kyoto: 'Kyoto', 'hong-kong': 'Hong Kong', 'gold-coast': 'Gold Coast' }[slug];
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', city + ' marathon aerial course reconstruction');

  function render() {
    frame = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || disposed) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#647368'; ctx.fillRect(0, 0, w, h);

    const here = location(points, km);
    const camera = reduced.matches ? location(points, Math.floor(km / 2) * 2) : here;
    const heading = reduced.matches ? -Math.PI / 2 : cameraHeading(points, angles, km);
    const fx = Math.cos(heading), fy = Math.sin(heading), rx = -fy, ry = fx;
    const originX = w * .5, originY = h * .68;
    const scale = Math.min(w / (reduced.matches ? 230 : 125), h / 76);
    const tilt = reduced.matches ? .88 : .57;
    const pitchHeight = Math.sqrt(1 - tilt * tilt) * 1.2;
    const depth = h * .91 / (scale * tilt);

    function project(x, y, z = 0) {
      const dx = x - camera.x, dy = y - camera.y;
      const f = dx * fx + dy * fy, side = dx * rx + dy * ry;
      const ratio = 1 + f / depth;
      if (ratio < .2) return null;
      return [originX + side * scale / ratio, originY - (f * tilt + z * pitchHeight) * scale / ratio, f];
    }

    // Perspective-correct scan bands sample one geographic texture from behind
    // the runner to the far horizon; no remote tiles or WebGL context required.
    if (map.naturalWidth) {
      const band = Math.max(4, Math.ceil(h / 65));
      for (let y = 0; y < h; y += band) {
        const cy = y + band / 2;
        const forward = (originY - cy) / (scale * tilt - (originY - cy) / depth);
        const ratio = 1 + forward / depth;
        const sx = scale / ratio, sy = -scale * tilt / (ratio * ratio);
        const centerX = camera.x + fx * forward, centerY = camera.y + fy * forward;
        const a = rx * sx, c = ry * sx, b = fx * sy, d = fy * sy;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, y, w, band + .4); ctx.clip();
        ctx.transform(a, b, c, d, originX - centerX * a - centerY * c, cy - centerX * b - centerY * d);
        ctx.drawImage(map, 0, 0, 1000, 700);
        ctx.restore();
      }
    }
    // Draw actual local building outlines back-to-front. Heights are map
    // estimates and are gently exaggerated for legibility at postcard scale.
    const visible = [];
    for (const ring of buildings) {
      const ground = project(ring[0], ring[1]);
      if (!ground || ground[2] > depth * 1.65 || ground[0] < -28 || ground[0] > w + 28 || ground[1] < -15 || ground[1] > h + 65) continue;
      const size = scale / (1 + ground[2] / depth);
      const height = ring[2] * size;
      if (height < 1.2 && size < 1.4) continue;
      visible.push({ring, forward:ground[2], priority:height});
    }
    // Limit painting in especially dense city centres without losing the towers.
    if (visible.length > 750) {
      visible.sort((a, b) => b.priority - a.priority);
      visible.length = 750;
    }
    visible.sort((a, b) => b.forward - a.forward);
    for (const {ring} of visible) {
      const bottom = [], roof = [];
      for (let i = 3; i < ring.length; i += 2) {
        const x = ring[0] + ring[i], y = ring[1] + ring[i + 1];
        bottom.push(project(x, y)); roof.push(project(x, y, ring[2]));
      }
      if (bottom.some(p => !p) || bottom.length < 3) continue;
      for (let i = 0; i < bottom.length; i++) {
        const j = (i + 1) % bottom.length;
        if (bottom[j][0] > bottom[i][0]) continue;
        path(ctx, [bottom[i], bottom[j], roof[j], roof[i]]);
        ctx.fillStyle = bottom[j][1] > bottom[i][1] ? palette.dark : palette.light;
        ctx.fill();
      }
      path(ctx, roof); ctx.fillStyle = palette.roof; ctx.fill();
    }
    const mist = ctx.createLinearGradient(0, 0, 0, h * .46);
    mist.addColorStop(0, palette.haze + 'b8'); mist.addColorStop(.45, palette.haze + '44'); mist.addColorStop(1, palette.haze + '00');
    ctx.fillStyle = mist; ctx.fillRect(0, 0, w, h * .46);

    // Subdivide segments at the near plane and vary ribbon width by depth.
    function ribbon(from, to, color, weight) {
      if (to <= from) return;
      let a = location(points, from);
      for (let k = from; k < to;) {
        const next = Math.min(to, points[a.i][0] > k + .000001 ? points[a.i][0] : to, k + .17);
        const b = location(points, next);
        const p = project(a.x, a.y), q = project(b.x, b.y);
        if (p && q && ((p[1] > -40 && p[1] < h + 40) || (q[1] > -40 && q[1] < h + 40))) {
          ctx.lineWidth = clamp(weight / (1 + (p[2] + q[2]) / (2 * depth)), .8, weight * 2);
          ctx.strokeStyle = color; path(ctx, [p, q], false); ctx.stroke();
        }
        k = next; a = b;
      }
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    ribbon(0, finishKm, '#293e38', 7);
    ribbon(0, finishKm, '#ebf2a6', 3.6);
    ribbon(0, km, '#ff946d', 3.7);

    const occupied = [];
    function sign(x, y, title, flag = false) {
      const p = project(x, y);
      if (!p || p[0] < 10 || p[0] > w - 10 || p[1] < 32 || p[1] > h - 16) return;
      if (!flag && Math.abs(p[0] - originX) < 28 && Math.abs(p[1] - originY) < 44) return;
      ctx.font = flag ? 'bold 11px ui-monospace, monospace' : 'italic 15px Georgia, serif';
      const width = ctx.measureText(title).width + 14, height = flag ? 20 : 23;
      const left = clamp(p[0] + 7, 5, w - width - 5), top = p[1] - (flag ? 35 : 27);
      if (occupied.some(([l,t,r,b]) => left < r + 4 && left + width > l - 4 && top < b + 3 && top + height > t - 3)) return;
      occupied.push([left, top, left + width, top + height]);
      ctx.strokeStyle = '#ebefc8'; ctx.lineWidth = 1;
      path(ctx, [[p[0],p[1]], [p[0],top + height / 2], [left,top + height / 2]], false); ctx.stroke();
      ctx.fillStyle = flag ? ink : '#223a32dc'; ctx.fillRect(left,top,width,height);
      ctx.fillStyle = flag ? '#f1f5ab' : '#f7edd2'; ctx.textBaseline = 'middle'; ctx.fillText(title,left + 7,top + height / 2);
    }
    const start = points[0], finish = points.at(-1);
    sign(...(km > finishKm / 2 ? finish : start).slice(1), km > finishKm / 2 ? 'FINISH' : 'START', true);
    const distances = labels.map(p => [Math.hypot(p[0]-here.x,p[1]-here.y),p]).sort((a,b)=>a[0]-b[0]);
    for (const [,place] of distances) sign(...place);

    const current = project(here.x, here.y);
    if (current) {
      const [x,y] = current;
      ctx.beginPath(); ctx.ellipse(x,y,16,7,0,0,2*Math.PI); ctx.fillStyle='#182d3380';ctx.fill();
      ctx.beginPath(); ctx.ellipse(x,y-1,11,5,0,0,2*Math.PI);ctx.strokeStyle='#f9f9be';ctx.lineWidth=1.3;ctx.stroke();
      path(ctx, [[x,y-17],[x+6,y-3],[x,y-6],[x-6,y-3]]);
      ctx.fillStyle='#ff986c';ctx.strokeStyle=ink;ctx.lineWidth=1.7;ctx.fill();ctx.stroke();
    }
    canvas.dataset.km = km.toFixed(3);
    canvas.dataset.ready = String(Boolean(map.naturalWidth));
  }

  function schedule() {
    if (!disposed && !frame) frame = requestAnimationFrame(render);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(canvas); reduced.addEventListener('change', schedule);
  map.onload = map.onerror = schedule;
  const release = new URL(import.meta.url).search;
  map.src = new URL('./assets/map-' + slug + '.webp' + release, import.meta.url).href;
  fetch(new URL('./assets/flight-buildings-' + slug + '.json' + release, import.meta.url), { signal: abort.signal })
    .then(r => r.ok ? r.json() : []).then(data => { if (!disposed) { buildings = data; schedule(); } })
    .catch(() => {});
  schedule();
  return {
    setKm(value) {
      km = clamp(Number(value) || 0, 0, finishKm);
      schedule();
    },
    destroy() {
      disposed = true; abort.abort(); observer.disconnect(); reduced.removeEventListener('change',schedule);
      cancelAnimationFrame(frame); map.onload = map.onerror = null; buildings = [];
    }
  };
}
