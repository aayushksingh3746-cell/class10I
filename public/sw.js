// Only serve a static school page offline. Never cache member data or the API.
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate')return
 event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Last Bell</title><body style="background:#faf8f1;color:#183630;margin:12%;font:21px/1.6 Georgia"><small>APS LUCKNOW · X–I · 2026–27</small><h1>Second floor, last corner.</h1><p>44 students, nine teachers and one question. Sir, games le chaliye na?</p><p>You’re offline. Reconnect to open your yearbook. If you scanned a pass, scan it again once online.</p><a href="/">Try again</a>',{headers:{'Content-Type':'text/html;charset=UTF-8'}})))
})
