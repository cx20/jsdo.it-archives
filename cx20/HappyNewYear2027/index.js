// 謹賀新年 2027 ｜ 雲を駆ける羊
// 2015年 cx20 「Happy New Year 2015」から一回り。
// https://cx20.github.io/jsdo.it-archives/cx20/HappyNewYear2015/
// 2027年の羊は https://playground.babylonjs.com/#3SLHL1#1 の骨格と羊毛を使用。
// ドラッグで回転、タップで跳躍。1 / 2 で 2015 / 2027、Space で一時停止、S で PNG。
// 画像、3Dモデル、文字、空や雲の描画もこのファイル内で完結します。
const NENGA = {year:2027, quality:'auto', rotate:true};

var createScene = async function() {
  const B=BABYLON, scene=new B.Scene(engine), canvasEl=engine.getRenderingCanvas(), V=B.Vector3;
  scene.skipPointerMovePicking=true;
  const mobile=Math.min(screen.width,screen.height)<640;
  const quality=NENGA.quality==='auto'?(mobile ? 0.47 : .83):NENGA.quality;
  scene.clearColor=new B.Color4(.72,.85,.93,1);
  const tone=scene.imageProcessingConfiguration;
  tone.toneMappingEnabled=true;
  tone.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
  tone.exposure=1.07;tone.contrast=1.10;
  const camera=new B.FreeCamera('雲上',new V(0,.27,-6),scene);
  camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA;
  camera.setTarget(V.Zero());camera.minZ=.1;camera.maxZ=20;
  const sky=new B.HemisphericLight('雲からの照り返し',new V(-.18,1,-.3),scene);
  sky.intensity=1.24;sky.diffuse=new B.Color3(.98,.99,1);sky.specular=new B.Color3(.28,.28,.29);
  sky.groundColor=new B.Color3(.59,.6,.72);
  const sun=new B.DirectionalLight('初日の光',new V(-.65,-.84,.58).normalize(),scene);
  sun.intensity=2.56;sun.diffuse=new B.Color3(1,.91,.78);
  sun.autoUpdateExtends=false;sun.shadowMinZ=1;sun.shadowMaxZ=8;
  sun.orthoLeft=sun.orthoBottom=-.96;sun.orthoRight=sun.orthoTop=.96;
  sun.position.copyFrom(sun.direction.scale(-4));
  const rim=new B.DirectionalLight('朝焼け',new V(-.96,-.33,-1).normalize(),scene);
  rim.intensity=2.52;rim.diffuse=new B.Color3(1,.71,.38);
  const shadows=new B.ShadowGenerator(mobile?768:1536,sun);
  shadows.usePercentageCloserFiltering=true;shadows.filteringQuality=B.ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias=.00032;shadows.normalBias=.0023;
  const sheep=createSheep(B,scene,{quality,shadows,route:{at:d=>[0,d],heading:()=>0}});
  const swing=makeNengaBell(B,scene,sheep);
  const {retro,y15,y27}=nengaBlocks(B,scene);

  const layers=nengaLayers(B,scene),flakes=nengaParticles(B,scene);
  const command={move:true,run:true};
  // 画面に現れる前に加速し、四肢を伸ばす瞬間から再生。
  for(let i=0;i<148;i++)sheep.update(1/60,command);
  const state=scene.metadata={
    sheep,year:NENGA.year,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,
    manual:false,redraw:true,time:0,yaw:0,tilt:0,aimX:0,aimY:0,
    spin:NENGA.rotate,jumpTime:-2,dragging:false,
    jump(){state.jumpTime=state.time;state.paused=false;state.redraw=true;ui?.update()},
    select(y){
      if(state.year===y)return;
      state.year=y;state.yaw=0;state.tilt=0;
      if(state.paused){activeYear=y;spinTime=0;flip=1;}else flip=0;
      state.redraw=true;ui?.update();
    },
    tick
  };
  let activeYear=state.year, flip=1, ui;
  let mx=0,my=0,spinTime=0;
  function tick(dt){
    const W=Math.max(1,engine.getRenderWidth()),H=Math.max(1,engine.getRenderHeight()),aspect=W/H;
    const narrow=aspect<.88;
    const unit=Math.min(H*(narrow ? 0.398 : .525), W*(narrow ? 0.539 : .481));
    const h=H/unit,w=W/unit;
    camera.orthoTop=h/2;camera.orthoBottom=-h/2;camera.orthoLeft=-w/2;camera.orthoRight=w/2;
    state.time+=dt;
    const t=state.time;
    if(flip<1)flip=Math.min(1,flip+dt/1.18);
    if(state.paused)flip=1;
    if(flip>=.5 && activeYear!==state.year){activeYear=state.year;spinTime=0;}
    const old=activeYear===2015;
    layers(t,W,H,activeYear);
    const easeTime=1-Math.exp(-dt*3.6);
    mx=mix(mx,state.aimX,easeTime);my=mix(my,state.aimY,easeTime);
    if(!state.dragging && state.spin)spinTime=(spinTime+dt)%16;
    // 2015 年は原作のようにゆっくり回転。2027 年は脚の運びが見える横向きを長く保つ。
    const spin=old?TAU*ease(1.8,7.96,spinTime%8):TAU*ease(10.7,15.85,spinTime);
    const jump=clamp((t-state.jumpTime)/1.36);
    const high=4*jump*(1-jump);
    const grow=narrow?Math.min(1.30,.342*h):1;
    const scale=grow*(1-.93*Math.pow(Math.sin(flip*Math.PI),3))*(1-.133*high);
    const dir=state.yaw+spin+TAU*ease(0,1,flip)+mx*.11+Math.sin(t*.52)*.12;
    const shift=(narrow?0:.0075)*w;
    const floor=(.5-(narrow ? 0.62 : .594))*h;

    const strideTime=dt*(.286-.155*high);
    const flight=bell(wrapPi(TAU*(sheep.motion.state.phase+strideTime/GAIT.run.cycle-.342)),0,.755);
    command.leap=Math.max(.85*flight,ease(.12,.88,high));
    sheep.update(strideTime,command);
    const phase=sheep.motion.state.phase;
    const leap=.042*(.5+.5*Math.cos(TAU*(phase-.92)))+.016*Math.sin(t*1.64)+.096*high+.047*flight;
    const feet=floor+leap-.47*(scale-grow);
    const pitch=state.tilt-.046-.078*Math.sin(TAU*jump)+my*.046;
    // 脚や耳をはがきからはみ出させない。拡大分も含め、足先を基準にそろえる。
    const shoulder=mat.at(sheep.motion.M[BONE.head],[0,.868,.372]);
    const top=(shoulder[1]*Math.cos(pitch)-shoulder[2]*Math.sin(pitch))*scale;
    const safeY=Math.min(feet,(narrow ? 0.281 : .45)*h-(old ? 0.83*scale : top));
    sheep.root.setEnabled(!old);
    retro.setEnabled(old);
    sheep.root.position.set(shift-.02*scale,safeY,0);
    sheep.root.scaling.setAll(scale);
    B.Quaternion.RotationYawPitchRollToRef(2.13+dir,pitch,0,sheep.root.rotationQuaternion);
    swing(t,high);
    retro.position.set(shift,safeY,0);
    retro.rotation.set(.019,dir+.48,-pitch*.54);
    retro.scaling.setAll(scale);
    y15.setEnabled(old);y27.setEnabled(!old);
    const year=old?y15:y27;
    year.position.set(shift,(.5-.737)*h+.012*Math.sin(t*1.63),-.04);
    year.rotation.set(-.157+my*.045,-.225+.043*Math.cos(t*.66)+mx*.054,.018*Math.sin(t*.82));
    year.scaling.set(1,(Math.cos(flip*Math.PI)**2*.86+.14)*(old ? 0.81 : .926),1);
    flakes(t,w,h,high,flip);
    state.redraw=false;
  }
  tick(0);
  state.redraw=true;
  ui=nengaControls(canvasEl,scene,state);
  scene.onBeforeRenderObservable.add(()=>{
    if(!state.manual && (state.redraw || !state.paused))tick(state.paused ? 0 : Math.min(.08,engine.getDeltaTime()*.001));
  });
  const resize=()=>state.redraw=true;
  engine.onResizeObservable.add(resize);
  scene.onDisposeObservable.add(()=>engine.onResizeObservable.removeCallback(resize));
  return scene;
};

// 年号はそのまま時代の切り替えスイッチ。操作部は写真に写り込まない。
function nengaControls(canvasEl,scene,state){
  const host=document.createElement('div');
  host.className='nenga-tools';
  host.setAttribute('role','group');host.setAttribute('aria-label','年賀状の操作');
  const style=document.createElement('style');
  style.textContent=`
  .nenga-tools{position:absolute;z-index:9;left:50%;bottom:max(env(safe-area-inset-bottom),min(3.2%,26px));transform:translateX(-50%);
    width:max-content;max-width:calc(100% - 12px);display:flex;align-items:center;gap:3px;box-sizing:border-box;padding:5px;
    background:rgba(255,253,246,.92);border:1px solid #fff9ed;border-radius:50px;box-shadow:0 4px 18px #46261724,0 0 0 1px #9d785139;
    color:#263b50;user-select:none;-webkit-user-select:none;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
  .nenga-tools button{display:flex;justify-content:center;align-items:center;position:relative;height:36px;min-width:0;padding:0 15px;gap:9px;
    appearance:none;border:0;outline-offset:1px;border-radius:20px;background:none;color:inherit;cursor:pointer;touch-action:manipulation;
    font:600 16px/1 Georgia,'Times New Roman',serif;letter-spacing:.045em;transition:background .18s,color .18s;margin:0;-webkit-tap-highlight-color:transparent}
  .nenga-tools button:hover{background:#e8dfcfad}
  .nenga-tools button:focus-visible{outline:2px solid #b47c34}
  .nenga-tools button[aria-pressed=true]{background:#bd3025;color:#fff8ec;box-shadow:inset 0 1px 1px #6c1b153d}
  .nenga-tools svg{display:block;width:24px;height:22px;flex:none}
  .nenga-tools button.ctl{width:36px;padding:0}
  .nenga-tools .ctl svg{height:19px;width:19px}
  .nenga-tools i{width:1px;height:20px;background:#aa8d665c;margin:0 4px}
  .nenga-tools button:after{content:attr(aria-label);display:none;position:absolute;bottom:calc(100% + 12px);padding:7px 11px;
    background:#213349ed;color:white;border-radius:5px;white-space:nowrap;font:13px/1.4 system-ui,sans-serif;letter-spacing:0}
  .nenga-tools button:focus-visible:after{display:block}
  @media(hover:hover){.nenga-tools button:hover:after{display:block}}
  .nenga-tools.small button{font-size:14px;gap:6px;height:33px;padding:0 10px}
  .nenga-tools.small button.ctl{width:32px;padding:0}
  .nenga-tools.small{padding:4px;gap:2px}
  .nenga-tools.small .ctl:after{right:0}
  .nenga-tools.small button:first-of-type:after{left:0}
  .nenga-tools.short{padding:3px;bottom:6px}
  .nenga-tools.short button{height:27px;font-size:13px;padding:0 8px}
  .nenga-tools[hidden]{display:none}
  `;
  host.appendChild(style);canvasEl.parentElement.appendChild(host);
  const shape={
    pixel:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1 9h2V7h10V4h6v2h2v2h2v5h-5v3h-2v4h-3v-4H7v4H4v-4H2v-4H1z M17 7v2h2V7z"/>',
    wool:'<path d="M3.3 14.6a3.8 3.8 0 0 1 .25-6.1A3.2 3.2 0 0 1 8 6a3.9 3.9 0 0 1 5.8-.6 4 4 0 0 1 5.7 1l2.4 4.4a1.6 1.6 0 0 1-1.6 2.3l-3-.4a3.5 3.5 0 0 1-4.1 3.2c-1.4 1.4-4 1.3-5.2.1a4.2 4.2 0 0 1-4.7-1.4Z M6 16v3.8m8.5-4v4m.7-13.6-2.5 2m5 .3h.25"/>',
    pause:'<path d="M8 5.5v13m8-13v13" stroke-width="3.4"/>',
    play:'<path d="M7 4.5v15L19 12z" fill="currentColor"/>',
    save:'<path d="M9 4h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3z"/><circle cx="12" cy="13" r="4"/>',
    done:'<path d="m4 12 5 5L20 6"/>'
  };
  const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shape[key]+'</svg>';
  function button(name,key,action,text=''){
    const el=document.createElement('button');
    if(!text)el.className='ctl';
    el.type='button';el.innerHTML=icon(key)+text;el.setAttribute('aria-label',name);
    el.onclick=action;host.appendChild(el);return el;
  }
  const first=button('2015年のブロック羊','pixel',()=>state.select(2015),'2015');
  const last=button('2027年の羊','wool',()=>state.select(2027),'2027');
  host.appendChild(document.createElement('i'));
  const pause=button('一時停止','pause',pauseToggle),photo=button('年賀状をPNGで保存','save',save);
  const observer=new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=canvasEl;
    host.classList.toggle('small',w<500||h<600);host.classList.toggle('short',h<448);
    state.redraw=true;
  });
  observer.observe(canvasEl);
  function update(){
    first.setAttribute('aria-pressed',String(state.year===2015));last.setAttribute('aria-pressed',String(state.year===2027));
    pause.innerHTML=icon(state.paused?'play':'pause');pause.setAttribute('aria-label',state.paused?'再生':'一時停止');
  }
  function pauseToggle(){state.paused=!state.paused;state.redraw=true;update()}
  let timer,down;
  function save(){
    state.redraw=true;
    scene.onAfterRenderObservable.addOnce(()=>{
      canvasEl.toBlob(blob=>{
        if(!blob)return;
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='HappyNewYear'+state.year+'.png';
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(a.href),15000);
        photo.innerHTML=icon('done');clearTimeout(timer);timer=setTimeout(()=>photo.innerHTML=icon('save'),1250);
      },'image/png');
    });
  }
  const hook=(el,key,fn)=>{el.addEventListener(key,fn);scene.onDisposeObservable.add(()=>el.removeEventListener(key,fn))};
  const cursor=canvasEl.style.cursor;canvasEl.style.cursor='grab';
  hook(canvasEl,'pointerdown',e=>{
    if(e.button!==0||down)return;
    canvasEl.setPointerCapture(e.pointerId);
    down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.yaw,tilt:state.tilt,moved:false};
    state.dragging=true;canvasEl.style.cursor='grabbing';
  });
  hook(canvasEl,'pointermove',e=>{
    const rect=canvasEl.getBoundingClientRect();
    if(down){
      if(e.pointerId!==down.id)return;
      const dx=e.clientX-down.x,dy=e.clientY-down.y;
      down.moved ||= dx*dx+dy*dy>25;
      if(down.moved){
        state.yaw=down.yaw-TAU*dx/Math.min(rect.width,rect.height*1.35);
        state.tilt=clamp(down.tilt+dy/rect.height*.68,-.11,.22);
        state.redraw=true;
      }
    }else if(e.pointerType==='mouse'){
      state.aimX=2*(e.clientX-rect.left)/rect.width-1;state.aimY=2*(e.clientY-rect.top)/rect.height-1;
    }
  });
  const release=e=>{
    if(!down||e.pointerId!==down.id)return;
    if(!down.moved&&e.type==='pointerup')state.jump();
    down=null;state.dragging=false;canvasEl.style.cursor='grab';
  };
  hook(canvasEl,'pointerup',release);hook(canvasEl,'pointercancel',release);hook(canvasEl,'lostpointercapture',release);
  hook(canvasEl,'pointerleave',()=>state.aimX=state.aimY=0);
  hook(window,'keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    if(e.target!==canvasEl && e.target!==document.body && !host.contains(e.target))return;
    const k=e.key.toLowerCase();
    if(k===' '&&host.contains(e.target))return;
    const fn={' ':pauseToggle,p:pauseToggle,1:()=>state.select(2015),2:()=>state.select(2027),s:save,
      u:()=>host.hidden=!host.hidden, j:state.jump, r:()=>{state.yaw=state.tilt=0;state.redraw=true}}[k];
    if(typeof fn==='function'){e.preventDefault();fn()}
  });
  scene.onDisposeObservable.add(()=>{observer.disconnect();clearTimeout(timer);host.remove();canvasEl.style.cursor=cursor});
  update();
  return {update};
}

// 初日の出。空と山は画面サイズが変わったときだけ描き、雲は別の面をゆっくり移動する。
function nengaSky(ctx, w, h, narrow) {
  const rand=makeRandom(2015);
  const grad=ctx.createLinearGradient(0,0,0,h);
  for(const [y,c] of [[0,'#64acd7'],[.22,'#addcec'],[.385,'#f7e5d2'],[.49,'#ffe2af'],[.60,'#ffebcc'],[1,'#88bbe6']])grad.addColorStop(y,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  const summitX=w*(narrow ? 0.823 : .847), summitY=h*(narrow ? 0.292 : .302);
  const mh=Math.min(h*.325,w*.324), mw=Math.max(mh*3.18,.63*w);
  const r=Math.min(.113*h,.112*w), sx=summitX-r*.70, sy=summitY-r*.35;
  const glow=ctx.createRadialGradient(sx,sy,r*.97,sx,sy,r*3.96);
  glow.addColorStop(0,'#fffbbc');glow.addColorStop(.1,'#ffe4a9d9');glow.addColorStop(.38,'#ffdeba75');glow.addColorStop(1,'#ffd4a500');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  const ball=ctx.createLinearGradient(sx,sy-r,sx,sy+r);
  ball.addColorStop(0,'#ea341d');ball.addColorStop(.43,'#fc5830');ball.addColorStop(.87,'#ff9a32');ball.addColorStop(1,'#ffe16b');
  ctx.fillStyle=ball;ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();
  ctx.lineWidth=Math.max(.85,r*.009);
  for(const scale of [1.13,1.18,1.66]){
    ctx.strokeStyle=scale>1.2?'#fff7c766':'#fffacdce';
    ctx.beginPath();ctx.arc(sx,sy,r*scale,0,TAU);ctx.stroke();
  }
  // 風になびく薄雲を光源の手前に置く。
  for(let i=0;i<96;i++){
    const y=h*(.045+.435*rand()),x=w*rand(),d=w*(.025+rand()*.156);
    const haze=ctx.createRadialGradient(0,0,0,0,0,1);
    haze.addColorStop(0,'#fff8e6');haze.addColorStop(1,'#fff5db00');
    ctx.save();ctx.globalAlpha=(y<h*.23 ? 0.16 : .34)*rand();
    ctx.translate(x,y);ctx.rotate(.064*(.72-x/w));ctx.scale(d,h*(.0015+rand()**2*.009));
    ctx.fillStyle=haze;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  paintNengaFuji(ctx,summitX,summitY,mw,mh);
  // 和紙の細かい粒子
  const surface=ctx.getImageData(0,0,w,h), rgba=surface.data;
  for(let i=0;i<rgba.length;i+=4) {
    const ink=(rand()+rand()-1)*6;
    rgba[i]+=ink;rgba[i+1]+=ink;rgba[i+2]+=ink;
  }
  ctx.putImageData(surface,0,0);
}

function nengaLayers(B,scene){
  const cloud=makeNengaClouds(2027), groups=[];
  function plane(name,background,paint){
    const layer = new B.Layer(name, null, scene, background);
    layer.isBackground=background;
    const bake=(w,h,narrow,year)=>{
      const old=layer.texture;
      if(!old || old.getSize().width!==w || old.getSize().height!==h) {
        old?.dispose();
        layer.texture=new B.DynamicTexture(name,{width:w,height:h},scene,false,B.Texture.BILINEAR_SAMPLINGMODE);
        layer.texture.wrapU=layer.texture.wrapV=B.Texture.CLAMP_ADDRESSMODE;
      }
      const c=layer.texture.getContext();
      c.save(); c.clearRect(0,0,w,h); paint(c,w,h,narrow,year); c.restore();
      layer.texture.update(true);
    };
    groups.push(bake);
    return layer;
  }
  plane('空と富士',true,nengaSky);
  const far=plane('雲海',true,(g,w,h)=>cloud(g,w,h,0));
  const near=plane('手前の雲',false,(g,w,h)=>cloud(g,w,h,0,true));
  const print=plane('賀詞と紅梅',false,paintNengaPrint);
  far.scale.x=1.12;near.scale.x=1.18;
  let key='',lastYear;
  return function frame(t,W,H,year){
    const scale=Math.min(1.25,Math.sqrt(2900000/(W*H)),3500/Math.max(W,H)),w=Math.round(W*scale),h=Math.round(H*scale);
    const next=w+'x'+h;
    if(key!==next || year!==lastYear) {
      for(let i=key===next?3:0;i<groups.length;++i)groups[i](w,h,W/H<.88,year);
      key=next;lastYear=year;
    }
    far.offset.x=.09*Math.sin(t*.102);
    near.offset.x=.15*Math.sin(t*.126-.5);
    near.offset.y=0;
  };
}

// 富士山。角度・半径で溶岩の尾根や雪渓を作り、遠い側から地形を投影する。
// 朝日から届く光を地形で遮り、麓ほど空の色を濃く重ねる。
function paintNengaFuji(ctx, x, summitY, width, height, seed = 7) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const clamp = v => Math.max(0, Math.min(1, v));
  function smooth(a,b,v) {
    const t = clamp((v - a) / (b - a));
    return t*t*(3 - 2*t);
  }
  const table = new Float32Array(65536);
  for (let i = 0; i < table.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    table[i] = seed / 2147483648 - 1;
  }
  const noise = (x,y) => {
    const u = Math.floor(x), v = Math.floor(y), k = u + 257*v;
    let a = x - u, b = y - v;
    a *= a*(3 - 2*a); b *= b*(3 - 2*b);
    return (table[k&65535]*(1-a) + table[(k+1)&65535]*a)*(1-b)
      + (table[(k+257)&65535]*(1-a) + table[(k+258)&65535]*a)*b;
  };

  const sx = Math.min(1.2, 1180 / width, 450 / height);
  const half = Math.ceil(.5 * width * sx);
  const rows = Math.ceil(height * sx), cols = 2*half;
  const top = .05;
  const C = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cols, Math.ceil(rows*1.1))
            : Object.assign(document.createElement('canvas'), {width:cols, height:Math.ceil(rows*1.1)});
  const g = C.getContext('2d'), rgba = g.createImageData(C.width,C.height), px = rgba.data;
  let prev = new Float32Array(cols), y = new Float32Array(cols);
  const trench = new Float32Array(cols), powder = new Float32Array(cols);
  const end = Math.min(cols-1, Math.ceil(half + (W-x)*sx)+4);
  const steps = Math.ceil(1.04*rows), pitch = .67, sun = .26;
  for (let j = 0; j <= steps; ++j) {
    const z = j / steps;
    for (let i = 0; i <= end; ++i) {
      const u = i / half - 1, r = Math.sqrt(u*u + z*z);
      if (r > 1) { y[i] = 1.1; continue; }
      // 火口の縁から裾野へ向かって緩やかに広がる溝。
      const s = r - .061;
      const t = Math.atan2(u, z) * 8 + 19;
      const q = t + .19*noise(t, r*5) + .09*noise(3*t,r*12);
      const a = noise(.74*q, r*3), b = noise(2*q, r*6+50), c = noise(4.4*q,r*13);
      const d = noise(10*q, r*31), e = noise(24*q,r*63);
      const gullies = a*.54 + b*.38 + c*.22 + d*.108 + e*.051;
      const detail = noise(170*u,190*z) + .55*noise(430*u,340*z);
      const amplitude = Math.min(.041,.002 + r*.087) * smooth(1,.37,r);
      const rim = r < .24 ? noise(39*u,5*z)*.008 + noise(100*u,7*z)*.004 : 0;
      y[i] = top + Math.max(0, s) * (1.51 - .42*s - .085*s*s)
        + Math.max(0,-s)*.22 + rim*smooth(.24,.055,r)
        + amplitude*gullies + .0013*detail + .018*noise(4*u, 4*z);
      trench[i] = gullies;
      powder[i] = .088*noise(1.3*q, r*4+8) + .051*noise(q*3.6,r*14+1) + .043*detail;
    }
    let shade = 2;
    for (let i = 1; i < end; ++i) {
      const h = y[i], v = h-top, u = i/half - 1;
      const y0 = Math.round(prev[i]*rows), y1 = Math.round(h*rows);
      // 隣の尾根が落とす影。
      shade = Math.min(h, shade + sun / (pitch*half));
      if (j === 0 || y1 <= y0 || y0 >= C.height || v > 1.03) continue;
      const nx = .5*(y[i+1]-y[i-1])*half*pitch, nz = (h-prev[i])*steps*pitch;
      const inv = 1/Math.sqrt(1+nx*nx+nz*nz);
      const light = clamp((-nx + sun + .125*nz)*inv + .03);
      const lit = Math.pow(light, .68) * smooth(.022,0,h-shade);
      const sky = clamp(.62 + inv*.33 - .08*nx + .04*trench[i]);
      const snow = smooth(-.03,.026,.39 - v + .23*trench[i] + powder[i] + .09*noise(7*u,5*v));
      const mist = smooth(.18,1.05,v);
      const west = smooth(.27,-.5,u);
      const warmth = clamp(west*1.4);
      const red = (58 + snow*115)*sky + (126 - 12*snow)*lit + warmth*24;
      const green = (78 + snow*115)*sky + (62 + 5*snow)*lit + warmth*10;
      const blue = (128 + snow*99)*sky + (32 - 35*snow)*lit + warmth*4;
      const a = Math.round(255*smooth(.96,.84,v)*smooth(1,.85,Math.abs(u)));
      for (let k = Math.max(0,y0); k < Math.min(y1,C.height); ++k) {
        const p = (k*cols+i)*4;
        px[p]   = red + (211 + west*41 - red)*mist;
        px[p+1] = green + (211 + west*11 - green)*mist;
        px[p+2] = blue + (227 - west*30 - blue)*mist;
        px[p+3] = a;
      }
    }
    const old = prev; prev = y; y = old;
  }
  g.putImageData(rgba,0,0);
  ctx.save();
  ctx.drawImage(C,x-width/2,summitY-height*top,width,height*C.height/rows);
  // 靄の合間に見える遠い山並み。
  for (let layer = 0; layer < 3; ++layer) {
    const base = summitY + height*(.744 + .123*layer);
    const gradient = ctx.createLinearGradient(0, base-.08*height, 0, base+.2*height);
    gradient.addColorStop(0, ['#8887ab80','#737da4a0','#536b99c8'][layer]);
    gradient.addColorStop(1,'#ffdfc400');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    for(let i = 0; i <= W; ++i) {
      const p = i/width, t = layer*17+139;
      const a = .085*noise(4*p,t)+.037*noise(13*p,t)+.021*noise(30*p,t)+.01*noise(71*p,t)+.006*noise(180*p,t)+.003*noise(427*p,t);
      ctx.lineTo(i,base+height*a);
    }
    ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// 雲海。積雲を奥から手前へ積分して光の透過率と散乱色を求め、初回だけ画像に焼き付ける。
function makeNengaClouds(seed = 42) {
  function random() { return ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
  const field = new Float32Array(512 * 512);
  for (let step = 64; step >= 1; step >>= 1) {
    const n = 512 / step, mask = n - 1, a = new Float32Array(n*n);
    for (let i=0; i<a.length; i++) a[i] = random() * 2 - 1;
    const amp = 0.34 * Math.pow(step / 64, .59);
    for (let j = 0; j < 512; j++) {
      const y = Math.floor(j / step), f = (j / step - y), w = f * f * (3 - f * 2);
      const lo = n * y, hi = n * ((y + 1) & mask);
      for (let i = 0; i < 512; i++) {
        const x = Math.floor(i / step), x2 = (x+1) & mask, s = i/step-x, u = s*s*(3-2*s);
        const aa = a[lo+x]*(1-u)+a[lo+x2]*u, bb = a[hi+x]*(1-u)+a[hi+x2]*u;
        field[512*j+i] += (aa*(1-w) + bb*w)*amp;
      }
    }
  }
  function bake() {
    const W = 380, H = 258, L = W * H;
    const image = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W,H)
      : Object.assign(document.createElement('canvas'), {width:W,height:H});
    const c = image.getContext('2d'), pixels = c.createImageData(W, H), p = pixels.data;
    const mass = new Float32Array(L), shadow = new Float32Array(L), glow = new Float32Array(L), alpha = new Float32Array(L);
    // 重ねる小さな雲の塊。下面は水平に広げ、上面には対流で盛り上がる部分を作る。
    const balls = [];
    function add(x,y,z,r,sy=1) {
      balls.push({x,y,z,r,sy});
      for(let i=0;i<8;i++){
        const a = random()*6.283, b = random()*2-1, d = Math.sqrt(1-b*b)*r*(.68+random()*.24);
        balls.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d*sy,z:z+b*r*.9,r:r*(.28+random()*.24),sy:1});
      }
    }
    add(190+(random()-.5)*120,90+random()*52,0,35+random()*18,.8+random()*.22);
    add(132,110+random()*34,0,50,.7+random()*.4);
    add(246,120+random()*30,-7,48,.7+random()*.4);
    add(91,162,3,42,.75+random()*.3);
    add(293,164,6,42,.75+random()*.3);
    add(172,138+random()*30,38,48,.8);
    add(233,161,39,47,.73);
    for(let i=0;i<9;i++) {
      balls.push({x:83+random()*205,y:122+random()*47,z:35+random()*35,r:19+random()*14,sy:.84+random()*.1});
    }
    const sx = (random()*512)|0, sy = (random()*512)|0;
    // 各断面の密度には、異なる角度から切り出した乱流を重ねる。
    for (let z=-78; z<=107;z+=5) {
      mass.fill(-2);
      for (const b of balls) {
        const r = b.r, rs = 1/(r*r), f = 1 - (z-b.z)*(z-b.z)*rs, m = r/52;
        if (f < -1.2) continue;
        const d = Math.sqrt(f+1.2)*r;
        const i0 = Math.max(0, Math.floor(b.x-d)), i1 = Math.min(W-1, Math.floor(b.x+d));
        const j0 = Math.max(0, Math.floor(b.y-d*b.sy)), j1 = Math.min(H-1, Math.floor(b.y+d*b.sy));
        for (let j=j0;j<=j1;j++) {
          const y=(j-b.y)/b.sy;
          const v=f-y*y*rs;
          for(let i=i0, t=j*W+i0;i<=i1;i++,t++){
            const x=i-b.x, q = (v-x*x*rs)*m;
            if(q>mass[t]) mass[t]=q;
          }
        }
      }
      const a0 = sx+(z*.58|0), b0 = sy+(z*.67|0), c0 = sx+167-(z*.82|0), d0 = sy+109+(z*.47|0);
      // 右上の太陽から届く光を、ひとつ前の断面の遮光量で弱める。
      for (let j=H-1; j>=0; j--) {
        const ia = ((b0+j)&511)*512, ib = ((d0+j)&511)*512, ic = ((sy+238+j-z)&511)*512;
        for (let i=0,t=j*W;i<W;i++,t++) {
          let occl = i<W-5 && j>=4 ? shadow[t-4*W+5] : 0;
          if (mass[t]>-1.8) {
            const f = mass[t] + field[ia+((i+a0)&511)]*.72 + field[ib+((i+c0)&511)]*.72 + field[ic+((i+sx)&511)]*.54;
            if (f>0) {
              const density = Math.min(.43,f*f*3.1);
              const sun = 1/(1 + (occl + .12 * density) * 1.39);
              const scatter = .1 + .72*sun + .22*(1 - j/H) + .115*(1- z/108) + .045*f;
              glow[t] += density*(scatter-glow[t]);
              alpha[t] += density*(1-alpha[t]);
              occl += density;
            }
          }
          shadow[t] = occl * .98;
        }
      }
    }
    let top = H;
    for (let t=0;t<L;t++) {
      const a = alpha[t];
      if (a<.002) continue;
      const x = Math.min(1,glow[t]/a), j = Math.floor(t/W);
      const shade = Math.max(0,Math.min(1,(x-.18)/.79));
      p[4*t] = 128 + 172*shade;
      p[4*t+1] = 149 + 110*shade;
      p[4*t+2] = 202 + 36*shade;
      p[4*t+3] = 255*a;
      if (a>.1) top = Math.min(top,j);
    }
    c.putImageData(pixels,0,0);
    return {image,top:top/H,aspect:W/H};
  }
  const bank = Array.from({length:4},bake);
  function paint(ctx,w,h,t=0,front=false) {
    if (!(w > 0 && h > 0)) return;
    ctx.save();
    // 奥の雲は低く薄く、手前ほど立体的に描く。両端の雲を少し高くして中央を空ける。
    function layer(num,scale,level,rise,speed,opacity,stretch=1) {
      ctx.globalAlpha = opacity;
      const u=scale*h, dx=u*stretch*.46, p=(t*speed*h/dx)%43;
      for(let i = Math.floor(-p)-6;i < w/dx-p+2;i++) {
        const n = (i+86+num*3)%43;
        const x = (i+p+.13*Math.sin(n*52.67)+.217*num)*dx;
        const a = bank[(n*7+num)%bank.length];
        const size = u*(1+Math.cos(17*n+num)*.14);
        const xSize = Math.max(u*.9,size)*stretch*a.aspect;
        const yy = h*(level - Math.pow(Math.min(1,Math.abs(x/w-.5)*2),2)*rise);
        const v = Math.cos(n*234.1+num)*.049+.032*Math.sin(n*582.1);
        if (x>=-xSize/2 && x<=w+xSize/2) ctx.drawImage(a.image,x-xSize*.5,yy-size*a.top+v*size,xSize,size);
      }
    }
    if (!front) {
      const fog=ctx.createLinearGradient(0,.565*h,0,.84*h);
      fog.addColorStop(0,'rgba(255,240,222,0)');
      fog.addColorStop(.28,'#ffefdc'); fog.addColorStop(1,'#d9dff1');
      ctx.fillStyle=fog;
      ctx.fillRect(0,.565*h,w,.435*h);
      layer(0,.085,.615,.011,.001,.26,2.8);
      layer(1,.132,.632,.038,.002,.39,2.1);
      layer(2,.154,.653,.038,.003,.51,1.93);
      layer(3,.21,.689,.05,.004,.63,1.64);
      layer(4,.225,.722,.119,.006,.74,1.67);
      layer(5,.35,.766,.231,.009,.86,1.35);
      layer(6,.435,.807,.163,.011,.97,1.15);
      layer(7,.436,.879,.136,.014,.92,1.37);
      layer(8,.565,.95,.177,.017,1,1.25);
      ctx.globalAlpha=1;
      const haze=ctx.createLinearGradient(0,.54*h,0,.90*h);
      haze.addColorStop(0,'rgba(255,241,219,0)');
      haze.addColorStop(.23,'rgba(255,238,218,.5)');
      haze.addColorStop(1,'rgba(236,246,252,0)');
      ctx.fillStyle=haze;
      ctx.fillRect(0,.54*h,w,.46*h);
      const warm=ctx.createRadialGradient(.76*w,.69*h,0,.76*w,.69*h,.203*h);
      warm.addColorStop(0,'rgba(255,200,137,.19)');
      warm.addColorStop(1,'rgba(255,200,137,0)');
      ctx.fillStyle=warm;
      ctx.fillRect(.76*w-.203*h,.487*h,.406*h,.406*h);
    } else {
      layer(9,.604,.923,.095,.026,1,1.09);
    }
    ctx.restore();
  }
  return paint;
}

// 絵はがきの版。字形を曲線で収録し、端末の日本語フォントに依存しない。
function paintNengaPrint(ctx,w,h,narrow,year) {
  function stampChar(ch,x,y,size,ink,angle=0) {
    const [left,top,data]=NENGA_INK[ch];
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(size/1000,-size/1000);ctx.translate(-left,-top);
    ctx.fillStyle=ink;ctx.fill(new Path2D(data));ctx.restore();
  }
  function mark(x,y,s){
    ctx.save();ctx.translate(x,y);ctx.rotate(-.075);
    const rand=makeRandom(41);
    function stone(a){
      ctx.beginPath();
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);
        for(let j=0;j<32;j++)ctx.lineTo(s*a*(-.475+j/32),s*a*(-.5+rand()*.023));
      }
      ctx.closePath();
    }
    ctx.fillStyle='#c62c22';stone(1);ctx.fill();
    ctx.strokeStyle='#ffedcf';ctx.lineWidth=s*.034;stone(.847);ctx.stroke();
    stampChar('未',0,0,s*.78,'#fff6dd');
    ctx.restore();
  }
  const title='謹賀新年', ink='#142e45', date=(year===2015?'平成二十七年':'令和九年')+' 元旦';
  if(narrow){
    const s=Math.min(.151*w,.101*h);
    [...title].forEach((c,i)=>stampChar(c,w*.47+(i-1.5)*s*1.05,h*.112,s,ink));
    mark(w*.47+2.43*s,h*.123,s*.52);
    [...date].forEach((c,i)=>{if(c!==' ')stampChar(c,w*.5+(i-(date.length-1)/2)*s*.32,h*.112+.863*s,s*.268,ink)});
  }else{
    const s=Math.min(.127*h,.118*w),x=w*.141,y=h*.111+s*.4;
    [...title].forEach((c,i)=>stampChar(c,x+[0,-.03,-.018,.014][i]*s,y+i*s*1.012,[.99,.965,.94,1.04][i]*s,ink,[0,-.024,.012,-.02][i]));
    const v=x-s*.85, step=year===2015 ? 0.285 : .34;
    [...date].forEach((c,i)=>{if(c!==' ')stampChar(c,v,y+s*(.18+i*step),s*.266,ink)});
    mark(v,y+(date.length*step+.57)*s,s*.452);
  }
  paintPlumBranches(ctx,w,h,narrow);
}
// 隅に差し込む梅の枝。五弁の花とつぼみ、細い雄しべを順に重ねる。
function paintPlumBranches(c,w,h,narrow) {
  const rand=makeRandom(265);
  const v=Math.min(h*.00109,w*.00076);
  function disc(x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
  }
  function blossom(x,y,r,white=false,tilt=0){
    c.save();c.translate(x,y);c.rotate(rand()*TAU);c.scale(r,r*(1-tilt));
    for(let i=0;i<5;i++){
      c.rotate(TAU*.2);
      c.save();c.rotate(.15*(rand()-.5));
      const out=.94+.13*rand(), petal=c.createRadialGradient(.03,-.11,0,.03,-.11,out);
      const col=white?['#d17d57','#ffdfc3','#fffef0','#fff9e7']:['#820d22','#c11226','#ec332d','#ff7252'];
      [0,.41,.81,1].forEach((pos,i)=>petal.addColorStop(pos,col[i]));
      c.fillStyle=petal;c.beginPath();c.moveTo(-.025,.057);
      c.bezierCurveTo(-.43,-.145,-.70,-.80,-.22,-out*.955);
      c.bezierCurveTo(.06,-out*1.113,.56,-out*.91,.432,-.482);
      c.bezierCurveTo(.373,-.195,.107,.054,-.025,.057);c.closePath();c.fill();
      c.strokeStyle=white?'#c59760b3':'#fcc285c4';c.lineWidth=.018;c.stroke();
      for(let j=0;j<14;j++){
        c.strokeStyle=rand()>.4?'#fff4d027':'#a4041717';c.lineWidth=.004+.009*rand();
        const f=rand()-.5;
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.52*f,-.36,.86*f,-.53-.30*rand());c.stroke();
      }
      c.restore();
    }
    for(let j=0;j<25;j++){
      c.rotate(2.4);
      const L=.18+.35*rand();
      c.strokeStyle=white?'#a55325':'#ffe69c';c.lineWidth=.015;
      c.beginPath();c.moveTo(.012,0);c.quadraticCurveTo(-.055,-.17,0,-L);c.stroke();
      disc(0,-L,.027+.017*rand(),white?'#c88527':'#fff09f');
    }
    disc(0,0,.085,'#ffcc50');disc(.013,-.023,.043,'#fffae2');c.restore();
  }
  function bud(x,y,r,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    disc(0,-.5,.64,'#74371f');
    disc(.03,-1.26,.92,'#bf1020');disc(.22,-1.33,.70,'#f33529');disc(.38,-1.57,.34,'#ff9462');c.restore();
  }
  function limb(points,r){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[xx,yy]=points[i],dx=xx-x,dy=yy-y;
      const thick=r*mix(1,.10,i/points.length);
      const mx=(xx+x)*.5+dy*.05,my=(yy+y)*.5-dx*.048;
      for(const [lift,f,paint] of [[0,1.08,'#502a28'],[-.16,.66,'#7f3822'],[-.34,.134,'#e3a752']]){
        c.beginPath();c.moveTo(x,y+thick*lift);c.quadraticCurveTo(mx,my+thick*lift,xx,yy+thick*lift);
        c.lineWidth=thick*f;c.lineCap='round';c.strokeStyle=paint;c.stroke();
      }
      for(let n=0;n<12;n++){
        const t=rand();
        disc(x+dx*t,y+dy*t+thick*(rand()-.58),thick*.066*rand(),rand()>.5?'#f5b76f':'#301a21');
      }
    }
  }
  c.save();c.translate(0,h);c.scale(v,v);
  limb([[-42,-34],[28,-89],[80,-104],[141,-183],[212,-218],[245,-257]],28);
  limb([[14,-83],[59,-174],[50,-222],[81,-298],[75,-343]],11);
  limb([[111,-149],[133,-222],[126,-273]],6);
  limb([[43,-160],[-2,-199],[-25,-233]],5);
  limb([[148,-187],[196,-172],[259,-183],[295,-177]],6);
  limb([[73,-105],[140,-79],[175,-85]],9);
  for(const a of [[75,-343,7,-.46],[65,-276,9,-.9],[237,-248,10,.48],[221,-178,7,-.2],[123,-270,8,-.33],[285,-179,6,.9],[20,-166,8,-.64],[165,-84,10,.87]])bud(...a);
  blossom(77,-304,21);blossom(44,-211,32,true,.18);blossom(132,-226,26);
  blossom(19,-138,43);blossom(99,-112,26,true);blossom(154,-181,39);
  blossom(210,-222,23,true,.25);blossom(259,-183,17);blossom(53,-68,41);
  blossom(8,-39,24,true);blossom(138,-81,21,false,.30);c.restore();
  c.save();c.translate(w,h);c.scale(-v*.95,v*.95);
  limb([[-16,-165],[44,-126],[99,-129],[149,-92],[245,-76]],21);
  limb([[10,-146],[60,-186],[128,-206],[155,-240]],10);
  limb([[56,-187],[60,-241],[43,-266]],6);
  limb([[108,-111],[139,-156],[195,-165]],6);
  limb([[39,-136],[2,-71],[-18,-36]],13);
  for(const b of [[45,-262,8,-.18],[135,-219,7,.72],[177,-162,7,1.35],[237,-78,8,1.8],[89,-124,8,1.75]])bud(...b);
  blossom(26,-168,41,true);blossom(78,-191,24);blossom(55,-242,19);
  blossom(154,-240,14,true);blossom(39,-117,38);blossom(131,-143,18);
  blossom(105,-115,33,true);blossom(188,-82,24);blossom(9,-68,28,true);
  c.restore();
}

