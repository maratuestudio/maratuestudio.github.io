// Gerador do papel de parede do dia — Calendário MARATU.
// GET /hoje.png?<config>  -> PNG do dia (o Atalho do iPhone chama este link toda madrugada)
// GET /hoje.svg?<config>  -> mesmo desenho em SVG, pra conferir
// A config é a mesma que a página monta (veja paramsDeCfg em calendario/calendario.js).
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm';
import { Cal } from '../../../calendario/calendario.js';

const SITE = 'https://maratu.com.br'; // onde ficam as fontes (troque com a variável FONTES pra testar)
let pronto = null, fontes = null;
const V = 4; // suba quando mudar o desenho: troca a chave do cache no mesmo dia
// só os tamanhos do seletor da página e fusos IANA válidos
const TAMANHOS = new Set(['1179x2556', '1206x2622', '1290x2796', '1320x2868', '1170x2532', '1080x2400', '1440x3120']);
function limpar(sp) {
  // tamanhos da lista passam direto; o Atalho manda o tamanho real da tela, que vale se for plausível
  const t = `${sp.get('w')}x${sp.get('h')}`, nw = Math.round(+sp.get('w')), nh = Math.round(+sp.get('h'));
  const [w, h] = TAMANHOS.has(t) ? t.split('x').map(Number)
    : (nw >= 600 && nw <= 2000 && nh >= 1000 && nh <= 4000 && nh > nw) ? [nw, nh] : [1179, 2556];
  let tz = sp.get('tz') || '';
  try { if (tz.length > 40 || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(tz)) throw 0; new Intl.DateTimeFormat('en', { timeZone: tz }); }
  catch { tz = 'America/Sao_Paulo'; }
  // ?data=AAAA-MM-DD desenha outro dia (prévia e teste); fora disso, hoje no fuso da pessoa
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(sp.get('data') || '');
  const anoAtual = new Date().getUTCFullYear(); // só o ano corrente e os vizinhos: evita gerar imagens à toa
  return { w, h, tz, data: d && Math.abs(+d[1] - anoAtual) <= 1 ? [+d[1], +d[2] - 1, +d[3]] : null };
}

// foto do dia (só nas datas de Sergipe), em data URI pro resvg
async function fotoDataURI(site, src) {
  const r = await fetch(`${site}/calendario/${src}`, { cf: { cacheTtl: 86400 * 7 } });
  if (!r.ok) throw new Error(`foto ${src}: ${r.status}`);
  const b = new Uint8Array(await r.arrayBuffer());
  let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return `data:image/jpeg;base64,${btoa(bin)}`;
}

// tamanho pronto mais parecido: primeiro a proporção da tela, depois a largura
function tamanhoPronto(w, h) {
  let melhor = null, nota = Infinity;
  for (const t of TAMANHOS) { const [tw, th] = t.split('x').map(Number), n = Math.abs(tw/th - w/h) * 10 + Math.abs(tw - w) / 1000; if (n < nota) { nota = n; melhor = t; } }
  return melhor;
}

