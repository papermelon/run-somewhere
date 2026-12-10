// The anchors are coordinates on the painted landscape, not navigation coordinates.
// Hong Kong's dashed line represents the underground part of the crossing.
const flights = {
  kyoto: [[.99,.68],[.82,.60],[.65,.52],[.51,.46],[.43,.42],[.43,.39],[.48,.35],[.54,.31],[.57,.27]],
  'hong-kong': [[.14,1],[.25,.91],[.33,.82],[.38,.755],[.39,.69],[.41,.57],[.43,.45],[.45,.345],[.55,.33]],
  'gold-coast': [[.615,1],[.562,.837],[.522,.69],[.498,.55],[.478,.43],[.462,.333],[.442,.259],[.429,.22],[.414,.195]]
};

function interpolate(anchors, ratio) {
  const p=ratio*(anchors.length-1);
  const i=Math.floor(p), f=p-i;
  const a=anchors[i], b=anchors[Math.min(i+1,anchors.length-1)];
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
}

export function createFlyover(canvas, slug) {
  const ctx=canvas.getContext('2d');
  const art=new Image();
  const anchors=flights[slug];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let progress=0, frame=0, closed=false;

  function draw() {
    frame=0;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(closed || !ctx || !art.naturalWidth || !w || !h)return;
    const dpr=Math.min(devicePixelRatio || 1, 2);
    const cw=Math.round(w*dpr), ch=Math.round(h*dpr);
    if(canvas.width!==cw || canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const p=reduce.matches ? 0.5 : progress;
    // The low foreground moves faster than the skyline as the camera drifts
    // forward. Adjacent scan bands overlap by a pixel to avoid visible seams.
    const base=Math.max(w/art.naturalWidth,h/art.naturalHeight);
    const scale=base*(1.08+.22*p);
    const dw=art.naturalWidth*scale, dh=art.naturalHeight*scale;
    const focus=interpolate(anchors,.15+.65*p);
    const left=Math.min(0,Math.max(w-dw,w*.52-dw*(.5*.42+focus[0]*.58)));
    const top=Math.min(0,Math.max(h-dh,h*.55-dh*(.5*.5+focus[1]*.5)));
    const drift=v=>(p-.5)*.028*w*(v*v-.3);
    const offsetY=v=>top+v*dh;
    const offsetX=(u,v)=>left+u*dw+drift(v);
    const bands=36;
    for(let i=0;i<bands;i++){
      const v=i/bands;
      const sy=v*art.naturalHeight;
      ctx.drawImage(art,0,sy,art.naturalWidth,Math.min(art.naturalHeight-sy,art.naturalHeight/bands+1),
        offsetX(0,v)-2,offsetY(v),dw+4,dh/bands+1);
    }
    const screen=([u,v])=>[offsetX(u,v),offsetY(v)];
    const location=screen(interpolate(anchors,progress));
    ctx.lineCap='round';ctx.lineJoin='round';
    const line=(from,to,color,width,dashes=[])=>{
      ctx.beginPath();ctx.setLineDash(dashes);ctx.lineWidth=width;ctx.strokeStyle=color;
      const start=screen(interpolate(anchors,from));ctx.moveTo(...start);
      for(let i=1;i<anchors.length-1;i++){
        if(i/(anchors.length-1)>from&&i/(anchors.length-1)<to)ctx.lineTo(...screen(anchors[i]));
      }
      ctx.lineTo(...screen(interpolate(anchors,to)));ctx.stroke();ctx.setLineDash([]);
    };
    line(0,1,'rgba(29,42,34,.6)',4);
    line(0,1,'rgba(249,244,198,.9)',1.5,slug==='hong-kong'?[3,5]:[2,4]);
    if(progress>0)line(0,progress,'#e9ffa2',3.2,slug==='hong-kong'?[5,3]:[]);
    ctx.fillStyle='#ff8d60';ctx.strokeStyle='#233c2d';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(...location,5.5,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  function schedule() { if(!frame && !closed)frame=requestAnimationFrame(draw) }
  const observer=new ResizeObserver(schedule);observer.observe(canvas);
  art.onload=schedule;
  art.src='./assets/fly-'+slug+'.webp';
  return {
    setProgress(value){progress=Math.max(0,Math.min(1,Number(value)||0));schedule()},
    destroy(){closed=true;observer.disconnect();cancelAnimationFrame(frame);art.onload=null}
  };
}
