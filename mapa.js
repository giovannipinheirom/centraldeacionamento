// Mapa noturno da página: cada ponto é um município da base do sistema.
{
const $ = id => document.getElementById(id);
const canvas = $('mapa'), ctx = canvas.getContext('2d'), palco = $('palco');
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const passos = [...document.querySelectorAll('[data-passo]')];
const KX = Math.cos(15 * Math.PI / 180);
const nomes = MUNICIPIOS.nomes.split('|');
const raw = new Int16Array(Uint8Array.from(atob(MUNICIPIOS.pontos), c => c.charCodeAt(0)).buffer);
const N = nomes.length, LON = new Float32Array(N), LAT = new Float32Array(N), X = new Float32Array(N), Y = new Float32Array(N), BR = new Float32Array(N);
const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const chave = nomes.map(simples), capitais = new Set('Rio Branco/AC|Maceió/AL|Macapá/AP|Manaus/AM|Salvador/BA|Fortaleza/CE|Brasília/DF|Vitória/ES|Goiânia/GO|São Luís/MA|Cuiabá/MT|Campo Grande/MS|Belo Horizonte/MG|Belém/PA|João Pessoa/PB|Curitiba/PR|Recife/PE|Teresina/PI|Rio de Janeiro/RJ|Natal/RN|Porto Alegre/RS|Porto Velho/RO|Boa Vista/RR|Florianópolis/SC|São Paulo/SP|Aracaju/SE|Palmas/TO|Campinas/SP|Santos/SP|Guarulhos/SP|Ribeirão Preto/SP|Londrina/PR|Joinville/SC|Uberlândia/MG'.split('|'));
for (let i = 0; i < N; i++) {
  LON[i] = raw[i * 2] / 400; LAT[i] = raw[i * 2 + 1] / 400; X[i] = LON[i] * KX; Y[i] = -LAT[i];
  const h = Math.abs(Math.sin(i * 91.7) * 4373.3) % 1;
  BR[i] = capitais.has(nomes[i]) ? 1 : .18 + h * h * .5;
}
// Malha entre municípios vizinhos, só desenhada de perto.
const LIG = [];
{
  const ord = Array.from({length: N}, (_, i) => i).sort((a, b) => X[a] - X[b]);
  for (let a = 0; a < N; a++) {
    const i = ord[a]; let m1 = 9, m2 = 9, j1 = -1, j2 = -1;
    for (const dir of [-1, 1]) for (let b = a + dir; b >= 0 && b < N; b += dir) {
      const j = ord[b], dx = X[j] - X[i], dx2 = dx * dx; if (dx2 > m2) break;
      const dy = Y[j] - Y[i], d = dx2 + dy * dy;
      if (d < m1) { m2 = m1; j2 = j1; m1 = d; j1 = j; } else if (d < m2) { m2 = d; j2 = j; }
    }
    if (j1 >= 0) LIG.push(i, j1); if (j2 >= 0) LIG.push(i, j2);
  }
}
const idx = n => nomes.indexOf(n), pt = i => ({x: X[i], y: Y[i]}), ll = (lat, lon) => ({x: lon * KX, y: -lat});
const km = (a, b) => { const r = Math.PI / 180, s = Math.sin((LAT[b] - LAT[a]) * r / 2), t = Math.sin((LON[b] - LON[a]) * r / 2); return Math.round(12742 * Math.asin(Math.sqrt(s * s + Math.cos(LAT[a] * r) * Math.cos(LAT[b] * r) * t * t))); };
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

/* Serviço da história: Campinas a Curitiba */
const campinas = pt(idx('Campinas/SP')), curitiba = pt(idx('Curitiba/PR'));
const equipe = [['Carlos', 'Campinas/SP', 1], ['Marina', 'Jundiaí/SP', 1], ['Renata', 'São Paulo/SP', 1], ['Paulo', 'Limeira/SP', 0], ['Tiago', 'Sorocaba/SP', 0]].map(([nome, c, ok]) => ({nome, ok, ...pt(idx(c))}));
equipe[0].y += .1; equipe[0].x -= .06;
const via = ['Campinas/SP', 'Jundiaí/SP', 'Cajamar/SP', 'Osasco/SP', 'Embu das Artes/SP', 'São Lourenço da Serra/SP', 'Juquitiba/SP', 'Miracatu/SP', 'Juquiá/SP', 'Registro/SP', 'Jacupiranga/SP', 'Cajati/SP', 'Barra do Turvo/SP', 'Campina Grande do Sul/PR', 'Curitiba/PR'].map(n => pt(idx(n)));
const rota = [];
for (let i = 0; i < via.length - 1; i++) {
  const [a, b, c, d] = [via[Math.max(0, i - 1)], via[i], via[i + 1], via[Math.min(via.length - 1, i + 2)]];
  for (let s = 0; s < 14; s++) { const t = s / 14, q = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); rota.push({x: q('x'), y: q('y')}); }
}
rota.push(via.at(-1));
const comp = [0]; for (let i = 1; i < rota.length; i++) comp.push(comp[i - 1] + Math.hypot(rota[i].x - rota[i - 1].x, rota[i].y - rota[i - 1].y));
const naRota = t => { const L = cl(t) * comp.at(-1); let i = comp.findIndex(v => v >= L); if (i < 1) i = 1; const f = (L - comp[i - 1]) / (comp[i] - comp[i - 1]); return {x: mix(rota[i - 1].x, rota[i].x, f), y: mix(rota[i - 1].y, rota[i].y, f), i, ang: Math.atan2(rota[i].y - rota[i - 1].y, rota[i].x - rota[i - 1].x)}; };

