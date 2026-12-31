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
  const campaignKey='gitar.campaign.v1';
  let campaign;
  const tagged=tag('utm_source')||params.has('gclid')||params.has('yclid');
  if(tagged) campaign={...visit,content:tag('utm_content')};
  try {
    if(tagged) localStorage.setItem(campaignKey,JSON.stringify(campaign));
    else {
      const prev=JSON.parse(localStorage.getItem(campaignKey));
      if(prev?.at>Date.now()-30*86400000 && typeof prev.source==='string' && typeof prev.landing==='string') campaign=prev;
    }
  } catch {}
  window.gitarAttribution=()=>{
    const last=campaign||first;
    return {ref:first.source,firstLanding:first.landing,source:last.source,landing:last.landing,
      content:last.content||'',page:location.origin+location.pathname,lang:document.documentElement?.lang||'ru'};
  };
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
  window.gitarEvent = (name,detail={}) => {
    if(!/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    try { window.gtag?.('event',name,detail); } catch {}
    try { if(window.YM_ID) window.ym?.(window.YM_ID,'reachGoal',name,detail); } catch {}
  };
  const quiz=document.getElementById?.('leadForm');
  let started=false;
  quiz?.addEventListener('input',({target})=>{
    if(started||!['name','phone'].includes(target.name)||!target.value.trim()||target.value.trim()==='+998')return;
    started=true;
    window.gitarEvent('lead_form_start',{placement:'quiz'});
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a) return;
    const product=a.closest?.('#gift,[data-gift]')||/sertifikat|sovga-sertifikati/.test(location.pathname)?'certificate':location.pathname.includes('/podarki/')?'instrument':'lesson';
    const placement=a.closest?.('.contact-bar,.sticky')?'sticky':a.closest?.('header,.hero,nav')?'hero':a.closest?.('footer')?'footer':'body';
    const detail={product,placement,language:document.documentElement?.lang||'ru'};
    const item=a.closest?.('[id^="p"]')?.id;
    if(product==='instrument'&&/^p\d+$/.test(item))detail.model_id=item;
    if(product==='certificate'){
      const qty=document.querySelector?.('.gopt.on')?.dataset.cert?.match(/\b(1|10|30)\b/)?.[1];
      if(qty)detail.lessons=qty;
    }
    if(a.protocol==='tel:') window.gitarEvent('phone_click',detail);
    else if(a.hostname==='t.me') window.gitarEvent('telegram_click',detail);
    else if(a.hash==='#signup'||a.hash==='#callback') window.gitarEvent('booking_click',detail);
    else if(a.href.includes('/maps/')) window.gitarEvent('map_click');
  },true);
})();
