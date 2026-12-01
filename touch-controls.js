(() => {
  'use strict';
  const canvas = document.getElementById('view');
  if (!canvas) return;

  const style = document.createElement('style');
  style.textContent = `
    #touch-ui { position:fixed; inset:0; z-index:20; pointer-events:none; display:none; touch-action:none; user-select:none; -webkit-user-select:none; }
    @media (pointer:coarse), (max-width:900px) { #touch-ui { display:block; } }
    #touch-look-zone { position:absolute; right:0; top:12%; width:62%; height:72%; pointer-events:auto; touch-action:none; z-index:1; }
    #touch-stick { position:absolute; z-index:2; left:max(22px, env(safe-area-inset-left)); bottom:max(24px, env(safe-area-inset-bottom)); width:142px; height:142px; border:2px solid rgba(255,255,255,.42); border-radius:50%; background:rgba(20,24,30,.25); pointer-events:auto; touch-action:none; }
    #touch-knob { position:absolute; left:50%; top:50%; width:58px; height:58px; margin:-29px; border-radius:50%; background:rgba(255,255,255,.48); border:2px solid rgba(255,255,255,.75); box-shadow:0 2px 12px #0008; }
    .touch-btn { position:absolute; z-index:3; width:68px; height:68px; border-radius:50%; border:2px solid rgba(255,255,255,.72); background:rgba(15,18,24,.42); color:white; font:600 12px system-ui,sans-serif; text-shadow:0 1px 3px #000; pointer-events:auto; touch-action:none; display:grid; place-items:center; }
    .touch-btn:active,.touch-btn.pressed { background:rgba(255,255,255,.35); }
    #touch-jump { right:max(28px, env(safe-area-inset-right)); bottom:max(34px, env(safe-area-inset-bottom)); }
    #touch-use { right:max(108px, calc(env(safe-area-inset-right) + 108px)); bottom:max(104px, calc(env(safe-area-inset-bottom) + 104px)); }
    #touch-click { right:max(28px, env(safe-area-inset-right)); bottom:max(116px, calc(env(safe-area-inset-bottom) + 116px)); }
    #touch-hint { position:absolute; z-index:4; right:12px; top:12px; padding:5px 9px; border-radius:8px; color:#fff; background:#0007; font:11px system-ui,sans-serif; opacity:.7; }
    @media (orientation:portrait) { #touch-stick { width:124px;height:124px; } #touch-knob { width:52px;height:52px;margin:-26px; } .touch-btn { width:62px;height:62px; } }
  `;
  document.head.appendChild(style);

  const ui = document.createElement('div');
  ui.id = 'touch-ui';
  ui.innerHTML = '<div id="touch-look-zone"></div><div id="touch-hint">Drag right side to look</div><div id="touch-stick"><div id="touch-knob"></div></div><button class="touch-btn" id="touch-jump" type="button">JUMP</button><button class="touch-btn" id="touch-use" type="button">USE</button><button class="touch-btn" id="touch-click" type="button">CLICK</button>';
  document.body.appendChild(ui);

  const keys = {
    KeyW:[87,0x11,0], KeyA:[65,0x1e,0], KeyS:[83,0x1f,0], KeyD:[68,0x20,0],
    Space:[32,0x39,0], KeyE:[69,0x12,0]
  };
  const pressed = new Set();
  const sendKey = (code, down) => {
    const k = keys[code], m = window.rexcomp;
    if (!k || !m || typeof m._rxc_ev_key !== 'function') return;
    m._rxc_ev_key(down ? 1 : 0, k[0], k[1], 0);
  };
  const hold = code => { if (!pressed.has(code)) { pressed.add(code); sendKey(code,true); } };
  const release = code => { if (pressed.has(code)) { pressed.delete(code); sendKey(code,false); } };
  const releaseAllMove = () => ['KeyW','KeyA','KeyS','KeyD'].forEach(release);

  const stick = document.getElementById('touch-stick');
  const knob = document.getElementById('touch-knob');
  let stickId = null, origin = null;
  const updateStick = (x,y) => {
    const dx=x-origin.x, dy=y-origin.y, max=48, len=Math.hypot(dx,dy), scale=len>max?max/len:1;
    const nx=dx*scale, ny=dy*scale;
    knob.style.transform = `translate(${nx}px,${ny}px)`;
    const dead=13;
    const left=nx < -dead, right=nx > dead, up=ny < -dead, down=ny > dead;
    (left?hold:release)('KeyA'); (right?hold:release)('KeyD');
    (up?hold:release)('KeyW'); (down?hold:release)('KeyS');
  };
  stick.addEventListener('pointerdown',e=>{ if(stickId!==null)return; e.preventDefault(); stickId=e.pointerId; stick.setPointerCapture(stickId); const r=stick.getBoundingClientRect(); origin={x:r.left+r.width/2,y:r.top+r.height/2}; updateStick(e.clientX,e.clientY); });
  stick.addEventListener('pointermove',e=>{ if(e.pointerId===stickId){e.preventDefault();updateStick(e.clientX,e.clientY);} });
  const endStick=e=>{ if(e.pointerId!==stickId)return; stickId=null; origin=null; knob.style.transform=''; releaseAllMove(); };
  stick.addEventListener('pointerup',endStick); stick.addEventListener('pointercancel',endStick); stick.addEventListener('lostpointercapture',endStick);

  const bindHold = (id, code) => {
    const b=document.getElementById(id);
    const down=e=>{e.preventDefault();b.classList.add('pressed');hold(code);};
    const up=e=>{e.preventDefault();b.classList.remove('pressed');release(code);};
    b.addEventListener('pointerdown',down); b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('lostpointercapture',up);
  };
  bindHold('touch-jump','Space');
  bindHold('touch-use','KeyE');

  const clickBtn=document.getElementById('touch-click');
  const mouse=(down)=>{ const m=window.rexcomp; if(m && typeof m._rxc_ev_mouse==='function') m._rxc_ev_mouse(down?1:2,-1,-1,0,0); };
  clickBtn.addEventListener('pointerdown',e=>{e.preventDefault();clickBtn.classList.add('pressed');mouse(true);});
  const clickUp=e=>{e.preventDefault();clickBtn.classList.remove('pressed');mouse(false);};
  clickBtn.addEventListener('pointerup',clickUp);clickBtn.addEventListener('pointercancel',clickUp);clickBtn.addEventListener('lostpointercapture',clickUp);

  let lookId=null,lastX=0,lastY=0;
  ui.addEventListener('pointerdown',e=>{
    if(e.target.closest('button') || e.target.closest('#touch-stick')) return;
    if(e.clientX < innerWidth*0.38) return;
    if(lookId!==null)return;
    lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;
  });
  ui.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    const m=window.rexcomp;
    if(m && typeof m._rxc_ev_mouse_raw==='function') m._rxc_ev_mouse_raw(dx*1.65,dy*1.65);
  });
  const endLook=e=>{if(e.pointerId===lookId)lookId=null;};
  ui.addEventListener('pointerup',endLook);ui.addEventListener('pointercancel',endLook);

  addEventListener('blur',()=>{ pressed.forEach(sendKey.bind(null)); pressed.clear(); releaseAllMove(); });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pressed.forEach(k=>sendKey(k,false));pressed.clear();}});
})();
