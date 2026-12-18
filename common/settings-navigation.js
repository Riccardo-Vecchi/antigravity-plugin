/* Small, reversible additions to the native Settings navigation. */
(() => {
 'use strict';
 const VERSION = '1.3.8';
 if (globalThis.__AGSettingsNavigation?.version === VERSION) return;
 globalThis.__AGSettingsNavigation?.destroy();
 const i18n = globalThis.__AGPAI18n;
 let projectStyles = globalThis.__AGPA_SETTINGS_PROJECT_STYLES__ || {projects:{}};
 delete globalThis.__AGPA_SETTINGS_PROJECT_STYLES__;
 const NS = 'http://www.w3.org/2000/svg';
 const paths = {
  folder: 'M3 6h7l2 3h9v11H3z',
  computer: 'm4 3 6.5 18 3.2-7.3L21 10.5Z',
  browser: 'M3 4h18v16H3zM3 9h18M6 6.5h.01M9 6.5h.01M12 6.5h.01',
  chevron: 'm9 5 7 7-7 7',
 };
 function icon(name) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [key, value] of Object.entries({width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', 'data-agpa-settings-icon': ''})) svg.setAttribute(key, value);
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', paths[name] || paths.folder); svg.append(p); return svg;
 }
 const pages = new Map(), navigations = new Map();
 const definitions = [['computer','Computer use','computer'],['browser','External browser','browser']];
 let active = false, host, dialog, nativeFrame, projectButton, scheduled = false, stopped = false;
 let browserSection, browserVisible = false;
 function browserIsVisible() { return !!browserSection?.isConnected && !active && browserSection.checkVisibility(); }
 function notifyPage() {
  browserVisible = browserIsVisible();
  window.dispatchEvent(new CustomEvent('agpa:settings-page', {detail:{computerUse: active === 'computer', page: active || (browserVisible && 'browser')}}));
 }
 function mountBrowserSection(container) {
  if (!container) {browserSection?.remove();browserSection=null;return;}
  if (browserSection?.parentElement === container) return;
  browserSection?.remove();
  browserSection=document.createElement('section');
  browserSection.dataset.agpaExternalBrowser='';
  browserSection.setAttribute('aria-labelledby','agpa-external-browser-heading');
  const title=document.createElement('h3');title.id='agpa-external-browser-heading';i18n.set(title,'External browser');
  browserSection.append(title);container.append(browserSection);
 }
 let collapsed = false;
 try {collapsed = localStorage.getItem('agpa.settings.projectsCollapsed') === 'true';} catch {}
 const style = document.createElement('style'); style.id = 'agpa-settings-navigation-styles';
 style.textContent = `
  [data-agpa-settings-icon]{flex-shrink:0;opacity:.85;margin-right:3px}
  [data-agpa-native-settings-hidden]{display:none!important}
  [data-agpa-project-nav-native]{display:none!important}
  [data-agpa-project-folder-native]{display:none!important}
  [data-agpa-external-browser]{border-top:1px solid var(--border,#38383c);padding-top:18px;margin-top:4px}
  [data-agpa-external-browser]>h3{font:inherit;font-weight:600;margin:0 0 12px}
  [data-agpa-cu-nav-wrapper][hidden]{display:none!important}
  .agpa-settings-page{position:absolute;inset:0;overflow:auto;background:var(--background,#111);z-index:2}
  .agpa-settings-page[hidden]{display:none}
  .agpa-settings-page-inner{max-width:672px;margin:auto;padding:24px;display:flex;flex-direction:column;gap:18px}
  .agpa-settings-page-title{display:flex;align-items:center;justify-content:space-between;gap:16px}
  .agpa-settings-page-title h2{font-size:20px;font-weight:500;margin:0;display:flex;align-items:center;gap:10px}
  .agpa-settings-close{border:0;background:none;color:inherit;font-size:22px;cursor:pointer;padding:0 5px}
  [data-agpa-plugin-nav]{color:var(--secondary-foreground,#9d9d9d)}
  [data-agpa-plugin-nav][aria-current=page]{background:var(--sidebar-secondary,#333);color:var(--foreground,#ccc)}
  [data-agpa-plugin-nav][aria-current=page]>span{color:var(--foreground,#ccc)}
  [data-agpa-plugin-nav]:hover>span,[data-agpa-projects-toggle]:hover{color:var(--foreground,#ccc)}
  [data-agpa-cu-active] [data-testid^=settings-nav-item-].bg-sidebar-secondary{background:transparent;color:var(--secondary-foreground,#aaa)}
  [data-agpa-cu-active] [data-testid^=settings-nav-item-].bg-sidebar-secondary>span{color:var(--secondary-foreground,#aaa)}
  [data-agpa-projects-heading]{display:none}
  [data-agpa-projects-toggle]{display:flex;align-items:center;gap:5px;width:100%;border:0;padding:0;background:none;color:var(--secondary-foreground,#9d9d9d);font:inherit;font-size:14px;line-height:20px;cursor:pointer;text-align:left}
  [data-agpa-projects-toggle] svg:last-child{margin-left:auto;transition:transform .15s}
  [data-agpa-projects-toggle][aria-expanded=true] svg:last-child{transform:rotate(90deg)}
  [data-agpa-projects-group][data-collapsed=true]{display:none!important}
 `;
 document.head.append(style);
 function setActive(value) {
  const key = value === true ? 'computer' : value;
  if(key==='browser' && browserSection?.isConnected){dialog.querySelector('[data-testid=settings-nav-item-Browser]')?.click();return;}
  active = pages.get(key)?.isConnected ? key : false;
  for (const [id,page] of pages) page.hidden = active !== id;
  if (nativeFrame) nativeFrame.toggleAttribute('data-agpa-native-settings-hidden', !!active);
  dialog?.toggleAttribute('data-agpa-cu-active', !!active);
  for (const [id,nav] of navigations) nav.setAttribute('aria-current', active === id ? 'page' : 'false');
  notifyPage();
 }
 function projectVisual(project,appearance,signature) {
  const visual = document.createElement('span'); visual.setAttribute('data-agpa-settings-icon', '');visual.setAttribute('aria-hidden', 'true');visual.setAttribute('data-project-style', signature);
  Object.assign(visual.style, {display:'inline-flex',alignItems:'center',justifyContent:'center',width:'16px',height:'16px',fontSize:'16px',lineHeight:'1',color:appearance?.color || 'inherit'});
  if (appearance?.kind === 'emoji') visual.textContent = appearance.emoji;
  else visual.append(globalThis.__AGProjectPresentation?.svg(appearance?.icon || (project?.remote ? 'cloud' : 'folder'),16) || icon('folder'));
  globalThis.__AGProjectPresentation?.remoteBadge(visual,!!appearance&&project?.remote);
  return visual;
 }
 function applyProjectVisual(host, native, project, appearance, nativeAttr, iconAttr, append) {
  const showCustom = !!(appearance || project?.remote || !native);
  const previous = host.querySelector(`[${iconAttr}]`);
  if (!showCustom) {
   previous?.remove();
   native.removeAttribute(nativeAttr);
   return;
  }
  native?.setAttribute(nativeAttr, '');
  const signature = JSON.stringify([project?.id, project?.remote, appearance]);
  if (previous?.getAttribute('data-project-style') === signature) {
   globalThis.__AGProjectPresentation?.remoteBadge(previous, !!appearance && project?.remote);
   return;
  }
  const visual = projectVisual(project, appearance, signature);
  if (iconAttr !== 'data-agpa-settings-icon') visual.setAttribute(iconAttr, '');
  if (previous) previous.replaceWith(visual);
  else if (append) host.append(visual);
  else host.prepend(visual);
 }
 function projectForButton(button) {
  const key = button.dataset.testid.slice('settings-nav-item-'.length);
  const label = button.querySelector(':scope > span:not([data-agpa-settings-icon])')?.textContent?.trim();
  return globalThis.__AGProjectPresentation?.byName(label || key) || null;
 }
 function decorateProjectFolder() {
  const presentation=globalThis.__AGProjectPresentation;
  const heading=[...dialog.querySelectorAll('div.p-6 h2')].find(h=>h.getClientRects().length&&presentation?.byName(h.textContent.trim()));
  const project=heading&&presentation.byName(heading.textContent.trim());
  const appearance=project&&projectStyles.projects?.[project.id];
  const labels=appearance?[...heading.closest('div.p-6').querySelectorAll('span.truncate[data-tooltip-id]')].filter(label=>!label.childElementCount&&label.textContent.trim().replace(/[\\/]$/,'')===project.name):[];
  // A project may contain unrelated folders or duplicate basenames. Only the
  // single folder matching its unambiguous project identity gets that icon.
  const native=labels.length===1&&labels[0].parentElement.parentElement.querySelector(':scope > div.shrink-0 > svg:not([data-agpa-settings-icon])');
  for(const old of dialog.querySelectorAll('[data-agpa-project-folder-native]'))if(old!==native)old.removeAttribute('data-agpa-project-folder-native');
  for(const old of dialog.querySelectorAll('[data-agpa-project-folder-icon]'))if(!native||old.parentElement!==native.parentElement)old.remove();
  if(!native)return;
  applyProjectVisual(native.parentElement, native, project, appearance, 'data-agpa-project-folder-native', 'data-agpa-project-folder-icon', true);
 }
 function apply() {
  if (stopped) return;
  const app = document.querySelector('[data-testid=settings-nav-item-General]');
  const nextDialog = app?.closest('[role=dialog]');
  if (!nextDialog) {if (active || browserVisible) setActive(false); return;}
  dialog = nextDialog;
  for (const button of dialog.querySelectorAll('[data-testid^=settings-nav-item-]')) {
   const project = projectForButton(button);
   if (!project) continue;
   const appearance = projectStyles.projects?.[project.id];
   const native = button.querySelector(':scope > svg:not([data-agpa-settings-icon]),:scope > [data-icon]');
   applyProjectVisual(button, native, project, appearance, 'data-agpa-project-nav-native', 'data-agpa-settings-icon', false);
  }
  decorateProjectFolder();
  const browserNav = dialog.querySelector('[data-testid=settings-nav-item-Browser]');
  const browserLabel = browserNav?.querySelector(':scope > span:not([data-agpa-settings-icon])')?.textContent.trim();
  const browserAnchor = browserNav && (dialog.querySelector('[data-testid=builtin-browser-download-dir-row],[data-testid=clear-browser-history-button]') ||
   [...dialog.querySelectorAll('div.p-6 h2')].find(title => title.textContent.trim() === browserLabel));
  mountBrowserSection(browserAnchor?.closest('div.p-6'));
  let anchor = (browserNav || app).parentElement;
  for (const [key,labelKey,iconKey] of definitions) {
   let navigation = navigations.get(key);
   if (!navigation?.isConnected) {
    const wrapper = document.createElement('div'); wrapper.className = app.parentElement.className; wrapper.dataset.agpaCuNavWrapper = '';
    navigation = document.createElement('button'); navigation.type = 'button'; navigation.className = app.className.replace('bg-sidebar-secondary', 'hover:bg-sidebar-muted'); navigation.dataset.agpaPluginNav = key;
    if(key === 'computer') navigation.dataset.agpaCuNav = '';
    const label = document.createElement('span'); label.className = 'transition-colors select-none truncate flex-1 text-secondary-foreground'; i18n.set(label,labelKey);
    i18n.set(navigation,labelKey,{},'title');navigation.append(icon(iconKey),label);navigation.addEventListener('click',()=>setActive(key));wrapper.append(navigation);anchor.after(wrapper);navigations.set(key,navigation);
   } else if (anchor.nextElementSibling !== navigation.parentElement) {
    anchor.after(navigation.parentElement);
   }
   anchor = navigation.parentElement;
   if (key === 'browser') anchor.hidden = !!browserSection;
  }
  const heading = [...dialog.querySelectorAll('h2')].find(h => h.closest('div.p-6'));
  const frame = heading?.closest('div.p-6')?.closest('div.flex.w-full.h-full.overflow-auto.min-h-0');
  if (frame && (host !== frame.parentElement || !pages.get('computer')?.isConnected)) {
   nativeFrame?.removeAttribute('data-agpa-native-settings-hidden');
   for(const page of pages.values())page.remove();pages.clear();nativeFrame=frame;host=frame.parentElement;
   for(const [key,labelKey,iconKey]of definitions){
    const page=document.createElement('div');page.className='agpa-settings-page';page.hidden=active!==key;page.dataset.agpaPluginPage=key;
    if(key==='computer')page.dataset.agpaComputerPage='';
    const inner=document.createElement('div');inner.className='agpa-settings-page-inner';const header=document.createElement('div');header.className='agpa-settings-page-title';const title=document.createElement('h2'),label=document.createElement('span');i18n.set(label,labelKey);title.append(icon(iconKey),label);header.append(title);inner.append(header);page.append(inner);host.append(page);pages.set(key,page);
   }
   if(active)nativeFrame.setAttribute('data-agpa-native-settings-hidden','');
  }
  if (browserSection && active === 'browser') setActive(false);
  else if (browserIsVisible() !== browserVisible) notifyPage();
  // The project group is bounded by its native heading and next sibling list.
  const projectHeading = [...dialog.querySelectorAll('h2')].find(h => {
   const group = h.parentElement.nextElementSibling;
   return group && [...group.querySelectorAll('[data-testid^=settings-nav-item-]')].some(projectForButton);
  });
  if (projectHeading) {
   const parent = projectHeading.parentElement, group = parent.nextElementSibling;
   projectHeading.setAttribute('data-agpa-projects-heading', ''); group.setAttribute('data-agpa-projects-group', ''); group.setAttribute('data-collapsed', String(collapsed));
   if (!projectButton?.isConnected || projectButton.parentElement !== parent) {
    projectButton?.remove(); projectButton = document.createElement('button'); projectButton.type = 'button'; projectButton.dataset.agpaProjectsToggle = '';
    const label = document.createElement('span'); i18n.set(label, 'Projects'); projectButton.append(icon('folder'), label, icon('chevron'));
    projectButton.addEventListener('click', () => {collapsed = !collapsed; try {localStorage.setItem('agpa.settings.projectsCollapsed', String(collapsed));} catch {} apply();}); parent.append(projectButton);
   }
   group.id ||= 'agpa-settings-project-list';projectButton.setAttribute('aria-controls', group.id);
   projectButton.setAttribute('aria-expanded', String(!collapsed));
  }
 }
 function schedule() {if (scheduled || stopped) return; scheduled = true; queueMicrotask(() => {scheduled = false; apply();});}
 function onClick(event) {if (event.target.closest('[data-testid^=settings-nav-item-]')) setActive(false);}
 document.addEventListener('click', onClick, true);
 window.addEventListener('agpa:project-presentation',schedule);
 const observer = new MutationObserver(records => {
  // Settings also reads the remote/local badge from the native sidebar.
  const watched = '[role=dialog],[data-testid^=settings-nav-item-],[data-agpa-plugin-page]' +
    (dialog?.isConnected ? ',[data-testid=project-header],[data-sidebar-section-drop-id]' : '');
  if (globalThis.__AGPAAffectsRegion?.(records, watched) === false) return;
  if (records.some(r => r.attributeName !== 'style' || (browserSection && r.target.contains(browserSection)))) schedule();
 }); observer.observe(document.body, {subtree: true, childList: true, attributes:true, attributeFilter:['data-project-icon','data-project-label','style']});
 globalThis.__AGSettingsNavigation = {version: VERSION, getPage(key='computer') {if(key==='browser' && browserSection?.isConnected)return browserSection;return pages.get(key)?.isConnected ? pages.get(key).firstElementChild : null;}, isOpen: (key='computer') => active === key || (key==='browser' && browserIsVisible()),
  setProjectStyles(next) {projectStyles = next || {projects:{}};schedule();},
  open(key='computer') {apply(); setActive(key);}, icon,
  destroy() {
   browserSection?.remove();
   browserSection = null;
   setActive(false);
   stopped = true;
   observer.disconnect();
   document.removeEventListener('click', onClick, true);
   window.removeEventListener('agpa:project-presentation', schedule);
   for (const page of pages.values()) page.remove();
   for (const navigation of navigations.values()) navigation.parentElement?.remove();
   projectButton?.remove();
   for (const e of document.querySelectorAll('[data-agpa-project-folder-native]')) e.removeAttribute('data-agpa-project-folder-native');
   for (const e of document.querySelectorAll('[data-agpa-project-nav-native]')) e.removeAttribute('data-agpa-project-nav-native');
   for (const e of document.querySelectorAll('[data-agpa-settings-icon]')) e.remove();
   for (const e of document.querySelectorAll('[data-agpa-projects-heading],[data-agpa-projects-group]')) {
    e.removeAttribute('data-agpa-projects-heading');
    e.removeAttribute('data-agpa-projects-group');
    e.removeAttribute('data-collapsed');
   }
   style.remove();
   delete globalThis.__AGSettingsNavigation;
  },
 };
 schedule();
})();