// 2015 年の羊と、漆のような朱色の立方体で組む年号。面取りの丸みに金を入れる。
function nengaBlocks(B,scene) {
  function draw(name,cells,size,depth,red){
    const p=[],ind=[],norm=[],colors=[];
    const step=red ? 0.493 : .454,R=red ? 0.082 : .018;
    const halves=[step,step,depth/2];
    const levels=halves.map(v=>red?[-v,-v+R*.31,-v+R,v-R,v-R*.31,v]:[-v,v]);
    for(const [x,y,z,color] of cells) {
      for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
        const a=(axis+1)%3,b=(axis+2)%3;
        for(let i=0;i<levels[a].length;i++)for(let j=0;j<levels[b].length;j++){
          const v=[];v[axis]=sign*halves[axis];v[a]=levels[a][i];v[b]=levels[b][j];
          const ip=v.map((c,m)=>clamp(c,-halves[m]+R,halves[m]-R));
          const n=red?unit(v.map((c,m)=>c-ip[m])):v.map((c,m)=>m===axis?sign:0);
          const q=red?ip.map((c,m)=>c+n[m]*R):v;
          const k=p.length/3,d=levels[b].length;
          p.push((x+q[0])*size,(y+q[1])*size,(z+q[2])*size);
          norm.push(...n);
          colors.push(...color,1);
          if(i&&j) {
            if(sign===1)ind.push(k-d-1,k-d,k,k-d-1,k,k-1);
            else ind.push(k-d-1,k,k-d,k-d-1,k-1,k);
          }
        }
      }
    }
    const mesh = new B.Mesh(name,scene),data=new B.VertexData();
    data.positions=p;data.normals=norm;data.indices=ind;data.colors=colors;data.applyToMesh(mesh);
    mesh.isPickable=false;
    if(!red){
      // 面ごとに色を変えて、白い立方体の奥行きを出す。
      mesh.material=new B.ShaderMaterial('白い積み木',scene,{
        vertexSource:`precision highp float;
        attribute vec3 position,normal;
        attribute vec4 color;
        uniform mat4 world,worldViewProjection;
        varying vec3 N,C;
        void main(){N=mat3(world)*normal;C=color.rgb;gl_Position=worldViewProjection*vec4(position,1.);}`,
        fragmentSource:`precision highp float;
        varying vec3 N,C;
        void main(){
          float light=clamp((dot(normalize(N),normalize(vec3(.56,1.,-.71)))+.65)*.80,0.,1.);
          vec3 pigment=pow(max(C,vec3(.0)),vec3(.4545));
          gl_FragColor=vec4(pigment*mix(vec3(.57,.60,.70),vec3(1.13,1.10,1.04),light),1.);
        }`
      },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection']});
    }else{
      mesh.material = new B.ShaderMaterial('朱漆と金箔',scene,{
        vertexSource:`precision highp float;
        attribute vec3 position,normal;
        uniform mat4 world,worldViewProjection;
        varying vec3 N,P,L;
        void main(){N=mat3(world)*normal;P=position;L=normal;gl_Position=worldViewProjection*vec4(position,1.);}`,
        fragmentSource:`precision highp float;
        varying vec3 N,P,L;
        void main(){
          vec3 n=normalize(N);
          float key=dot(n,normalize(vec3(.42,.83,-.52)));
          vec3 rgb=mix(vec3(.48,.031,.047),vec3(1.,.18,.10),smoothstep(-.52,.75,key));
          rgb+=vec3(.079,.026,.009)*cos(19.*P.y+P.x*2.);
          rgb+=vec3(.04,.21,.093)*pow(max(0.,n.y),3.);
          vec3 r=reflect(normalize(vec3(0.,-.047,1.)),n);
          rgb+=vec3(.11,.054,.036)*smoothstep(.2,.6,r.y)+vec3(.42,.4,.28)*pow(max(0.,dot(r,normalize(vec3(.3,.76,-.62)))),28.);
          float trim=1.-smoothstep(.78,.94,abs(normalize(L).z));
          trim*=smoothstep(.05,.50,abs(normalize(L).z));
          vec3 gold=mix(vec3(.68,.26,.05),vec3(1.,.81,.31),smoothstep(-.72,.44,key));
          gold+=vec3(.17,.20,.42)*smoothstep(.1,.85,r.y);
          gl_FragColor=vec4(mix(rgb,gold,trim),1.);
        }`
      },{attributes:['position','normal'],uniforms:['world','worldViewProjection']});
    }
    return mesh;
  }
  const cells=[],color={w:lin('#e7e6e3'),p:lin('#ffb4af'),o:lin('#211c25'),a:lin('#857873')};
  for(let i=0;i<8;i++)NENGA_2015[Math.min(i,7-i)].forEach((row,y)=>{
    [...row].forEach((v,x)=>{if(v!=='.')cells.push([x-7.5,10.5-y,i-3.5,color[v]])});
  });
  const retro=draw('2015 • cx20',cells,.07,.908,false);
  const digits={
    '0':['111','101','101','101','111'],
    '1':['1','1','1','1','1'],
    '2':['111','001','111','100','111'],
    '7':['111','001','001','010','010'],
    '5':['111','100','111','001','111']
  };
  function date(year){
    const nums=[],width=year===2015?13:15;
    let dx=-(width-1)/2;
    for(const d of String(year)){
      // 2015年の「2」は原作と同じ、左上に1ドットの返しがある字形。
      const pattern=(year===2015 && d==='2')?['111','101','001','010','111']:digits[d];
      pattern.forEach((row,j)=>[...row].forEach((v,i)=>{
        if(v==='1')nums.push([dx+i+(d==='7'&&j>0?[0,0,-.27,.27,0][j]:0),2-j,0,color.w]);
      }));
      dx+=1+pattern[0].length;
    }
    return draw('年号 '+year,nums,1.42/width,1.46,true);
  }
  return {retro, y15:date(2015), y27:date(2027)};
}

// 紅白と金糸の組紐、蝶結び、房、金の鈴。長さは m。組紐の芯は羊毛と同じ骨で変形する。
function makeNengaBell(B, scene, sheep) {
  const { sin, cos, PI } = Math, tau = 2 * PI;
  const red = lin("#e5130b"), bright = lin("#ff3019"), maroon = lin("#9c0712"), cream = lin("#fff4d1"), gilt = lin("#ffc440");
  const group = () => ({ positions: [], normals: [], indices: [], colors: [], matricesIndices: [], matricesWeights: [] });
  const collar = group(), silk = group(), metal = group();
  function grid(g, n, m, sample) {
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const [point, normal, color, skin] = sample(i / n, j / m * tau);
      const k = g.positions.length / 3;
      g.positions.push(...point);
      g.normals.push(...normal);
      if (color) g.colors.push(...color, 1);
      if (skin) bodyWeights(...skin, g.matricesIndices, g.matricesWeights, 4 * k);
      if (i && j) g.indices.push(k-m-2, k-1, k-m-1, k-m-1, k-1, k);
    }
  }
  function tube(g, path, radius, color, n, m, axis = () => [0,0,1], bind = null) {
    let center, u, v, r, root;
    grid(g, n, m, (t, a) => {
      if (a === 0) {
        center = path(t);
        const b = path(t - .0001), tangent = unit(path(t + .0001).map((x,i) => x - b[i]));
        v = unit(cross(tangent, axis(t)));
        u = cross(v, tangent);
        r = typeof radius === "function" ? radius(t) : radius;
        root = bind && bind(t);
      }
      const normal = u.map((x,i) => x * cos(a) + v[i] * sin(a));
      const c = color && color.map(x => x * (.75 + .25 * cos(a)));
      return [center.map((x,i) => x + r * normal[i]), normal, c, root];
    });
  }
  // 胸側に重みをかけ、喉元に沿って少し垂らす。
  function band(t, lift = 0, side = 0) {
    const a = t * tau, h = cos(a), x = sin(a);
    const s = .209 - .024 * h + side, d = .018 + (.148 + lift) * h;
    return [x * (.134 + lift + .007 * bell(h, .57, .27)), .5 + .83*s - .558*d, .2 + .558*s + .83*d];
  }
  const axis = t => [sin(t*tau), -.558*cos(t*tau), .83*cos(t*tau)];
  const coil = (offset, radius) => t => {
    const theta = t * tau * 9 + offset;
    return band(t, radius * cos(theta), radius * sin(theta));
  };
  for (const side of [0, PI]) {
    tube(collar, coil(side,.008), .012, side ? red : bright, 216, 10, axis, band);
    tube(collar, coil(side+1.06,.015), .0025, side ? cream : gilt, 216, 6, axis, band);
    tube(collar, coil(side+1.40,.014), .0015, gilt, 216, 5, axis, band);
  }
  const throat = band(0);
  const offset = (x,y,z) => [x, throat[1]+y, throat[2]+z];
  function tie(path,radius,color,steps) {
    tube(collar, path, radius, color, steps, 9, () => [0,0,1], () => throat);
  }
  for (const side of [-1,1]) {
    for (const [r,c,dy,dz] of [[.008,bright,0,0],[.0023,gilt,.003,.007]]) {
      tie(t => {
        const a = t*tau, d = .5 - .5*cos(a);
        return offset(side*(.005+.067*d), .018*sin(a)+.015*d+dy, .025-.016*d+.008*sin(a)+dz);
      }, r, c, 30);
    }
  }
  for (const [x,r,c] of [[0,.010,red],[-.011,.004,gilt],[.011,.004,cream]]) {
    tie(t => offset(x+.004*sin(t*PI), .019*cos(t*PI), .024+.017*sin(t*PI)), r, c, 14);
  }

  // 鈴の吊り輪と胴の合わせ目。左右の房は鈴を挟んで袖のように開く。
  const pivot = new B.TransformNode("suzu • swing", scene);
  pivot.parent = sheep.root;
  const R = .053, cy = -.084;
  tube(metal,t => [.012*sin(t*tau),-.020+.018*cos(t*tau),0],.0045,null,32,8);
  tube(metal,t => [R*sin(t*tau),cy,R*cos(t*tau)],.0039,null,72,10,() => [0,1,0]);
  grid(metal,44,72,(t,a) => {
    const normal = [sin(t*PI)*cos(a),cos(t*PI),sin(t*PI)*sin(a)];
    return [[normal[0]*R,cy+normal[1]*R,normal[2]*R],normal];
  });
  for (const side of [-1,1]) {
    const tail = t => [side*(.055+.017*t),-.017-.115*t,-.014-.047*t*t];
    // 房の付け根も振り子側に含めて、跳ねたときに糸が途切れないようにする。
    tube(silk, t => [side*.055*t, -.017*t+.008*sin(t*PI), -.014*t], .006, red, 12, 9);
    tube(silk, tail, t => .005+.008*t*t, red, 16, 12);
    for (const [height,r] of [[.18,.005],[.245,.002],[.297,.002]]) {
      const [x,y,z] = tail(height);
      tube(metal,t => [x+.008*cos(t*tau),y,z+.008*sin(t*tau)],r,null,16,6,() => [0,1,0]);
    }
    for (let k=0; k<16; k++) {
      const a=k*tau/16;
      tube(silk,t => {
        const [x,y,z]=tail(.28+.72*t), r=.006+.011*t*t;
        return [x+r*cos(a),y+.004*sin(5*a)*t,z+r*sin(a)];
      }, t => .002+.0012*t, k%3===0?bright:k%3===1?red:maroon, 8, 5);
    }
  }

  const cord = new B.PBRMaterial("vermilion braid", scene);
  cord.metallic = 0;
  cord.roughness = .56;
  cord.specularIntensity = .40;
  // 雲海と朝日を映す金色の球。四方に丸い音穴を開け、底で十字につなぐ。
  const gold = new B.ShaderMaterial("suzu • polished brass", scene, {
    vertexSource: `
      precision highp float;
      attribute vec3 position, normal;
      uniform mat4 world, worldViewProjection;
      varying vec3 N, P, local;
      void main(){
        N = mat3(world) * normal;
        P = (world * vec4(position,1.)).xyz;
        local = (position - vec3(0.,${cy},0.)) / ${R};
        gl_Position = worldViewProjection * vec4(position,1.);
      }`,
    fragmentSource: `
      precision highp float;
      varying vec3 N, P, local;
      uniform vec3 cameraPosition;
      void main(){
        vec3 n=normalize(N), v=normalize(cameraPosition-P), r=reflect(-v,n);
        float y=r.y + .026*sin(r.x*10.+r.z*4.);
        vec3 c=mix(vec3(.98,.68,.16),vec3(.58,.25,.04),smoothstep(-.84,-.30,y));
        c=mix(c, vec3(.36,.13,.016), smoothstep(-.36,-.06,y));
        c=mix(c, vec3(1.,.86,.41), smoothstep(-.09,.13,y));
        c=mix(c, vec3(.97,.57,.04), smoothstep(.15,.92,y));
        float key=max(0.,dot(r,normalize(vec3(.54,.71,.45))));
        float fill=max(0.,dot(r,normalize(vec3(-.75,.38,.46))));
        c+=vec3(1.,.91,.71)*(.87*pow(key,62.)+.64*pow(fill,38.));
        c+=vec3(.31,.28,.19)*pow(1.-clamp(dot(v,n),0.,1.),3.);
        if(local.y<-.14 && dot(local,local)<1.11) {
          vec2 p=mat2(.91,.415,-.415,.91)*local.xz;
          float d=min(abs(p.x),abs(p.y));
          float hole=length(vec2(d,local.y+.39))-.136;
          float slit=max(d-.046,local.y+.39);
          float f=min(hole,slit);
          c=mix(vec3(.12,.041,.01),c,smoothstep(-.013,.015,f));
        }
        gl_FragColor=vec4(c,1.);
      }`
  }, {attributes:["position","normal"],uniforms:["world","worldViewProjection","cameraPosition"]});
  function build(name,g,material,root) {
    const mesh = new B.Mesh(name,scene), vd = new B.VertexData();
    for (const k of Object.keys(g)) if (g[k].length) vd[k]=g[k];
    vd.applyToMesh(mesh);
    mesh.material=material;
    mesh.parent=root;
    mesh.isPickable=false;
    mesh.alwaysSelectAsActiveMesh=true;
    return mesh;
  }
  build("braided collar",collar,cord,sheep.root).skeleton=sheep.rig;
  build("tassels",silk,cord,pivot);
  build("suzu",metal,gold,pivot);
  const ids=[], weights=[];
  bodyWeights(...throat,ids,weights,0);
  function swing(time,jump=0) {
    const {state,M}=sheep.motion, ph=tau*state.phase;
    pivot.position.set(0,-.011,.024);
    for(let i=0;i<4;i++) {
      if (!weights[i]) continue;
      const p=mat.at(M[ids[i]],throat);
      pivot.position.addInPlaceFromFloats(p[0]*weights[i],p[1]*weights[i],p[2]*weights[i]);
    }
    pivot.rotation.set(-.25-.095*state.run*sin(ph-.16)-.16*jump,
      .04*sin(time*3.6), .064*sin(time*4.15)+.043*state.run*cos(ph));
  }
  swing(0);
  return swing;
}

// 風に舞う金箔。年が切り替わるときには 2015 年のドットも飛び出す。
function nengaParticles(B,scene){
  const rand=makeRandom(11),bits=[];
  const g=new B.VertexData(),n=142;
  const pos=g.positions=new Float32Array(n*12),rgb=g.colors=new Float32Array(n*16),ix=g.indices=[];
  for(let i=0;i<n;i++) {
    const j=i*4;
    ix.push(j,j+1,j+2,j+2,j+3,j);
    bits.push({x:rand(),y:rand(),p:rand()*TAU,r:rand(),v:rand(),k:rand(),a:rand()});
  }
  const mesh=new B.Mesh('舞う金箔',scene);
  g.applyToMesh(mesh,true);mesh.isPickable=false;
  mesh.alwaysSelectAsActiveMesh=true;mesh.hasVertexAlpha=true;
  const matl=mesh.material=new B.ShaderMaterial('箔の反射',scene,{
    vertexSource:`precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    varying vec4 tint;
    uniform mat4 worldViewProjection;
    void main(){tint=color;gl_Position=worldViewProjection*vec4(position,1.);}`,
    fragmentSource:`precision highp float;
    varying vec4 tint;
    void main(){gl_FragColor=tint;}`},
    {attributes:['position','color'],uniforms:['worldViewProjection'],needAlphaBlending:true});
  matl.backFaceCulling=false;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  return (t,w,h,high,flip)=>{
    const s=Math.min(w,h);
    for(let i=0;i<n;i++){
      const {x,y,p,r,v,k,a}=bits[i],angle=p+t*(.26+v*.6),u=Math.sin(t*(.85+k)+p);
      let X=(x-.5)*w-.028*t*(1+v)+.13*u, Y=(y-.5)*h-.017*t*(1+r)+.055*Math.cos(angle);
      X-=Math.floor(X/w+.5)*w;Y-=Math.floor(Y/h+.5)*h;
      let size=(.0011+.0058*k**2)*s,alpha=.70+.28*u;
      const active=i>80, hit=i<108;
      let red=false;
      if(active){
        const f=hit?high:ease(.23,.94,flip);
        const d=hit ? 0.43+.27*f+.19*r : f*(1+v)*.63;
        X=Math.cos(p)*d;Y=h*.18+d*Math.sin(p)*.7;
        if(!hit)Y+=.15-.34*f*f;
        size=(hit ? 0.006 : .019)*s*(.4+r);
        alpha=hit?f:Math.sin(f*Math.PI);red=!hit&&i%3===0;
      }else{
        if(X/w<-.30&&Y/h>-.14)alpha*=.16;
        if(Math.abs(X/w)<.38&&Y/h<-.085)alpha*=.1;
      }
      const sine=Math.sin(angle),cosine=Math.cos(angle);
      const gold=.5+.5*(Math.sin(p+t*(1+a)*1.56));
      const z=active?-1:(i%3?1.08:-.9);
      for(let j=0;j<4;j++){
        const dx=corners[j][0]*size,dy=corners[j][1]*size*(.29+.81*Math.abs(u));
        const l=i*4+j;
        pos[3*l]=X+dx*cosine-dy*sine;pos[3*l+1]=Y+z*.045+dy*cosine+dx*sine;pos[3*l+2]=z;
        rgb[4*l]=.88+.12*gold;rgb[4*l+1]=red ? 0.16 : .54+.43*gold;rgb[4*l+2]=red ? 0.11 : .08+.58*gold**3;rgb[4*l+3]=alpha;
      }
    }
    mesh.updateVerticesData('position',pos);mesh.updateVerticesData('color',rgb);
  };
}

// 2015 年版の配列。左右対称なので片側 4 層を記録。w 白 / o 黒 / a 灰 / p 薄紅。
const NENGA_2015 = [
  [
    "................",
    "................",
    "................",
    "................",
    "...wwwwww.......",
    "..wwwwwwww......",
    "...wwwwww.......",
    "................",
    "................",
    "................",
    "................"
  ],
  [
    "................",
    "................",
    "................",
    "...wwwwwww......",
    "..wwwwwwwww.....",
    "..wwwwwwwww.....",
    "..wwwwwwwww.....",
    "..wwwwwwwww.....",
    "...wwwwwww......",
    "................",
    "................"
  ],
  [
    "............w...",
    "...........aa...",
    "...........a....",
    ".wwwwwwwwwwwa...",
    ".wwwwwwwwwwww...",
    ".wwwwwwwwwwww...",
    ".wwwwwwwwwwwww..",
    ".wwwwwwwwwwwww..",
    "..wwwwwwww.ww...",
    ".www........ww..",
    "pp...........pp."
  ],
  [
    "..........www...",
    "........wwwwww..",
    ".wwwwwwwwwwwoww.",
    ".wwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwww..",
    "wwwwwwwwwwwww...",
    "wwwwwwwwwwwww...",
    "..wwwwwww.ww....",
    ".....www........",
    "................"
  ]
];

