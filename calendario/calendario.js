// Calendário MARATU: o ano em pontos, um por dia, com a paleta mudando todo dia.
// O mesmo código monta a imagem na página (canvas) e no gerador do link diário
// (Worker, SVG -> PNG). Mexeu aqui, as duas saídas mudam juntas.
// Sem DOM e sem dependência: roda no navegador e no Cloudflare Worker.

const DIA = 86400000;
const C = { azul:'#0E3272', azulc:'#2E6FC4', laranja:'#C8501A', areia:'#F0ECE4', preto:'#0D0D0B', dourado:'#D4960A' };

// Uma paleta por dia, sempre das cores da marca: [nome, fundo, dias passados, hoje].
// A ordem alterna claro/escuro pra dois dias seguidos nunca ficarem parecidos.
// Depende só da data, então o mesmo dia dá a mesma imagem em qualquer lugar.
const GIRO = [
  ['Maré',           C.azul,    C.areia,   C.laranja],
  ['Cajá',           C.areia,   C.laranja, C.azul],
  ['Mangue',         C.preto,   C.dourado, C.areia],
  ['Brasa',          C.laranja, C.areia,   C.preto],
  ['Fundo do mar',   C.azul,    C.dourado, C.areia],
  ['Maresia',        C.areia,   C.azul,    C.laranja],
  ['São João',       C.preto,   C.laranja, C.dourado],
  ['Dendê',          C.dourado, C.preto,   C.areia],
  ['Céu de Aracaju', C.azulc,   C.areia,   C.dourado],
  ['Areia',          C.areia,   C.preto,   C.laranja],
  ['Farol',          C.preto,   C.areia,   C.laranja],
  ['Barro',          C.laranja, C.preto,   C.areia],
  ['Pôr do sol',     C.dourado, C.azul,    C.laranja],
  ['Coqueiral',      C.azulc,   C.preto,   C.areia],
];

const LOGO = [
  'M38.05 19.28 32.47 0 0 0 0 23.92 31.53 29.14 0 29.14 0 53.57 32.47 53.57 32.47 29.94 38.13 47.91 43.71 29.94 43.71 53.57 76.11 53.57 76.11 0 43.71 0Z',
  'M78.37,0v23.85l32.55,4.93h-32.62v24.79h13.41c11.23,0,19.35-9.13,19.72-24.72l6.74,24.5v.22h32.4v-23.05l.07-.07L136.64,0h-58.28Z',
  'M223.28,15.08c0-11.23-7.39-15.08-26.02-15.08h-44.43l.14,53.57h32.33v-28.56c4.28.14,5.36,1.3,5.36,4.13v2.97h-5.36c3.62,16.89,17.69,21.46,29.28,21.46h8.05v-21.46h-28.99c21.82-1.23,29.65-5.36,29.65-17.03Z',
  'M225.54,0v23.85l32.55,4.93h-32.62v24.79h13.41c11.24,0,19.35-9.13,19.72-24.72l6.74,24.5v.22h32.4v-23.05l.07-.07-13.99-30.44h-58.28Z',
  'M299.99 26.38 318.25 26.38 318.25 53.57 350.58 53.57 350.58 26.38 368.92 26.38 368.92 0 299.99 0Z',
  'M407.71,0v21.53h-.87c-2.32,0-3.33-.87-3.33-4.2V0h-32.4v28.12c0,18.56,4.78,25.95,17.61,25.95,14.86,0,17.83-8.26,18.99-31.02v30.52h32.33V0h-32.33Z',
];
const LOGO_W = 440.04;

// ── datas como número de dia (UTC), pra não sofrer com fuso e horário de verão ──
const dn = (a, m, d) => Math.floor(Date.UTC(a, m, d) / DIA);           // m de 0 a 11
const deDn = n => { const d = new Date(n * DIA); return { a: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), sem: d.getUTCDay() }; };

