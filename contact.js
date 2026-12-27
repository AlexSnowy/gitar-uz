(()=>{
 const form=document.querySelector('#callback form');
 const bar=document.querySelector('.contact-bar');
 const lang=document.documentElement.lang;
 const t=(ru,uz,en)=>lang==='uz'?uz:lang==='en'?en:ru;
 const event=(name)=>window.gitarEvent?.(name,{product:'lesson',placement:'callback',language:lang});
 if(bar){
   const anchor=document.querySelector('[data-contact-top]')||document.querySelector('header,main');
   const update=()=>bar.hidden=!anchor||anchor.getBoundingClientRect().bottom>0||
     document.activeElement?.matches('input,textarea,select')||!!document.querySelector('dialog[open]');
   for(const key of ['scroll','resize','focusin','focusout','pageshow']) window.addEventListener(key,()=>requestAnimationFrame(update),{passive:true});
   update();
 }
 if(!form)return;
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
