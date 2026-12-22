const route=location.pathname.slice(1);
document.querySelectorAll('[data-route]').forEach(a=>{if(a.dataset.route===route)a.setAttribute('aria-current','page');});
for(const pill of document.querySelectorAll('.status-pill')){
 const label=pill.querySelector('[role="status"]');
 if(!label)continue;
 const update=()=>{
  const text=label.textContent;
  pill.dataset.state=/ขาดหาย|ไม่พร้อม|ไม่สำเร็จ|เริ่มแชร์ไม่ได้|เชื่อมต่อบริการไม่ได้/.test(text)?'error':/เชื่อมต่อแล้ว|กำลังรับชมสด/.test(text)?'live':'idle';
 };
 update();new MutationObserver(update).observe(label,{childList:true,subtree:true,characterData:true});
}
const copy=document.getElementById('copyLink');
copy?.addEventListener('click',async()=>{
 const link=document.getElementById('viewerLink'),status=document.getElementById('copyStatus');
 try{await navigator.clipboard.writeText(link.href);status.textContent='คัดลอกแล้ว';}
 catch{status.textContent='กรุณาคัดลอกลิงก์ด้านบน';}
});
const stage=document.getElementById('stage');
if(stage){
 let timer;
 const reveal=()=>{stage.classList.add('controls-visible');clearTimeout(timer);timer=setTimeout(()=>stage.classList.remove('controls-visible'),2500);};
 stage.addEventListener('pointermove',reveal);
 stage.addEventListener('pointerdown',reveal);
 document.addEventListener('fullscreenchange',reveal);
}