// 揮毫の字形。Yuji Syuku から年賀状に使う文字だけを輪郭に変換。
const NENGA_INK = {
  謹: [489, 371, "M965 15Q962 -7 944 -10Q925 -13 907 -13Q902 -13 900 -13Q886 -7 848 -3Q811 1 763 2Q715 2 668 -2Q620 -5 586 -14Q551 -22 541 -36Q514 -36 486 -26Q457 -16 437 4Q417 23 415 51Q467 36 510 38Q554 41 594 47Q605 49 616 50Q626 52 636 53Q636 67 636 82Q635 97 635 108Q629 108 622 108Q615 107 607 106Q586 104 562 104Q539 103 518 110Q498 117 486 138Q515 157 550 158Q585 160 616 158Q621 158 626 158Q630 157 634 157Q634 168 634 182Q634 195 632 205H631Q603 201 572 200Q542 198 518 206Q495 214 487 238Q508 259 538 262Q568 264 598 263Q607 262 615 262Q623 262 631 262Q632 270 632 280Q631 291 631 303Q631 308 631 313Q631 318 631 323Q607 321 580 318Q552 315 538 292Q535 295 530 296Q524 296 518 295Q512 295 510 295Q504 306 496 314Q487 322 479 331Q474 362 476 397Q477 432 472 469Q462 483 446 490Q430 497 420 512L440 535Q475 535 520 542Q564 548 606 550Q616 552 630 552Q643 553 658 554Q683 555 709 558Q735 560 754 566Q774 573 780 586Q770 581 762 584Q755 586 749 590Q743 595 738 596Q732 597 726 586Q724 589 725 598Q726 607 727 617Q728 623 729 628Q730 634 730 638Q717 639 694 637Q672 635 650 632Q639 631 630 630Q620 629 613 628Q612 611 610 594Q609 576 598 565Q592 564 586 566Q581 567 575 569Q570 571 565 572Q560 573 557 571Q553 577 551 590Q549 604 549 615Q535 617 526 612Q517 606 509 600Q506 598 504 596Q501 594 498 592Q445 618 417 668Q437 679 456 679Q475 679 495 676Q506 674 518 673Q530 672 542 673Q548 694 539 708Q530 721 518 732Q507 743 499 754Q491 766 494 782Q530 785 564 772Q597 759 616 721Q614 715 614 706Q613 698 613 684Q640 687 658 689Q675 691 693 692Q711 694 736 694Q750 729 739 762Q728 795 714 820Q735 827 754 816Q772 806 788 788Q803 770 815 753Q818 750 819 748Q819 739 818 731Q817 723 815 717Q814 713 814 709Q813 705 813 702Q836 708 865 704Q894 701 916 687Q938 673 939 647Q923 644 897 642Q871 640 846 640Q820 639 802 639Q796 629 795 616Q794 602 785 591Q832 583 876 565Q921 547 965 524Q960 507 942 502Q924 498 905 495Q886 492 876 478Q872 448 870 418Q867 388 851 358Q849 351 856 348Q862 344 862 344Q849 330 821 328Q793 326 761 327Q743 327 726 327Q709 327 694 325Q692 313 692 297Q691 281 692 269Q704 267 716 268Q729 269 743 271Q773 274 804 272Q835 269 860 239Q854 222 836 220Q817 217 805 216Q795 215 786 215Q776 215 767 216Q750 216 733 216Q716 215 695 209V161Q708 160 722 162Q736 165 750 167Q779 173 807 174Q835 175 859 150Q860 146 860 144Q859 141 858 139Q856 137 856 134Q855 132 856 128Q819 116 782 114Q744 112 696 111Q695 101 695 85Q695 69 695 58Q710 54 730 55Q751 56 768 57Q772 57 776 58Q781 58 784 58Q794 63 802 66Q809 69 816 75Q866 73 898 62Q931 50 965 15ZM474 223Q470 208 458 200Q445 192 437 181Q428 156 423 121Q418 86 412 50Q405 15 389 -13Q366 -10 338 -15Q309 -20 282 -28Q254 -36 234 -43Q236 -52 236 -62Q236 -72 234 -80Q201 -74 180 -55Q159 -36 147 -7Q159 11 160 42Q160 74 156 104Q151 135 147 149Q133 159 116 174Q98 188 94 200Q105 208 126 219Q146 230 159 235Q194 233 226 240Q257 248 285 256Q316 265 344 270Q371 276 393 266Q400 263 416 258Q432 252 448 244Q465 236 474 223ZM438 632Q416 612 384 602Q351 592 314 587Q278 582 244 576Q210 571 184 559Q165 529 147 521Q112 514 91 532Q70 550 52 572Q43 583 34 594Q25 604 14 611Q11 618 15 624Q19 631 27 630Q74 619 116 620Q159 620 204 628Q250 637 304 649Q304 655 304 660Q304 666 304 670Q304 681 304 690Q304 700 303 716Q282 728 258 740Q233 751 206 755Q219 776 235 782Q251 787 266 790Q280 794 286 807Q313 801 336 794Q360 787 377 757Q371 731 369 711Q367 691 365 668Q385 661 402 653Q419 645 438 632ZM336 209Q312 211 283 204Q254 197 233 188Q225 163 227 124Q229 85 233 52Q234 40 235 30Q236 21 236 13Q258 17 286 24Q315 31 329 34Q330 42 331 51Q332 60 333 68Q337 103 340 140Q342 176 336 209ZM398 367Q395 368 394 357Q393 348 392 346Q372 344 351 338Q330 333 308 327Q276 317 244 310Q213 304 186 310Q158 317 137 347Q158 348 180 354Q202 360 225 366Q255 375 284 382Q314 389 343 387Q372 385 398 367ZM789 518Q775 520 760 519Q744 518 729 516Q720 515 712 514Q703 513 696 513Q703 488 702 464Q700 439 696 413Q695 405 694 397Q693 389 692 381Q695 381 698 381Q702 381 705 382Q724 382 744 382Q765 383 782 379Q783 389 784 399Q786 409 787 418Q791 443 792 467Q794 491 789 518ZM406 486Q395 470 375 462Q355 454 331 450Q307 446 284 442Q262 437 245 426Q237 429 228 430Q218 430 208 431Q187 432 170 436Q152 441 148 461Q165 474 188 480Q212 485 238 488Q263 492 286 497Q308 502 323 514Q345 508 365 500Q385 493 406 486ZM630 376Q630 382 630 388Q630 395 630 402Q631 428 630 456Q629 484 624 506Q602 505 577 498Q552 492 536 487Q536 482 536 476Q536 471 536 465Q535 442 536 415Q536 388 540 366Q551 365 571 368Q591 370 611 373Q616 374 621 374Q626 375 630 376Z"],
  賀: [494, 372, "M937 669Q931 665 927 659Q923 653 919 647Q912 651 908 648Q904 645 900 641Q896 637 892 634Q888 631 882 630Q879 620 875 610Q871 600 866 589Q857 568 850 546Q842 523 842 500Q827 482 800 480Q774 479 743 481Q715 482 686 482Q658 481 635 468Q656 460 678 458Q699 455 724 444Q731 435 739 428Q747 420 758 415Q757 408 760 404Q762 400 766 398Q766 395 764 393Q762 390 763 386Q756 387 752 384Q749 381 746 378Q743 374 740 372Q736 369 729 369Q720 330 719 274Q718 217 719 170Q720 154 718 140Q715 126 713 114Q712 108 711 102Q710 96 709 90Q709 87 709 84Q709 81 710 78Q711 71 710 65Q709 59 699 56Q701 54 702 52Q703 49 702 44Q738 21 764 -9Q791 -39 811 -74Q810 -78 801 -74Q797 -72 796 -72Q793 -74 789 -82Q785 -89 788 -91Q786 -93 778 -93Q774 -94 770 -95Q767 -96 766 -101Q741 -92 715 -74Q689 -57 669 -36Q649 -14 640 8Q635 8 633 8Q631 9 630 10Q628 12 626 12Q625 13 620 11Q614 23 593 39Q572 55 560 73Q565 73 564 76Q562 79 563 81Q574 83 584 80Q594 78 603 75Q611 72 620 70Q628 68 638 68Q637 74 634 78Q631 83 630 90Q588 95 546 94Q504 94 466 81Q485 65 482 52Q478 40 464 25Q447 7 418 -14Q388 -35 357 -54Q326 -72 303 -84Q297 -83 292 -84Q288 -84 283 -85Q278 -86 272 -87Q266 -88 258 -86Q262 -82 262 -81Q262 -80 260 -80Q255 -78 253 -76Q256 -70 255 -68Q254 -66 251 -64Q247 -61 246 -58Q255 -36 286 -36Q286 -33 294 -26Q302 -18 308 -21Q325 2 350 19Q374 36 387 64Q380 64 370 60Q361 56 357 51Q314 45 283 66Q252 88 237 120Q237 121 240 123Q244 125 239 126Q254 128 270 128Q285 127 299 126Q317 125 334 125Q351 125 367 129Q351 144 340 161Q329 178 321 197Q335 232 346 277Q358 322 352 371Q348 376 344 381Q341 386 338 391Q349 394 350 406Q328 387 302 390Q276 392 263 396Q249 401 232 418Q216 434 214 451Q213 453 210 454Q207 454 204 454Q210 462 216 468Q222 473 229 480Q236 479 242 477Q249 475 255 473Q263 470 271 468Q279 466 288 468Q296 470 308 484Q319 497 328 507Q329 508 332 507Q336 507 336 507Q349 524 359 548Q369 571 376 595Q384 619 387 635Q387 637 390 644Q392 649 394 654Q395 658 395 660Q382 665 362 664Q342 664 326 656Q310 648 308 630H296Q302 623 299 618Q296 614 290 609Q285 604 280 598Q275 592 276 582Q272 581 270 579Q268 577 263 577Q259 558 250 548Q240 537 231 527Q222 517 217 498Q211 504 204 492Q197 481 197 473Q185 475 182 470Q180 465 180 458Q179 453 179 451Q174 447 169 451Q165 439 152 426Q139 412 122 406Q105 401 88 413Q85 414 81 411Q77 408 73 408Q72 416 64 418Q56 419 50 422Q57 428 74 442Q92 457 110 474Q127 490 133 500Q144 520 156 530Q168 539 182 555Q182 571 192 586Q202 600 213 614Q224 628 227 640Q223 641 216 639Q209 637 201 634Q192 630 182 627Q171 624 162 625Q155 636 148 640Q141 643 130 650Q132 654 135 655Q124 661 118 672Q111 682 106 694Q100 706 90 713Q92 714 99 720Q104 724 108 728Q113 731 113 729Q114 729 118 729Q126 728 138 726Q149 724 154 713Q175 709 203 708Q231 708 254 718Q276 728 278 754Q278 756 275 768Q272 780 271 781Q273 788 273 795Q273 802 273 808Q273 817 274 826Q274 836 281 846Q285 842 290 842Q295 843 298 843Q310 829 324 821Q337 813 348 802Q360 792 367 771Q363 755 362 746Q360 738 347 725Q354 723 365 724Q376 725 387 727Q394 729 397 729Q400 730 398 734Q396 739 397 742Q405 741 410 743Q414 745 417 749Q446 738 476 725Q505 712 524 677Q529 680 528 684Q527 687 525 691Q523 696 522 701Q520 706 524 711Q539 708 552 710Q564 713 577 716Q582 718 588 720Q594 721 600 722Q614 724 630 724Q646 724 663 724Q684 723 708 723Q731 723 756 727Q762 734 776 741Q791 748 801 739Q804 742 809 743Q814 744 816 747Q857 737 888 721Q920 705 937 669ZM635 143V289Q635 308 633 331Q631 354 624 372Q618 391 605 398Q558 394 518 389Q479 384 440 371Q436 358 431 346Q426 335 420 325Q438 321 458 324Q477 328 497 333Q510 336 522 338Q535 341 548 342Q565 332 584 326Q603 321 610 302Q604 301 598 299Q593 297 586 296Q559 289 528 282Q497 275 466 274Q436 273 412 284Q414 275 413 258Q412 240 410 226Q425 224 442 227Q460 230 478 234Q496 238 514 242Q532 245 548 243Q570 241 582 229Q594 217 610 207Q600 201 590 198Q580 194 565 195Q542 183 512 180Q483 177 456 182Q428 187 412 197Q414 183 418 168Q423 152 427 134Q453 135 476 136Q499 138 520 140Q550 143 578 144Q606 146 635 143ZM598 454Q572 462 558 476Q545 489 537 506Q529 523 516 538Q540 563 544 598Q549 634 529 662V635Q524 636 519 634Q514 633 510 631Q505 630 502 628Q498 627 494 628Q488 610 478 596Q468 582 458 568Q449 553 444 531H437Q430 509 416 492Q403 474 390 458Q376 441 367 420Q417 428 468 436Q520 443 570 449Q572 449 578 449Q583 448 588 448Q594 449 598 454ZM783 664Q760 670 738 668Q715 667 692 664Q672 662 652 660Q633 658 613 662Q613 655 612 648Q611 640 610 632Q607 610 606 586Q606 563 620 536Q643 532 668 534Q694 536 717 539Q727 540 736 542Q745 543 753 543Q764 572 774 604Q783 636 783 664Z"],
  新: [514, 357, "M548 635Q547 614 533 612Q519 609 504 609Q496 609 490 609Q484 609 479 607Q481 599 486 584Q490 570 497 561Q482 536 471 506Q460 476 441 454Q455 444 470 438Q486 432 501 424Q502 422 500 419Q496 416 498 413Q477 403 444 402Q411 400 379 395Q383 384 384 372Q384 360 384 348Q384 341 384 335Q384 329 385 323Q425 331 462 318Q499 304 528 284Q530 280 530 278Q530 275 529 272Q528 267 529 262Q517 261 506 262Q495 262 484 262Q466 262 447 262Q428 262 406 258Q447 234 474 194Q501 154 523 110Q500 103 481 106Q462 110 446 120Q427 134 412 154Q398 175 388 196Q377 186 378 168Q378 151 381 133Q382 126 383 119Q384 112 384 106Q384 102 384 97Q385 92 385 86Q386 67 386 44Q387 21 385 -1Q382 -27 372 -49Q363 -71 343 -80Q324 -59 300 -42Q275 -24 253 -5Q235 11 222 30Q208 50 203 75Q209 73 215 71Q221 69 227 67Q243 61 260 56Q277 52 300 53Q313 76 314 102Q315 129 314 160Q313 171 312 183Q312 195 312 208Q287 195 268 176Q248 156 231 134Q212 127 195 112Q178 98 176 82Q173 81 170 83Q168 85 166 85Q156 67 137 54Q118 41 98 41Q86 41 76 46Q65 51 57 62L41 63Q60 73 76 88Q93 104 109 118Q125 133 142 138Q147 151 162 167Q177 183 196 200Q214 217 228 231Q215 230 188 227Q162 224 146 211Q124 219 102 224Q79 230 60 239Q42 248 32 265Q55 280 90 286Q125 292 163 294Q201 296 238 298Q275 299 306 306Q309 312 309 323Q309 334 307 344Q307 352 306 358Q306 364 307 367Q306 373 301 375Q296 377 294 381Q274 377 254 377Q235 377 218 372Q213 371 206 366Q200 361 195 360Q165 356 140 376Q116 396 97 419Q121 430 152 432Q184 434 216 437Q202 452 198 474Q193 495 190 518Q186 541 176 562Q146 556 129 570Q112 584 98 602Q93 608 88 614Q83 619 78 624Q79 629 86 632Q89 633 92 635Q94 637 94 642Q126 637 160 640Q193 643 228 648Q251 651 274 654Q298 656 322 657Q327 666 326 677Q324 688 321 698Q320 703 318 706Q317 710 317 714Q293 722 274 734Q254 746 240 766L243 770Q278 799 322 801Q366 803 395 764Q386 743 384 716Q382 689 372 669Q424 676 470 672Q515 667 548 635ZM995 413Q982 402 960 400Q937 399 913 400Q891 400 870 399Q850 398 836 390Q835 361 836 326Q837 292 838 254Q841 179 842 101Q842 23 829 -36Q825 -53 816 -66Q806 -80 794 -88Q781 -84 776 -72Q771 -60 769 -49Q763 -19 762 17Q760 53 759 87Q759 105 758 122Q758 138 757 153Q757 157 756 162Q756 166 756 170Q754 192 754 212Q754 233 758 251Q751 282 750 308Q750 335 744 373Q743 374 741 376Q736 380 737 384Q707 380 677 376Q647 373 619 366Q617 347 617 328Q617 309 618 289Q618 280 618 272Q618 263 618 254Q612 243 610 225Q608 207 606 192Q603 176 594 170Q594 167 595 162Q598 148 596 136Q595 125 579 115Q580 112 587 112Q588 112 589 112Q584 102 585 98Q586 93 590 90Q588 85 584 86Q580 87 577 83Q568 71 562 50Q556 29 548 10Q539 -8 520 -13Q522 -22 512 -26Q503 -29 490 -28Q478 -26 471 -22Q479 -12 490 -6Q525 86 538 187Q552 288 545 403Q540 411 530 414Q521 418 521 431Q526 432 532 430Q534 429 537 428Q540 428 544 429Q544 448 537 462Q530 475 522 486Q520 488 517 493Q506 507 499 522Q492 536 501 557Q531 545 553 558Q575 572 595 589Q600 594 602 596Q605 593 614 599Q622 605 632 617Q648 634 666 658Q683 681 696 700Q709 720 711 726Q704 743 692 754Q680 766 676 787Q724 790 769 776Q814 763 837 723Q834 708 817 689Q800 670 780 652Q761 635 747 623Q735 613 719 599Q703 585 692 578Q687 575 682 576Q676 576 672 573Q665 568 651 555Q637 542 621 530Q605 517 591 513Q600 506 603 492Q606 479 608 466Q611 452 616 445Q686 452 756 456Q827 461 880 482Q913 469 944 450Q975 432 995 413ZM420 602Q371 603 316 594Q261 586 215 574Q244 558 262 522Q281 486 282 446Q303 447 324 449Q345 451 371 452Q389 484 400 522Q412 560 420 602Z"],
  年: [504, 345, "M965 171Q949 154 919 155Q889 156 850 161Q838 163 826 164Q814 166 802 167Q769 170 743 172Q717 173 700 181Q691 174 668 173Q646 172 620 172Q605 172 590 172Q575 171 563 170Q555 125 557 67Q559 9 549 -55Q549 -55 549 -56Q547 -68 544 -82Q541 -97 534 -108Q526 -118 512 -116Q494 -85 487 -44Q480 -2 479 43Q478 88 479 129Q479 138 479 146Q479 154 479 162Q418 166 356 160Q294 153 238 141Q182 129 139 114Q126 120 118 132Q110 144 102 154Q93 164 80 164Q78 174 72 181Q67 188 60 195Q52 203 46 212Q40 222 44 236Q72 232 94 222Q117 211 142 204Q153 218 180 220Q208 222 240 222Q249 222 258 222Q267 223 276 223Q292 224 312 225Q331 226 334 230Q311 239 298 257Q284 275 274 298Q265 320 254 342Q244 363 228 379Q240 382 254 376Q268 371 282 364Q287 362 292 360Q296 357 301 355Q328 344 348 332Q369 319 380 300Q391 280 388 248Q386 241 378 240Q370 238 366 233Q384 231 402 232Q419 234 438 237Q448 238 458 239Q468 240 479 241Q473 286 474 325Q476 364 471 402Q414 404 367 396Q320 387 282 376Q254 397 224 416Q195 434 177 465Q188 474 200 472Q211 471 223 467Q228 465 234 463Q240 461 246 461Q272 459 300 462Q328 466 357 470Q384 474 412 478Q440 481 467 480Q472 511 464 533Q455 555 446 572Q442 579 439 586Q436 592 434 598Q420 598 406 596Q392 595 379 594Q353 591 329 590Q305 589 283 601Q263 569 232 540Q202 512 170 490Q158 501 144 500Q130 500 111 507Q130 526 150 546Q171 567 186 591Q201 615 202 644Q219 648 230 664Q241 681 250 702Q259 723 270 737Q257 752 238 768Q220 785 219 804Q243 808 271 806Q299 803 324 793Q350 783 364 762Q363 737 355 722Q347 707 336 694Q326 682 317 662Q408 673 495 674Q582 675 662 685Q668 686 674 687Q679 688 684 688Q702 691 715 690Q728 690 749 678Q774 664 792 659Q811 654 818 646Q823 639 820 632Q818 625 818 625Q775 617 725 614Q675 612 626 612Q578 611 539 606Q560 582 560 553Q560 524 555 490Q554 486 554 484Q557 484 560 484Q564 484 567 484Q601 483 644 484Q687 485 721 499Q755 488 785 473Q815 458 830 428Q808 416 776 414Q745 413 713 413Q705 413 697 413Q689 413 681 413Q676 413 674 408Q673 404 670 402Q663 409 643 410Q623 412 600 410Q576 408 560 407Q556 406 554 406Q553 387 554 369Q554 351 555 334Q556 313 556 291Q557 269 555 245Q579 248 606 247Q632 246 658 243Q684 241 710 240Q735 239 758 242Q763 243 770 248Q778 253 783 253Q799 254 818 248Q838 241 859 234Q862 232 866 230Q870 229 874 228Q903 218 929 206Q955 194 965 171Z"],
  未: [499, 373, "M920 68Q920 68 919 67Q913 60 902 50Q892 41 885 49Q881 48 882 42Q883 37 879 35Q846 26 810 32Q774 39 746 59Q719 79 712 109Q697 109 691 119Q685 129 680 139Q674 149 659 150Q661 161 654 170Q648 178 639 186Q633 192 628 198Q622 205 619 213Q599 226 586 245Q572 264 558 284Q545 303 526 316Q528 294 530 252Q531 210 532 172Q532 156 534 139Q535 122 537 105Q540 66 541 30Q542 -7 533 -35Q528 -50 516 -63Q511 -62 505 -63Q499 -64 493 -66Q488 -68 483 -69Q478 -70 473 -70Q460 -50 438 -46Q417 -42 406 -33Q397 -25 394 -18Q392 -11 384 -5Q381 -2 376 -5Q372 -7 370 -6Q367 -4 364 3Q362 10 359 12Q352 17 346 16Q340 15 335 22Q338 23 341 26Q344 29 338 36Q325 25 314 35Q304 45 299 63Q296 63 296 59Q296 55 292 56Q288 61 289 64Q290 67 292 69Q295 71 296 74Q298 76 296 81Q298 81 304 76Q307 73 310 70Q313 68 317 70Q310 79 297 90Q284 101 284 101Q289 99 294 96Q300 94 305 91Q336 76 376 60Q415 45 457 49Q468 100 468 154Q468 207 466 254Q465 266 464 277Q464 288 464 298Q443 291 428 277Q412 263 398 248Q384 234 366 223Q329 178 294 150Q258 122 207 93Q200 83 182 62Q165 42 138 36Q120 40 102 46Q85 52 78 62Q141 100 200 157Q258 214 313 267Q313 267 316 263Q319 259 320 256Q324 259 319 265Q315 270 316 274Q335 291 350 310Q366 329 381 349Q367 352 344 351Q320 350 298 344Q276 338 266 326Q241 325 223 336Q205 347 206 363Q186 369 172 386Q157 402 149 412Q147 415 150 418Q154 421 153 426Q172 429 192 428Q213 428 234 427Q251 426 268 425Q286 424 304 425Q344 427 384 428Q424 429 457 438Q457 449 457 458Q457 467 458 475Q458 494 458 510Q458 527 455 547Q395 543 357 540Q319 538 277 533Q273 556 259 568Q245 581 231 594Q217 606 212 627Q212 627 212 630Q213 633 215 634Q240 643 269 636Q298 630 314 614Q332 616 358 616Q383 617 409 620Q435 622 454 628Q454 639 450 649Q447 659 442 666Q445 692 442 715Q439 738 434 759Q431 773 428 788Q426 802 426 816Q441 817 451 809Q461 801 470 791Q474 787 478 783Q482 779 486 776Q504 763 524 750Q545 737 558 714Q560 701 558 692Q555 682 552 673Q549 665 546 656Q544 647 545 636Q566 632 585 632Q604 633 622 635Q633 636 644 637Q654 638 665 638Q669 640 670 644Q671 648 675 649Q703 645 728 636Q754 628 774 615Q773 609 774 605Q776 601 779 597Q782 592 784 586Q786 580 781 570Q735 567 700 565Q664 563 628 560Q593 557 546 552Q537 541 535 522Q533 502 532 481Q532 460 527 443Q604 431 681 443Q691 445 699 450Q707 456 716 457Q740 461 759 454Q778 447 798 438Q808 433 818 428Q829 423 841 420Q840 416 844 411Q848 406 852 401Q858 395 862 390Q867 384 865 378Q824 370 786 370Q749 369 711 370Q674 371 636 370Q599 370 557 363Q595 345 625 318Q655 291 686 266Q717 241 759 226Q795 204 831 182Q867 161 891 126Q893 107 906 96Q918 84 920 68Z"],
  令: [488, 349, "M956 277Q949 271 936 274Q926 259 909 255Q892 251 872 254Q853 256 836 260Q829 261 822 262Q816 264 811 264Q776 288 750 321Q724 354 702 390Q680 427 657 461Q622 513 584 564Q546 614 519 671Q485 636 456 596Q428 557 398 519Q369 481 332 448Q376 449 427 456Q478 463 523 471Q529 473 530 480Q530 486 536 487Q562 474 587 460Q612 447 621 418Q585 415 537 406Q489 397 443 397Q408 397 378 406Q348 416 329 441Q290 403 250 360Q211 316 164 279Q118 242 56 221Q45 223 42 227Q38 231 30 231Q32 237 30 240Q28 244 23 248Q21 250 20 251Q41 277 69 296Q97 316 124 336Q150 357 168 386Q172 386 175 388Q179 391 184 389Q184 391 181 392Q178 392 178 392Q189 401 198 412Q208 424 224 428Q235 449 251 465Q267 481 283 497Q287 503 288 510Q288 518 289 527Q295 528 297 525Q299 523 303 524Q309 528 310 533Q312 538 312 544Q312 548 312 552Q313 556 316 560Q319 559 319 556Q319 553 322 553Q346 600 378 640Q409 681 434 727Q430 741 420 750Q410 758 408 776Q411 779 422 777Q428 776 434 776Q441 776 447 783Q463 780 474 771Q484 762 500 760Q506 745 517 736Q528 728 532 711Q585 670 632 620Q680 571 726 524Q735 515 742 504Q749 492 759 484Q789 461 823 444Q857 426 888 405Q919 384 940 350Q942 345 944 340Q945 335 946 331Q951 318 954 306Q957 294 956 277ZM743 251Q739 243 731 238Q723 234 720 225Q695 216 676 200Q656 184 639 166Q622 148 602 133Q582 118 555 110Q545 113 538 120Q530 126 519 130Q517 110 518 92Q518 75 519 58Q520 25 518 -6Q517 -37 500 -74Q483 -90 472 -82Q461 -74 451 -60Q446 -54 444 -51Q441 -26 442 -1Q443 24 444 49Q445 83 445 115Q445 147 437 175Q432 192 422 211Q412 230 411 254Q382 256 362 248Q342 241 325 231Q305 236 294 250Q282 264 273 280Q264 296 250 307Q249 310 253 313Q255 315 256 317Q258 319 257 323Q267 328 275 325Q283 322 291 317Q296 313 301 310Q306 308 312 307Q328 305 346 308Q364 311 383 315Q395 317 407 320Q419 322 431 323Q475 327 516 328Q556 329 595 333Q596 336 598 338Q600 339 601 343Q640 336 665 324Q690 311 716 290Q717 274 725 266Q733 257 743 251ZM598 271Q558 278 518 272Q478 267 444 254Q458 242 474 232Q489 221 502 208Q515 195 519 172Q541 193 566 218Q591 244 598 271Z"],
  和: [506, 351, "M964 452Q941 438 922 425Q903 412 892 387Q880 362 877 312Q876 278 875 244Q874 209 863 185Q868 184 868 178Q867 171 856 174Q855 171 856 168Q858 164 859 161Q861 157 862 152Q863 148 859 143Q859 143 860 142Q868 134 877 123Q886 112 883 101Q862 100 840 98Q817 97 794 96Q748 92 702 90Q655 87 613 91Q607 91 606 84Q606 76 606 68Q606 61 606 58Q591 49 578 51Q564 53 559 65Q557 68 552 82Q546 95 539 112Q532 129 527 145Q522 161 522 168Q521 188 521 209Q521 230 521 252Q521 310 518 364Q516 418 499 445Q465 435 438 428Q411 422 382 421Q377 397 388 382Q400 368 414 356Q418 353 422 350Q426 346 429 342Q450 320 465 291Q480 262 499 242Q495 241 492 240Q488 238 484 236Q471 231 459 230Q447 228 428 243Q416 253 404 265Q393 277 379 283Q377 255 378 224Q380 194 383 163Q384 143 386 122Q387 102 387 82Q388 43 382 8Q375 -28 357 -57Q352 -59 348 -58Q343 -57 339 -55Q334 -53 329 -52Q324 -50 318 -51Q311 -46 310 -41Q309 -36 308 -31Q308 -28 308 -27Q247 13 198 63Q199 82 196 91Q192 100 187 109Q185 112 182 116Q180 120 178 125Q163 118 154 105Q146 92 132 84Q113 79 98 84Q83 89 65 97Q62 99 58 100Q55 102 51 104Q48 109 50 112Q51 115 54 118Q55 120 56 122Q58 125 58 129Q90 150 114 179Q138 208 160 239Q183 270 208 297Q208 305 218 318Q228 332 242 348Q255 364 266 378Q278 392 282 401Q260 407 238 401Q215 395 193 386Q183 383 174 380Q165 376 155 373Q122 396 104 428Q85 459 68 487Q86 487 111 477Q136 467 155 459Q196 467 236 466Q276 466 318 480Q318 484 318 492Q318 521 316 558Q315 595 305 618Q272 611 248 596Q224 581 195 577Q184 578 174 592Q165 606 152 615Q172 639 206 656Q239 672 276 688Q313 703 342 721Q341 732 331 736Q321 739 315 746Q333 757 358 760Q383 763 409 758Q435 752 456 738Q476 723 485 697Q456 684 426 672Q397 660 365 649Q390 625 400 586Q409 546 389 511Q400 505 416 502Q432 500 448 496Q464 493 475 483Q482 497 492 503Q502 509 519 505Q535 502 558 504Q582 505 607 508Q618 509 628 510Q639 511 649 512Q678 514 704 518Q730 521 749 522Q751 527 754 530Q758 533 759 539Q800 543 830 532Q861 522 888 509Q900 504 911 499Q922 494 934 490Q936 482 930 484Q924 487 924 487Q930 474 944 468Q957 463 964 452ZM772 456Q749 453 718 452Q687 450 655 448Q623 445 597 438Q597 432 598 424Q598 417 599 409Q601 378 604 336Q606 294 607 248Q608 202 606 159Q635 158 658 160Q681 162 704 164Q720 166 736 168Q752 169 771 170Q772 182 773 194Q774 205 775 218Q779 271 781 331Q783 391 772 456ZM315 101Q315 108 316 116Q316 125 316 134Q317 162 318 194Q318 225 317 252Q316 280 312 294Q274 256 235 211Q196 166 179 128Q200 125 221 110Q242 96 263 88Q277 84 290 86Q302 88 315 101Z"],
  九: [512, 374, "M963 64Q965 37 946 20Q927 4 906 -9Q897 -15 888 -21Q879 -27 873 -33Q809 -40 747 -32Q685 -25 634 -2Q584 20 552 56Q520 92 515 140Q510 196 514 260Q517 323 527 387Q537 451 551 506Q520 503 486 498Q453 494 431 487Q412 415 387 340Q362 266 336 200Q309 135 282 89Q263 68 248 41Q234 14 214 -10Q195 -33 159 -43Q170 -29 153 -24Q136 -20 113 -25Q126 -8 148 22Q169 53 193 91Q217 129 238 170Q260 211 272 248Q293 283 308 328Q322 374 332 416Q343 457 348 480Q297 478 266 466Q236 453 217 441Q198 429 179 427Q155 424 130 438Q106 452 88 476Q69 499 60 524Q66 535 78 535Q90 535 101 533Q104 532 106 532Q153 527 200 532Q246 538 296 547Q311 549 327 552Q343 555 359 557Q370 608 364 658Q357 709 319 737Q309 747 305 756Q301 766 296 773Q306 793 322 792Q338 790 358 783Q369 780 381 776Q393 773 405 773Q414 766 431 751Q448 736 455 719Q456 676 452 636Q448 596 442 564Q454 565 476 566Q499 567 524 570Q550 573 572 580Q593 587 604 600Q642 602 676 590Q711 577 747 546Q753 525 756 514Q758 504 761 485Q748 484 722 482Q695 481 677 485Q644 462 624 422Q604 381 594 334Q584 286 580 240Q577 194 578 161Q586 126 612 104Q638 82 672 74Q706 65 738 70Q771 76 790 97Q796 104 798 122Q800 140 800 160Q800 181 797 194Q801 190 803 192Q805 194 806 197Q807 200 809 203Q811 206 814 208Q814 205 814 198Q814 186 814 174Q815 163 817 154Q828 165 828 180Q828 194 826 210Q825 218 824 226Q824 233 824 240Q832 214 836 202Q839 189 844 180Q850 171 863 154Q864 155 864 160Q864 165 863 172Q863 178 862 185Q862 192 863 197Q867 196 878 183Q889 170 902 153Q915 136 926 121Q937 106 940 100Q946 90 954 84Q962 78 963 64ZM811 235Q812 229 808 220Q805 211 802 210Q799 209 800 225Q796 240 796 255Q795 270 797 289Q798 285 804 266Q810 246 811 235Z"],
  元: [520, 359, "M966 49Q948 12 906 -7Q865 -26 805 -31Q734 -36 671 -20Q608 -5 562 32Q516 69 495 129Q506 216 510 289Q515 362 498 438Q481 437 470 436Q459 435 447 435Q435 435 411 434Q412 427 414 422Q417 416 420 410Q425 401 428 392Q432 382 428 370Q424 370 421 368Q417 364 412 366Q391 331 372 290Q352 249 331 212Q310 175 282 152Q287 148 290 150Q293 151 295 154Q299 157 301 156Q298 141 288 130Q277 119 266 110Q253 99 243 88Q233 77 237 60Q227 63 221 56Q215 50 211 41Q207 34 202 28Q198 23 192 24Q192 23 192 21Q192 14 195 13Q185 12 175 1Q165 -10 150 -16Q155 -7 151 -6Q147 -6 142 -9Q136 -12 134 -16Q136 -17 139 -18Q142 -20 145 -19Q141 -30 126 -31Q111 -32 96 -26Q80 -21 75 -13Q162 70 224 173Q287 276 334 401Q327 413 318 418Q310 422 300 422Q291 422 281 419Q271 416 262 412Q250 408 239 405Q228 402 218 403Q194 406 177 420Q160 434 146 454Q132 473 117 491Q122 493 123 499Q124 505 127 509Q170 493 210 491Q251 489 301 493Q401 501 494 505Q588 509 678 514Q686 516 690 522Q693 528 697 532Q738 529 779 511Q820 493 843 462Q843 457 841 454Q839 452 837 450Q831 445 830 441Q824 441 818 442Q812 442 806 442Q750 445 692 446Q635 447 579 439Q579 428 583 420Q587 412 589 403Q578 320 573 245Q568 170 579 105Q594 85 628 74Q661 63 700 62Q738 60 766 68Q783 73 791 83Q799 93 808 93Q810 103 812 112Q813 120 815 128Q821 155 822 174Q824 192 816 228Q820 229 824 222Q828 217 830 217Q832 220 828 236Q823 252 819 257Q826 253 831 246Q836 240 841 233Q849 221 858 212Q866 204 881 208Q883 195 890 187Q897 179 898 165Q901 165 904 167Q907 170 910 169Q910 168 910 165Q910 162 910 159Q909 156 906 154Q916 149 917 144Q918 138 917 133Q916 126 917 123Q918 121 924 119Q929 117 930 112Q931 109 930 103Q929 97 930 95Q939 80 950 74Q960 68 966 49ZM735 674Q677 659 618 658Q560 657 496 656Q433 656 358 642Q351 641 344 640Q338 638 333 636Q314 631 300 631Q285 631 267 648Q259 656 257 658Q255 660 254 663Q253 666 248 677Q238 700 223 712Q208 723 205 744Q217 749 234 744Q252 740 270 732Q288 724 299 716Q328 719 358 720Q389 720 420 720Q465 720 511 722Q557 724 602 733Q608 742 613 742Q618 741 624 751Q659 740 690 724Q721 708 735 674ZM840 149Q840 150 841 153Q841 160 842 172Q843 185 842 196Q840 208 832 211Q830 206 830 194Q830 181 832 168Q835 155 840 149ZM275 143Q274 140 270 137Q267 134 264 130Q258 125 253 120Q248 114 249 107Q255 109 267 121Q279 133 275 143Z"],
  旦: [513, 357, "M864 649Q851 648 839 642Q827 637 817 631Q804 624 792 619Q780 614 768 618Q768 614 769 606Q771 594 770 581Q770 568 760 560Q758 475 752 373Q745 271 744 175Q735 171 734 164Q732 156 731 147Q731 140 730 134Q729 127 726 120Q719 125 720 134Q720 142 722 151Q723 156 724 162Q725 167 724 172Q716 169 714 158Q712 148 712 139Q711 133 710 129Q710 125 709 123Q709 123 704 128Q698 132 696 142Q696 142 690 136Q683 131 671 132Q672 142 668 146Q665 151 661 154Q657 158 654 162Q650 166 650 173Q595 170 536 166Q476 161 422 157Q367 153 325 149Q306 158 290 172Q275 186 259 199Q259 201 259 204Q259 209 258 214Q257 218 249 221Q253 229 256 238Q258 248 268 251Q267 268 266 284Q266 301 266 317Q266 354 264 388Q261 423 246 454H263Q258 486 258 517Q258 548 250 579Q242 587 234 595Q227 603 217 608Q218 617 211 626Q204 636 196 644Q188 652 183 658Q178 665 180 671Q183 677 188 678Q194 679 200 682Q205 684 208 695Q209 695 210 695Q214 696 220 696Q225 696 228 689Q263 704 305 706Q347 708 395 712Q420 714 446 714Q472 715 498 715Q538 716 575 717Q612 718 643 725Q660 729 672 736Q683 742 698 742Q707 742 715 740Q723 738 730 735Q737 732 745 730Q753 727 762 727Q764 722 762 718Q760 714 760 714Q764 713 765 717Q767 721 769 721Q786 711 808 702Q829 694 846 682Q862 670 864 649ZM659 228Q659 239 660 250Q660 262 660 273Q663 379 662 480Q661 582 641 663Q591 666 533 663Q475 660 421 654Q367 647 329 636Q338 617 338 590Q338 562 336 531Q335 513 334 494Q333 475 334 456Q359 453 385 456Q411 460 438 465Q459 469 480 472Q502 476 523 476Q559 476 586 457Q613 438 625 418Q567 411 516 405Q466 399 412 396Q400 395 386 395Q372 395 361 395Q344 395 338 393Q332 391 332 386Q332 367 333 348Q334 330 335 312Q337 288 338 266Q339 243 336 220Q369 216 408 218Q447 221 487 225Q532 229 576 232Q620 234 659 228ZM948 16Q933 1 915 0Q897 -1 879 0Q874 1 871 1Q849 2 826 4Q802 7 777 10Q715 17 644 22Q574 27 499 21Q446 17 396 12Q345 6 300 -3Q292 -5 286 -7Q279 -9 273 -12Q263 -15 254 -18Q245 -20 232 -18Q225 -19 226 -22Q226 -26 216 -28Q170 -16 134 6Q99 28 78 65Q97 76 116 75Q134 74 153 71Q159 70 166 70Q172 69 178 68Q210 65 243 68Q276 71 310 76Q332 79 355 82Q378 85 401 86Q438 88 477 88Q516 87 556 87Q600 86 644 86Q689 86 733 88Q742 101 760 102Q777 104 798 100Q818 96 836 90Q872 78 904 64Q935 50 948 16Z"],
  平: [496, 327, "M945 289Q953 270 936 262Q918 254 885 257Q878 258 870 258Q863 259 855 259Q810 263 754 267Q699 271 642 272Q586 274 537 271Q537 244 535 196Q533 149 532 105Q531 50 524 -2Q516 -54 491 -92Q472 -79 464 -48Q457 -17 456 21Q454 59 453 93Q452 139 451 183Q450 227 449 271Q393 267 326 260Q259 252 206 236Q201 234 195 232Q189 229 183 226Q174 221 165 217Q156 213 149 214Q138 215 126 225Q115 235 105 248Q95 260 87 266Q84 269 78 274Q64 286 52 300Q41 313 45 331Q63 327 86 326Q110 324 129 317Q134 323 140 323Q178 320 227 324Q276 329 324 334Q359 338 392 341Q424 344 449 344Q449 363 450 402Q450 440 450 486Q449 531 446 572Q444 612 438 634Q381 633 330 629Q280 625 240 611Q235 618 229 626Q223 633 216 641Q197 663 182 688Q167 712 175 742Q190 744 204 738Q218 733 233 727Q244 721 256 716Q269 711 283 709Q312 705 350 708Q387 712 427 718Q451 721 476 724Q500 728 524 729Q568 731 608 732Q649 733 675 737Q673 742 676 744Q678 747 682 745Q717 737 748 724Q778 711 797 686Q787 662 758 657Q728 652 696 651Q690 651 684 650Q679 650 674 650Q639 648 602 648Q564 649 530 645Q537 617 540 580Q542 543 542 504Q541 465 540 430Q538 395 536 371Q536 364 536 358Q535 351 535 347Q543 348 556 348Q570 347 587 346Q621 345 663 345Q705 345 740 351Q776 357 791 373Q806 364 829 356Q852 349 876 340Q899 331 918 319Q937 307 945 289ZM761 541Q746 512 732 480Q717 449 698 424Q680 399 651 390Q645 395 638 394Q632 393 625 391Q619 389 613 388Q607 387 602 390Q624 410 630 441Q635 472 645 510Q646 515 648 520Q650 526 652 531Q655 542 658 550Q660 559 659 561Q658 563 657 567Q652 580 648 594Q643 607 646 622Q676 623 698 604Q719 586 738 565Q744 559 750 552Q755 546 761 541ZM325 512Q327 506 329 500Q331 494 333 488Q341 464 346 440Q352 416 347 396Q342 375 319 360Q292 373 278 396Q263 420 255 448Q247 477 240 507Q234 537 223 564Q255 558 278 542Q300 526 325 512Z"],
  成: [514, 379, "M962 -21Q957 -27 958 -32Q958 -37 959 -42Q960 -45 960 -48Q961 -52 959 -57Q923 -74 893 -76Q863 -77 837 -67Q796 -51 764 -14Q732 22 706 66Q679 110 653 147Q635 127 622 107Q608 87 585 65Q575 56 562 42Q548 27 540 25Q530 22 518 24Q507 26 496 29Q485 32 476 34Q466 36 457 35Q457 35 468 46Q480 58 496 76Q512 93 526 112Q526 112 530 110Q535 109 540 112Q540 112 538 117Q537 122 540 126Q543 131 548 132Q553 132 554 133Q556 137 556 144Q555 151 557 155Q571 181 588 198Q605 215 605 234Q605 256 594 274Q583 292 570 310Q558 329 554 352Q538 336 521 328Q504 319 485 309Q478 267 472 208Q466 148 450 95Q439 58 420 29Q401 0 372 -11Q371 -12 366 -12Q360 -11 355 -11Q352 -11 351 -11Q320 -8 296 14Q271 37 254 68Q238 99 228 126Q215 96 203 64Q191 32 174 5Q158 -22 132 -39Q129 -39 122 -39Q114 -39 106 -40Q98 -42 97 -50Q86 -47 79 -40Q72 -32 67 -25Q74 -7 87 0Q100 6 108 18Q120 36 124 67Q129 98 142 122Q143 123 144 127Q145 130 146 132Q148 134 152 130Q152 132 153 135Q162 172 171 216Q180 259 184 302Q188 345 181 382Q176 413 161 438Q146 462 118 475Q123 489 129 501Q135 513 142 525Q157 527 169 528Q181 530 190 543Q223 541 257 546Q291 550 326 556Q362 563 400 568Q437 573 478 572Q482 620 470 662Q458 703 443 741Q435 763 428 784Q420 806 416 827Q438 840 456 830Q473 819 490 805Q501 794 512 786Q524 777 537 777Q558 753 560 720Q561 686 559 650Q558 634 557 618Q556 602 557 586Q566 587 576 588Q585 589 596 590Q616 592 638 594Q659 595 678 594Q705 592 726 581Q746 570 753 543Q704 530 662 529Q621 528 567 525Q569 481 579 446Q589 411 603 380Q617 349 629 316Q648 348 642 383Q637 418 619 442Q651 455 684 446Q716 436 732 410Q734 407 734 403Q735 399 735 395Q736 390 738 385Q739 380 746 378Q745 360 734 340Q722 321 710 300Q698 280 690 258Q682 236 684 212Q686 199 697 180Q708 162 722 144Q737 125 746 112Q762 91 779 76Q796 61 818 47Q823 50 828 50Q838 81 838 105Q838 129 836 158Q836 162 836 166Q835 171 835 176Q836 184 842 183Q848 182 852 191Q860 178 868 161Q876 144 876 130Q880 131 882 133Q884 135 885 137Q887 140 890 140Q906 117 916 88Q925 58 935 30Q945 1 962 -21ZM540 378Q536 410 521 447Q506 484 495 518Q437 517 372 509Q308 501 255 475Q265 469 268 452Q272 435 270 416Q269 397 262 385Q263 382 266 377Q271 372 269 367Q286 367 300 369Q315 371 328 374Q340 376 352 378Q365 381 379 381Q384 383 382 390Q381 398 386 399Q426 410 471 406Q516 401 540 378ZM382 327Q357 322 332 318Q306 314 286 306Q265 298 255 281Q253 277 252 271Q252 265 253 259Q253 253 253 248Q253 242 252 237Q250 230 248 223Q245 216 242 209Q237 196 232 182Q228 167 231 151Q245 127 267 112Q289 98 324 97Q357 116 371 156Q385 195 386 242Q388 288 382 327ZM852 601Q835 590 819 590Q803 591 788 601Q766 616 746 643Q727 670 712 698Q697 725 687 741Q723 744 752 730Q782 716 806 693Q831 670 852 647Q848 641 848 634Q849 628 850 621Q851 616 852 611Q853 606 852 601Z"],
  二: [508, 338, "M959 121Q933 100 900 103Q867 106 828 115Q808 119 786 123Q765 127 743 128Q697 130 650 132Q603 134 565 135Q465 137 364 123Q263 109 162 71Q144 90 122 109Q100 128 82 150Q64 171 56 196Q58 196 61 196Q84 196 110 194Q135 192 153 181Q217 190 294 196Q371 203 453 206Q535 210 614 210Q693 210 762 206Q770 209 776 214Q782 219 788 224Q810 217 836 210Q863 204 888 194Q914 184 933 167Q952 150 959 121ZM782 516Q780 504 758 499Q736 494 707 494Q678 493 656 491Q616 489 576 484Q535 479 507 477Q496 476 482 476Q468 477 453 477Q435 478 416 478Q396 478 378 477Q368 476 358 474Q349 473 340 472Q324 469 310 468Q297 466 288 470Q281 473 276 482Q271 491 262 505Q257 514 248 524Q240 534 236 541Q228 558 225 574Q222 591 217 605Q239 608 257 600Q275 592 292 582Q304 574 316 568Q329 561 343 559Q367 554 396 556Q424 559 454 562Q462 563 470 564Q479 565 488 566Q537 571 582 572Q628 572 662 587Q684 590 702 582Q720 574 739 563Q743 560 746 559Q747 558 750 557Q765 548 775 540Q785 531 782 516Z"],
  十: [498, 358, "M966 387Q956 378 944 374Q932 371 919 371Q911 371 902 372Q893 373 885 374Q830 379 774 382Q718 386 662 386Q637 386 607 383Q577 380 551 378Q549 353 550 310Q550 268 551 227Q551 206 552 188Q552 170 552 157Q552 119 546 75Q541 31 538 5Q537 -9 534 -29Q531 -49 523 -65Q515 -81 496 -83Q486 -71 479 -47Q472 -23 468 5Q463 33 462 59Q460 85 460 101Q460 148 462 194Q463 240 463 286Q463 329 460 371H430Q350 371 274 356Q197 342 120 320Q90 346 65 370Q40 393 31 435Q39 439 48 442Q58 444 68 444Q89 444 105 431Q194 437 282 442Q370 446 458 452Q458 485 460 518Q462 550 462 583Q462 613 460 644Q457 675 446 703Q437 728 418 748Q400 769 394 794Q407 799 419 799Q432 799 444 794Q456 789 468 783Q481 777 495 772Q509 766 526 766Q530 754 540 744Q551 734 560 724Q570 715 570 703Q570 691 564 678Q559 666 557 654Q554 631 554 608Q553 584 554 561Q554 553 554 546Q554 538 554 530Q554 513 554 496Q553 478 551 461Q565 459 580 458Q595 458 609 458Q638 458 666 459Q694 460 722 460Q735 460 747 459Q759 458 772 458Q777 458 780 465Q784 472 788 476Q819 471 855 462Q891 454 922 437Q953 420 966 387Z"],
  七: [514, 377, "M966 408Q960 393 948 392Q937 390 925 391Q921 391 918 392Q915 392 912 392Q824 390 724 388Q624 386 516 368Q509 357 505 333Q501 309 500 279Q498 249 498 220Q499 190 500 167Q504 120 530 102Q556 83 598 83Q641 83 691 91Q709 94 724 102Q739 110 751 111Q773 113 802 102Q831 92 856 75Q880 58 887 39Q841 19 787 10Q733 0 676 0Q620 1 568 10Q516 19 474 35Q443 64 434 108Q425 152 423 204Q422 237 420 272Q419 308 414 342Q368 337 330 328Q293 318 251 303Q243 300 234 296Q225 292 216 288Q199 279 184 273Q168 267 159 271Q141 279 123 296Q105 314 90 334Q74 354 64 369Q61 374 62 377Q64 380 67 383Q70 386 72 389Q75 392 75 397Q124 379 184 387Q243 395 305 408Q331 414 358 420Q384 425 409 428Q409 441 410 456Q411 470 413 486Q416 522 418 561Q419 600 406 638Q402 651 395 662Q388 674 381 685Q370 702 362 718Q354 735 355 753Q416 739 462 708Q508 677 542 631Q524 592 516 544Q507 496 502 443Q533 439 574 443Q616 447 660 452Q688 456 715 459Q742 462 766 463Q772 463 774 466Q775 470 776 474Q778 478 780 482Q781 485 785 485Q822 480 858 474Q894 469 923 454Q952 440 966 408Z"]
};

// ============================================================
// 数値・乱数・ノイズ
// ============================================================
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)); // "#rrggbb" → リニア
function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash3(i, j, k) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash3(i, j, k), hash3(i + 1, j, k), u), l(hash3(i, j + 1, k), hash3(i + 1, j + 1, k), u), v),
    l(l(hash3(i, j, k + 1), hash3(i + 1, j, k + 1), u), l(hash3(i, j + 1, k + 1), hash3(i + 1, j + 1, k + 1), u), v), w);
}
// 近い順の「粒」（毛束のかたまり）。戻り値 [粒の x, y, z, 粒ごとの乱数]
function cell3(x, y, z, size) {
  const i = Math.floor(x / size), j = Math.floor(y / size), k = Math.floor(z / size);
  let best = 1e9, out = null;
  for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const p = i + a, q = j + b, r = k + c;
    const px = (p + hash3(p, q, r)) * size, py = (q + hash3(p + 57, q, r)) * size, pz = (r + hash3(p, q + 91, r)) * size;
    const d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2;
    if (d < best) (best = d), (out = [px, py, pz, hash3(p, q, r + 33)]);
  }
  return out;
}