/* Câmera */
let W, H, dpr, celular, vh, topos = [], alts = [], foco0;
const brasil = {x: -53.2 * KX, y: 14.6, span: 41};
let cam = {...brasil, fx: 0, fy: 0}, alvo, p = 0, dir = 0, sim = null, sobre = -1, visivel = true, pedido = 0, ultimo = 0;
const medir = () => {
  const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75); celular = W < 861;
  canvas.width = W * dpr; canvas.height = H * dpr; vh = innerHeight;
  const base = palco.getBoundingClientRect().top;
  topos = passos.map(e => e.getBoundingClientRect().top - base); alts = passos.map(e => e.offsetHeight);
  const v = $('vao').getBoundingClientRect(); foco0 = celular ? {fx: W / 2, fy: v.top - base + v.height / 2, s: Math.min(W * 1.02, v.height * 1.06)} : {fx: W * .69, fy: H * .52, s: Math.min(W * .64, H * 1.02)};
};
const rolar = () => {
  const c = -palco.getBoundingClientRect().top + vh * (celular ? .62 : .5); p = 0;
  for (let i = 1; i < passos.length; i++) p += ss(topos[i] - vh * .28, topos[i] + vh * .28, c);
  dir = cl((c - topos[4] - vh * .3) / (alts[4] - vh * .55)); if (calmo) p = Math.round(p);
};
const quadro = () => {
  const lado = celular ? {fx: W / 2, fy: H * .19, s: Math.min(W, H * .38)} : {fx: W * .68, fy: H * .5, s: Math.min(W * .6, H)};
  const carro = naRota(dir), ini = sim ? {...pt(sim.i), span: sim.span} : brasil;
  const K = [{...ini, ...foco0}, {...campinas, span: 9, ...lado}, {x: -47.02 * KX, y: 23.05, span: 2.5, ...lado}, {x: -46.95 * KX, y: 23.0, span: 1.7, ...lado}, {...carro, span: 2.9, ...lado}, {x: -48.0 * KX, y: 24.2, span: 4.6, ...lado}];
  const i = Math.min(K.length - 2, Math.floor(p)), t = p - i, a = K[i], b = K[i + 1];
  const pa = a.s / a.span, pb = b.s / b.span;
  return {x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), ppd: Math.exp(mix(Math.log(pa), Math.log(pb), t)), fx: mix(a.fx, b.fx, t), fy: mix(a.fy, b.fy, t)};
};

