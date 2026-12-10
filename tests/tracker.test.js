import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import * as tracker from '../tracker.js';

let clock, positions, geoErrors, cleared, storage, locks, statuses, updates, landmarks, failWrites;
let nextId;
const originalNow = Date.now;
const originals = Object.fromEntries(['navigator','document','window','localStorage'].map(name =>
  [name, Object.getOwnPropertyDescriptor(globalThis,name)]));

beforeEach(() => {
  clock = 1800000000000;
  Date.now = () => clock;
  positions = new Map();
  geoErrors = new Map();
  cleared = [];
  nextId = 0;
  locks = new Set();
  storage = new Map();
  failWrites = false;
  statuses = [];
  updates = [];
  landmarks = [];
  const globals = {
    window: new EventTarget(),
    document: Object.assign(new EventTarget(), {hidden:false}),
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem(k,v) { if (failWrites) throw Error('Storage full'); storage.set(k,String(v)); },
      removeItem: k => storage.delete(k)
    },
    navigator: {
      locks: {
        request: async (k, opts, fn) => {
          assert.equal(opts.ifAvailable,true);
          await Promise.resolve();
          if (locks.has(k)) return fn(null);
          locks.add(k);
          try { await fn({name:k}); } finally { locks.delete(k); }
        }
      },
      geolocation: {
        watchPosition(pos, err, options) {
          assert.equal(options.enableHighAccuracy,true);
          positions.set(++nextId,pos);
          geoErrors.set(nextId,err);
          return nextId;
        },
        clearWatch(id) { cleared.push(id); }
      }
    }
  };
  for(const [name,value] of Object.entries(globals)) {
    Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
  }
});

afterEach(async () => {
  tracker.stopRun();
  await new Promise(resolve => setImmediate(resolve));
  Date.now = originalNow;
  for(const [name,descriptor] of Object.entries(originals)) {
    if (descriptor) Object.defineProperty(globalThis,name,descriptor);
    else delete globalThis[name];
  }
});

const callbacks = () => ({
  onStatus:s=>statuses.push(s), onUpdate:m=>updates.push(m), onLandmark:l=>landmarks.push(l.title)
});
function fix(offsetMeters, seconds=5, options={}) {
  clock += seconds*1000;
  positions.get(options.id ?? nextId)({
    timestamp:clock + (options.timestampOffset ?? 0),
    coords:{latitude:0,longitude:offsetMeters / 111195.08,accuracy:3,speed:null,...options.coords}
  });
}
async function settle() { await new Promise(resolve=>setImmediate(resolve)); }

test('distance carries across outings on one race, excludes the gap, and unlocks each milestone only once',async()=>{
  const stops = [{meters:0,title:'Start'},{meters:30,title:'River'},{meters:55,title:'Bridge'}];
  assert.equal(await tracker.watchRun('kyoto',callbacks(),stops),true);
  fix(0);fix(35);tracker.stopRun();await settle();
  assert.equal(tracker.tracking(),null);
  assert.equal(await tracker.watchRun('kyoto',callbacks(),stops),true);
  fix(18000);fix(18030);
  assert(Math.abs(tracker.metersFor('kyoto')-65)<.1);
  assert.equal(tracker.metersFor('hong-kong'),0);
  assert.deepEqual(landmarks,['River','Bridge']);
  assert.equal(storage.size,1);
  assert.match([...storage.values()][0],/^\d+(\.\d+)?$/);
});

test('weak, stale or implausible fixes and a long gap never add phantom distance',async()=>{
  await tracker.watchRun('kyoto',callbacks(),[]);
  fix(0);fix(1);fix(3);
  fix(10,5,{coords:{speed:0}});
  assert.equal(tracker.metersFor('kyoto'),0);
  fix(1000,1);fix(0);
  fix(600,2,{coords:{accuracy:85}});fix(100);
  fix(400,5,{timestampOffset:-40000});fix(105);
  fix(1000,3,{coords:{speed:20}});fix(1200);
  fix(4000,60);fix(4030,6);
  assert(Math.abs(tracker.metersFor('kyoto')-30)<.1);
});

test('a hidden document releases GPS, drops its anchor and can resume on another race',async()=>{
  await tracker.watchRun('kyoto',callbacks(),[]);
  fix(0);fix(30);document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(cleared,[1]);assert.equal(tracker.tracking(),null);
  fix(12000,30,{id:1});assert(Math.abs(tracker.metersFor('kyoto')-30)<.1);
  await settle();document.hidden=false;
  await tracker.watchRun('gold-coast',callbacks(),[]);
  fix(50000);fix(50020);
  assert(Math.abs(tracker.metersFor('gold-coast')-20)<.1);
});