// ── Sergipe no calendário: o dia comemorado aparece ao lado do ano ──
// [mês 1-12, dia, texto, ano de origem (0 = sem idade), foto em calendario/fotos/<foto>.jpg].
// Com ano, a linha soma a idade sozinha. Nesses dias o fundo fica preto e a foto entra no alto.
// Pesquisa de 03/12/2026; fontes na memória do projeto.
const DATAS = [
  [1, 1,  'Navegantes', 0, 'navegantes'],
  [1, 5,  'Zé Peixe', 1927, 'ze-peixe'],
  [1, 6,  'Taieiras', 0, 'taieiras'],
  [3, 17, 'Aracaju', 1855, 'aracaju'],
  [5, 27, 'Maria Feliciana', 1946, 'maria-feliciana'],
  [6, 11, 'Barco de Fogo', 0, 'barco-de-fogo'],
  [6, 23, 'São João', 0, 'sao-joao'],
  [6, 24, 'João Ribeiro', 1860, 'joao-ribeiro'],
  [7, 5,  'Bispo do Rosário', 0, 'bispo-do-rosario'],
  [7, 8,  'Sergipe', 1820, 'sergipe'],
  [7, 12, 'Beatriz Nascimento', 1942, 'beatriz-nascimento'],
  [7, 28, 'Angicos', 0, 'angicos'],
  [8, 22, 'Folclore', 0, 'folclore'],
  [9, 7,  'Parafusos', 0, 'parafusos'],
  [9, 17, 'Horácio Hora', 1853, 'horacio-hora'],
  [10, 24, 'Sergipanidade', 0, 'sergipanidade'],
  [10, 25, 'Vaqueiros', 0, 'vaqueiros'],
  [12, 8, 'Conceição', 0, 'conceicao'],
];
// Domingo de Páscoa (algoritmo de Meeus), base da Quaresma.
function pascoa(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4;
  const g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19*b + c - e - h + 15) % 30;
  const k = Math.floor(d / 4), l = (32 + 2*(c % 4) + 2*k - i - (d % 4)) % 7, m = Math.floor((b + 11*i + 22*l) / 451);
  const mes = Math.floor((i + l - 7*m + 114) / 31), dia = (i + l - 7*m + 114) % 31 + 1;
  return dn(a, mes - 1, dia);
}
const domingoN = (a, m, n) => { const p = dn(a, m, 1); return p + (7 - deDn(p).sem) % 7 + (n - 1) * 7; };
function datasMoveis(a) {
  return [
    [pascoa(a) - 35,    'Senhor dos Passos', 'senhor-dos-passos'], // 2º domingo da Quaresma, São Cristóvão
    [domingoN(a, 9, 2), 'Lambe-Sujos',       'lambe-sujos'],       // 2º domingo de outubro, Laranjeiras
    [domingoN(a, 9, 3), 'Divina Pastora',    'divina-pastora'],    // 3º domingo de outubro
  ];
}
// { texto, foto } do dia, ou null nos dias comuns
function dataDoDia(diaN) {
  const x = deDn(diaN);
  const fixo = DATAS.find(([m, d]) => m === x.m + 1 && d === x.d);
  if (fixo) { const [, , txt, ano, foto] = fixo; return { texto: ano ? `${txt}, ${x.a - ano} anos` : txt, foto }; }
  const movel = datasMoveis(x.a).find(([n]) => n === diaN);
  return movel ? { texto: movel[1], foto: movel[2] } : null;
}
const eventoDoDia = diaN => (dataDoDia(diaN) || {}).texto || '';
const fotoDoDia = diaN => { const e = dataDoDia(diaN); return e ? `fotos/${e.foto}.jpg` : ''; };
const isoDn = n => { const x = deDn(n); return `${x.a}-${String(x.m+1).padStart(2,'0')}-${String(x.d).padStart(2,'0')}`; };
function hojeEm(tz, agora = new Date()) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year:'numeric', month:'2-digit', day:'2-digit' })
      .formatToParts(agora).map(x => [x.type, x.value]));
    return dn(+p.year, +p.month - 1, +p.day);
  } catch { return dn(agora.getFullYear(), agora.getMonth(), agora.getDate()); }
}

