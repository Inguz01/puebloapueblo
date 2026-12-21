'use strict';
// Álbum virtual Pueblo a Pueblo — fase 1: el avance se guarda en este celular (sin cuentas).
const CLAVE = 'pap-album-v1';
const VER = '13';  // súbelo cuando cambien las imágenes de las láminas, para que los celulares bajen las nuevas
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfEb67fmFp_pl825D6SXCf_6YJekwcFonltzeXF8XuDYdNh_A/viewform';
const FDEP = '1037459686';
const FMUN = {"Antioquia":"1140406849","Atlántico":"1456277624","Bogotá":"1964776090","Bolívar":"602535593","Boyacá":"627775804","Caldas":"425585246","Caquetá":"986575411","Cauca":"1259879289","Cesar":"1708104015","Córdoba":"2001059808","Cundinamarca":"27123089","Chocó":"684815391","Huila":"2036793781","La Guajira":"246834615","Magdalena":"1776335920","Meta":"535127970","Nariño":"87517309","Norte de Santander":"511390596","Quindío":"1462093831","Risaralda":"744240311","Santander":"652208778","Sucre":"35500326","Tolima":"849075980","Valle del Cauca":"639598239","Arauca":"1544854744","Casanare":"41290452","Putumayo":"1958373753","San Andrés y Providencia":"391343925","Amazonas":"648291918","Guainía":"1171914747","Guaviare":"1981023976","Vaupés":"1791851115","Vichada":"1824658771"};
const formUrl = (dep, mun) => FORM + (dep && FMUN[dep] ? '?usp=pp_url&entry.' + FDEP + '=' + encodeURIComponent(dep) + '&entry.' + FMUN[dep] + '=' + encodeURIComponent(mun) : '');
const EXT = 'target="_blank" rel="noopener"';
const TT_PERFIL = 'https://www.tiktok.com/@puebloapueblo7';
// Botones para ver el video en cada red (TikTok abre el video si hay enlace, si no el perfil).
const redes = (l, et = 'Ver en') => `<div class="redes">${et ? `<span>${et}</span>` : ''}
  <a href="${l.v}" target="_blank" rel="noopener" class="red fb">Facebook</a>${l.yt ? `<a href="${l.yt}" target="_blank" rel="noopener" class="red yt">YouTube</a>` : ''}${l.ig ? `<a href="${l.ig}" target="_blank" rel="noopener" class="red ig">Instagram</a>` : ''}<a href="${l.tt || TT_PERFIL}" target="_blank" rel="noopener" class="red tt">TikTok</a></div>`;
const lam = (c) => `laminas/${c}.jpg?v=${VER}`;
const $ = (s, el = document) => el.querySelector(s);
const vista = $('#vista');
let A = null;            // datos/album.json
let RESENAS = {};
const cacheDep = {};
let pedirInstalar = null;

const mias = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
const guardar = (m) => {
  localStorage.setItem(CLAVE, JSON.stringify(m));
  // Nunca se sube solo lo del celular: se une con lo de la cuenta, para no borrar láminas guardadas en otro equipo.
  if (Cuenta.activo) Cuenta.sincronizar(m).then((todo) => {
    if (Object.keys(todo).length !== Object.keys(m).length) { localStorage.setItem(CLAVE, JSON.stringify(todo)); router(); }
  }).catch(() => { pendienteSubir = true; });
};
let pendienteSubir = false;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => n.toLocaleString('es-CO');

async function json(url) { const r = await fetch(url); if (!r.ok) throw new Error(url); return r.json(); }
async function depto(c) { return cacheDep[c] || (cacheDep[c] = await json(`datos/d/${c}.json`)); }

function cuentaDepto(c) {
  const m = mias();
  return Object.keys(m).filter((k) => k.slice(0, 2) === c).length;
}
function dispDepto(c) { return Object.keys(A.laminas).filter((k) => k.slice(0, 2) === c).length; }

