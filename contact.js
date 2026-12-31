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
     const area=form?.getBoundingClientRect?.();
     bar.hidden=!anchor||anchor.getBoundingClientRect().bottom>70||
       (area&&area.top<window.innerHeight&&area.bottom>0)||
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
 const field=form.elements.phone, output=form.querySelector('output'),btn=form.querySelector('button[type="submit"]');
 const picker=document.querySelector('#trial-picker');
 const callLabel=btn.textContent;
 const nameField=form.elements.student;
 const day=picker?.querySelector('select'),grid=picker?.querySelector('.trial-hours'),summary=picker?.querySelector('p');
 let selected='',options=[],shown='',lastCheck=Date.now(),pending=false,sending=false,done=false,needsTime=false;
 const dateText=iso=>{
   const d=new Date(iso);
   if(lang==='uz')return ['Yak','Du','Se','Chor','Pay','Ju','Sha'][new Date(iso.slice(0,10)).getUTCDay()]+', '+Number(iso.slice(8,10))+'-'+['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'][Number(iso.slice(5,7))-1];
   return new Intl.DateTimeFormat(lang==='en'?'en-GB':'ru-RU',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Tashkent'}).format(d);
 };
 const chosenLabel=iso=>dateText(iso)+' · '+iso.slice(11,16);
 const unavailable=t('Это время уже недоступно. Выберите другое.','Bu vaqt endi band. Boshqa vaqtni tanlang.','This time is no longer available. Please choose another.');
 const choose=()=>{
   btn.textContent=selected?t('Отправить заявку','Soʻrov yuborish','Request lesson'):callLabel;
   if(!picker)return;
   nameField.parentElement.hidden=!selected;
   nameField.required=!!selected;
   summary.textContent=selected?chosenLabel(selected)+' · '+t('Укажите имя и телефон. После отправки можно подключить ответ в Telegram.','Ism va telefonni kiriting. Soʻng javobni Telegramda olish mumkin.','Enter your name and phone. You can opt into a Telegram reply after sending.'):t('Выберите час или просто закажите звонок.','Vaqtni tanlang yoki qoʻngʻiroq soʻrang.','Choose a time or just request a call.');
   picker.querySelector('.trial-reset').hidden=!selected&&!needsTime;
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.value===selected));
   if(needsTime&&!selected)btn.textContent=t('Выберите время','Vaqtni tanlang','Choose a time');
 };
 function drawHours(){
   grid.replaceChildren();
   for(const iso of options.filter(v=>v.startsWith(day.value))){
     const b=document.createElement('button');
     b.type='button';b.value=iso;b.textContent=iso.slice(11,16);
     b.onclick=()=>{if(sending)return;selected=iso;needsTime=true;output.textContent='';choose();event('slot_selected')};
     grid.append(b);
   }
   choose();
 }
 function render(values){
   if(done||sending||!picker)return;
   const now=Date.now();
   options=[...new Set(values)].filter(v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT(?:1[1-9]:[0-5]\d|20:00):00\+05:00$/.test(v)&&Date.parse(v)>now+1800000&&Date.parse(v)<now+604800000).sort();
   if(shown===options.join()&&shown)return;
   shown=options.join();
   if(selected&&!options.includes(selected)){selected='';needsTime=true;output.textContent=unavailable}
   const old=day.value;
   day.replaceChildren();
   const days=[...new Set(options.map(v=>v.slice(0,10)))];
   for(const d of days)day.add(new Option(dateText(options.find(v=>v.startsWith(d))),d));
   if(days.includes(old))day.value=old;
   picker.hidden=!options.length&&!needsTime;
   day.parentElement.hidden=!options.length;
   drawHours();
 }
 const useTimes=info=>render(info?.ok===true&&Array.isArray(info.publicTimes)?info.publicTimes:[]);
 async function refresh(){
   if(pending||document.hidden||done||sending)return;
   lastCheck=Date.now();pending=true;
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
   try{
     const r=await fetch(form.dataset.endpoint,{method:'POST',signal:controller.signal,body:JSON.stringify({action:'info'})});
     useTimes(r.ok?await r.json():null);
   }catch{useTimes(null)}
   finally{clearTimeout(timer);pending=false}
 }
 if(picker){
   day.onchange=()=>{selected='';needsTime=false;output.textContent='';drawHours();event('day_selected')};
   picker.querySelector('.trial-reset').onclick=()=>{needsTime=false;selected='';output.textContent='';choose();if(!options.length)picker.hidden=true};
   if(document.querySelector('#leadForm')){
     const initial=lastCheck;
     window.addEventListener('gitar-times',e=>{if(initial===lastCheck)useTimes(e.detail)});
     if(window.gitarPublicTimes)useTimes(window.gitarPublicTimes);
   }else refresh();
   const check=()=>{if(document.hidden||done||sending)return;if(Date.now()-lastCheck>=60000)refresh();else render(options)};
   window.addEventListener('pageshow',check);
   document.addEventListener('visibilitychange',check);
   window.setInterval(check,10000);
 }
 btn.disabled=false;
 let entered=false;
 form.addEventListener('input',({target})=>{
   if(entered||(target!==field&&target!==nameField)||!target.value.trim()||target.value.trim()==='+998')return;
   entered=true;event('lead_form_start');
 });
 if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){event('callback_view');observer.disconnect()}
   });
   observer.observe(form);
 }
 form.addEventListener('submit',async e=>{
   e.preventDefault();
   if(sending||done||btn.disabled||form.elements.website.value)return;
   const slot=selected;
   if(needsTime&&!slot){output.textContent=summary.textContent;grid.firstElementChild?.focus();return}
   if(slot&&Date.parse(slot)<=Date.now()+1800000){render(options);refresh();return}
   const student=nameField?.value.trim()||'';
   if(slot&&(student.length<2||!/^\p{L}[\p{L}\p{M} .’'ʻʼ-]*$/u.test(student))){
     output.textContent=t('Укажите имя, минимум две буквы.','Ismingizni kiriting, kamida ikki harf.','Please enter your name, at least two letters.');event('callback_invalid');nameField.focus();return;
   }
   let phone=field.value.replace(/\D/g,'');
   if(phone.length===9)phone='998'+phone;
   if(!/^998\d{9}$/.test(phone)||/[^\d\s()+-]/.test(field.value)){
     output.textContent=t('Введите 9 цифр после +998.','+998 dan keyin 9 ta raqam kiriting.','Enter 9 digits after +998.');
     field.setAttribute('aria-invalid','true');field.focus();event('callback_invalid');return;
   }
   field.removeAttribute('aria-invalid');
   event('lead_submit_attempt');sending=true;btn.disabled=true;field.readOnly=true;
   if(picker){picker.disabled=true;nameField.readOnly=true}
   output.textContent=t('Отправляем…','Yuborilmoqda…','Sending…');
   const info=window.gitarAttribution?.()||{source:'direct',landing:location.pathname,lang,page:location.origin+location.pathname};
   const data={...info,action:slot?'trial':'lead',slot:slot||undefined,name:slot?student:'Обратный звонок',phone:'+'+phone,goal:slot?'Пробный урок':'Перезвонить',level:'',website:'',
     format:'В студии (11:00–21:00)',plan:'Пробный урок [src: '+info.source+' | '+info.landing+']'+(info.content?' '+info.content:'')};
   const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),35000);
   try{
     const r=await fetch(form.dataset.endpoint,{method:'POST',body:JSON.stringify(data),signal:controller.signal});
     const result=await r.json();
     if(!r.ok||result.ok!==true){
       if(result.error==='occupied'){
         sending=false;selected='';shown='';useTimes({ok:true,publicTimes:result.publicTimes});output.textContent=unavailable;event('slot_unavailable');return;
       }
       throw Error();
     }
     done=true;form.querySelector('fieldset').hidden=true;
     if(picker){picker.hidden=true;nameField.value=''}
     field.value='';
     output.textContent=slot?chosenLabel(slot)+' · '+t('Заявка принята. Дождитесь звонка Сергея для подтверждения урока.','Soʻrov qabul qilindi. Darsni tasdiqlash uchun Sergey qoʻngʻiroq qiladi.','Request received. Please wait for Sergey to call and confirm.'):t('Заявка принята. Сергей свяжется с вами, чтобы согласовать время.','Soʻrov qabul qilindi. Vaqtni kelishish uchun Sergey sizga qoʻngʻiroq qiladi.','Request received. Sergey will call you to arrange a time.');
     if(slot&&result.bot==='gitar_robot'&&/^gz_[a-f0-9]{12}_[a-f0-9]{32}$/.test(result.start)){
       output.textContent=chosenLabel(slot)+' · '+t('Заявка принята. Чтобы получить ответ Сергея в Telegram, откройте бота и нажмите «Старт». Без этого дождитесь звонка.','Soʻrov qabul qilindi. Sergey javobini Telegram orqali olish uchun botni ochib, «Start» tugmasini bosing. Aks holda qoʻngʻiroqni kuting.','Request received. Open the bot and tap Start to get Sergey’s reply on Telegram. Otherwise, please wait for a call.');
       const notify=document.createElement('button');
       notify.type='button';
       notify.className='ym-hide-content';
       notify.textContent=t('Получить ответ в Telegram','Javobni Telegramda olish','Get a reply on Telegram');
       notify.onclick=()=>{event('trial_notify_open');window.open('https://t.me/gitar_robot?start='+result.start,'_blank','noopener,noreferrer')};
       output.after(notify);
     }
     if(slot)event('trial_requested');
     event('generate_lead');
   }catch{
     output.textContent=t('Отправка не подтверждена. Попробуйте ещё раз или напишите в Telegram.','Yuborish tasdiqlanmadi. Qayta urinib koʻring yoki Telegramga yozing.','Delivery unconfirmed. Retry or use Telegram.');
     event('lead_error');
   }finally{clearTimeout(timer);sending=false;if(!done){btn.disabled=false;field.readOnly=false;if(picker){picker.disabled=false;nameField.readOnly=false}}}
 });
})();
