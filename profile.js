import { metersFor, saved } from './tracker.js';

const STORAGE = 'run-somewhere.profile.v1';
const CHARACTERS = {
  cap: {label:'Cap',skin:'#b97850',shadow:'#75472f',hair:'#3c3930'},
  curls: {label:'Curls',skin:'#90583f',shadow:'#613b30',hair:'#252722'},
  braid: {label:'Braid',skin:'#db9973',shadow:'#a56148',hair:'#493830'}
};
const KITS = {
  persimmon: {label:'Persimmon',base:'#d75c3f',trim:'#f5e6a2'},
  lagoon: {label:'Lagoon',base:'#438aa0',trim:'#cde9a9'},
  saffron: {label:'Saffron',base:'#e5af47',trim:'#744542'}
};
const defaults = {name:'',character:'cap',kit:'persimmon'};
const byId = id => document.getElementById(id);

function readProfile() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE) || '{}') || {};
    return {
      name:typeof data.name === 'string' ? data.name.trim().slice(0,30) : '',
      character:Object.hasOwn(CHARACTERS,data.character) ? data.character : defaults.character,
      kit:Object.hasOwn(KITS,data.kit) ? data.kit : defaults.kit
    };
  } catch {
    return {...defaults};
  }
}

// The same ink and kit colors identify the portrait and the side-on runner.
function portrait(character, kit) {
  const {skin, shadow, hair} = CHARACTERS[character];
  const {base, trim} = KITS[kit];
  const haircuts = {
    cap:'<path d="M26 42q-1-17 13-22 12-3 22 8l1 9-17-1-14 10z" fill="'+hair+'"/><path d="M23 35q0-17 13-21 15-3 23 13l15 6-4 3-26-3-16 5z" fill="'+trim+'"/><path d="m27 30 30-5 3 4-32 5z" fill="'+base+'"/>',
    curls:'<g fill="'+hair+'"><circle cx="27" cy="35" r="8"/><circle cx="28" cy="27" r="7"/><circle cx="35" cy="22" r="8"/><circle cx="42" cy="19" r="7"/><circle cx="50" cy="21" r="8"/><circle cx="57" cy="25" r="7"/><circle cx="60" cy="30" r="5"/></g><path d="m25 36 35-7 2 5-37 7z" fill="'+trim+'"/>',
    braid:'<path d="M26 45q-6-14 2-25 10-11 25-6 10 4 12 18-16-1-22-10-3 13-12 17z" fill="'+hair+'"/><g fill="'+hair+'"><ellipse cx="25" cy="39" rx="7" ry="8"/><ellipse cx="21" cy="49" rx="6" ry="7"/><ellipse cx="17" cy="58" rx="5" ry="6"/></g><path d="m12 61 8 1-3 4-7-1z" fill="'+trim+'"/>'
  };
  return '<svg viewBox="0 0 86 86" aria-hidden="true" focusable="false"><rect width="86" height="86" rx="43" fill="#c9cba7"/><path d="M0 58 45 46 86 53v33H0z" fill="#a6b294"/><path d="m16 86 4-14 12-10 8-3 14 2 13 8 9 17z" fill="'+base+'"/><path d="m25 67 9-5 1 7 14 7 10-10 5 3-13 15-19-7z" fill="'+trim+'"/><path d="m38 49 16-1-1 15-6 8-12-6z" fill="'+shadow+'"/><path d="m31 31 14-10 13 5 5 13 5 7-6 3-2 9-10 4-12-7-5-9-5-1-3-7 3-4 5 1z" fill="'+skin+'"/><path d="m52 36 8-1 1 2-8 1z" fill="'+hair+'"/><circle cx="58" cy="40" r="1.45" fill="#252c27"/><path d="m55 52 6-2" fill="none" stroke="'+shadow+'" stroke-width="1.7" stroke-linecap="round"/>'+haircuts[character]+'</svg>';
}

// Map pins reuse the same illustrated head as the profile controls.
export function bindRunnerPortrait(group) {
  const render = () => {
    const root = document.documentElement;
    const saved = readProfile();
    const character = root.dataset.profileCharacter || saved.character;
    const kit = root.dataset.profileKit || saved.kit;
    group.innerHTML = portrait(character, kit);
    const svg = group.firstElementChild;
    svg.setAttribute('width', '86');
    svg.setAttribute('height', '86');
    group.dataset.character = character;
    group.dataset.kit = kit;
  };
  render();
  window.addEventListener('run-somewhere-profile', render);
  return () => window.removeEventListener('run-somewhere-profile', render);
}

function showFullBody(container, character, kit) {
  const sprite = byId('runner')?.querySelector('svg')?.cloneNode(true);
  if (!sprite) {
    container.innerHTML = portrait(character, kit);
    return;
  }
  const person = CHARACTERS[character], colors = KITS[kit];
  container.style.setProperty('--profile-skin', person.skin);
  container.style.setProperty('--profile-shadow', person.shadow);
  container.style.setProperty('--profile-kit', colors.base);
  container.style.setProperty('--profile-trim', colors.trim);
  for (const key of Object.keys(CHARACTERS)) {
    sprite.querySelector('.profile-sprite-' + key)?.style.setProperty('display', key === character ? 'inline' : 'none');
  }
  sprite.setAttribute('aria-hidden', 'true');
  sprite.classList.add('profile-full-body');
  container.replaceChildren(sprite);
}