// Cada departamento tiene su color: empieza suave (pastel) y se vuelve fuerte a medida que se llena.
const COLORES = {'05':'#2e9d4f','08':'#e53935','11':'#8e24aa','13':'#f9a825','15':'#1e88e5','17':'#00897b','18':'#7cb342','19':'#5e35b1','20':'#fb8c00','23':'#43a047','25':'#c0ca33','27':'#00acc1','41':'#d81b60','44':'#ff7043','47':'#3949ab','50':'#8bc34a','52':'#6d4c41','54':'#f4511e','63':'#26a69a','66':'#ec407a','68':'#ab47bc','70':'#039be5','73':'#ffb300','76':'#e91e63','81':'#9ccc65','85':'#ffa726','86':'#66bb6a','88':'#29b6f6','91':'#2e7d32','94':'#00838f','95':'#558b2f','97':'#00695c','99':'#ef6c00'};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function colorDep(c, f) {
  const base = rgb(COLORES[c] || '#f0b400');
  const t = 0.18 + 0.82 * Math.min(1, f);  // 18 % de intensidad vacío, 100 % lleno
  return `rgb(${base.map((v) => Math.round(255 + (v - 255) * t)).join(',')})`;
}
// ---------- Insignias: una por departamento completo y una especial por Colombia completa ----------
function oscuro(h, k = 0.7) { return '#' + rgb(h).map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join(''); }
function insignia(c, ganada, tam = 64) {
  const col = c === 'CO' ? '#f0b400' : (COLORES[c] || '#f0b400');
  const base = ganada ? col : '#e7dfcf'; const cinta = ganada ? oscuro(col) : '#cfc3aa'; const borde = ganada ? '#3b2a1a' : '#b9ab90';
  const centro = c === 'CO' && ganada
    ? '<clipPath id="cco"><circle cx="50" cy="46" r="30"/></clipPath><g clip-path="url(#cco)"><rect x="18" y="14" width="64" height="32" fill="#fcd116"/><rect x="18" y="46" width="64" height="16" fill="#003893"/><rect x="18" y="62" width="64" height="16" fill="#ce1126"/></g>'
    : `<circle cx="50" cy="46" r="30" fill="${ganada ? '#fff8' : '#f4efe4'}" stroke="${ganada ? '#fff' : '#d8ccb4'}" stroke-width="2" stroke-dasharray="${ganada ? '0' : '4 3'}"/>`;
  const figura = ganada
    ? `<path d="M50 28l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L50 56.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z" fill="#fff" stroke="${borde}" stroke-width="2.5" stroke-linejoin="round"/>`
    : `<rect x="41" y="44" width="18" height="14" rx="3" fill="#cfc3aa"/><path d="M44 44v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#cfc3aa" stroke-width="3.5"/>`;
  return `<svg class="ins ${ganada ? 'si' : 'no'}" viewBox="0 0 100 112" width="${tam}" height="${tam * 1.12}" aria-hidden="true">
    <path d="M32 70 L22 108 L36 100 L44 110 L50 76Z M68 70 L78 108 L64 100 L56 110 L50 76Z" fill="${cinta}" stroke="${borde}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="50" cy="46" r="40" fill="${base}" stroke="${borde}" stroke-width="3"/>${centro}${figura}</svg>`;
}
const completo = (c) => { const d = A.deptos.find((x) => x.c === c); return d && cuentaDepto(c) >= d.total; };

const pctTxt = (f) => (f > 0 && f < 0.01 ? '<1' : Math.round(f * 100)) + ' %';
function barra(t, sub, atras) {
  $('#tit').textContent = t; $('#sub').textContent = sub; $('#atras').hidden = !atras;
}

