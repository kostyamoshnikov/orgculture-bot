(()=>{
'use strict';
const c={"api": "https://functions.yandexcloud.net/d4e7dprk36kmebr3ev29", "site": "media", "home": ["/", "/en/"], "names": ["MEDIA", "MEDIA"], "lead": ["Собирайте свою подборку ссылок на книги, музыку и видео. Медиатека в Telegram и оплата останутся в своих сервисах.", "Save links to books, music and videos. Your Telegram library and billing stay in their original services."], "privacy": ["https://orgculture.ru/privacy/", "https://orgculture.ru/en/privacy/"], "cards": [["Открыть медиатеку в Telegram", "Open your Telegram library", "https://t.me/media_orgculture_bot?start=mini", "https://t.me/media_orgculture_bot?start=mini"], ["О проекте и тарифах", "About MEDIA and pricing", "https://orgculture.ru/media/", "https://orgculture.ru/en/media/"], ["Подписка в «Культурности»", "Subscription at Orgculture", "https://orgculture.ru/account/dashboard/#media", "https://orgculture.ru/en/account/dashboard/#media"]]}, site=c.site, links=site==='links'||site==='media';
const key='profile.v1.'+site;
const q=id=>document.getElementById(id),box=q('content'),alert=q('notice'),env=new URL(location.href);
let language=env.searchParams.get('lang')==='en'?'en':'ru',session='',user=null,flow=null,busy=false,remaining,tab='home';
let draft=null;
try{session=sessionStorage.getItem(key)||'';if(site==='links')draft=sessionStorage.getItem('links:draft:url')}catch{}
function setSession(token){
 session=token;
 try{if(token)sessionStorage.setItem(key,token);else sessionStorage.removeItem(key)}catch{}
}
const t=(ru,en)=>language==='en'?en:ru;
const E=s=>String(s).replace(/[<>&"']/g,a=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[a]));
const icon=fill=>'<svg width="18" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="'+(fill?'currentColor':'none')+'" aria-hidden="true"><path stroke-linejoin="round" d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/></svg>';
const title=()=>t('Личный кабинет','My account');
const name=()=>t(...c.names);
const button=(act,label,cl='plain')=>'<button type="button" data-action="'+act+'" class="'+cl+'">'+label+'</button>';
const errors={
 session:['Войдите снова. Сеанс завершён.','Please sign in again. Your session has ended.'],
 email:['Проверьте адрес почты.','Please check your email address.'],
 wrong:['Код неверный или истёк. Проверьте последнее письмо.','The code is incorrect or expired. Check the latest email.'],
 rate:['Слишком много запросов. Подождите перед повторной отправкой.','Too many requests. Please wait before asking again.'],
 capacity:['Достигнут лимит отправки. Попробуйте позже.','The email limit has been reached. Try again later.'],
 url:['Введите адрес страницы с https:// без логина и пароля.','Enter an HTTPS page URL without login details.'],
 duplicate:['Эта ссылка уже есть в подборке.','This link is already saved.'],
 full:['Сохранено 100 ссылок. Удалите одну перед добавлением.','You have saved 100 links. Remove one to add another.'],
 conflict:['Данные изменились. Обновите страницу и повторите действие.','Your account has changed. Refresh and try again.'],
 recent:['Для удаления выйдите и снова войдите по коду из письма.','To delete your account, sign out and sign back in with a new code.'],
 invalid:['Проверьте введённые данные.','Check your entries.'],
 delivery:['Не удалось отправить код. Попробуйте позже.','Could not send the code. Try again later.'],
 offline:['Для работы с кабинетом нужен интернет.','You need an internet connection to use your account.'],
 unavailable:['Сервис временно недоступен. Повторите попытку позже.','The account service is temporarily unavailable. Try again later.']
};
function say(text=''){alert.textContent=text;if(text)alert.focus({preventScroll:false})}
function fail(error){const what=error.message;if(what==='session'){clearUser();render()}say(t(...(Object.hasOwn(errors,what)?errors[what]:errors.unavailable)))}
async function api(action,fields={}){
 if(!navigator.onLine)throw Error('offline');
 const ctrl=new AbortController(),clock=setTimeout(()=>ctrl.abort(),19000);
 try{
  if(!c.api)throw Error('unavailable');
  const r=await fetch(c.api,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({site,action,lang:language,...(session?{session}:{}),revision:user?.revision,...fields})});
  const v=await r.json();
  if(!r.ok||v.error||(!v.done&&!v.challenge&&!v.profile&&!v.ready))throw Error(v.error||'unavailable');
  return v
 }finally{clearTimeout(clock)}
}
function clearUser(){setSession('');user=null;flow=null;tab='home';draft=null;try{sessionStorage.removeItem('links:draft:url')}catch{}}
async function run(fn){
 if(busy)return;
 busy=true;say();box.setAttribute('aria-busy','true');
 const controls=[...document.querySelectorAll('button:not(:disabled),input:not(:disabled)')];
 controls.forEach(b=>b.disabled=true);
 try{await fn()}catch(e){fail(e)}finally{controls.forEach(b=>b.disabled=false);busy=false;box.removeAttribute('aria-busy');tick()}
}
function tick(){
 const node=q('retry');if(!node||!flow)return;
 const s=Math.max(0,Math.ceil((flow.again-Date.now())/1000));
 node.textContent=t('Получить новый код','Send another code')+(s?' · '+s+' '+t('с','s'):'');
 node.disabled=busy||s>0;if(!s)clearInterval(remaining)
}
function privacy(){
 return '<details><summary>'+t('Какие данные сохраняются','How your data is used')+'</summary><p>'+t('Почта нужна для входа. В профиле хранятся выбранное имя, язык и сохранённые материалы этого проекта. Для защиты входа используются временные сведения о запросах. Для подтверждения входа отправляем письмо с кодом. Рекламная подписка не оформляется. Выгрузить или удалить профиль можно в разделе «Данные».','Your email is used for sign-in. Your profile contains your chosen name, language and saved items for this project. Temporary request records help protect sign-in. We send verification codes by email. This does not subscribe you to promotions. You can export or delete your profile under Data.')+'</p><a target="_blank" rel="noopener noreferrer" href="'+E(t(...c.privacy))+'">'+t('Обработка данных','Privacy policy')+'</a></details>'
}
function signIn(){
 let a='<div class="grid"><div class="info"><p class="kicker">'+E(name())+'</p><h1>'+title()+'</h1><p>'+E(t(...c.lead))+'</p><ul>'+c.cards.slice(0,3).map(x=>'<li>'+icon(false)+E(t(...x))+'</li>').join('')+'</ul></div><section class="panel" id="start">';
 if(!flow){
 a+='<h2>'+t('Войти по почте','Sign in by email')+'</h2><p>'+t('При первом входе создадим отдельный кабинет этого проекта.','Your first sign-in creates an account just for this project.')+'</p><form id="request" class="gap"><label>'+t('Электронная почта','Email address')+'<input required name="email" type="email" autocomplete="email" autocapitalize="none" maxlength="254" placeholder="name@example.com"></label><label class="check"><input type="checkbox" required name="consent"><span>'+t('Соглашаюсь на обработку данных для входа и работы кабинета.','I agree to the processing of my data for sign-in and use of this account.')+'</span></label><button class="primary">'+t('Прислать код','Send code')+'</button></form><div class="space">'+privacy()+'</div>';
 }else{
 a+='<h2>'+t('Проверьте почту','Check your email')+'</h2><p>'+t('Отправили код на ','We sent a code to ')+'<b>'+E(flow.email)+'</b>. '+t('Он действует 10 минут. Если письма нет, проверьте «Спам».','It expires in 10 minutes. If you can’t find it, check your spam folder.')+'</p><form class="gap" id="confirm"><label>'+t('Шесть цифр из письма','Six-digit code')+'<input type="text" required maxlength="6" inputmode="numeric" pattern="[0-9]{6}" autocomplete="one-time-code" name="code"></label><button class="primary">'+t('Войти','Sign in')+'</button><button type="button" class="plain" id="retry" data-action="resend"></button>'+button('change',t('Другая почта','Use another email'))+'</form>'
 }
 return a+'</section></div>'
}
function row(i){
 const x=c.cards[i],on=user.saved.includes('p'+i);
 if(!x)return '';
 const lbl=t(...x),mark=E((on?t('Убрать из сохранённого','Unsave'):t('Сохранить','Save'))+' · '+lbl);
 return '<div class="target"><a href="'+E(t(x[2],x[3]))+'">'+E(lbl)+'</a><button type="button" data-action="toggle" data-id="p'+i+'" class="mark" aria-pressed="'+on+'" title="'+mark+'" aria-label="'+mark+'">'+icon(on)+'</button></div>'
}
function collection(){
 const items=user.items.map((x,i)=>'<div class="target"><a href="'+E(x.url)+'" target="_blank" rel="noopener noreferrer">'+E(x.title)+'<small>'+E(new URL(x.url).hostname)+'</small></a>'+(site==='links'?button('qr-'+i,t('QR-код','QR code')):'')+button('drop-'+i,t('Убрать','Remove'))+'</div>').join('');
 return '<section class="panel"><h2>'+t('Мои ссылки','My links')+'</h2><p>'+t('Сохраняйте публичные ссылки. Не добавляйте адреса с кодами доступа и личными данными.','Save public links only. Leave out addresses with access codes or personal information.')+'</p><form id="add" class="gap"><label>'+t('Адрес страницы','Page address')+'<input name="url" type="url" inputmode="url" maxlength="1400" value="'+E(draft||'')+'" placeholder="https://…" required></label><label>'+t('Название по желанию','Title (optional)')+'<input name="title" maxlength="110"></label><button class="primary">'+t('Сохранить ссылку','Save link')+'</button></form><div class="gap">'+items+'</div></section>'
}
function home(){
 const bookmarks=user.saved.map(x=>row(+x.slice(1))).join('');
 return '<div class="grid"><div class="stack">'+(links?collection():'')+'<section class="panel"><h2>'+t('Сохранённое','Saved')+'</h2>'+(bookmarks||'<p>'+t('Нажмите на значок закладки рядом с материалом, чтобы сохранить его здесь.','Select the bookmark beside an item to save it here.')+'</p>')+'</section></div><section class="panel"><h2>'+t('В проекте','Explore')+'</h2>'+c.cards.map((x,i)=>row(i)).join('')+'<p class="space"><small>'+t(links?'Для других сервисов может понадобиться отдельный вход.':'Сохранение события не бронирует место.',''+(links?'Other services may need a separate sign-in.':'Saving an event does not reserve a seat.'))+'</small></p></section></div>'
}
function personal(){
 return '<div class="grid"><section class="panel"><h2>'+t('Профиль','Profile')+'</h2><form id="profile" class="gap"><label>'+t('Как к вам обращаться?','Your preferred name')+'<input name="name" maxlength="75" autocomplete="nickname" value="'+E(user.name)+'"></label><label>'+t('Почта подтверждена','Verified email')+'<input type="text" readonly value="'+E(user.email)+'"></label><button class="primary">'+t('Сохранить профиль','Save profile')+'</button></form></section><div class="panel"><h2>'+t('Мой кабинет','My account')+'</h2><p>'+t('Дата создания','Created on')+' · '+new Date(user.created).toLocaleDateString(t('ru-RU','en-GB'))+'</p><p class="space">'+t('Вход по одноразовому коду. Каждый проект хранит свой профиль.','Sign in with a one-time email code. Each project has its own profile.')+'</p>'+privacy()+'</div></div>'
}
function dataPage(){
 return '<div class="grid"><section class="panel"><h2>'+t('Мои данные','My data')+'</h2><p>'+t('Скачайте копию профиля и своей подборки в формате JSON.','Download your profile and saved items as a JSON file.')+'</p><div class="gap">'+button('export',t('Скачать данные','Download data'),'primary')+'</div></section><section class="panel"><h2>'+t('Удаление','Delete account')+'</h2><p>'+t('Профиль и подборка этого проекта будут удалены без возможности восстановления. Другие кабинеты, билеты и подписки сохранятся.','This profile and its saved items will be deleted permanently. Other accounts, tickets and subscriptions will be kept.')+'</p><details class="gap"><summary>'+t('Удалить кабинет','Delete account')+'</summary><form id="delete"><label class="check"><input required type="checkbox"><span>'+t('Подтверждаю удаление','I confirm deletion')+'</span></label><button>'+t('Удалить навсегда','Delete permanently')+'</button></form></details></section></div>'
}
function render(){
 clearInterval(remaining);
 document.documentElement.lang=language;
 document.title=title()+' · '+name();q('brand').textContent=name();q('back').href=t(...c.home);
 q('switch').textContent=t('EN','RU');q('switch').setAttribute('lang',t('en','ru'));
 q('footerLink').href=t(...c.home);q('footerLink').textContent=t('Вернуться на сайт','Back to the website');
 q('policy').href=t(...c.privacy);q('policy').textContent=t('Конфиденциальность','Privacy');
 if(!user){
  box.innerHTML=signIn();
  if(flow){tick();remaining=setInterval(tick,1000);box.querySelector('input[name=code]').focus()}
  return
 }
 const tabs=[['home',t('Моя подборка','My collection')],['profile',t('Профиль','Profile')],['data',t('Данные','Data')]];
 box.innerHTML='<div class="bar"><p class="kicker">'+title()+'</p>'+button('logout',t('Выйти','Sign out'))+'</div><h1>'+E(user.name?t('Здравствуйте, ','Hello, ')+user.name:name())+'</h1><p>'+E(user.email)+'</p><nav aria-label="'+title()+'">'+tabs.map(([id,label])=>'<a href="#'+id+'" '+(tab===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'+(tab==='data'?dataPage():tab==='profile'?personal():home())
}
function tabSelect(){tab=['profile','data'].includes(location.hash.slice(1))?location.hash.slice(1):'home'}
async function request(email){
 const {challenge}=await api('request',{email});
 flow={email,challenge,again:Date.now()+60000};render()
}
async function change(action,fields,message=''){
 const v=await api(action,fields);user=v.profile;
 if(action==='add'){draft=null;try{sessionStorage.removeItem('links:draft:url')}catch{}}
 render();if(message)say(message)
}
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target,values=Object.fromEntries(new FormData(f));
 run(async()=>{
  if(f.id==='request')await request(values.email.trim());
  if(f.id==='confirm'){
   const res=await api('confirm',{email:flow.email,challenge:flow.challenge,code:values.code,consent:true});
   setSession(res.session);user=res.profile;flow=null;tabSelect();render()
  }
  if(f.id==='profile')await change('profile',{name:values.name},t('Профиль сохранён.','Profile saved.'));
  if(f.id==='add')await change('add',values,t('Ссылка добавлена.','Link saved.'));
  if(f.id==='delete'){await api('delete',{confirm:'delete'});clearUser();render();say(t('Кабинет удалён.','Account deleted.'))}
 })
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b||busy)return;
 const a=b.dataset.action;
 if(a==='language'){
  const fields=[...box.querySelectorAll('input[name]')].map(x=>[x.name,x.value,x.checked]);
  language=t('en','ru');const u=new URL(location.href);u.searchParams.set('lang',language);history.replaceState(null,'',u);
  say();render();for(const [n,v,x] of fields){const input=box.querySelector('input[name="'+n+'"]');if(input){input.value=v;input.checked=x}}
  return
 }
 if(a==='change'){flow=null;say();render();return}
 if(a==='export'&&user){
  const blob=new Blob([JSON.stringify({...user,saved:user.saved.map(x=>c.cards[+x.slice(1)]).filter(Boolean)},null,2)],{type:'application/json'});
  const anchor=document.createElement('a');anchor.href=URL.createObjectURL(blob);anchor.download=site+'-profile.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),3000);return
 }
 if(a.startsWith('qr-')&&user){
  try{sessionStorage.setItem('links:open:url',user.items[+a.slice(3)].url);location.assign(t(...c.home))}catch{say(t('Разрешите хранение данных в этой вкладке.','Enable storage in this tab.'))}
  return
 }
 run(async()=>{
  if(a==='resend'&&flow)await request(flow.email);
  if(a==='toggle'&&user)await change('toggle',{id:b.dataset.id});
  if(a.startsWith('drop-')&&user)await change('remove',{id:user.items[+a.slice(5)].id});
  if(a==='logout'){
   try{await api('logout')}finally{clearUser();render()}
  }
  if(a==='reload')location.reload()
 })
});
window.addEventListener('hashchange',()=>{if(user){tabSelect();say();render()}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('pagehide',()=>{box.replaceChildren();say()});
tabSelect();
if(session)run(async()=>{
 try{user=(await api('me')).profile;render()}
 catch(e){if(e.message!=='session')box.innerHTML=button('reload',t('Повторить','Retry'));throw e}
});else render();
})();