// ============================================================
// 距離場の部品と、等値面（Surface Nets）
// ============================================================
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
function sdEll(x, y, z, cx, cy, cz, rx, ry, rz) {
  x -= cx; y -= cy; z -= cz;
  const a = x / rx, b = y / ry, c = z / rz, k0 = Math.sqrt(a * a + b * b + c * c);
  const k1 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
}
// 太さの変わる棒。sx < 1 で左右に薄くなる
function sdCap(x, y, z, a, b, ra, rb, sx = 1) {
  const px = (x - a[0]) / sx, py = y - a[1], pz = z - a[2], bx = (b[0] - a[0]) / sx, by = b[1] - a[1], bz = b[2] - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
  return (Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h)) * Math.min(1, sx + (1 - sx) * 0.5);
}
function sdBox(x, y, z, cx, cy, cz, hx, hy, hz, r) {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}
// 三角形の薄板（厚み 2r）
function sdTri(x, y, z, a, b, c, r) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2], cbx = c[0] - b[0], cby = c[1] - b[1], cbz = c[2] - b[2], acx = a[0] - c[0], acy = a[1] - c[1], acz = a[2] - c[2];
  const pax = x - a[0], pay = y - a[1], paz = z - a[2], pbx = x - b[0], pby = y - b[1], pbz = z - b[2], pcx = x - c[0], pcy = y - c[1], pcz = z - c[2];
  const nx = bay * acz - baz * acy, ny = baz * acx - bax * acz, nz = bax * acy - bay * acx;
  const s = Math.sign((bay * nz - baz * ny) * pax + (baz * nx - bax * nz) * pay + (bax * ny - bay * nx) * paz) + Math.sign((cby * nz - cbz * ny) * pbx + (cbz * nx - cbx * nz) * pby + (cbx * ny - cby * nx) * pbz) + Math.sign((acy * nz - acz * ny) * pcx + (acz * nx - acx * nz) * pcy + (acx * ny - acy * nx) * pcz);
  if (s >= 2) return Math.abs(nx * pax + ny * pay + nz * paz) / Math.sqrt(nx * nx + ny * ny + nz * nz) - r;
  const e = (ux, uy, uz, px, py, pz) => { const t = clamp((ux * px + uy * py + uz * pz) / (ux * ux + uy * uy + uz * uz)); return (ux * t - px) ** 2 + (uy * t - py) ** 2 + (uz * t - pz) ** 2; };
  return Math.sqrt(Math.min(e(bax, bay, baz, pax, pay, paz), e(cbx, cby, cbz, pbx, pby, pbz), e(acx, acy, acz, pcx, pcy, pcz))) - r;
}
// 折れ線に沿った棒（pts: 点の列、rs: 太さの列）
function sdPath(x, y, z, pts, rs, sx = 1, k = 0) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const e = sdCap(x, y, z, pts[i], pts[i + 1], rs[i], rs[i + 1], sx);
    d = k ? smin(d, e, k) : Math.min(d, e);
  }
  return d;
}
// 断面表 [位置, 上, 下, 半幅] を滑らかに補間（単調 3 次）して引ける形にする
function loftTable(rows, n = 320) {
  const m = rows.length, cols = rows[0].length - 1, s0 = rows[0][0], s1 = rows[m - 1][0], T = [];
  for (let c = 1; c <= cols; c++) {
    const h = [], del = [], g = new Array(m).fill(0);
    for (let i = 0; i < m - 1; i++) (h[i] = rows[i + 1][0] - rows[i][0]), (del[i] = (rows[i + 1][c] - rows[i][c]) / h[i]);
    for (let i = 1; i < m - 1; i++) {
      if (del[i - 1] * del[i] <= 0) continue;
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      g[i] = (w1 + w2) / (w1 / del[i - 1] + w2 / del[i]);
    }
    g[0] = del[0]; g[m - 1] = del[m - 2];
    const a = new Float64Array(n + 1);
    for (let i = 0, k = 0; i <= n; i++) {
      const s = s0 + ((s1 - s0) * i) / n;
      while (k < m - 2 && s > rows[k + 1][0]) k++;
      const u = clamp((s - rows[k][0]) / h[k]), u2 = u * u, u3 = u2 * u;
      a[i] = (2 * u3 - 3 * u2 + 1) * rows[k][c] + (u3 - 2 * u2 + u) * h[k] * g[k] + (3 * u2 - 2 * u3) * rows[k + 1][c] + (u3 - u2) * h[k] * g[k + 1];
    }
    T.push(a);
  }
  const k = n / (s1 - s0);
  return { s0, s1, k, n, T, at(s, c) { const f = clamp((s - s0) * k, 0, n - 1e-6), i = f | 0; return mix(T[c][i], T[c][i + 1], f - i); } };
}
// 断面表の立体（楕円断面）までのおよその距離。s: 軸に沿った位置、ax: 左右、h: 上下、p: 角ばり（2 = 楕円）
function sdLoft(L, s, ax, h, p = 2) {
  let over = 0;
  if (s < L.s0) (over = L.s0 - s), (s = L.s0);
  else if (s > L.s1) (over = s - L.s1), (s = L.s1);
  const f = Math.min((s - L.s0) * L.k, L.n - 1e-6), i = f | 0, t = f - i, [A, C, W] = L.T;
  const up = A[i] + (A[i + 1] - A[i]) * t, lo = C[i] + (C[i + 1] - C[i]) * t, w = W[i] + (W[i + 1] - W[i]) * t;
  const c = (up + lo) / 2, hh = (up - lo) / 2, dup = (A[i + 1] - A[i]) * L.k, dlo = (C[i + 1] - C[i]) * L.k, dw = (W[i + 1] - W[i]) * L.k;
  const u = ax / w, v = (h - c) / hh, av = Math.abs(v);
  let q, gu, gv;
  if (p === 2) (q = Math.sqrt(u * u + v * v) + 1e-9), (gu = u / q), (gv = v / q);
  else {
    const pu = Math.pow(u, p - 1), pv = Math.pow(av, p - 1);
    q = Math.pow(pu * u + pv * av, 1 / p) + 1e-9;
    const m = Math.pow(q, 1 - p);
    (gu = pu * m), (gv = Math.sign(v) * pv * m);
  }
  const gs = (-gu * u * dw) / w + (gv * (-(dup + dlo) / 2 - v * (dup - dlo) / 2)) / hh;
  const g = Math.sqrt((gu / w) ** 2 + (gv / hh) ** 2 + gs * gs);
  const d = (q - 1) / Math.max(g, 1e-3);
  return over ? (d < 0 ? over : Math.hypot(d, over)) : d;
}
// 距離場 sdf(x,y,z) の等値面。粗い格子で表面から遠い所を飛ばす。戻り値 { P, N, I }
function surfaceNets(sdf, lo, hi, h) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz).fill(1), cell = new Int32Array(nx * ny * nz).fill(-1), sy = nx, sz = nx * ny;
  const R = 4, reach = R * h * 0.866 * 1.6, near = [];
  for (let k = 0; k < nz; k += R) for (let j = 0; j < ny; j += R) for (let i = 0; i < nx; i += R) {
    const d = sdf(lo[0] + (i + R / 2) * h, lo[1] + (j + R / 2) * h, lo[2] + (k + R / 2) * h);
    const ie = Math.min(nx, i + R), je = Math.min(ny, j + R), ke = Math.min(nz, k + R);
    if (Math.abs(d) < reach) {
      near.push(i, j, k);
      for (let c = k; c < ke; c++) for (let b = j; b < je; b++) for (let a = i; a < ie; a++) F[a + b * sy + c * sz] = sdf(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
    } else if (d < 0) for (let c = k; c < ke; c++) for (let b = j; b < je; b++) for (let a = i; a < ie; a++) F[a + b * sy + c * sz] = -1;
  }
  const P = [], N = [], I = [], v = new Float32Array(8);
  const E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  for (let n = 0; n < near.length; n += 3) {
    const ie = Math.min(nx - 1, near[n] + R), je = Math.min(ny - 1, near[n + 1] + R), ke = Math.min(nz - 1, near[n + 2] + R);
    for (let k = near[n + 2]; k < ke; k++) for (let j = near[n + 1]; j < je; j++) for (let i = near[n]; i < ie; i++) {
      const o = i + j * sy + k * sz;
      let mask = 0;
      for (let c = 0; c < 8; c++) if ((v[c] = F[o + (c & 1) + ((c >> 1) & 1) * sy + ((c >> 2) & 1) * sz]) < 0) mask |= 1 << c;
      if (mask === 0 || mask === 255) continue;
      let ax = 0, ay = 0, az = 0, m = 0;
      for (let e = 0; e < 24; e += 2) {
        const a = E[e], b = E[e + 1];
        if (v[a] < 0 === v[b] < 0) continue;
        const t = v[a] / (v[a] - v[b]);
        ax += (a & 1) + ((b & 1) - (a & 1)) * t;
        ay += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
        az += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
        m++;
      }
      let px = lo[0] + (i + ax / m) * h, py = lo[1] + (j + ay / m) * h, pz = lo[2] + (k + az / m) * h;
      const e = h * 0.4, d = sdf(px, py, pz);
      let gx = (sdf(px + e, py, pz) - d) / e, gy = (sdf(px, py + e, pz) - d) / e, gz = (sdf(px, py, pz + e) - d) / e;
      const g2 = gx * gx + gy * gy + gz * gz || 1, st = clamp(d / g2, -h * 0.6, h * 0.6), gl = Math.sqrt(g2);
      px -= gx * st; py -= gy * st; pz -= gz * st;
      cell[o] = P.length / 3;
      P.push(px, py, pz);
      N.push(gx / gl, gy / gl, gz / gl);
    }
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) I.push(a, c, b, a, d, c);
    else I.push(a, b, c, a, c, d);
  };
  for (let n = 0; n < near.length; n += 3) {
    const ie = Math.min(nx - 1, near[n] + R), je = Math.min(ny - 1, near[n + 1] + R), ke = Math.min(nz - 1, near[n + 2] + R);
    for (let k = Math.max(1, near[n + 2]); k < ke; k++) for (let j = Math.max(1, near[n + 1]); j < je; j++) for (let i = Math.max(1, near[n]); i < ie; i++) {
      const o = i + j * sy + k * sz, s = F[o] < 0;
      if (s !== F[o + 1] < 0) quad(cell[o - sy - sz], cell[o - sz], cell[o], cell[o - sy], s);
      if (s !== F[o + sy] < 0) quad(cell[o - 1 - sz], cell[o - sz], cell[o], cell[o - 1], !s);
      if (s !== F[o + sz] < 0) quad(cell[o - 1 - sy], cell[o - sy], cell[o], cell[o - 1], s);
    }
  }
  return { P: Float32Array.from(P), N: Float32Array.from(N), I: Uint32Array.from(I) };
}
const mirrorX = (g) => { // 左右反転した写し
  const P = g.P.slice(), N = g.N.slice(), I = g.I.slice();
  for (let i = 0; i < P.length; i += 3) (P[i] = -P[i]), (N[i] = -N[i]);
  for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
  return { P, N, I };
};
// 複数の形をひとつの頂点データにまとめる（C・UV・BI・BW があれば一緒に）
function joinGeo(list) {
  const out = {};
  let nv = 0, ni = 0;
  for (const g of list) (nv += g.P.length / 3), (ni += g.I.length);
  for (const [key, w] of [["P", 3], ["N", 3], ["C", 4], ["UV", 2], ["BI", 4], ["BW", 4]]) {
    if (!list[0][key]) continue;
    const a = (out[key] = new Float32Array(nv * w));
    let o = 0;
    for (const g of list) a.set(g[key], o), (o += g[key].length);
  }
  const I = (out.I = new Uint32Array(ni));
  let o = 0, b = 0;
  for (const g of list) {
    for (let i = 0; i < g.I.length; i++) I[o + i] = g.I[i] + b;
    (o += g.I.length), (b += g.P.length / 3);
  }
  return out;
}
// 面積に比例して表面の点を選ぶ道具。pick(rnd) → { i: 三角形の先頭, a, b, c: 重み }
function surfaceSampler(g) {
  const { P, I } = g, n = I.length / 3, cum = new Float64Array(n);
  let total = 0;
  for (let t = 0; t < n; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    total += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    cum[t] = total;
  }
  const out = { p: [0, 0, 0], n: [0, 0, 0] };
  return {
    area: total,
    pick(rnd) {
      const r = rnd() * total;
      let lo = 0, hi = n - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
      let u = rnd(), v = rnd();
      if (u + v > 1) (u = 1 - u), (v = 1 - v);
      const w = 1 - u - v, a = I[lo * 3] * 3, b = I[lo * 3 + 1] * 3, c = I[lo * 3 + 2] * 3;
      for (let k = 0; k < 3; k++) (out.p[k] = P[a + k] * w + P[b + k] * u + P[c + k] * v), (out.n[k] = g.N[a + k] * w + g.N[b + k] * u + g.N[c + k] * v);
      const l = Math.hypot(out.n[0], out.n[1], out.n[2]) || 1;
      (out.n[0] /= l), (out.n[1] /= l), (out.n[2] /= l);
      return out;
    },
  };
}
// ============================================================
// 羊の寸法（単位 m。+Z が頭、+X が右、体の中心の真下の地面が原点）。
// 三面図の輪郭と骨格図の関節位置を 1px = 1.36mm で読み取り、き甲（毛の上面）を 0.72m に合わせた値。
// ============================================================
const REST = {
  // 頸椎の関節（C7 の付け根 → 後頭）。立ち姿では S 字
  neck: [[0, 0.558, 0.255], [0, 0.573, 0.2805], [0, 0.596, 0.302], [0, 0.625, 0.317], [0, 0.658, 0.3235], [0, 0.692, 0.325], [0, 0.727, 0.331], [0, 0.752, 0.349]],
  jaw: [0, 0.772, 0.366],
  ear: [0.06, 0.8, 0.374],
  eye: [0.0488, 0.7862, 0.4226], // 眼球の中心
  tail: [[0, 0.6215, -0.347], [0, 0.602, -0.378], [0, 0.57, -0.3955], [0, 0.533, -0.401], [0, 0.495, -0.402], [0, 0.457, -0.4], [0, 0.42, -0.396]],
  // 前肢：肩甲骨の回転中心、肩、肘、手根（前膝）、球節、蹄の関節、蹄の先
  front: [[0.064, 0.63, 0.152], [0.092, 0.487, 0.24], [0.083, 0.372, 0.172], [0.067, 0.214, 0.2185], [0.063, 0.08, 0.2205], [0.063, 0.036, 0.246], [0.063, 0, 0.286]],
  // 後肢：股、膝、飛節、球節、蹄の関節、蹄の先
  hind: [[0.072, 0.548, -0.318], [0.09, 0.408, -0.262], [0.081, 0.236, -0.366], [0.08, 0.08, -0.37], [0.08, 0.036, -0.35], [0.08, 0, -0.31]],
};
const BONES = ["chest", "loin", "pelvis", "c7", "c6", "c5", "c4", "c3", "c2", "c1", "head", "jaw", "earL", "earR", "lidL", "lidR", "eyeL", "eyeR",
  "t0", "t1", "t2", "t3", "t4", "t5",
  ...["LF", "RF"].flatMap((n) => ["scapula", "humerus", "radius", "cannon", "pastern", "hoof"].map((b) => n + b)),
  ...["LH", "RH"].flatMap((n) => ["femur", "tibia", "cannon", "pastern", "hoof"].map((b) => n + b))];
const BONE = Object.fromEntries(BONES.map((n, i) => [n, i]));

// ---- 羊毛の外形（毛束の先まで含む輪郭）。[z, 上端, 下端, 半幅] ----
const TRUNK = loftTable([
  [-0.432, 0.585, 0.475, 0.032], [-0.415, 0.635, 0.42, 0.08], [-0.385, 0.672, 0.385, 0.125], [-0.345, 0.7, 0.358, 0.16],
  [-0.29, 0.719, 0.339, 0.182], [-0.22, 0.722, 0.325, 0.193], [-0.14, 0.711, 0.312, 0.199], [-0.05, 0.7, 0.302, 0.201],
  [0.03, 0.697, 0.303, 0.198], [0.1, 0.709, 0.313, 0.189], [0.16, 0.722, 0.32, 0.176], [0.22, 0.722, 0.329, 0.16],
  [0.28, 0.7, 0.338, 0.143], [0.33, 0.655, 0.351, 0.122], [0.37, 0.59, 0.376, 0.093], [0.395, 0.52, 0.415, 0.052],
]);
// 首：胸の中 (y .50, z .20) から後頭へ向かう軸に沿った断面。[軸の位置, 喉側, うなじ側, 半幅]
const NECK = loftTable([
  [-0.02, 0.19, -0.15, 0.15], [0.05, 0.195, -0.155, 0.15], [0.12, 0.17, -0.15, 0.143], [0.17, 0.157, -0.138, 0.132], [0.21, 0.143, -0.124, 0.121],
  [0.25, 0.127, -0.121, 0.112], [0.295, 0.108, -0.1145, 0.102], [0.34, 0.084, -0.1045, 0.09], [0.385, 0.05, -0.073, 0.062],
]);
const neckS = (y, z) => (y - 0.5) * 0.83 + (z - 0.2) * 0.558;
const neckV = (y, z) => (z - 0.2) * 0.83 - (y - 0.5) * 0.558;
const TAIL_WOOL = [[0, 0.655, -0.367], [0, 0.6, -0.394], [0, 0.53, -0.411], [0, 0.465, -0.413], [0, 0.42, -0.408]], TAIL_R = [0.048, 0.05, 0.048, 0.041, 0.025];
const tailWoolSDF = (x, y, z) => sdPath(x, y, z, TAIL_WOOL, TAIL_R);
const tailGroove = (ax, y, z) => sdPath(ax, y, z, [[0.072, 0.6, -0.425], [0.071, 0.53, -0.424], [0.062, 0.455, -0.42], [0.03, 0.385, -0.42], [0, 0.365, -0.42]], [0.008, 0.022, 0.026, 0.026, 0.024]); // 尾の両脇から下の谷
function trunkWoolSDF(x, y, z) {
  const ax = Math.abs(x);
  let d = sdLoft(TRUNK, z, ax, y);
  if (z > 0.02) d = smin(d, sdLoft(NECK, neckS(y, z), ax, neckV(y, z)), 0.05);
  if (z > 0.2 && y > 0.58) {
    d = smin(d, sdEll(ax, y, z, 0, 0.802, 0.391, 0.074, 0.068, 0.09), 0.022); // 頭頂の毛
    d = smin(d, sdCap(ax, y, z, [0.058, 0.755, 0.352], [0.03, 0.668, 0.404], 0.034, 0.037), 0.03); // 頬の後ろ〜のどの毛
    d = smax(d, -sdCap(ax, y, z, [0.084, 0.797, 0.417], [0.092, 0.785, 0.386], 0.029, 0.02), 0.01); // 耳の付け根と、こめかみは短い毛
  }
  if (z < -0.05) d = smin(d, sdCap(ax, y, z, [0.097, 0.5, -0.292], [0.0875, 0.322, -0.315], 0.108, 0.07), 0.045); // 腿
  if (z < -0.33) d = smax(d, -tailGroove(ax, y, z), 0.014);
  if (z > 0 && y < 0.65) d = smin(d, sdCap(ax, y, z, [0.093, 0.47, 0.21], [0.08, 0.356, 0.207], 0.086, 0.064, 0.85), 0.04); // 上腕〜前腕の上
  return d;
}
const WOOL_T = 0.023; // 毛束の層の厚み。下地はこの分だけ内側
function fleeceSDF(x, y, z) {
  let d = trunkWoolSDF(x, y, z);
  if (z < -0.28) d = smin(d, tailWoolSDF(x, y, z), 0.022);
  return d + WOOL_T;
}

// ---- 顔（皮膚）。後頭 (y .775, z .36) から鼻先へ 21° 下がる軸に沿った断面。[軸の位置, 上, 下, 半幅] ----
const FACE = loftTable([
  [-0.035, 0.03, -0.055, 0.04], [0, 0.062, -0.075, 0.058], [0.03, 0.073, -0.081, 0.0615], [0.0565, 0.0752, -0.0805, 0.0585], [0.0925, 0.0672, -0.0785, 0.0492],
  [0.118, 0.0572, -0.073, 0.0438], [0.145, 0.0428, -0.0605, 0.0385], [0.17, 0.03, -0.052, 0.036], [0.19, 0.0195, -0.0472, 0.0335], [0.2035, 0.0098, -0.037, 0.0285], [0.2115, 0, -0.022, 0.017],
]);
const faceS = (y, z) => (z - 0.36) * 0.932 - (y - 0.775) * 0.362;
const faceH = (y, z) => (z - 0.36) * 0.362 + (y - 0.775) * 0.932;
const facePt = (s, h) => [0.775 - s * 0.362 + h * 0.932, 0.36 + s * 0.932 + h * 0.362]; // → [y, z]
const mouthY = (z, ax = 0.02) => 0.6805 + 0.0095 * ease(0.525, 0.492, z) - 0.0022 * ease(0.014, 0.002, ax) * ease(0.535, 0.55, z); // 口の線。中央が少し下がり、口角へ上がる
function faceBaseSDF(x, y, z) { // 目のくぼみ・鼻孔・口を彫る前の顔
  const ax = Math.abs(x);
  let d = sdLoft(FACE, faceS(y, z), ax, faceH(y, z), 2.5);
  d = smin(d, sdEll(ax, y, z, 0.046, 0.793, 0.4185, 0.0162, 0.0168, 0.0212), 0.012); // 眼窩の縁
  d = smin(d, sdEll(ax, y, z, 0.05, 0.776, 0.402, 0.0145, 0.0135, 0.0215), 0.014); // 頬骨
  d = smin(d, sdEll(ax, y, z, 0.0345, 0.724, 0.401, 0.0215, 0.04, 0.034), 0.018); // 咬筋
  d = smin(d, sdCap(ax, y, z, [0.048, 0.7655, 0.434], [0.036, 0.7385, 0.48], 0.0082, 0.0052), 0.011); // 顔面稜（目の下から口角へ）
  d = smax(d, -sdEll(ax, y, z, 0.0815, 0.733, 0.462, 0.0375, 0.026, 0.04), 0.014); // 頬のくぼみ（咬筋の前、稜の下）
  d = smax(d, -sdEll(ax, y, z, 0.066, 0.776, 0.478, 0.0275, 0.024, 0.036), 0.014); // 目の前のくぼみ（鼻筋の脇）
  if (z > 0.48) {
    d = smin(d, sdEll(ax, y, z, 0.0165, 0.7095, 0.5405, 0.0125, 0.0105, 0.013), 0.008); // 鼻翼
    d = smin(d, sdEll(ax, y, z, 0.0135, 0.6905, 0.5385, 0.0175, 0.0095, 0.0165), 0.008); // 上唇
    d = smin(d, sdEll(ax, y, z, 0, 0.6715, 0.5265, 0.0205, 0.0112, 0.0215), 0.009); // 下唇〜おとがい
  }
  return d;
}
// 顔の表面から depth だけ内側の点（p の近くの表面へ寄せる）
function onFace(p, depth) {
  const q = p.slice(), e = 0.0005;
  for (let i = 0; i < 12; i++) {
    const d = faceBaseSDF(q[0], q[1], q[2]), g = unit([faceBaseSDF(q[0] + e, q[1], q[2]) - d, faceBaseSDF(q[0], q[1] + e, q[2]) - d, faceBaseSDF(q[0], q[1], q[2] + e) - d]);
    for (let k = 0; k < 3; k++) q[k] -= g[k] * (d + depth) * 0.9;
  }
  return q;
}
const NOSTRIL = [[0.0222, 0.7115, 0.5395], [0.0218, 0.7075, 0.545], [0.0168, 0.7025, 0.5525], [0.0105, 0.697, 0.5565], [0.0048, 0.6925, 0.557]].map((p) => onFace(p, 0.0011)); // 鼻孔（コンマ形。外上から内下へ）
const NOSTRIL_R = [0.0009, 0.0021, 0.0026, 0.0018, 0.001];
const TEAR = [[0.0512, 0.7838, 0.4385], [0.0505, 0.7765, 0.4455], [0.0475, 0.7685, 0.4528], [0.0455, 0.762, 0.4585]].map((p) => onFace(p, 0.0005)); // 涙窩（目頭から前下がりの溝）
const TEAR_R = [0.0022, 0.0025, 0.0021, 0.001];
const nostrilD = (ax, y, z) => sdPath(ax, y, z, NOSTRIL, NOSTRIL_R);
function faceSDF(x, y, z) {
  const ax = Math.abs(x);
  let d = faceBaseSDF(x, y, z);
  const E = REST.eye, r = Math.hypot(ax - E[0], y - E[1], z - E[2]);
  if (r < 0.04) {
    d = smax(d, 0.0157 - r, 0.003); // 眼球の入るくぼみ
    d = smax(d, -sdPath(ax, y, z, TEAR, TEAR_R), 0.0028); // 目頭から下がる溝（涙窩）
  }
  if (z > 0.48) {
    d = smax(d, -nostrilD(ax, y, z), 0.0022); // 鼻孔
    d = smax(d, -sdCap(ax, y, z, [0, 0.701, 0.5575], [0, 0.683, 0.5545], 0.0018, 0.0014), 0.002); // 人中
    if (z > 0.494) d = smax(d, -Math.max(Math.abs(y - mouthY(z, ax)) - 0.0011, -0.0055 - d), 0.0022); // 口の合わせ目
  }
  return d;
}

// ---- 脚の皮膚（右脚）。骨の太さ・腱・関節のふくらみ・二つに分かれる指 ----
function foreLegSDF(x, y, z) {
  const [, , E, C, F, P] = REST.front;
  let d = sdCap(x, y, z, [E[0] - 0.002, E[1], E[2] + 0.02], [0.0675, 0.236, 0.2135], 0.049, 0.0265, 0.7);
  d = smin(d, sdEll(x, y, z, C[0], C[1], C[2] + 0.001, 0.0235, 0.029, 0.0255), 0.014);
  d = smin(d, sdEll(x, y, z, 0.07, 0.224, 0.196, 0.0095, 0.014, 0.0105), 0.01); // 副手根骨
  d = smin(d, sdCap(x, y, z, [0.0665, 0.2, 0.2195], [0.0632, 0.095, 0.2205], 0.0182, 0.0172, 0.76), 0.012);
  d = smin(d, sdCap(x, y, z, [0.0665, 0.2, 0.204], [0.063, 0.095, 0.2045], 0.0088, 0.0098), 0.006); // 屈腱
  return legEnd(x, y, z, d, F, P);
}
function hindLegSDF(x, y, z) {
  const [, S, H, F, P] = REST.hind;
  let d = sdCap(x, y, z, [S[0], S[1], S[2] - 0.012], [0.0825, 0.264, -0.349], 0.047, 0.0245, 0.85);
  d = smin(d, sdCap(x, y, z, [0.087, 0.36, -0.335], [0.0815, 0.268, -0.388], 0.022, 0.0112), 0.02); // アキレス腱
  d = smin(d, sdEll(x, y, z, H[0], H[1] + 0.004, H[2] + 0.002, 0.026, 0.032, 0.026), 0.014);
  d = smin(d, sdCap(x, y, z, [0.0815, 0.266, -0.388], [0.0805, 0.222, -0.383], 0.0122, 0.0105), 0.01); // 踵骨
  d = smin(d, sdCap(x, y, z, [0.0805, 0.222, -0.3665], [0.08, 0.095, -0.3695], 0.0192, 0.0172, 0.8), 0.012);
  d = smin(d, sdCap(x, y, z, [0.0805, 0.222, -0.3835], [0.08, 0.095, -0.386], 0.0092, 0.0098), 0.006);
  return legEnd(x, y, z, d, F, P);
}
function legEnd(x, y, z, d, F, P) { // 球節から先
  d = smin(d, sdEll(x, y, z, F[0], F[1] + 0.002, F[2], 0.0186, 0.021, 0.0228), 0.012);
  d = smin(d, sdEll(x, y, z, F[0], F[1] + 0.002, F[2] - 0.0165, 0.0165, 0.0155, 0.0105), 0.008);
  const ax = Math.abs(x - F[0]);
  return smin(d, sdCap(ax, y, z, [0.0072, F[1] - 0.004, F[2] + 0.002], [0.0124, P[1] - 0.004, P[2] - 0.003], 0.0138, 0.0148), 0.006);
}
// 蹄（ひとつの脚に左右 2 つ）。原点は蹄の関節の真下の地面、+z がつま先
const HOOF_K = 1.1; // 蹄の大きさ
function hoofSDF(x, y, z) {
  (x /= HOOF_K), (y /= HOOF_K), (z = (z - 0.004) / HOOF_K);
  const ax = Math.abs(x) - 0.0016 - 0.0014 * ease(0, 0.04, z), t = clamp((z + 0.03) / 0.072);
  const w = 0.0258 * Math.pow(Math.sin(Math.PI * (0.16 + 0.62 * t)), 0.75) * (1 - ease(0.8, 1.06, t) * 0.5); // 外側の壁までの幅
  let d = (ax - w + 0.3 * y + 0.0022 * ease(0.012, 0, y)) * 0.94;
  d = smax(d, -ax, 0.0035); // 指の間
  d = smax(d, (z - 0.0405 + 0.82 * y + 0.16 * ax) * 0.76, 0.0075); // 前壁
  d = smax(d, -z - 0.031 - 0.1 * y, 0.01); // かかと
  d = smax(d, (y - 0.0335 - 0.42 * Math.min(0, z - 0.004) + 0.25 * Math.max(0, z - 0.004) + 0.12 * ax) * 0.9, 0.0045); // 蹄冠
  return smax(d, -y + 0.0006, 0.0015) * HOOF_K; // 接地面
}

// ============================================================
// 骨の重み（表面の点 → どの骨に付いて動くか）
// ============================================================
// 首の位置：0 = C7 … 7 = 頭。胸との境は、き甲から胸の前へ下がる斜めの面
const neckU = (y, z) => {
  // き甲の毛は、後頭部を下げた時に一か所だけ伸びないよう広い範囲で首に追従させる
  const q = 0.6 * y + 0.8 * z;
  const start = 0.572 - 0.042 * ease(0.54,0.71,y);
  return 7 * (q - start) / (0.737 - start);
};
const W_TMP = new Float32Array(BONES.length);
// 体（羊毛の下地と毛束）の重み。大きい順に 4 つを bi / bw へ書く
function bodyWeights(x, y, z, bi, bw, o) {
  W_TMP.fill(0);
  const ax = Math.abs(x), side = x < 0 ? "L" : "R";
  // 体幹：胸 → 腰 → 骨盤
  const a = ease(-0.13, 0.07, z), b = ease(-0.27, -0.09, z);
  let chest = a, loin = b * (1 - a), pelvis = 1 - b;
  // 首と頭
  const u = neckU(y, z);
  if (z > 0.05 && u > -1.55) {
    // 頸椎の付け根で、胸から首への移行を背側だけ広げる。
    const withers = ease(0.51, 0.675, y);
    const f = clamp(u + 0.5, withers, 8), i = Math.floor(f), t = f - i;
    const ids = [BONE.chest, BONE.c7, BONE.c6, BONE.c5, BONE.c4, BONE.c3, BONE.c2, BONE.c1, BONE.head];
    const k = ease(-1 - 0.55 * withers, 0.6 + 1.65 * withers, u);
    W_TMP[ids[i]] += k * (1 - t);
    if (i < 8) W_TMP[ids[i + 1]] += k * t;
    (chest *= 1 - k), (loin *= 1 - k), (pelvis *= 1 - k);
  }
  // 尾
  if (z < -0.33) {
    const tw = ease(-0.004, 0.02, trunkWoolSDF(x, y, z) - tailWoolSDF(x, y, z)) * ease(0.66, 0.61, y);
    if (tw > 0) {
      const f = clamp((0.622 - y) / 0.036, 0, 5), i = Math.floor(f), t = f - i;
      W_TMP[BONE.t0 + i] += tw * (1 - t);
      if (i < 5) W_TMP[BONE.t0 + i + 1] += tw * t;
      pelvis *= 1 - tw;
    }
  }
  (W_TMP[BONE.chest] += chest), (W_TMP[BONE.loin] += loin), (W_TMP[BONE.pelvis] += pelvis);
  // 後肢：腿は大腿骨、その下は脛骨に付く
  const h = ease(0.56, 0.36, y) * ease(-0.17, -0.28, z) * ease(0.005, 0.05, ax) * ease(-0.43, -0.39, z);
  if (h > 0) {
    for (let i = 0; i < W_TMP.length; i++) W_TMP[i] *= 1 - h;
    const t = ease(0.43, 0.32, y);
    W_TMP[BONE[side + "Hfemur"]] += h * (1 - t);
    W_TMP[BONE[side + "Htibia"]] += h * t;
  }
  // 前肢：肩は肩甲骨と上腕骨、その下は橈骨に付く
  const fz = ease(0.09, 0.17, z) * ease(0.36, 0.29, z) * ease(0.02, 0.06, ax);
  const f1 = fz * ease(0.7, 0.6, y) * ease(0.44, 0.52, y) * 0.55, f2 = fz * ease(0.52, 0.36, y);
  const f = Math.max(f1, f2);
  if (f > 0) {
    for (let i = 0; i < W_TMP.length; i++) W_TMP[i] *= 1 - f;
    const t = ease(0.4, 0.33, y), s = ease(0.42, 0.52, y);
    W_TMP[BONE[side + "Fscapula"]] += f * s;
    W_TMP[BONE[side + "Fhumerus"]] += f * (1 - s) * (1 - t);
    W_TMP[BONE[side + "Fradius"]] += f * (1 - s) * t;
  }
  topWeights(bi, bw, o);
}
function topWeights(bi, bw, o) {
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    let m = 0, w = 0;
    for (let i = 0; i < W_TMP.length; i++) if (W_TMP[i] > w) (w = W_TMP[i]), (m = i);
    (bi[o + k] = m), (bw[o + k] = w), (sum += w), (W_TMP[m] = 0);
  }
  for (let k = 0; k < 4; k++) bw[o + k] /= sum || 1;
}
// 脚の皮膚の重み（関節の前後で隣り合う骨をなめらかに混ぜる）
function legWeights(front, side, x, y, z, bi, bw, o) {
  const n = side + (front ? "F" : "H"), ids = (front ? ["humerus", "radius", "cannon", "pastern", "hoof"] : ["femur", "tibia", "cannon", "pastern", "hoof"]).map((b) => BONE[n + b]);
  const R = front ? REST.front.slice(1) : REST.hind;
  let up;
  if (front) up = ease(R[2][1] - 0.02, R[2][1] + 0.022, y);
  else up = ease(-0.022, 0.02, (y - R[2][1]) * 0.96 + (z - R[2][2]) * 0.28 - 1.1 * Math.max(0, -0.373 - z)); // 踵骨は中足骨と一緒に動く
  const top = ease(R[1][1] - 0.035, R[1][1] + 0.03, y), fet = ease(R[3][1] + 0.015, R[3][1] - 0.016, y), cor = ease(0.045, 0.03, y);
  W_TMP.fill(0);
  W_TMP[ids[0]] = up * top;
  W_TMP[ids[1]] = up * (1 - top);
  W_TMP[ids[2]] = (1 - up) * (1 - fet);
  W_TMP[ids[3]] = (1 - up) * fet * (1 - cor);
  W_TMP[ids[4]] = (1 - up) * fet * cor;
  topWeights(bi, bw, o);
}

// 骨の表面積や羊毛の密度を隣り合う格子点へ配分し、同じ重みで法線方向の密度を読む。
function voxelDensity(grid, nx, ny, x, y, z, area) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const u = x - ix, v = y - iy, w = z - iz;
  let sum = 0;
  for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) {
    const i = ix + nx * (iy + b + ny * (iz + c));
    const k = (b ? v : 1 - v) * (c ? w : 1 - w);
    if (area) {
      grid[i] += area * k * (1 - u);
      grid[i + 1] += area * k * u;
    } else sum += k * ((1 - u) * grid[i] + u * grid[i + 1]);
  }
  return sum;
}

// ============================================================
// 羊毛の繊維。丸い房の外周に沿って繰り返す凹凸と、房の表面を離れて
// 細いループを描く遊び毛を作る。横が外周、縦が毛の流れ。
// ============================================================
function fleeceMaps() {
  const W = 256, H = 512, rng = makeRandom(93);
  const h = new Float32Array(W*H), rgb = new Uint8Array(W*H*4), nrm = new Uint8Array(W*H*4);
  const thread = (u,v,nu,nv,seed) => {
    const x = (u - Math.floor(u))*nu, y = (v - Math.floor(v))*nv;
    const a = Math.floor(x), b = Math.floor(y), s = ease(0,1,x-a), t = ease(0,1,y-b);
    const p = (a+1)%nu, q = (b+1)%nv;
    return mix(mix(hash3(a,b,seed),hash3(p,b,seed),s),mix(hash3(a,q,seed),hash3(p,q,seed),s),t) - 0.5;
  };
  for (let j=0; j<H; j++) for (let i=0; i<W; i++) {
    const u = i/W, v = j/H, w = u + 0.11*thread(u,v,4,8,11) + 0.039*thread(u,v,10,29,13);
    const a = w + 0.009 * Math.sin(v*TAU*24+5*Math.sin(w*TAU*7)) + 0.016*thread(u,v,20,56,3);
    h[j*W+i] = 0.90*thread(w,v,8,5,5) + 0.57*thread(a,v,23,13,7) + 0.36*thread(a,v,53,27,19)
      + 0.29*thread(a,v,106,55,31) + 0.17*(rng()-0.5);
  }
  for (let j=0; j<H; j++) for (let i=0; i<W; i++) {
    const idx = j*W+i, o = idx*4, z = clamp(0.88 + h[idx]*0.67,0.49,1);
    const nx = h[j*W+(i+W-1)%W]-h[j*W+(i+1)%W], ny = h[((j+H-1)%H)*W+i]-h[((j+1)%H)*W+i];
    const k = 127/Math.hypot(nx,ny,0.6);
    nrm.set([128+k*nx,128+k*ny,128+k*0.6,255],o);
    rgb.set([255*z,255*z**1.08,255*z**1.24,255],o);
  }
  // 4 種類の縮れ。中心付近の細い束が途中でほぐれ、違う長さで先端を巻き込む。
  const fibers = new Uint8Array(W*H*4);
  for (let i=0; i<W*H; i++) fibers.set([231,228,222,0],i*4);
  for (let tile=0;tile<4;tile++) {
    for (let k=0;k<(tile===3 ? 16 : 35);k++) {
      const tuft=k%9, base=(tuft-4)*8+5*(rng()-0.5), phi=1.74*tuft+tile+0.6*rng();
      const loose = tile===3 || k>23, amp=(loose ? 6 : 1)+3*rng(), rev = (tuft%2?1:-1);
      const gain = 0.68+0.32*rng(), length = 185 + 38*rng()+13*Math.sin(tuft*2.4);
      for(let i=0;i<436;i++) {
        const t=i/435, turn=rev*5.2*ease(0.77,1,t), b=t*TAU*(3.6+0.24*tuft)+phi;
        const crimp=TAU*t*9 + 0.37*Math.sin(t*22+phi)+phi;
        const x = 64 + base * (1.0-0.23*t) + 7 * Math.sin(t*15+tile) + 6*Math.sin(b) + amp*Math.sin(crimp) + 8*Math.sin(turn);
        const y = 3 + length*t - 15*ease(0.81,1,t) + 9*(1-Math.cos(turn)) + 4*Math.cos(b) + amp*0.68*Math.cos(crimp);
        if(x<2 || x>=126 || y<1 || y>=254) continue;
        const ox=(tile%2)*128, oy=(tile>>1)*256;
        for(let a=x|0;a<=x+1;a++) for(let d=y|0;d<=y+1;d++) {
          const o = 4*((d+oy)*W+a+ox);
          const w=clamp((loose ? 1.14 : 1.24)-Math.hypot(a-x,d-y))*ease(1,0.95,t);
          if(w*255>fibers[o+3]) fibers.set([255*gain,252*gain,244*gain,255*w],o);
        }
      }
    }
  }
  return {W,H,rgb,nrm,fibers};
}