// ---------- Inicio ----------
function inicio() {
  barra('Álbum Pueblo a Pueblo', 'Colombia, municipio por municipio', false);
  const m = mias();
  const total = A.deptos.reduce((s, d) => s + d.total, 0);
  const tengo = Object.keys(m).length;
  const disp = Object.keys(A.laminas).length;
  const pct = (tengo / total) * 100;
  const deps = A.deptos.map((d) => ({ ...d, tengo: cuentaDepto(d.c), disp: dispDepto(d.c) }));
  const paths = deps.map((d) => {
    const f = d.tengo / d.total;
    const tip = `<title>${esc(d.n)}: ${pctTxt(f)}</title>`;
    if (d.inset) return `<g class="dp ins" data-c="88" style="--c:${colorDep(d.c, f)}"><rect x="4" y="4" width="76" height="134" rx="6"></rect><path d="${d.d}"></path>${tip}<text x="42" y="132" class="sa">San Andrés</text></g>`;
    return `<path class="dp" data-c="${d.c}" style="fill:${colorDep(d.c, f)}" d="${d.d}">${tip}</path>`;
  }).join('');
  // El porcentaje de cada departamento NO se pinta fijo (se ve cargado): aparece al pasar el mouse o al mantener el dedo encima.
  const etiquetas = '<g id="tipmap" style="display:none"><rect rx="7"></rect><text></text></g>';
  const rot = A.rot.map((r) => `<text class="${r.cl}" x="${r.x}" y="${r.y}">${esc(r.t)}</text>`).join('');
  const fpais = tengo / total;
  const abiertos = deps.filter((d) => d.disp > 0);
  const pronto = deps.filter((d) => d.disp === 0).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  // Una sola lista: la insignia de cada departamento con su avance debajo (primero donde ya pasó la chiva).
  const item = (d) => `<button class="ins-item ${d.disp ? '' : 'pronto'}" data-c="${d.c}" title="${esc(d.n)}">${insignia(d.c, d.tengo >= d.total, 46)}<small>${esc(d.n)}</small><span class="av">${d.tengo}/${d.total}</span></button>`;
  vista.innerHTML = `
  <div id="cuenta"></div>
  <section class="franja">
    <b>🎴 ${fmt(tengo)}</b><span>de ${fmt(total)}</span>
    <div class="barrita"><i style="width:${Math.max(pct, tengo ? 1 : 0)}%"></i></div>
  </section>
  <div id="inst"></div>
  <section class="tarjeta mapa-col">
    <svg class="mapa" viewBox="${A.vb}" role="img" aria-label="Mapa de Colombia por departamentos"><rect class="mar" width="100%" height="100%"></rect><path class="vec" d="${A.ctx}"></path>${rot}${paths}${etiquetas}</svg>
    <div class="pais"><div class="anillo" style="--p:${Math.max(fpais * 100, tengo ? 1 : 0)}"><b>${pctTxt(fpais)}</b></div><span>Avance</span></div>
  </section>
  <section class="tarjeta insignias">
    <h2>Insignias</h2>
    <div class="co">${insignia('CO', tengo >= total, 84)}<p><b>Colombia completa</b><br>Llena los ${fmt(total)} municipios y gana la insignia de oro.</p></div>
    <div class="ins-lista">${abiertos.map(item).join('')}${pronto.map(item).join('')}</div>
    <p class="nota">Toca una insignia para entrar al departamento. Las tenues aún no tienen videos.</p>
  </section>
  <p class="aviso"><a href="privacidad.html">Tratamiento de datos y privacidad</a> · Pueblo a Pueblo®</p>`;
  vista.querySelectorAll('.ins-lista [data-c]').forEach((el) => el.addEventListener('click', () => { location.hash = 'd/' + el.dataset.c; }));
  tipMapa(deps);
  pintarCuenta();
  pintarInstalar();
}

