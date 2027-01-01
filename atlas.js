(()=>{'use strict';
const map=document.getElementById('map'); if(!map)return;
const $=s=>document.querySelector(s), el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const tools=el('nav');tools.id='atlas-tools';tools.setAttribute('aria-label','Atlas tools');
const addTool=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;tools.append(b);return b};
map.append(tools);
const modal=el('div','atlas-modal');modal.hidden=true;modal.innerHTML='<section class="atlas-sheet" role="dialog" aria-modal="true" aria-labelledby="atlas-title"><header class="atlas-head"><h2 id="atlas-title">Specimen exhibit</h2><button class="atlas-close" type="button">Close</button></header><div class="atlas-body" id="atlas-content"></div></section>';document.body.append(modal);
const close=()=>{modal.hidden=true;document.body.style.overflow=''};modal.querySelector('.atlas-close').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();hideGlobe()}});
let specimens=[],tectonic=null,globeHost=null,globeCanvasHost=null,globe=null,tectonicVisible=false,tect=null;
const parseCSV=s=>{const rows=[];let row=[],v='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'&&q&&s[i+1]==='"'){v+='"';i++}else if(c==='"')q=!q;else if(c===','&&!q){row.push(v);v=''}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&s[i+1]==='\n')i++;row.push(v);if(row.some(Boolean))rows.push(row);row=[];v=''}else v+=c}row.push(v);if(row.some(Boolean))rows.push(row);const h=rows.shift();return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])))};
const typeColor=t=>({igneous:'#e05b4f',sedimentary:'#d6a43d',metamorphic:'#9b79d2',mineral:'#35b7a9',fossil:'#5796e8',other:'#92999d',unsorted:'#b8bdc0'}[t]||'#b8bdc0');
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){try{const r=await fetch('rocks.csv');if(!r.ok)throw Error('rocks.csv '+r.status);specimens=parseCSV(await r.text()).map((d,i)=>({...d,id:'r'+i,lat:+d.lat,lon:+d.lon,type:d.type||'unsorted'})).filter(d=>d.name&&Number.isFinite(d.lat)&&Number.isFinite(d.lon));}catch(e){console.error('Atlas data:',e)}}
function openExhibit(s){modal.hidden=false;document.body.style.overflow='hidden';$('#atlas-title').textContent=s.name;const c=$('#atlas-content');c.replaceChildren();const grid=el('div','atlas-grid'),left=el('div'),right=el('div'),hero=el('div','atlas-hero');left.append(hero);
if(s.photo&&(/^(photos\/|https:\/\/)/.test(s.photo))){const img=el('img');img.src=s.photo;img.alt=s.name;img.style.cssText='width:100%;max-height:300px;object-fit:contain;border-radius:12px';img.onerror=()=>{img.remove();drawPebble(hero,s)};hero.append(img)}else drawPebble(hero,s);
const intro=el('p','',s.notes||'No field description has been added yet.');right.append(el('p','atlas-muted',s.place),el('h3','',s.name),intro);
const facts=el('div','atlas-facts');[['Classification',s.type],['Coordinates',s.lat.toFixed(4)+'°, '+s.lon.toFixed(4)+'°'],['Location precision','± '+(s.radius_m||500)+' m'],['Collected',s.acquired||'Not recorded']].forEach(([k,v])=>{const f=el('div','atlas-fact');f.append(el('b','',k),el('span','',v));facts.append(f)});right.append(facts);
const geo=el('div','atlas-status','Geological context: loading Macrostrat data…');right.append(geo);lookupGeology(s,geo);
const actions=el('div','atlas-buttons');const osm=el('a','','Open location ↗');osm.href='https://www.openstreetmap.org/?mlat='+s.lat+'&mlon='+s.lon+'#map=12/'+s.lat+'/'+s.lon;osm.target='_blank';osm.rel='noopener';osm.style.color='inherit';actions.append(osm);right.append(actions);grid.append(left,right);c.append(grid)}
async function lookupGeology(s,target){try{const u='https://macrostrat.org/api/v2/geologic_units/map?lat='+encodeURIComponent(s.lat)+'&lng='+encodeURIComponent(s.lon);const r=await fetch(u);if(!r.ok)throw Error(r.status);const j=await r.json(),d=j.success?.data?.[0]||j.data?.[0];if(!d){target.textContent='Macrostrat did not return a mapped unit at this coordinate. Treat the specimen identification as provisional.';return}const unit=d.name||d.unit_name||'Mapped geological unit',age=d.t_age!=null&&d.b_age!=null?d.t_age+'–'+d.b_age+' Ma':d.age||'Age not reported',lith=d.lith||d.lithology||'Lithology not reported';target.textContent='Nearby mapped geology: '+unit+'. Lithology: '+lith+'. Approximate age: '+age+'. Regional map context, not a laboratory identification of this specimen.'}catch(e){target.textContent='Geological lookup unavailable right now. The exhibit remains usable; location and rock notes are the collection record.'}}
async function drawPebble(host,s){const canvas=el('canvas');canvas.width=700;canvas.height=420;host.append(canvas);const note=el('p','atlas-muted','Loading interactive 3D specimen study…');host.append(note);try{if(!window.THREE){await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.src='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';tag.onload=resolve;tag.onerror=reject;document.head.append(tag)})}const THREE=window.THREE;if(!THREE)throw Error('Three.js unavailable');note.remove();const scene=new THREE.Scene();scene.background=new THREE.Color('#39433f');const camera=new THREE.PerspectiveCamera(34,700/420,.1,100);camera.position.set(0,0,4.1);const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(700,420,false);renderer.outputColorSpace=THREE.SRGBColorSpace;scene.add(new THREE.HemisphereLight(0xe6f0ff,0x28221b,2.1));const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(-3,4,5);scene.add(key);const fill=new THREE.DirectionalLight(0x8bb6c9,1.2);fill.position.set(3,-2,-3);scene.add(fill);const seed=[...s.name].reduce((a,c)=>a+c.charCodeAt(0),0),geo=new THREE.IcosahedronGeometry(1,5),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),noise=Math.sin(x*8+seed)*Math.cos(y*7+seed*.3)*Math.sin(z*9+seed*.1);const r=1+noise*.075+Math.sin(x*17+y*11+seed)*.018;pos.setXYZ(i,x*r*1.12,y*r*.78,z*r*.92)}geo.computeVertexNormals();const mat=new THREE.MeshStandardMaterial({color:typeColor(s.type),roughness:.88,metalness:.04,flatShading:false});const rock=new THREE.Mesh(geo,mat);scene.add(rock);const floor=new THREE.Mesh(new THREE.CircleGeometry(2,64),new THREE.MeshBasicMaterial({color:'#39433f'}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.18;scene.add(floor);let down=false,lastX=0,lastY=0;canvas.style.cursor='grab';canvas.onpointerdown=e=>{down=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'};canvas.onpointermove=e=>{if(down){rock.rotation.y+=(e.clientX-lastX)*.012;rock.rotation.x+=(e.clientY-lastY)*.012;lastX=e.clientX;lastY=e.clientY}};canvas.onpointerup=()=>{down=false;canvas.style.cursor='grab'};canvas.onpointercancel=()=>{down=false};let alive=true;const animate=()=>{if(!alive||!canvas.isConnected||modal.hidden){alive=false;renderer.dispose();geo.dispose();mat.dispose();return}if(!down)rock.rotation.y+=.0025;renderer.render(scene,camera);requestAnimationFrame(animate)};animate();}catch(e){note.textContent='Interactive 3D preview could not start in this browser. The specimen record remains available.';console.error(e)}}
function showSpecimenBrowser(){modal.hidden=false;document.body.style.overflow='hidden';$('#atlas-title').textContent='Collection catalogue';const c=$('#atlas-content');c.replaceChildren();const intro=el('p','atlas-muted',specimens.length+' specimens · Select a record to open its exhibit.');const search=el('input');search.type='search';search.placeholder='Find a specimen or locality';search.setAttribute('aria-label','Search specimens');search.style.cssText='width:100%;padding:11px;border:1px solid var(--line);border-radius:9px;background:var(--sea);color:var(--ink);margin:8px 0 14px';const list=el('div','');list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px';const paint=()=>{const q=search.value.toLowerCase();list.replaceChildren(...specimens.filter(x=>(x.name+' '+x.place+' '+x.type).toLowerCase().includes(q)).map(x=>{const b=el('button','atlas-fact');b.type='button';b.style.cssText='text-align:left;border:1px solid var(--line);color:var(--ink);cursor:pointer';b.append(el('b','',x.name),el('span','',x.place+' · '+x.type));b.onclick=()=>openExhibit(x);return b}))};search.oninput=paint;c.append(intro,search,list);paint()}
function hideGlobe(){
  if(!globeHost)return;
  globeHost.classList.remove('active');
  globeHost.setAttribute('aria-hidden','true');
  const b=map.querySelector('#atlas-tools button[data-globe]');
  if(b)b.setAttribute('aria-pressed','false');
}
let globeLoading=null,globeResize=null;
function globeSize(){
  if(!globeHost||!globeCanvasHost)return;
  const r=map.getBoundingClientRect();
  globeHost.style.left=r.left+'px';
  globeHost.style.top=r.top+'px';
  globeHost.style.width=r.width+'px';
  globeHost.style.height=r.height+'px';
  if(globe){
    const w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));
    globe.width(w).height(h);
  }
}
async function showGlobe(){
  if(!specimens.length)return;
  if(!globeHost){
    globeHost=el('div');
    globeHost.id='atlas-globe';
    globeHost.setAttribute('aria-hidden','true');
    globeCanvasHost=el('div');
    globeCanvasHost.id='atlas-globe-canvas';
    const actions=el('div','globe-actions');
    const nav=el('nav','globe-nav');
    nav.setAttribute('aria-label','Globe navigation');
    const zoomIn=el('button','globe-nav-button');
    zoomIn.type='button';zoomIn.setAttribute('aria-label','Zoom in');
    zoomIn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    zoomIn.addEventListener('click',()=>{if(globe){const v=globe.pointOfView();globe.pointOfView({...v,altitude:Math.max(.18,(v.altitude||2.35)*.72)},350)}});
    const zoomOut=el('button','globe-nav-button');
    zoomOut.type='button';zoomOut.setAttribute('aria-label','Zoom out');
    zoomOut.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
    zoomOut.addEventListener('click',()=>{if(globe){const v=globe.pointOfView();globe.pointOfView({...v,altitude:Math.min(5.5,(v.altitude||2.35)/.72)},350)}});
    const home=el('button','globe-nav-button');
    home.type='button';home.setAttribute('aria-label','Home: reset globe view');home.title='Home';
    home.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-6h4v6"/></svg>';
    home.addEventListener('click',()=>{if(globe)globe.pointOfView({lat:15,lng:0,altitude:2.35},650)});
    nav.append(zoomIn,zoomOut,home);
    tect=el('button','globe-tectonic','Tectonic plates');
    tect.type='button';
    tect.setAttribute('role','checkbox');
    tect.setAttribute('aria-checked','false');
    tect.setAttribute('aria-pressed','false');
    tect.setAttribute('aria-checked','false');
    tect.addEventListener('click',toggleTectonicBoundaries);
    const back=el('button','globe-close','Return to map');
    back.type='button';
    back.addEventListener('click',hideGlobe);
    actions.append(tect,back);
    const loading=el('div','globe-loading','Preparing 3D Earth…');
    globeHost.append(globeCanvasHost,loading,nav,actions);
    globeHost.dataset.loading='true';
    document.body.append(globeHost);
    if(typeof ResizeObserver!=='undefined'){
      globeResize=new ResizeObserver(()=>{if(globeHost.classList.contains('active'))globeSize()});
      globeResize.observe(map);
    }else window.addEventListener('resize',globeSize);
  }
  globeHost.classList.add('active');
  globeHost.setAttribute('aria-hidden','false');
  const b=map.querySelector('#atlas-tools button[data-globe]');
  if(b)b.setAttribute('aria-pressed','true');
  globeSize();
  if(globe){requestAnimationFrame(globeSize);return}
  if(globeLoading){await globeLoading;globeSize();return}
  const script=src=>new Promise((resolve,reject)=>{
    if(window.Globe)return resolve();
    const existing=document.querySelector('script[data-globe-library]');
    if(existing){
      existing.addEventListener('load',resolve,{once:true});
      existing.addEventListener('error',reject,{once:true});
      return;
    }
    const tag=document.createElement('script');
    tag.src=src;tag.dataset.globeLibrary='true';
    tag.onload=resolve;tag.onerror=reject;document.head.append(tag);
  });
  globeLoading=(async()=>{
    try{
      await script('https://unpkg.com/globe.gl');
      if(!globeHost.classList.contains('active'))return;
      globe=Globe()(globeCanvasHost)
        .width(Math.max(1,globeCanvasHost.clientWidth))
        .height(Math.max(1,globeCanvasHost.clientHeight))
        .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
        .backgroundColor('#10151b')
        .showAtmosphere(true)
        .atmosphereColor('#8da8c6')
        .atmosphereAltitude(.16)
        .pointsData(specimens)
        .pointLat(d=>d.lat)
        .pointLng(d=>d.lon)
        .pointColor(d=>d.isCluster?'#f0b45c':typeColor(d.type))
        .pointRadius(d=>d.isCluster?Math.min(.3875,.2125+Math.log2(d.count)*.0475):.2125)
        .pointAltitude(d=>d.isCluster ? .055 : .035)
        .pointResolution(20)
        .pointLabel(d=>d.isCluster
          ?'<div style="font:500 13px Schibsted Grotesk,sans-serif;padding:5px 8px"><b>'+d.count+' specimens</b><br>Click to zoom in</div>'
          :'<div style="font:500 13px Schibsted Grotesk,sans-serif;padding:5px 8px"><b>'+esc(d.name)+'</b><br>'+esc(d.place)+'</div>')
        .onPointClick(d=>{
          if(d.isCluster){
            const current=globe.pointOfView().altitude||2.35;
            globe.pointOfView({lat:d.lat,lng:d.lon,altitude:Math.max(.28,current*.48)},850);
          }else openExhibit(d);
        });
      const renderer=globe.renderer();
      renderer.setPixelRatio(Math.min(3,(window.devicePixelRatio||1)*1.5));
      globe.controls().autoRotate=false;
      globe.controls().enableDamping=true;
      globe.controls().dampingFactor=.08;
      globe.controls().rotateSpeed=.65;
      globe.controls().zoomSpeed=.8;
      globe.enablePointerInteraction(true);
      globe.pointOfView({lat:15,lng:0,altitude:2.35},0);
      let clusterFrame=0;
      const refreshGlobeClusters=()=>{
        if(clusterFrame||!globeHost?.classList.contains('active'))return;
        clusterFrame=requestAnimationFrame(()=>{
          clusterFrame=0;
          const altitude=globe.pointOfView().altitude||2.35;
          const buckets=new Map();
          for(const specimen of specimens){
            if(altitude<=.62){buckets.set(specimen.id,{lat:specimen.lat,lng:specimen.lon,items:[specimen]});continue}
            // Keep separate collection localities separate: a coarse lat/lon grid
            // can incorrectly merge unrelated sites such as Watkins Glen and Stowe.
            const key=(specimen.place||'').trim().toLowerCase()+'|'+specimen.lat.toFixed(4)+'|'+specimen.lon.toFixed(4);
            if(!buckets.has(key))buckets.set(key,{lat:0,lng:0,items:[]});
            buckets.get(key).items.push(specimen);
          }
          const points=[];
          for(const bucket of buckets.values()){
            if(bucket.items.length===1){points.push(bucket.items[0]);continue}
            const lat=bucket.items.reduce((n,d)=>n+d.lat,0)/bucket.items.length;
            const sin=bucket.items.reduce((n,d)=>n+Math.sin(d.lon*Math.PI/180),0);
            const cos=bucket.items.reduce((n,d)=>n+Math.cos(d.lon*Math.PI/180),0);
            const lng=Math.atan2(sin,cos)*180/Math.PI;
            points.push({id:'cluster-'+bucket.items.map(d=>d.id).join('-'),name:'Specimen group',place:bucket.items.map(d=>d.place).join(', '),lat,lng:lng,lon:lng,count:bucket.items.length,isCluster:true});
          }
          globe.pointsData(points);
        });
      };
      globe.controls().addEventListener('change',refreshGlobeClusters);
      refreshGlobeClusters();
      globeHost.querySelector('.globe-loading')?.remove();
      globeHost.dataset.loading='false';
      requestAnimationFrame(globeSize);
    }catch(e){
      const loading=globeHost.querySelector('.globe-loading');
      if(loading)loading.textContent='The 3D Earth could not load. Use Return to map to continue exploring the collection.';
      console.error('Rocks globe:',e);
    }finally{globeHost.dataset.loading='false';globeLoading=null}
  })();
  await globeLoading;
  globeSize();
}
async function toggleTectonicBoundaries(){
  if(tectonicVisible){
    tectonicVisible=false;
    if(globe)globe.pathsData([]);
    tect.setAttribute('aria-pressed','false');
    tect.setAttribute('aria-checked','false');
    return;
  }
  tect.setAttribute('aria-pressed','true');
  tect.setAttribute('aria-checked','true');
  try{
    if(!globe||!globeHost?.classList.contains('active'))throw Error('Open the globe before enabling tectonic plates');
    if(!tectonic){
      const r=await fetch('https://raw.githubusercontent.com/fraxen/tectonicplates/master/GeoJSON/PB2002_boundaries.json');
      if(!r.ok)throw Error('Boundary dataset HTTP '+r.status);
      tectonic=await r.json();
    }
    const paths=[];
    for(const feature of tectonic.features||[]){
      const geometry=feature.geometry;
      if(!geometry)continue;
      let lines=[];
      if(geometry.type==='LineString')lines=[geometry.coordinates];
      else if(geometry.type==='MultiLineString')lines=geometry.coordinates;
      for(const line of lines){
        const coords=line.filter(p=>Array.isArray(p)&&Number.isFinite(+p[0])&&Number.isFinite(+p[1]))
          .map(p=>({lat:+p[1],lng:+p[0]}));
        if(coords.length>1)paths.push({coords});
      }
    }
    if(!paths.length)throw Error('No usable LineString or MultiLineString features in boundary dataset');
    globe.pathsData(paths)
      .pathPoints('coords')
      .pathPointLat(p=>p.lat)
      .pathPointLng(p=>p.lng)
      .pathColor(()=> '#f0b45c')
      .pathStroke(.9)
      .pathResolution(2);
    tectonicVisible=true;
  }catch(e){
    tectonicVisible=false;
    tect.setAttribute('aria-pressed','false');
    tect.setAttribute('aria-checked','false');
    console.error('Tectonic boundaries:',e);
  }
}
addTool('Specimens',showSpecimenBrowser);
const globeButton=addTool('3D Earth',showGlobe);globeButton.dataset.globe='true';globeButton.setAttribute('aria-pressed','false');
function warmGlobeLibrary(){
  const warm=()=>{
    if(window.Globe||document.querySelector('script[data-globe-library]'))return;
    const tag=document.createElement('script');
    tag.src='https://unpkg.com/globe.gl';
    tag.dataset.globeLibrary='true';
    tag.onerror=()=>tag.remove();
    document.head.append(tag);
  };
  if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:2500});
  else setTimeout(warm,1200);
}
load().then(()=>{
  warmGlobeLibrary();
  if(!specimens.length){tools.title='Atlas tools; specimen data is unavailable';tools.querySelectorAll('button').forEach(b=>b.disabled=true);return}
});
function showAreaOnGlobe(s){
  if(!globe||!globeHost?.classList.contains('active'))return false;
  globe.pointOfView({lat:s.lat,lng:s.lon,altitude:1.45},900);
  return true;
}
window.RocksAtlas={openExhibit,showGlobe,hideGlobe,showAreaOnGlobe,isGlobeVisible:()=>!!globeHost?.classList.contains('active')};
})();