import { mapCourses } from './map-courses.mjs';
import fs from 'node:fs/promises';
import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {layout} from '../courses.js';

const {tiles:[template]}=await (await fetch('https://tiles.openfreemap.org/planet')).json();
const n=2**14;
for(const [slug,course] of Object.entries(mapCourses)){
  const {left,top,scale,points}=layout(course);
  const metresPerUnit=40075016.7*Math.cos(course.points[0][1]*Math.PI/180)*scale;
  const radius=340/metresPerUnit;
  const tiles=new Set();
  for(let i=1;i<points.length;i++){
    const [,ax,ay]=points[i-1], [,bx,by]=points[i];
    const count=Math.ceil(Math.hypot(bx-ax,by-ay)/radius)+1;
    for(let j=0;j<=count;j++){
      const px=ax+(bx-ax)*j/count,py=ay+(by-ay)*j/count;
      for(let x=Math.floor((left+(px-radius)*scale)*n);x<=Math.floor((left+(px+radius)*scale)*n);x++){
        for(let y=Math.floor((top+(py-radius)*scale)*n);y<=Math.floor((top+(py+radius)*scale)*n);y++)tiles.add(x+'/'+y);
      }
    }
  }
  const pending=[...tiles], buildings=new Map(), quantize=v=>Math.round(v*10)/10;
  function distance(x,y){
    let best=Infinity;for(let i=1;i<points.length;i++){const [,ax,ay]=points[i-1],[,bx,by]=points[i],vx=bx-ax,vy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1)));
      best=Math.min(best,Math.hypot(x-ax-t*vx,y-ay-t*vy));}
    return best;
  }
  async function run(){
    for(let id; (id=pending.shift()); ){
      const [x,y]=id.split('/').map(Number);const url=template.replace('{z}',14).replace('{x}',x).replace('{y}',y);
      let response; for(let attempt=0;attempt<3;attempt++){try{response=await fetch(url,{signal:AbortSignal.timeout(20000)});if(response.ok)break;}catch(e){if(attempt===2)throw e}}
      if(!response?.ok)throw Error('Map tile failed '+id);const layer=new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer()))).layers.building;
      if(!layer)continue;
      for(let i=0;i<layer.length;i++){
        const f=layer.feature(i);const height=Number(f.properties.render_height||f.properties.height||5);
        if(height<3||Number(f.properties.render_min_height||0)>0)continue;
        for (const outline of f.loadGeometry()) {
        const ring=outline.slice(0,-1);if(ring.length<3)continue;
        const poly=ring.map(p=>[((x+p.x/layer.extent)/n-left)/scale,((y+p.y/layer.extent)/n-top)/scale]);
        let area=0,cx=0,cy=0;
        for(let j=0;j<poly.length;j++){const [a,b]=poly[j],[c,d]=poly[(j+1)%poly.length];area+=a*d-c*b;cx+=a;cy+=b}
        cx/=poly.length;cy/=poly.length;
        // Standard building heights can be approximate; keep a legible sample of larger footprints.
        const offset=distance(cx,cy);
        if(area<=0||offset>radius) continue;
        const minArea=height>18 ? 100 : offset<110/metresPerUnit ? 120 : 370;
        if(area*.5*metresPerUnit**2<minArea)continue;
        const step=Math.max(1,Math.floor(poly.length/14));const coords=[];
        for(let j=0;j<poly.length;j+=step)coords.push(quantize(poly[j][0]-cx),quantize(poly[j][1]-cy));
        const key=quantize(cx)+'/'+quantize(cy);
        if(!buildings.has(key))buildings.set(key,[quantize(cx),quantize(cy),quantize(Math.min(240,height)/metresPerUnit),...coords]);
        }
      }
    }
  }
  await Promise.all(Array.from({length:5},run));
  const list=[...buildings.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  await fs.writeFile('assets/flight-buildings-'+slug+'.json',JSON.stringify(list));
  console.log(slug,tiles.size+' tiles',list.length+' outlines');
}