// ---------- Departamento ----------
async function verDepto(c) {
  const info = A.deptos.find((d) => d.c === c);
  if (!info) { location.hash = ''; return; }
  barra(info.n, `${cuentaDepto(c)} de ${info.total} láminas`, true);
  vista.innerHTML = '<p class="ayuda">Cargando…</p>';
  const D = await depto(c);
  const m = mias();
  const tengo = cuentaDepto(c);
  const res = RESENAS[c];
  const vbw = +D.vb.split(' ')[2];
  const fs = Math.max(8, Math.min(16, vbw / (D.m.length > 60 ? 70 : 45)));
  const mapa = D.m.map((x) => {
    const cl = m[x.c] ? 'mia' : A.laminas[x.c] ? 'disp' : '';
    // Como en el mapa de Colombia: blanco = aún no llega la chiva; color suave = ya salió su video; color fuerte = lámina pegada.
    const fill = m[x.c] ? colorDep(c, 1) : A.laminas[x.c] ? colorDep(c, 0.25) : '#fff';
    return `<path class="mp ${cl}" id="p${x.c}" d="${x.d}" style="fill:${fill}"><title>${x.num}. ${esc(x.n)}</title></path>`;
  }).join('') + D.m.map((x) => `<text class="nm${m[x.c] ? ' mia' : ''}" x="${x.lx}" y="${x.ly}" style="font-size:${fs}px">${x.num}</text>`).join('');
  const lams = D.m.map((x) => {
    const cap = info.cap === x.c ? '<span class="cap" title="Capital">⭐</span>' : '';
    if (m[x.c]) {
      return `<button class="lam mia" data-m="${x.c}"><img src="${lam(x.c)}" alt="${x.num}. ${esc(x.n)}" loading="lazy"></button>`;
    }
    const cl = A.laminas[x.c] ? 'disp' : '';
    return `<button class="lam ${cl}" data-m="${x.c}">${cap}<span class="n">${x.num}</span><span class="nom">${esc(x.n)}</span></button>`;
  }).join('');
  vista.innerHTML = `
  <section class="tarjeta">
    ${res ? `<p class="resena">${esc(res)}</p>` : ''}
    <div class="barrita"><i style="width:${(tengo / info.total) * 100}%"></i></div>
    <div class="meta-ins">${insignia(c, tengo >= info.total, 44)}<p>${tengo >= info.total ? `<b>¡Ganaste la insignia de ${esc(info.n)}!</b>` : `<b>${tengo} de ${info.total}</b> · completa todos los municipios y gana la insignia de ${esc(info.n)}.`}</p></div>
    <div class="botones">${tengo ? '<button class="bt" id="compartir">📤 Compartir mi avance</button>' : ''}</div>
  </section>
  <section class="tarjeta"><svg class="mapa dep" viewBox="${D.vb}" role="img" aria-label="Mapa de ${esc(info.n)}"><rect class="mar" width="100%" height="100%"></rect>${D.ctx ? `<path class="vec" d="${D.ctx}"></path>` : ''}${mapa}</svg></section>
  <div class="laminas">${lams}</div>`;
  vista.querySelectorAll('.lam').forEach((el) => el.addEventListener('click', () => verLamina(c, el.dataset.m)));
  vista.querySelectorAll('.mp').forEach((el) => el.addEventListener('click', () => verLamina(c, el.id.slice(1))));
  const bc = $('#compartir'); if (bc) bc.addEventListener('click', () => compartir(c));
  window.scrollTo(0, 0);
}

// Mapa de inicio: mouse encima = muestra nombre y %; en el celular, mantener el dedo = muestra; toque corto = abre el departamento.
function tipMapa(deps) {
  const svg = vista.querySelector('svg.mapa'); const tip = svg.querySelector('#tipmap');
  const r = tip.querySelector('rect'); const t = tip.querySelector('text');
  const por = Object.fromEntries(deps.map((d) => [d.c, d]));
  const mostrar = (c) => {
    const d = por[c]; if (!d) return;
    t.textContent = `${d.n} · ${pctTxt(d.tengo / d.total)}`;
    const x = d.inset ? 42 : d.lx; const y = d.inset ? 70 : d.ly;
    t.setAttribute('x', x); t.setAttribute('y', y); tip.style.display = '';
    const b = t.getBBox(); r.setAttribute('x', b.x - 7); r.setAttribute('y', b.y - 4); r.setAttribute('width', b.width + 14); r.setAttribute('height', b.height + 8);
    svg.appendChild(tip);
  };
  const ocultar = () => { tip.style.display = 'none'; };
  svg.querySelectorAll('.dp').forEach((el) => {
    const c = el.dataset.c; let ini = 0; let largo = false; let tm = null;
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mostrar(c); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ocultar(); });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; ini = Date.now(); largo = false; tm = setTimeout(() => { largo = true; mostrar(c); }, 350); });
    el.addEventListener('pointerup', () => { clearTimeout(tm); if (largo) setTimeout(ocultar, 1500); });
    el.addEventListener('pointercancel', () => { clearTimeout(tm); ocultar(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('click', () => { if (largo) { largo = false; return; } location.hash = 'd/' + c; });
  });
}

