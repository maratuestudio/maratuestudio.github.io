// Desenha as imagens do calendário com antecedência e manda pro R2 (o Worker só entrega o arquivo).
// Uso: node gera-imagens.mjs [de AAAA-MM-DD] [até AAAA-MM-DD]   (padrão: hoje até 120 dias à frente)
// O segredo de envio fica no Keychain: security find-generic-password -a maratu -s maratu-calendario-upload -w
import { Cal } from '../../calendario/calendario.js';
import { Resvg } from '@resvg/resvg-js';
import fs from 'fs';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ENVIO = 'https://maratu-calendario.raphaelnascimento.workers.dev/envio';
const TAMANHOS = ['1179x2556', '1206x2622', '1290x2796', '1320x2868', '1170x2532', '1080x2400', '1440x3120'];
// --mensal: roda no máximo uma vez com sucesso por mês. O launchd chama todo dia e quando o Mac liga;
// enquanto o mês não tiver uma rodada boa, tenta de novo. A marca só é gravada no sucesso.
const MARCA = `${process.env.HOME}/Library/Application Support/maratu-calendario/ultimo-mes`;
const MES = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).slice(0, 7);
const MENSAL = process.argv.includes('--mensal');
if (MENSAL) {
  try { if (fs.readFileSync(MARCA, 'utf8').trim() === MES) { console.log(`${new Date().toISOString()} ${MES} já gerado, nada a fazer`); process.exit(0); } } catch {}
  process.argv = process.argv.filter(a => a !== '--mensal');
}
const TOKEN = execSync('security find-generic-password -a maratu -s maratu-calendario-upload -w').toString().trim();
const FONTES = ['Bold', 'Black'].map(f => `${RAIZ}TRYClother-${f}.ttf`);

const iso = s => { const [a, m, d] = s.split('-').map(Number); return Cal.dn(a, m - 1, d); };
const hoje = Cal.hojeEm('America/Sao_Paulo');
const de = process.argv[2] ? iso(process.argv[2]) : hoje - 1;
const ate = process.argv[3] ? iso(process.argv[3]) : hoje + 120;

const fotos = {};
const fotoURI = src => fotos[src] ??= 'data:image/jpeg;base64,' + fs.readFileSync(`${RAIZ}calendario/${src}`).toString('base64');

const fila = [];
for (let n = de; n <= ate; n++) for (const t of TAMANHOS) fila.push([n, t]);
let feitos = 0, falhas = 0;
async function trabalhador() {
  while (fila.length) {
    const [n, t] = fila.shift(), [w, h] = t.split('x').map(Number), src = Cal.fotoDoDia(n);
    const svg = Cal.paraSVG(Cal.compor({ w, h, tz: 'America/Sao_Paulo' }, n), 'TRY Clother', src ? { [src]: fotoURI(src) } : {});
    const png = new Resvg(svg, { font: { fontFiles: FONTES, defaultFontFamily: 'TRY Clother', loadSystemFonts: false } }).render().asPng();
    for (let tentativa = 1; ; tentativa++) {
      try {
        const r = await fetch(`${ENVIO}?k=${t}/${Cal.isoDn(n)}.png`, { method: 'PUT', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'image/png' }, body: png });
        if (!r.ok) throw new Error(r.status);
        break;
      } catch (e) { if (tentativa >= 3) { falhas++; console.error('falhou', t, Cal.isoDn(n), e.message); break; } await new Promise(r => setTimeout(r, 2000 * tentativa)); }
    }
    if (++feitos % 50 === 0) console.log(`${feitos} imagens (${Cal.isoDn(n)})`);
  }
}
await Promise.all(Array.from({ length: 4 }, trabalhador));
console.log(`pronto: ${feitos} imagens de ${Cal.isoDn(de)} a ${Cal.isoDn(ate)}, ${falhas} falhas`);
if (falhas) process.exit(1);
if (MENSAL) { fs.mkdirSync(MARCA.replace(/\/[^/]+$/, ''), { recursive: true }); fs.writeFileSync(MARCA, MES); console.log(`${new Date().toISOString()} marca gravada: ${MES}`); }
