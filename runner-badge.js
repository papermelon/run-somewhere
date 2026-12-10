let bubble;
let label;
let reading;
let total;
let outingSlug;
let outingStartKm = 0;

function mount(runner) {
  bubble = document.createElement('span');
  label = document.createElement('span');
  reading = document.createElement('strong');
  total = document.createElement('span');
  bubble.className = 'runner-reading';
  label.className = 'runner-reading-label';
  total.className = 'runner-reading-total';
  bubble.append(label, reading, total);
  runner.append(bubble);
}

function display(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

// The runner's own GPS samples stay in tracker.js. This readout needs only the
// earned marathon distance and the total at the start of the current outing.
export function updateRunnerBadge(km, mode, slug, isTracking, totalLabel = 'Marathon total') {
  const runner = document.getElementById('runner');
  if (!runner) return;
  if (!bubble || bubble.parentElement !== runner) mount(runner);
  const meters = Math.round(Math.max(0, Math.min(Number(km) || 0, 42.195)) * 1000);
  if (!isTracking) outingSlug = undefined;
  if (isTracking && mode === 'run' && outingSlug !== slug) {
    outingSlug = slug;
    outingStartKm = meters / 1000;
  }
  bubble.hidden = mode !== 'preview' && mode !== 'run';
  if (bubble.hidden) return;
  const active = mode === 'run' && isTracking;
  const amount = active ? Math.max(0, meters - Math.round(outingStartKm * 1000)) : meters;
  display(label, mode === 'preview' ? 'Course preview' : active ? 'This outing' : totalLabel);
  const distance = active && amount < 1000 ? amount + ' m' :
    (amount === 42195 ? '42.195' : (amount / 1000).toFixed(mode === 'preview' ? 1 : 2)) + ' km';
  display(reading, distance);
  total.hidden = !active;
  if (active) display(total, (meters / 1000).toFixed(2) + ' km total');
}
