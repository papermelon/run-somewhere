const FINISH_METERS = 42195;
const RADIUS_METERS = 6371008.8;
const MAX_ACCURACY_METERS = 30;
const MAX_RUNNING_SPEED = 10.5;
const MAX_GAP_MS = 45000;
const LOCK_NAME = 'run-somewhere:gps';
const temporaryFavorites = new Map();
let outing = null;

function key(slug, field) {
  return 'run-somewhere:v1:' + slug + ':' + field;
}

export function metersFor(slug) {
  try {
    const meters = Number(localStorage.getItem(key(slug, 'meters')));
    return Number.isFinite(meters) ? Math.min(FINISH_METERS, Math.max(0, meters)) : 0;
  } catch {
    return 0;
  }
}

export function saved(slug) {
  if (temporaryFavorites.has(slug)) return temporaryFavorites.get(slug);
  try {
    return localStorage.getItem(key(slug, 'saved')) === 'yes';
  } catch {
    return false;
  }
}

export function toggleSaved(slug) {
  const next = !saved(slug);
  try {
    if (next) localStorage.setItem(key(slug, 'saved'), 'yes');
    else localStorage.removeItem(key(slug, 'saved'));
    temporaryFavorites.delete(slug);
  } catch {
    temporaryFavorites.set(slug, next);
  }
  return next;
}

function distanceBetween(a, b) {
  const radians = Math.PI / 180;
  const lat = (b.latitude - a.latitude) * radians;
  const lon = (b.longitude - a.longitude) * radians;
  const h = Math.sin(lat / 2) ** 2 +
    Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * Math.sin(lon / 2) ** 2;
  return 2 * RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, h)));
}

function status(run, message) {
  if (message === run.lastMessage) return;
  run.lastMessage = message;
  run.callbacks.onStatus?.(message);
}

function end(run, message) {
  if (outing !== run) return;
  outing = null;
  run.anchor = null;
  if (run.id !== undefined) navigator.geolocation.clearWatch(run.id);
  document.removeEventListener('visibilitychange', run.onVisibility);
  window.removeEventListener('pagehide', run.onPageHide);
  run.screenLock?.release().catch(() => {});
  run.release?.();
  status(run, message);
}

export function stopRun() {
  if (outing) end(outing, 'Outing ended. Your distance is saved on this device.');
}

export function tracking() {
  return outing?.slug ?? null;
}

function acceptPosition(run, position) {
  if (outing !== run || document.hidden) return;
  const {latitude, longitude, accuracy, speed} = position.coords;
  const timestamp = position.timestamp;
  const age = Date.now() - timestamp;
  if (!Number.isFinite(timestamp) || age > 20000 || age < -5000 || timestamp <= run.lastFixTime) return;
  run.lastFixTime = timestamp;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
      !Number.isFinite(accuracy) || accuracy < 0 || accuracy > MAX_ACCURACY_METERS) {
    run.anchor = null;
    status(run, 'Waiting for a clearer GPS signal. Keep this page open outdoors.');
    return;
  }

  const fix = {latitude, longitude, accuracy, timestamp};
  if (Number.isFinite(speed) && speed > MAX_RUNNING_SPEED) {
    run.anchor = null;
    status(run, 'Waiting for a steady walking or running pace.');
    return;
  }
  const previous = run.anchor;
  // A short handoff between location providers can report "unavailable"
  // between two accurate fixes. Preserve only a brief gap in that case.
  const maxGap = run.interrupted ? 10000 : MAX_GAP_MS;
  run.interrupted = false;
  if (!previous || timestamp - previous.timestamp > maxGap) {
    run.anchor = fix;
    status(run, 'GPS connected. Walk or run with this page open.');
    return;
  }
  const meters = distanceBetween(previous, fix);
  const seconds = (timestamp - previous.timestamp) / 1000;
  // Overlapping accuracy circles are poor evidence that the runner moved.
  const uncertainty = previous.accuracy + accuracy;
  // Some devices report zero speed even while moving. Require stronger
  // displacement in that case instead of ignoring a whole outing.
  const threshold = speed === 0 ? Math.max(12, uncertainty * 2) : Math.max(5, uncertainty);
  if (meters < threshold) return;
  if (meters / seconds > MAX_RUNNING_SPEED) {
    run.anchor = null;
    status(run, 'Reacquiring your position after a GPS jump.');
    return;
  }
  run.anchor = fix;
  const before = run.total;
  const after = Math.min(run.finish, before + meters);
  try {
    localStorage.setItem(key(run.slug, 'meters'), String(after));
  } catch {
    end(run, 'Browser storage is unavailable. Tracking stopped at the last saved distance.');
    return;
  }
  run.total = after;
  run.callbacks.onUpdate?.(after);
  for (const landmark of run.landmarks) {
    if (landmark.meters > before && landmark.meters <= after) run.callbacks.onLandmark?.(landmark);
  }
  if (after >= run.finish) end(run, run.finish === FINISH_METERS ? 'Marathon complete. All 42.195 km are saved on this device.' : 'Stretch complete. Your distance is saved on this device.');
  else status(run, 'Tracking your outing. Keep this page open.');
}