// ============================================================
// 羊毛の生え方：場所ごとの長さ・幅・流れ・縮れ・色
// ============================================================
const WOOL_CLEAN = lin("#eee9de"), WOOL_TAN = lin("#dfd3bc"), WOOL_DIRT = lin("#bea985"), WOOL_WHITE = lin("#f3efe6");
// あごの下は、頭を下げると首の内側が大きく伸びる。胸と頬に向かって密度を徐々に戻す。
const throatMask = (y,z) => ease(0.30,0.38,z) * ease(0.78,0.712,y) * ease(0.54,0.628,y);
function woolField(p, n, out) {
  const [x, y, z] = p, ax = Math.abs(x), sx = Math.sign(x) || 1, u = neckU(y, z);
  const crown = ease(5.6, 7.2, u) * ease(0.68, 0.74, y), neck = ease(-0.6, 1.6, u) * (1 - crown), belly = ease(-0.45, -0.9, n[1]) * ease(0.42, 0.34, y);
  const tail = z < -0.34 ? ease(-0.004, 0.012, trunkWoolSDF(x, y, z) - tailWoolSDF(x, y, z)) : 0;
  const top = ease(0.55, 0.95, n[1]) * (1 - crown), leg = ease(0.42, 0.34, y) * (1 - belly);
  // 長さと幅
  let len = 0.06 - 0.016 * top;
  len = mix(len, 0.05, neck);
  len = mix(len, 0.031, crown);
  len = mix(len, 0.036, belly);
  len = mix(len, 0.038, leg);
  len = mix(len, 0.056, tail);
  // 尾の付け根は後ろへ突き出さず、短い房が尾の側面へ沿う。
  const dock = ease(-0.31,-0.41,z) * ease(0.54,0.62,y) * ease(0.09,0.03,ax);
  len *= 1-0.54*dock;
  const lock = crown * ease(0.425, 0.45, z) * ease(0.042, 0.016, ax), front = ease(0.25, 0.75, n[2]) * ease(0.12, 0.2, z) * (1 - crown); // lock：額へかかる前髪、front：のど〜胸の前
  len = mix(len, 0.044, lock);
  len *= 1 - 0.14 * front;
  const crease = z < -0.33 ? ease(0.034, 0.012, tailGroove(ax, y, z)) * ease(0.012, 0.03, tailWoolSDF(x, y, z) + WOOL_T) : 0; // crease：尾の両脇の谷
  len *= 1 - 0.42 * crease;
  // 顔との境は短く
  const face = faceBaseSDF(x, y, z), nearFace = z > 0.33 ? ease(0.03, 0.004, face) : 0;
  len = mix(len, 0.014, nearFace * 0.94 * (1 - lock));
  // 流れ（体の表面に沿う向き）
  let fx = 0, fy = -1, fz = -0.12;
  fx += sx * 0.35 * top * ease(0, 0.05, ax); fz -= 0.5 * top;
  const lean = neck * ease(0.95, 0.35, n[1]); // 首では、うなじから胸へ斜め前に垂れる
  fz = mix(fz, 0.62, lean); fy = mix(fy, -0.8, lean);
  if (tail > 0) (fx *= 1 - tail), (fz = mix(fz, -0.12, tail));
  if (crown > 0) { // 頭頂：つむじから前・左右・後ろへ
    const dx = x * 9, dz = (z - 0.385) * 11;
    fx = mix(fx, dx, crown); fz = mix(fz, dz, crown); fy = mix(fy, -0.35 - 0.6 * ease(0.8, 0.74, y), crown);
  }
  const throat = throatMask(y,z);
  out.throat = throat;
  out.nearFace = nearFace;
  out.width = 0.0156 - 0.0022 * neck - 0.0045 * crown;
  out.width *= 1 - 0.38 * nearFace;
  out.len = len * mix(1.38,0.94,Math.max(crown,top,front));
  out.height = (0.027 + 0.004 * neck - 0.009 * crown - 0.009 * leg - 0.011 * belly) * (1-0.54*nearFace);
  const collar = throat * ease(0,0.016,face);
  out.len += 0.009 * collar;
  out.height += 0.004 * collar;
  out.width *= 1 + 0.18 * throat;
  out.round = Math.max(crown,top,front*0.6);
  out.f = [fx, fy, fz];
  // 縄目：流れに沿った太いまとまり。すじの間は谷になって暗い
  const band = z + lean * (0.62 * (y - 0.6) - 0.22 * (z - 0.12)), PITCH = 0.034, w = band / PITCH + 1.5 * (noise3(x * 11 + 4, y * 6, z * 11) - 0.5) + 0.5 * (noise3(x * 31, y * 15, z * 31 + 7) - 0.5), off = w - Math.round(w);
  out.rope = 0.75 * ease(0.025,0.12,ax) * (1 - Math.max(top, crown)) * (1 - 0.6 * belly);
  out.off = off; // -0.5〜0.5：いちばん近い山からのずれ
  out.toRidge = [0, -0.62 * lean * off * PITCH, -(1 - 0.22 * lean) * off * PITCH];
  out.hang = 0.017*belly + 0.006*leg + 0.002*neck + 0.014*tail + 0.009*dock;
  out.spread = mix(0.28, 0.98, Math.max(crown, 0.8 * top));
  out.nape = ease(-1.35, 0.55, u) * ease(5.8, 4.35, u) * ease(-0.35, 0.15, n[1]); // 首の上側：うつむくと皮膚が伸びて、毛の間が開く所
  out.dense = 1 - 0.17 * top - 0.39 * crown - 0.30 * nearFace * (1 - crown) - 0.28 * out.nape; // 植える間隔：頭頂と顔のきわは密に。首の上側も、うつむくと伸びるので密に
  // 色：背と頭は日に当たって明るく、下ほど黄色みと汚れが増す
  const low = ease(0.55, 0.33, y);
  let c = mix3(WOOL_CLEAN, WOOL_WHITE, 0.45 * top + 0.5 * crown);
  c = mix3(c, WOOL_TAN, clamp(0.28 * (1 - top) * (1 - crown) + 0.45 * low + 0.6 * tail + 0.15 * neck));
  c = mix3(c, WOOL_DIRT, clamp(0.29 * belly + 0.19 * leg + 0.14 * low + 0.25 * tail * ease(0.6, 0.45, y)));
  out.c = c;
  out.light = Math.max(top, crown); // 上を向いた所は、根元まで光が入る
  // 光の届きにくい所：腹の下、脚の間、のどの下
  out.ao = (1 - 0.62 * crease) * (1 - 0.065 * low) - 0.11 * belly - 0.16 * ease(0.09, 0.02, ax) * ease(0.36, 0.3, y) - 0.135 * ease(0.15, -0.5, n[1]) * (1 - belly);
  const cleft = z < -0.32 ? ease(-0.32,-0.4,z)*ease(0.65,0.53,y)*bell(ax,0.065,0.03) : 0;
  const chin = front * ease(0.14,0.045,ax) * bell(y,0.61,0.1);
  out.ao *= (1-0.48*cleft-0.19*low-0.22*chin)*(1-0.23*ease(0.43,-0.6,n[1])*(1-top));
  return out;
}

// 丸い断面を持つ毛束。交差しても板の縁が見えないよう、一本ずつ閉じた形にする。
function growWool(g, quality) {
  const rnd = makeRandom(58), pickr = surfaceSampler(g), roots = [];
  const spacing = 0.0112 / Math.sqrt(quality);
  // 間隔を空けた乱点（近すぎる点は捨てる）
  const cellSize = spacing, grid = new Map(), F = {}, key = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791;
  const tries = Math.round((pickr.area / (spacing * spacing)) * 5);
  // 補う房は別の乱数列で最後に加え、顔や胴体の毛並みを保つ。
  const fill = makeRandom(136);
  for (let t = 0; t < tries * 3; t++) {
    const extra = t >= tries;
    const s = pickr.pick(extra ? fill : rnd), [x, y, z] = s.p;
    if (extra && !throatMask(y,z)) continue;
    if (z > 0.3 && (faceBaseSDF(x, y, z) < -0.0025 || (Math.abs(x) > 0.036 && Math.hypot(y - REST.ear[1], z - REST.ear[2] - 0.004 + 0.2 * (Math.abs(x) - REST.ear[0])) < 0.025))) continue; // 顔の皮膚の内側と耳の中には生やさない
    woolField(s.p, s.n, F);
    const r = spacing * F.dense * (extra ? 1 - 0.50 * F.throat : 1);
    const i = Math.floor(x / cellSize), j = Math.floor(y / cellSize), k = Math.floor(z / cellSize);
    let ok = true;
    for (let c = -1; ok && c <= 1; c++) for (let b = -1; ok && b <= 1; b++) for (let a = -1; ok && a <= 1; a++) {
      const list = grid.get(key(i + a, j + b, k + c));
      if (list) for (const q of list) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < r * r) { ok = false; break; }
    }
    if (!ok) continue;
    const id = key(i, j, k), e = [x, y, z, s.n[0], s.n[1], s.n[2]];
    if (grid.has(id)) grid.get(id).push(e);
    else grid.set(id, [e]);
    roots.push(e);
  }
  const count = roots.length, seg = quality < 0.7 ? 8 : 11, sides = 5, cols = sides+1;
  const tufts = 3;
  const data = (v,tri) => ({
    P:new Float32Array(v*3), N:new Float32Array(v*3), C:new Float32Array(v*4),
    UV:new Float32Array(v*2), BI:new Float32Array(v*4), BW:new Float32Array(v*4),
    I:new Uint32Array(tri*3)
  });
  const tube=data(count*(seg+1)*cols, count*(2*seg-1)*sides);
  const fringe=data(count*tufts*(seg+1)*2, count*seg*tufts*2);
  const bi=new Float32Array(4), bw=new Float32Array(4);
  const anchor = [0,0,0];
  let spread = 0;
  const write=(g,i,pos,normal,tint,level,ao,u,v,p,n)=>{
    const o=i*4;
    g.P.set(pos,i*3); g.N.set(normal,i*3);
    g.UV[i*2]=u; g.UV[i*2+1]=v;
    g.C[o]=tint[0]*level; g.C[o+1]=tint[1]*level*ao; g.C[o+2]=tint[2]*level*ao*ao; g.C[o+3]=1;
    if (spread > 0) {
      // のどでは根元の接平面へ各頂点を投影し、皮膚の伸びに合わせて房の幅も広げる。
      const h = dot(n,pos)-dot(n,p);
      bodyWeights(mix(anchor[0],pos[0]-n[0]*h,spread), mix(anchor[1],pos[1]-n[1]*h,spread),
                  mix(anchor[2],pos[2]-n[2]*h,spread),g.BI,g.BW,o);
    } else {
      g.BI.set(bi,o); g.BW.set(bw,o);
    }
  };
  // 根元が陰になり、外に張り出したカールほど光を拾う。房の太さを加味して
  // 1 cm 方眼に積み、各頂点から外側に少し離れた空間を調べる。
  const nx=84, ny=110, density=new Float32Array(nx*ny*146);
  let it=0, iw=0;
  const axes = [0,1,2];
  for(let l=0;l<count;l++) {
    const a=roots[l], p=a.slice(0,3), n=a.slice(3), [x,y,z]=p;
    woolField(p,n,F);
    const cell=cell3(x,y,z,0.053), group=cell[3];
    const kn=dot(F.f,n);
    let f=unit(axes.map(k=>F.f[k]-n[k]*kn)), s=cross(n,f);
    const angle = F.spread * (1.2*(group-0.5) + 0.84*(rnd()-0.5));
    f = axes.map(k=>f[k]*Math.cos(angle)+s[k]*Math.sin(angle));
    s=cross(n,f);
    const valley = F.rope * Math.pow(Math.abs(2*F.off),1.35);
    const gather = dot(s,axes.map(k=>0.18*(cell[k]-p[k])+0.54*F.toRidge[k]*F.rope));
    const len = F.len * (0.73 + 0.52*rnd()) * (0.86 + 0.32*group);
    const rad = 0.5*F.width * (0.80+0.41*rnd()) * Math.pow(quality,-0.25);
    const shape = noise3(x*12,y*12+4,z*15);
    const lift = F.height*(0.84+0.29*shape)*(0.85+0.31*rnd())*(1.1-0.33*valley);
    const phase = group*TAU + (rnd()-0.5)*3.4, rate=TAU*(1.18+0.81*rnd());
    const curl = rad * (0.39+0.34*rnd()+0.19*F.round), roll = rnd()<0.5 ? 1 : -1;
    const tone = (0.85+0.21*rnd())*(0.89+0.22*shape)*(1-0.35*valley);
    const color=mix3(F.c, WOOL_TAN, 0.27*rnd());
    const u0=rnd(), v0=rnd(), twist=(rnd()-0.5)*0.54;
    // 毛流れに沿った長い S 字と、巻き戻る毛先のカール。首と背の房は高く起こす。
    const at = t => {
      const wave=phase+t*rate, loop=ease(0.63,1,t), crimp=ease(0,0.34,t);
      const drift = Math.sin(wave)*curl*crimp + gather*crimp + rad*roll*loop*Math.sin(4.6*loop);
      const rise = lift * (1 - (1-t)**4.5) + Math.cos(wave)*curl*0.74*crimp - rad*0.8*loop;
      const go = len*(0.38*t+0.62*t*t*(1.61-0.61*t)) + rad*(0.3+F.round)*Math.sin(loop*4.7);
      return axes.map(k=>p[k]+n[k]*(rise-0.001)+f[k]*go+s[k]*drift-(k===1 ? F.hang*t*t : 0));
    };
    const points=Array.from({length:seg+1},(_,r)=>at(r/seg));
    for(let r=0;r<=seg;r++){
      const t=r/seg,c=points[r],a=points[Math.max(0,r-1)],b=points[Math.min(seg,r+1)];
      const T=unit(axes.map(k=>b[k]-a[k]));
      const m=unit(cross(T,s)), wide=cross(m,T);
      const root=ease(0,0.42,t), end=ease(0.43,1,t);
      const width=rad*(0.83+0.26*root)*(1-0.96*end)*(1+0.11*Math.sin(phase+rate*t*1.6));
      voxelDensity(density,nx,ny,42+100*c[0],8+100*c[1],68+100*c[2],width*100*10/seg*(1-0.72*F.throat));
      const shade = (0.43+0.57*root+F.throat*(0.34-0.235*root))*(1-0.08*end) * tone * F.ao;
      // 皮膚に近い部分は一緒に伸ばし、毛先はカールを保つ。ほかの部位は断面ごとに重みを共有。
      const k=0.23*t*(1-0.89*F.nape)*(1-F.throat);
      spread = F.throat * mix(0.64,0.095,ease(0.12,0.7,t));
      for(let j=0;j<3;j++) anchor[j]=mix(p[j],c[j],k);
      if (!spread) bodyWeights(anchor[0],anchor[1],anchor[2],bi,bw,0);
      const row=(l*(seg+1)+r)*cols, spin=phase + twist*TAU*t;
      for(let j=0;j<=sides;j++) {
        const a=TAU*j/sides+spin, co=Math.cos(a), si=Math.sin(a);
        const axis=axes.map(k=>m[k]*co+wide[k]*si);
        const edge=axes.map(k=>c[k]+axis[k]*(r===seg ? 0 : width));
        const normal=unit(axes.map(k=>n[k]*1.04+axis[k]*0.82+T[k]*0.21*end));
        const light=shade*(0.81+0.27*co);
        const idx=row+j;
        write(tube,idx,edge,normal,color,light,0.83+0.15*root,u0+j/sides,v0+t,p,n);
        if(j===sides || r===seg) continue;
        tube.I[it++]=idx; tube.I[it++]=idx+1; tube.I[it++]=idx+cols;
        if (r===seg-1) continue; // 先端で閉じるため、最後の区間は三角形 1 枚で足りる
        tube.I[it++]=idx+1; tube.I[it++]=idx+cols+1; tube.I[it++]=idx+cols;
      }
      // 同じ断面の数か所から、細い繊維のループをコルク抜き状に走らせる。
      for(let j=0;j<tufts;j++) {
        const o=l*tufts+j, v=(o*(seg+1)+r)*2;
        const fly=j===2;
        const q=(fly ? 0.23 : (j-0.5)*1.52)+0.50*Math.sin(phase+j+t*rate)+twist*t;
        const co=Math.cos(q), si=Math.sin(q);
        const axis=axes.map(k=>m[k]*co+wide[k]*si);
        const normal=unit(axes.map(k=>n[k]+0.38*axis[k]));
        const radius=width*(1.04+0.26*Math.sin(phase+j*2.1+rate*t))+rad*(fly ? 0.46+0.55*root+0.38*Math.sin(rate*1.3*t+phase) : 0.31);
        const span=(width*0.70+rad*0.72)*(1-0.33*end);
        const tile=fly ? 3 : (l+j)%3;
        for (let z=0;z<2;z++) {
          const u=z*2-1;
          const pos=axes.map(k=>c[k]+axis[k]*radius+(wide[k]*co-m[k]*si)*span*u+T[k]*t*rad*0.9);
          write(fringe,v+z,pos,normal,color,shade*(0.93+0.15*co),0.94+0.06*root,(tile%2+0.01+z*0.98)/2,((tile>>1)+0.008+t*0.984)/2,p,n);
        }
        if(r===seg) continue;
        fringe.I[iw++]=v; fringe.I[iw++]=v+1; fringe.I[iw++]=v+2;
        fringe.I[iw++]=v+1; fringe.I[iw++]=v+3; fringe.I[iw++]=v+2;
      }
    }
  }
  for(const {P,N,C} of [tube,fringe]) {
    for(let i=0,o=0;i<P.length;i+=3,o+=4) {
      const x=42+100*P[i], y=8+100*P[i+1], z=68+100*P[i+2];
      const occ=voxelDensity(density,nx,ny,x+N[i],y+N[i+1],z+N[i+2],0);
      const k=1/(1+2.9*occ);
      C[o] *= 0.34+0.75*k;
      C[o+1] *= 0.28+0.78*k;
      C[o+2] *= 0.19+0.82*k;
    }
  }
  return {tube,fringe,count};
}

// ============================================================
// 短い毛（顔・耳・脚）。表面から寝かせた細い三角形。
// style(p, n) → null（生やさない）か { len, wid, f: 流れ, c: 色, lift }、weights(p, bi, bw) は骨の重み
// ============================================================
function growHair(g, count, seed, style, weights) {
  const rnd = makeRandom(seed), pickr = surfaceSampler(g), P = new Float32Array(count * 9), N = new Float32Array(count * 9), C = new Float32Array(count * 12);
  const BI = new Float32Array(count * 12), BW = new Float32Array(count * 12), bi = new Float32Array(4), bw = new Float32Array(4);
  let m = 0;
  for (let t = 0; t < count; t++) {
    const { p, n } = pickr.pick(rnd), o = style(p, n, rnd);
    if (!o) continue;
    const k0 = dot(o.f, n);
    const f = unit([o.f[0] - n[0] * k0 + (rnd() - 0.5) * 0.55, o.f[1] - n[1] * k0 + (rnd() - 0.5) * 0.55, o.f[2] - n[2] * k0 + (rnd() - 0.5) * 0.55]);
    const s = unit(cross(n, f)), len = o.len * (0.65 + 0.7 * rnd()), w = o.wid * (0.7 + 0.6 * rnd()), up = o.lift * (0.6 + 0.8 * rnd()), soft = o.soft || 0, tone = mix(0.86, 0.95, soft) + mix(0.24, 0.1, soft) * rnd();
    weights(p, bi, bw);
    for (let q = 0; q < 3; q++) {
      const v = m * 3 + q, a = q === 2 ? 0 : q ? 1 : -1, b = q === 2 ? 1 : 0;
      for (let k = 0; k < 3; k++) {
        P[v * 3 + k] = p[k] + s[k] * a * w * 0.5 + f[k] * b * len + n[k] * (b * up * len - 0.0003);
        N[v * 3 + k] = n[k];
        C[v * 4 + k] = o.c[k] * tone * (b ? 1.05 : mix(0.84, 0.97, soft));
      }
      C[v * 4 + 3] = 1;
      for (let k = 0; k < 4; k++) (BI[v * 4 + k] = bi[k]), (BW[v * 4 + k] = bw[k]);
    }
    m++;
  }
  const I = new Uint32Array(m * 3);
  for (let i = 0; i < m * 3; i++) I[i] = i;
  return { P: P.slice(0, m * 9), N: N.slice(0, m * 9), C: C.slice(0, m * 12), BI: BI.slice(0, m * 12), BW: BW.slice(0, m * 12), I, count: m };
}

// ============================================================
// 顔・脚の色（リニア）
// ============================================================
const SKIN = {
  hair: lin("#ded7ce"), warm: lin("#d8c9b4"), shade: lin("#bcb1a3"), pink: lin("#c69d8d"), grey: lin("#978d85"), dark: lin("#30231d"), lid: lin("#4a362d"), flesh: lin("#604640"),
  leg: lin("#cbc1b2"), legWarm: lin("#b5a386"), patch: lin("#846a45"), earIn: lin("#a37868"), earDeep: lin("#3f231a"), earRim: lin("#e6dacb"), earOut: lin("#dfccbc"),
  hoof: lin("#615a53"), hoofTop: lin("#80715f"), hoofLow: lin("#46403a"),
  nose: lin("#bc8777"), lip: lin("#966a5d"), nostril: lin("#241716"), tear: lin("#71513c"),
};
// 立体の強調：凹んだ所は暗く、出っ張った所は明るい（表面から離れた点の距離で測る）
function faceRelief(x, y, z, n) {
  const at = (d) => faceBaseSDF(x + n[0] * d, y + n[1] * d, z + n[2] * d), d0 = at(0), g = Math.max(0.3, (at(0.002) - d0) / 0.002);
  return clamp(1 + 1.5 * ((0.5 * (at(0.01) - d0)) / (0.01 * g) + (0.5 * (at(0.022) - d0)) / (0.022 * g) - 0.985), 0.62, 1.04);
}
function faceColor(x, y, z) {
  const ax = Math.abs(x), s = faceS(y, z), h = faceH(y, z), g = noise3(x * 420, y * 420, z * 420), m = noise3(x * 60 + 7, y * 60, z * 60), w = noise3(x * 24, y * 24 + 3, z * 24);
  let c = mix3(SKIN.hair, SKIN.warm, 0.7 * ease(0.085, 0.02, s) * ease(0.02, 0.06, h) + 0.16 * m);
  c = mix3(c, SKIN.shade, clamp(0.5 * ease(0.01, -0.055, h) + 0.34 * ease(0.022, 0.052, ax) + 0.45 * (w - 0.5) + 0.12 * (g - 0.5)));
  c = mix3(c, SKIN.pink, 0.2 * bell(ax, 0, 0.016) * ease(0.1, 0.15, s) * ease(0, 0.02, h)); // 鼻筋の先は地肌の桃色が透ける
  const E = REST.eye, r = Math.hypot(ax - E[0], y - E[1], z - E[2]);
  const socket = ease(0.036, 0.016, r + 0.005 * (m - 0.5));
  c = mix3(c, SKIN.pink, 0.32 * socket);
  c = mix3(c, SKIN.tear, socket * (0.12 + 0.36 * ease(-0.006, 0.009, y - E[1]) + 0.18 * g)); // 上まぶたのくぼみ
  const tear = sdPath(ax, y, z, TEAR, [0.0012, 0.0013, 0.0008, 0.0002]), fade = ease(0.761, 0.782, y);
  // 涙窩の先では毛が少しずつ薄茶に染まる
  c = mix3(c, SKIN.tear, (0.17 + 0.63 * fade) * ease(0.007, 0.0006, tear + 0.002 * (g - 0.5)));
  c = mix3(c, SKIN.dark, (0.07 + 0.82 * fade) * ease(0.0029, 0.0006, tear));
  c = mix3(c, SKIN.earDeep.map((v) => v * 0.45), ease(0.017, 0.0105, Math.hypot(y - REST.ear[1] + 0.002, z - REST.ear[2] - 0.006)) * ease(0.03, 0.04, ax)); // 耳の穴の奥
  if (s > 0.12) {
    const muzzle = ease(0.145, 0.2, s), leather = ease(0.021, 0.009, ax) * ease(0.013, 0.004, Math.abs(y - 0.7015)) * ease(0.538, 0.55, z);
    c = mix3(c, SKIN.pink, 0.4 * muzzle * ease(0.034, 0.012, ax) * ease(-0.045, 0, h));
    c = mix3(c, SKIN.grey, muzzle * clamp(0.24 + 0.5 * (g - 0.42) + 0.5 * (m - 0.5)));
    c = mix3(c, SKIN.nose, (0.55 + 0.4 * m) * leather);
    const nd = nostrilD(ax, y, z);
    c = mix3(c, SKIN.lip, 0.84 * ease(0.0065, 0.0008, nd));
    c = mix3(c, SKIN.nostril, ease(0.0017, -0.0006, nd)); // 鼻孔の奥
    c = mix3(c, SKIN.dark, 0.7 * ease(0.0022, 0.0004, sdCap(ax, y, z, [0, 0.6975, 0.557], [0, 0.683, 0.5545], 0.0007, 0.0004))); // 人中
    const lip = Math.abs(y - mouthY(z, ax)), along = ease(0.487, 0.505, z);
    c = mix3(c, SKIN.lip, (0.24 + 0.46 * ease(0.51, 0.55, z)) * ease(0.005, 0.0012, lip) * along);
    c = mix3(c, SKIN.dark, 0.86 * ease(0.002, 0.0003, lip) * along); // 口の線
    if (leather > 0) c = c.map((v) => v * (1 + 0.44 * leather * (g - 0.5)));
  }
  return c;
}
function legColor(front, x, y, z) {
  const ax = Math.abs(x), R = front ? REST.front : REST.hind, C = front ? R[3] : R[2], m = noise3(x * 50 + 3, y * 50, z * 50), g = noise3(x * 300, y * 300, z * 300);
  let c = mix3(SKIN.leg, SKIN.legWarm, clamp(0.45 * m + 0.3 * ease(0.24, 0.34, y) + 0.3 * (g - 0.5)));
  c = mix3(c, SKIN.legWarm, 0.55 * ease(0.07, 0.03, y)); // 足先の汚れ
  if (front) c = mix3(c, SKIN.patch, 0.72 * ease(0.034, 0.006, Math.hypot((ax - C[0]) * 1.15, (y - 0.212) * 0.75, z - C[2] - 0.026) + 0.016 * (m - 0.5) + 0.01 * (g - 0.5))); // 前膝の茶色いすれ
  else c = mix3(c, SKIN.patch, 0.58 * ease(0.036, 0.004, Math.hypot(ax - C[0], Math.max(0, Math.abs(y - 0.2) - 0.03) * 0.6, z - C[2] + 0.028) + 0.03 * (m - 0.5) + 0.03 * (noise3(x * 130, y * 60, z * 130) - 0.5)));
  return c;
}
function hoofColor(y, z) {
  const ring = 0.5 + 0.5 * Math.sin(y * 1500 + 3 * noise3(z * 90, y * 40, 1));
  let c = mix3(SKIN.hoof, SKIN.hoofTop, 0.75 * ease(0.018, 0.034, y - 0.4 * Math.min(0, z)));
  c = mix3(c, SKIN.hoofLow, 0.6 * ease(0.012, 0, y));
  return c.map((v) => v * (0.86 + 0.16 * ring + 0.12 * noise3(y * 200, z * 200, 5)));
}
function paint(g, color) { // 頂点色
  const n = g.P.length / 3, C = (g.C = new Float32Array(n * 4));
  for (let i = 0; i < n; i++) {
    const c = color(g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2], [g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]]);
    (C[i * 4] = c[0]), (C[i * 4 + 1] = c[1]), (C[i * 4 + 2] = c[2]), (C[i * 4 + 3] = 1);
  }
  return g;
}
function bindTo(g, weights) { // 骨の重み。weights: 骨の番号 か (p, bi, bw, o) => void
  const n = g.P.length / 3;
  (g.BI = new Float32Array(n * 4)), (g.BW = new Float32Array(n * 4));
  for (let i = 0; i < n; i++) {
    if (typeof weights === "number") (g.BI[i * 4] = weights), (g.BW[i * 4] = 1);
    else weights([g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]], g.BI, g.BW, i * 4);
  }
  return g;
}
// 格子状の面（rows × cols の点）を頂点データにする。closed: 列方向に輪を閉じる
function gridGeo(rows, cols, at, { closed = false, color = null, uv = null, flip = false } = {}) {
  const P = [], C = [], UV = [], I = [], w = closed ? cols : cols + 1;
  for (let r = 0; r <= rows; r++) for (let c = 0; c < w; c++) {
    P.push(...at(r, c));
    if (color) C.push(...color(r, c), 1);
    if (uv) UV.push(...uv(r, c));
    if (r < rows && c < cols) {
      const a = r * w + c, b = r * w + ((c + 1) % w), d = a + w, e = b + w;
      if (flip) I.push(a, d, b, b, d, e);
      else I.push(a, b, d, b, e, d);
    }
  }
  const N = [];
  BABYLON.VertexData.ComputeNormals(P, I, N);
  const g = { P: Float32Array.from(P), N: Float32Array.from(N), I: Uint32Array.from(I) };
  if (color) g.C = Float32Array.from(C);
  if (uv) g.UV = Float32Array.from(UV);
  return g;
}