test('a short provider handoff counts plausible movement; a longer signal outage starts a new baseline',async()=>{
  await tracker.watchRun('kyoto',callbacks(),[]);
  fix(0);geoErrors.get(1)({code:2});fix(18,5);
  assert(Math.abs(tracker.metersFor('kyoto')-18)<.1);
  geoErrors.get(1)({code:3});fix(80,15);
  assert(Math.abs(tracker.metersFor('kyoto')-18)<.1);
  fix(100,5);
  assert(Math.abs(tracker.metersFor('kyoto')-38)<.1);
});

test('only one tab and one race can track, even for competing start clicks',async()=>{
  const anotherTab=await import('../tracker.js?another-tab');
  const started = tracker.watchRun('kyoto',callbacks(),[]);
  assert.equal(await tracker.watchRun('gold-coast',callbacks(),[]),false);
  assert.equal(await started,true);
  assert.equal(await anotherTab.watchRun('hong-kong',callbacks(),[]),false);
  assert.equal(anotherTab.tracking(),null);
  assert.equal(positions.size,1);tracker.stopRun();await settle();
  assert.equal(await anotherTab.watchRun('hong-kong',callbacks(),[]),true);
  anotherTab.stopRun();
});

test('permission errors release the lock and give actionable feedback',async()=>{
  await tracker.watchRun('kyoto',callbacks(),[]);
  geoErrors.get(1)({code:1});assert.equal(tracker.tracking(),null);
  assert.match(statuses.at(-1),/Allow location/);
  assert.deepEqual(cleared,[1]);assert.equal(tracker.metersFor('kyoto'),0);
  await settle();assert.equal(locks.size,0);
});

test('unavailable storage or lock API leaves the postcard browsable and GPS off',async()=>{
  failWrites=true;
  assert.equal(await tracker.watchRun('kyoto',callbacks()),false);
  assert.match(statuses.at(-1),/storage/);
  assert.equal(tracker.toggleSaved('kyoto'),true);assert.equal(tracker.saved('kyoto'),true);
  assert.equal(tracker.toggleSaved('kyoto'),false);
  assert.equal(positions.size,0);
  failWrites=false;delete navigator.locks;
  assert.equal(await tracker.watchRun('kyoto',callbacks()),false);
  assert.equal(tracker.tracking(),null);
});

test('a storage failure during a run ends at the prior saved total',async()=>{
  await tracker.watchRun('kyoto',callbacks(),[]);
  fix(0);fix(30);failWrites=true;fix(55);
  assert(Math.abs(tracker.metersFor('kyoto')-30)<.1);
  assert.equal(tracker.tracking(),null);assert.deepEqual(cleared,[1]);
});

test('the last outing stops at 42.195 km and unlocks the finish exactly once',async()=>{
  storage.set('run-somewhere:v1:kyoto:meters','42185');
  await tracker.watchRun('kyoto',callbacks(),[{meters:42195,title:'Finish'}]);
  fix(0);fix(20);fix(25);
  assert.equal(tracker.metersFor('kyoto'),42195);
  assert.deepEqual(landmarks,['Finish']);
  assert.equal(tracker.tracking(),null);
  await settle();assert.equal(await tracker.watchRun('kyoto',callbacks(),[]),false);
});

test('saved race toggles persist and stay independent between marathons',()=>{
  assert.equal(tracker.toggleSaved('hong-kong'),true);
  assert.equal(tracker.saved('hong-kong'),true);assert.equal(tracker.saved('gold-coast'),false);
  assert.equal(tracker.toggleSaved('hong-kong'),false);
  assert.equal(storage.size,0);
});

test('a featured stretch saves real distance separately and stops at its own finish',async()=>{
  const key='seoul:section:37500-40000';
  storage.set('run-somewhere:v1:seoul:meters','850');
  storage.set('run-somewhere:v1:'+key+':meters','2485');
  await tracker.watchRun(key,callbacks(),[{meters:2500,title:'Jamsil Station'}],2500);
  fix(0);fix(25);
  assert.equal(tracker.metersFor(key),2500);
  assert.equal(tracker.metersFor('seoul'),850);
  assert.deepEqual(landmarks,['Jamsil Station']);
  assert.equal(tracker.tracking(),null);
  assert.match(statuses.at(-1),/Stretch complete/);
});
