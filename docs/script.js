// Interações demonstrativas. Substitua data-info pelas URLs reais quando disponíveis.
const modal = document.querySelector('#modal');
function openModal(title, content) {
  document.querySelector('#modal-title').textContent = title;
  const body = document.querySelector('#modal-body'); body.replaceChildren();
  if (typeof content === 'string') { const p = document.createElement('p'); p.textContent = content; body.append(p); }
  else body.append(content);
  modal.showModal();
}
document.querySelector('.close').onclick = () => modal.close();
document.querySelectorAll('[data-info]').forEach(el=>el.addEventListener('click',()=>openModal(el.dataset.info,el.dataset.message)));
function filter(category) {
  document.querySelectorAll('[data-filter]').forEach(b=>{ const active=b.dataset.filter===category; b.classList.toggle('active',active); b.setAttribute('aria-pressed',active); });
  document.querySelectorAll('.tool').forEach(b=>b.hidden=category!=='all'&&b.dataset.category!==category);
}
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>filter(b.dataset.filter));
document.querySelector('.show-all').onclick=()=>filter('all');
function toolDialog(kind){
  const panel=document.createElement('div'), area=document.createElement('textarea'), status=document.createElement('p');
  const action=document.createElement('button'), copy=document.createElement('button');
  area.setAttribute('aria-label',kind==='json'?'JSON':'UUID');status.id='status';status.setAttribute('role','status');
  action.className=copy.className='action';copy.textContent='Copiar';action.textContent=kind==='json'?'Formatar JSON':'Gerar UUID';
  area.placeholder=kind==='json'?'{"exemplo":true}':'Clique para gerar';
  action.onclick=()=>{try{if(kind==='json'){area.value=JSON.stringify(JSON.parse(area.value),null,2);status.textContent='JSON válido.';}else{const r=crypto.getRandomValues(new Uint8Array(16));r[6]=(r[6]&15)|64;r[8]=(r[8]&63)|128;const t=Array.from(r,b=>b.toString(16).padStart(2,'0')).join('');area.value=t.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');status.textContent='UUID gerado.';}}catch(e){status.textContent='JSON inválido: '+e.message;}};
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(area.value);status.textContent='Copiado.';}catch{area.select();status.textContent='Selecione e copie o texto manualmente.';}};
  panel.append(area,action,copy,status);openModal(kind==='json'?'Formatador JSON':'Gerador de UUID',panel);if(kind==='uuid')action.click();
}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>toolDialog(b.dataset.tool));
// Sons sintéticos originais para a prévia. Nenhuma música real está incluída.
let ctx, active = new Map();
const wave=document.querySelector('#wave');
for(let i=0;i<44;i++){let bar=document.createElement('i');bar.style.setProperty('--h',(8+31*Math.abs(Math.sin(i*.68)*Math.sin(i*.21)))+'px');bar.style.setProperty('--d',(-i*.04)+'s');wave.append(bar);}
function updateWave(){wave.classList.toggle('playing',active.size>0);}
function stopPad(pad){const s=active.get(pad);if(s){clearInterval(s.interval);s.nodes.forEach(n=>{try{n.stop()}catch{}});active.delete(pad);}document.querySelector('[data-pad="'+pad+'"]').setAttribute('aria-pressed','false');updateWave();}
function beep(pad,state){if(!ctx||!active.has(pad))return;const now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=pad==='kick'?'sine':pad==='bass'?'triangle':pad==='synth'?'sine':'triangle';const freq={kick:140,bass:65.4,synth:261.6,vocal:392}[pad];osc.frequency.setValueAtTime(freq,now);if(pad==='kick')osc.frequency.exponentialRampToValueAtTime(43,now+.17);gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.10,now+.015);gain.gain.exponentialRampToValueAtTime(.001,now+.22);osc.connect(gain).connect(ctx.destination);state.nodes.add(osc);osc.onended=()=>state.nodes.delete(osc);osc.start(now);osc.stop(now+.24);}
document.querySelectorAll('[data-pad]').forEach(b=>b.onclick=async()=>{const pad=b.dataset.pad;if(active.has(pad)){stopPad(pad);return;}try{const Audio=window.AudioContext||window.webkitAudioContext;ctx??=new Audio();await ctx.resume();if(active.has(pad))return;const state={nodes:new Set(),interval:null};active.set(pad,state);b.setAttribute('aria-pressed','true');beep(pad,state);state.interval=setInterval(()=>beep(pad,state),pad==='kick'?500:1000);updateWave();}catch{openModal('Sound Lab','A reprodução de áudio não está disponível neste navegador.');}});
document.querySelector('#stop').onclick=()=>[...active.keys()].forEach(stopPad);
window.addEventListener('pagehide',()=>[...active.keys()].forEach(stopPad));
