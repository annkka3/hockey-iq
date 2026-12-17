(()=>{
'use strict';
const games={
 hp:['Hockey Power','Физическая подготовка','#65f3ca','https://hockey-power15.vercel.app/','тренировки, серии бросков и чтение'],
 iq:['Hockey IQ','Тактика','#63c7ff','https://hockey-iq-wheat.vercel.app/index.html','разобранные ситуации и лучшие решения'],
 pp:['Power Play','Английский','#ffcf75','https://annkka3.github.io/powerplay/index.html','число ответов, верные ответы и смены'],
 ch:['Chess Power','Шахматы','#b6a2ff','https://chess-power-arena.vercel.app/','решённые задачи, новые решения и партии'],
 ob:['Наблюдатель','Внимание и память','#80e4ff','https://observer-arcade.vercel.app/play.html','раунды, средний балл и результаты от 85'],
 bu:['Детективное бюро','Логика','#ffa07b','https://bureau-ice11.vercel.app/','закрытые дела и пройденные карты'],
 ice:['Ice Empire','Управление клубом','#f6a0db','https://first-line-ice11.vercel.app/','матчи, победы и голы']
};
const keys=Object.keys(games),home=games.hp[3],msk='Europe/Moscow';
const day=(n=0)=>new Date(Date.now()+10800000+n*86400000).toISOString().slice(0,10);
const stamp=t=>new Date(t).toLocaleString('ru-RU',{timeZone:msk,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const span=t=>t>=3600?Math.floor(t/3600)+' ч '+Math.floor(t%3600/60)+' мин':t>=60?Math.floor(t/60)+' мин':Math.floor(t||0)+' с';
const wrap=t=>t.match(/.{1,5}/g).join(' ').toUpperCase();
function results(a,r){
 if(!r)return 'За этот день нет отчёта';
 const v=k=>r[k]||0;
 let parts=[];
 switch(a){
 case 'hp':
  if(r.dry)parts.push('ОФП × '+r.dry);
  if(r.shot)parts.push('Бросковые тренировки × '+r.shot);
  if(r.attempts)parts.push('Попадания '+v('hits')+' из '+r.attempts+' по записи игрока');
  if(r.reading)parts.push('Чтение '+r.reading+' мин по записи игрока');
  break;
 case 'pp':
  if(r.answers||r.shifts)parts=[v('shifts')>=3?'План выполнен':'Занимался', 'Смены '+Math.min(3,v('shifts'))+' из 3'];
  if(r.answers)parts.push('Верно '+v('correct')+' из '+r.answers);
  break;
 case 'ch':
  if(r.tasks)parts.push('Решено задач '+r.tasks+' (впервые '+v('unique')+')');
  if(r.games)parts.push('Партий '+r.games);
  break;
 case 'iq':if(r.items)parts=['Ситуаций '+r.items,'Лучших решений '+v('best')];break;
 case 'ob':if(r.rounds)parts=['Раундов '+r.rounds,'В среднем '+Math.round(v('points')/r.rounds)+' из 100','От 85 баллов × '+v('passed')];break;
 case 'bu':if(r.cases||r.maps||r.puck)parts=['Дел закрыто '+(v('cases')+v('maps')+v('puck')),...(r.maps?['Карт '+r.maps]:[]),...(r.puck?['Шайба найдена']:[])];break;
 case 'ice':if(r.matches)parts=['Матчей '+r.matches,'Побед '+v('wins'),'Голов '+v('goals')];break;
 }
 return parts.join(' · ')||(a==='pp'?'Пока нет ответов или завершённых смен':'Пока нет завершённых заданий');
}
async function request(payload,keepalive=false){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),17500);
 try{
  const resp=await fetch(home+'api/pulse',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,keepalive,body:JSON.stringify(payload)});
  if(!resp.ok)throw Object.assign(new Error(({403:'Подключение недоступно. Проверь код и версию приложения.',410:'Код истёк или закрыт. Попроси новый код у мамы.',409:'Код уже использован для этой игры. Нужен новый код.',400:'Проверь код подключения.'})[resp.status]||'Попробуй ещё раз через минуту.'),{status:resp.status});
  return await resp.json()
 }catch(e){if(e.status)throw e;throw new Error('Нет связи. Проверь интернет и попробуй снова.')}finally{clearTimeout(timer)}
}

const app=document.currentScript.dataset.familyApp;
if(!games[app]||self!==top||window.__familyView1)return;
window.__familyView1=true;
const store='family.summary.v1.'+app;
const ticketIn=location.hash.match(/^#team=([a-f0-9]{20})$/)?.[1]||document.currentScript.dataset.ticket||'';
if(ticketIn&&location.hash.startsWith('#team='))window.history.replaceState(window.history.state,'',location.pathname+location.search);
let invite=ticketIn,locked=false;
const [title,,accent,,summary]=games[app];
function load(){
 try{const x=JSON.parse(localStorage.getItem(store));if(x?.id&&x.token&&x.days)return x}catch{}
 return null
}
const save=x=>{try{localStorage.setItem(store,JSON.stringify(x));return true}catch{return false}};
let current=load(),failed=false,sending=false,last=performance.now(),used=-1e9,carry=0,focused=document.visibilityState==='visible';
let wasActive=focused;
const meter=document.createElement('div'),popup=document.createElement('div');
meter.id='player-family';meter.style.cssText='display:flex;justify-content:flex-end;align-items:center;width:100%;margin:4px 0 8px;position:relative;z-index:2;grid-column:1/-1';
const bar=meter.attachShadow({mode:'open'}),layer=popup.attachShadow({mode:'open'});
bar.innerHTML=`<style>button{display:flex;gap:7px;align-items:center;background:linear-gradient(115deg,#182b40,#212439);color:white;min-height:36px;border:1px solid #718aab99;border-radius:22px;font:600 13px -apple-system,system-ui;padding:7px 14px;cursor:pointer}svg{color:${accent}}i{width:7px;height:7px;border-radius:50%;background:#a2aab9}i.live{background:#60efad;box-shadow:0 0 8px #48d58d88}</style><button type="button" aria-label="Мой профиль"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="6" r="3.6"/><path d="M3 17c0-6.5 14-6.5 14 0"/></svg>Мой профиль<i></i></button>`;
layer.innerHTML=`<style>*{box-sizing:border-box}dialog{border:1px solid #ffffff3d;background:radial-gradient(ellipse at 18% 0%,#263d55,transparent 58%),#101426;color:#f6f9ff;padding:22px;width:min(92vw,390px);max-height:88dvh;overflow:auto;box-shadow:0 20px 70px #0008;border-radius:28px;font:15px/1.42 -apple-system,system-ui;margin:auto;text-align:left}dialog::backdrop{background:#050819bd;backdrop-filter:blur(8px)}h2{font-size:26px;margin:6px 0 10px;letter-spacing:-.7px}b{color:${accent}}p{margin:12px 0;color:#d2dbee}button,input,a{border-radius:16px;padding:13px;width:100%;background:#ffffff0b;border:1px solid #ffffff2a;color:inherit;font:600 15px system-ui;margin:6px 0;cursor:pointer;text-decoration:none;display:block;text-align:center}input{font-size:16px;letter-spacing:.6px}button:disabled{opacity:.55}.primary{background:${accent};color:#081123}.box{padding:15px;background:#ffffff0a;border:1px solid #ffffff1f;border-radius:16px;margin:12px 0}small{display:block;color:#aabed8;font-size:13px;line-height:1.55}.err{color:#ffbd9f}strong{font-size:25px}label{display:block;padding:6px 0}#shut{width:36px;height:36px;float:right;font-size:19px;border-radius:100%;padding:0;margin:0}form{margin:0}#stop{color:#ffb6a6}</style><dialog></dialog>`;
const dlg=layer.querySelector('dialog'),find=k=>dlg.querySelector(k);
function indicator(){bar.querySelector('i').className=current&&!current.paused?'live':''}
function place(){
 if(!popup.isConnected)document.body.append(popup);
 if(meter.isConnected)return;
 const q={hp:'.life-daily,main .studio-hero',iq:'main.view .hero',ch:'main .welcome',ob:'main .hero',ice:'.section-base .lead',pp:'main.onboard .center,main.main.wrap > :first-child',bu:'#hall .title4'}[app];
 const anchor=document.querySelector(q);
 if(anchor){if(app==='bu'||app==='hp'||app==='pp'||app==='iq')anchor.before(meter);else anchor.after(meter)}
}
function open(){
 indicator();
 const row=current?.days[day()];
 const n=keys.indexOf(app),next=games[keys[n+1]];
 dlg.innerHTML=`<button id="shut" aria-label="Закрыть">×</button><b>${title}</b><h2>Мой профиль</h2>${current?
 `<div class="box"><small>Сегодня · по Москве</small><strong>${span(row?.seconds||0)}</strong><p>${row?results(app,row):'Здесь появятся твои результаты'}</p><small>${current.paused?'Передача на паузе':failed?'Нет связи. Итоги сохранены на телефоне.':current.at?'Отправлено '+stamp(current.at):'Подключено. Итогов пока нет.'}</small></div>`
 :'<small>Общий отчёт выключен · можно играть как обычно</small>'}
 <p>Мама ${current&&!current.paused?'видит':'сможет видеть'} время активности в этой игре, ${summary}, а также время последнего обновления.</p>
 <small>Только с момента подключения. Без текста ответов, нажатий и данных из других программ. В отчёте видны последние 14 дней. Игровые сохранения и зачёты работают отдельно.</small>
 ${invite?`<div class="box"><small>Проверь последние символы кода у мамы</small><b>${wrap(invite).slice(-5)}</b> · шаг ${n+1} из 7</div>`:''}
 ${current?`${invite?`<button class="primary" id="next">${next?'Дальше · '+next[0]:'Завершить подключение'}</button>`:''}
 <button id="pause">${current.paused?'Возобновить передачу':'Поставить на паузу'}</button><button id="stop">Отключить отчёт</button>`:
 `<form><label>${invite?'':'Временный код от мамы'}<input ${invite?'type="hidden"':''} value="${invite}" autocomplete="off" placeholder="20 знаков кода" autocapitalize="none" spellcheck="false" maxlength="35"></label><button class="primary">Разрешить и подключить</button></form><button id="later">${invite?'Пропустить игру':'Пока без отчёта'}</button>`}
 <small class="err" role="status"></small>`;
 const err=t=>{if(find('.err'))find('.err').textContent=t};
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
 const nextApp=()=>{
  if(next)location.replace(next[3]+'#team='+invite);
  else{invite='';dlg.innerHTML='<b>Готово</b><h2>Обход завершён</h2><p>Мама увидит подключённые игры в сводке. Если играешь через отдельные значки, проверь «Мой профиль» в каждой такой игре.</p><button class="primary">В игру</button>';find('button').onclick=()=>dlg.close()}
 };
 find('#shut').onclick=()=>dlg.close();
 if(current){
  if(find('#next'))find('#next').onclick=nextApp;
  find('#pause').onclick=()=>{tick();current.paused=!current.paused;used=-1e9;save(current);open()};
  find('#stop').onclick=async()=>{
   if(!confirm('Перестать отправлять итоги этой игры? Для повторного подключения понадобится новый код.'))return;
   const old=current;current=null;localStorage.removeItem(store);used=-1e9;invite='';open();
   try{await request({op:'leave',app,token:old.token,id:old.id})}catch{err('На телефоне отключено. Мама может удалить старые итоги в своём кабинете.')}
  };
 }else{
  find('#later').onclick=()=>invite?nextApp():dlg.close();
  find('form').onsubmit=async e=>{
   e.preventDefault();if(locked)return;
   const ticket=find('input').value.replace(/[\s-]/g,'').toLowerCase();
   if(!/^[a-f0-9]{20}$/.test(ticket))return err('В коде должно быть 20 знаков. Код мамы и ПИН сюда вводить не нужно.');
   locked=true;find('form button').disabled=true;err('Подключаем…');
   try{
    const token=[...crypto.getRandomValues(new Uint8Array(24))].map(x=>x.toString(16).padStart(2,'0')).join('');
    localStorage.setItem(store+'.test','1');localStorage.removeItem(store+'.test');
    const {id}=await request({op:'join',agree:true,ticket,token,app});
    const record={id,token,days:{},seq:0,sent:0,paused:false};
    if(!save(record))throw Error('Телефон не сохранил подключение.');
    current=record;used=-1e9;failed=false;open();
   }catch(e){err(e.message);if(find('form button'))find('form button').disabled=false}
   finally{locked=false}
  }
 }
}
bar.querySelector('button').onclick=e=>{e.stopPropagation();open()};
for(const event of ['pointerdown','keydown','keyup','click'])layer.addEventListener(event,e=>e.stopPropagation());
function count(values){
 if(!current||current.paused)return;
 const d=day(),row=current.days[d]??={seconds:0};
 for(const [k,v] of Object.entries(values))if(Number.isInteger(v))row[k]=Math.max(0,Math.min(1000000,(row[k]||0)+v));
 for(const k of Object.keys(current.days))if(k<day(-13))delete current.days[k];
 current.seq++;save(current)
}
function tick(){
 const t=performance.now(),dt=t-last;last=t;
 if(!current||current.paused||dlg.open||!wasActive||dt>9000)return;
 const timer=app==='hp'&&typeof session!=='undefined'&&session&&!session.paused;
 if(t-used<75000||timer){
  carry+=dt;
  const seconds=Math.floor(carry/1000);carry-=seconds*1000;
  if(seconds>0)count({seconds})
 }
}
function activity(e){if(!current||current.paused||dlg.open||!e.isTrusted||e.composedPath().includes(meter)||e.composedPath().includes(popup))return;tick();used=performance.now()}
async function flush(hide=false){
 const x=current;
 if(!x||x.paused||x.seq<=x.sent||(sending&&!hide))return;
 const seq=x.seq;sending=true;
 try{
  const {at}=await request({op:'push',app,id:x.id,token:x.token,days:x.days,seq},hide);
  if(current===x&&seq>=x.sent){failed=false;x.sent=seq;x.at=at;save(x)}
 }catch(e){
  failed=true;
  if(e.status===403&&current===x){current=null;localStorage.removeItem(store);indicator()}
 }finally{sending=false}
}
function start(){
 indicator();place();
 let scheduled=false;
 new MutationObserver(()=>{if(!scheduled&&!meter.isConnected){scheduled=true;requestAnimationFrame(()=>{scheduled=false;place()})}}).observe(document.body,{childList:true,subtree:true});
 if(invite)open();
}
window.addEventListener('family-result-v1',e=>{if(current&&!current.paused&&!document.hidden){tick();count(e.detail);used=performance.now()}});
for(const k of ['pointerdown','keydown','touchstart','wheel'])document.addEventListener(k,activity,{capture:true,passive:true});
function foreground(){
 tick();wasActive=!document.hidden&&focused;used=-1e9;
 if(!wasActive)flush(true);else{current=load();indicator();flush()}
}
window.addEventListener('storage',e=>{if(e.key===store||!e.key){current=load();indicator();if(dlg.open)open()}});
window.addEventListener('blur',()=>{focused=false;foreground()});
window.addEventListener('focus',()=>{focused=true;foreground()});
document.addEventListener('visibilitychange',()=>{focused=!document.hidden;foreground()});
window.addEventListener('pagehide',()=>{tick();wasActive=false;flush(true)});
window.addEventListener('pageshow',()=>{focused=true;foreground()});
window.addEventListener('online',()=>flush());
setInterval(tick,3000);setInterval(()=>flush(),45000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
