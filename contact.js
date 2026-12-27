(()=>{
 const form=document.querySelector('#callback form');
 const bar=document.querySelector('.contact-bar');
 const lang=document.documentElement.lang;
 const t=(ru,uz,en)=>lang==='uz'?uz:lang==='en'?en:ru;
 const event=(name)=>window.gitarEvent?.(name,{product:'lesson',placement:'callback',language:lang});
 if(bar){
   const anchor=document.querySelector('[data-contact-top]')||document.querySelector('header,main');
   const gift=document.querySelector('#gift'),certificate=document.querySelector('#certBtn');
   const chat=bar.querySelector('a:last-child'),original=chat.href;
   const update=()=>{
     bar.hidden=!anchor||anchor.getBoundingClientRect().bottom>70||
       document.activeElement?.matches('input,textarea,select')||!!document.querySelector('dialog[open]');
     if(!gift||!certificate||bar.hidden)return;
     const bounds=gift.getBoundingClientRect(),mid=window.innerHeight/2;
     const active=bounds.top<mid&&bounds.bottom>mid;
     const next=active?certificate.href:original;
     if(chat.href!==next)chat.href=next;
     if(active)bar.dataset.gift='true';else delete bar.dataset.gift;
   };
   for(const key of ['scroll','resize','focusin','focusout','pageshow','click']) window.addEventListener(key,()=>requestAnimationFrame(update),{passive:true});
   update();
 }
 const phoneLink=document.querySelector('.trial nav a[href^="tel:"]');
 if(phoneLink&&navigator.clipboard&&window.matchMedia('(min-width: 900px)').matches){
   const button=document.createElement('button');
   button.type='button';button.textContent='Скопировать номер';
   button.style.cssText='background:transparent;color:inherit;border:0;cursor:pointer;text-decoration:underline;text-underline-offset:4px;font:inherit';
   button.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(phoneLink.innerText.trim());
       button.textContent='Номер скопирован';window.gitarEvent?.('phone_copy',{product:'lesson',placement:'hero',language:lang});
     }catch{button.textContent='Выделите номер слева'}
   };
   phoneLink.after(button);
 }
 if(!form)return;
 // Only consume the server's public shortlist. Never request a private CRM schedule.
 const chatLink=form.parentElement?.querySelector('a[href^="https://t.me/"]');
 if(chatLink){
   const slots=document.createElement('div');
   slots.className='free-times';
   const heading=document.createElement('strong'),notice=document.createElement('small');
   heading.textContent=t('Свободные часы · Ташкент','Boʻsh vaqtlar · Toshkent','Available times · Tashkent');
   notice.textContent=t('Выберите время и отправьте запрос в Telegram. Запись подтвердит Сергей.','Vaqtni tanlang va Telegramda soʻrov yuboring. Sergey tasdiqlaydi.','Choose a time and send a Telegram request. Sergey will confirm your lesson.');
   let publicTimes=[],shown='',lastCheck=Date.now(),pending=false;
   const render=()=>{
     const now=Date.now();
     const available=[...new Set(publicTimes)].filter(v=>/^\d{4}-\d\d-\d\dT(?:1[1-9]:[0-5]\d|20:00):00\+05:00$/.test(v)&&Date.parse(v)>now+1800000&&Date.parse(v)<now+7*86400000).sort().slice(0,3);
     if(shown===available.join())return;
     shown=available.join();
     slots.replaceChildren();
     slots.hidden=!available.length;
     if(!available.length)return;
     slots.append(heading);
     for(const value of available){
       const label=lang==='uz'
         ? Number(value.slice(8,10))+'-'+['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'][Number(value.slice(5,7))-1]+', '+value.slice(11,16)
         : new Intl.DateTimeFormat(lang==='en'?'en-GB':'ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tashkent'}).format(new Date(value));
       const a=document.createElement('a');
       a.textContent=label+' ↗';
       a.href='https://t.me/Serj_Kos?text='+encodeURIComponent(t('Здравствуйте, Сергей! Можно на пробный урок ','Salom, Sergey! Sinov darsi uchun shu vaqt boʻshmi ','Hi Sergey! Can I book a trial lesson on ')+label+'?');
       a.onclick=()=>event('slot_inquiry');
       slots.append(a);
     }
     slots.append(notice);
     form.before(slots);
   };
   const useTimes=info=>{
     publicTimes=info?.ok===true&&Array.isArray(info.publicTimes)?info.publicTimes.filter(v=>typeof v==='string'):[];
     render();
   };
   const refresh=async()=>{
     if(pending||document.hidden)return;
     lastCheck=Date.now();
     pending=true;
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
     try{
       const response=await fetch(form.dataset.endpoint,{method:'POST',signal:controller.signal,body:JSON.stringify({action:'info'})});
       useTimes(response.ok?await response.json():null);
     }catch{useTimes(null)}
     finally{clearTimeout(timer);pending=false}
   };
   const check=()=>{
     if(document.hidden)return;
     if(Date.now()-lastCheck>=60000){useTimes(null);refresh()}
     else render();
   };
   if(document.querySelector('#leadForm')){
     const initial=lastCheck;
     window.addEventListener('gitar-times',e=>{if(initial===lastCheck)useTimes(e.detail)});
     if(window.gitarPublicTimes)useTimes(window.gitarPublicTimes);
   }else refresh();
   window.addEventListener('pageshow',check);
   document.addEventListener('visibilitychange',check);
   window.setInterval(()=>{if(!document.hidden&&Date.now()-lastCheck>=60000)refresh();else render()},10000);
 }
 const field=form.elements.phone, output=form.querySelector('output'),btn=form.querySelector('button');
 btn.disabled=false;
 form.addEventListener('input',()=>event('lead_form_start'),{once:true});
 if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){event('callback_view');observer.disconnect()}
   });
   observer.observe(form);
 }
 form.addEventListener('submit',async e=>{
   e.preventDefault();
   if(btn.disabled||form.elements.website.value)return;
   let phone=field.value.replace(/\D/g,'');
   if(phone.length===9)phone='998'+phone;
   if(!/^998\d{9}$/.test(phone)||/[^\d\s()+-]/.test(field.value)){
     output.textContent=t('Введите 9 цифр после +998.','+998 dan keyin 9 ta raqam kiriting.','Enter 9 digits after +998.');
     field.setAttribute('aria-invalid','true');field.focus();event('callback_invalid');return;
   }
   field.removeAttribute('aria-invalid');
   btn.disabled=true;field.readOnly=true;
   output.textContent=t('Отправляем…','Yuborilmoqda…','Sending…');
   const info=window.gitarAttribution?.()||{source:'direct',landing:location.pathname,lang,page:location.origin+location.pathname};
   const data={...info,action:'lead',name:'Обратный звонок',phone:'+'+phone,goal:'Перезвонить',level:'',website:'',
     format:'В студии (11:00–21:00)',plan:'Пробный урок [src: '+info.source+' | '+info.landing+']'+(info.content?' '+info.content:'')};
   const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),25000);
   try{
     const r=await fetch(form.dataset.endpoint,{method:'POST',body:JSON.stringify(data),signal:controller.signal});
     if(!r.ok||(await r.json()).ok!==true)throw Error();
     form.querySelector('fieldset').hidden=true;
     field.value='';
     output.textContent=t('Заявка принята. Сергей свяжется с вами, чтобы согласовать время.','Soʻrov qabul qilindi. Vaqtni kelishish uchun Sergey sizga qoʻngʻiroq qiladi.','Request received. Sergey will call you to arrange a time.');
     event('generate_lead');
   }catch{
     btn.disabled=false;field.readOnly=false;
     output.textContent=t('Отправка не подтверждена. Попробуйте ещё раз или напишите в Telegram.','Yuborish tasdiqlanmadi. Qayta urinib koʻring yoki Telegramga yozing.','Delivery unconfirmed. Retry or use Telegram.');
     event('lead_error');
   }finally{clearTimeout(timer)}
 });
})();
