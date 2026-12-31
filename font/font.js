{
const $ = id => document.getElementById(id);
const map = (up, lo, holes = {}, dig) => s => s.replace(/[A-Za-z0-9]/g, c => holes[c] || (c <= '9' ? dig ? String.fromCodePoint(dig + +c) : c : String.fromCodePoint(c < 'a' ? up + c.charCodeAt() - 65 : lo + c.charCodeAt() - 97)));
const gothic = map(0x1D504, 0x1D51E, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }), bold = map(0x1D56C, 0x1D586, {}, 0x1D7CE), script = map(0x1D4D0, 0x1D4EA), wide = map(0xFF21, 0xFF41, {}, 0xFF10);
const double = map(0x1D538, 0x1D552, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }, 0x1D7D8);
const CAPS = [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'], caps = s => s.replace(/[a-z]/g, c => CAPS[c.charCodeAt() - 97]);
const each = f => s => s.split('\n').map(l => l.trim() ? f(l) : l).join('\n'), wrap = (f, a, b = a) => each(l => `${a} ${f(l)} ${b}`);
const STYLES = [['Gothic', gothic], ['Bold gothic', bold], ['Script', script], ['Daggers', wrap(gothic, '†')], ['Crosses', wrap(bold, '✟')], ['Wings', wrap(bold, '꧁', '꧂')], ['Bats', wrap(gothic, '🦇')], ['Dead roses', wrap(script, '🥀')], ['Spaced gothic', each(l => l.split(/\s+/).map(w => [...gothic(w)].join(' ')).join('   '))], ['Small caps', caps], ['Double struck', double], ['Wide', wide]];
const put = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = Object.assign(document.createElement('textarea'), { value: t }); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; } };
const rows = STYLES.map(([n, f]) => { const b = document.createElement('button'), l = document.createElement('small'), s = document.createElement('span'), c = document.createElement('b'); let t; b.type = 'button'; l.textContent = n; c.textContent = 'Copy'; c.setAttribute('role', 'status'); b.append(l, s, c); $('uout').append(b);
  b.onclick = async () => { const ok = await put(s.textContent); if (!ok) getSelection().selectAllChildren(s); c.textContent = ok ? 'Copied' : 'Select'; b.classList.toggle('ok', ok); clearTimeout(t); t = setTimeout(() => { c.textContent = 'Copy'; b.classList.remove('ok'); }, 1600); };
  return () => { s.textContent = f($('uin').value.trim() ? $('uin').value : 'Memento Mori'); }; });
const show = () => { rows.forEach(f => f()); const i = $('uin'); i.style.height = 'auto'; i.style.height = Math.min(170, i.scrollHeight + 2) + 'px'; };
$('uin').oninput = show; show(); document.fonts.ready.then(show);
$('uin').onfocus = () => { if ($('uin').value === 'Memento Mori') $('uin').select(); };
}
