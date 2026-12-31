// Phones: a two-level menu. Tabs pick a group, icons open one control over the picture or press a button that already exists on the page.
const ICON = {
  frame: '<rect x="4" y="3" width="16" height="18"/><rect x="7.5" y="6.5" width="9" height="11"/><path d="M4 3l3.5 3.5M20 3l-3.5 3.500M4 21l3.5-3.500M20 21l-3.5-3.5"/>',
  color: '<path d="M12 3c4 5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2-6 6-11z"/><path d="M9 14.500a3 3 0 0 0 3 3"/>',
  finish: '<path d="M12 3l1.8 7.200L21 12l-7.2 1.800L12 21l-1.8-7.200L3 12l7.2-1.800z"/>',
  opacity: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.500v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2 3"/><path d="M9 7v10H3zM15 7v10h6z"/>',
  reset: '<path d="M5 5v5h5"/><path d="M5.5 10a7.5 7.5 0 1 1-1 4"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h9a6 6 0 0 1 0 12H9"/>',
  edit: '<path d="M4 20l1-4.500L16.5 4l3.5 3.500L8.5 19z"/><path d="M14 6.500l3.5 3.5"/>',
  font: '<path d="M3 19L8.5 5 14 19M5 14.500h7"/><circle cx="18" cy="16" r="3"/><path d="M21 12.500V19"/>',
  shadow: '<rect x="4" y="4" width="12" height="12"/><path d="M19 8v11H8" stroke-width="3"/>',
  copy: '<rect x="4" y="4" width="11" height="13"/><path d="M18 8h2v12H9v-1"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  photo: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8.5" cy="10" r="1.7"/><path d="M4 18l5.5-5 3.5 3 3-2.5 4.5 4"/>',
  size: '<path d="M7 2v15h15M2 7h15v15"/>',
  mood: '<path d="M19.5 14.500A8.5 8.5 0 1 1 10 4a7 7 0 0 0 9.5 10.500z"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.500L21 21M7.5 10.500h6M10.5 7.500v6"/>',
  grain: '<g stroke-width="2.4"><path d="M5 5h0M12 5h0M19 5h0M8.5 8.500h0M15.5 8.500h0M5 12h0M12 12h0M19 12h0M8.5 15.500h0M15.5 15.500h0M5 19h0M12 19h0M19 19h0"/></g>',
  vignette: '<rect x="3" y="5" width="18" height="14"/><ellipse cx="12" cy="12" rx="6" ry="4.5"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  unfull: '<path d="M6 6l12 12M18 6L6 18"/>',
  gallery: '<rect x="3" y="6" width="14" height="13" rx="1"/><path d="M3.5 17l4-4 3 2.5 2.5-2 4 3.5"/><path d="M19.5 2.500v6M16.5 5.500h6"/>',
  fit: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>',
  save: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.500M4 20h16"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.7"/>',
  before: '<rect x="3" y="5" width="18" height="14"/><path d="M12 3v18"/><path d="M12 5h9v14h-9z" fill="currentColor" opacity=".45"/>',
  face: '<path d="M12 3c5 0 7 3.5 7 8 0 5-3.5 10-7 10s-7-5-7-10c0-4.5 2-8 7-8z"/><path d="M8.3 10.500h1.900M13.8 10.500h1.900M10 16h4"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  points: '<path d="M4 12c4-6 12-6 16 0-4 6-12 6-16 0z"/><g stroke-width="3.6"><path d="M4 12h0M20 12h0M12 7.500h0M12 16.500h0"/></g>',
  strength: '<path d="M5 20l9-9M12.5 9.500l3-5.5 4.5 4.5-5.5 3z"/><path d="M4 21c0-2 1-3 2.5-2.5"/>',
  blend: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  pale: '<path d="M12 3c5 0 7 3.5 7 8 0 5-3.5 10-7 10z" fill="currentColor"/><path d="M12 3c-5 0-7 3.5-7 8 0 5 3.5 10 7 10"/>',
  eye: '<path d="M2.5 12c5-7 14-7 19 0-5 7-14 7-19 0z"/><circle cx="12" cy="12" r="3.2"/>',
};
window.Dock = ({ tabs, over, full }) => {
  const small = matchMedia('(max-width:860px)'), body = document.body, q = s => document.querySelector(s), el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls || '' });
  const nav = el('nav', 'dock'), top = el('div', 'dock-tabs'), subs = el('div', 'dock-subs'), low = el('div', 'dock-over'); nav.setAttribute('aria-label', 'Tools'); nav.append(top, subs);
  const face = (b, i) => { b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[i.icon]}</svg><span></span>`; b.lastChild.textContent = i.label; return b; };
  // a menu button that stands in for one on the page follows its state
  const link = (b, i) => { const t = q(i.press); const same = () => { b.disabled = !!t.disabled; if (t.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', t.getAttribute('aria-pressed')); if (i.follow) b.lastChild.textContent = i.follow(t); b.classList.toggle('hot', !!i.hot && q(i.hot).classList.contains('main')); }; same();
    const o = new MutationObserver(same); o.observe(t, { attributes: true, childList: true, characterData: true, subtree: true }); if (i.hot) o.observe(q(i.hot), { attributes: true });
    if (i.hold) { b.classList.add('hold'); b.onpointerdown = () => t.dispatchEvent(new PointerEvent('pointerdown')); b.oncontextmenu = e => e.preventDefault(); } else b.onclick = () => { if (i.close) open(''); t.click(); }; return b; };
  let tab = '', sub = '';
  const values = () => document.querySelectorAll('.sl').forEach(l => { const r = l.querySelector('input'); let o = l.querySelector('output'); if (!o) l.append(o = el('output')); o.textContent = r.value; });
  const open = id => { sub = id; for (const b of subs.children) if (b.dataset.o) b.setAttribute('aria-expanded', b.dataset.o === id); document.querySelectorAll('.p').forEach(p => { let any = false; for (const c of p.children) { const on = !!id && c.dataset.g === id; c.toggleAttribute('data-on', on); any ||= on; } p.toggleAttribute('data-on', any); }); values(); };
  // fade the side that has more to swipe to
  const edges = () => { const m = subs.scrollWidth - subs.clientWidth; subs.classList.toggle('l', subs.scrollLeft > 4); subs.classList.toggle('r', subs.scrollLeft < m - 4); }; subs.addEventListener('scroll', edges, { passive: true }); addEventListener('resize', edges);
  const go = (id, show) => { const t = tabs.find(t => t.id === id); if (tab !== id) { tab = id; body.dataset.tab = t.page ? 'copy' : id; for (const b of top.children) b.setAttribute('aria-pressed', b.dataset.t === id);
      subs.replaceChildren(...(t.items || []).map(i => { const b = face(el('button'), i); if (i.press) return link(b, i); b.dataset.o = i.open; b.setAttribute('aria-expanded', false); b.onclick = () => { open(sub === i.open ? '' : i.open); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; return b; })); subs.scrollLeft = 0; edges(); } open(show ?? t.start ?? ''); };
  top.append(...tabs.map(t => { const b = el('button'); b.type = 'button'; b.dataset.t = t.id; b.textContent = t.label; b.onclick = () => go(t.id);
    // a dot on the tab that holds the next step, until it is done
    const h = t.items?.find(i => i.hot); if (h) { const e = q(h.hot), f = () => b.classList.toggle('todo', e.classList.contains('main')); f(); new MutationObserver(f).observe(e, { attributes: true }); } return b; }));
  // small round buttons on the picture; the last word is only for screen readers and tooltips
  const round = i => { const b = face(el('button', i.main ? 'go' : ''), i); b.ariaLabel = b.title = i.label; return b; };
  // whole picture, no menus: the browser's own full screen where it exists, the full window everywhere else
  const wide = round({ label: 'Full screen', icon: 'full' }), D = document, root = D.documentElement, isFull = () => body.classList.contains('full');
  const setFull = on => { if (on === isFull()) return; body.classList.toggle('full', on); wide.querySelector('svg').innerHTML = ICON[on ? 'unfull' : 'full']; wide.ariaLabel = wide.title = on ? 'Close full screen' : 'Full screen'; open(on ? '' : sub); full?.(on);
    try { const p = on ? root.requestFullscreen?.({ navigationUI: 'hide' }) : D.fullscreenElement && D.exitFullscreen(); p?.catch?.(() => {}); } catch {} setTimeout(() => dispatchEvent(new Event('resize')), 60); };
  wide.classList.add('wide'); wide.onclick = () => setFull(!isFull()); D.addEventListener('fullscreenchange', () => { if (!D.fullscreenElement) setFull(false); }); addEventListener('keydown', e => e.key === 'Escape' && setFull(false)); small.addEventListener('change', () => setFull(false));
  low.append(...over.map(i => i === 'full' ? wide : link(round(i), i))); q('.stage').append(low);
  body.append(nav); setTimeout(edges); document.addEventListener('input', e => e.target.type === 'range' && values()); go(tabs[0].id);
  return { go, values, hide: () => small.matches && open(''), small };
};
