// Atlas: toolbar, 3D globe and specimen exhibits.
// Rocks, filters, pins, circles, zoom buttons and wording all come from window.RocksMap in index.html.
// The globe is only a second backdrop: it answers the same questions as RocksMap.flat (place, fit, area...).
(()=>{'use strict';
const M=window.RocksMap,map=document.getElementById('map');
if(!M||!map)return;
const GLOBE_LIB='https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js';
const THREE_LIB='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const libs={};
const lib=src=>libs[src]??=new Promise((ok,no)=>{
  const s=el('script');s.src=src;s.onload=ok;
  s.onerror=()=>{delete libs[src];s.remove();no(Error('Could not load '+src))};
  document.head.append(s);
});

/* ---------- 3D globe ---------- */
const host=$('#globe'),over=$('#over'),RAD=Math.PI/180,FOV=50;
const NEAREST=.0002,FARTHEST=4,WHOLE=1.4; // heights above the ground, in globe radii; WHOLE shows the full disc
let globe=null,opening=null,is3D=false,pov={lat:0,lng:0,altitude:WHOLE},entered=null,Texture=null,settle=0,turned=0;

// The same camera as the globe's, as a d3 projection, so pins and lines land exactly on the terrain.
const camera=()=>{
  const [W,H]=M.size,P=1+pov.altitude;
  return d3.geoProjection((x,y)=>{const c=Math.cos(y),k=(P-1)/(P-c*Math.cos(x));return [k*c*Math.sin(x),k*Math.sin(y)]})
    .scale(focal()/pov.altitude).translate([W/2,H/2]).rotate([-pov.lng,-pov.lat]).clipAngle(Math.acos(1/P)/RAD-.01).precision(.5);
};
const focal=()=>M.size[1]/2/Math.tan(FOV/2*RAD);
const away=(a,b)=>d3.geoDistance([a.lng,a.lat],[b.lng,b.lat]);
const spot=r=>({lat:r.lat,lng:r.lon});
const clampAlt=a=>Math.max(NEAREST,Math.min(FARTHEST,a));
const fly=(to,ms=650,now)=>globe?.pointOfView({...to,altitude:clampAlt(to.altitude)},now||M.still.matches?0:ms);
let cam=camera();

const sphere={
  place(r){return is3D&&globe&&away(spot(r),pov)<Math.acos(1/(1+pov.altitude))?cam([r.lon,r.lat]):null},
  reach:r=>r.radius/6371008.8*focal()/pov.altitude,
  ring(g,r){d3.geoPath(cam,g)(d3.geoCircle().center([r.lon,r.lat]).radius(r.radius/6371008.8/RAD).precision(4)())},
  most:()=>2*Math.PI/1024*focal()/NEAREST,
  fit(rs,now,least=NEAREST){
    if(!rs.length)return;
    const c=d3.geoCentroid({type:'MultiPoint',coordinates:rs.map(r=>[r.lon,r.lat])}),mid={lng:c[0],lat:c[1]};
    const far=Math.max(1e-5,d3.max(rs,r=>away(spot(r),mid))),side=Math.min(...M.size);
    const tan=Math.max(side*.15,side/2-M.clear)/focal(); // stay clear of the toolbar
    fly({...mid,altitude:Math.max(least,Math.cos(far)+Math.sin(far)/tan-1)},650,now);
  },
  home(now){sphere.fit(M.rocks,now,Math.max(WHOLE,WHOLE*M.size[1]/M.size[0]))},
  fly(r){fly({...spot(r),altitude:Math.min(pov.altitude,height(60,r.lat))})},
  area(r){fly({...spot(r),altitude:r.radius/6371008.8*focal()/(Math.min(...M.size)*.34)})},
  zoomBy(f){const now=globe?.pointOfView();if(now)fly({...now,altitude:now.altitude/f},200)},
  size(){
    const [W,H]=M.size,r=devicePixelRatio||1;
    over.width=W*r;over.height=H*r;globe?.width(W).height(H);cam=camera();
  },
  draw(){
    const g=over.getContext('2d'),r=devicePixelRatio||1,[W,H]=M.size;
    g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,W,H);
    if(!globe)return;
    if(M.plates){g.beginPath();d3.geoPath(cam,g)(M.plates);M.plateLines(g,1)}
    g.fillStyle=M.tint('--shade');g.fillRect(0,0,W,H);
    M.circles(g);
    settle||=setTimeout(rest,140);
  }
};
// The flat map's zoom k and the globe's height that show the same ground scale at a latitude.
const height=(k,lat)=>focal()*Math.cos(lat*RAD)/(k*1024/(2*Math.PI));
const flatZoom=(alt,lat)=>focal()*Math.cos(lat*RAD)/(alt*1024/(2*Math.PI));

// Terrain: the flat map's own shaded tiles, laid on the sphere.
const latOf=(y,n)=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/RAD;
function around(z){
  const n=2**z,[W,H]=M.size,edge=Math.acos(1/(1+pov.altitude));
  const see=Math.min(edge,pov.altitude*Math.hypot(W,H)/2/focal()*1.25),out=[];
  const row=l=>{l=Math.max(-85,Math.min(85,l))*RAD;return Math.min(n-1,Math.max(0,Math.floor((1-Math.asinh(Math.tan(l))/Math.PI)/2*n)))};
  const top=pov.lat+see/RAD,low=pov.lat-see/RAD,wide=Math.max(Math.abs(top),Math.abs(low))>80?180:Math.min(180,see/RAD/Math.cos(Math.max(Math.abs(top),Math.abs(low))*RAD));
  const x0=Math.floor((pov.lng-wide+180)/360*n),x1=Math.min(x0+n-1,Math.floor((pov.lng+wide+180)/360*n));
  for(let y=row(top);y<=row(low);y++)for(let x=x0;x<=x1;x++){
    const mid={lat:latOf(y+.5,n),lng:(x+.5)/n*360-180},d=away(mid,pov);
    if(d<see+Math.PI/n*1.5)out.push({x:((x%n)+n)%n,y,z,d});
  }
  return out.sort((a,b)=>a.d-b.d);
}
function skin(o){ // tile rows are spaced by Mercator; the sphere needs them spaced evenly in latitude
  const n=2**o.z,N=256,c=el('canvas');c.width=c.height=N;
  const g=c.getContext('2d'),north=latOf(o.y,n),south=latOf(o.y+1,n);
  for(let v=0;v<N;v++){
    const lat=(north+(south-north)*(v+.5)/N)*RAD,y=((1-Math.asinh(Math.tan(lat))/Math.PI)/2*n-o.y)*N;
    g.drawImage(o.c,0,Math.max(0,Math.min(N-1,y-.5)),N,1,0,v,N,1);
  }
  const t=new Texture(c);t.colorSpace=globe.globeMaterial().emissiveMap.colorSpace;t.anisotropy=4;t.needsUpdate=true;
  const m=unlit(globe.globeMaterial().clone(),t);
  o.north=north;o.south=south;o.free=()=>{t.dispose();m.dispose()};
  return m;
}
function unlit(m,t){ // show the picture at its own brightness, as the flat map does
  (m.color??=m.emissive.clone()).set('#000');m.specular?.set('#000');m.emissive.set('#fff');m.emissiveMap=t;m.map=m.bumpMap=null;m.needsUpdate=true;return m;
}
function terrain(){
  if(!is3D||!globe||!Texture||M.dem===false)return;
  const scale=focal()/pov.altitude*(devicePixelRatio||1)*2*Math.PI/256*Math.cos(Math.min(75,Math.abs(pov.lat))*RAD);
  let z=Math.max(2,Math.min(14,Math.round(Math.log2(scale)+.2))),want=around(z);
  while(want.length>70&&z>2)want=around(--z);
  const under=z>4?around(z-3):[];
  M.request([...under,...want]);
  const ready=[...under,...want].map(t=>M.cache.get(`${t.z}/${t.x}/${t.y}`)).filter(o=>o?.c);
  for(const o of ready){o.skin??=skin(o);o.lift=pov.altitude*(o.z===z?.003:.0015)}
  globe.tilesData(ready);
}
function rest(){ // wait until the globe settles, as the flat map does
  settle=0;if(performance.now()-turned<120)settle=setTimeout(rest,140);else terrain();
}
const note=text=>{let n=$('#globe-note');if(!text)return n?.remove();if(!n){n=el('p');n.id='globe-note';n.setAttribute('role','status');map.append(n)}n.textContent=text};

async function build(){
  await lib(GLOBE_LIB);
  const [W,H]=M.size;
  await new Promise(ok=>{
    const g=Globe({animateIn:false})(host).width(W).height(H)
      .globeImageUrl('data/relief/globe.webp').backgroundColor('#10151b')
      .atmosphereColor('#8da8c6').atmosphereAltitude(.16)
      .enablePointerInteraction(false)
      .tileLat(o=>(o.north+o.south)/2).tileLng(o=>(o.x+.5)/2**o.z*360-180)
      .tileWidth(o=>360/2**o.z).tileHeight(o=>o.north-o.south)
      .tileAltitude(o=>o.lift).tileMaterial(o=>o.skin)
      .tileCurvatureResolution(o=>360/2**o.z/12).tilesTransitionDuration(0)
      .onGlobeReady(()=>{globe=g;ok()});
  });
  const m=globe.globeMaterial();Texture=m.map.constructor;unlit(m,m.map);
  globe.renderer().setPixelRatio(Math.min(3,devicePixelRatio||1));
  const c=globe.controls();c.enableDamping=!M.still.matches;c.maxDistance=100*(1+FARTHEST);c.minDistance=100*(1+NEAREST);
  c.addEventListener('start',()=>{M.moved();globe.pointOfView({...globe.pointOfView()})}); // a drag stops any flight
}
$('#pins').addEventListener('wheel',e=>{ // scrolling over a pin still zooms the globe
  if(is3D&&globe){e.preventDefault();globe.renderer().domElement.dispatchEvent(new WheelEvent('wheel',e))}
},{passive:false});
function lens(){ // let the camera come as close as the flat map does
  const c=globe.camera(),near=Math.max(.003,Math.min(.1,pov.altitude*30));
  if(Math.abs(c.near/near-1)>.2){c.near=near;c.updateProjectionMatrix()}
}
function watch(){ // follow the camera while the globe is open
  if(!is3D)return;
  const p=globe.pointOfView();
  if(p.lat!==pov.lat||p.lng!==pov.lng||p.altitude!==pov.altitude){pov=p;cam=camera();turned=performance.now();lens();M.redraw()}
  requestAnimationFrame(watch);
}
async function open3D(){
  if(is3D)return;
  is3D=true;mark();host.hidden=over.hidden=false;
  const from=M.where(),atHome=M.home;
  M.setView(sphere);
  if(!globe){
    note('Loading 3D globe…');
    try{await (opening??=build());note()}
    catch(e){console.error(e);opening=null;if(is3D){close3D();note('The 3D globe could not load. Showing the 2D map.');setTimeout(note,4000)}return}
    if(!is3D)return; // switched back while it loaded
  }
  globe.resumeAnimation();sphere.size();
  if(atHome)sphere.home(true);
  else fly({lat:from.lat,lng:from.lng,altitude:Math.min(WHOLE*1.5,height(from.k,from.lat))},0,true);
  pov=globe.pointOfView();cam=camera();lens();entered={...pov};M.redraw();watch();
}
function close3D(){
  if(!is3D)return;
  is3D=false;mark();note();clearTimeout(settle);settle=0;host.hidden=over.hidden=true;globe?.pauseAnimation();
  const moved=globe&&entered&&(away(pov,entered)>1e-6||Math.abs(pov.altitude/entered.altitude-1)>.001);
  M.setView(M.flat);
  if(M.home)M.flat.home(true);
  else if(moved)M.goTo({lat:pov.lat,lng:pov.lng,k:flatZoom(pov.altitude,pov.lat)});
  entered=null;
}

/* ---------- Toolbar: the same buttons in both views ---------- */
const tools=el('nav');tools.id='atlas-tools';tools.setAttribute('aria-label','Map tools');
const tool=(text,fn,pressed)=>{const b=el('button','',text);b.type='button';b.onclick=fn;if(pressed!=null)b.setAttribute('aria-pressed',pressed);tools.append(b);return b};
tool('Specimens',openCatalogue);
const platesButton=tool('Plates',async()=>{
  const on=platesButton.getAttribute('aria-pressed')!=='true';
  platesButton.setAttribute('aria-pressed',on);platesButton.setAttribute('aria-pressed',await M.setPlates(on));
},false);
platesButton.title='Tectonic plate boundaries';platesButton.setAttribute('aria-label','Tectonic plates');
const b2=tool('2D',close3D,true),b3=tool('3D',open3D,false);
b2.title='Flat map';b2.setAttribute('aria-label','2D map');b3.title='Globe';b3.setAttribute('aria-label','3D globe');
const mark=()=>{b2.setAttribute('aria-pressed',!is3D);b3.setAttribute('aria-pressed',is3D)};
map.append(tools);

/* ---------- Exhibits ---------- */
const modal=el('div','atlas-modal');modal.hidden=true;
modal.innerHTML='<section class="atlas-sheet" role="dialog" aria-modal="true" aria-labelledby="atlas-title"><div class="atlas-head"><h2 id="atlas-title"></h2><button class="atlas-pill" type="button">Close</button></div><div class="atlas-body" id="atlas-content"></div></section>';
document.body.append(modal);
const shut=modal.querySelector('.atlas-pill');let back=null;
function openModal(title,...content){
  if(modal.hidden)back=document.activeElement;
  $('#atlas-title').textContent=title;$('#atlas-content').replaceChildren(...content);
  modal.hidden=false;modal.firstElementChild.scrollTop=0;shut.focus({preventScroll:true});
}
function closeModal(){if(modal.hidden)return;modal.hidden=true;$('#atlas-content').replaceChildren();if(back?.isConnected)back.focus({preventScroll:true})}
shut.onclick=closeModal;
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!modal.hidden)closeModal();else if(is3D&&e.target.id!=='q')close3D()}
  if(e.key==='Tab'&&!modal.hidden){ // keep focus inside the open dialog
    const f=[...modal.querySelectorAll('button,a,input')],first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
});

