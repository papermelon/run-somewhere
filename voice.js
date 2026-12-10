// Audio begins only when the interface calls playGuide after the runner opts in.
const guides = new Map();
let player;
let active;

export function registerGuides(slug, rows = []) {
  guides.set(slug, new Map((rows ?? []).map(row => [row.cue, row])));
}

export function guideText(slug, cue, fallbackText = '') {
  return guides.get(slug)?.get(cue)?.transcript || fallbackText;
}

export function stopGuide() {
  if (!active) return;
  const previous = active;
  active = undefined;
  previous.finish();
  if (player) {
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  if (previous.speaking) window.speechSynthesis?.cancel();
}

export function playGuide(slug, cue, fallbackText = '') {
  stopGuide();
  const row = guides.get(slug)?.get(cue);
  const words = guideText(slug, cue, fallbackText);
  if (!words) return Promise.resolve();

  return new Promise(resolve => {
    let timeout;
    const playback = {
      speaking: false,
      finish() {
        clearTimeout(timeout);
        if (player) {
          player.onended = null;
          player.onerror = null;
          player.onplaying = null;
        }
        if (active === playback) active = undefined;
        resolve();
      }
    };
    active = playback;

    function speakOnDevice() {
      if (active !== playback || playback.speaking) return;
      clearTimeout(timeout);
      if (player) {
        player.onended = null;
        player.onerror = null;
        player.onplaying = null;
        player.pause();
      }
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        playback.finish();
        return;
      }
      playback.speaking = true;
      const speech = new SpeechSynthesisUtterance(words);
      speech.lang = 'en-GB';
      speech.rate = 0.96;
      speech.onend = speech.onerror = () => {
        if (active === playback) playback.finish();
      };
      window.speechSynthesis.speak(speech);
      // Some mobile devices never report completion after losing audio focus.
      timeout = setTimeout(() => { if (active === playback) stopGuide(); }, 60000);
    }

    const base = `assets/audio/${slug}/${cue}`;
    const knownPath = row?.recording === base + '.mp3' || row?.recording === base + '-coach.mp3';
    if (!knownPath || !/^[a-z0-9-]+$/.test(slug) || !/^[a-z0-9-]+$/.test(cue)) {
      speakOnDevice();
      return;
    }

    player ??= new Audio();
    player.preload = 'none';
    player.onended = () => { if (active === playback) playback.finish(); };
    player.onerror = speakOnDevice;
    player.onplaying = () => {
      if (active !== playback) return;
      clearTimeout(timeout);
      timeout = setTimeout(() => { if (active === playback) stopGuide(); }, 60000);
    };
    // Keep the element for all cues so mobile browsers can retain playback permission.
    player.src = new URL(row.recording, import.meta.url).href;
    timeout = setTimeout(speakOnDevice, 5500);
    player.play().catch(speakOnDevice);
  });
}
