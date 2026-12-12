(function(){
  const CONSENT_KEY="site_cookie_consent_v1";
  const readConsent=()=>{try{const m=document.cookie.match(/(?:^|; )site_cookie_consent_v1=([^;]+)/);if(m)return JSON.parse(decodeURIComponent(m[1]));const v=localStorage.getItem(CONSENT_KEY);return v?JSON.parse(v):null;}catch(e){return null;}};
  const saveConsent=value=>{const packed=encodeURIComponent(JSON.stringify({...value,updatedAt:new Date().toISOString()}));try{document.cookie="site_cookie_consent_v1="+packed+"; Max-Age="+(180*24*60*60)+"; Path=/; SameSite=Lax; Secure";}catch(e){}try{localStorage.setItem(CONSENT_KEY,packed);}catch(e){}};
  const ui=`
    <section id="site-cookie-banner" role="dialog" aria-label="Cookie preferences" aria-live="polite">
      <h2>We use cookies</h2>
      <p>We use essential storage to make this website work and, only with your permission, optional analytics or marketing cookies. You can change your choice at any time.</p>
      <div class="site-cookie-actions">
        <button type="button" class="site-cookie-accept" id="site-cookie-accept">Accept all</button>
        <button type="button" class="site-cookie-reject" id="site-cookie-reject">Reject optional</button>
        <button type="button" id="site-cookie-customise">Cookie settings</button>
      </div>
    </section>
    <button type="button" id="site-cookie-settings">Cookie settings</button>
    <div id="site-cookie-modal" hidden>
      <div class="site-cookie-panel" role="dialog" aria-modal="true" aria-labelledby="site-cookie-title">
        <h2 id="site-cookie-title">Cookie settings</h2>
        <p>Choose which optional cookies this website may use. Essential storage is always active for core site functions and remembering your choice.</p>
        <div class="site-cookie-option"><span><b>Essential</b><small>Required for security and core site features.</small></span><input type="checkbox" checked disabled aria-label="Essential cookies always active"></div>
        <label class="site-cookie-option"><span><b>Analytics</b><small>Helps us understand website usage.</small></span><input id="site-cookie-analytics" type="checkbox"></label>
        <label class="site-cookie-option"><span><b>Marketing</b><small>Allows relevant campaign and advertising tools.</small></span><input id="site-cookie-marketing" type="checkbox"></label>
        <div class="site-cookie-modal-actions"><button type="button" id="site-cookie-cancel">Cancel</button><button type="button" class="site-cookie-save" id="site-cookie-save">Save preferences</button></div>
      </div>
    </div>
    <button type="button" id="site-install-app" aria-label="Install this website as an app">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 17v3h14v-3"/></svg>
      <span>Install app</span>
    </button>`;
  document.addEventListener("DOMContentLoaded",()=>{
    document.body.insertAdjacentHTML("beforeend",ui);
    const $=id=>document.getElementById(id);
    const banner=$("site-cookie-banner"),modal=$("site-cookie-modal"),install=$("site-install-app");
    const existing=readConsent();
    if(!existing)banner.classList.add("is-visible");
    const openSettings=()=>{const c=readConsent()||{};$("site-cookie-analytics").checked=!!c.analytics;$("site-cookie-marketing").checked=!!c.marketing;modal.hidden=false;};
    const closeSettings=()=>{modal.hidden=true;};
    const commit=value=>{saveConsent({essential:true,analytics:!!value.analytics,marketing:!!value.marketing});banner.classList.remove("is-visible");closeSettings();};
    $("site-cookie-accept").addEventListener("click",()=>commit({analytics:true,marketing:true}));
    $("site-cookie-reject").addEventListener("click",()=>commit({analytics:false,marketing:false}));
    $("site-cookie-customise").addEventListener("click",openSettings);
    $("site-cookie-settings").addEventListener("click",openSettings);
    $("site-cookie-cancel").addEventListener("click",closeSettings);
    $("site-cookie-save").addEventListener("click",()=>commit({analytics:$("site-cookie-analytics").checked,marketing:$("site-cookie-marketing").checked}));
    modal.addEventListener("click",e=>{if(e.target===modal)closeSettings();});
    let installPrompt=null;
    const isStandalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
    if(isStandalone())install.hidden=true;
    window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;install.hidden=false;});
    window.addEventListener("appinstalled",()=>{install.hidden=true;installPrompt=null;});
    install.addEventListener("click",async()=>{
      if(isStandalone()){install.hidden=true;return;}
      if(installPrompt){installPrompt.prompt();try{await installPrompt.userChoice;}catch(e){}installPrompt=null;return;}
      const ua=navigator.userAgent||"";
      if(/iphone|ipad|ipod/i.test(ua)){
        alert("To install this website on your iPhone or iPad: tap the Share button in Safari, then choose 'Add to Home Screen'.");
      }else{
        alert("To install this website: open your browser menu (⋮ or the share icon) and choose 'Install app' or 'Add to Home screen'. If the option is missing, check that you are using HTTPS and a supported browser.");
      }
    });
    const refresh=document.createElement("button");
    refresh.type="button";refresh.id="site-refresh-button";refresh.textContent="Refresh";
    refresh.setAttribute("aria-label","Refresh this page");refresh.title="Refresh this page";refresh.hidden=true;
    const refreshStyle=document.createElement("style");
    refreshStyle.textContent="#site-refresh-button{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100002;border:0;border-radius:999px;padding:13px 30px;background:#174ea6;color:#fff;box-shadow:0 14px 42px #07162d45;font:inherit;font-size:14px;font-weight:800;cursor:pointer}#site-refresh-button[hidden]{display:none!important}#site-refresh-button:disabled{opacity:.65;cursor:wait}@media(max-width:600px){#site-refresh-button{max-width:calc(100vw - 32px)}}";
    document.head.appendChild(refreshStyle);document.body.appendChild(refresh);
    if("serviceWorker" in navigator && location.protocol==="https:"){
      let waitingWorker=null,reloadAfterUpdate=false;
      const reveal=worker=>{waitingWorker=worker||null;refresh.hidden=false;};
      refresh.addEventListener("click",()=>{refresh.disabled=true;reloadAfterUpdate=true;if(waitingWorker)waitingWorker.postMessage({type:"SKIP_WAITING"});else window.location.reload();});
      navigator.serviceWorker.register("./sw.js",{scope:"./"}).then(reg=>{
        const check=()=>{if(reg.waiting)reveal(reg.waiting);};
        check();
        reg.addEventListener("updatefound",()=>{const worker=reg.installing;if(worker)worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)check();});});
        const checkForUpdates=()=>{if(document.visibilityState==="visible")reg.update().then(check).catch(()=>{});};
        checkForUpdates();window.setInterval(checkForUpdates,300000);
        document.addEventListener("visibilitychange",checkForUpdates);
      }).catch(()=>{});
      navigator.serviceWorker.addEventListener("controllerchange",()=>{if(reloadAfterUpdate)window.location.reload();});
    }
  });
})();