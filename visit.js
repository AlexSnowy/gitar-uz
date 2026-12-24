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
  window.gitarEvent = name => {
    if(!/^[a-z][a-z0-9_]{0,39}$/.test(name)) return;
    try { window.gtag?.('event',name); } catch {}
    try { if(window.YM_ID) window.ym?.(window.YM_ID,'reachGoal',name); } catch {}
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a) return;
    if(a.protocol==='tel:') window.gitarEvent('phone_click');
    else if(a.hostname==='t.me') window.gitarEvent('telegram_click');
    else if(a.hash==='#signup') window.gitarEvent('booking_click');
    else if(a.href.includes('/maps/')) window.gitarEvent('map_click');
  },true);
})();