async function verLamina(c, mp) {
  const D = await depto(c);
  const x = D.m.find((y) => y.c === mp);
  const l = A.laminas[mp];
  const tengo = mias()[mp];
  const dep = (A.deptos.find((d) => d.c === c) || {}).n || '';
  const fu = esc(formUrl(dep, x.n));
  document.querySelectorAll('.mp.sel').forEach((e) => e.classList.remove('sel'));
  const p = document.getElementById('p' + mp); if (p) p.classList.add('sel');
  if (tengo) {
    abrirModal(`<div class="sobre abre"><div class="carta" style="animation:none;transform:none"><img src="${lam(mp)}" alt="${x.num}. ${esc(x.n)}"></div></div>
      ${redes(l)}<a class="mas-hist" href="${fu}" ${EXT}>📸 ¿Sabes más? Envíanos fotos o historias</a>`);
  } else if (l) {
    abrirFicha(`<b>${x.num}. ${esc(x.n)}</b><p class="una">¡Ya salió! El código está al final del video:</p>
      ${redes(l, '')}<div class="botones"><button class="bt chico" id="aSobre">Ya tengo el código</button></div><a class="mas-hist" href="${fu}" ${EXT}>📸 ¿Sabes más? Envíanos fotos o historias</a>`);
    $('#aSobre').addEventListener('click', () => { cerrarFicha(); abrirSobre(); });
  } else {
    abrirFicha(`<b>${x.num}. ${esc(x.n)}</b><p>La chiva todavía no ha llegado. ¿Eres de aquí? Ayúdanos a preparar su video.</p><div class="botones"><a class="bt chico" href="${fu}" ${EXT}>📸 Enviar fotos o historias</a></div>`);
  }
}

// ---------- Sobres ----------
async function huella(codigo) {
  // Los códigos no usan 0 ni 1: si alguien escribe MAICA0 o 1 por I, se entiende igual.
  const limpio = codigo.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'O').replace(/1/g, 'I');
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(A.sal + limpio));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function abrirSobre(pre = '') {
  abrirModal(`<h3 id="mTit">🎁 Abrir sobre</h3><p>Escribe el código que sale al final del video.</p>
    <form id="fSobre" autocomplete="off"><input class="campo" id="cod" placeholder="PUEBLO-XXXX" value="${esc(pre)}" autocapitalize="characters" spellcheck="false" enterkeyhint="go">
    <div class="err" id="err"></div><button class="bt" style="font-size:17px;padding:10px 28px">Abrir</button></form>`);
  $('#modal').classList.add('arriba'); ajustarVista();
  const f = $('#fSobre');
  $('#cod').addEventListener('focus', () => setTimeout(() => { ajustarVista(); f.querySelector('button').scrollIntoView({ block: 'nearest' }); }, 350));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = $('#cod').value.trim();
    if (!v) return;
    let mp = null;
    try {
      const h = await huella(v);
      mp = A.sobres[h];
      // Si el álbum quedó abierto desde antes de que saliera el video, trae los datos nuevos y vuelve a mirar.
      if (!mp && await recargarDatos(true)) mp = A.sobres[h];
    } catch (err) { $('#err').textContent = 'Tu navegador no pudo revisar el código.'; return; }
    if (!mp) { $('#err').textContent = 'Ese código no existe. Revisa las letras y los números.'; return; }
    const m = mias();
    const repetida = !!m[mp];
    if (!repetida) { m[mp] = Date.now(); guardar(m); }
    const D = await depto(mp.slice(0, 2));
    const x = D.m.find((y) => y.c === mp);
    const dn = A.deptos.find((d) => d.c === mp.slice(0, 2)).n;
    abrirModal(`<div class="sobre" id="sb"><div class="paq"><img src="icono-192.png" alt="">SOBRE<br><small>Pueblo a Pueblo</small></div>
      <div class="carta"><img src="${lam(mp)}" alt="${x.num}. ${esc(x.n)}"></div></div>
      <h3 id="mTit">${repetida ? '¡Repetida! Ya la tenías' : `¡Pegaste ${esc(x.n)}!`}</h3>
      <p>${esc(dn)}: ${cuentaDepto(mp.slice(0, 2))} de ${A.deptos.find((d) => d.c === mp.slice(0, 2)).total} láminas.</p>
      ${!repetida && completo(mp.slice(0, 2)) ? `<div class="gana">${insignia(mp.slice(0, 2), true, 70)}<p><b>¡Completaste ${esc(dn)}!</b><br>Ganaste su insignia.</p></div>` : ''}
      <div class="botones" style="justify-content:center"><button class="bt" id="irD">Ver mi álbum de ${esc(dn)}</button></div>`);
    setTimeout(() => { const s = $('#sb'); if (s) s.classList.add('abre'); if (navigator.vibrate) navigator.vibrate(60); }, 1000);
    $('#irD').addEventListener('click', () => { cerrarModal(); const h = 'd/' + mp.slice(0, 2); if (location.hash === '#' + h) router(); else location.hash = h; });
    if (!repetida) setTimeout(router, 50);
  });
  setTimeout(() => $('#cod') && !pre && $('#cod').focus(), 50);
}

