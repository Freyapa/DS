
const $=id=>document.getElementById(id);
let promptEvent=null;
const install=$('installApp'),help=$('installHelp');
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function showInstall(){if(install)install.hidden=standalone()||(!promptEvent&&!ios);}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;showInstall();});
window.addEventListener('appinstalled',()=>{promptEvent=null;showInstall();if(help)help.hidden=true;});
install?.addEventListener('click',async()=>{
 if(promptEvent){const e=promptEvent;promptEvent=null;await e.prompt();await e.userChoice;showInstall();}
 else if(ios&&help)help.hidden=!help.hidden;
});
showInstall();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
const video=$('remote'),stage=$('viewerPlayer'),mini=$('mini'),spacer=$('miniSpacer');
if(video&&stage&&mini&&spacer){
 const normal='\u0e08\u0e2d\u0e40\u0e25\u0e47\u0e01',restore='\u0e01\u0e25\u0e31\u0e1a\u0e2b\u0e19\u0e49\u0e32\u0e1b\u0e01\u0e15\u0e34';
 const setMini=on=>{
  stage.classList.toggle('mini-player',on);spacer.hidden=!on;
  mini.setAttribute('aria-pressed',String(on));mini.textContent=on?restore:normal;
 };
 const nativeState=()=>document.pictureInPictureElement===video||video.webkitPresentationMode==='picture-in-picture';
 const sync=()=>{if(!stage.classList.contains('mini-player')){mini.textContent=nativeState()?restore:normal;mini.setAttribute('aria-pressed',String(nativeState()));}};
 video.addEventListener('enterpictureinpicture',sync);video.addEventListener('leavepictureinpicture',sync);
 video.addEventListener('webkitpresentationmodechanged',sync);
 video.addEventListener('emptied',()=>{setMini(false);mini.disabled=true;});
 const ready=()=>{mini.disabled=!video.srcObject;};
 video.addEventListener('loadedmetadata',ready);ready();
 mini.addEventListener('click',async()=>{
  if(stage.classList.contains('mini-player')){setMini(false);return;}
  try{
   if(document.pictureInPictureElement===video){await document.exitPictureInPicture();return;}
   if(video.webkitPresentationMode==='picture-in-picture'){video.webkitSetPresentationMode('inline');return;}
   if(document.pictureInPictureEnabled&&video.requestPictureInPicture){await video.requestPictureInPicture();return;}
   if(video.webkitSupportsPresentationMode?.('picture-in-picture')){video.webkitSetPresentationMode('picture-in-picture');return;}
  }catch{}
  if(document.fullscreenElement===stage){try{await document.exitFullscreen();}catch{}}
  setMini(true);
 });
}

if(stage&&$('fullscreen')){
 const full=$('fullscreen'),caption=full.querySelector('span');
 const syncFull=()=>{
  if(document.fullscreenElement===stage)stage.classList.remove('mini-player');
  if(spacer&&!stage.classList.contains('mini-player'))spacer.hidden=true;
  if(caption)caption.textContent=document.fullscreenElement===stage?'ออกเต็มจอ':'เต็มจอ';
 };
 document.addEventListener('fullscreenchange',syncFull);syncFull();
}