function openExhibit(r){
  const grid=el('div','atlas-grid'),left=el('div'),right=el('div'),hero=el('div','atlas-hero');
  left.append(hero);
  if(/^(photos\/|https:\/\/)/.test(r.photo)){
    const img=el('img');img.src=r.photo;img.alt=r.name;img.onerror=()=>{img.remove();drawRock(hero,left,r)};hero.append(img);
  }else drawRock(hero,left,r);
  right.append(el('p','atlas-muted',r.place),el('p','',r.notes||'No field description has been added yet.'));
  const facts=el('div','atlas-facts');
  for(const [k,v] of [['Type',M.cap(r.type)],['Collected',r.acquired||'Not recorded'],['Coordinates',`${r.lat.toFixed(4)}°, ${r.lon.toFixed(4)}°`],['Accuracy',`Likely within ${M.dist(r.radius)} of the pin`]]){
    const f=el('div','atlas-fact');f.append(el('b','',k),el('span','',v));facts.append(f);
  }
  const geo=el('p','atlas-status','Looking up the mapped geology here…');geology(r,geo);
  const actions=el('div','atlas-actions'),area=el('button','','Show area'),osm=el('a','','Open in OpenStreetMap');
  area.type='button';area.onclick=()=>{closeModal();M.show(r);M.moved();M.view.area(r)};
  osm.href=M.osm(r);osm.target='_blank';osm.rel='noopener';actions.append(area,osm);
  right.append(facts,geo,actions);grid.append(left,right);openModal(r.name,grid);
}
async function geology(r,out){
  try{
    const res=await fetch(`https://macrostrat.org/api/v2/geologic_units/map?lat=${r.lat}&lng=${r.lon}`);
    if(!res.ok)throw Error(res.status);
    const j=await res.json(),d=(j.success?.data||j.data||[])[0];
    if(!d){out.textContent='Macrostrat has no mapped unit at this point.';return}
    const top=d.t_age??d.t_int_age,base=d.b_age??d.b_int_age;
    const age=top!=null&&base!=null?`${base}–${top} million years`:d.best_int_name||d.age;
    out.textContent=[`Mapped geology at the pin: ${d.name||d.unit_name||d.strat_name||'unnamed unit'}.`,(d.lith||d.lithology)&&`Rock types: ${d.lith||d.lithology}.`,age&&`Age: ${age}.`,'Source: Macrostrat. This describes the area, not this specimen.'].filter(Boolean).join(' ');
  }catch(e){console.error(e);out.textContent='The geology lookup is unavailable right now.'}
}
async function drawRock(hero,left,r){ // an illustration for rocks without a photo
  const canvas=el('canvas'),msg=el('span','atlas-muted','Loading 3D model…');hero.append(canvas,msg);
  try{
    if(!window.THREE)await lib(THREE_LIB);
    if(!canvas.isConnected)return;
    const THREE=window.THREE,w=hero.clientWidth,h=hero.clientHeight;
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,w/h,.1,100);cam.position.z=4.1;
    const gl=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h,false);
    scene.add(new THREE.HemisphereLight(0xe6f0ff,0x28221b,2.1));
    for(const [c,i,x,y,z] of [[0xffffff,3,-3,4,5],[0x8bb6c9,1.2,3,-2,-3]]){const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
    const seed=[...r.name].reduce((a,c)=>a+c.charCodeAt(0),0),geo=new THREE.IcosahedronGeometry(1,16),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const s=1+Math.sin(x*8+seed)*Math.cos(y*7+seed*.3)*Math.sin(z*9+seed*.1)*.075+Math.sin(x*17+y*11+seed)*.018;
      p.setXYZ(i,x*s*1.12,y*s*.78,z*s*.92);
    }
    geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({color:M.tint(`--${r.type}`),roughness:.88,metalness:.04}),rock=new THREE.Mesh(geo,mat);scene.add(rock);
    msg.remove();left.append(el('p','atlas-muted','Illustration, not a scan of this rock. Drag to turn it.'));
    let drag=null;canvas.style.cursor='grab';
    canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'};
    canvas.onpointermove=e=>{if(!drag)return;rock.rotation.y+=(e.clientX-drag[0])*.012;rock.rotation.x+=(e.clientY-drag[1])*.012;drag=[e.clientX,e.clientY]};
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;canvas.style.cursor='grab'};
    (function spin(){
      if(!canvas.isConnected){gl.dispose();gl.forceContextLoss();geo.dispose();mat.dispose();return}
      if(!drag&&!M.still.matches)rock.rotation.y+=.0025;
      gl.render(scene,cam);requestAnimationFrame(spin);
    })();
  }catch(e){console.error(e);msg.textContent='The 3D model could not load.'}
}
function openCatalogue(){
  const find=el('input'),cards=el('div','atlas-cards');
  find.id='atlas-find';find.type='search';find.placeholder='Search rocks or places';find.setAttribute('aria-label','Search the catalogue');
  const paint=()=>cards.replaceChildren(...M.rocks.filter(r=>M.match(r,find.value)).map(r=>{
    const b=el('button','atlas-card'),t=el('span'),dot=el('span','dot');
    b.type='button';dot.style.setProperty('--c',`var(--${r.type})`);t.append(el('b','',r.name),el('small','',r.place));b.append(dot,t);
    b.onclick=()=>{M.show(r,true);openExhibit(r)};return b;
  }));
  find.oninput=paint;paint();openModal(`Specimens (${M.rocks.length})`,find,cards);
}

window.RocksAtlas={openExhibit,open3D,close3D};
// Fetch the globe library once the page is idle, so the first switch to 3D is quick.
const warm=()=>lib(GLOBE_LIB).catch(()=>{});
'requestIdleCallback' in window?requestIdleCallback(warm,{timeout:2500}):setTimeout(warm,1200);
})();