async function preparar(site) {
  if (!pronto) pronto = (async () => {
    await initWasm(resvgWasm);
    fontes = await Promise.all(['Bold', 'Black'].map(async f => {
      const r = await fetch(`${site}/TRYClother-${f}.ttf`, { cf: { cacheTtl: 86400 * 30 } });
      if (!r.ok) throw new Error(`fonte ${f}: ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    }));
  })().catch(e => { pronto = null; throw e; });
  return pronto;
}

// segundos até a próxima meia-noite no fuso da pessoa (o cache vence quando o dia vira)
function ateMeiaNoite(tz) {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    return Math.max(60, 86400 - ((+p.hour % 24) * 3600 + +p.minute * 60 + +p.second));
  } catch { return 3600; }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const cors = { 'Access-Control-Allow-Origin': '*' };
    if (url.pathname === '/' ) return new Response('Calendário MARATU: use /hoje.png?w=1179&h=2556&tz=America/Sao_Paulo', { headers: { 'content-type': 'text/plain; charset=utf-8', ...cors } });
    const png = url.pathname === '/hoje.png', svg = url.pathname === '/hoje.svg';
    // envio das imagens prontas (só com o segredo)
    if (url.pathname === '/envio' && req.method === 'PUT') {
      if (!env.UPLOAD_TOKEN || req.headers.get('authorization') !== `Bearer ${env.UPLOAD_TOKEN}`) return new Response('Não autorizado', { status: 401 });
      const k = url.searchParams.get('k') || '', tam = +req.headers.get('content-length') || 0;
      if (!/^\d{3,4}x\d{3,4}\/\d{4}-\d{2}-\d{2}\.png$/.test(k) || !TAMANHOS.has(k.split('/')[0])) return new Response('Chave inválida', { status: 400 });
      if (!tam || tam > 8e6) return new Response('Tamanho inválido', { status: 413 });
      try { await env.IMGS.put(k, req.body, { httpMetadata: { contentType: 'image/png' } }); }
      catch (e) { return new Response(`Falhou ao gravar (${e.message})`, { status: 502 }); }
      return new Response('ok');
    }
    if (!png && !svg) return new Response('Não encontrado', { status: 404, headers: cors });
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método não aceito', { status: 405, headers: { Allow: 'GET, HEAD', ...cors } });

    const cfg = limpar(url.searchParams);
    { const [tw, th] = tamanhoPronto(cfg.w, cfg.h).split('x').map(Number); cfg.w = tw; cfg.h = th; } // só os 7 tamanhos prontos: cache e R2 sempre batem
    const hoje = cfg.data ? Cal.dn(...cfg.data) : Cal.hojeEm(cfg.tz);
    const validade = ateMeiaNoite(cfg.tz);

    // a chave do cache leva a data: no dia seguinte é outra imagem
    const chave = new Request(`${url.origin}${url.pathname}?${Cal.paramsDeCfg(cfg)}&d=${Cal.isoDn(hoje)}&v=${V}`); // ?data cai na mesma chave do dia pedido
    const cache = caches.default;
    const guardado = await cache.match(chave);
    if (guardado) return guardado;

    // 1º caminho: a imagem já desenhada no R2 (leve, cabe em qualquer plano)
    if (png && env.IMGS) {
      const k = `${cfg.w}x${cfg.h}/${Cal.isoDn(hoje)}.png`;
      const obj = await env.IMGS.get(k).catch(() => null);
      if (obj) {
        const r = new Response(obj.body, { headers: { 'content-type': 'image/png', 'Cache-Control': `public, max-age=${validade}`, 'Content-Disposition': `inline; filename="maratu-calendario-${Cal.isoDn(hoje)}.png"`, ...cors } });
        ctx.waitUntil(cache.put(chave, r.clone()));
        return r;
      }
    }
    // 2º caminho (reserva): desenhar na hora
    const site = env.FONTES || SITE, d = Cal.compor(cfg, hoje), src = Cal.fotoDoDia(hoje), fotos = {};
    if (src && png) {
      try { fotos[src] = await fotoDataURI(site, src); }
      catch (e) { return new Response(`Não deu pra carregar a foto do dia (${e.message}). Tente de novo em instantes.`, { status: 503, headers: cors }); }
    }
    const desenho = Cal.paraSVG(d, 'TRY Clother', src && !png ? { [src]: `${site}/calendario/${src}` } : fotos);
    let resp;
    if (svg) resp = new Response(desenho, { headers: { 'content-type': 'image/svg+xml; charset=utf-8' } });
    else {
      try { await preparar(site); }
      catch (e) { return new Response(`Não deu pra carregar as fontes (${e.message}). Tente de novo em instantes.`, { status: 503, headers: cors }); }
      let img;
      try { img = new Resvg(desenho, { font: { fontBuffers: fontes, defaultFontFamily: 'TRY Clother', loadSystemFonts: false } }).render().asPng(); }
      catch (e) { return new Response(`Não deu pra desenhar a imagem (${e.message}).`, { status: 500, headers: cors }); }
      resp = new Response(img, { headers: { 'content-type': 'image/png' } });
    }
    resp.headers.set('Cache-Control', `public, max-age=${validade}`);
    resp.headers.set('Content-Disposition', `inline; filename="maratu-calendario-${Cal.isoDn(hoje)}.${png ? 'png' : 'svg'}"`);
    for (const [k, v] of Object.entries(cors)) resp.headers.set(k, v);
    ctx.waitUntil(cache.put(chave, resp.clone()));
    return resp;
  },
};