function radioChoice(group, id, label, icon) {
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = 'profile-' + group;
  input.value = id;
  const text = document.createElement('span');
  text.textContent = label;
  const visual = document.createElement('span');
  visual.className = 'profile-sample';
  visual.setAttribute('aria-hidden','true');
  visual.innerHTML = icon;
  const caption = document.createElement('label');
  caption.append(input, visual, text);
  return caption;
}

export function setupProfile(getRaces, onOpen) {
  let current = readProfile();
  let draft = {...current};
  let opener;
  const dialog = byId('profile-dialog');
  const headingPortraits = [byId('profile-nav-portrait'),byId('profile-stage-portrait')];

  function applyIdentity() {
    const root = document.documentElement;
    root.dataset.profileCharacter = current.character;
    root.dataset.profileKit = current.kit;
    const character = CHARACTERS[current.character], kit = KITS[current.kit];
    root.style.setProperty('--profile-skin',character.skin);
    root.style.setProperty('--profile-shadow',character.shadow);
    root.style.setProperty('--profile-kit',kit.base);
    root.style.setProperty('--profile-trim',kit.trim);
    for (const badge of headingPortraits) badge.innerHTML = portrait(current.character,current.kit);
    window.dispatchEvent(new Event('run-somewhere-profile'));
    byId('profile-nav-name').textContent = current.name || 'Runner profile';
    for (const id of ['profile-open','profile-stage-open']) {
      byId(id).title = current.name ? current.name + ' · Runner profile' : 'Runner profile';
      byId(id).setAttribute('aria-label', current.name ? 'Open runner profile for ' + current.name : 'Open runner profile');
    }
  }
  function refreshDraft() {
    showFullBody(byId('profile-preview-portrait'),draft.character,draft.kit);
    for (const label of byId('profile-characters').children) {
      const choice = label.querySelector('input');
      choice.checked = choice.value === draft.character;
      label.querySelector('.profile-sample').innerHTML = portrait(choice.value,draft.kit);
    }
    for (const input of byId('profile-kits').querySelectorAll('input')) input.checked = input.value === draft.kit;
  }
  function showLog() {
    const races = getRaces();
    const records = races.map(race => ({city:race.city, distance:metersFor(race.slug), saved:saved(race.slug)}));
    const savedCount = records.filter(record => record.saved).length;
    const sum = records.reduce((n,item) => n + item.distance,0);
    byId('profile-summary').textContent = (sum / 1000).toFixed(2) + ' km run · ' + savedCount + (savedCount === 1 ? ' saved race' : ' saved races');
    byId('profile-races').replaceChildren(...records.filter(item => item.saved || item.distance > 0).map(item => {
      const li = document.createElement('li');
      const city = document.createElement('span'), detail = document.createElement('span');
      city.textContent = item.city;
      detail.textContent = [item.saved ? 'Saved' : '', item.distance > 0 ? (item.distance / 1000).toFixed(2) + ' km' : ''].filter(Boolean).join(' · ');
      li.append(city,detail);
      return li;
    }));
  }
  for (const [id, data] of Object.entries(CHARACTERS)) {
    byId('profile-characters').append(radioChoice('character',id,data.label,portrait(id,current.kit)));
  }
  for (const [id,data] of Object.entries(KITS)) {
    const swatch = '<svg viewBox="0 0 40 32" aria-hidden="true"><path fill="'+data.base+'" d="M11 3h5q4 6 8 0h5l2 8 5 4-3 8-6-3v10H13V20l-6 3-3-8 5-4z"/><path d="m13 15 14-4v4l-14 4z" fill="'+data.trim+'"/></svg>';
    byId('profile-kits').append(radioChoice('kit',id,data.label,swatch));
  }
  byId('profile-form').addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'profile-character') draft.character = input.value;
    if (input.name === 'profile-kit') draft.kit = input.value;
    refreshDraft();
  });
  for (const id of ['profile-open','profile-stage-open']) {
    byId(id).onclick = () => {
      opener = byId(id);
      onOpen();
      draft = {...current};
      byId('profile-name').value = current.name;
      refreshDraft();
      showLog();
      dialog.showModal();
      byId('profile-close').focus({preventScroll:true});
    };
  }
  byId('profile-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => opener?.focus({preventScroll:true}));
  byId('profile-form').onsubmit = event => {
    event.preventDefault();
    current = {...draft,name:byId('profile-name').value.trim().slice(0,30)};
    let message = 'Runner profile saved on this device.';
    try {
      localStorage.setItem(STORAGE,JSON.stringify(current));
    } catch {
      message = 'Profile applied for this visit. Browser storage is unavailable.';
    }
    applyIdentity();
    byId('profile-status').textContent = message;
    dialog.close();
  };
  window.addEventListener('storage',event => {
    if (event.key === STORAGE || event.key === null) {
      current = readProfile();
      applyIdentity();
    }
    if (dialog.open) showLog();
  });
  applyIdentity();
}