/* Desenho */
const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.16, 'rgba(255,176,66,.62)'); r.addColorStop(.5, 'rgba(255,140,30,.13)'); r.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();
const S = o => [(o.x - cam.x) * cam.ppd + cam.fx, (o.y - cam.y) * cam.ppd + cam.fy];
const disco = (x, y, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const anel = (x, y, r, cor, l = 1.5) => { ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.stroke(); };
const rotulo = (txt, x, y, cor, al = 1, peso = 650, tam = celular ? 13 : 15, lado = 'left') => { ctx.globalAlpha = al; ctx.font = `${peso} ${tam}px Archivo,Arial,sans-serif`; ctx.textAlign = lado; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,13,14,.9)'; ctx.lineWidth = 5; ctx.strokeText(txt, x, y); ctx.fillStyle = cor; ctx.fillText(txt, x, y); ctx.globalAlpha = 1; };
const radar = (o, raio, al) => { const [x, y] = S(o), r = raio * cam.ppd; if (al <= 0 || r < 1) return; const g = ctx.createRadialGradient(x, y, r * .55, x, y, r); g.addColorStop(0, 'rgba(255,184,77,0)'); g.addColorStop(1, `rgba(255,184,77,${.2 * al})`); disco(x, y, r, g); anel(x, y, r, `rgba(255,206,130,${.85 * al})`); };
const arco = (a, b, t, cor, al) => { const [x1, y1] = S(a), [x2, y2] = S(b), mx = (x1 + x2) / 2 + (y2 - y1) * .22, my = (y1 + y2) / 2 - (x2 - x1) * .22; ctx.globalAlpha = al; ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); for (let i = 1; i <= 28; i++) { const u = i / 28 * t, v = 1 - u; ctx.lineTo(v * v * x1 + 2 * v * u * mx + u * u * x2, v * v * y1 + 2 * v * u * my + u * u * y2); } ctx.stroke(); ctx.globalAlpha = 1; };
const agente = (a, al, est, texto, tempo) => { // est: 0 fora, 1 disponível, 2 aceitou
  if (al <= 0) return; const [x, y] = S(a); ctx.globalAlpha = al;
  if (est === 2) { ctx.drawImage(halo, x - 46, y - 46, 92, 92); anel(x, y, 13 + (calmo ? 0 : Math.sin(tempo / 260) * 2), '#fff', 2); }
  disco(x, y, est === 2 ? 7 : 5.5, est ? '#fff' : '#17191b'); if (!est) { anel(x, y, 5.5, '#ff6b57', 2); }
  rotulo(texto, x + (est === 2 ? 22 : 13), y + 5, est ? '#fff' : '#ff8b7a', al);
};
const pulsos = [];
const pintar = tempo => {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0c0d0e'; ctx.fillRect(0, 0, W, H);
  const z = cam.ppd, perto = ss(45, 160, z), ox = cam.fx - cam.x * z, oy = cam.fy - cam.y * z;
  if (perto > .01) {
    ctx.strokeStyle = `rgba(255,170,70,${.2 * perto})`; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < LIG.length; i += 2) { const a = LIG[i], b = LIG[i + 1], x = X[a] * z + ox, y = Y[a] * z + oy; if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue; ctx.moveTo(x, y); ctx.lineTo(X[b] * z + ox, Y[b] * z + oy); }
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  const tam = mix(z * .3, 26, perto) , nucleo = mix(celular ? 1 : 1.35, 2.6, perto);
  for (let i = 0; i < N; i++) {
    const x = X[i] * z + ox, y = Y[i] * z + oy; if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    const b = BR[i], s = (tam * (.6 + b) + 3) * (b === 1 ? 1.7 : 1);
    ctx.globalAlpha = .28 + b * .62; ctx.drawImage(halo, x - s / 2, y - s / 2, s, s);
    ctx.fillStyle = '#ffc56b'; ctx.fillRect(x - nucleo / 2, y - nucleo / 2, nucleo, nucleo);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

  if (p < .6 && !sim) { // cidades acendendo
    for (const q of pulsos) { const t = (tempo - q.t) / 2600; if (t > 1) continue; const [x, y] = S(pt(q.i)); anel(x, y, t * 34, `rgba(255,214,150,${(1 - t) * .7 * (1 - p)})`); }
    if (sobre >= 0 && p < .1) { const [x, y] = S(pt(sobre)); disco(x, y, 4.5, '#fff'); anel(x, y, 11, '#fff'); const fim = x > W - 240; rotulo(nomes[sobre], x + (fim ? -18 : 18), y + 5, '#fff', 1, 650, 15, fim ? 'right' : 'left'); }
  }
  if (sim && p < .6) {
    const t = calmo ? 9 : (tempo - sim.t) / 1000, al = 1 - ss(.1, .5, p), alc = sim.alcance, o = pt(sim.i);
    radar(o, alc * ss(.9, 2.6, t) * 1.12, al * (1 - ss(3.4, 4.4, t) * .7));
    sim.ag.forEach((a, k) => {
      const ap = ss(0, .3, t - .9 - 1.5 * cl(a.d / alc)) * al; if (a.ok && k <= sim.ult) arco(o, a, ss(2.9, 3.6, t), k === sim.vence && t > 4.4 ? '#fff' : '#ffb84d', al * (k !== sim.vence && t > 4.4 ? .25 : .95) * ss(2.9, 3, t));
      agente(a, ap, a.ok ? (k === sim.vence && t > 4.4 ? 2 : 1) : 0, a.nome, tempo);
    });
    const [x, y] = S(o); disco(x, y, 6, '#ffb84d'); anel(x, y, 11, '#ffb84d', 2); rotulo(nomes[sim.i], x, y - 22, '#ffcf85', al * ss(.5, 1, t), 750, celular ? 15 : 18, 'center');
    sim.fase(t);
  }
  if (p > .5) {
    const o1 = ss(.6, 1, p), sai = 1 - ss(3.5, 3.9, p), [x, y] = S(campinas);
    if (p < 1.75) for (let k = 0; k < 2; k++) { const t = calmo ? .5 : (tempo / 2200 + k * .5) % 1; anel(x, y, 8 + t * 70, `rgba(255,206,130,${(1 - t) * o1 * (1 - ss(1.4, 1.75, p))})`, 2); }
    radar(campinas, .98 * ss(1.35, 2, p), ss(1.3, 1.5, p) * (1 - ss(2.4, 2.9, p)));
    const conv = ss(2.45, 2.85, p), ac = p > 2.92;
    if (conv > 0) equipe.slice(0, 2).forEach((a, k) => arco(campinas, a, conv, ac && !k ? '#fff' : '#ffb84d', sai * (ac && k ? .3 : 1)));
    equipe.forEach((a, k) => agente(a, ss(1.5 + k * .07, 1.7 + k * .07, p) * sai * (a.ok || p < 2.6 ? 1 : 1 - ss(2.5, 2.8, p)), a.ok ? (ac && !k ? 2 : 1) : 0, a.nome, tempo));
    const r = ss(3.35, 3.8, p);
    if (r > 0) {
      const traco = (ate, cor, l, al) => { const f = naRota(ate); ctx.globalAlpha = al; ctx.strokeStyle = cor; ctx.lineWidth = l; ctx.lineJoin = ctx.lineCap = 'round'; ctx.beginPath(); rota.slice(0, f.i).concat(f).forEach((q, i) => { const [a, b] = S(q); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke(); ctx.globalAlpha = 1; };
      traco(1, '#0c0d0e', 9, r); traco(1, '#7a6440', 3, r); traco(dir, 'rgba(255,184,77,.22)', 14, r); traco(dir, '#ffcf85', 4, r);
      const c = naRota(dir), [cx, cy] = S(c), [ux, uy] = S(curitiba);
      disco(ux, uy, 6, '#fff'); rotulo('Curitiba', ux - 16, uy + 6, '#fff', r * (celular ? 1 : ss(W * .4, W * .46, ux)), 750, celular ? 15 : 18, 'right');
      if (dir < .985) { ctx.save(); ctx.globalAlpha = r; ctx.translate(cx, cy); ctx.rotate(c.ang); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120); g.addColorStop(0, 'rgba(255,250,230,.75)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(4, 0); ctx.arc(0, 0, 120, -.3, .3); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-11, -5.5, 22, 11, 4); ctx.fill(); ctx.fillStyle = '#ff4b33'; ctx.fillRect(-11, -5, 3, 3); ctx.fillRect(-11, 2, 3, 3); ctx.restore(); }
    }
    ctx.globalAlpha = o1; disco(x, y, 6, '#ffb84d'); ctx.globalAlpha = 1; rotulo('Campinas', x, y - 20, '#ffcf85', o1, 750, celular ? 15 : 18, 'center');
  }
};

/* Números que acompanham a estrada */
const nf = new Intl.NumberFormat('pt-BR'), estrada = () => {
  const k = Math.round(450 * dir), m = 390 + Math.round(390 * dir);
  $('km').textContent = nf.format(45200 + k); $('rod').textContent = k + ' km'; $('hora').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  document.querySelectorAll('[data-em]').forEach(e => e.classList.toggle('on', dir >= +e.dataset.em));
};
const ciclo = tempo => {
  pedido = 0; const dt = Math.min(60, tempo - ultimo || 16); ultimo = tempo; rolar(); alvo = quadro();
  const f = calmo || cam.ppd === undefined ? 1 : 1 - Math.exp(-dt / (p < .02 ? 330 : 120));
  if (cam.ppd === undefined) cam = {...alvo}; else { cam.ppd = Math.exp(mix(Math.log(cam.ppd), Math.log(alvo.ppd), f)); for (const k of ['x', 'y', 'fx', 'fy']) cam[k] = mix(cam[k], alvo[k], f); }
  if (!calmo && p < .5 && (!pulsos.length || tempo - pulsos.at(-1).t > 700)) { pulsos.push({i: Math.floor(Math.random() * N), t: tempo}); if (pulsos.length > 5) pulsos.shift(); }
  pintar(tempo); estrada(); if (visivel && !calmo) pedir();
};
const pedir = () => { if (!pedido) pedido = requestAnimationFrame(ciclo); };

/* Simulação com a cidade do visitante */
const campo = $('cidade'), lista = $('cidades'), saida = $('saida');
const achar = v => { const q = simples(v); if (!q) return -1; let i = chave.indexOf(q); if (i >= 0) return i; const c = []; for (let j = 0; j < N; j++) if (chave[j].startsWith(q)) c.push(j); return c.sort((a, b) => (BR[b] === 1) - (BR[a] === 1) || chave[a].length - chave[b].length)[0] ?? -1; };
const acionar = i => {
  const ord = []; for (let j = 0; j < N; j++) if (j !== i) ord.push([km(i, j), j]); ord.sort((a, b) => a[0] - b[0]);
  const ag = [['Carlos', 2, 1], ['Paulo', 5, 0, 'CNH vencida'], ['Marina', 9, 1], ['Renata', 16, 1], ['Tiago', 24, 0, 'Indisponível']].map(([nome, k, ok, motivo]) => { const [d, j] = ord[k]; return {nome, ok, motivo, km: d, c: nomes[j], ...pt(j), d: Math.hypot(X[j] - X[i], Y[j] - Y[i])}; });
  const alcance = Math.max(...ag.map(a => a.d)), vence = i % 2 ? 2 : 0; let f0 = -1;
  saida.hidden = false; saida.innerHTML = '<p class="st" role="status"></p><ul></ul>';
  const st = saida.firstChild, ul = saida.lastChild;
  sim = {i, ag, alcance, span: alcance * 2.7, t: performance.now(), vence, ult: 3, fase(t) {
    const f = t < .9 ? 0 : t < 2.8 ? 1 : t < 4.4 ? 2 : 3; if (f === f0) return; f0 = f;
    st.textContent = ['Localizando ' + nomes[i], 'Buscando os mais próximos', 'Convidando 3 agentes', `${ag[vence].nome} aceitou, a ${nf.format(ag[vence].km)} km em linha reta. Os outros convites foram encerrados.`][f];
    if (f === 1 || (f > 1 && !ul.children.length)) ag.forEach((a, k) => { const li = document.createElement('li'); li.style.animationDelay = calmo ? '0s' : k * .22 + 's'; if (!a.ok) li.className = 'fora'; const b = document.createElement('b'), s = document.createElement('span'), e = document.createElement('i'); b.textContent = a.nome; s.textContent = a.c; e.textContent = a.ok ? nf.format(a.km) + ' km' : a.motivo; li.append(b, s, e); ul.append(li); });
    if (f === 3) { ul.children[vence].classList.add('venceu'); $('depois').hidden = false; }
  }};
  campo.value = nomes[i]; $('erro').textContent = ''; $('depois').hidden = true; if (celular) { campo.blur(); scrollTo({top: 0, behavior: calmo ? 'auto' : 'smooth'}); } pedir();
};
campo.addEventListener('input', () => { const q = simples(campo.value); lista.replaceChildren(); if (q.length < 2) return; const r = []; for (let j = 0; j < N && r.length < 400; j++) if (chave[j].startsWith(q)) r.push(j); r.sort((a, b) => (BR[b] === 1) - (BR[a] === 1) || chave[a].length - chave[b].length).slice(0, 8).forEach(j => { const o = document.createElement('option'); o.value = nomes[j]; lista.append(o); }); });
$('acionar').addEventListener('submit', e => { e.preventDefault(); const i = achar(campo.value); if (i < 0) { $('erro').textContent = 'Não achei essa cidade. Confira o nome, por exemplo: Feira de Santana.'; campo.focus(); } else acionar(i); });
const proxima = e => { const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let m = 900, k = -1; for (let i = 0; i < N; i++) { const dx = X[i] * cam.ppd + cam.fx - cam.x * cam.ppd - mx, dy = Y[i] * cam.ppd + cam.fy - cam.y * cam.ppd - my, d = dx * dx + dy * dy; if (d < m) { m = d; k = i; } } return k; };
passos[0].addEventListener('pointermove', e => { sobre = e.pointerType === 'mouse' && !sim && !e.target.closest('form,a,h1,p,#saida') ? proxima(e) : -1; passos[0].style.cursor = sobre >= 0 ? 'pointer' : ''; if (calmo) pedir(); });
passos[0].addEventListener('pointerleave', () => sobre = -1);
passos[0].addEventListener('click', e => { if (e.target.closest('form,a,h1,p,button,#saida')) return; const k = proxima(e); if (k >= 0) acionar(k); });

medir(); pedir();
new ResizeObserver(() => { medir(); pedir(); }).observe(canvas); new ResizeObserver(() => { medir(); pedir(); }).observe(palco);
addEventListener('scroll', () => { if (calmo) pedir(); }, {passive: true});
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir(); }).observe(palco);
document.fonts.ready.then(() => { medir(); pedir(); });
}
