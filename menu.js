// Shared by every page: links that also work from a folder, the title ornament, and the phone menu.
{
  if (location.protocol === 'file:') document.querySelectorAll('.site a,.home').forEach(a => a.href = a.href.replace(/\/$/, '/index.html'));
  const orn = document.getElementById('orn');
  if (orn && window.FramePen) { const p = new FramePen(7); p.mirror(760, () => { p.vine(338, 66, Math.PI + .28, 190, -4.2, 6, 2, 1); p.vine(340, 58, Math.PI - .5, 120, 4.4, 5, 1, 1); p.blade(330, 62, Math.PI, 310, 9, 0); p.star(150, 62, 18, 11); p.bead(84, 62, 3.4); p.bead(66, 62, 2.4); }); p.skull(380, 56, .36);
    orn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 120" aria-hidden="true"><mask id="o760" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="120">${p.layers.map(([t, d]) => `<path fill="${t === 'b' ? '#000' : '#fff'}" d="${d}"/>`).join('')}</mask><rect width="760" height="120" fill="#efe9e4" mask="url(#o760)"/></svg>`; }
  const site = document.querySelector('.site'), b = document.createElement('button'), d = document.createElement('dialog'), x = document.createElement('button'), nav = document.createElement('nav'), foot = document.createElement('div');
  b.className = 'burger'; b.type = x.type = 'button'; b.ariaLabel = 'Menu'; b.setAttribute('aria-haspopup', 'dialog'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5h18M3 12h18M3 17.5h18"/></svg>';
  x.className = 'burger'; x.ariaLabel = 'Close menu'; x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  d.className = 'menu'; d.ariaLabel = 'Menu'; nav.ariaLabel = 'Pages'; foot.className = 'menu-foot';
  for (const a of site.children) { const l = a.cloneNode(), n = document.createElement('b'), s = document.createElement('span'); l.removeAttribute('id'); n.textContent = a.textContent; s.textContent = a.dataset.about; l.append(n, s); nav.append(l); }
  foot.append(...[...document.querySelectorAll('footer p')].map(p => p.cloneNode(true))); d.append(x, nav, foot); site.after(b); document.body.append(d);
  b.onclick = () => d.showModal(); x.onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; matchMedia('(max-width:860px)').addEventListener('change', () => d.close());
}