// ============================================================
// 目：眼球（横長の瞳孔）・上下のまぶた・まつげ
// ============================================================
const EYE_R = 0.0144;
function eyeFrame(s) { // s: +1 右, -1 左。f: 視線（外向き前方）、r: 目頭の向き、u: 上
  const f = unit([s * 0.8, 0.06, 0.6]), up = [0, 1, 0], r0 = unit(cross(up, f).map((v) => v * -s));
  const u0 = unit(cross(f, r0).map((v) => v * s * -1)), tilt = 0.2;
  const u = u0[1] < 0 ? u0.map((v) => -v) : u0;
  const r = r0.map((v, k) => v * Math.cos(tilt) - u[k] * Math.sin(tilt)), v2 = u.map((v, k) => v * Math.cos(tilt) + r0[k] * Math.sin(tilt));
  return { c: [s * REST.eye[0], REST.eye[1], REST.eye[2]], f, r, u: v2, level: r0, up: u };
}
function eyeballGeo(s) {
  const E = eyeFrame(s), rows = 28, cols = 44;
  const dir = (r, c) => {
    const th = (r / rows) * 1.75, ph = (c / cols) * TAU, st = Math.sin(th), R = EYE_R * (1 + 0.05 * bell(th, 0, 0.42));
    return [0, 1, 2].map((k) => (E.f[k] * Math.cos(th) + (E.level[k] * Math.cos(ph) + E.up[k] * Math.sin(ph)) * st) * R);
  };
  const g = gridGeo(rows, cols, (r, c) => dir(r, c).map((v, k) => v + E.c[k]), {
    closed: true, flip: s > 0, uv: (r, c) => { const d = dir(r, c); return [0.5 + dot(d, E.level) / (2.1 * EYE_R), 0.5 + dot(d, E.up) / (2.1 * EYE_R)]; },
  });
  for (let i = 0; i < g.P.length; i += 3) { const n = unit([g.P[i] - E.c[0], g.P[i + 1] - E.c[1], g.P[i + 2] - E.c[2]]); (g.N[i] = n[0]), (g.N[i + 1] = n[1]), (g.N[i + 2] = n[2]); }
  return bindTo(g, BONE[s < 0 ? "eyeL" : "eyeR"]);
}
function paintIris(S = 256) { // 琥珀色の虹彩と、横長の瞳孔
  const px = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = ((i + 0.5) / S - 0.5) * 2.1, y = ((j + 0.5) / S - 0.5) * 2.1, r = Math.hypot(x, y), a = Math.atan2(y, x), o = (j * S + i) * 4;
    // 横長の瞳孔の縁から外向きに走る、色の違う二層の繊維
    const q = Math.hypot(Math.max(0, Math.abs(x) - 0.28) / 0.14, (y - 0.012) / (0.148 + 0.03 * Math.cos(x * 8)));
    const angle = a - 0.17 * Math.sin(2 * a) * ease(0.6, 0.2, r), u = Math.cos(angle), v = Math.sin(angle);
    const fib = noise3(u * 16, v * 16, r * 6) * 0.58 + noise3(u * 55, v * 55, r * 9) * 0.42;
    const ring = q + 0.47 * fib + 0.12 * noise3(x * 26, y * 26, 1);
    let c = mix3([0.22, 0.13, 0.06], [0.64, 0.49, 0.32], clamp(1.17 * fib + 0.23 * bell(ring, 1.55, 0.15)));
    c = mix3(c, [0.12, 0.073, 0.04], ease(0.45, 0.62, r + 0.06 * (fib - 0.5))); // 虹彩の外周
    c = mix3(c, [0.24, 0.17, 0.14], ease(0.62, 0.76, r));
    c = mix3(c, [0.023, 0.019, 0.025], ease(1.1, 0.95, q));
    c = c.map((value) => value * (1 - 0.68 * ease(0.02, 0.49, y))); // 上まぶたの影
    (px[o] = 255 * clamp(c[0])), (px[o + 1] = 255 * clamp(c[1])), (px[o + 2] = 255 * clamp(c[2])), (px[o + 3] = 255);
  }
  return px;
}
// 角膜だけに使う小さな環境マップ。カメラの動きに合わせて、地平線と雲が瞳の上を動く。
function corneaSky(B, scene) {
  const S = 64, faces = Array.from({ length: 6 }, (_, side) => {
    const data = new Uint8Array(S * S * 4);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = (2 * i + 1) / S - 1, v = (2 * j + 1) / S - 1;
      const [x, y, z] = unit([[1,-v,-u], [-1,-v,u], [u,1,v], [u,-1,-v], [u,-v,1], [-u,-v,-1]][side]);
      const sky = ease(-0.05, 0.06, y - 0.09 * noise3(x * 15, z * 15, 2)) * ease(0.98, 0.67, y);
      const cloud = ease(0.54, 0.78, noise3(x * 3, z * 3, y * 5)) * ease(0.08, 0.32, y);
      const gleam = bell(y, 0.46, 0.065) * bell(Math.sin(3 * Math.atan2(z, x) + 0.35), 0, 0.27);
      const light = Math.min(1, 0.069 + 0.056 * (1 - y) + 0.23 * cloud + 1.12 * gleam);
      const c = mix3([0.007, 0.006, 0.004], [light * 0.79, light * 0.91, light], sky);
      data.set([c[0] * 255, c[1] * 255, c[2] * 255, 255], 4 * (j * S + i));
    }
    return data;
  });
  const t = new B.RawCubeTexture(scene, faces, S, B.Constants.TEXTUREFORMAT_RGBA, B.Constants.TEXTURETYPE_UNSIGNED_BYTE, true);
  t.gammaSpace = false;
  t.sphericalPolynomial = new B.SphericalPolynomial(); // 拡散光はシーンの照明に任せる
  return t;
}
const LID_OPEN = { front: 0.86, back: 0.76, up: 0.44, down: 0.47 }; // 目の開き（眼球の中心から見た角度 rad）
function lidGeo(s, hairs) {
  const E = eyeFrame(s), J = 56, K = 7;
  const edge = (j) => { // 目の縁（目頭 → 上 → 目尻 → 下）
    const q = (j / J) * 2, upper = q < 1, x = upper ? 1 - 2 * q : 2 * q - 3;
    const X = x * (x > 0 ? LID_OPEN.front : LID_OPEN.back), e = 1 - Math.pow(Math.abs(x), upper ? 2.3 : 2), sharp = x > 0 ? 0.95 : 0.74; // 目頭はとがり、目尻は丸い
    return [X, (upper ? LID_OPEN.up : -LID_OPEN.down) * Math.pow(Math.max(0, e), sharp)];
  };
  const dirOf = (X, Y) => {
    const a = Math.hypot(X, Y) || 1e-6, sa = Math.sin(a) / a, ca = Math.cos(a);
    return [0, 1, 2].map((k) => E.f[k] * ca + (E.r[k] * X + E.u[k] * Y) * sa);
  };
  const skinAt = (x, y, z) => smax(faceBaseSDF(x, y, z), -sdPath(Math.abs(x), y, z, TEAR, TEAR_R), 0.0028); // 眼球のくぼみを除いた皮膚
  const surf = (d) => { // 視線 d の向きで顔の表面までの距離
    let lo = 0.004, hi = 0.05;
    for (let i = 0; i < 26; i++) { const t = (lo + hi) / 2; if (skinAt(E.c[0] + d[0] * t, E.c[1] + d[1] * t, E.c[2] + d[2] * t) < 0) lo = t; else hi = t; }
    return (lo + hi) / 2;
  };
  const M = [1, 1.02, 1.12, 1.27, 1.46, 1.7, 1.98, 2.25], info = [], spread = (X) => mix(0.6, 0.27, ease(0.1, 0.8, X)); // 目頭の側は狭く
  const g = gridGeo(K, J, (k, j) => {
    const [X0, Y0] = edge(j % J), out = Math.hypot(X0, Y0), grow = (M[k] - 1) * spread(X0); // 目の縁から外へ
    const X = X0 + (X0 / out) * grow, Y = Y0 + (Y0 / out) * grow * 1.0, d = dirOf(X, Y);
    const t = surf(d), R = EYE_R, up = Y0 > 0 ? 1 : 0;
    const shell = [R + 0.0002, R + 0.001 + 0.0008 * up, R + 0.0021 + 0.0014 * up, R + 0.0026 + 0.0009 * up, R + 0.0021, R + 0.0026, R + 0.003, R][k]; // 上まぶたは厚く、その上に二重の溝
    const q = [0, 0, 0.03, 0.12, 0.5, 0.92, 1, 1][k], rad = mix(shell, t + (k === 7 ? -0.0016 : 0.0003), q);
    if (k === 1 && Y0 > 0.12 && hairs) hairs.push([E.c.map((v, i) => v + d[i] * rad), d, X0, Y0]);
    info[k * J + (j % J)] = [Y0, k];
    return E.c.map((v, i) => v + d[i] * rad);
  }, {
    closed: true, flip: s > 0,
    color: (k, j) => {
      const [X0, Y0] = edge(j % J), out = Math.hypot(X0, Y0), gr = (M[k] - 1) * spread(X0), d = dirOf(X0 + (X0 / out) * gr, Y0 + (Y0 / out) * gr), t = surf(d);
      const far = faceColor(E.c[0] + d[0] * t, E.c[1] + d[1] * t, E.c[2] + d[2] * t);
      if (k < 2) return Y0 > 0 || k === 0 ? SKIN.dark : mix3(SKIN.dark, SKIN.lid, 0.6);
      let c = mix3(mix3(SKIN.lid, SKIN.lip, ease(1.4, 3, k)), far, ease(2.2, 5.4, k));
      c = c.map((v) => v * (0.88 + 0.22 * noise3(X0 * 25, Y0 * 18, k)));
      c = mix3(c, SKIN.dark, 0.9 * ease(0.66, 0.84, X0) * ease(0.24, 0.1, Math.abs(Y0 + 0.06)) * ease(6.5, 4, k)); // 目頭は黒く、涙窩へ続く
      return Y0 > 0 && k === 4 ? c.map((v) => v * 0.72) : c; // 上まぶたの溝は影になる
    },
  });
  const lid = BONE[s < 0 ? "lidL" : "lidR"], head = BONE.head, n = g.P.length / 3;
  (g.BI = new Float32Array(n * 4)), (g.BW = new Float32Array(n * 4));
  for (let i = 0; i < n; i++) {
    // 目頭と目尻を残し、中央ほど大きく閉じる
    const [Y0, k] = info[i], w = Math.max(0, Y0 / LID_OPEN.up) * [1, 1, 0.96, 0.78, 0.45, 0.15, 0, 0][k];
    (g.BI[i * 4] = lid), (g.BW[i * 4] = w), (g.BI[i * 4 + 1] = head), (g.BW[i * 4 + 1] = 1 - w);
  }
  return g;
}
function lashGeo(s, roots) {
  const rnd = makeRandom(31 + s), P = [], N = [], C = [], I = [], BW = [], E = eyeFrame(s);
  for (let i = 0; i < 46; i++) {
    const f = rnd() * (roots.length - 1), a = roots[Math.floor(f)], b = roots[Math.ceil(f)], t = f % 1;
    const p = a[0].map((v, k) => mix(v, b[0][k], t)), d = unit(a[1].map((v, k) => mix(v, b[1][k], t) + E.u[k] * 0.05 + (rnd() - 0.5) * 0.25 + E.r[k] * a[2] * 0.35)), len = 0.0048 + 0.0035 * rnd(), w = unit(cross(d, E.u)).map((v) => v * 0.00013);
    const m = p.map((v, k) => v + d[k] * len * 0.55 - E.u[k] * len * 0.06), e = p.map((v, k) => v + d[k] * len + E.u[k] * len * 0.12), o = P.length / 3;
    const weight = mix(a[3], b[3], t) / LID_OPEN.up, col = mix3(SKIN.lid, SKIN.warm, rnd() * 0.72);
    for (const [q, sg] of [[p, -1], [p, 1], [m, -0.7], [m, 0.7], [e, 0]]) {
      P.push(...q.map((v, k) => v + w[k] * sg)); N.push(...E.f); BW.push(weight);
      C.push(...(q === p ? SKIN.lid : col), 1);
    }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  return bindTo({ P: Float32Array.from(P), N: Float32Array.from(N), C: Float32Array.from(C), I: Uint32Array.from(I) }, (_, bi, bw, o) => {
    bi[o] = BONE[s < 0 ? "lidL" : "lidR"]; bw[o] = BW[o / 4]; bi[o + 1] = BONE.head; bw[o + 1] = 1 - bw[o];
  });
}

// 頬から口元にかけて、短い被毛から少し飛び出す触毛
function whiskerGeo(weights) {
  const P = [], N = [], C = [], I = [], rnd = makeRandom(903);
  for (const side of [-1, 1]) for (let j = 0; j < 32; j++) {
    const chin = j < 8, z = 0.517 + 0.031 * rnd();
    const p = onFace([side * (chin ? 0.017 : 0.029), chin ? 0.668 : mouthY(z) + 0.005 + 0.012 * rnd(), z], 0.00045);
    if (nostrilD(Math.abs(p[0]), p[1], p[2]) < 0.003 || Math.abs(p[1] - mouthY(p[2])) < 0.003) continue;
    const len = (0.007 + 0.009 * rnd()) * (chin ? 0.65 : 1);
    const dir = unit([side * (chin ? 0.48 : 1), chin ? -1 : rnd() * 0.65 - 0.36, 0.86 * rnd() - 0.06]);
    const right = unit(cross([0, 0, 1], dir)), col = mix3(SKIN.tear, SKIN.hair, rnd()), o = P.length / 3;
    for (const [t, width] of [[0,-1], [0,1], [0.55,-0.62], [0.55,0.62], [1,0]]) {
      P.push(...p.map((v, k) => v + dir[k] * len * t + right[k] * width * 0.000115 - (k === 1 ? 0.32 * t * t * len : 0)));
      N.push(side * 0.6, 0, 0.8); C.push(...mix3(col, SKIN.hair, t * 0.72), 1);
    }
    I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  return bindTo({ P: Float32Array.from(P), N: Float32Array.from(N), C: Float32Array.from(C), I: Uint32Array.from(I) }, weights);
}

// ============================================================
// 耳：横へ水平に張り出す葉の形。内側は桃色で、付け根ほど深い筒になる
// ============================================================
const EAR_L = 0.108;
function earFrame(s) {
  const e = unit([s * 0.965, 0.02, -0.2]), o0 = [s * 0.05, -0.3, 0.95], k = dot(o0, e), o = unit(o0.map((v, i) => v - e[i] * k));
  let v = cross(e, o);
  if (v[1] < 0) v = v.map((q) => -q);
  return { b: [s * REST.ear[0], REST.ear[1], REST.ear[2]], e, o, v };
}
const EAR_W = loftTable([[0, 0.025, 0, 1], [0.12, 0.0292, 0, 1], [0.3, 0.0326, 0, 1], [0.5, 0.0318, 0, 1], [0.7, 0.0262, 0, 1], [0.86, 0.0172, 0, 1], [0.95, 0.0092, 0, 1], [1, 0.0006, 0, 1]]);
const EAR_A = loftTable([[0, 2.6, 0, 1], [0.12, 2.25, 0, 1], [0.3, 1.62, 0, 1], [0.55, 1.1, 0, 1], [0.8, 0.82, 0, 1], [1, 0.5, 0, 1]]);
// 耳の付け根で皮膚と毛がずれないように、両方に同じ重みを使う
const earWeights = (F, s) => (p, bi, bw, o = 0) => {
  const t = clamp(dot([p[0] - F.b[0], p[1] - F.b[1], p[2] - F.b[2]], F.e) / 0.03 + 0.3);
  bi[o] = BONE[s < 0 ? "earL" : "earR"]; bw[o] = t;
  bi[o + 1] = BONE.head; bw[o + 1] = 1 - t;
};
function earGeo(s) {
  const F = earFrame(s), R = 54, Q = 34;
  const at = (t, a, off) => {
    const w = EAR_W.at(t, 0), al = EAR_A.at(t, 0), r = w / al, th = a * al, x = r * Math.sin(th), y = r * (1 - Math.cos(th));
    const n = [Math.sin(th), -Math.cos(th)]; // 断面の外向き（x: 上下, y: 開口の向き）
    // 耳介軟骨のひだと、耳先がわずかに前を向く巻き込み
    const fold = bell(t, 0.32, 0.24) * (0.0037 * bell(a, -0.25, 0.18) + 0.0027 * bell(a, 0.38, 0.15));
    const roll = 0.0024 * bell(Math.abs(a), 0.93, 0.09) * Math.sin(Math.PI * t);
    const depth = y + n[1] * off - 0.004 - 0.006 * t * t + fold + roll + 0.007 * t ** 7;
    return [0, 1, 2].map((k) => F.b[k] + F.e[k] * (EAR_L * t - 0.012) + F.v[k] * (x + n[0] * off) + F.o[k] * depth - (k === 1 ? (0.01 - 0.002 * s) * t * t : 0) - (k === 2 ? 0.006 * t * t : 0));
  };
  // 外側 → 縁 → 内側 とひと続きの輪にする
  const cols = Q * 2 + 2;
  const par = (c) => (c <= Q ? [(c / Q) * 2 - 1, 0.0009] : [1 - ((c - Q - 1) / Q) * 2, -0.0009]);
  const g = gridGeo(R, cols, (r, c) => { const [a, off] = par(c % cols); return at(r / R, clamp(a, -1, 1), off); }, {
    closed: true, flip: s > 0,
    color: (r, c) => {
      const [a, off] = par(c % cols), t = r / R, rim = ease(0.72, 1, Math.max(Math.abs(a), ease(0.6, 1, t) * 0.95));
      if (off > 0) return mix3(mix3(SKIN.earOut, SKIN.earIn, 0.12 + 0.12 * noise3(t * 20, a * 6, 1)), SKIN.hair, 0.35 * rim);
      const grain = noise3(t * 30, a * 14, 3 + s);
      const vein = bell(a, 0.2 * Math.sin(t * 5) + 0.045 * (grain - 0.5), 0.055) + bell(a, 1.4 * (t - 0.41), 0.038);
      const skin = mix3(SKIN.earIn, SKIN.nose, clamp(0.2 + 0.7 * t + 0.22 * grain));
      let q = mix3(skin, SKIN.earDeep, clamp(1.14 * ease(0.53, 0.10, t) * ease(1.18, 0.28, Math.abs(a)) + 0.22 * grain + 0.14 * vein));
      return mix3(q, SKIN.earRim, 0.9 * rim);
    },
  });
  bindTo(g, earWeights(F, s));
  return { g, F };
}

// ============================================================
// 骨格：頸椎 7・胸椎 13（肋骨 13 対）・腰椎 6・仙椎 4（癒合）・尾椎 16。
// すべて静止姿勢の座標で作り、体の皮膚と同じ骨の番号に付ける（動きは皮膚と必ず一致する）
// ============================================================
const SK = loftTable([ // 頭蓋の顔面部。[軸の位置, 上, 下, 半幅]（顔と同じ軸）
  [0.02, 0.0675, 0.004, 0.039], [0.05, 0.0655, 0, 0.04], [0.077, 0.0595, -0.0065, 0.0365], [0.102, 0.052, -0.0095, 0.034], [0.124, 0.0458, -0.0092, 0.0302],
  [0.146, 0.0372, -0.0085, 0.0265], [0.165, 0.0262, -0.0066, 0.0235], [0.183, 0.0125, -0.004, 0.0195], [0.196, 0.005, -0.0012, 0.0125],
]);
const JAW = loftTable([ // 下顎体。[軸の位置, 上, 下, 中心の x]
  [0.05, -0.022, -0.0685, 0.0388], [0.066, -0.0205, -0.0672, 0.0368], [0.08, -0.0192, -0.0632, 0.0337], [0.102, -0.0172, -0.0562, 0.0284], [0.125, -0.016, -0.0482, 0.0232],
  [0.145, -0.0152, -0.0415, 0.018], [0.165, -0.0118, -0.0352, 0.0124], [0.18, -0.0092, -0.0302, 0.0092], [0.19, -0.0078, -0.0222, 0.0062], [0.1965, -0.0082, -0.0135, 0.0036],
]);
const OF = unit([0.8, 0.5375, 0.273]), OC = [0.0482, 0.0548, 0.0332]; // 眼窩の向きと中心（x, s, h）
const toothLine = (s) => -0.0078 - 0.1 * (0.134 - s); // 上の歯の付け根の高さ
function craniumSDF(x, y, z) {
  const ax = Math.abs(x), s = faceS(y, z), h = faceH(y, z);
  let d = sdEll(ax, s, h, 0, -0.001, 0.0295, 0.0375, 0.039, 0.034); // 脳頭蓋
  d = smin(d, sdEll(ax, s, h, 0, 0.036, 0.038, 0.0405, 0.036, 0.0295), 0.02); // 前頭骨
  d = smin(d, sdLoft(SK, s, ax, h, 2.4), 0.014);
  d = smin(d, sdPath(ax, s, h, [[0.043, 0.066, 0.0125], [0.0368, 0.09, 0.0065], [0.0305, 0.118, 0.0035]], [0.0098, 0.0075, 0.005], 1), 0.016); // 頬骨〜顔面稜
  // 眼窩：外へ突き出た筒。縁を平らに切り、奥まで深くくり抜く
  const ox = ax - OC[0], os = s - OC[1], oh = h - OC[2], along = ox * OF[0] + os * OF[1] + oh * OF[2], rad = Math.sqrt(Math.max(0, ox * ox + os * os + 1.14 * oh * oh - 0.27 * oh * os - along * along));
  d = smin(d, smax(smax(rad - 0.0205 + 0.0014 * ease(-0.004, 0.004, along), along - 0.0042 - 0.0025 * Math.cos(os * 117) * Math.sin(oh * 98), 0.003), -along - 0.02, 0.004), 0.011);
  d = smax(d, -(Math.hypot(rad / 0.0152, (along - 0.003) / 0.0285) - 1) * 0.0152, 0.0022); // 奥の深いすり鉢形
  // 眼窩の前の涙骨窩、眉間の左右の眼窩上孔
  d = smax(d, -sdEll(ax, s, h, 0.038, 0.09, 0.032, 0.0095, 0.018, 0.009), 0.006);
  d = smax(d, -sdEll(ax, s, h, 0.024, 0.052, 0.062, 0.0023, 0.0038, 0.008), 0.002);
  // 側頭窩：眼窩の後ろ、頬骨弓の内側
  d = smax(d, -sdEll(ax, s, h, 0.0475, 0.008, 0.0235, 0.0145, 0.0255, 0.0195), 0.006);
  d = smin(d, sdPath(ax, s, h, [[0.046, 0.072, 0.013], [0.0515, 0.05, 0.0085], [0.0505, 0.026, 0.0092], [0.0445, 0.003, 0.0078], [0.036, -0.009, 0.0085]], [0.007, 0.0052, 0.0044, 0.0046, 0.006], 0.75, 0.004), 0.006); // 頬骨弓
  // 鼻：開いた鼻腔の上に鼻骨がひさし状にかぶさる
  d = smax(d, -sdEll(ax, s, h, 0, 0.191, 0.0165, 0.0146, 0.032, 0.0165), 0.003);
  d = smax(d, -sdEll(ax, s, h, 0, 0.16, 0.012, 0.0128, 0.034, 0.0125), 0.003);
  d = smin(d, sdPath(ax, s, h, [[0.009, 0.112, 0.045], [0.0075, 0.138, 0.0372], [0.0045, 0.1665, 0.0275]], [0.0065, 0.0054, 0.0038], 1), 0.004);
  d = smin(d, Math.max(ax - 0.0014, sdEll(ax, s, h, 0, 0.167, 0.009, 0.01, 0.023, 0.02)), 0.0018); // 鼻中隔
  // 口蓋と底面
  d = smax(d, -sdEll(ax, s, h, 0, 0.112, -0.02, 0.0205, 0.062, 0.0145), 0.004);
  d = smax(d, -sdEll(ax, s, h, 0.0295, 0.134, 0.0125, 0.005, 0.0048, 0.003), 0.002); // 眼窩下孔
  // 後頭部
  d = smin(d, sdPath(ax, s, h, [[0, -0.0355, 0.0365], [0.018, -0.0325, 0.032], [0.0335, -0.0215, 0.0165]], [0.0055, 0.005, 0.0042], 1), 0.008); // 項稜
  d = smin(d, sdCap(ax, s, h, [0, -0.002, -0.0125], [0, 0.05, -0.0045], 0.0115, 0.0095), 0.01); // 頭蓋底
  d = smax(d, -sdEll(ax, s, h, 0, -0.026, -0.0095, 0.0085, 0.017, 0.0085), 0.003); // 大後頭孔
  d = smin(d, sdEll(ax, s, h, 0.0118, -0.0105, -0.0195, 0.0078, 0.0098, 0.0088), 0.004); // 後頭顆
  d = smin(d, sdCap(ax, s, h, [0.0265, -0.008, -0.004], [0.0275, 0.0035, -0.0335], 0.0062, 0.003), 0.007); // 傍顆突起
  d = smin(d, sdEll(ax, s, h, 0.0215, 0.015, -0.0105, 0.0082, 0.0105, 0.0095), 0.005); // 鼓室胞
  return smin(d, sdCap(ax, s, h, [0.032, -0.007, 0.001], [0.0405, -0.008, 0.0045], 0.0052, 0.0044), 0.004); // 外耳道
}
function mandibleSDF(x, y, z) {
  const ax = Math.abs(x), s = faceS(y, z), h = faceH(y, z), q = clamp(s, JAW.s0, JAW.s1), up = JAW.at(q, 0), lo = JAW.at(q, 1), xc = JAW.at(q, 2);
  const hh = (up - lo) / 2, tx = mix(0.0066, 0.0066, ease(0.15, 0.18, s)), k = Math.pow(Math.pow(Math.abs(ax - xc) / tx, 2.6) + Math.pow(Math.abs(h - (up + lo) / 2) / hh, 2.6), 1 / 2.6);
  let d = (k - 1) * Math.min(tx, hh) * 0.9;
  if (s !== q) d = Math.hypot(Math.max(d, 0), s - q) + Math.min(d, 0);
  d = smin(d, sdTri(ax, s, h, [0.0388, 0.072, -0.052], [0.0383, 0.034, -0.058], [0.0412, 0.026, -0.006], 0.0036), 0.006); // 下顎枝
  d = smin(d, sdTri(ax, s, h, [0.0383, 0.034, -0.058], [0.0412, 0.028, -0.006], [0.0415, 0.0065, -0.006], 0.0036), 0.005);
  d = smax(d, -sdEll(ax, s, h, 0.055, 0.045, -0.036, 0.0125, 0.026, 0.0225), 0.005); // 咬筋窩
  d = smin(d, sdPath(ax, s, h, [[0.0387, 0.054, -0.063], [0.0383, 0.0335, -0.0575], [0.04, 0.0165, -0.034], [0.0415, 0.0045, -0.0045]], [0.0062, 0.0062, 0.0052, 0.0048], 0.8), 0.005); // 後縁と下顎角
  d = smin(d, sdPath(ax, s, h, [[0.0412, 0.034, -0.01], [0.0402, 0.0305, 0.005], [0.0392, 0.0215, 0.0155]], [0.0068, 0.0048, 0.0026], 0.55), 0.005); // 筋突起
  d = smin(d, sdEll(ax, s, h, 0.0415, 0.0015, 0.0008, 0.0095, 0.0046, 0.004), 0.003);
  d = smin(d, sdCap(ax, s, h, [0, 0.176, -0.021], [0, 0.189, -0.0165], 0.0068, 0.005), 0.005); // おとがい（左右の結合）
  return smax(d, -sdEll(ax, s, h, 0.0275, 0.156, -0.0245, 0.0035, 0.004, 0.0026), 0.0015); // おとがい孔
}
function teethGeo() { // 上あごに前歯は無い（反芻類）。下の前歯 4 対と、奥歯 6 対ずつ
  const top = [], low = [], pt = (x, s, h) => { const [y, z] = facePt(s, h); return [x, y, z]; };
  const tooth = (list, x, s, h0, h1, w, l, yaw = 0) => { // 根元 h0 → 先 h1。w: 左右、l: 前後
    const P = [], I = [], cy = Math.cos(yaw), sy = Math.sin(yaw), ring = 10, rows = [[h0, 0.96], [mix(h0, h1, 0.55), 1], [mix(h0, h1, 0.9), 0.9], [h1, 0.42]];
    rows.forEach(([h, k]) => { for (let i = 0; i < ring; i++) { const a = (i / ring) * TAU, c = Math.cos(a), q = Math.sin(a), u = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * w * k, v = Math.sign(q) * Math.pow(Math.abs(q), 0.6) * l * k; P.push(...pt(x + u * cy + v * sy, s + v * cy - u * sy, h)); } });
    P.push(...pt(x, s, h1));
    const flip = h1 < h0;
    const tri = (a, b, c) => (flip ? I.push(a, c, b) : I.push(a, b, c));
    for (let r = 0; r < 3; r++) for (let i = 0; i < ring; i++) { const a = r * ring + i, b = r * ring + ((i + 1) % ring); tri(a, b, a + ring); tri(b, b + ring, a + ring); }
    for (let i = 0; i < ring; i++) tri(3 * ring + i, 3 * ring + ((i + 1) % ring), 4 * ring);
    const N = [];
    BABYLON.VertexData.ComputeNormals(P, I, N);
    list.push({ P: Float32Array.from(P), N: Float32Array.from(N), I: Uint32Array.from(I) });
  };
  for (const sg of [-1, 1]) {
    let s = 0.1315;
    for (let i = 0; i < 6; i++) {
      const l = [0.0036, 0.0038, 0.004, 0.0052, 0.0062, 0.0064][i];
      s -= l;
      const x = mix(0.0262, 0.0335, i / 5), h = toothLine(s);
      tooth(top, sg * x, s, h + 0.003, h - 0.0058, 0.0042, l * 0.94);
      tooth(low, sg * (x - 0.0022), s + 0.001, h - 0.0125, h - 0.0058, 0.0036, l * 0.94);
      s -= l;
    }
    for (let i = 0; i < 4; i++) tooth(low, sg * (0.0021 + i * 0.0037), 0.195 - 0.0007 * i * i, -0.0095, -0.0016 - 0.0004 * i, 0.0019, 0.0013, sg * i * 0.18);
  }
  return [joinGeo(top), joinGeo(low)];
}
// 椎骨。x: 左右、a: 後ろ → 前（0 … L）、d: 背側。V: { L 長さ, r 椎体, c 脊柱管, sp: [高さ, 後ろへの傾き, 前後の半幅, 厚み], kind }
function vertebraSDF(x, a, d, V) {
  const ax = Math.abs(x), { L, r, c, kind } = V, m = a - L / 2, waist = 1 - 0.25 * bell(m, 0, L * 0.26), dc = r * 0.72 + c, y0 = dc + c;
  let q = smax(Math.hypot(ax / 1.14, d / 0.92) - r * waist, Math.abs(m) - L * 0.462, 0.0028); // 椎体
  q = smin(q, smax(Math.abs(Math.hypot(ax, d - dc) - c - 0.0019) - 0.0021, Math.abs(m + L * 0.03) - L * 0.32, 0.002), 0.003); // 椎弓
  const [sh, tilt, sw, st] = V.sp;
  if (sh > 0) { // 棘突起：先が少しふくらむ板
    const t = clamp((d - y0) / sh), off = m + L * 0.02 + Math.max(0, d - y0) * tilt;
    const w = sw * (1 - 0.27 * Math.sin(Math.PI * t) + 0.28 * (1 - t) * (1 - t)), k = smax(smax(ax - st * (0.85 + 0.6 * ease(0.75, 1, t)), Math.abs(off) - w, 0.0022), smax(d - y0 - sh + 0.0028 * (off / sw) ** 2, y0 - 0.004 - d, 0.002), 0.004);
    q = smin(q, k, 0.004);
  }
  if (kind === "neck") { // 頸椎：後ろ下へとがる翼と、前へ出る腹側の突起
    q = smin(q, sdTri(ax, a, d, [0.006, L * 0.12, 0], [0.006, L * 0.8, -0.001], [V.wing, -L * 0.1, -0.0105], 0.0036), 0.006);
    q = smin(q, sdTri(ax, a, d, [0.006, L * 0.45, -0.003], [0.006, L * 0.95, -0.004], [V.wing * 0.66, L * 1.0, -0.0155], 0.0032), 0.005);
  } else if (kind === "loin") // 腰椎：左右へ水平に長くのびる板
    q = smin(q, smax(smax(Math.abs(d + 0.0035 * ease(0.01, 0.045, ax)) - 0.003, Math.abs(m - 0.16 * (ax - 0.008)) - 0.0084 + 0.06 * Math.max(0, ax - 0.022), 0.002), ax - V.wing, 0.003), 0.005);
  else q = smin(q, sdCap(ax, m, d, [0.006, 0, r * 0.5], [0.0142, L * 0.02, r * 0.9], 0.0042, 0.0046), 0.004); // 胸椎：肋骨を受ける短い横突起
  for (const s of [-1, 1]) q = smin(q, sdCap(ax, m, d, [c + 0.0018, s * L * 0.2, dc + c * 0.65], [c + 0.0018 + V.zy * 0.5, s * L * 0.54, dc + c * 0.95 + (s < 0 ? 0.0018 : -0.0014)], 0.0036, 0.0032), 0.003); // 関節突起
  return q;
}
function atlasSDF(x, a, d, L) { // 環椎：太い輪と、左右へ広がる翼
  const ax = Math.abs(x), m = a - L * 0.5;
  let q = smax(Math.abs(Math.hypot(ax * 0.95, d - 0.0055) - 0.0132) - 0.0044, Math.abs(m) - L * 0.42, 0.003);
  q = smin(q, sdTri(ax, m, d, [0.012, L * 0.4, 0.001], [0.012, -L * 0.42, 0.001], [0.0295, -L * 0.5, -0.0065], 0.0026), 0.005);
  q = smin(q, sdTri(ax, m, d, [0.012, L * 0.4, 0.001], [0.0275, L * 0.12, -0.0045], [0.0295, -L * 0.5, -0.0065], 0.0026), 0.004);
  return smax(q, -Math.hypot(ax, d - 0.0055) + 0.0086, 0.002);
}
function axisSDF(x, a, d, L) { // 軸椎：歯突起と、船の竜骨のように長い棘突起
  const ax = Math.abs(x);
  let q = vertebraSDF(x, a, d, { L, r: 0.0098, c: 0.0058, sp: [0, 0, 0, 0], zy: 0.004, kind: "neck", wing: 0.0215 });
  q = smin(q, sdTri(x, a, d, [0, L * 0.02, 0.017], [0, L * 1.12, 0.019], [0, -L * 0.1, 0.0315], 0.0024), 0.004);
  q = smin(q, sdTri(x, a, d, [0, L * 1.12, 0.019], [0, -L * 0.1, 0.0315], [0, L * 0.98, 0.0295], 0.0024), 0.003);
  return smin(q, sdCap(ax, a, d, [0, L * 0.9, 0], [0, L * 1.26, 0.002], 0.0058, 0.0042), 0.003);
}
function sacrumSDF(x, y, z) { // 仙骨：4 つが癒合したくさび形。前の左右に翼
  const ax = Math.abs(x), t = clamp((-0.252 - z) / 0.092), yc = mix(0.6285, 0.6215, t), w = mix(0.0155, 0.007, t), h = mix(0.0098, 0.006, t);
  let d = smax(smax((Math.hypot(ax / w, (y - yc) / h) - 1) * Math.min(w, h), z + 0.252, 0.003), -0.344 - z, 0.003);
  d = smin(d, smax(sdEll(ax, y, z, 0.019, yc + 0.001, -0.268, 0.0165, 0.0078, 0.0165), z + 0.2525, 0.003), 0.006); // 仙骨翼
  const wave = 0.0022 * Math.cos((z + 0.263) * (TAU / 0.0225)); // 棘突起の並び
  d = smin(d, smax(smax(ax - 0.0025, y - (yc + 0.031 - 0.013 * t + wave), 0.0025), smax(yc - y, Math.abs(z + 0.297) - 0.041, 0.004), 0.002), 0.005);
  const hole = Math.abs(((z + 0.2745 + 0.01125) % 0.0225) - 0.0) - 0.01125; // 仙骨孔のくぼみ
  return smax(d, -Math.hypot(ax - w * 0.72, y - yc - h * 0.9, hole < 0 ? Math.min(0.006, 0.01125 + hole) : 0.006) + 0.0026, 0.002);
}
function poly2D(u, v, P) { // 多角形までの符号付き距離
  let d = 1e9, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], wx = u - P[i][0], wy = v - P[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    const a = v >= P[i][1], b = v < P[j][1], c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * Math.sqrt(d);
}
// 肩甲骨：扇形の板（上縁が広く、肩関節へ細い首でつながる）と、外へ立つ肩甲棘。輪郭は [y, z]
const SCAP = [[0.642, 0.186], [0.6525, 0.158], [0.649, 0.124], [0.6335, 0.101], [0.61, 0.0955], [0.577, 0.1305], [0.537, 0.193], [0.5165, 0.2205], [0.5145, 0.2325], [0.526, 0.2365], [0.56, 0.2345], [0.61, 0.222]];
const scapX = (y, z) => 0.0895 - 0.205 * Math.max(0, y - 0.515) + 0.006 * bell(y, 0.6, 0.05) - 0.03 * Math.max(0, 0.16 - z) - 0.005 * bell(z, 0.148, 0.028) * bell(y, 0.605, 0.041);
function scapulaSDF(x, y, z) {
  const p = poly2D(y, z, SCAP) - 0.0062, xp = scapX(y, z), th = 0.0025 + 0.0025 * bell(p, -0.004, 0.006) + 0.007 * ease(0.548, 0.518, y);
  let d = smax(p, Math.abs(x - xp) - th, 0.0032);
  const t = clamp((0.652 - y) / 0.118), zs = mix(0.162, 0.2245, t) + 0.006 * Math.sin(Math.PI * t), rise = 0.0175 * Math.sin(Math.PI * clamp(0.1 + 0.86 * t)) + 0.0015; // 肩甲棘：根元が広い稜
  const f = clamp((x - xp) / rise), ridge = smax(smax(Math.abs(z - zs + 0.004 * f) - 0.003 - 0.0034 * (1 - f) * (1 - f) - 0.0012 * ease(0.75, 1, f), x - xp - rise, 0.0025), smax(xp - x, Math.abs(y - 0.5915) - 0.0595, 0.004), 0.002);
  d = smin(d, ridge, 0.005);
  d = smin(d, sdEll(x, y, z, 0.0905, 0.5085, 0.2285, 0.0135, 0.0095, 0.0155), 0.005); // 関節窩
  return smax(d, -sdEll(x, y, z, 0.092, 0.4905, 0.2355, 0.014, 0.0155, 0.0165), 0.0015);
}
const mid3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const off3 = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];
function humerusSDF(x, y, z) {
  const [, H, E] = REST.front;
  let d = sdPath(x, y, z, [off3(H, 0, -0.014, 0.002), mid3(H, E, 0.45), off3(E, 0, 0.018, 0.003)], [0.0142, 0.0107, 0.0115]);
  d = smin(d, sdEll(x, y, z, H[0] - 0.001, H[1] + 0.002, H[2] - 0.006, 0.0142, 0.0148, 0.0155), 0.006); // 骨頭
  d = smin(d, sdEll(x, y, z, H[0] + 0.0065, H[1] + 0.003, H[2] + 0.0125, 0.0088, 0.0155, 0.01), 0.006); // 大結節
  d = smin(d, sdEll(x, y, z, H[0] - 0.009, H[1] - 0.001, H[2] + 0.0105, 0.0072, 0.011, 0.0085), 0.006);
  d = smin(d, sdCap(x, y, z, off3(H, 0.0085, -0.02, 0.0025), off3(H, 0.0085, -0.052, -0.02), 0.006, 0.0035), 0.006); // 三角筋粗面
  for (const s of [-1, 1]) d = smin(d, sdCap(x, y, z, off3(E, s * 0.004, 0, 0.001), off3(E, s * 0.0125, 0, 0.001), 0.0122, 0.0112), 0.003); // 顆
  d = smin(d, sdEll(x, y, z, E[0] + 0.0165, E[1] + 0.006, E[2] - 0.003, 0.0045, 0.009, 0.0095), 0.005);
  d = smin(d, sdEll(x, y, z, E[0] - 0.0165, E[1] + 0.006, E[2] - 0.003, 0.0045, 0.009, 0.0095), 0.005);
  return smax(d - 0.0024, -sdEll(x, y, z, E[0], E[1] + 0.0165, E[2] - 0.0145, 0.0062, 0.012, 0.0075), 0.003); // 肘頭窩
}
function radiusSDF(x, y, z) { // 橈骨と尺骨
  const [, , E, C] = REST.front, top = off3(E, 0, -0.0165, 0.0045), bot = off3(C, 0, 0.0185, -0.001), m = off3(mid3(top, bot, 0.45), 0, 0, 0.004);
  let d = sdPath(x, y, z, [top, m, bot], [0.0125, 0.0102, 0.0115]);
  d = smin(d, sdEll(x, y, z, top[0], top[1] + 0.002, top[2], 0.0182, 0.0078, 0.0115), 0.007);
  d = smin(d, sdEll(x, y, z, bot[0], bot[1] - 0.002, bot[2], 0.0165, 0.0105, 0.0122), 0.008);
  const o = off3(E, 0.002, 0.031, -0.0325); // 肘頭
  d = smin(d, sdPath(x, y, z, [o, off3(E, 0.002, 0.004, -0.0175), off3(E, 0.0045, -0.03, -0.0085), off3(mid3(E, C, 0.55), 0.0075, 0, -0.0075), off3(C, 0.0125, 0.012, -0.004)], [0.0082, 0.0075, 0.0052, 0.0036, 0.0045], 0.85, 0.004), 0.0015);
  d = smin(d, sdEll(x, y, z, o[0], o[1], o[2], 0.0078, 0.0092, 0.0092), 0.004);
  return smax(d - 0.0013, -(Math.hypot(y - E[1], z - E[2] - 0.001) - 0.0146), 0.0015); // 肘の関節面（上腕骨の顆を受ける）
}
const plateBone = (x, y, z, c, hx, hy, hz) => sdBox(x, y, z, c[0], c[1], c[2], hx, hy, hz, Math.min(hx, hy, hz) * 0.85);
function carpusSDF(x, y, z) { // 手根骨：上の列 3 つ、下の列 2 つ、後ろの副手根骨
  const C = REST.front[3];
  let d = 1e9;
  for (const i of [-1, 0, 1]) d = Math.min(d, plateBone(x, y, z, off3(C, i * 0.0105, 0.0052, 0.0005 - Math.abs(i) * 0.0012), 0.0049, 0.0048, 0.0108));
  for (const s of [-1, 1]) d = Math.min(d, plateBone(x, y, z, off3(C, s * 0.0078, -0.0055, 0.0005), 0.0073, 0.0045, 0.0104));
  return Math.min(d, sdEll(x, y, z, C[0] + 0.007, C[1] + 0.0065, C[2] - 0.0205, 0.0045, 0.0088, 0.0085));
}
function cannonSDF(front) { // 中手骨・中足骨（2 本が癒合した管骨）と種子骨
  const R = front ? REST.front : REST.hind, C = front ? R[3] : R[2], F = front ? R[4] : R[3], top = off3(C, 0, front ? -0.0165 : -0.0265, front ? 0 : 0.001), bot = off3(F, 0, 0.0125, 0);
  return (x, y, z) => {
    let d = sdPath(x, y, z, [top, mid3(top, bot, 0.5), bot], [0.0128, 0.0095, 0.0118], 0.9);
    d = smin(d, sdEll(x, y, z, top[0], top[1] + 0.001, top[2], 0.0148, 0.0078, 0.0132), 0.007);
    d = smin(d, sdEll(x, y, z, bot[0], bot[1] + 0.001, bot[2], 0.0145, 0.0098, 0.0112), 0.007);
    const ax = Math.abs(x - F[0]);
    d = smin(d, sdCap(ax, y, z, [0.0045, F[1], F[2]], [0.0118, F[1], F[2]], 0.0102, 0.0096), 0.002);
    d = smax(d, -sdCap(ax, y, z, [0, F[1] - 0.012, F[2]], [0, F[1] + 0.006, F[2]], 0.0022, 0.0018), 0.0015); // 二つの滑車の間
    d = smax(d, -sdCap(ax, y, z, [0, F[1] + 0.02, F[2] + 0.0095], [0, C[1] - 0.03, C[2] + 0.0098], 0.0008, 0.0007), 0.0015); // 癒合の溝
    return Math.min(d, sdEll(ax, y, z, 0.0075, F[1] + 0.0025, F[2] - 0.0148, 0.0046, 0.0068, 0.0042));
  };
}
function phalanxSDF(front) { // 基節骨と中節骨（指は 2 本）
  const R = front ? REST.front : REST.hind, F = front ? R[4] : R[3], P = front ? R[5] : R[4];
  return (x, y, z) => {
    const ax = Math.abs(x - F[0]), a = [0.0082, F[1] - 0.0115, F[2] + (P[2] - F[2]) * 0.22], b = [0.0112, mix(F[1], P[1], 0.66), mix(F[2], P[2], 0.68)], c = [0.0122, P[1] - 0.002, P[2] + 0.002];
    const bone = (p, q, r) => { const m = mid3(p, q, 0.5); return smin(sdPath(ax, y, z, [p, m, q], [r, r * 0.8, r * 0.94]), sdEll(ax, y, z, p[0], p[1], p[2], r * 1.12, r * 0.92, r * 1.18), 0.003); };
    return Math.min(bone(a, mid3(a, b, 0.9), 0.0068), bone(mid3(b, c, 0.12), mid3(b, c, 0.92), 0.0064));
  };
}
function pelvisSDF(x, y, z) {
  const ax = Math.abs(x), A = off3(REST.hind[0], -0.0035, 0, 0);
  // 腸骨翼：外側の寛結節から内側の仙結節へ広がる板
  const TC = [0.086, 0.6165, -0.2375], TS = [0.0235, 0.6635, -0.2835], NK = [0.0615, 0.585, -0.2935];
  let d = sdPath(ax, y, z, [TC, [0.06, 0.6485, -0.2445], TS], [0.0098, 0.0066, 0.0078]);
  const u = unit([TS[0] - TC[0], TS[1] - TC[1], TS[2] - TC[2]]), w0 = [NK[0] - TC[0], NK[1] - TC[1], NK[2] - TC[2]], k = dot(w0, u), v = unit([w0[0] - u[0] * k, w0[1] - u[1] * k, w0[2] - u[2] * k]), n = cross(u, v);
  const px = ax - TC[0], py = y - TC[1], pz = z - TC[2], pu = px * u[0] + py * u[1] + pz * u[2], pv = px * v[0] + py * v[1] + pz * v[2], pn = px * n[0] + py * n[1] + pz * n[2], W = Math.hypot(TS[0] - TC[0], TS[1] - TC[1], TS[2] - TC[2]);
  d = smin(d, smax(poly2D(pu, pv, [[0, 0], [W * 0.45, -0.009], [W, 0], [W * 0.62, 0.028], [k + 0.007, 0.055], [k - 0.007, 0.055], [W * 0.14, 0.022]]), Math.abs(pn + 0.006 * Math.sin(Math.PI * clamp(pu / W))) - 0.0042, 0.003), 0.007);
  d = smin(d, sdPath(ax, y, z, [off3(NK, 0, 0.006, 0.002), A], [0.0112, 0.0138], 0.85), 0.009); // 腸骨体
  d = smin(d, sdEll(ax, y, z, A[0] - 0.002, A[1], A[2], 0.0115, 0.0178, 0.0178), 0.006);
  // 坐骨・恥骨。間に閉鎖孔が残る
  d = smin(d, sdPath(ax, y, z, [off3(A, -0.004, 0.003, -0.012), [0.0505, 0.5575, -0.36], [0.0445, 0.567, -0.389]], [0.0098, 0.0082, 0.0098], 0.8, 0.004), 0.006);
  d = smin(d, sdPath(ax, y, z, [[0.0445, 0.569, -0.39], [0.037, 0.548, -0.389], [0.012, 0.526, -0.378]], [0.0078, 0.006, 0.0058], 1, 0.004), 0.006);
  d = smin(d, sdPath(ax, y, z, [off3(A, -0.007, -0.006, 0.004), [0.032, 0.524, -0.313], [0.004, 0.514, -0.32]], [0.0088, 0.006, 0.0062], 1, 0.004), 0.006);
  d = smin(d, sdPath(ax, y, z, [[0.0035, 0.514, -0.32], [0.0035, 0.518, -0.35], [0.0055, 0.525, -0.378]], [0.0062, 0.0055, 0.006], 1), 0.005); // 結合部
  return smax(d, -sdEll(ax, y, z, REST.hind[0][0] + 0.004, REST.hind[0][1], REST.hind[0][2], 0.0125, 0.0132, 0.0132), 0.002); // 寛骨臼
}
function femurSDF(x, y, z) {
  const [H, S] = REST.hind, T = off3(H, 0.0215, 0.007, -0.003), k = off3(S, 0, 0.022, 0.001);
  let d = sdPath(x, y, z, [off3(H, 0.0165, -0.012, 0.002), off3(mid3(H, S, 0.5), 0.004, 0, 0.004), k], [0.0138, 0.0115, 0.0128]);
  d = smin(d, sdEll(x, y, z, H[0] + 0.002, H[1], H[2], 0.0118, 0.012, 0.012), 0.003); // 骨頭
  d = smin(d, sdCap(x, y, z, off3(H, 0.004, 0, 0), off3(H, 0.0165, -0.006, 0), 0.0082, 0.0098), 0.005); // 骨頸
  d = smin(d, sdEll(x, y, z, T[0], T[1], T[2], 0.0088, 0.0155, 0.0125), 0.006); // 大転子
  d = smin(d, sdCap(x, y, z, off3(S, 0, 0.026, 0.0065), off3(S, 0, 0.006, 0.0135), 0.0095, 0.0095), 0.006); // 滑車
  for (const s of [-1, 1]) d = smin(d, sdEll(x, y, z, S[0] + s * 0.0108, S[1] + 0.0035, S[2] - 0.0035, 0.0092, 0.0125, 0.0158), 0.003);
  d = smax(d, -sdCap(x, y, z, off3(S, 0, 0.0, -0.022), off3(S, 0, -0.012, 0), 0.0045, 0.0035), 0.002);
  return Math.min(d - 0.0026, sdEll(x, y, z, S[0], S[1] + 0.017, S[2] + 0.0305, 0.0112, 0.0155, 0.0075)); // 膝蓋骨
}
function tibiaSDF(x, y, z) {
  const [, S, H] = REST.hind, top = off3(S, 0, -0.019, -0.006), bot = off3(H, 0, 0.0195, 0.0075), m = mid3(top, bot, 0.5);
  let d = sdPath(x, y, z, [top, m, bot], [0.0145, 0.0101, 0.0112]);
  d = smin(d, sdEll(x, y, z, top[0], top[1] + 0.0035, top[2] + 0.001, 0.0205, 0.0068, 0.0168), 0.007);
  d = smin(d, sdCap(x, y, z, off3(top, 0.001, 0, 0.0145), off3(mid3(top, bot, 0.36), 0.001, 0, 0.007), 0.0068, 0.0045), 0.006); // 脛骨稜
  d = smin(d, sdEll(x, y, z, bot[0], bot[1] - 0.002, bot[2] + 0.001, 0.0152, 0.0095, 0.0112), 0.007);
  return smin(d - 0.0015, sdCap(x, y, z, off3(top, 0.0185, -0.004, -0.004), off3(top, 0.017, -0.026, -0.008), 0.0036, 0.0022), 0.003); // 退化した腓骨
}
function tarsusSDF(x, y, z) { // 踵骨・距骨と、その下の薄い足根骨
  const H = REST.hind[2], K = off3(H, 0.0025, 0.0325, -0.0225);
  let d = sdPath(x, y, z, [K, off3(H, 0.004, 0.006, -0.0105), off3(H, 0.0045, -0.008, -0.006)], [0.0088, 0.0082, 0.0085], 0.85, 0.004);
  d = smin(d, sdEll(x, y, z, K[0], K[1], K[2], 0.0088, 0.0082, 0.0098), 0.004);
  d = Math.min(d, smin(sdEll(x, y, z, H[0] - 0.003, H[1] + 0.0055, H[2] + 0.0035, 0.012, 0.0098, 0.0105), sdEll(x, y, z, H[0] - 0.003, H[1] - 0.0055, H[2] + 0.003, 0.0112, 0.0075, 0.0098), 0.003));
  return Math.min(d, plateBone(x, y, z, off3(H, 0, -0.0165, 0.0005), 0.0138, 0.0036, 0.0115));
}
// 肋骨・肋軟骨・胸骨の並び
const STERNUM = [[0.45, 0.29], [0.421, 0.262], [0.398, 0.233], [0.381, 0.202], [0.368, 0.168], [0.36, 0.133], [0.355, 0.098], [0.354, 0.064], [0.358, 0.03]]; // [y, z]
const SPINE = loftTable([ // 椎体の中心の高さと棘突起の先の高さ。[z, 椎体, 棘突起の先, 1]
  [-0.255, 0.6285, 0.6655, 1], [-0.2, 0.6285, 0.6645, 1], [-0.12, 0.6245, 0.656, 1], [-0.05, 0.6195, 0.6515, 1], [0.02, 0.6115, 0.6525, 1], [0.08, 0.6005, 0.6615, 1], [0.13, 0.5905, 0.671, 1], [0.18, 0.5795, 0.6725, 1], [0.225, 0.567, 0.656, 1], [0.255, 0.558, 0.632, 1],
]);
const THORAX_Z = Array.from({ length: 14 }, (_, i) => 0.2535 - 0.0252 * i), LUMBAR_Z = Array.from({ length: 7 }, (_, i) => THORAX_Z[13] - 0.02745 * i);
function ribPath(i) { // 右の肋骨 i（0 … 12）の道筋。戻り値 { bone: 点列, cart: 肋軟骨の点列 }
  const k = i / 12, z0 = (THORAX_Z[i] + THORAX_Z[i + 1]) / 2 + 0.006, y0 = SPINE.at(z0, 0), W = [0.044, 0.058, 0.0705, 0.0825, 0.094, 0.1045, 0.1135, 0.1205, 0.126, 0.1295, 0.1305, 0.1285, 0.1215][i];
  const st = Math.min(i, 7), sy = mix(STERNUM[st][0], STERNUM[st + 1][0], 0.35), sz = mix(STERNUM[st][1], STERNUM[st + 1][1], 0.35);
  const low = i < 8 ? sy : [0.362, 0.369, 0.381, 0.4, 0.43][i - 8], yc = (y0 + 0.012 + low) / 2, H = (y0 + 0.012 - low) / 2;
  const back = mix(0.012, 0.094, Math.pow(k, 1.35)), zEnd = i < 8 ? sz - 0.012 - 0.034 * k : [0.022, -0.012, -0.048, -0.084, -0.118][i - 8];
  const phi1 = i < 8 ? mix(2.42, 2.36, k) : [2.4, 2.38, 2.35, 2.31, 2.24][i - 8], bone = [];
  bone.push([0.0105, y0 + 0.001, z0 + 0.004], [0.02, y0 + 0.0085, z0]);
  for (let j = 0; j <= 13; j++) {
    const u = j / 13, a = mix(0.33 + 0.1 * (1 - k), phi1, u), sn = Math.sin(a);
    bone.push([Math.max(0.026, W * Math.pow(sn, 0.72)), yc + H * Math.cos(a) * (1 + 0.03 * sn), mix(z0, zEnd, ease(0.1, 1.15, u)) - back * Math.sin(Math.PI * Math.pow(u, 0.86)) * 0.92]);
  }
  const e = bone[bone.length - 1], cart = [e];
  if (i < 8) cart.push([mix(e[0], 0.006, 0.38), mix(e[1], sy, 0.62) - 0.004, mix(e[2], sz, 0.36)], [mix(e[0], 0.006, 0.75), mix(e[1], sy, 0.97) - 0.002, mix(e[2], sz, 0.72)], [0.0075, sy + 0.001, sz]);
  return { bone, cart };
}
function ribbonGeo(path, wide, thick, face, sides = 10, sub = 5) { // 平たい棒。wide(t)・thick(t) は半分の幅と厚み、face(p, t) は板の表の向き
  const pts = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(path.length - 1, i + 2)];
    for (let j = 0; j < sub; j++) { const t = j / sub, t2 = t * t, t3 = t2 * t; pts.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  pts.push(path[path.length - 1]);
  const n = pts.length - 1;
  return gridGeo(n, sides, (r, c) => {
    const t = r / n, p = pts[r], T = unit([0, 1, 2].map((q) => pts[Math.min(n, r + 1)][q] - pts[Math.max(0, r - 1)][q]));
    let f = face(p, t);
    const k = dot(f, T);
    f = unit(f.map((v, q) => v - T[q] * k));
    const s = cross(f, T), a = (c / sides) * TAU, cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 14)));
    return p.map((v, q) => v + (f[q] * Math.cos(a) * thick(t) + s[q] * Math.sin(a) * wide(t)) * cap);
  }, { closed: true });
}
// 静止姿勢で骨格全体から遮蔽を計算する。広い範囲は粗い格子で調べ、
// 骨同士が接する部分から胸郭の内側まで、距離に応じた陰影を頂点色へ焼き込む。
function shadeSkeleton(parts) {
  const meshes = Object.values(parts).map(({ P, N, C, I }) => {
    const areas = new Float32Array(P.length / 3);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2];
      const r = P[c] - P[a], s = P[c + 1] - P[a + 1], t = P[c + 2] - P[a + 2];
      const area = Math.hypot(y * t - z * s, z * r - x * t, x * s - y * r) / 6;
      for (let j = i; j < i + 3; j++) areas[I[j]] += area;
    }
    return { P, N, C, areas, shade: new Float32Array(areas.length) };
  });
  for (const h of [0.0035, 0.006, 0.01, 0.017, 0.029, 0.05, 0.085]) {
    const nx = Math.ceil(0.3 / h) + 8, ny = Math.ceil(0.86 / h) + 8, nz = Math.ceil(1 / h) + 8;
    const grid = new Float32Array(nx * ny * nz), k = 1 / h;
    for (const { P, areas } of meshes) for (let i = 0; i < P.length; i += 3) {
      const area = areas[i / 3] * k * k;
      if (area > 0) voxelDensity(grid, nx, ny, P[i] * k + nx / 2, P[i + 1] * k + 4, (P[i + 2] + 0.42) * k + 4, area);
    }
    for (const { P, N, shade } of meshes) for (let i = 0; i < P.length; i += 3) {
      const a = voxelDensity(grid, nx, ny, P[i] * k + nx / 2 + 1.65 * N[i], P[i + 1] * k + 4 + 1.65 * N[i + 1], (P[i + 2] + 0.42) * k + 4 + 1.65 * N[i + 2], 0);
      shade[i / 3] += Math.min(0.75, Math.max(0, a - 0.045)) * (h > 0.03 ? 0.4 : 0.7);
    }
  }
  for (const { C, N, shade } of meshes) for (let i = 0; i < shade.length; i++) {
    const dim = shade[i] + 0.54 * Math.max(0, 0.08 - N[3 * i + 1]);
    C[i * 4] *= 0.08 + 0.92 * Math.exp(-dim);
    C[i * 4 + 1] *= 0.055 + 0.945 * Math.exp(-dim * 1.18);
    C[i * 4 + 2] *= 0.04 + 0.96 * Math.exp(-dim * 1.37);
  }
  return parts;
}
const BONE_COL = { ivory: lin("#ebddc7"), stain: lin("#bc905e"), deep: lin("#53331e"), cart: lin("#ddc9ae"), tooth: lin("#ece4d3") };
// 骨格の頂点データを作る。戻り値 { bone, cart, teeth }
function buildSkeletonGeo() {
  const bones = [], carts = [];
  // 骨の色：表面から少し離れた点の距離を調べ、くぼみ・関節のすき間ほど暗い茶色に沈める。面には黄ばみと細かい筋
  const inBody = (x, y, z, n) => clamp(0.5 - 0.5 * unit([x * 1.4, y - 0.52, 0]).reduce((q, v, k) => q + v * n[k], 0) * 1.3) * ease(-0.27, -0.2, z) * ease(0.29, 0.24, z) * ease(0.34, 0.37, y); // 胸腔の内側を向く面
  const shade = (g, sdf, base = BONE_COL.ivory) => paint(g, (x, y, z, n) => {
    let o = 0;
    for (const [h, w] of [[0.003, 0.42], [0.009, 0.35]]) o += w * clamp((h - sdf(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h);
    if (sdf === craniumSDF) {
      // 前頭骨・鼻骨の縫合線。細かな凹凸と位置の揺らぎを加える。
      const u = faceS(y, z), h = faceH(y, z), ax = Math.abs(x);
      const seam = 0.002 * (noise3(x * 340, u * 470, h * 480) - 0.5);
      const ridge = Math.min(Math.abs(x + seam), Math.abs(u - 0.078 + ax * 0.36 + seam) + Math.max(0, ax - 0.024));
      const nasal = Math.abs(ax - 0.019 + (u - 0.08) * 0.1 + seam) + Math.max(0, 0.071 - u);
      o += ease(0.017, 0.043, h) * (0.45 * bell(ridge, 0, 0.00088) + 0.29 * bell(nasal, 0, 0.001));
    }
    const s = noise3(x * 90, y * 60, z * 90), f = noise3(x * 490, y * 310, z * 490), a = clamp(1.04 - o, 0.1, 1);
    return mix3(BONE_COL.deep, mix3(base, BONE_COL.stain, clamp(0.22 * ease(0.45, 0.9, s) + 0.29 * (f - 0.34) + 0.17 * ease(0.75, 0.93, f))), Math.pow(a, 0.8));
  });
  const add = (sdf, lo, hi, h, w, both = true, base) => { // 右側の骨を作り、左へ写す
    const g = shade(surfaceNets(sdf, lo, hi, h), sdf, base);
    const w2 = (v, s) => (typeof v === "string" ? BONE[v.replace("*", s)] : v);
    if (both) { const m = mirrorX(g); m.C = g.C.slice(); bones.push(bindTo(m, w2(w, "L"))); }
    bones.push(bindTo(g, w2(w, "R")));
  };
  const axial = (z) => { // 体幹の椎骨・肋骨の重み（ひとつの骨の中では同じ値にして、形を崩さない）
    const a = ease(-0.13, 0.07, z), b = ease(-0.27, -0.09, z), w = [a, b * (1 - a), 1 - b], sum = w[0] + w[1] + w[2];
    return (p, bi, bw, o) => { for (let k = 0; k < 3; k++) (bi[o + k] = [BONE.chest, BONE.loin, BONE.pelvis][k]), (bw[o + k] = w[k] / sum); };
  };
  const pad = (O, A, r, l, w, color = mix3(BONE_COL.cart, BONE_COL.stain, 0.16)) => { // 関節の軟骨・椎間板：骨と骨の間を埋める暗い円盤
    const D = unit(cross([1, 0, 0], A)), X = cross(A, D), g = gridGeo(8, 14, (i, j) => { const t = (i / 8) * Math.PI, a = (j / 14) * TAU, q = Math.sin(t) * r, u = Math.cos(t) * l; return [0, 1, 2].map((k) => O[k] + A[k] * u + (X[k] * Math.cos(a) + D[k] * Math.sin(a)) * q); }, { closed: true, flip: true, color: () => color });
    carts.push(bindTo(g, w));
  };
  const place = (sdfL, lo, hi, h, O, A, w) => { // 椎骨の座標（x, 前後, 背側）で作って、位置 O・前向き A に置く
    const g = shade(surfaceNets(sdfL, lo, hi, h), sdfL), D = [0, A[2], -A[1]];
    for (const K of ["P", "N"]) { const a = g[K]; for (let i = 0; i < a.length; i += 3) { const [x, u, d] = [a[i], a[i + 1], a[i + 2]]; for (let k = 0; k < 3; k++) a[i + k] = (k === 0 ? x : 0) + A[k] * u + D[k] * d + (K === "P" ? O[k] : 0); } }
    for (let i = 0; i < g.I.length; i += 3) { const t = g.I[i + 1]; g.I[i + 1] = g.I[i + 2]; g.I[i + 2] = t; } // 座標の並びが裏返るので面の向きを直す
    bones.push(bindTo(g, w));
  };
  // 頭蓋・下顎・歯
  add(craniumSDF, [-0.072, 0.69, 0.31], [0.072, 0.845, 0.56], 0.00136, "head", false);
  add(mandibleSDF, [-0.055, 0.665, 0.34], [0.055, 0.805, 0.555], 0.0015, "jaw", false);
  const [up, low] = teethGeo();
  for (const g of [up, low]) paint(g, (x, y, z) => mix3(BONE_COL.tooth, BONE_COL.stain, 0.25 * noise3(x * 500, y * 200, z * 500)));
  const teeth = joinGeo([bindTo(up, BONE.head), bindTo(low, BONE.jaw)]);
  // 頸椎
  const nk = REST.neck;
  for (let i = 0; i < 7; i++) {
    const O = nk[i], A = unit([0, nk[i + 1][1] - O[1], nk[i + 1][2] - O[2]]), L = Math.hypot(nk[i + 1][1] - O[1], nk[i + 1][2] - O[2]), w = BONE.c7 + i;
    if (i === 6) place((x, a, d) => atlasSDF(x, a, d, L), [-0.035, -0.012, -0.018], [0.035, L + 0.012, 0.028], 0.0019, O, A, w);
    else if (i === 5) place((x, a, d) => axisSDF(x, a, d, L), [-0.026, -0.01, -0.014], [0.026, L * 1.34, 0.036], 0.0019, O, A, w);
    else {
      pad(O, A, 0.0125, 0.0045, w);
      const V = { L, r: 0.0132, c: 0.0062, sp: [[0.03, 0.021, 0.015, 0.012, 0.01][i], [0.35, 0.1, -0.1, -0.2, -0.25][i], L * [0.24, 0.25, 0.27, 0.29, 0.31][i], 0.0031], zy: 0.0085, kind: "neck", wing: [0.032, 0.0355, 0.0345, 0.033, 0.031][i] };
      place((x, a, d) => vertebraSDF(x, a, d, V), [-0.042, -0.014, -0.026], [0.042, L + 0.015, 0.056], 0.0019, O, A, w);
    }
  }
  // 胸椎・腰椎
  const col = [...THORAX_Z, ...LUMBAR_Z.slice(1)];
  for (let i = 0; i < 19; i++) {
    const z1 = col[i], z0 = col[i + 1], O = [0, SPINE.at(z0, 0), z0], q = [0, SPINE.at(z1, 0), z1], L = Math.hypot(q[1] - O[1], q[2] - O[2]), A = unit([0, q[1] - O[1], q[2] - O[2]]), thor = i < 13, zm = (z0 + z1) / 2;
    const r = thor ? 0.0112 : 0.0124, c = thor ? 0.0048 : 0.0052, base = r * 0.72 + 2 * c, tall = SPINE.at(zm, 1) - SPINE.at(zm, 0) - base, k = i / 12;
    const V = thor ? { L, r, c, sp: [tall, 0.62 * (1 - ease(0.15, 0.85, k)) + 0.05, 0.0072 + 0.002 * k, 0.0033], zy: 0.002, kind: "rib" }
      : { L, r, c, sp: [tall + 0.001, -0.12, 0.0098, 0.0036], zy: 0.0052, kind: "loin", wing: 0.0475 - 0.0035 * Math.abs(i - 15.5) };
    const ex = thor ? 0.018 : 0.05, rise = thor ? tall * 0.7 + 0.012 : 0.02;
    place((x, a, d) => vertebraSDF(x, a, d, V), [-ex, -(thor ? rise : 0.012), -0.016], [ex, L + 0.014, tall + base + 0.004], 0.002, O, A, axial(zm));
    pad(O, A, r * 0.95, 0.0042, axial(z0));
  }
  add(sacrumSDF, [-0.04, 0.6, -0.35], [0.04, 0.672, -0.245], 0.0019, "pelvis", false);
  // 尾椎 16
  const tp = REST.tail, tl = tp.length - 1;
  for (let i = 0; i < 16; i++) {
    const f0 = (i / 16) * tl, f1 = ((i + 0.86) / 16) * tl, at = (f) => { const a = Math.min(tl - 1, Math.floor(f)); return mid3(tp[a], tp[a + 1], f - a); }, p = at(f0), q = at(f1), r = mix(0.0068, 0.0026, i / 15), wing = i < 6 ? 0.006 * (1 - i / 6) : 0;
    const t = clamp((f0 + f1) / 2 - 0.5, 0, 5), b = Math.floor(t), fr = t - b;
    const sdf = (x, y, z) => { const m = mid3(p, q, 0.5); let d = smin(sdCap(x, y, z, p, q, r * 0.8, r * 0.75), sdEll(x, y, z, p[0], p[1], p[2], r * 1.12, r * 0.75, r * 1.05), 0.002); d = smin(d, sdEll(x, y, z, q[0], q[1], q[2], r * 1.02, r * 0.7, r * 0.95), 0.002); return wing ? smin(d, sdEll(Math.abs(x), y, z, r + wing * 0.4, m[1], m[2], wing + 0.002, 0.0028, 0.0028), 0.002) : d; };
    const e = r * 1.5 + wing + 0.004, lo = [-e, Math.min(p[1], q[1]) - e, Math.min(p[2], q[2]) - e], hi = [e, Math.max(p[1], q[1]) + e, Math.max(p[2], q[2]) + e];
    bones.push(bindTo(shade(surfaceNets(sdf, lo, hi, i < 8 ? 0.0016 : 0.0012), sdf), (pp, bi, bw, o) => { (bi[o] = BONE.t0 + b), (bw[o] = 1 - fr), (bi[o + 1] = BONE.t0 + Math.min(5, b + 1)), (bw[o + 1] = fr); }));
  }
  // 肋骨 13 対・肋軟骨・胸骨
  const dorsal = (p) => [p[0], (p[1] - 0.5) * 0.55, 0.0];
  const tint = (g, base) => paint(g, (x, y, z, n) => mix3(mix3(base, BONE_COL.stain, clamp(0.28 * ease(0.45, 0.9, noise3(x * 90, y * 60, z * 90)) + 0.2 * noise3(x * 260, y * 130, z * 260))), BONE_COL.deep, 0.5 * inBody(x, y, z, n)));
  const put = (list, g, w) => { const m = mirrorX(g); m.C = g.C.slice(); list.push(bindTo(g, w), bindTo(m, w)); };
  const ends = [];
  for (let i = 0; i < 13; i++) {
    const { bone, cart } = ribPath(i), w = axial((THORAX_Z[i] + THORAX_Z[i + 1]) / 2), k = i / 12;
    put(bones, tint(ribbonGeo(bone, (t) => mix(0.005, 0.0092, ease(0, 0.4, t)) * (1 + 0.1 * ease(0.8, 1, t)) * (1 - 0.2 * k), (t) => mix(0.0045, 0.0032, ease(0, 0.3, t)), dorsal, 16, 12), BONE_COL.ivory), w);
    if (i < 8) put(carts, tint(ribbonGeo(cart, () => 0.0068, () => 0.0034, (p) => [p[0], -0.05, 0], 12, 10), BONE_COL.cart), w);
    ends.push(bone[bone.length - 1]);
  }
  { // 肋骨弓：後ろの 5 対の先をつないで胸骨へ
    const e7 = ribPath(7).cart, arch = [ends[12], ends[11], ends[10], ends[9], ends[8], mid3(ends[7], e7[2], 0.55), e7[2]].map((p, i) => [p[0], p[1] - (i && i < 5 ? 0.003 : 0), p[2]]);
    put(carts, tint(ribbonGeo(arch, () => 0.0058, () => 0.0034, (p) => [p[0], -0.05, 0], 8, 7), BONE_COL.cart), axial(0.02));
  }
  for (let i = 0; i < 7; i++) { // 胸骨柄と胸骨片
    const a = [0, ...STERNUM[i]], b = [0, ...STERNUM[i + 1]], p = mid3(a, b, 0.07), q = mid3(a, b, 0.93), w = i < 2 ? 0.0062 : 0.0098, r = i < 2 ? 0.0088 : 0.0062;
    const sdf = (x, y, z) => { const m = mid3(p, q, 0.5); return smax(sdCap(x * (0.0075 / w), y, z, p, q, 0.0075, 0.0075) * 0.9, -(Math.abs(Math.abs(x) - w - 0.006) - 0.0) + 0.006 - 0.0022 * bell(Math.hypot(y - m[1], z - m[2]), 0, 0.007), 0.002) + (r < 0.007 ? 0.0012 : 0); };
    bones.push(bindTo(shade(surfaceNets(sdf, [-0.02, Math.min(p[1], q[1]) - 0.014, Math.min(p[2], q[2]) - 0.014], [0.02, Math.max(p[1], q[1]) + 0.014, Math.max(p[2], q[2]) + 0.014], 0.0021), sdf), BONE.chest));
  }
  carts.push(bindTo(tint(ribbonGeo([[0, ...STERNUM[7]], [0, 0.3555, 0.047], [0, ...STERNUM[8]]], (t) => 0.0085 + 0.006 * ease(0.4, 0.9, t), () => 0.0022, () => [0, -1, 0], 10, 6), BONE_COL.cart), BONE.chest)); // 剣状軟骨
  // 前肢
  for (const [k, r, l, w] of [[1, 0.0135, 0.009, "scapula"], [2, 0.0135, 0.009, "radius"], [3, 0.0135, 0.012, "cannon"], [4, 0.0112, 0.008, "cannon"], [5, 0.009, 0.007, "pastern"]]) for (const s of [-1, 1]) { const p = REST.front[k]; pad([s * p[0], p[1], p[2]], [0, 1, 0], r, l, BONE[(s < 0 ? "L" : "R") + "F" + w]); }
  for (const [k, r, l, w] of [[1, 0.0165, 0.0115, "tibia"], [2, 0.0118, 0.016, "cannon"], [3, 0.0112, 0.008, "cannon"], [4, 0.009, 0.007, "pastern"]]) for (const s of [-1, 1]) { const p = REST.hind[k]; pad([s * p[0], p[1] - (k === 1 ? 0.007 : 0), p[2]], [0, 1, 0], r, l, BONE[(s < 0 ? "L" : "R") + "H" + w]); }
  add(scapulaSDF, [0.045, 0.49, 0.075], [0.115, 0.67, 0.255], 0.0015, "*Fscapula");
  { // 肩甲軟骨：上縁の外へ薄く続く
    const g = tint(ribbonGeo([[0.644, 0.187], [0.657, 0.158], [0.652, 0.122], [0.6335, 0.098]].map(([y, z]) => [scapX(y, z), y, z]), () => 0.0068, () => 0.0019, () => [1, 0.2, 0], 8, 6), BONE_COL.cart), m = mirrorX(g);
    m.C = g.C.slice();
    carts.push(bindTo(g, BONE.RFscapula), bindTo(m, BONE.LFscapula));
  }
  add(humerusSDF, [0.062, 0.348, 0.145], [0.118, 0.512, 0.268], 0.0019, "*Fhumerus");
  add(radiusSDF, [0.045, 0.21, 0.125], [0.112, 0.42, 0.24], 0.0019, "*Fradius");
  add(carpusSDF, [0.048, 0.198, 0.184], [0.092, 0.232, 0.236], 0.0014, "*Fcannon");
  add(cannonSDF(true), [0.044, 0.062, 0.194], [0.092, 0.208, 0.238], 0.0018, "*Fcannon");
  add(phalanxSDF(true), [0.042, 0.022, 0.205], [0.09, 0.08, 0.262], 0.0015, "*Fpastern");
  // 後肢
  add(pelvisSDF, [-0.095, 0.498, -0.412], [0.095, 0.678, -0.225], 0.002, "pelvis", false);
  add(femurSDF, [0.052, 0.385, -0.34], [0.112, 0.585, -0.218], 0.0019, "*Hfemur");
  add(tibiaSDF, [0.055, 0.238, -0.385], [0.118, 0.402, -0.235], 0.0019, "*Htibia");
  add(tarsusSDF, [0.058, 0.208, -0.408], [0.102, 0.285, -0.345], 0.0016, "*Hcannon");
  add(cannonSDF(false), [0.056, 0.062, -0.395], [0.104, 0.222, -0.35], 0.0018, "*Hcannon");
  add(phalanxSDF(false), [0.056, 0.022, -0.385], [0.104, 0.08, -0.334], 0.0015, "*Hpastern");
  return shadeSkeleton({ bone: joinGeo(bones), cart: joinGeo(carts), teeth });
}

// ============================================================
// 行列（16 要素、行ベクトル p' = p·M。Babylon の Matrix と同じ並び）
// ============================================================
const mat = {
  mul(a, b, o = new Float64Array(16)) {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + a[r * 4 + 3] * b[12 + c];
    return o;
  },
  // 点 J を中心に、軸 a（単位）のまわりへ角 t（右ねじの式。x 軸で正 = 前下がり）
  about(J, a, t) {
    const c = Math.cos(t), s = Math.sin(t), k = 1 - c, [x, y, z] = a, m = new Float64Array(16);
    m[0] = c + x * x * k; m[1] = z * s + x * y * k; m[2] = -y * s + x * z * k;
    m[4] = -z * s + y * x * k; m[5] = c + y * y * k; m[6] = x * s + y * z * k;
    m[8] = y * s + z * x * k; m[9] = -x * s + z * y * k; m[10] = c + z * z * k;
    for (let i = 0; i < 3; i++) m[12 + i] = J[i] - (J[0] * m[i] + J[1] * m[4 + i] + J[2] * m[8 + i]);
    m[15] = 1;
    return m;
  },
  move(x, y, z) { const m = new Float64Array(16); m[0] = m[5] = m[10] = m[15] = 1; m[12] = x; m[13] = y; m[14] = z; return m; },
  at(m, p) { return [p[0] * m[0] + p[1] * m[4] + p[2] * m[8] + m[12], p[0] * m[1] + p[1] * m[5] + p[2] * m[9] + m[13], p[0] * m[2] + p[1] * m[6] + p[2] * m[10] + m[14]]; },
  dir(m, p) { return [p[0] * m[0] + p[1] * m[4] + p[2] * m[8], p[0] * m[1] + p[1] * m[5] + p[2] * m[9], p[0] * m[2] + p[1] * m[6] + p[2] * m[10]]; },
};
const AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1];
// 骨 1 本ぶんの行列：静止の両端 A0→B0 を、いまの A→B へ重ねる。side はいまの「右」の向き
function boneMatrix(A0, B0, A, B, side) {
  const y0 = unit([B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]]), z0 = unit(cross(AX, y0)), x0 = cross(y0, z0);
  const y1 = unit([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), z1 = unit(cross(side, y1)), x1 = cross(y1, z1), m = new Float64Array(16);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) m[i * 4 + k] = x0[i] * x1[k] + y0[i] * y1[k] + z0[i] * z1[k];
  for (let k = 0; k < 3; k++) m[12 + k] = A[k] - (A0[0] * m[k] + A0[1] * m[4 + k] + A0[2] * m[8 + k]);
  m[15] = 1;
  return m;
}