// ── cores ──
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n>>16},${n>>8&255},${n&255},${a})`; };
const claro = hex => { const n = parseInt(hex.slice(1), 16); return (0.299*(n>>16) + 0.587*(n>>8&255) + 0.114*(n&255)) > 150; };
const sombra = hex => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v*.88).toString(16).padStart(2,'0'); return '#'+f(n>>16)+f(n>>8&255)+f(n&255); };
const paletaDoDia = diaN => GIRO[((diaN % GIRO.length) + GIRO.length) % GIRO.length];
function temaDoDia(diaN) {
  const [nome, bg, feito, hoje] = paletaDoDia(diaN), txt = claro(bg) ? C.preto : C.areia;
  return { nome, bg, bg2: sombra(bg), feito, falta: rgba(txt, claro(bg) ? .13 : .16), hoje, txt, sub: rgba(txt, .6), marca: hoje };
}

// ── configuração <-> link: só o tamanho da tela e o fuso ──
function cfgDeParams(sp) {
  return {
    w: Math.min(2000, Math.max(320, +sp.get('w') || 1179)),
    h: Math.min(4000, Math.max(480, +sp.get('h') || 2556)),
    tz: sp.get('tz') || 'America/Sao_Paulo',
  };
}
const paramsDeCfg = c => new URLSearchParams({ w: c.w, h: c.h, tz: c.tz }).toString();

// ── composição: devolve uma lista de formas, sem desenhar nada ──
function compor(cfg, hoje) {
  const W = +cfg.w, H = +cfg.h, u = W / 100, hj = deDn(hoje), foto = fotoDoDia(hoje);
  let T = temaDoDia(hoje);
  // dia com foto: fundo preto e foto em preto e branco; os destaques do dia continuam, trocando os que somem no preto
  if (foto) {
    const ok = c => c !== C.preto && c !== C.azul, feito = ok(T.feito) ? T.feito : C.areia;
    const hoje2 = ok(T.hoje) && T.hoje !== feito ? T.hoje : (feito === C.laranja ? C.dourado : C.laranja);
    T = { ...T, bg: C.preto, bg2: '#161614', feito, hoje: hoje2, falta: rgba(C.areia, .16), txt: C.areia, sub: rgba(C.areia, .6), marca: hoje2 };
  }
  const ini = dn(hj.a, 0, 1), dias = dn(hj.a + 1, 0, 1) - ini, n = hoje - ini;
  const falta = dias - n - 1, conta = falta === 0 ? 'último dia do ano' : falta === 1 ? 'falta 1 dia' : `faltam ${falta} dias`;
  const linha = `${conta} · ${Math.round(n / dias * 100)}%`;
  const out = [{ t:'fundo', c1:T.bg, c2:T.bg2 }];
  // a foto já vem pronta (tratada e com o degradê pro preto) e ocupa o alto, de 0 a 56% da altura
  if (foto) out.push({ t:'foto', src: foto, x: 0, y: 0, w: W, h: H*.56 });

  // grade corrida de 15 colunas na área livre abaixo do relógio do sistema
  const box = { x: u*9, y: H*.355, w: W - u*18, h: H*.47 }, cols = 15, linhas = Math.ceil(dias / cols);
  const passo = Math.min(box.w / cols, box.h / linhas);
  const x0 = box.x + (box.w - passo*cols)/2 + passo/2, y0 = box.y + (box.h - passo*linhas)/2 + passo/2;
  for (let i = 0; i < dias; i++) {
    const tipo = i < n ? 'feito' : i === n ? 'hoje' : 'falta';
    out.push({ t:'ponto', x: x0 + (i % cols)*passo, y: y0 + Math.floor(i / cols)*passo, r: passo*.3, tipo, cor: T[tipo] });
  }

  const yLinha = box.y + box.h + H*.045;
  const ev = eventoDoDia(hoje);
  out.push({ t:'texto', s:(ev ? `${hj.a} · ${ev}` : `${hj.a}`).toUpperCase(), x:W/2, y:yLinha - u*5.4, tam:u*2.6, cor:T.sub, peso:900, esp:u*.4 });
  out.push({ t:'texto', s:linha, x:W/2, y:yLinha, tam:u*3.6, cor:T.txt, peso:700, esp:u*.05 });
  const lw = u*16; out.push({ t:'logo', x: W/2 - lw/2, y: H*.905, w: lw, cor: T.marca });
  return { W, H, tema: T, linha, formas: out };
}

// ── saída 1: canvas (página) ──
// cobre a caixa sem distorcer, alinhando embaixo (a foto termina no preto exato do fundo)
function cobrir(iw, ih, f) { const k = Math.max(f.w / iw, f.h / ih), w = iw*k, h = ih*k; return { x: f.x + (f.w - w)/2, y: f.y + f.h - h, w, h }; }
// fotos: { 'fotos/x.jpg': HTMLImageElement já carregada }. Sem a imagem, a foto fica de fora.
function pintarCanvas(ctx, { W, H, formas }, familia = 'Clother', fotos = {}) {
  for (const f of formas) {
    if (f.t === 'foto') { const im = fotos[f.src]; if (im && im.naturalWidth) { const c = cobrir(im.naturalWidth, im.naturalHeight, f); ctx.save(); ctx.beginPath(); ctx.rect(f.x, f.y, f.w, f.h); ctx.clip(); ctx.drawImage(im, c.x, c.y, c.w, c.h); ctx.restore(); } continue; }
    if (f.t === 'fundo') { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, f.c1); g.addColorStop(1, f.c2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    else if (f.t === 'ponto') {
      ctx.fillStyle = f.cor; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI*2); ctx.fill();
      if (f.tipo === 'hoje') { ctx.strokeStyle = f.cor; ctx.lineWidth = f.r*.32; ctx.beginPath(); ctx.arc(f.x, f.y, f.r*1.75, 0, Math.PI*2); ctx.stroke(); }
    }
    else if (f.t === 'texto') {
      ctx.font = `${f.peso} ${f.tam}px ${familia}, system-ui, sans-serif`;
      ctx.fillStyle = f.cor; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${f.esp}px`;
      ctx.fillText(f.s, f.x, f.y);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
    else if (f.t === 'logo') { const s = f.w / LOGO_W; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s, s); ctx.fillStyle = f.cor; LOGO.forEach(d => ctx.fill(new Path2D(d))); ctx.restore(); }
  }
}