// ---------- Compartir ----------
async function compartir(c) {
  const info = A.deptos.find((d) => d.c === c);
  const D = await depto(c);
  const m = mias();
  const mis = D.m.filter((x) => m[x.c]);
  const W = 1080, H = 1600;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#f2e3c6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3b2a1a'; g.fillRect(0, 0, W, 230);
  g.fillStyle = '#fff'; g.font = '800 64px system-ui,sans-serif'; g.textAlign = 'center';
  g.fillText(`Mi álbum de ${info.n}`, W / 2, 105);
  g.fillStyle = '#ffd54a'; g.font = '800 54px system-ui,sans-serif';
  g.fillText(`${mis.length} de ${info.total} pueblos`, W / 2, 180);
  const cols = 4, pad = 40, gap = 20, cw = (W - pad * 2 - gap * (cols - 1)) / cols, ch = cw * 4 / 3;
  const max = Math.min(mis.length, 12);
  const imgs = await Promise.all(mis.slice(0, max).map((x) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = lam(x.c); })));
  imgs.forEach((im, i) => {
    const x = pad + (i % cols) * (cw + gap), y = 270 + Math.floor(i / cols) * (ch + gap);
    if (im) g.drawImage(im, x, y, cw, ch);
  });
  g.fillStyle = '#3b2a1a'; g.font = '800 44px system-ui,sans-serif'; g.textAlign = 'center';
  g.fillText('¿Y tú cuántas llevas?', W / 2, H - 95);
  g.font = '600 32px system-ui,sans-serif'; g.fillText('Álbum Pueblo a Pueblo 🚌', W / 2, H - 45);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const file = new File([blob], `album-${info.n}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `Llevo ${mis.length} de ${info.total} pueblos de ${info.n} en mi álbum de Pueblo a Pueblo` }); } catch (e) { /* cancelado */ }
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  }
}

// ---------- Instalar ----------
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedirInstalar = e; pintarInstalar(); });
function pintarInstalar() {
  const el = $('#inst'); if (!el || instalada()) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (pedirInstalar) {
    el.innerHTML = '<section class="tarjeta instalar"><p><b>Tenlo como app.</b> Queda en tu pantalla de inicio, a un toque.</p><button class="bt" id="bInst">Instalar</button></section>';
    $('#bInst').addEventListener('click', async () => { pedirInstalar.prompt(); await pedirInstalar.userChoice; pedirInstalar = null; el.innerHTML = ''; });
  } else if (ios) {
    el.innerHTML = '<section class="tarjeta instalar"><p><b>Tenlo como app:</b> toca <b>Compartir</b> ⬆️ y luego <b>Agregar a inicio</b>.</p></section>';
  }
}

// ---------- Modal ----------
function abrirFicha(html) {
  let f = $('#ficha');
  if (!f) { f = document.createElement('div'); f.id = 'ficha'; f.className = 'ficha'; document.body.appendChild(f); }
  f.innerHTML = `<button class="cerrar" aria-label="Cerrar">×</button>${html}`;
  f.querySelector('.cerrar').addEventListener('click', cerrarFicha);
  f.hidden = false;
}
function cerrarFicha() { const f = $('#ficha'); if (f) f.hidden = true; document.querySelectorAll('.mp.sel').forEach((e) => e.classList.remove('sel')); }
window.addEventListener('hashchange', cerrarFicha);
function abrirModal(html) { cerrarFicha(); _abrirModal(html); }
function _abrirModal(html) { $('#modal').classList.remove('arriba'); $('#mCont').innerHTML = html; $('#modal').hidden = false; }
// Con el teclado del celular abierto, la ventana se ajusta al espacio visible para que no tape el botón Abrir.
function ajustarVista() {
  const vv = window.visualViewport, m = $('#modal');
  if (!vv || !m) return;
  m.style.top = vv.offsetTop + 'px';
  m.style.height = vv.height + 'px';
}
if (window.visualViewport) { visualViewport.addEventListener('resize', ajustarVista); visualViewport.addEventListener('scroll', ajustarVista); }
function cerrarModal() { $('#modal').hidden = true; $('#mCont').innerHTML = ''; document.querySelectorAll('.mp.sel').forEach((e) => e.classList.remove('sel')); }
$('#cerrar').addEventListener('click', cerrarModal);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') cerrarModal(); });
$('#btnSobre').addEventListener('click', () => abrirSobre());
$('#atras').addEventListener('click', () => { if (history.length > 1) history.back(); else location.hash = ''; });

// ---------- Cuenta (entrar con Google para no perder el álbum) ----------
async function pintarCuenta() {
  const el = $('#cuenta'); if (!el || !Cuenta.activo) return;
  let u = null; try { u = await Cuenta.usuario(); } catch (e) { u = null; }
  if (u) {
    el.innerHTML = `<section class="tarjeta cuenta dentro"><div class="fila"><b>Hola, ${esc(u.nombre || 'coleccionista')}</b><button id="bSalir" class="salir" title="Salir" aria-label="Salir"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg></button></div><small>Sigue el recorrido de la chiva y colecciona cada pueblo.</small></section>`;
    $('#bSalir').addEventListener('click', async () => { if (!confirmar()) return; await Cuenta.salir(); localStorage.removeItem(CLAVE); router(); });
  } else {
    el.innerHTML = `<section class="tarjeta cuenta"><div><b>Guarda tu álbum</b><small>Entra con tu cuenta de Google para no perder tus láminas si cambias de celular.</small></div><button id="bEntrar" class="btn-google"><span>G</span> Entrar con Google</button><p class="acepto">Al entrar con Google autorizas el tratamiento de tu nombre y correo según la <a href="privacidad.html">política de datos</a>.</p></section>`;
    $('#bEntrar').addEventListener('click', () => Cuenta.entrar());
  }
}
const confirmar = () => true;  // al salir, el álbum sigue guardado en la cuenta; en este celular se limpia

// ---------- Rutas ----------
function router() {
  const h = location.hash.replace(/^#\/?/, '');
  const enC = h === 'cuentanos';
  $('#tAlbum').classList.toggle('on', !enC); $('#tCuent').classList.toggle('on', enC);
  
  if (enC) verCuentanos(); else if (h.startsWith('d/')) verDepto(h.slice(2)); else inicio();
}
window.addEventListener('hashchange', router);

// Videos programados: la lámina aparece solo cuando el video ya salió
function soloSalidas(d) { for (const [k, l] of Object.entries(d.laminas)) if (l.s && Date.parse(l.s) > Date.now()) delete d.laminas[k]; return d; }
let ultDatos = Date.now();
// Trae de nuevo datos/album.json (láminas y códigos nuevos). Devuelve true si cambió algo.
async function recargarDatos(forzar = false) {
  if (!forzar && Date.now() - ultDatos < 300000) return false;
  ultDatos = Date.now();
  try {
    const r = await fetch('datos/album.json', { cache: 'no-store' }); if (!r.ok) return false;
    const nuevo = soloSalidas(await r.json());
    const cambio = JSON.stringify(Object.keys(nuevo.laminas)) !== JSON.stringify(Object.keys(A.laminas)) || Object.keys(nuevo.sobres).length !== Object.keys(A.sobres).length;
    A = nuevo;
    return cambio;
  } catch (e) { return false; }
}

(async function arrancar() {
  try {
    [A, RESENAS] = await Promise.all([json('datos/album.json'), json('datos/resenas.json').catch(() => ({}))]);
  } catch (e) { vista.innerHTML = '<p class="ayuda">No se pudo cargar el álbum. Revisa tu conexión e intenta de nuevo.</p>'; return; }
  soloSalidas(A);
  router();
  // Al volver al álbum después de un rato, trae las láminas que salieron mientras tanto.
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && $('#modal').hidden && await recargarDatos()) router();
  });
  if (Cuenta.activo) {
    try {
      const antes = JSON.stringify(mias());
      const todo = await Cuenta.sincronizar(mias());
      if (JSON.stringify(todo) !== antes) { localStorage.setItem(CLAVE, JSON.stringify(todo)); router(); }
    } catch (e) { /* sin señal: sigue con lo del celular */ }
  }
  const q = new URLSearchParams(location.search).get('codigo');
  if (q) { abrirSobre(q); history.replaceState(null, '', location.pathname + location.hash); }
  if ('serviceWorker' in navigator) {
    // Cuando sale una versión nueva, el celular la toma y recarga una sola vez.
    const habia = !!navigator.serviceWorker.controller; let recargado = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
      r.update();
      // Instalado como app queda abierto en segundo plano: al volver a la pantalla (y cada hora) revisa si hay versión nueva.
      let ult = Date.now();
      const revisar = () => { if (document.visibilityState === 'visible' && Date.now() - ult > 60000) { ult = Date.now(); r.update().catch(() => {}); } };
      document.addEventListener('visibilitychange', revisar);
      window.addEventListener('focus', revisar);
      setInterval(() => { ult = 0; revisar(); }, 3600000);
    }).catch(() => {});
  }
})();

function verCuentanos() {
  barra('Cuéntanos de tu pueblo', 'Tu historia puede salir en un video', false);
  const fan = ['47058', '20060', '08001'].map((c, i) => `<img src="${lam(c)}" alt="" style="--r:${[-10, 0, 10][i]}deg;--x:${[-62, 0, 62][i]}px">`).join('');
  const item = (ico, t, d, col) => `<li><span class="ic" style="--c:${col}">${ico}</span><div><b>${t}</b><small>${d}</small></div></li>`;
  vista.innerHTML = `<div class="pag-c">
  <section class="hero-c">
    <div class="abanico">${fan}</div>
    <div><h2>Tu pueblo también tiene algo que contar</h2>
    <p>La chiva recorre Colombia y queremos llevar las historias que solo conocen los de allá.</p></div>
  </section>
  <section class="tarjeta lista-c">
    <h3>Qué nos puedes enviar</h3>
    <ul>
      ${item(`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>`, 'Fotos', 'La plaza, el río, la fiesta, la comida', '#3a86ff')}
      ${item(`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20V11a6 6 0 0 1 12 0v9l-2-1.5L14 20l-2-1.5L10 20l-2-1.5z"/><circle cx="10" cy="11" r=".8" fill="currentColor"/><circle cx="14" cy="11" r=".8" fill="currentColor"/></svg>`, 'Leyendas y espantos', 'Lo que cuentan los abuelos', '#7b5ea7')}
      ${item(`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l5-13 8 8z"/><path d="M14 4l1 2M19 5l-2 2M20 10h-2M12 3v0"/></svg>`, 'Fiestas y costumbres', 'Lo que solo pasa en tu pueblo', '#f0b400')}
      ${item(`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/><path d="M7 7.5c1-.6 3-1 5-1s4 .4 5 1"/></svg>`, 'Personajes y anécdotas', 'La gente que hace grande al pueblo', '#4caf50')}
    </ul>
  </section>
  <a class="bt-hist" href="${esc(formUrl())}" ${EXT}>Enviar mi historia <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
  <section class="pasos-c">
    <div><i>1</i><span>Llenas el formulario</span></div><em></em>
    <div><i>2</i><span>Lo revisamos</span></div><em></em>
    <div><i>3</i><span>Sale en un video</span></div>
  </section>
  <p class="nota-c">Se abre un formulario de Google. Para subir fotos te pide entrar con tu cuenta. <a href="privacidad.html">Privacidad</a></p></div>`;
}