// ============================================================
// 歩様。offset は 1 周期の中で足が着く時刻、duty は接地している割合、half は接地中に足が前後へ動く幅の半分 [m]
// ============================================================
const GAIT = {
  walk: { cycle: 0.94, duty: 0.63, half: 0.186, offset: { LH: 0, LF: 0.25, RH: 0.5, RF: 0.75 }, lift: { F: 0.05, H: 0.045 } }, // 左後 → 左前 → 右後 → 右前の 4 拍子
  run: { cycle: 0.385, duty: 0.3, half: 0.2, offset: { LH: 0, LF: 0.42, RH: 0.11, RF: 0.54 }, lift: { F: 0.12, H: 0.11 } }, // 襲歩：後肢 2 本 → 前肢 2 本 → 空中
};
const mixGait = (r) => {
  const w = GAIT.walk, q = GAIT.run, g = { offset: {}, lift: {} };
  g.cycle = 1 / mix(1 / w.cycle, 1 / q.cycle, r);
  g.duty = mix(w.duty, q.duty, r);
  g.half = mix(w.half, q.half, r);
  for (const k in w.offset) g.offset[k] = mix(w.offset[k], q.offset[k], r);
  for (const k in w.lift) g.lift[k] = mix(w.lift[k], q.lift[k], r);
  g.speed = (2 * g.half) / (g.duty * g.cycle);
  return g;
};
const curve = (rows, t) => { // 折れ線をなめらかに結ぶ
  let i = 0;
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
  const [a, u] = rows[i], [b, v] = rows[i + 1];
  return mix(u, v, ease(a, b, t));
};
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// 羊の動き。route: { at(s), heading(s) }。update(dt, cmd) で 1 コマ進め、各骨の行列 M[骨の番号] を作る
function makeMotion(route) {
  const M = BONES.map(() => mat.move(0, 0, 0));
  const legs = [["LF", -1, true], ["RF", 1, true], ["LH", -1, false], ["RH", 1, false]].map(([name, s, front]) => {
    const R = (front ? REST.front : REST.hind).map((p) => [p[0] * s, p[1], p[2]]), J = front ? R.slice(1) : R;
    const len = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
    const L = { name, s, front, R, J, l1: len(J[0], J[1]), l2: len(J[1], J[2]), l3: len(J[2], J[3]), n: J.length };
    L.toe = R[R.length - 1]; L.coffin = R[R.length - 2]; L.fet = R[R.length - 3];
    if (!front) { // 膝と飛節の静止角
      const ang = (a, b, c) => { const u = [a[1] - b[1], a[2] - b[2]], v = [c[1] - b[1], c[2] - b[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)); };
      (L.stifle0 = ang(J[0], J[1], J[2])), (L.hock0 = ang(J[1], J[2], J[3]));
    }
    return L;
  });
  const st = { dist: 0, phase: 0.6, speed: 0, run: 0, graze: 0, time: 0, breathPhase: 0, amp: 0, moving: false, settled: true, slip: 0, reach: 0, chew: 0, look: 0, calm: 0 };
  const root = { x: 0, z: 0, yaw: 0 };
  const placeRoot = () => { const p = route.at(st.dist); (root.x = p[0]), (root.z = p[1]), (root.yaw = route.heading(st.dist)); };
  const toWorld = (x, z, r = root) => [r.x + x * Math.cos(r.yaw) + z * Math.sin(r.yaw), r.z - x * Math.sin(r.yaw) + z * Math.cos(r.yaw)];
  const toRoot = (wx, wz) => { const dx = wx - root.x, dz = wz - root.z, c = Math.cos(root.yaw), s = Math.sin(root.yaw); return [dx * c - dz * s, dx * s + dz * c]; };
  // 足を置く位置（立っているとき）。草を食べるときは前足を前後にずらして踏ん張る
  const home = (L) => {
    const w = st.amp, g = st.graze * (1 - w), wide = L.front ? 0.012 * g - 0.008 * w - 0.008 * st.run : -0.012 * w - 0.01 * st.run;
    return [L.toe[0] + L.s * wide, L.toe[2] + (L.front ? (L.s < 0 ? 0.085 : -0.055) * g + 0.03 * g - 0.012 * w : 0.035 * w + 0.03 * st.run)];
  };
  placeRoot();
  for (const L of legs) { const [x, z] = home(L); L.plant = toWorld(x, z); L.yaw = root.yaw; L.swing = -1; L.p = 0; L.ph = 0; L.moveAmp = 0; }

  // 足の運び。脚ごとに自分の位相 ph（0〜duty が接地、残りが振り出し）を持ち、歩様の位相にゆるく合わせる。
  // 接地中の足はワールド座標に固定（滑らない）。振り出し中は体から見た前後の動きとして作り、着いた所に固定する
  function stepFeet(dt, g) {
    const standing = !st.moving && st.speed < 0.02, rate = 1 / g.cycle;
    const gap = legs.map((L) => { const [x, z] = home(L), w = toWorld(x, z); return Math.hypot(L.plant[0] - w[0], L.plant[1] - w[1]); });
    if (standing && legs.every((L, i) => L.swing < 0 && gap[i] < 0.012)) { // 静止
      legs.forEach((L) => ((L.moveAmp = 0), (L.p = 0.5)));
      return void (st.settled = true);
    }
    if (st.settled) { // 立ち姿からの歩き出し：どの足も体の真下にあるので、次に上げる足から順に始める
      st.phase = (g.offset.LH + g.duty * 0.96) % 1;
      legs.forEach((L) => (L.ph = Math.min(g.duty * 0.99, (((st.phase - g.offset[L.name]) % 1) + 1) % 1)));
      st.settled = false;
    }
    st.phase = (st.phase + dt * rate) % 1;
    legs.forEach((L, i) => {
      let err = st.phase - g.offset[L.name] - L.ph;
      err -= Math.round(err);
      const my = rate * clamp(1 + 2.2 * err, 0.55, 1.7), [hx, hz] = home(L);
      L.ph += my * dt;
      L.moveAmp = clamp(st.speed / GAIT_WALK_SPEED);
      if (L.swing < 0) {
        const [x, z] = toRoot(L.plant[0], L.plant[1]), far = z - hz < -g.half - 0.03; // 体に置いていかれそうなら早めに上げる
        if (standing && gap[i] < 0.012) L.ph = Math.min(L.ph, g.duty * 0.98); // 定位置にある足は踏み直さない
        else if (L.ph >= g.duty || far) (L.ph = Math.max(L.ph, g.duty)), (L.swing = 0), (L.from = [x, z - hz, wrapPi(L.yaw - root.yaw)]);
      }
      if (L.swing >= 0) {
        const s = (L.swing = clamp((L.ph - g.duty) / (1 - g.duty), L.swing, 1)), lead = Math.min(g.half + 0.01, (st.speed * g.duty * g.cycle) / 2), s2 = s * s, s3 = s2 * s;
        const m = -st.speed * (1 - g.duty) * g.cycle * mix(0.6, 0.34, st.run); // 離地と着地の前後では地面と同じ向きに動かす
        const z = (2 * s3 - 3 * s2 + 1) * L.from[1] + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * lead + (s3 - s2) * m, k = ease(0, 1, s);
        L.plant = toWorld(mix(L.from[0], hx, k), hz + z);
        L.yaw = root.yaw + L.from[2] * (1 - k);
        if (L.ph >= 1) (L.swing = -1), (L.ph -= 1);
      }
      L.p = L.swing < 0 ? clamp(0.5 - (toRoot(L.plant[0], L.plant[1])[1] - hz) / (2 * g.half)) : 0; // 接地の進み具合（着地 0 → 離地 1）は体との位置関係で決める
    });
  }

  // 足先（蹄の先）の位置と蹄の傾き → 蹄・繋（つなぎ）・球節
  function footPose(L, g) {
    const [x, plantedZ] = toRoot(L.plant[0], L.plant[1]);
    let z = plantedZ;
    const yaw = wrapPi(L.yaw - root.yaw), r = st.run, a = Math.max(L.moveAmp, L.swing >= 0 ? 0.35 : 0);
    let y = 0, beta = 0, fold = 0, load = 0;
    if (L.swing >= 0) {
      const s = L.swing, up = Math.pow(Math.sin(Math.PI * Math.pow(s, 0.82)), 1.35);
      y = g.lift[L.front ? "F" : "H"] * up * mix(0.6, 1, a);
      beta = mix(curve([[0, 0.55], [0.24, 0.95], [0.62, 0.3], [0.88, -0.06], [1, 0]], s), curve([[0, 0.7], [0.3, 1.55], [0.66, 0.62], [0.9, -0.1], [1, 0]], s), r) * mix(0.55, 1, a);
      fold = Math.sin(Math.PI * Math.pow(s, 0.75)) ** 2 * mix(0.6, 1, a);
    } else {
      const p = L.p;
      load = Math.sin(Math.PI * clamp(p)) ** 1.2 * mix(0.35 + 0.65 * a, 1.7, r);
      beta = mix(0.55, 0.7, r) * ease(0.7, 1, p) ** 1.4 * a;
    }
    // 雲の上で跳ぶときだけ、空中で脚を伸ばす。関節の位置は通常と同じ逆運動学で解く。
    if (st.leap > 0) {
      const extension = L.front ? -L.s : L.s;
      z = mix(z, L.front ? .565 + .051*extension : -.634 - .055*extension, st.leap);
      y = mix(y, L.front ? .175 + .025*extension : .180 + .04*extension, st.leap);
      beta = mix(beta,L.front ? .06 - .16*extension : 1.29 + .16*extension, st.leap);
      fold = mix(fold,.13-.11*extension,st.leap);
      load *= 1 - st.leap;
    }
    const F = mat.mul(mat.about(L.toe, AX, beta), mat.mul(mat.about(L.toe, AY, yaw), mat.move(x - L.toe[0], y, z - L.toe[2])));
    const C = mat.at(F, L.coffin), pas = beta * 0.62 - 0.2 * load - 0.05 + fold * 0.25; // 繋の傾き：体重が乗ると沈み、返すと起きる
    const pm = mat.mul(mat.about(L.coffin, AX, pas), mat.mul(mat.about(L.coffin, AY, yaw), mat.move(C[0] - L.coffin[0], C[1] - L.coffin[1], C[2] - L.coffin[2])));
    return { F, pm, fet: mat.at(pm, L.fet), side: mat.dir(F, AX), x, y, z, fold, load, beta };
  }
  function solveFore(L, f, chest) {
    const S = L.R[0], rel = clamp((f.z - L.toe[2]) / 0.2, -1.4, 1.4), sw = 0.2 * rel; // 肩甲骨が前後に振れる
    const scap = mat.mul(mat.about(S, AX, -sw), chest), H = mat.at(scap, L.R[1]), F = f.fet, r = L.l2, c = L.l3, h = L.l1;
    const dy = F[1] - H[1], dz = F[2] - H[2], D = Math.hypot(dy, dz);
    let phi = 0.27 - 0.05 * f.load + mix(1.0, 1.75, st.run) * f.fold; // 手根（前膝）の曲げ
    let q = Math.sqrt(r * r + c * c + 2 * r * c * Math.cos(phi));
    const need = D - h + 0.0015;
    if (need > q) q = Math.min(r + c - 1e-5, need);
    const reach = Math.max(0, D - h - q), d = Math.min(D, h + q - 1e-6), uy = dy / D, uz = dz / D;
    const al = (h * h - q * q + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, h * h - al * al));
    // 肘は後ろへ張り出す
    let ny = uz, nz = -uy;
    if (nz > 0) (ny = -ny), (nz = -nz);
    const E = [0, H[1] + uy * al + ny * hh, H[2] + uz * al + nz * hh];
    const ey = F[1] - E[1], ez = F[2] - E[2], e = Math.min(Math.hypot(ey, ez), r + c - 1e-6), vy = ey / e, vz = ez / e, be = (r * r - c * c + e * e) / (2 * e), bh = Math.sqrt(Math.max(0, r * r - be * be));
    let my = -vz, mz = vy;
    if (mz < 0) (my = -my), (mz = -mz);
    const K = [0, E[1] + vy * be + my * bh, E[2] + vz * be + mz * bh], hx = H[0], fx = F[0];
    E[0] = mix(hx, fx, 0.4) + (L.J[1][0] - mix(L.J[0][0], L.J[3][0], 0.4)) + L.s * 0.012 * f.fold;
    K[0] = mix(hx, fx, 0.82) + (L.J[2][0] - mix(L.J[0][0], L.J[3][0], 0.82)) + L.s * 0.006 * f.fold;
    const sc = mat.dir(chest, AX);
    return { reach, pts: [H, E, K, F], mats: [scap, boneMatrix(L.J[0], L.J[1], H, E, sc), boneMatrix(L.J[1], L.J[2], E, K, sc), boneMatrix(L.J[2], L.J[3], K, F, f.side)] };
  }
  function solveHind(L, f, pelvis) {
    const P = mat.at(pelvis, L.J[0]), F = f.fet, a = L.l1, b = L.l2, c = L.l3, dy = F[1] - P[1], dz = F[2] - P[2], D = Math.hypot(dy, dz);
    // 膝と飛節は腱でつながり、同じだけ曲がる。股から球節までの距離に合う曲げ量を探す
    const shape = (q) => {
      const st1 = clamp(L.stifle0 + q, 0.5, 2.86), hk = clamp(L.hock0 + q * 1.05, 0.55, 3.0), hy = b * Math.cos(st1), hz = b * Math.sin(st1), t = st1 + Math.PI - hk;
      return [hy, hz, hy + c * Math.cos(t), hz + c * Math.sin(t)]; // 膝が原点、股は (a, 0)
    };
    let lo = -1.6, hi = 0.75, v;
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; v = shape(m); if (Math.hypot(v[2] - a, v[3]) < D) lo = m; else hi = m; }
    const len = Math.hypot(v[2] - a, v[3]), turn = Math.atan2(dz, dy) - Math.atan2(v[3], v[2] - a);
    // (股 → 球節) の向きを合わせる。膝が前になる側を選ぶ
    const put = (py, pz, m) => { const y = py - a, z = pz * m, t = m > 0 ? turn : Math.atan2(dz, dy) - Math.atan2(-v[3], v[2] - a); return [P[1] + y * Math.cos(t) - z * Math.sin(t), P[2] + y * Math.sin(t) + z * Math.cos(t)]; };
    const m = put(0, 0, 1)[1] > put(0, 0, -1)[1] ? 1 : -1, s = put(0, 0, m), h = put(v[0], v[1], m), px = P[0], fx = F[0];
    const S = [mix(px, fx, 0.3) + (L.J[1][0] - mix(L.J[0][0], L.J[3][0], 0.3)) + L.s * 0.014 * f.fold, s[0], s[1]], H = [mix(px, fx, 0.7) + (L.J[2][0] - mix(L.J[0][0], L.J[3][0], 0.7)), h[0], h[1]], sp = mat.dir(pelvis, AX);
    return { reach: Math.max(0, D - len), pts: [P, S, H, F], mats: [boneMatrix(L.J[0], L.J[1], P, S, sp), boneMatrix(L.J[1], L.J[2], S, H, sp), boneMatrix(L.J[2], L.J[3], H, F, f.side)] };
  }

  const eyes = { L: eyeFrame(-1), R: eyeFrame(1) };
  function pose(g) {
    const t = st.time, ph = st.phase, a = st.amp, r = st.run, w = a * (1 - r), gz = st.graze, idle = (1 - a) * (1 - gz) * (1 - st.calm), c1 = (k, o) => Math.cos(TAU * k * (ph - o));
    // 歩き出し・走り出しでも呼吸の位相が跳ばないようにする。
    const breath = Math.sin(st.breathPhase) + 0.13 * Math.sin(2 * st.breathPhase + 0.8);
    // ---- 胴 ----
    const up = w * (0.004 * c1(2, 0.18) - 0.011) + r * (0.026 * c1(1, 0.9) - 0.012) - 0.03 * gz + 0.0018 * breath * (1 - a);
    const pitch = w * 0.02 * -c1(2, 0.0675) + r * 0.1 * -c1(1, 0.2) + 0.075 * gz, roll = w * 0.028 * c1(1, 0.07) + r * 0.015 * c1(1, 0.3), sway = w * 0.009 * c1(1, 0.32) + 0.004 * Math.sin(t * 0.5) * idle;
    const lean = clamp((-0.6 * st.turn * st.speed) / 9.8, -0.2, 0.2), C = [0, 0.55, mix(0, -0.18, gz)];
    const T = mat.mul(mat.about(C, AX, pitch), mat.mul(mat.about(C, AZ, roll + lean), mat.move(sway, up, 0)));
    const flex = r * 0.15 * c1(1, 0.93), yawB = w * 0.035 * c1(1, 0.05);
    const chest = mat.mul(mat.about([0, 0.6, 0.02], AX, flex * 0.35), mat.mul(mat.about([0, 0.6, 0.0], AY, yawB), T));
    const pelvis = mat.mul(mat.about([0, 0.615, -0.17], AX, -flex), mat.mul(mat.about([0, 0.61, -0.15], AY, -yawB * 1.2), mat.mul(mat.about([0, 0.6, -0.2], AZ, w * 0.03 * c1(1, 0.57)), T)));
    const swell = 1 + 0.010 * breath * (1 + r); // 呼吸で胸がふくらむ
    const br = mat.move(0, 0, 0);
    (br[0] = 1 + (swell - 1) * 1.6), (br[5] = swell), (br[13] = 0.55 * (1 - swell));
    M[BONE.chest] = mat.mul(br, chest); M[BONE.loin] = T; M[BONE.pelvis] = pelvis;
    // ---- 首：7 つの頸椎を少しずつ曲げる ----
    // 歩いている間も時々周囲をうかがう。草をくわえたら首を少し引く。
    const glance = w * (0.7 * bell(t % 10.3, 4.2, 0.84) - bell(t % 13.1, 8.5, 0.97));
    const tug = gz * gz * (0.032 + 0.02 * Math.sin(2.14 * t)) * Math.pow(Math.max(0,Math.cos(st.chew * TAU + 0.3)), 3);
    const nod = w * 0.035 * c1(2, 0.08) + r * 0.07 * c1(1, 0.62), lookY = idle * 0.42 * st.look + glance * 0.12, sweep = gz * 0.065 * Math.sin(t * 0.55) * Math.sin(t * 0.21 + 1);
    const bend = 0.11 * a + 0.32 * r + nod - tug - 0.032 * Math.abs(glance) + 0.025 * Math.sin(t * 0.8) * idle, NK = REST.neck;
    const share = [0.2, 0.19, 0.16, 0.13, 0.11, 0.1, 0.11], stretch = 1 + 0.39 * gz + 0.05 * r;
    // 草食み：S 字の首をほどいて、7 つとも斜め下へ向ける（grazeDown = 首の下向き角）
    const turnTo = (i) => Math.atan2(NK[i + 1][1] - NK[i][1], NK[i + 1][2] - NK[i][2]) + st.grazeDown + 0.05 * (i - 3);
    // 蹄の間を避けて道端の草へ。頭を下げるにつれて首の付け根を左へ傾ける。
    const browse = -0.48 * ease(0.32, 0.97, gz);
    let R = mat.mul(mat.about(NK[0], AZ, browse), chest), pos = mat.at(chest, NK[0]);
    for (let i = 0; i < 7; i++) {
      const J = NK[i], N = NK[i + 1], d = unit([0, N[1] - J[1], N[2] - J[2]]);
      const loc = mat.mul(mat.about([0, 0, 0], AX, share[i] * bend + gz * (turnTo(i) - (i ? turnTo(i - 1) : 0))), mat.about([0, 0, 0], AY, (lookY + sweep) / 7));
      const rot = R.slice(); rot[12] = rot[13] = rot[14] = 0;
      R = mat.mul(loc, rot);
      const m = new Float64Array(16), k = stretch - 1; // 首の向きにだけ少し伸ばす（S 字がまっすぐになる分）
      for (let q = 0; q < 3; q++) for (let v = 0; v < 3; v++) m[q * 4 + v] = R[q * 4 + v] + k * d[q] * (d[0] * R[v] + d[1] * R[4 + v] + d[2] * R[8 + v]);
      for (let v = 0; v < 3; v++) m[12 + v] = pos[v] - (J[0] * m[v] + J[1] * m[4 + v] + J[2] * m[8 + v]);
      m[15] = 1;
      M[BONE.c7 + i] = m;
      pos = mat.at(m, N);
    }
    // ---- 頭・下あご・耳・まぶた・目 ----
    const H7 = NK[7], hp = -0.72 * bend * (1 - 0.35 * r) - nod * 0.4 + (1.16 - turnTo(6)) * gz + 0.03 * Math.sin(t * 0.63) * idle, hy = lookY * 0.55 - yawB * 0.8 + sweep * 0.5, hr = 0.05 * Math.sin(t * 0.37) * idle + 0.12 * gz * Math.sin(t * 0.9) - (roll + lean) * 0.7;
    const hl = mat.mul(mat.about([0, 0, 0], AZ, hr), mat.mul(mat.about([0, 0, 0], AX, hp), mat.about([0, 0, 0], AY, hy))), hrot = R.slice(); hrot[12] = hrot[13] = hrot[14] = 0;
    const HM = mat.mul(hl, hrot);
    for (let v = 0; v < 3; v++) HM[12 + v] = pos[v] - (H7[0] * HM[v] + H7[1] * HM[4 + v] + H7[2] * HM[8 + v]);
    HM[15] = 1;
    M[BONE.head] = HM;
    // 反芻・草食み：下あごが横へ円を描いて動く
    const cw = st.chew * TAU, open = st.chewAmp * (0.5 - 0.5 * Math.cos(cw)) * mix(0.02, 0.04, gz), side = st.chewAmp * 0.003 * Math.sin(cw + 0.5);
    M[BONE.jaw] = mat.mul(mat.about(REST.jaw, AX, open), mat.mul(mat.move(side, 0, 0), HM));
    for (const [n, s] of [["earL", -1], ["earR", 1]]) {
      const b = [s * REST.ear[0], REST.ear[1], REST.ear[2]], fl = Math.pow(Math.max(0, Math.sin(t * 1.15 + s * 1.9)), 40) + 0.6 * Math.pow(Math.max(0, Math.sin(t * 0.71 + s)), 60);
      const back = 0.12 * a + 0.5 * r + 0.18 * gz + 0.4 * fl, drop = 0.07 * Math.sin(t * 0.9 + s) + 0.09 * s * glance + 0.12 * r + 0.1 * gz + 0.05 * w * c1(2, 0.2) - 0.5 * fl * Math.sin(t * 28);
      M[BONE[n]] = mat.mul(mat.mul(mat.about(b, AZ, -s * drop), mat.about(b, AY, s * back)), HM);
    }
    // まぶたはすばやく閉じ、ややゆっくり開く。左耳・右耳の動きとは異なる周期。
    const eyelid = (d) => ease(-0.092, -0.008, d) * ease(0.172, 0.023, d);
    const blink = Math.max(eyelid(t % 6.62 - 3.43), eyelid(t % 11.24 - 7.18), eyelid(t % 17.35 - 12.74));
    const pit = clamp(Math.asin(clamp(-HM[9], -1, 1)), -0.9, 0.9);
    for (const n of ["L", "R"]) {
      const E = eyes[n], s = n === "L" ? -1 : 1, look = mat.about(E.c, E.up, 0.052 * Math.sin(t * 0.47 + 1) + 0.064 * glance);
      M[BONE["lid" + n]] = mat.mul(mat.about(E.c, E.r, -s * (LID_OPEN.up + LID_OPEN.down * 1.04) * (blink + 0.1 * gz * (1 - blink))), HM);
      M[BONE["eye" + n]] = mat.mul(mat.about(E.c, E.f, s * pit * 0.8 * -1), mat.mul(look, HM)); // 横長の瞳孔は、頭を下げても地面と平行を保つ
    }
    // ---- 尾 ----
    let Q = pelvis;
    const wag = Math.pow(Math.max(0, Math.sin(t * 0.43 + 0.5)), 6) * Math.sin(t * 11) * 0.16 + w * 0.05 * c1(1, 0.2), lift = -0.05 * a - 0.34 * r;
    for (let i = 0; i < 6; i++) { Q = mat.mul(mat.mul(mat.about(REST.tail[i], AX, -(lift * [0.5, 0.3, 0.15, 0.05, 0, 0][i]) + r * 0.05 * c1(1, 0.1 + 0.06 * i)), mat.about(REST.tail[i], AZ, wag * 0.5 + 0.02 * Math.sin(t * 1.3 + i * 0.5))), Q); M[BONE.t0 + i] = Q; }
    // ---- 脚 ----
    st.reach = 0;
    for (const L of legs) {
      const f = footPose(L, g), n = L.name, o = L.front ? solveFore(L, f, chest) : solveHind(L, f, pelvis);
      (L.front ? ["scapula", "humerus", "radius", "cannon"] : ["femur", "tibia", "cannon"]).forEach((b, i) => (M[BONE[n + b]] = o.mats[i]));
      M[BONE[n + "pastern"]] = f.pm; M[BONE[n + "hoof"]] = f.F;
      (L.pts = o.pts), (L.reachError = o.reach), (L.foot = f);
      st.reach = Math.max(st.reach, o.reach);
    }
  }
  // 草を食べる姿勢の首と頭の角度を、口先がちょうど地面に届くように決める
  st.grazeDown = 1; st.turn = 0; st.chewAmp = 0;
  const g0 = mixGait(0), lips = [0, 0.688, 0.556];
  {
    st.graze = 1;
    let lo = 0.2, hi = 1.5;
    for (let i = 0; i < 24; i++) { st.grazeDown = (lo + hi) / 2; pose(g0); if (mat.at(M[BONE.head], lips)[1] > 0.032) lo = st.grazeDown; else hi = st.grazeDown; }
    st.graze = 0;
  }
  pose(g0);

  return {
    M, state: st, legs, root,
    // コマ戻し用：いまの状態の写しを取る / 写しに戻す
    save: () => ({ st: { ...st }, root: { ...root }, legs: legs.map(({ ph, swing, plant, yaw, from, p, moveAmp }) => ({ ph, swing, plant, yaw, from, p, moveAmp })) }),
    load(h) { Object.assign(st, h.st), Object.assign(root, h.root), h.legs.forEach((q, k) => Object.assign(legs[k], q)), pose(mixGait(st.run)); },
    // cmd: { move: 止まる/進む, run: 走る, graze: 草を食べる, still: 図版のようにじっと立つ }
    update(dt, cmd) { // 長いコマ（低い描画速度）は細かく刻んで進め、姿勢は最後に 1 回だけ作る
      const n = Math.max(1, Math.ceil(dt * 90));
      let g;
      for (let i = 0; i < n; i++) g = this.advance(dt / n, cmd);
      pose(g);
    },
    advance(dt, cmd) {
      const go = cmd.move && st.graze < 0.25, tr = cmd.run && go ? 1 : 0, app = (v, to, rate) => (v < to ? Math.min(to, v + rate * dt) : Math.max(to, v - rate * dt));
      st.leap = clamp(cmd.leap || 0);
      st.time += dt;
      st.breathPhase += dt * (1.82 + 0.24 * Math.sin(st.time * 0.59) + 0.48 * st.amp + 4.1 * st.run);
      if (tr || st.speed > 0.35) st.runRaw = app(st.runRaw || 0, tr, 1 / 0.9);
      else st.runRaw = app(st.runRaw || 0, 0, 2);
      st.run = ease(0, 1, st.runRaw);
      const g = mixGait(st.run), v = go || (st.runRaw > 0.02 && cmd.move) ? g.speed : st.runRaw > 0.02 ? g.speed : 0;
      st.moving = go || st.runRaw > 0.02;
      if (st.runRaw > 0.001 && st.speed >= GAIT_WALK_SPEED * 0.99) st.speed = g.speed; // 走りへの加速・減速は歩様の混ぜ具合に合わせる
      else st.speed = app(st.speed, v, v > st.speed ? 0.75 : 1);
      st.amp = ease(0, 1, st.speed / GAIT_WALK_SPEED);
      st.grazeRaw = app(st.grazeRaw || 0, cmd.graze && !cmd.move && st.speed < 0.02 ? 1 : 0, 1 / 1.7);
      st.graze = ease(0, 1, st.grazeRaw);
      st.dist += st.speed * dt;
      const y0 = root.yaw;
      placeRoot();
      st.turn = dt > 1e-6 ? mix(st.turn, wrapPi(root.yaw - y0) / dt, Math.min(1, dt * 5)) : st.turn;
      // 噛む動き：草食みは速く、立って休むときは反芻
      const chew = st.graze > 0.8 ? 1 : (1 - st.amp) * (1 - st.graze) * ease(-0.1, 0.2, Math.sin(st.time * 0.22 + 1.2)) * 0.9 * (1 - st.calm);
      st.calm = app(st.calm, cmd.still ? 1 : 0, 3); // 側面比較のときは、よそ見も反芻もせずまっすぐ立つ
      st.chewAmp = mix(st.chewAmp, chew, Math.min(1, dt * 2.5));
      st.chew = (st.chew + dt * mix(1.25, 1.9, st.graze)) % 1;
      st.look = Math.sin(st.time * 0.31) * ease(0.1, 0.5, Math.sin(st.time * 0.17 + 0.4)) + 0.5 * Math.sin(st.time * 0.13 + 2) * ease(0.2, 0.6, Math.sin(st.time * 0.09));
      stepFeet(dt, g);
      return g;
    },
  };
}
const GAIT_WALK_SPEED = (2 * GAIT.walk.half) / (GAIT.walk.duty * GAIT.walk.cycle);

