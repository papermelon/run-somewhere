import { courses, layout, projected } from "./courses.js";
import { bindRunnerPortrait } from "./profile.js";

const SVG = "http://www.w3.org/2000/svg";
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function pointAt(points, km) {
  const end = points.findIndex((p) => p[0] >= km);
  if (end < 0) return points.at(-1).slice(1);
  if (end === 0) return points[0].slice(1);
  const [from, to] = [points[end - 1], points[end]];
  const f = (km - from[0]) / (to[0] - from[0]);
  return [from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f];
}

export function pathThrough(points) {
  return points
    .map(
      ([x, y], i) => (i === 0 ? "M" : "L") + x.toFixed(2) + " " + y.toFixed(2),
    )
    .join(" ");
}

export function createCourseMap(container, slug, segment = courses[slug].segment) {
  const course = courses[slug];
  const { points, pixel } = layout(course);
  let km = 0;
  let camera = { x: 500, y: 350, width: 1000 };
  let drag;
  const div = document.createElement("div");
  div.className = "geo-map";
  div.innerHTML = `<svg class="geo-surface" viewBox="0 0 1000 700" role="img" aria-label="Illustrated marathon route on a geographic basemap">
    <image href="./assets/map-${slug}.webp${new URL(import.meta.url).search}" x="0" y="0" width="1000" height="700"/>
    <path class="geo-shadow" fill="none" stroke="#263831" stroke-width="7" vector-effect="non-scaling-stroke"/>
    <path class="geo-route" fill="none" stroke="#e7f5a4" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
    <path class="geo-section" fill="none" stroke="#ff9274" stroke-width="6" vector-effect="non-scaling-stroke"/>
    <path class="geo-earned" fill="none" stroke="#77e7e2" stroke-width="3.5" vector-effect="non-scaling-stroke"/>
    <g class="geo-places"></g><g class="geo-ends"></g>
    <g class="geo-marker">
      <path d="M0 2C-3-4-17-12-17-23a17 17 0 1 1 34 0C17-12 3-4 0 2Z" fill="#edf5a7" stroke="#263b30" stroke-width="1.7"/>
      <circle cx="0" cy="-23" r="14.5" fill="#253a2e"/>
      <svg x="-13.4" y="-36.4" width="26.8" height="26.8" viewBox="0 0 86 86" aria-hidden="true">
        <defs><clipPath id="runner-pin-face-${slug}"><circle cx="43" cy="43" r="43"/></clipPath></defs>
        <g class="geo-portrait" clip-path="url(#runner-pin-face-${slug})"></g>
      </svg>
    </g>
    </svg>
    <div class="geo-controls" role="group" aria-label="Map controls"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button></div><div class="geo-scope" role="group" aria-label="Map extent"><button type="button" aria-label="Fit entire course">Whole route</button><button type="button">Postcard section</button></div>
    <div class="geo-credit"><a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></div>`;
  container.replaceChildren(div);
  const svg = div.querySelector("svg");
  const select = (name) => div.querySelector(name);
  const releasePortrait = bindRunnerPortrait(select('.geo-portrait'));
  const [zoomIn, zoomOut, fit, section] = div.querySelectorAll("button");
  const scope = div.querySelector(".geo-scope");
  document.getElementById("map-legend").append(scope);
  const coursePath = pathThrough(points.map((p) => p.slice(1)));
  select(".geo-shadow").setAttribute("d", coursePath);
  select(".geo-route").setAttribute("d", coursePath);
  const [first, , last] = segment;
  select(".geo-section").setAttribute("d", pathThrough([pointAt(points, first), ...points.filter(([k]) => k > first && k < last).map(p => p.slice(1)), pointAt(points, last)]));
  const endpoints = [[0,'Start'],[42.195,'Finish']].map(([k,name]) => {
    const g = document.createElementNS(SVG,'g');
    g.innerHTML = '<circle r="5" fill="#fffbd4" stroke="#19251e" stroke-width="2"/><text x="8" y="5">' + name + '</text>';
    select('.geo-ends').append(g);
    return [g, ...pointAt(points, k)];
  });
  const labels = course.labels.map(([lat, lon, name]) => {
    const text = document.createElementNS(SVG, "text");
    text.textContent = name;
    select(".geo-places").append(text);
    return [text, ...pixel(...projected(lat, lon))];
  });

  function paint() {
    const width = div.clientWidth || 700,
      height = div.clientHeight || 490;
    const ratio = width / height;
    const viewWidth = clamp(camera.width, 95, Math.max(1000, 700 * ratio));
    const viewHeight = viewWidth / ratio;
    const x =
      viewWidth >= 1000
        ? 500
        : clamp(camera.x, viewWidth / 2, 1000 - viewWidth / 2);
    const y =
      viewHeight >= 700
        ? 350
        : clamp(camera.y, viewHeight / 2, 700 - viewHeight / 2);
    camera = { x, y, width: viewWidth };
    svg.setAttribute(
      "viewBox",
      [x - viewWidth / 2, y - viewHeight / 2, viewWidth, viewHeight].join(" "),
    );
    const factor = viewWidth / width;
    const [px, py] = pointAt(points, km);
    select(".geo-marker").setAttribute(
      "transform",
      `translate(${px} ${py}) scale(${factor})`,
    );
    const [[start,sx,sy],[finish,fx,fy]] = endpoints;
    const together = Math.abs(sx-fx) < 46*factor && Math.abs(sy-fy) < 13*factor;
    start.querySelector('text').textContent = together ? 'Start / finish' : 'Start';
    finish.style.display = together ? 'none' : '';
    for (const [g, ex, ey] of endpoints) g.setAttribute('transform', 'translate('+ex+' '+ey+') scale('+factor+')');
    for (const [el, lx, ly] of labels) {
      el.setAttribute("transform", `translate(${lx} ${ly}) scale(${factor})`);
      el.setAttribute("text-anchor", lx > 830 ? "end" : "start");
      el.style.display = endpoints.some(([,ex,ey]) => Math.abs(ex-lx)/factor < 65 && Math.abs(ey-ly)/factor < 13) ? "none" : "";
    }
  }

  function setKm(value, earned = false, startKm = 0) {
    km = clamp(Number(value) || 0, 0, 42.195);
    const xy = pointAt(points, km);
    select(".geo-earned").setAttribute(
      "d",
      pathThrough([
        pointAt(points, startKm),
        ...points.filter((p) => p[0] > startKm && p[0] < km).map((p) => p.slice(1)),
        xy,
      ]),
    );
    select(".geo-earned").style.display = earned ? "" : "none";
    svg.dataset.km = km.toFixed(3);
    paint();
  }

  function zoom(factor) {
    camera.width *= factor;
    paint();
  }

  function fitPoints(stops, margin) {
    const xs = stops.map((p) => p[0]),
      ys = stops.map((p) => p[1]);
    const minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minY = Math.min(...ys),
      maxY = Math.max(...ys);
    const ratio = (div.clientWidth || 700) / (div.clientHeight || 490);
    camera = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      width: Math.max(
        175,
        (maxX - minX) * margin,
        (maxY - minY) * margin * ratio,
      ),
    };
    paint();
  }
  function mapExtent(whole) {
    fit.setAttribute('aria-pressed',String(whole));
    section.setAttribute('aria-pressed',String(!whole));
  }
  const showAll = () => {
    mapExtent(true);
    fitPoints(
      points.map((p) => p.slice(1)),
      1.18,
    );
  };
  const focusSegment = () => {
    mapExtent(false);
    fitPoints(
      segment.map((k) => pointAt(points, k)),
      1.85,
    );
  };
  zoomIn.onclick = () => zoom(0.72);
  zoomOut.onclick = () => zoom(1 / 0.72);
  fit.onclick = showAll;
  section.onclick = focusSegment;
  svg.onpointerdown = (e) => {
    if (e.button !== 0) return;
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      camera: { ...camera },
    };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const k = drag.camera.width / (svg.clientWidth || 700);
    camera.x = drag.camera.x - (e.clientX - drag.x) * k;
    camera.y = drag.camera.y - (e.clientY - drag.y) * k;
    paint();
  };
  svg.onpointerup =
    svg.onpointercancel =
    svg.onlostpointercapture =
      () => {
        drag = null;
      };
  const observer = new ResizeObserver(paint);
  observer.observe(div);
  setKm(0);
  return {
    setKm,
    showAll,
    focusSegment,
    destroy() {
      releasePortrait();
      observer.disconnect();
      scope.remove();
      div.remove();
    },
  };
}
