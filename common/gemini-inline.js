/* Layout extension for the existing Gemini guest; no session or native API bridge. */
(() => {
  'use strict';
  const VERSION='1.2.9';
  const i18n=globalThis.__AGPAI18n;
  const externalURL=globalThis.__AGPA_EXTERNAL_URL__;delete globalThis.__AGPA_EXTERNAL_URL__;
  const icon=globalThis.__AGPA_INLINE_ICON__;
  delete globalThis.__AGPA_INLINE_ICON__;
  if(globalThis.__AGGeminiInline?.version===VERSION)return;
  globalThis.__AGGeminiInline?.destroy();
  if(!icon||!globalThis.__AGGeminiSwitch)return;
  const createTools=globalThis.__AGPACreateGeminiTools;delete globalThis.__AGPACreateGeminiTools;
  const WORLD=6731;
  const shortcutFactory=globalThis.__AGPACreateShortcutRules;
  let toggleShortcut=globalThis.__AGPA_TOGGLE_SHORTCUT__;
  const signal='agpa-return-antigravity:'+crypto.randomUUID();
  let destroyed=false,tracked=null,installed=false,busy=false,rerun=false;
  const unbind=[];
  const css=document.createElement('style');css.id='agpa-gemini-inline-styles';
  css.textContent=`
    .agpa-gemini {inset:0!important;height:100vh!important}
    .agpa-gemini-bar {display:none!important}
    .agpa-gemini-window-chrome {display:flex;order:-2;flex:none;justify-content:flex-end;height:46px;background:var(--background,#111);-webkit-app-region:drag}
    .agpa-gemini-window-controls {position:static!important;z-index:auto!important}
    .agpa-gemini-fallback {position:absolute;top:calc(var(--agpa-window-chrome-height,0px) + 12px);right:16px;z-index:10}
    .agpa-gemini-fallback[hidden],
    .agpa-gemini:has([data-agpa-gemini-view]:not([data-agpa-view-shown])) > .agpa-gemini-fallback {display:none!important}
  `;
  document.head.append(css);
  const fallback=document.createElement('button');
  fallback.type='button';fallback.className='agpa-app-switch agpa-gemini-fallback';
  i18n.set(fallback,'Return to Antigravity',{},'aria-label');i18n.set(fallback,'Return to Antigravity',{},'title');
  const image=document.createElement('img');image.src=icon;image.alt='';image.width=20;image.height=20;
  const label=document.createElement('span');label.textContent='Antigravity';fallback.append(image,label);
  function returnToApp(){document.querySelector('[data-agpa-return-antigravity]')?.click();}
  fallback.addEventListener('click',returnToApp);
  // The modal makes the original titlebar inert. Mirror only its window
  // controls, forwarding to their existing handlers. Leave React-owned nodes
  // in place so maximize updates and native rerenders remain safe.
  const windowChrome=document.createElement('div');
  windowChrome.className='agpa-gemini-window-chrome';
  windowChrome.setAttribute('data-agpa-gemini-window-chrome','');
  let nativeControls=null,nativeControlsObserver=null;
  const windowActions=['minimize','maximize','close'];
  function paintWindowControls(){
    const focused=windowChrome.contains(document.activeElement)?document.activeElement?.dataset.agpaWindowAction:null;
    const mirror=nativeControls.cloneNode(true);
    mirror.classList.add('agpa-gemini-window-controls');
    for(const node of [mirror,...mirror.querySelectorAll('*')]){
      const action=windowActions.find(value=>node.getAttribute('data-testid')==='window-control-'+value);
      if(action)node.dataset.agpaWindowAction=action;
      node.removeAttribute('id');node.removeAttribute('data-testid');node.removeAttribute('data-window-controls');
    }
    windowChrome.replaceChildren(mirror);
    if(focused)windowChrome.querySelector('[data-agpa-window-action="'+focused+'"]')?.focus();
  }
  windowChrome.addEventListener('click',event=>{
    const action=event.target.closest('[data-agpa-window-action]')?.dataset.agpaWindowAction;
    if(!windowActions.includes(action))return;
    event.preventDefault();event.stopPropagation();
    nativeControls?.querySelector('[data-testid="window-control-'+action+'"]')?.click();
  });
  function syncWindowControls(dialog){
    const next=document.querySelector('[data-testid="custom-window-controls"]');
    if(next!==nativeControls){
      nativeControlsObserver?.disconnect();nativeControls=next;
      if(next){
        paintWindowControls();
        nativeControlsObserver=new MutationObserver(paintWindowControls);
        nativeControlsObserver.observe(next,{subtree:true,childList:true,attributes:true,characterData:true});
      }
    }
    if(next){
      if(windowChrome.parentElement!==dialog)dialog.prepend(windowChrome);
      if(dialog.style.getPropertyValue('--agpa-window-chrome-height')!=='46px')dialog.style.setProperty('--agpa-window-chrome-height','46px');
    }else{
      windowChrome.remove();dialog.style.removeProperty('--agpa-window-chrome-height');
    }
  }
  function installInGuest(settings,createRules,validateExternal){
    if(location.origin!=='https://gemini.google.com')return {installed:false};
    const rules=createRules();
    const VERSION='1.2.5';
    const old=globalThis.__agpaInlineReturn;
    if(old?.version===VERSION){old.configure(settings);return old.status();}
    old?.destroy();
    let current=settings,stopped=false,queued=false;
    const style=document.createElement('style');style.id='agpa-inline-return-styles';
    style.textContent=`
      #agpa-inline-return {display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0;height:32px;padding:0 12px;margin-inline-end:8px;border:1px solid transparent;border-radius:999px;background:var(--gem-sys-color--surface-container,#242424);color:var(--gem-sys-color--on-surface,#e9eef6);font:500 13px/1.2 'Google Sans',system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-sizing:border-box}
      #agpa-inline-return:hover {filter:brightness(1.2);border-color:var(--gem-sys-color--outline-variant,#45474a)}
      #agpa-inline-return:focus-visible {outline:2px solid #8ab4f8;outline-offset:2px}
      #agpa-inline-return img {width:20px;height:20px;object-fit:contain;pointer-events:none}
      #agpa-inline-return[data-floating] {position:fixed;top:16px;right:16px;z-index:2147483000;margin:0}
      @media(max-width:500px){#agpa-inline-return{padding:0 9px;gap:4px}#agpa-inline-return>span{display:none}}
    `;
    document.head.append(style);
    const button=document.createElement('button');button.id='agpa-inline-return';button.type='button';
    button.setAttribute('aria-label',current.returnLabel);button.title=current.returnLabel;
    const image=document.createElement('img');image.src=current.icon;image.alt='';image.width=20;image.height=20;
    const label=document.createElement('span');label.textContent='Antigravity';button.append(image,label);
    const pending = [];
    function notify(url,tool) {
      // The native browser forwards only warning/error events. Send a wakeup
      // without a URL and keep the action in this isolated world until read.
      if (current.nativeView) {
        if(pending.length>=8) pending.shift();
        pending.push(tool ? {tool} : url ? {url} : {back:true});
        console.warn(current.signal);
      } else console.info(current.signal+(tool?':tool:'+tool:url?':external:'+JSON.stringify(url):''));
    }
    const activate=e=>{e.preventDefault();e.stopImmediatePropagation();notify();};
    const shortcut=e=>{
      if(current.toggleShortcut&&rules.matches(e,current.toggleShortcut))return activate(e);
      if(!e.isTrusted||e.isComposing||e.repeat||e.shiftKey||e.getModifierState?.('AltGraph'))return;
      if(!e.altKey&&e.ctrlKey!==e.metaKey&&['f','j'].includes(e.key.toLowerCase())){
        e.preventDefault();e.stopImmediatePropagation();
        return notify(null,e.key.toLowerCase()==='f'?'find':'downloads');
      }
      if(!current.nativeView)return;
      // Keep navigation local to the Gemini tab, even when the host has its own history.
      if(e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();e.stopImmediatePropagation();
        history.go(e.key==='ArrowLeft'?-1:1);
      }else if(!e.altKey&&((e.key==='F5'&&!e.ctrlKey&&!e.metaKey)||
            (e.key?.toLowerCase()==='r'&&e.ctrlKey!==e.metaKey))){
        e.preventDefault();e.stopImmediatePropagation();
        location.reload();
      }
    };
    window.addEventListener('keydown',shortcut,true);
    button.addEventListener('click',activate);
    function externalLink(event){
      if(!event.isTrusted||!([0,1].includes(event.button))||typeof validateExternal!=='function')return;
      const link=event.composedPath().find(node=>node?.tagName==='A'&&node.href);
      // Leave explicit downloads (including authenticated attachment redirects)
      // with the guest's own session and native download policy.
      if(!link||link.hasAttribute('download'))return;
      const url=validateExternal(link.href);if(!url)return;
      const parsed=new URL(url);
      // Sign-in redirects need the embedded session; other outbound links use
      // the system browser. Button-driven window.open is handled by the daemon.
      if(link.target!=='_blank'&&['https://accounts.google.com','https://consent.google.com'].includes(parsed.origin))return;
      event.preventDefault();event.stopImmediatePropagation();
      notify(url);
    }
    document.addEventListener('click',externalLink,true);document.addEventListener('auxclick',externalLink,true);
    function anchor(){
      // The conversation header swaps Temporary Chat for Share as a chat opens.
      const header=document.querySelector('.top-bar-actions');
      const share=header?.querySelector('.persistent-share-button')
        || header?.querySelector('button[aria-label="Share conversation"]');
      if(share?.getClientRects().length)return share.closest('gem-button')||share;
      const element=document.querySelector('temp-chat-button');
      if(element)return element;
      const b=[...document.querySelectorAll('button[aria-label]')].find(n=>/temporary chat|chat temporane/i.test(n.getAttribute('aria-label')||''));
      if(b)return b.closest('gem-icon-button')||b;
      // Signed-out Gemini has links, Get App and Sign in instead of temporary chat.
      // Join that flex row so native actions retain their own layout space.
      const signedOut=document.querySelector('.signed-out-buttons');
      return signedOut?.querySelector(':scope > gem-button')||signedOut?.lastElementChild;

    }
    let headerRoot=null;
    function place(){
      if(stopped)return;
      const target=anchor();
      headerRoot=target?.closest?.('.top-bar-actions,.signed-out-buttons')||target?.parentElement;
      if(target?.parentElement){
        if(button.parentElement!==target.parentElement||button.nextElementSibling!==target)target.before(button);
        if(button.hasAttribute('data-floating'))button.removeAttribute('data-floating');
        button.style.top='';
      }else{
        if(button.parentElement!==document.body)document.body.append(button);
        if(!button.hasAttribute('data-floating'))button.setAttribute('data-floating','');
        let top=16;
        for(const header of document.querySelectorAll('header,[role=banner],.top-bar,.buttons-container')){
          const r=header.getBoundingClientRect();
          if(r.width&&r.height&&r.top>=0&&r.bottom<180)top=Math.max(top,r.bottom+8);
        }
        button.style.top=top+'px';
      }
    }
    window.addEventListener('resize',place);
    const observer=new MutationObserver(records=>{
      if(queued||stopped)return;
      // Streaming response nodes cannot affect an intact header.
      if(button.isConnected&&headerRoot?.isConnected&&!records.some(r=>headerRoot.contains(r.target)))return;
      queued=true;queueMicrotask(()=>{queued=false;place();});
    });
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','hidden']});
    globalThis.__agpaInlineReturn={
      version:VERSION,
      takeAction(){return pending.shift();},
      configure(next){current=next;if(!style.isConnected)document.head.append(style);if(image.src!==next.icon)image.src=next.icon;if(button.getAttribute('aria-label')!==next.returnLabel)button.setAttribute('aria-label',next.returnLabel);if(button.title!==next.returnLabel)button.title=next.returnLabel;place();},
      status(){return{installed:button.isConnected,anchored:!button.hasAttribute('data-floating'),label:button.textContent};},
      destroy(){stopped=true;observer.disconnect();window.removeEventListener('resize',place);document.removeEventListener('click',externalLink,true);document.removeEventListener('auxclick',externalLink,true);button.removeEventListener('click',activate);window.removeEventListener('keydown',shortcut,true);button.remove();style.remove();delete globalThis.__agpaInlineReturn;}
    };
    place();return globalThis.__agpaInlineReturn.status();
  }
  async function isolated(code){
    if(!tracked)return null;
    return globalThis.electronNative.executeJavaScriptInIsolatedWorld(tracked.getWebContentsId(),WORLD,code);
  }
  async function inject(){
    if(destroyed||!tracked)return;
    if(busy){rerun=true;return;}busy=true;
    try{
      const url=new URL(tracked.getURL());
      if(url.origin!=='https://gemini.google.com'){installed=false;fallback.hidden=false;return;}
      const result=await isolated(`(${installInGuest.toString()})(${JSON.stringify({icon,signal,nativeView:tracked.hasAttribute('data-agpa-gemini-view'),returnLabel:i18n.t('Return to Antigravity'),toggleShortcut})},${shortcutFactory.toString()},${externalURL.toString()})`);
      installed=!!result?.installed;fallback.hidden=installed;
    }catch{installed=false;fallback.hidden=false;}
    finally{busy=false;if(rerun&&!destroyed){rerun=false;queueMicrotask(inject);}}
  }
  function track(){
    if(destroyed)return;
    const dialog=document.querySelector('[data-agpa-gemini]');
    const guest=dialog?.querySelector('webview,[data-agpa-gemini-view]');
    if(!dialog||!guest){
      if(tracked){
        for(const remove of unbind)remove();
        unbind.length=0;tracked=null;installed=false;
        nativeControlsObserver?.disconnect();nativeControls=null;
        windowChrome.parentElement?.style.removeProperty('--agpa-window-chrome-height');
        windowChrome.remove();fallback.remove();
      }
      return;
    }
    syncWindowControls(dialog);
    if(fallback.parentElement!==dialog)dialog.append(fallback);
    if(tracked===guest)return;
    for(const remove of unbind)remove();unbind.length=0;
    tracked=guest;installed=false;fallback.hidden=false;
    const tools=createTools?.(guest,dialog,i18n);
    if(tools)unbind.push(()=>tools.destroy());
    const listen=(type,fn)=>{guest.addEventListener(type,fn);unbind.push(()=>guest.removeEventListener(type,fn));};
    listen('dom-ready',inject);listen('did-navigate',inject);listen('did-navigate-in-page',inject);
    listen('console-message',event=>{
      if(guest.hasAttribute('data-agpa-gemini-view')){
        if(event.message!==signal || !dialog.open)return;
        isolated("location.origin==='https://gemini.google.com' && globalThis.__agpaInlineReturn?.takeAction()").then(action=>{
          if(destroyed||tracked!==guest||!dialog.open||!action)return;
          if(action.tool)return tools?.open(action.tool);
          if(action.back)return returnToApp();
          const url=externalURL(action.url);
          if(url)return globalThis.electronNative?.openExternal(url);
        }).catch(()=>{});
        return;
      }
      if(event.message.startsWith(signal+':tool:'))return tools?.open(event.message.slice(signal.length+6));
      if(event.message===signal){returnToApp();return;}
      if(!event.message.startsWith(signal+':external:'))return;
      try{if(new URL(guest.getURL()).origin!=='https://gemini.google.com')return;
        const url=externalURL(JSON.parse(event.message.slice((signal+':external:').length)));
        if(url)Promise.resolve(globalThis.electronNative?.openExternal(url)).catch(()=>{});
      }catch{}
    });
    inject();
  }
  const observer=new MutationObserver(records=>{
    if(globalThis.__AGPAAffectsRegion?.(records,'[data-agpa-gemini],webview,[data-testid=custom-window-controls]')!==false)track();
  });observer.observe(document.body,{subtree:true,childList:true});
  const untranslate=i18n.subscribe(inject);
  const api=globalThis.__AGGeminiInline={
    version:VERSION,
    async setShortcut(value){if(toggleShortcut===value)return;toggleShortcut=value;await inject();},
    async reapply(){if(!css.isConnected)document.head.append(css);track();await inject();},
    status(){return{version:VERSION,toolbarRemoved:!!css.isConnected,guestButtonInstalled:installed,guestTracked:!!tracked};},
    async destroy(){destroyed=true;untranslate();observer.disconnect();nativeControlsObserver?.disconnect();windowChrome.parentElement?.style.removeProperty('--agpa-window-chrome-height');windowChrome.remove();for(const remove of unbind)remove();try{await isolated('globalThis.__agpaInlineReturn?.destroy()');}catch{}fallback.removeEventListener('click',returnToApp);fallback.remove();css.remove();if(globalThis.__AGGeminiInline===api)delete globalThis.__AGGeminiInline;}
  };
  track();
})();