// ============================================================
// 抜き（アルファテスト）の縁を滑らかにする：MSAA の被覆率に α を使う（alpha to coverage）。
// WebGL 2 で使えるときだけ有効にし、使えない環境ではふつうの抜きのまま動く
// ============================================================
function softenEdges(B, engine, mesh, material) {
  const gl = engine._gl;
  if (engine.isWebGPU || !gl || !engine.setAlphaToCoverage || !gl.getContextAttributes?.()?.antialias) return false;
  class SoftEdgePlugin extends B.MaterialPluginBase {
    constructor(m) { super(m, "SoftEdge", 200, { SOFTEDGE: false }); this._enable(true); }
    getClassName() { return "SoftEdgePlugin"; }
    prepareDefines(defines) { defines.SOFTEDGE = true; }
    getCustomCode(type) {
      return type !== "fragment" ? null : { CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
        float edgeA = texture2D(albedoSampler, vMainUV1).a;
        finalColor.a = min(edgeA * 1.14, 1.0);` };
    }
  }
  const sceneLens = () => !mesh.getScene().activeCameras?.length && mesh.getScene().metadata?.lens;
  new SoftEdgePlugin(material);
  material.alphaCutOff = 0.11;
  // 被覆率のためだけの α なので、キャンバスの α には書き込まない
  mesh.onBeforeRenderObservable.add(() => { engine.setAlphaToCoverage(true); if (!sceneLens()) gl.colorMask(true, true, true, false); });
  mesh.onAfterRenderObservable.add(() => { engine.setAlphaToCoverage(false); gl.colorMask(true, true, true, true); });
  return true;
}

// ============================================================
// 羊の組み立て。皮膚・羊毛・短毛・目・蹄・骨格は、すべて 1 つのスケルトンに付く頂点データ
// opts: { quality: 毛の量の倍率, route, shadows }
// ============================================================
function createSheep(B, scene, { quality = 1, route, shadows = null } = {}) {
  const root = new B.TransformNode("sheep", scene);
  root.rotationQuaternion = B.Quaternion.Identity();
  const rig = new B.Skeleton("sheep rig", "sheep rig", scene);
  const bones = BONES.map((n) => new B.Bone(n, rig, null, B.Matrix.Identity())); // 親子なし。毎フレーム、静止姿勢からの変換をそのまま入れる
  const motion = makeMotion(route);
  const skins = [], hairs = [], hooves = [], boneMeshes = [];

  function material(name, roughness, specular = 0.35) {
    const m = new B.PBRMaterial(name, scene);
    m.metallic = 0;
    m.roughness = roughness;
    m.specularIntensity = specular;
    return m;
  }
  function add(name, g, mat, list, cast = true) {
    const m = new B.Mesh(name, scene), vd = new B.VertexData();
    Object.assign(vd, { positions: g.P, normals: g.N, indices: g.I, matricesIndices: g.BI, matricesWeights: g.BW });
    if (g.C) vd.colors = g.C;
    if (g.UV) vd.uvs = g.UV;
    vd.applyToMesh(m);
    m.material = mat;
    m.parent = root;
    m.skeleton = rig;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    m.receiveShadows = true;
    if (cast && shadows) shadows.addShadowCaster(m, false);
    list.push(m);
    return m;
  }
  const texture = (px, w, h, gamma = true) => {
    const t = B.RawTexture.CreateRGBATexture(px, w, h, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    t.gammaSpace = gamma;
    t.anisotropicFilteringLevel = 8;
    return t;
  };
  const onBody = (p, bi, bw, o = 0) => bodyWeights(p[0], p[1], p[2], bi, bw, o);
  const onHead = (p, bi, bw, o = 0) => { for (let k = 0; k < 4; k++) (bi[o + k] = k ? 0 : BONE.head), (bw[o + k] = k ? 0 : 1); };
  // 顔の皮膚：上あごは頭、下あごは下顎に付く（口の線で分ける）
  const onFaceSkin = (p, bi, bw, o = 0) => {
    const [, y, z] = p, line = z > 0.49 ? mouthY(z) : mix(0.690, 0.735, ease(0.49, 0.39, z)), k = ease(0.0035 + 0.03 * ease(0.5, 0.42, z), -0.0035 - 0.03 * ease(0.5, 0.42, z), y - line) * ease(0.375, 0.41, z);
    for (let q = 0; q < 4; q++) (bi[o + q] = q === 0 ? BONE.head : q === 1 ? BONE.jaw : 0), (bw[o + q] = q === 0 ? 1 - k : q === 1 ? k : 0);
  };


  const hair = material("hair", 0.9, 0.25);
  hair.backFaceCulling = false;

  // ---- 羊毛 ----
  const base = surfaceNets(fleeceSDF, [-0.24, 0.2, -0.47], [0.24, 0.9, 0.5], 0.008), F = {};
  paint(base, (x, y, z, n) => {
    woolField([x, y, z], n, F);
    // 首を伸ばすと房の間から下毛が見える。うなじの下地にも短い毛の明暗を付ける。
    const fine = noise3(x * 185, y * 154, z * 180);
    const k = (0.34 + 0.24 * F.nearFace + 0.12 * F.light + F.nape * (0.10 + 0.26 * fine)) * F.ao;
    const light = mix(k, (0.7 + 0.22 * fine) * F.ao, F.throat);
    const soft = Math.max(F.nape,F.throat);
    return [F.c[0] * light, F.c[1] * light * (0.83 + 0.12 * soft), F.c[2] * light * (0.6 + 0.28 * soft)];
  });
  bindTo(base, onBody);
  const under = add("fleece base", base, material("fleece base", 1, 0.02), skins);
  const tex = fleeceMaps(), wool = material("wool", 1, 0.07);
  wool.albedoTexture = texture(tex.rgb, tex.W, tex.H);
  wool.bumpTexture = texture(tex.nrm,tex.W,tex.H,false);
  for (const map of [wool.albedoTexture,wool.bumpTexture]) map.wrapU = map.wrapV = B.Texture.WRAP_ADDRESSMODE;
  wool.bumpTexture.level = 0.55;
  const locks = growWool(base,quality);
  add("wool", locks.tube, wool, hairs);
  // 外側の遊び毛は影を落とさず、下の丸い房の陰影になじませる
  const loose = material("wool fibers", 0.98, 0.06);
  loose.albedoTexture = texture(tex.fibers,tex.W,tex.H);
  loose.albedoTexture.hasAlpha = loose.useAlphaFromAlbedoTexture = true;
  loose.transparencyMode = B.Material.MATERIAL_ALPHATEST;
  loose.alphaCutOff = 0.16;
  loose.backFaceCulling = false;
  softenEdges(B, scene.getEngine(), add("wool", locks.fringe, loose, hairs, false), loose);

  // 耳の付け根と頬には長い房を生やせない。境を柔らかな短毛で覆う
  const edgeFaces = [];
  for (let i = 0; i < base.I.length; i += 3) {
    const o = base.I[i] * 3;
    if (base.P[o + 2] > 0.325 && base.P[o + 1] > 0.62) edgeFaces.push(base.I[i], base.I[i + 1], base.I[i + 2]);
  }
  const border = growHair({ P: base.P, N: base.N, I: edgeFaces }, Math.round(38000 * quality), 36, (p, n) => {
    const [x, y, z] = p, gap = faceBaseSDF(x, y, z);
    if (gap < -0.003 || gap > 0.026) return null;
    woolField(p, n, F);
    return { len: 0.007, wid: 0.00048, lift: 0.53, c: F.c.map(v => v * F.ao * 0.78), f: F.f, soft: 0.75 };
  }, onBody);
  add("wool", border, hair, hairs, false);

  const shorn = [];
  let clipped = null;
  // 毛刈り後の地肌。刃を往復させた跡に沿って短毛の濃さを変える。
  function clippedColor(x, y, z, n) {
    woolField([x,y,z], n, F);
    const pass = z * 14 + y * 3.8 + noise3(x * 4, y * 6, z * 5);
    const nap = 0.5 + 0.5 * Math.sin(pass * TAU);
    const cut = 0.72 + 0.08 * nap + 0.17 * noise3(x * 65, y * 48, z * 71);
    return mix3(SKIN.hair, SKIN.pink, 0.15 + 0.17 * (1 - nap)).map(v => v * cut * F.ao);
  }
  function surfaceCoat(short) {
    if (short && !clipped) clipped = paint({ P:base.P, N:base.N }, clippedColor).C;
    under.setVerticesData(B.VertexBuffer.ColorKind,short ? clipped : base.C);
  }
  function shear() { // 毛刈り後：下地の体に、刈り跡の短い毛を生やす（最初に見せるときに作る）
    add("stubble hair", growHair(base, Math.round(110000 * quality), 31, (p, n) => {
      const [x, y, z] = p;
      if (z > 0.3 && faceBaseSDF(x, y, z) < 0.001) return null;
      const c = clippedColor(x, y, z, n);
      return { len: 0.0066, wid: 0.0011, lift: 0.5, f: F.f, c: mix3(c,WOOL_WHITE,0.19), soft: 0.4 };
    }, onBody), hair, shorn, false);
  }


  // ---- 顔 ----
  const skin = material("short coat", 0.85);
  const faceParts = [surfaceNets(faceSDF, [-0.08, 0.64, 0.31], [0.08, 0.86, 0.488], 0.002), surfaceNets(faceSDF, [-0.056, 0.65, 0.484], [0.056, 0.805, 0.57], 0.0013)]; // 口と鼻は細かく（境目は 4mm 重ねる）
  const face = bindTo(paint(joinGeo(faceParts), (x, y, z, n) => { const k = faceRelief(x, y, z, n); return faceColor(x, y, z).map((v, i) => v * Math.pow(k, 1 + 0.18 * i)); }), onFaceSkin);
  // 鼻先と唇だけに濡れた光沢を持たせる。粗さは頂点ごとに求め、UV から一次元の表を引く
  const faceMat = material("muzzle", 1, 0.48), ramp = new Uint8Array(4 * 64);
  for (let i = 0; i < 64; i++) ramp.set([255, 255 * i / 63, 0, 255], i * 4);
  faceMat.metallicTexture = texture(ramp, 64, 1, false);
  faceMat.useRoughnessFromMetallicTextureAlpha = false;
  faceMat.useRoughnessFromMetallicTextureGreen = true;
  faceMat.useMetallnessFromMetallicTextureBlue = true;
  face.UV = new Float32Array(face.P.length / 3 * 2);
  for (let i = 0; i < face.P.length / 3; i++) {
    const x = Math.abs(face.P[3 * i]), y = face.P[3 * i + 1], z = face.P[3 * i + 2];
    const nose = ease(0.534, 0.552, z) * ease(0.023, 0.008, Math.abs(y - 0.702));
    const lip = ease(0.0045, 0.0008, Math.abs(y - mouthY(z, x))) * ease(0.506, 0.54, z);
    const wet = Math.max(nose, lip * 0.9);
    face.UV[2 * i] = 0.87 - wet * (0.49 + 0.16 * noise3(x * 460, y * 460, z * 460));
  }
  add("face", face, faceMat, skins);
  const fuzz = growHair(face, Math.round(90000 * quality), 9, (p, n) => {
    const [x, y, z] = p, ax = Math.abs(x), E = REST.eye;
    if (Math.hypot(ax - E[0], y - E[1], z - E[2]) < 0.0166 || fleeceSDF(x, y, z) < -0.012) return null;
    if (z > 0.5 && (nostrilD(ax, y, z) < 0.0017 || (z > 0.549 && y > 0.69))) return null;
    if (z > 0.49 && y - mouthY(z, ax) > -0.0014 && y - mouthY(z, ax) < 0.0035 + 0.005 * ease(0.545, 0.505, z)) return null;
    if (z > 0.43 && z < 0.468 && sdPath(ax, y, z, TEAR, TEAR_R) < 0.0024) return null;
    if (ax > 0.03 && Math.hypot(y - REST.ear[1], z - REST.ear[2] - 0.006) < 0.013) return null;
    const s = faceS(y, z), h = faceH(y, z), mid = ease(0.03, 0.006, ax) * ease(0, 0.03, h);
    return { len: 0.0062 - 0.0036 * ease(0.13, 0.19, s) + 0.0015 * ease(-0.03, -0.07, h), wid: 0.00042, lift: 0.16, f: [Math.sign(x) * (0.55 - 0.35 * mid), mix(-0.75, -0.36, mid), mix(-0.4, 0.93, mid)], c: faceColor(x, y, z).map((v, i) => v * Math.pow(faceRelief(x, y, z, n), 1 + 0.18 * i)), soft: 0.72 };
  }, onFaceSkin);
  add("face hair", joinGeo([fuzz, whiskerGeo(onFaceSkin)]), hair, hairs, false);
  const iris = material("eye", 0.13, 0.72), lid = material("eyelid", 0.49), lash = material("lash", 0.7), earMat = material("ear", 0.8);
  iris.albedoTexture = texture(paintIris(256), 256, 256);
  iris.reflectionTexture = corneaSky(B, scene);
  iris.environmentIntensity = 16;
  iris.useRadianceOverAlpha = false; // 透視表示では映り込みも薄くする
  lid.backFaceCulling = lash.backFaceCulling = false;
  for (const s of [-1, 1]) {
    const roots = [];
    add("eyeball", eyeballGeo(s), iris, skins, false);
    add("eyelids", lidGeo(s, roots), lid, skins, false);
    add("eyelashes", lashGeo(s, roots), lash, hairs, false);
    const { g, F: E } = earGeo(s);
    add("ear", g, earMat, skins);
    add("ear hair", growHair(g, Math.round(11000 * quality), 13 + s, (p, n, rnd) => {
      const d = p.map((v, k) => v - E.b[k]), t = (dot(d, E.e) + 0.012) / EAR_L;
      const inside = dot(n, E.o) > 0, a = dot(d, E.v) + 0.008 * t * t;
      const rim = ease(0.15, 0.9, Math.abs(a) / Math.max(0.006, EAR_W.at(t, 0)));
      const tuft = noise3(t * 13, a * 240, s + 3), root = ease(0.56, 0.23, t);
      if (t < 0.04 || (inside && rnd() > 0.06 + 0.78 * rim + root * tuft)) return null;
      const tone = inside ? 0.4 * rim + 0.42 * tuft : 0.8;
      const f = E.e.map((v, k) => v + E.v[k] * Math.sign(a) * (inside ? -0.62 : 0.35));
      return { len: inside ? 0.0025 + 0.005 * root + 0.003 * rim : 0.0047, wid: 0.00026, lift: inside ? 0.43 : 0.27, f, c: mix3(SKIN.earIn, SKIN.earRim, tone), soft: 0.86 };
    }, earWeights(E, s)), hair, hairs, false);
  }


  // ---- 脚と蹄 ----
  const hoofMat = material("hoof", 0.5, 0.6), hoof = paint(surfaceNets(hoofSDF, [-0.038, -0.004, -0.04], [0.038, 0.05, 0.058], 0.0015), (x, y, z) => hoofColor(y, z));
  for (const [front, sdf, lo, hi] of [[true, foreLegSDF, [0.015, 0.02, 0.12], [0.13, 0.42, 0.28]], [false, hindLegSDF, [0.02, 0.02, -0.43], [0.155, 0.47, -0.19]]]) {
    const right = surfaceNets(sdf, lo, hi, 0.003), R = front ? REST.front : REST.hind, P = R[R.length - 2], Q = R[R.length - 3];
    // 副蹄（球節の後ろの小さな蹄）
    const dew = surfaceNets((x, y, z) => { const ax = Math.abs(x - Q[0]); return smin(sdCap(ax, y, z, [0.008, Q[1] - 0.013, Q[2] - 0.0185], [0.0092, Q[1] - 0.0255, Q[2] - 0.0255], 0.0058, 0.0034), 1, 0.001); }, [Q[0] - 0.026, Q[1] - 0.035, Q[2] - 0.036], [Q[0] + 0.026, Q[1], Q[2] - 0.008], 0.0016);
    paint(dew, (x, y, z) => mix3(SKIN.hoofLow, SKIN.hoof, noise3(x * 300, y * 300, z * 300)));
    for (const [side, g] of [["R", right], ["L", mirrorX(right)]]) {
      const n = side + (front ? "F" : "H"), w = (p, bi, bw, o = 0) => legWeights(front, side, p[0], p[1], p[2], bi, bw, o);
      add(n + " leg", bindTo(paint(g, (x, y, z) => legColor(front, x, y, z)), w), skin, skins);
      add(n + " leg hair", growHair(g, Math.round(26000 * quality), 21, (p, q) => {
        const [x, y, z] = p;
        if (y > 0.36 || fleeceSDF(x, y, z) < -0.012) return null;
        const low = ease(0.075, 0.045, y), back = ease(0.2, -0.6, q[2]) * ease(0.12, 0.07, y);
        const upper = ease(0.22, 0.32, y), wave = noise3(x * 45 + 9, y * 22, z * 45) - 0.5; // upper：膝・飛節より上は長めの毛がうねる
        return { len: 0.0082 + 0.0085 * upper + 0.005 * low + 0.005 * back, wid: 0.0007 + 0.0004 * upper, lift: 0.3 + 0.1 * upper, f: [q[0] * 0.2 + wave * upper, -1, -0.12 + 0.35 * low - 0.4 * back + wave * (0.5 + upper)], c: legColor(front, x, y, z).map((v) => v * (1 + 0.35 * wave)), soft: 0.35 };
      }, w), hair, hairs, false);
      const hg = { P: hoof.P.slice(), N: hoof.N, C: hoof.C, I: hoof.I };
      for (let i = 0; i < hg.P.length; i += 3) (hg.P[i] += (side === "R" ? 1 : -1) * P[0]), (hg.P[i + 2] += P[2]);
      add(n + " hoof", bindTo(hg, BONE[n + "hoof"]), hoofMat, hooves);
      const dg = side === "R" ? dew : mirrorX(dew);
      dg.C = dew.C.slice();
      add(n + " dewclaw", bindTo(dg, BONE[n + "cannon"]), hoofMat, hooves);
    }
  }

  // ---- 骨格（最初に表示するときに作る） ----
  const solid = [...new Set(skins.map((m) => m.material))].map((m) => ({ m, cull: m.backFaceCulling }));
  let boneMode = 0, woolOn = true, detail = true;
  function buildBones() {
    const g = buildSkeletonGeo(), bone = material("bone", 0.62, 0.4), cart = material("cartilage", 0.7, 0.3), tooth = material("tooth", 0.3, 0.8);
    add("bones", g.bone, bone, boneMeshes);
    add("cartilage", g.cart, cart, boneMeshes);
    add("teeth", g.teeth, tooth, boneMeshes);
  }
  function show() {
    const ghost = boneMode === 1, only = boneMode === 2;
    for (const { m, cull } of solid) { // 透視：皮膚と羊毛の下地を半透明にして、骨を透かす
      const fleece = m === under.material;
      m.alpha = ghost ? (fleece ? 0.3 : 0.24) : 1;
      if (fleece) m.albedoColor.set(...(ghost && woolOn ? [2.25, 2.6, 3.1] : [1, 1, 1]));
      m.transparencyMode = ghost ? B.Material.MATERIAL_ALPHABLEND : B.Material.MATERIAL_OPAQUE;
      m.needDepthPrePass = ghost;
      m.backFaceCulling = ghost ? true : cull;
    }
    skins.forEach((m) => m.setEnabled(!only));
    hairs.forEach((m) => m.setEnabled(!ghost && !only && (m.name === "wool" ? woolOn : detail || !m.name.endsWith("hair"))));
    if (!woolOn && !shorn.length) shear();
    shorn.forEach((m) => m.setEnabled(!ghost && !only && !woolOn));
    boneMeshes.forEach((m) => m.setEnabled(boneMode > 0));
    hooves.forEach((m) => m.setEnabled(!only || !m.name.endsWith("dewclaw")));
  }

  function sync() {
    const r = motion.root;
    root.position.set(r.x, 0, r.z);
    B.Quaternion.RotationYawPitchRollToRef(r.yaw, 0, 0, root.rotationQuaternion);
    bones.forEach((b, i) => { b.getLocalMatrix().copyFrom(B.Matrix.FromArray(motion.M[i])); b.markAsDirty(); });
  }
  sync();
  const headPoint = [0, 0.752, 0.43];
  return {
    root, motion, rig, locks: locks.count, meshes: { skins, hairs, hooves, boneMeshes, under },
    get heading() { return motion.root.yaw; },
    get boneMode() { return boneMode; },
    get woolOn() { return woolOn; },
    head(out) { // 顔の中心（ワールド）
      const p = mat.at(motion.M[BONE.head], headPoint), r = motion.root, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
      return out.set(r.x + p[0] * c + p[2] * s, p[1], r.z - p[0] * s + p[2] * c);
    },
    setBoneMode(mode) { boneMode = ((mode % 3) + 3) % 3; if (boneMode && !boneMeshes.length) buildBones(); show(); return boneMode; },
    setWool(on) { if (on === woolOn) return; woolOn = on; surfaceCoat(!on); show(); },
    setDetail(on) { if (on !== detail) (detail = on), show(); },
    update(dt, cmd) { motion.update(dt, cmd); sync(); },
    rewind(state) { motion.load(state); sync(); },
  };
}

/*
Voxel pattern adapted from Happy New Year 2015
https://cx20.github.io/jsdo.it-archives/cx20/HappyNewYear2015/
Copyright (c) cx20
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Yuji Syuku, extracted character outlines
Copyright 2021 The Yuji Project Authors (https://github.com/Kinutafontfactory/Yuji)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
*/

const canvas = document.querySelector("#renderCanvas");
const engine = new BABYLON.Engine(canvas, true, {preserveDrawingBuffer:true, stencil:true});
engine.enableOfflineSupport = false; // Suppress manifest reference
window.addEventListener("resize", function() {
  engine.resize();
});
createScene().then(function(scene) {
  engine.runRenderLoop(function() {
    scene.render();
  });
}).catch(function(error) {
  console.error(error);
});
