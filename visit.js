(() => {
  const params = new URLSearchParams(location.search);
  const tag = key => (params.get(key)||'').replace(/[^a-z0-9_.-]/gi,'').slice(0,48);
  const key = 'gitar.first.v1';
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch {}
  const external = host && host !== location.hostname;
  const source = tag('utm_source') || (params.has('gclid') ? 'google_ads' : params.has('yclid') ? 'yandex_ads' : external ? host : 'direct');
  const visit = {source:[source,tag('utm_medium'),tag('utm_campaign')].filter(Boolean).join('/'),landing:location.pathname,at:Date.now()};
  let first=visit;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved && typeof saved.source==='string' && typeof saved.landing==='string' && saved.at>Date.now()-30*86400000) first=saved;
    else localStorage.setItem(key,JSON.stringify(first));
  } catch {}
  window.gitarFirst=first;
  document.querySelectorAll?.('input,textarea,select').forEach(field=>{
    field.classList.add('ym-disable-keys','ym-hide-content');
  });
  // Public pages only. Keep the initial URL free of form data and arbitrary query parameters.
  const setupAnalytics = (measurementId,counterId,replay) => {
    if(location.hostname !== 'gitar.uz' || location.pathname.startsWith('/crm') || window.gitarCountersLoaded) return;
    window.gitarCountersLoaded = true;
    const load = src => {
      const script=document.createElement('script');
      script.async=true;
      script.src=src;
      document.head.append(script);
    };
    const page=new URL(location.origin+location.pathname);
    for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){
      if(tag(key))page.searchParams.set(key,tag(key));
    }
    const ref=host ? new URL(document.referrer).origin+'/' : '';
    if(/^G-[A-Z0-9]+$/.test(measurementId)){
      window.dataLayer=window.dataLayer||[];
      window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
      window.gtag('js',new Date());
      window.gtag('config',measurementId,{
        page_location:page.href,page_referrer:ref,
        allow_google_signals:false,allow_ad_personalization_signals:false
      });
      load('https://www.googletagmanager.com/gtag/js?id='+measurementId);
    }
    if(Number.isSafeInteger(counterId)&&counterId>0){
      window.YM_ID=counterId;
      window.ym=window.ym||function(){(window.ym.a=window.ym.a||[]).push(arguments)};
      window.ym.l=Date.now();
      window.ym(counterId,'init',{ssr:true,webvisor:replay,clickmap:true,trackLinks:false,accurateTrackBounce:true,referrer:ref,url:page.href});
      load('https://mc.yandex.ru/metrika/tag.js?id='+counterId);
    }
  };

  setupAnalytics('G-BRMFBPVWKV',115578587,true);
  window.gitarEvent = name => {
    if(!/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    try { window.gtag?.('event',name); } catch {}
    try { if(window.YM_ID) window.ym?.(window.YM_ID,'reachGoal',name); } catch {}
  };
  document.getElementById?.('leadForm')?.addEventListener('focusin',()=>{
    window.gitarEvent('lead_form_start');
  },{once:true});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a) return;
    if(a.protocol==='tel:') window.gitarEvent('phone_click');
    else if(a.hostname==='t.me') window.gitarEvent('telegram_click');
    else if(a.hash==='#signup') window.gitarEvent('booking_click');
    else if(a.href.includes('/maps/')) window.gitarEvent('map_click');
  },true);
})();