// ── saída 2: SVG (gerador do link diário) ──
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const n2 = v => Math.round(v * 100) / 100;
const pintura = cor => { const m = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(cor); return m ? `fill="rgb(${m[1]},${m[2]},${m[3]})" fill-opacity="${m[4]}"` : `fill="${cor}"`; };
// fotos: { 'fotos/x.jpg': 'data:image/jpeg;base64,...' }. Sem o mapa, usa o caminho relativo.
function paraSVG({ W, H, formas }, familia = 'TRY Clother', fotos = {}) {
  const p = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`];
  for (const f of formas) {
    if (f.t === 'foto') { p.push(`<svg x="${n2(f.x)}" y="${n2(f.y)}" width="${n2(f.w)}" height="${n2(f.h)}" viewBox="0 0 900 1093" preserveAspectRatio="xMidYMax slice"><image href="${esc(fotos[f.src] || f.src)}" width="900" height="1093"/></svg>`); continue; }
    if (f.t === 'fundo') p.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f.c1}"/><stop offset="1" stop-color="${f.c2}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`);
    else if (f.t === 'ponto') {
      p.push(`<circle cx="${n2(f.x)}" cy="${n2(f.y)}" r="${n2(f.r)}" ${pintura(f.cor)}/>`);
      if (f.tipo === 'hoje') p.push(`<circle cx="${n2(f.x)}" cy="${n2(f.y)}" r="${n2(f.r*1.75)}" fill="none" stroke="${f.cor}" stroke-width="${n2(f.r*.32)}"/>`);
    }
    else if (f.t === 'texto') {
      // o Black vem numa família própria no arquivo da fonte
      const fam = f.peso >= 900 ? `${familia} Black` : familia;
      p.push(`<text x="${n2(f.x)}" y="${n2(f.y)}" font-family="${fam}" font-weight="${f.peso}" font-size="${n2(f.tam)}" letter-spacing="${n2(f.esp)}" text-anchor="middle" ${pintura(f.cor)}>${esc(f.s)}</text>`);
    }
    else if (f.t === 'logo') p.push(`<g transform="translate(${n2(f.x)} ${n2(f.y)}) scale(${f.w / LOGO_W})" fill="${f.cor}">${LOGO.map(d => `<path d="${d}"/>`).join('')}</g>`);
  }
  p.push('</svg>');
  return p.join('');
}

export const Cal = { DIA, GIRO, dn, deDn, isoDn, hojeEm, paletaDoDia, temaDoDia, eventoDoDia, fotoDoDia, dataDoDia, cfgDeParams, paramsDeCfg, compor, pintarCanvas, paraSVG };
