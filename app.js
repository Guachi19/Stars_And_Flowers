const $ = (selector) => document.querySelector(selector);
const canvas = $("#cosmos");
const ctx = canvas.getContext("2d", {alpha:false});
const recordButton = $("#recordButton");
const screenReaderStatus = $("#screenReaderStatus");
const unlockScreen = $("#unlockScreen");
const unlockAt = new Date("2026-12-23T00:00:00-05:00");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const duration = 27, crossfade = 5;
const flowerNames = ["lirio-morado","rosa-roja","girasol","rosa-negra","rosa-rosa","lirio-blanco","nube"];
const scenes = [
  {name:"La Luna", file:"luna", palette:["#29263b","#080a17"], bouquet:[0,0,5,6,4,0,3,5,6]},
  {name:"Galaxia espiral", file:"galaxia", palette:["#3b234a","#080616"], bouquet:[0,1,3,4,0,6,1,0,3]},
  {name:"Vivero estelar", file:"nebulosa", palette:["#4c2753","#130a25"], bouquet:[0,2,6,5,0,4,2,0,6]},
  {name:"Galaxia azul", file:"galaxia-azul", palette:["#183e67","#070b22"], bouquet:[0,5,6,0,4,3,0]},
  {name:"Nube de estrellas", file:"estrellas", palette:["#493261","#0a1029"], bouquet:[0,1,6,4,0,5,2]},
  {name:"Universo profundo", file:"universo", palette:["#3b2c54","#070914"], bouquet:[0,2,4,0,3,6,5]},
  {name:"Saturno", file:"saturno", palette:["#6b4b37","#160c16"], bouquet:[0,4,6,2,5,3,0]},
  {name:"Pilares del cosmos", file:"pilares", palette:["#4c3b52","#100916"], bouquet:[0,2,6,4,1,3,5]},
  {name:"Horizonte de Webb", file:"webb", palette:["#3d3155","#080710"], bouquet:[0,6,3,5,2,4,0]},
  {name:"Jardin algo", file:"algo", palette:["#3f4c67","#090d18"], bouquet:[0,5,4,6,1,2,3]},
  {name:"ESA - Misterio Hubble", file:"esa-1", palette:["#49305a","#090611"], bouquet:[0,3,6,5,1,4,2]},
  {name:"ESA - Galaxia distante", file:"esa-2", palette:["#354a72","#070916"], bouquet:[0,5,6,4,2,3,0]},
  {name:"ESA - Nacimientos estelares", file:"esa-3", palette:["#63364d","#120711"], bouquet:[0,1,6,3,4,5,2]},
  {name:"ESA - Nebulosa luminosa", file:"esa-4", palette:["#60427b","#120819"], bouquet:[0,2,4,6,1,5,3]},
  {name:"ESA - Polvo de estrellas", file:"esa-5", palette:["#4b3d68","#0c0915"], bouquet:[0,6,3,5,2,4,1]},
  {name:"ESA - Cosmos azul", file:"esa-6", palette:["#224c79","#070916"], bouquet:[0,5,6,1,3,4,2]},
  {name:"ESA - Cuna de estrellas", file:"esa-7", palette:["#76506c","#150915"], bouquet:[0,2,6,4,3,5,1]},
  {name:"ESA - Universo lejano", file:"esa-8", palette:["#3f3f72","#090718"], bouquet:[0,4,6,2,5,3,0]},
  {name:"ESA - Luz eterna", file:"esa-9", palette:["#5c3d66","#0e0814"], bouquet:[0,1,6,5,4,2,3]},
  {name:"ESA - Galaxias gemelas", file:"esa-10", palette:["#2f5277","#070914"], bouquet:[0,5,4,6,2,3,1]},
  {name:"ESA - Velo espacial", file:"esa-11", palette:["#4c4d78","#0b0a18"], bouquet:[0,3,6,1,5,2,4]},
  {name:"ESA - Origen de luz", file:"esa-12", palette:["#70505c","#130811"], bouquet:[0,2,5,6,3,4,1]},
];
const state = {width:0,height:0,dpr:1,time:0,last:null,scene:0,sceneTime:0,paused:reducedMotion,entered:false,stars:[],flowerImages:[],backgrounds:[],animationFrame:null,isRecording:false,transition:null};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{const k=clamp(v);return k*k*(3-2*k)};
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function loadImage(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=url})}
async function preload(){
  await Promise.all([
    ...flowerNames.map(async(name,i)=>{try{state.flowerImages[i]=await loadImage("./assets/flowers/"+name+".png")}catch(e){console.warn("Flor no disponible",name)}}),
    ...scenes.map(async(scene,i)=>{try{state.backgrounds[i]=await loadImage("./assets/space/"+scene.file+".jpg")}catch(e){console.warn("Escena no disponible",scene.name)}})
  ]);
}
function resize(){
  state.dpr=Math.min(devicePixelRatio||1,2);
  state.width=canvas.clientWidth||innerWidth;
  state.height=canvas.clientHeight||innerHeight;
  canvas.width=Math.round(state.width*state.dpr);
  canvas.height=Math.round(state.height*state.dpr);
  const rand=rng(67), count=Math.min(210,Math.floor(state.width*state.height/6500));
  state.stars=Array.from({length:count},()=>({x:rand(),y:rand()*.83,r:.25+rand()*1.2,a:.16+rand()*.52,p:rand()*6.28}));
}
function cover(im,zoom,x,y,index){
  const {width:w,height:h}=state;
  const s=Math.max(w/im.width,h/im.height)*zoom;
  const iw=im.width*s,ih=im.height*s;
  const focalShift=w<600 && index===0?-(iw-w)*.20:0;
  ctx.drawImage(im,(w-iw)/2+x+focalShift,(h-ih)/2+y,iw,ih);
}
function background(index,t,alpha=1){
  const {width:w,height:h}=state,scene=scenes[index],im=state.backgrounds[index];
  ctx.save();ctx.globalAlpha=alpha;
  if(im){const progress=reducedMotion?0:clamp(t/duration);cover(im,1.055+progress*.09,Math.sin(progress*Math.PI)*w*.024,Math.sin(progress*Math.PI)*h*.012,index)}
  else {
    const g=ctx.createRadialGradient(w*.65,h*.32,0,w*.65,h*.32,Math.max(w,h)*.8);
    g.addColorStop(0,scene.palette[0]);g.addColorStop(1,scene.palette[1]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    if(index===0){const r=Math.min(w,h)*.2,x=w*.67,y=h*.32;ctx.fillStyle="#b8b6bf";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle="#101121";ctx.beginPath();ctx.arc(x-r*.35,y-r*.12,r*.97,0,Math.PI*2);ctx.fill()}
  }
  ctx.restore();
}
function drawStars(){
  const {width:w,height:h,time}=state;
  ctx.save();
  for(const s of state.stars){
    ctx.globalAlpha=s.a*(reducedMotion?.85:.75+.22*Math.sin(s.p+time*.65));
    ctx.fillStyle="#fff4ef";ctx.beginPath();ctx.arc(s.x*w,s.y*h,s.r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function flowers(index,t,alpha=1){
  const {width:w,height:h,time}=state,rand=rng(9871+index*397),scene=scenes[index];
  const mobile=w<600, count=mobile?11:Math.min(33,Math.max(18,Math.round(w/43)));
  const flora=[];
  for(let i=0;i<count;i++){
    const depth=.2+.8*rand(), x=(i+.2+rand()*.6)/count;
    flora.push({x,depth,type:scene.bouquet[i%scene.bouquet.length],scale:.68+rand()*.35,delay:rand()*9,phase:rand()*6.28,tilt:(rand()-.5)*.19});
  }
  flora.sort((a,b)=>a.depth-b.depth);
  for(const f of flora){
    const im=state.flowerImages[f.type];if(!im)continue;
    const growth=reducedMotion?1:smooth((t-f.delay)/5.8);
    if(growth<=0)continue;
    const tall=Math.min(h*(mobile?.32:.43),w*(mobile?.54:.29))*(.36+.64*f.depth)*f.scale;
    const wide=tall*im.width/im.height,base=h*(.91+.14*f.depth);
    ctx.save();ctx.translate(f.x*w,base);
    ctx.rotate(f.tilt+(reducedMotion?0:Math.sin(time*.52+f.phase)*.035));
    ctx.globalAlpha=alpha*growth*(.68+.32*f.depth);
    // Scale uniformly from the root, so petals never stretch or flatten.
    ctx.scale(.32+.68*growth,.32+.68*growth);
    ctx.drawImage(im,-wide*.5,-tall,wide,tall);ctx.restore();
  }
}
function draw(t=state.sceneTime,transition=state.transition){
  const {width:w,height:h,scene}=state;
  ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
  ctx.fillStyle="#070711";ctx.fillRect(0,0,w,h);
  const blend=transition?smooth(transition.elapsed/crossfade):0;
  background(scene,t);
  if(transition)background(transition.to,transition.elapsed,blend);
  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,"rgba(4,5,13,.3)");shade.addColorStop(.37,"rgba(4,5,13,0)");shade.addColorStop(.62,"rgba(4,8,16,.03)");shade.addColorStop(1,"rgba(5,9,16,.93)");
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  drawStars();
  flowers(scene,t,1-blend);
  if(transition)flowers(transition.to,transition.elapsed,blend);
  const stemShade=ctx.createLinearGradient(0,h*.89,0,h);
  stemShade.addColorStop(0,"#060a1300");stemShade.addColorStop(1,"#060a13e8");ctx.fillStyle=stemShade;ctx.fillRect(0,h*.89,w,h*.11);
  const vignette=ctx.createRadialGradient(w*.5,h*.45,Math.min(w,h)*.19,w*.5,h*.45,Math.max(w,h)*.74);
  vignette.addColorStop(0,"#03050b00");vignette.addColorStop(1,"#03050b91");ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}
function syncScene(){
  $("#sceneName").textContent=scenes[state.scene].name;
  document.querySelectorAll("#sceneDots button").forEach((b,i)=>b.setAttribute("aria-current",String(i===state.scene)));
}
function selectScene(index){
  index=(index+scenes.length)%scenes.length;
  if(index===state.scene&&!state.transition)return;
  if(state.paused||reducedMotion){state.scene=index;state.sceneTime=duration*.5;state.transition=null;syncScene()}
  else state.transition={to:index,elapsed:0};
}
function advance(dt){
  state.time+=dt;
  if(!state.entered||state.paused)return;
  state.sceneTime+=dt;
  if(state.transition){
    state.transition.elapsed+=dt;
    if(state.transition.elapsed>=crossfade){
      state.scene=state.transition.to;state.sceneTime=state.transition.elapsed;state.transition=null;syncScene();
    }
  }else if(state.sceneTime>=duration-crossfade)selectScene(state.scene+1);
}
function render(timestamp=0){
  if(state.last===null)state.last=timestamp;
  const dt=clamp((timestamp-state.last)/1000,0,.1);state.last=timestamp;
  if(!state.isRecording)advance(dt);
  draw(state.entered?state.sceneTime:12);
  if(!state.isRecording)state.animationFrame=requestAnimationFrame(render);
}
function updatePause(){
  const button=$("#pauseScene");button.textContent=state.paused?"▶":"Ⅱ";button.title=state.paused?"Reanudar recorrido":"Pausar recorrido";button.setAttribute("aria-label",button.title);
}
function unlock(){
  const countdown=$("#unlockCountdown"),enter=$("#enterButton");
  const remaining=unlockAt-Date.now();
  if(remaining<=0){
    $("#unlockTitle").textContent="Un universo para ti";
    countdown.textContent="Entre las estrellas, un jardín empieza a florecer.";
    enter.hidden=false;$("#enterQuiet").hidden=false;return true;
  }
  const s=Math.ceil(remaining/1000);
  countdown.textContent="Faltan "+Math.floor(s/86400)+"d "+String(Math.floor(s%86400/3600)).padStart(2,"0")+"h "+String(Math.floor(s%3600/60)).padStart(2,"0")+"m "+String(s%60).padStart(2,"0")+"s";
  return false;
}
function waitFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function gifFileName() {
  return `flowers-and-stars-${new Date().toISOString().replace(/[:.]/g, "-")}.gif`;
}

async function requestSaveHandle() {
  if (!("showSaveFilePicker" in window)) return null;

  try {
    return await window.showSaveFilePicker({
      suggestedName: gifFileName(),
      types: [
        {
          description: "GIF animado",
          accept: { "image/gif": [".gif"] },
        },
      ],
    });
  } catch (error) {
    if (error?.name === "AbortError") return "cancelled";
    console.warn("Save picker unavailable, using browser download:", error);
    return null;
  }
}

async function saveBlob(blob, fileHandle) {
  if (fileHandle) {
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = gifFileName();
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function recordGif() {
  if (state.isRecording) return;

  const fileHandle = await requestSaveHandle();
  if (fileHandle === "cancelled") return;

  state.isRecording = true;
  cancelAnimationFrame(state.animationFrame);
  recordButton.disabled = true;
  recordButton.classList.add("is-recording");
  recordButton.style.setProperty("--progress", "0deg");
  screenReaderStatus.textContent = "Creando GIF";

  try {
    const { GIFEncoder, quantize, applyPalette } = await import("https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js");
    const gif = GIFEncoder();
    const output = document.createElement("canvas");
    output.width = Math.min(480, Math.round(480 * state.width/state.height));
    output.height = Math.round(output.width*state.height/state.width);
    const outputCtx = output.getContext("2d", { willReadFrequently: true });
    const frameCount = 24;

    for (let frame = 0; frame < frameCount; frame += 1) {
      await waitFrame();
      advance(.166);
      draw();
      outputCtx.drawImage(canvas, 0, 0, output.width, output.height);
      const rgba = outputCtx.getImageData(0, 0, output.width, output.height).data;
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, output.width, output.height, {
        palette,
        delay: 166,
      });
      recordButton.style.setProperty(
        "--progress",
        `${Math.round(((frame + 1) / frameCount) * 360)}deg`,
      );
    }

    gif.finish();
    await saveBlob(new Blob([gif.bytes()], { type: "image/gif" }), fileHandle);
    screenReaderStatus.textContent = "GIF guardado";
  } catch (error) {
    console.error("GIF export failed:", error);
    screenReaderStatus.textContent = "No se pudo guardar el GIF";
  } finally {
    state.isRecording = false;
    recordButton.disabled = false;
    recordButton.classList.remove("is-recording");
    recordButton.style.setProperty("--progress", "0deg");
    state.last = null;
    state.animationFrame = requestAnimationFrame(render);
  }
}

const tracks=[
 ["Paradoja","El Riqué","HRWdSiz_n_w"],
 ["Materia gris","El Riqué","2zOmKiBXOuE"],
 ["Heaven Tonight","HIM","geD6rECYX2w"],
 ["Selfless","The Strokes","1-W6whvn8Bs"],
 ["WELTiTA","Bad Bunny ft. Chuwi","vmbyVU9w47Y"],
 ["Odio al Ser Humano","Rupatrupa","SQwog4AJRkY"],
 ["Lo Que Siento","Cuco","AjGkbFqi67c"],
 ["Mariposas Amarillas","Nasa Histoires, Maca & Gero","a1t2O-mAxjU"],
 ["Tormenta","Gorillaz ft. Bad Bunny","F_AGC1W_aJk"],
 ["Right Here In My Arms","HIM","-SQGJ0rfIEk"],
 ["Todo Lo Que Quiero","Delukelele","mBsr6uugHec"]
];
{
  const paradoja=tracks.shift();
  for(let i=tracks.length-1;i>0;i-=1){
    const j=Math.floor(Math.random()*(i+1));
    [tracks[i],tracks[j]]=[tracks[j],tracks[i]];
  }
  tracks.unshift(paradoja);
}
function initializeMusic(){
 const panel=$("#musicPanel"),button=$("#musicButton"),player=$("#musicPlayer"),selector=$("#trackSelect"),link=$("#officialLink");
 tracks.forEach(([song,artist],i)=>{const option=document.createElement("option");option.value=i;option.textContent=song+" — "+artist;selector.append(option)});
 function updateLink(){link.href="https://www.youtube.com/watch?v="+tracks[Number(selector.value)][2]}
 function stopOfficial(){player.removeAttribute("src");player.hidden=true}
 function openPanel(){panel.hidden=false;button.setAttribute("aria-expanded","true")}
 function closePanel(){stopOfficial();panel.hidden=true;button.setAttribute("aria-expanded","false")}
 function playOfficial(){
  const i=Number(selector.value), ids=tracks.map(t=>t[2]),tail=ids.slice(i+1).concat(ids.slice(0,i+1));
  player.src="https://www.youtube-nocookie.com/embed/"+ids[i]+"?autoplay=1&playsinline=1&enablejsapi=1&loop=1&playlist="+tail.join(",");
  player.hidden=false;updateLink();
 }
 button.addEventListener("click",()=>panel.hidden?openPanel():closePanel());
 $("#closeMusic").addEventListener("click",closePanel);
 selector.addEventListener("change",()=>{updateLink();if(!player.hidden)playOfficial()});
 $("#playOfficial").addEventListener("click",playOfficial);
 function changeTrack(delta){
  selector.value=String((Number(selector.value)+delta+tracks.length)%tracks.length);
  updateLink();playOfficial();
 }
 $("#previousTrack").addEventListener("click",()=>changeTrack(-1));
 $("#nextTrack").addEventListener("click",()=>changeTrack(1));
 window.addEventListener("message",event=>{
  if(!["https://www.youtube-nocookie.com","https://www.youtube.com"].includes(event.origin)||event.source!==player.contentWindow)return;
  let data;try{data=typeof event.data==="string"?JSON.parse(event.data):event.data}catch{return}
  if(data?.event==="onReady"||data?.event==="initialDelivery")player.contentWindow.postMessage(JSON.stringify({event:"listening",id:1}),event.origin);
  const id=data?.info?.videoData?.video_id;
  const index=tracks.findIndex(track=>track[2]===id);
  if(index>=0){selector.value=String(index);updateLink()}
 });
 player.addEventListener("load",()=>{player.contentWindow?.postMessage(JSON.stringify({event:"listening",id:1}),"https://www.youtube-nocookie.com")});
 updateLink();
 return {openPanel,playOfficial};
}
resize();
window.addEventListener("resize",resize);
scenes.forEach((s,i)=>{const dot=document.createElement("button");dot.type="button";dot.setAttribute("aria-label",s.name);dot.addEventListener("click",()=>selectScene(i));$("#sceneDots").append(dot)});
$("#previousScene").addEventListener("click",()=>selectScene((state.transition?.to??state.scene)-1));
$("#nextScene").addEventListener("click",()=>selectScene((state.transition?.to??state.scene)+1));
$("#pauseScene").addEventListener("click",()=>{state.paused=!state.paused;updatePause()});
recordButton.addEventListener("click",recordGif);
const music=initializeMusic();syncScene();updatePause();
preload();
state.animationFrame=requestAnimationFrame(render);
if(!unlock()){const timer=setInterval(()=>{if(unlock())clearInterval(timer)},1000)}
function enterExperience(withMusic){
  state.entered=true;state.sceneTime=reducedMotion?12:0;state.last=null;
  unlockScreen.classList.add("is-unlocked");unlockScreen.setAttribute("aria-hidden","true");
  if(withMusic){music.openPanel();music.playOfficial();$("#playOfficial").focus({preventScroll:true})}
  else $("#musicButton").focus({preventScroll:true});
}
$("#enterButton").addEventListener("click",()=>enterExperience(true));
$("#enterQuiet").addEventListener("click",()=>enterExperience(false));
