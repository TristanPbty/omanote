(() => {
  const buttons = Array.from(document.querySelectorAll('.ws[data-page]'));
  const pages = Array.from(document.querySelectorAll('.page'));
  const windowEl = document.getElementById('window');
  const titleText = document.getElementById('window-title-text');
  const meta = document.getElementById('window-meta');
  const gotoButtons = Array.from(document.querySelectorAll('[data-goto]'));
  const themeSelect = document.getElementById('theme-select');
  const wallpaperImg = document.querySelector('.wallpaper-img');

  const I18N = {
    fr: { 'site.name':'omanote','theme.label':'thème','page.home':'notes','page.desktop':'sommaire','dock.label':'sites','home.ov.title':'Oma<span class="accent">note</span>.','home.ov.text':'Des notes simples, sauvegardées dans ton navigateur.','notes.list':'mes notes','notes.title':'Titre...','notes.body':'Écris ta note...','notes.delete':'Supprimer','notes.new':'Nouvelle note','notes.saved':'Sauvegardé','notes.empty':'Aucune note' },
    en: { 'site.name':'omanote','theme.label':'theme','page.home':'notes','page.desktop':'overview','dock.label':'sites','home.ov.title':'Oma<span class="accent">note</span>.','home.ov.text':'Simple notes, saved in your browser.','notes.list':'my notes','notes.title':'Title...','notes.body':'Write your note...','notes.delete':'Delete','notes.new':'New note','notes.saved':'Saved','notes.empty':'No notes' }
  };
  function detectLang(){ const p=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en']; for(const l of p){ if(String(l).toLowerCase().startsWith('fr')) return 'fr'; } return 'en'; }
  let currentLang=detectLang();
  function t(key){ return (I18N[currentLang]&&I18N[currentLang][key]) || (I18N.en&&I18N.en[key]) || key; }
  function applyI18n(){
    document.documentElement.lang=currentLang;
    document.querySelectorAll('[data-i18n]').forEach(el=>{const v=t(el.getAttribute('data-i18n')); if(v) el.textContent=v;});
    document.querySelectorAll('[data-i18n-html]').forEach(el=>{const v=t(el.getAttribute('data-i18n-html')); if(v) el.innerHTML=v;});
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>{const v=t(el.getAttribute('data-i18n-placeholder')); if(v) el.setAttribute('placeholder',v);});
    document.querySelectorAll('[data-i18n-title]').forEach(el=>{const v=t(el.getAttribute('data-i18n-title')); if(v) el.setAttribute('title',v);});
  }
  const labels={home:()=>t('page.home'),desktop:()=>t('page.desktop')};
  function setActive(pageId, opts={}){ const btn=buttons.find(b=>b.dataset.page===pageId); if(!btn) return; const isDesktop=pageId==='desktop'; const overview=document.getElementById('overview'); buttons.forEach(b=>{const a=b.dataset.page===pageId; b.classList.toggle('active',a); b.setAttribute('aria-current',a?'page':'false');}); windowEl.classList.toggle('hidden-window',isDesktop); if(overview) overview.hidden=!isDesktop; if(isDesktop){ document.title=`${t('site.name')} — ${labels.desktop()}`; if(overview && !opts.silent){ overview.classList.remove('opening'); void overview.offsetWidth; overview.classList.add('opening'); } } else { pages.forEach(p=>{const a=p.id===`page-${pageId}`; p.classList.toggle('active',a); p.hidden=!a;}); const name=labels[pageId]?labels[pageId]():pageId; titleText.textContent=name; meta.textContent=`${btn.dataset.index} / ${buttons.length}`; document.title=`${t('site.name')} — ${name}`; if(!opts.silent){ windowEl.classList.remove('opening'); void windowEl.offsetWidth; windowEl.classList.add('opening'); } } history.replaceState(null,'',`#${pageId}`); }
  buttons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.page)));
  gotoButtons.forEach(btn=>btn.addEventListener('click',()=>setActive(btn.dataset.goto)));
  window.addEventListener('keydown',(e)=>{ if(e.target.closest('input,textarea,select')) return; if(e.key==='1') setActive('home'); if(e.key==='2') setActive('desktop'); });

  // Notes
  const STORE_KEY='omanote-notes';
  const listEl=document.getElementById('notes-list');
  const titleEl=document.getElementById('note-title');
  const bodyEl=document.getElementById('note-body');
  const statusEl=document.getElementById('note-status');
  const newBtn=document.getElementById('note-new');
  const delBtn=document.getElementById('note-delete');
  let notes=[]; let currentId=null; let saveTimer=null;
  function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
  function load(){ try{ notes=JSON.parse(localStorage.getItem(STORE_KEY)||'[]'); }catch(_){ notes=[]; } }
  function persist(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(notes)); }catch(_){} }
  function current(){ return notes.find(n=>n.id===currentId)||null; }
  function renderList(){
    if(!notes.length){ listEl.innerHTML=`<div class="notes-empty">${t('notes.empty')}</div>`; return; }
    listEl.innerHTML = notes.map(n=>{
      const active=n.id===currentId?' active':'';
      const title=(n.title||t('notes.new')).replace(/</g,'&lt;');
      const preview=(n.body||'').slice(0,40).replace(/</g,'&lt;');
      return `<button class="note-item${active}" data-id="${n.id}"><span class="note-item-title">${title}</span><span class="note-item-preview">${preview}</span></button>`;
    }).join('');
    listEl.querySelectorAll('.note-item').forEach(btn=>btn.addEventListener('click',()=>openNote(btn.dataset.id)));
  }
  function openNote(id){
    currentId=id; const n=current(); if(!n) return;
    titleEl.value=n.title; bodyEl.value=n.body; renderList();
  }
  function createNote(){
    const n={id:uid(), title:'', body:'', updated:Date.now()};
    notes.unshift(n); currentId=n.id; persist(); renderList(); openNote(n.id); titleEl.focus();
  }
  function scheduleSave(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{ const n=current(); if(!n) return; n.title=titleEl.value; n.body=bodyEl.value; n.updated=Date.now(); persist(); renderList(); statusEl.textContent=t('notes.saved'); setTimeout(()=>{ if(statusEl.textContent===t('notes.saved')) statusEl.textContent=''; },1000); }, 300);
  }
  function deleteNote(){ if(!currentId) return; notes=notes.filter(n=>n.id!==currentId); persist(); if(notes.length){ openNote(notes[0].id); } else { currentId=null; titleEl.value=''; bodyEl.value=''; renderList(); } }
  newBtn.addEventListener('click', createNote);
  delBtn.addEventListener('click', deleteNote);
  titleEl.addEventListener('input', scheduleSave);
  bodyEl.addEventListener('input', scheduleSave);

  // Themes
  const THEME_KEY='omarchy-site-theme';
  function hexToRgb(hex){ const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex||''); if(!m) return null; return {r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}; }
  function rgba(hex,a){ const c=hexToRgb(hex); if(!c) return `rgba(0,0,0,${a})`; return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`; }
  function applyTheme(theme){ const root=document.documentElement; const isLight=theme.mode==='light'; root.style.setProperty('--bg',theme.bg); root.style.setProperty('--bg-dark',theme.bgDark); root.style.setProperty('--bg-darker',theme.bgDark); root.style.setProperty('--bg-lighter',theme.bgLighter); root.style.setProperty('--bg-selection',theme.selection); root.style.setProperty('--fg',theme.fg); root.style.setProperty('--fg-dark',theme.fgDark); root.style.setProperty('--fg-light',theme.fg); root.style.setProperty('--fg-bright',theme.fgBright); root.style.setProperty('--accent',theme.accent); root.style.setProperty('--accent-soft',rgba(theme.accent,0.14)); root.style.setProperty('--accent-glow',rgba(theme.accent,0.28)); root.style.setProperty('--green',theme.green); root.style.setProperty('--cyan',theme.cyan); root.style.setProperty('--magenta',theme.magenta); root.style.setProperty('--border',theme.border); root.style.setProperty('--border-active',theme.accent); root.style.setProperty('--muted',theme.border); document.body.style.background=theme.bgDark; if(theme.wallpaper){ wallpaperImg.src=theme.wallpaper; wallpaperImg.alt=`Fond ${theme.name}`; } const overlay=document.querySelector('.wallpaper-overlay'); if(overlay){ if(isLight){ overlay.style.background=`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bg,0.10)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bg,0.10)} 0%, ${rgba(theme.bgDark,0.30)} 100%)`; wallpaperImg.style.filter='saturate(0.85) brightness(0.95)'; } else { overlay.style.background=`radial-gradient(ellipse 80% 60% at 50% 40%, ${rgba(theme.bgDark,0.08)}, ${rgba(theme.bgDark,0.35)}), linear-gradient(180deg, ${rgba(theme.bgDark,0.08)} 0%, ${rgba(theme.bgDark,0.28)} 100%)`; wallpaperImg.style.filter='saturate(0.9) brightness(0.88)'; } } themeSelect.style.background=rgba(theme.bgLighter,0.85); themeSelect.style.color=theme.fg; themeSelect.style.borderColor=theme.border; try{ localStorage.setItem(THEME_KEY, theme.id);}catch(_){} }
  async function initThemes(){ if(!themeSelect) return; let themes=Array.isArray(window.OMARCHY_THEMES)?window.OMARCHY_THEMES:[]; if(!themes.length){ try{ const res=await fetch('assets/themes.json'); themes=await res.json(); }catch(e){ return; } } themeSelect.innerHTML=''; themes.forEach(t=>{ const opt=document.createElement('option'); opt.value=t.id; opt.textContent=t.name; themeSelect.appendChild(opt); }); const params=new URLSearchParams(location.search); const paramTheme=params.get('theme'); const saved=(()=>{try{return localStorage.getItem(THEME_KEY);}catch(_){return null;}})(); const picked=paramTheme&&themes.find(t=>t.id===paramTheme)?paramTheme:null; const initialId=picked||(themes.find(t=>t.id===saved)?saved:'tokyo-night'); themeSelect.value=initialId; const initialTheme=themes.find(t=>t.id===initialId)||themes[0]; if(initialTheme) applyTheme(initialTheme); themeSelect.addEventListener('change',()=>{ const t=themes.find(x=>x.id===themeSelect.value); if(t) applyTheme(t); }); }

  load(); if(!notes.length) { notes=[{id:uid(),title:(currentLang==='fr'?'Bienvenue':'Welcome'),body:(currentLang==='fr'?'Ceci est ta première note.':'This is your first note.'),updated:Date.now()}]; persist(); }
  applyI18n(); currentId=notes[0].id; renderList(); openNote(currentId);
  const initial=(location.hash||'#home').replace('#',''); const valid=buttons.some(b=>b.dataset.page===initial)?initial:'home'; setActive(valid,{silent:false});
  initThemes();
})();
