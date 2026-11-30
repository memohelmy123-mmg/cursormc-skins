(() => {
  const $ = (id) => document.getElementById(id);
  const SIZE = 64;
  const texture = $('textureCanvas');
  const tctx = texture.getContext('2d', { willReadFrequently: true });
  const previewCanvas = $('skinCanvas');
  const colorPicker = $('colorPicker');
  const palette = ['#8b5a3c','#f0c7a1','#35251f','#171923','#e7e2d9','#ffffff','#9a7cff','#65449a','#315c9c','#4c8a65','#d8aa42','#b84f54','#242b3a','#7d8797'];
  const demoSkins = [
    {name:'Ender Explorer',cat:'adventure',skin:'#b77d58',shirt:'#334b79',pants:'#28334f',bg:'linear-gradient(145deg,#272344,#40345c)',hair:'#251b28'},
    {name:'Forest Ranger',cat:'adventure',skin:'#d5a47e',shirt:'#4b7659',pants:'#384b42',bg:'linear-gradient(145deg,#1d3931,#345a48)',hair:'#493326'},
    {name:'Void Knight',cat:'fantasy',skin:'#c18a69',shirt:'#393c55',pants:'#282b3d',bg:'linear-gradient(145deg,#24233b,#403653)',hair:'#24202c'},
    {name:'Sunset Mage',cat:'fantasy',skin:'#e3b18a',shirt:'#8a4f78',pants:'#443451',bg:'linear-gradient(145deg,#4a2e50,#75475c)',hair:'#583246'},
    {name:'Frost Walker',cat:'adventure',skin:'#e0b99b',shirt:'#6b9eaf',pants:'#526b83',bg:'linear-gradient(145deg,#263d51,#42677b)',hair:'#4a3a38'},
    {name:'Street Runner',cat:'casual',skin:'#a96f50',shirt:'#d2a94d',pants:'#323c54',bg:'linear-gradient(145deg,#34313a,#544b50)',hair:'#211d1b'},
    {name:'Pixel Pilot',cat:'casual',skin:'#e0b18d',shirt:'#4b6da0',pants:'#3c4356',bg:'linear-gradient(145deg,#26364f,#435a7d)',hair:'#5b4635'},
    {name:'Mushroom Scout',cat:'fantasy',skin:'#c78e6a',shirt:'#b64f50',pants:'#5b473c',bg:'linear-gradient(145deg,#4b2b3d,#72424a)',hair:'#39221f'},
    {name:'Desert Nomad',cat:'adventure',skin:'#b87d5c',shirt:'#b18a52',pants:'#65513e',bg:'linear-gradient(145deg,#51402a,#79613b)',hair:'#38271f'},
    {name:'Cloud Hoodie',cat:'casual',skin:'#efc6a4',shirt:'#7774a8',pants:'#3b405d',bg:'linear-gradient(145deg,#30334d,#4c4a70)',hair:'#674536'},
    {name:'Crystal Sage',cat:'fantasy',skin:'#d8a989',shirt:'#478b8b',pants:'#334d5a',bg:'linear-gradient(145deg,#23444b,#376b70)',hair:'#352b38'},
    {name:'Night Courier',cat:'casual',skin:'#a76e50',shirt:'#343b4b',pants:'#252b38',bg:'linear-gradient(145deg,#20232e,#393d4d)',hair:'#1d1b22'}
  ];
  let pixels = new Uint8ClampedArray(SIZE*SIZE*4);
  let tool = 'pencil', color = colorPicker.value, zoom = 8, activeModel = 'default';
  let undoStack = [], redoStack = [], drawing = false, activeFilter = 'all', searchTerm = '';
  let showBase = true, showOverlay = true, skinViewer = null, toastTimer = null;
  let activeName = 'Untitled skin';

  function hexRgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255]}
  function setPixel(x,y,rgba){if(x<0||y<0||x>=SIZE||y>=SIZE)return;let i=(y*SIZE+x)*4;pixels.set(rgba,i)}
  function getPixel(x,y){let i=(y*SIZE+x)*4;return Array.from(pixels.slice(i,i+4))}
  function fillPixels(rgba){for(let i=0;i<pixels.length;i+=4)pixels.set(rgba,i)}
  function saveHistory(){undoStack.push(pixels.slice());if(undoStack.length>40)undoStack.shift();redoStack=[];updateHistoryButtons()}
  function updateHistoryButtons(){$('undoBtn').disabled=!undoStack.length;$('redoBtn').disabled=!redoStack.length}
  function drawTexture(){
    const image=tctx.createImageData(SIZE,SIZE);image.data.set(pixels);tctx.putImageData(image,0,0);
    $('saveStatus').textContent='Changes saved in this tab';
    if(skinViewer) updateViewer();
  }
  function seedSkin(){
    fillPixels([0,0,0,0]);
    // Simple recognizable 64x64 skin texture: head, torso, arms and legs regions.
    const skin=hexRgb('#c58d6c'), hair=hexRgb('#30252a'), shirt=hexRgb('#7056a2'), pants=hexRgb('#34415f'), boot=hexRgb('#242b3a');
    rect(8,0,8,8,hair);rect(16,0,8,8,hair);rect(0,8,8,8,skin);rect(8,8,8,8,skin);rect(16,8,8,8,skin);rect(24,8,8,8,skin);
    rect(8,8,8,2,hair);rect(8,12,2,1,[40,30,32,255]);rect(13,12,2,1,[40,30,32,255]);
    rect(20,20,8,12,shirt);rect(28,20,4,12,shirt);rect(16,20,4,12,shirt);rect(44,20,4,12,shirt);rect(48,20,4,12,shirt);
    rect(20,32,4,12,pants);rect(24,32,4,12,pants);rect(4,20,4,12,skin);rect(8,20,4,12,skin);rect(12,20,4,12,skin);rect(40,20,4,12,skin);rect(52,20,4,12,skin);rect(56,20,4,12,skin);
    rect(4,32,4,12,skin);rect(8,32,4,12,skin);rect(12,32,4,12,skin);rect(44,32,4,12,skin);rect(48,32,4,12,skin);rect(52,32,4,12,skin);
    rect(4,52,4,12,boot);rect(8,52,4,12,boot);rect(20,52,4,12,boot);rect(24,52,4,12,boot);
    drawTexture();
  }
  function rect(x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)setPixel(xx,yy,c)}
  function initViewer(){
    if(!window.skinview3d){$('viewerFallback').classList.remove('hidden');return}
    try{
      skinViewer = new skinview3d.SkinViewer({canvas:previewCanvas,width:previewCanvas.clientWidth||500,height:390,skin:makeBlob()});
      skinViewer.controls.enableRotate=true;skinViewer.controls.enableZoom=true;skinViewer.controls.enablePan=false;
      skinViewer.fov=55;skinViewer.zoom=0.9;skinViewer.animation=new skinview3d.IdleAnimation();
      skinViewer.background=null;
      $('viewerFallback').classList.add('hidden');
      updateViewer();
      window.addEventListener('resize',()=>{if(skinViewer){skinViewer.width=previewCanvas.clientWidth;skinViewer.height=previewCanvas.clientHeight}});
    }catch(e){$('viewerFallback').classList.remove('hidden');console.warn('3D preview unavailable',e)}
  }
  function makeBlob(){
    const c=document.createElement('canvas');c.width=64;c.height=64;c.getContext('2d').putImageData(tctx.getImageData(0,0,64,64),0,0);
    return new Promise(resolve=>c.toBlob(resolve,'image/png'));
  }
  async function updateViewer(){
    if(!skinViewer)return;
    const blob=await makeBlob();const url=URL.createObjectURL(blob);
    try{await skinViewer.loadSkin(url,{model:activeModel==='slim'?'slim':'default'});setTimeout(()=>URL.revokeObjectURL(url),1500)}catch(e){console.warn(e)}
  }
  function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
  function setColor(c){color=c;colorPicker.value=c;$('colorHex').textContent=c.toUpperCase();document.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('selected',s.dataset.color===c))}
  function buildPalette(){const host=$('swatches');palette.forEach(c=>{const b=document.createElement('button');b.className='swatch';b.style.background=c;b.dataset.color=c;b.title=c;b.addEventListener('click',()=>setColor(c));host.appendChild(b)});setColor(color)}
  function coords(ev){const r=texture.getBoundingClientRect();return [Math.floor((ev.clientX-r.left)/r.width*SIZE),Math.floor((ev.clientY-r.top)/r.height*SIZE)]}
  function flood(x,y,target,replacement){
    if(target.every((v,i)=>v===replacement[i]))return;
    const stack=[[x,y]],seen=new Uint8Array(SIZE*SIZE);
    while(stack.length){const [cx,cy]=stack.pop();if(cx<0||cy<0||cx>=SIZE||cy>=SIZE)continue;const idx=cy*SIZE+cx;if(seen[idx])continue;seen[idx]=1;
      const cur=getPixel(cx,cy);if(!cur.every((v,i)=>v===target[i]))continue;setPixel(cx,cy,replacement);stack.push([cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]);
    }
  }
  function editAt(x,y){
    if(x<0||y<0||x>=64||y>=64)return;
    if(tool==='eyedropper'){const p=getPixel(x,y);setColor('#'+p.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join(''));return}
    if(tool==='fill'){saveHistory();flood(x,y,getPixel(x,y),hexRgb(color));drawTexture();return}
    setPixel(x,y,tool==='eraser'?[0,0,0,0]:hexRgb(color));drawTexture();
  }
  texture.addEventListener('pointerdown',e=>{const [x,y]=coords(e);if(tool==='fill'||tool==='eyedropper'){editAt(x,y);return}saveHistory();drawing=true;texture.setPointerCapture(e.pointerId);editAt(x,y)});
  texture.addEventListener('pointermove',e=>{if(drawing){const [x,y]=coords(e);editAt(x,y)}});
  texture.addEventListener('pointerup',()=>{drawing=false});texture.addEventListener('pointercancel',()=>drawing=false);
  colorPicker.addEventListener('input',e=>setColor(e.target.value));
  document.querySelectorAll('.tool').forEach(b=>b.addEventListener('click',()=>{tool=b.dataset.tool;document.querySelectorAll('.tool').forEach(x=>x.classList.toggle('active',x===b))}));
  $('undoBtn').addEventListener('click',()=>{if(!undoStack.length)return;redoStack.push(pixels.slice());pixels=undoStack.pop();drawTexture();updateHistoryButtons()});
  $('redoBtn').addEventListener('click',()=>{if(!redoStack.length)return;undoStack.push(pixels.slice());pixels=redoStack.pop();drawTexture();updateHistoryButtons()});
  $('zoomIn').addEventListener('click',()=>{zoom=Math.min(16,zoom+2);$('zoomLabel').textContent=zoom+'×';texture.style.width=(SIZE*zoom)+'px'});
  $('zoomOut').addEventListener('click',()=>{zoom=Math.max(4,zoom-2);$('zoomLabel').textContent=zoom+'×';texture.style.width=(SIZE*zoom)+'px'});
  $('resetView').addEventListener('click',()=>{if(skinViewer){skinViewer.camera.position.set(25,15,35);skinViewer.controls.reset();skinViewer.zoom=.9}});
  document.querySelectorAll('.model-option').forEach(b=>b.addEventListener('click',()=>{activeModel=b.dataset.model;document.querySelectorAll('.model-option').forEach(x=>x.classList.toggle('selected',x===b));updateViewer()}));
  document.querySelectorAll('.layer-chip').forEach(b=>b.addEventListener('click',()=>{b.classList.toggle('selected');if(b.dataset.layer==='base')showBase=b.classList.contains('selected');else showOverlay=b.classList.contains('selected');toast('Layer visibility controls are visual in this starter editor')}));
  function downloadSkin(){const c=document.createElement('canvas');c.width=64;c.height=64;c.getContext('2d').putImageData(tctx.getImageData(0,0,64,64),0,0);c.toBlob(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(activeName.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'cursormc-skin')+'.png';a.click();URL.revokeObjectURL(a.href);toast('Skin exported as PNG')})}
  $('downloadBtn').addEventListener('click',downloadSkin);$('topExport').addEventListener('click',downloadSkin);
  function importFile(file){
    if(!file)return;if(file.type!=='image/png'){toast('Please choose a PNG skin file');return}
    const img=new Image();const url=URL.createObjectURL(file);
    img.onload=()=>{if(img.width!==64||img.height!==64){URL.revokeObjectURL(url);toast('Skin must be exactly 64 × 64 pixels');return}
      saveHistory();const c=document.createElement('canvas');c.width=64;c.height=64;c.getContext('2d').drawImage(img,0,0);pixels=new Uint8ClampedArray(c.getContext('2d').getImageData(0,0,64,64).data);activeName=file.name.replace(/\.png$/i,'');$('skinName').textContent=activeName;drawTexture();URL.revokeObjectURL(url);toast('Skin imported successfully')};
    img.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read that PNG')};img.src=url;
  }
  $('fileInput').addEventListener('change',e=>{importFile(e.target.files[0]);e.target.value=''});
  function openImport(){$('fileInput').click()}
  $('importBtn').addEventListener('click',openImport);$('galleryImport').addEventListener('click',openImport);
  document.querySelectorAll('[data-action="upload"]').forEach(b=>b.addEventListener('click',openImport));
  document.querySelectorAll('[data-action="download"]').forEach(b=>b.addEventListener('click',downloadSkin));
  function loadDemo(skin){
    saveHistory();fillPixels([0,0,0,0]);const sk=hexRgb(skin.skin),ha=hexRgb(skin.hair),sh=hexRgb(skin.shirt),pa=hexRgb(skin.pants);
    // Head and hair/front face areas, torso, arms, legs. Transparent unused atlas areas remain transparent.
    rect(8,0,8,8,ha);rect(16,0,8,8,ha);rect(0,8,8,8,sk);rect(8,8,8,8,sk);rect(16,8,8,8,sk);rect(24,8,8,8,sk);rect(8,8,8,2,ha);rect(10,12,2,1,[35,28,28,255]);rect(14,12,2,1,[35,28,28,255]);
    rect(20,20,8,12,sh);rect(28,20,4,12,sh);rect(16,20,4,12,sh);rect(44,20,4,12,sh);rect(48,20,4,12,sh);
    rect(20,32,4,12,pa);rect(24,32,4,12,pa);rect(4,20,4,12,sk);rect(8,20,4,12,sk);rect(12,20,4,12,sk);rect(40,20,4,12,sk);rect(52,20,4,12,sk);rect(56,20,4,12,sk);
    rect(4,32,4,12,sk);rect(8,32,4,12,sk);rect(12,32,4,12,sk);rect(44,32,4,12,sk);rect(48,32,4,12,sk);rect(52,32,4,12,sk);rect(4,52,4,12,[35,39,49,255]);rect(8,52,4,12,[35,39,49,255]);rect(20,52,4,12,[35,39,49,255]);rect(24,52,4,12,[35,39,49,255]);
    activeName=skin.name;$('skinName').textContent=skin.name;drawTexture();switchPage('editor');toast(skin.name+' loaded into the editor');
  }
  let cataloguePage=1, catalogueHasMore=true, catalogueLoading=false, catalogueItems=[];
  const catalogueBase='https://mosaicary.com';
  function makeCatalogueUrl(){
    const u=new URL('/api/skins',catalogueBase);
    u.searchParams.set('size','64');u.searchParams.set('source','published');
    u.searchParams.set('sort',$('catalogueSort')?.value||'popular');
    u.searchParams.set('page',String(cataloguePage));u.searchParams.set('per','24');
    if(searchTerm)u.searchParams.set('q',searchTerm);
    if(['characters','creatures','girls','boys'].includes(activeFilter))u.searchParams.set('category',activeFilter);
    return u;
  }
  function safeImageUrl(value){if(!value)return '';try{return new URL(value,catalogueBase).href}catch{return ''}}
  function renderRemoteCards(items,append=false){
    const grid=$('galleryGrid');if(!append)grid.innerHTML='';
    items.forEach(s=>{
      const card=document.createElement('article');card.className='skin-card remote-skin-card';
      const art=document.createElement('div');art.className='skin-art remote-skin-art';
      const image=document.createElement('img');image.loading='lazy';image.alt=(s.name||'Minecraft skin')+' preview';image.src=safeImageUrl(s.render||s.preview||s.front||s.png);
      image.onerror=()=>{image.style.display='none';art.classList.add('no-skin-image')};art.appendChild(image);
      const info=document.createElement('div');info.className='skin-card-info';
      const name=document.createElement('strong');name.textContent=s.name||'Untitled skin';
      const author=document.createElement('small');author.textContent='by '+(s.author||'Community creator');
      const bottom=document.createElement('div');bottom.className='card-bottom';
      const tag=document.createElement('span');tag.className='tag';tag.textContent=s.category||'community';
      const use=document.createElement('span');use.className='use-link';use.textContent='USE SKIN ↗';
      bottom.append(tag,use);info.append(name,author,bottom);card.append(art,info);
      card.addEventListener('click',()=>loadRemoteSkin(s));grid.appendChild(card);
    });
  }
  async function loadRemoteSkin(s){
    const id=s.id;if(!id){toast('This skin has no catalogue ID');return}
    try{
      const url=new URL('/api/skins/'+encodeURIComponent(id)+'.png',catalogueBase);url.searchParams.set('for','view');
      const response=await fetch(url);if(!response.ok)throw new Error('Skin download failed');
      const blob=await response.blob();const file=new File([blob],(s.name||'community-skin')+'.png',{type:'image/png'});
      importFile(file);activeName=s.name||'Community skin';$('skinName').textContent=activeName;
      const licence=s.license?' · '+s.license:'';
      toast('Skin loaded · credit: '+(s.author||'original creator')+licence);
    }catch(e){console.warn(e);if(s.page)window.open(s.page,'_blank','noopener');toast('Could not import this skin. Open its creator page instead.')}
  }
  async function renderGallery(reset=true){
    if(catalogueLoading)return;
    if(reset){cataloguePage=1;catalogueHasMore=true;catalogueItems=[];$('galleryGrid').innerHTML='<div class="loading-state">Loading community skins…</div>'}
    if(!catalogueHasMore)return;
    catalogueLoading=true;
    try{
      const response=await fetch(makeCatalogueUrl());if(!response.ok)throw new Error('Catalogue request failed: '+response.status);
      const payload=await response.json();
      const items=Array.isArray(payload)?payload:(payload.skins||payload.results||payload.items||payload.data||[]);
      catalogueItems=reset?items:catalogueItems.concat(items);
      catalogueHasMore=items.length>=24;cataloguePage++;
      renderRemoteCards(items,!reset);
      $('galleryCount').textContent=catalogueItems.length+' community skins';
      $('loadMoreSkins').classList.toggle('hidden',!catalogueHasMore);
      $('catalogueStatus').textContent='Live catalogue · Mosaicary';
      if(!items.length&&reset)$('galleryGrid').innerHTML='<div class="empty-state">No skins found. Try a different search or category.</div>';
    }catch(e){
      console.warn('Mosaicary catalogue unavailable',e);
      catalogueHasMore=false;$('loadMoreSkins').classList.add('hidden');
      $('catalogueStatus').textContent='Catalogue unavailable · showing local examples';
      const filtered=demoSkins.filter(s=>(activeFilter==='all'||s.cat===activeFilter)&&s.name.toLowerCase().includes(searchTerm));
      if(reset){$('galleryGrid').innerHTML='';renderDemoCards(filtered)}
      $('galleryCount').textContent=filtered.length+' demo skins';
      if(reset)toast('Live catalogue is temporarily unavailable');
    }finally{catalogueLoading=false}
  }
  function renderDemoCards(filtered){
    const grid=$('galleryGrid');
    if(!filtered.length){grid.innerHTML='<div class="empty-state">No skins found. Try another search.</div>';return}
    filtered.forEach(s=>{
      const card=document.createElement('article');card.className='skin-card';
      const art=document.createElement('div');art.className='skin-art';art.style.background=s.bg;
      const figure=document.createElement('div');figure.className='skin-figure';figure.style.cssText='--skin:'+s.skin+';--shirt:'+s.shirt+';--pants:'+s.pants;
      ['s-head','s-body','s-arm','s-leg'].forEach(cls=>{const part=document.createElement('div');part.className=cls;figure.appendChild(part)});
      art.appendChild(figure);const info=document.createElement('div');info.className='skin-card-info';
      const name=document.createElement('strong');name.textContent=s.name;const author=document.createElement('small');author.textContent='CursorMC demo design';
      const bottom=document.createElement('div');bottom.className='card-bottom';const tag=document.createElement('span');tag.className='tag';tag.textContent=s.cat;
      const use=document.createElement('span');use.className='use-link';use.textContent='USE SKIN ↗';bottom.append(tag,use);info.append(name,author,bottom);card.append(art,info);card.addEventListener('click',()=>loadDemo(s));grid.appendChild(card);
    });
  }
  document.querySelectorAll('.nav-item[data-page]').forEach(b=>b.addEventListener('click',()=>switchPage(b.dataset.page)));
  function switchPage(page){$('editorPage').classList.toggle('active',page==='editor');$('galleryPage').classList.toggle('active',page==='gallery');document.querySelectorAll('.nav-item[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('breadcrumbCurrent').textContent=page==='editor'?'Skin Editor':'Skin Gallery';if(page==='gallery')renderGallery()}
  document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{activeFilter=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===b));renderGallery(true)}));
  let searchDebounce; $('searchInput').addEventListener('input',e=>{searchTerm=e.target.value.toLowerCase().trim();clearTimeout(searchDebounce);searchDebounce=setTimeout(()=>renderGallery(true),280)});\n  $('catalogueSort').addEventListener('change',()=>renderGallery(true));\n  $('loadMoreSkins').addEventListener('click',()=>renderGallery(false));
  document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();switchPage('gallery');$('searchInput').focus()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$('undoBtn').click()}});
  $('helpBtn').addEventListener('click',()=>$('helpModal').classList.remove('hidden'));$('closeHelp').addEventListener('click',()=>$('helpModal').classList.add('hidden'));$('startEditing').addEventListener('click',()=>$('helpModal').classList.add('hidden'));
  $('helpModal').addEventListener('click',e=>{if(e.target===$('helpModal'))$('helpModal').classList.add('hidden')});
  $('dismissTip').addEventListener('click',()=>document.querySelector('.bottom-note').remove());
  buildPalette();seedSkin();updateHistoryButtons();renderGallery(true);
  window.addEventListener('load',initViewer);
})();