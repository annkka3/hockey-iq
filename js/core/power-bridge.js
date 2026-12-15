import { state, onChange } from './state.js';
import { summarize } from '../engine/scoring.js';
import { today } from '../engine/srs.js';
const POWER='https://hockey-power15.vercel.app';
const BATCH='hockey-iq-days-v2';
let powerWindow=null;
const ack=new Set();
export function completed(now=new Date()){
 return summarize(state.sessions,now).todayDecisions>=10;
}
export function completedDates(now=new Date()){
 const t=today(now);
 return Object.entries(summarize(state.sessions,now).days)
  .filter(([date,rec])=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=t&&rec.decisions>=10)
  .map(([date])=>date).sort();
}
function peer(){
 try{return powerWindow&&!powerWindow.closed?powerWindow:window.opener&&!window.opener.closed?window.opener:null}catch(e){return null}
}
function paint(){
 const dates=completedDates(),count=dates.filter(d=>ack.has(d)).length;
 const text=dates.length===0?'Пока нет дней с 10 решениями.':
  count===dates.length?'✓ Hockey Power подтвердил все дни ('+count+')':
  count?'Подтверждено '+count+' из '+dates.length+' дней.':
  dates.length+' дн. с выполненной нормой. Ожидаем подтверждение Hockey Power.';
 document.querySelectorAll('[data-power-iq-status]').forEach(n=>{n.textContent=text;});
}
export function syncPower(force=false){
 try{const dates=completedDates(),target=peer();
 if(target&&(force||dates.some(d=>!ack.has(d)))){
  try{target.postMessage({type:BATCH,dates},POWER)}catch(e){}
 }
 paint();
 return dates.length>0;}catch(e){return false}
}
function openPower(){
 const target=peer();
 if(target){
  syncPower(true);
  try{target.focus()}catch(e){}
  return;
 }
 try{powerWindow=window.open(POWER+'/?from=iq','_blank');if(powerWindow){
  ack.clear();
  setTimeout(()=>syncPower(true),500);
  setTimeout(()=>syncPower(true),1500);
  setTimeout(()=>syncPower(true),3000);
  return;
 }}catch(e){}
 alert('Открой Hockey Power в Safari, затем перейди в Hockey IQ из него. Для подтверждения нужна связь двух вкладок.');
}
export function initPowerBridge(){
 onChange(()=>syncPower());
 window.addEventListener('focus',()=>syncPower(true));
 window.addEventListener('pageshow',()=>syncPower(true));
 window.addEventListener('message',e=>{
  if(e.origin!==POWER||!e.source||e.source!==peer())return;
  if(e.data?.type==='hockey-power-request-v2'){syncPower(true);return}
  if(e.data?.type==='hockey-power-ack-v2'&&Array.isArray(e.data.dates)){
   ack.clear();
   const days=new Set(completedDates());
   for(const date of e.data.dates)if(days.has(date))ack.add(date);
   paint();
  }
  if(e.data?.type==='hockey-power-ack-v1'&&completedDates().includes(e.data.date)){ack.add(e.data.date);paint()}
 });
 try{peer()?.postMessage({type:'hockey-iq-ready-v2'},POWER)}catch(e){}
 syncPower(true);
 setTimeout(()=>syncPower(true),1200);
}
export function addPowerLink(parent){
 const dates=completedDates();
 if(!dates.length)return;
 const box=document.createElement('div');box.className='panel';box.style.marginTop='16px';
 const status=document.createElement('p');status.setAttribute('data-power-iq-status','');
 status.style.cssText='font-weight:800;color:#b9ef93;margin:0 0 8px';
 const note=document.createElement('p');note.textContent='Дни с 10 решениями автоматически переносятся в общий прогресс, включая прошлые дни. Повторных очков нет.';
 const a=document.createElement('button');a.type='button';a.className='btn primary block';
 a.textContent='Синхронизировать с Hockey Power ↗';
 a.onclick=openPower;
 box.appendChild(status);box.appendChild(note);box.appendChild(a);parent.appendChild(box);
 syncPower();
}