function handleGpsError(run, error) {
  if (outing !== run) return;
  if (error.code === 1) {
    end(run, 'Location access is off. Allow location for this site in your browser settings to track an outing.');
  } else {
    run.interrupted = true;
    status(run, 'Waiting for a GPS signal. Move outdoors or end this outing and try again.');
  }
}

export async function watchRun(slug, callbacks = {}, landmarks = [], finish = FINISH_METERS) {
  const notify = message => { callbacks.onStatus?.(message); return false; };
  if (outing) return notify('An outing is already open. End it before starting another.');
  if (!navigator.geolocation) return notify('This browser cannot access GPS. Open the secure site in a location-enabled browser.');
  if (!navigator.locks?.request) return notify('GPS tracking needs a browser with Web Locks. Try a current version of Safari, Chrome or Firefox.');
  if (document.hidden) return notify('Open this page before starting an outing.');
  const run = {
    slug, callbacks, finish, landmarks: [...landmarks].sort((a,b) => a.meters - b.meters),
    anchor: null, total: 0, lastFixTime: 0, interrupted: false,
    onVisibility() {
      if (document.hidden) end(run, 'Outing paused while the page was hidden. Resume here to keep adding distance.');
    },
    onPageHide() { end(run, 'Outing paused. Your distance is saved on this device.'); }
  };
  outing = run;
  // Hold the lock for this outing; visibility and page-hide listeners end it.
  return new Promise(resolveStarted => {
    navigator.locks.request(LOCK_NAME, {ifAvailable: true}, async lock => {
      if (outing !== run) return resolveStarted(false);
      if (!lock) {
        end(run, 'Another tab is tracking an outing. End it there, then return here.');
        return resolveStarted(false);
      }
      run.total = metersFor(slug);
      if (run.total >= run.finish) {
        end(run, 'This run is complete on this device.');
        return resolveStarted(false);
      }
      try {
        localStorage.setItem(key(slug, 'meters'), String(run.total));
      } catch {
        end(run, 'Allow this site to use browser storage so distance can carry across outings.');
        return resolveStarted(false);
      }
      const finished = new Promise(resolve => { run.release = resolve; });
      document.addEventListener('visibilitychange', run.onVisibility);
      window.addEventListener('pagehide', run.onPageHide);
      if (document.hidden) {
        run.onVisibility();
        return resolveStarted(false);
      }
      status(run, 'Finding your GPS position. Allow location when your browser asks.');
      run.id = navigator.geolocation.watchPosition(
        point => acceptPosition(run, point),
        error => handleGpsError(run, error),
        {enableHighAccuracy: true, maximumAge: 0, timeout: 20000}
      );
      if (navigator.wakeLock) {
        navigator.wakeLock.request('screen').then(lock => {
          if (outing === run) run.screenLock = lock;
          else return lock.release();
        }).catch(() => {});
      }
      run.callbacks.onUpdate?.(run.total);
      resolveStarted(true);
      await finished;
    }).catch(() => {
      end(run, 'GPS could not start. Check the location and privacy settings for this site.');
      resolveStarted(false);
    });
  });
}
