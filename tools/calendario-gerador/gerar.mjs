// Gera os papéis de parede de ontem até daqui a 14 dias (horário de Brasília), em todos os
// tamanhos de tela, um por pasta de data: <aaaa-mm-dd>/<largura>x<altura>.png.
// O Atalho do iPhone pede a pasta do dia de hoje, então não importa se a Action atrasa
// (o agendamento do GitHub chega a atrasar horas): o dia já está pronto desde antes.
// Também grava <largura>x<altura>.png na raiz com o dia de hoje, pro link antigo.
// Roda pela Action .github/workflows/calendario.yml, que publica no branch calendario-imagens.
// Uso: node gerar.mjs <pasta de saída>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { Cal } from '../../calendario/calendario.js';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const saida = process.argv[2] || 'saida';
const TZ = 'America/Sao_Paulo';
// os mesmos tamanhos do seletor da página (calendario/index.html)
const TAMANHOS = ['1179x2556', '1206x2622', '1290x2796', '1320x2868', '1170x2532', '1080x2400', '1440x3120'];

const require = createRequire(import.meta.url);
await initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm')));
const fontes = ['Bold', 'Black'].map(f => new Uint8Array(readFileSync(`${RAIZ}TRYClother-${f}.ttf`)));

const hoje = Cal.hojeEm(TZ);
const desenhar = (dia, w, h) => new Resvg(Cal.paraSVG(Cal.compor({ w, h, tz: TZ }, dia)),
  { font: { fontBuffers: fontes, defaultFontFamily: 'TRY Clother', loadSystemFonts: false } }).render().asPng();

const dias = [];
for (let d = -1; d <= 14; d++) {
  const dia = hoje + d, pasta = `${saida}/${Cal.isoDn(dia)}`;
  mkdirSync(pasta, { recursive: true });
  for (const t of TAMANHOS) {
    const [w, h] = t.split('x').map(Number), png = desenhar(dia, w, h);
    writeFileSync(`${pasta}/${t}.png`, png);
    if (d === 0) writeFileSync(`${saida}/${t}.png`, png);
  }
  dias.push(Cal.isoDn(dia));
  console.log(`${Cal.isoDn(dia)} · ${Cal.temaDoDia(dia).nome}`);
}
writeFileSync(`${saida}/hoje.json`, JSON.stringify({ data: Cal.isoDn(hoje), paleta: Cal.temaDoDia(hoje).nome, dias, tamanhos: TAMANHOS }, null, 2) + '\n');
