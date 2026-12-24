# MARATU Estúdio

Online shop and back office of a design and 3D printing studio in Aracaju, Brazil. Live at [maratu.com.br](https://maratu.com.br).

[Em português](#em-português)

<p>
  <img src=".github/img/shop.webp" width="72%" alt="Shop page with a lamp, an incense holder and two clocks, each with its price">
  <img src=".github/img/product.webp" width="26.4%" alt="Page of the Relógio Farol clock on a phone">
</p>

## What it does

**Shop.** The catalogue comes from the database, and each product has its own page, rendered on the server. The cart closes the whole order in one WhatsApp message.

**Posters on the wall.** Customers open the phone camera and see the poster on their own wall, at real size, with no app to install.

**Authenticity seal.** A QR code opens the certificate of that specific unit.

**Back office.** Cash register, orders, calendar, contacts, newsletter, the 3D printer, and site and Instagram numbers in one panel.

**Automatic entries.** An hourly job brings Pix and Mercado Pago payments into the cash register. It skips duplicates, transfers between the studio's own accounts and payouts already counted.

## How it is built

Plain HTML, CSS and JavaScript on GitHub Pages. Cloudflare Workers, D1 and R2 run the API, the database and the images.

The work is done with AI, in Claude Code. The publishing routine has three steps:

1. Tests open the shop and the back office in a real browser.
2. A reviewer agent reads the change and checks click tracking, brand fonts, touch targets and image weight.
3. The shop test runs again on the live address.

A [scheduled check](.github/workflows/uptime.yml) confirms that the site and the API are up.

The API code and the business data are not in this repository.

## Who runs it

Raphael Nascimento handles operations and management, and built these systems with AI. [Website](https://raphaelnascimento.com) and [LinkedIn](https://www.linkedin.com/in/raphaelnascimento96).

---

## Em português

Loja online e painel de gestão de um estúdio de design e impressão 3D em Aracaju. No ar em [maratu.com.br](https://maratu.com.br).

### O que faz

**Loja.** O catálogo vem do banco de dados, e cada produto tem página própria, montada no servidor. O carrinho fecha o pedido inteiro em uma mensagem no WhatsApp.

**Pôster na parede.** O cliente abre a câmera do celular e vê o pôster na parede dele, em tamanho real, sem instalar aplicativo.

**Selo de autenticidade.** Um QR code abre o certificado daquela unidade.

**Painel de gestão.** Caixa, pedidos, agenda, contatos, newsletter, a impressora 3D e os números do site e do Instagram na mesma tela.

**Entradas automáticas.** De hora em hora, o Pix e os pagamentos do Mercado Pago entram no caixa. Lançamento repetido, transferência entre contas do estúdio e repasse já contado ficam de fora.

### Como é feito

HTML, CSS e JavaScript puros no GitHub Pages. A API, o banco e as imagens rodam na Cloudflare, com Workers, D1 e R2.

O trabalho é feito com IA, no Claude Code. A rotina de publicação tem três passos:

1. Testes abrem a loja e o painel num navegador de verdade.
2. Um agente revisor lê a mudança e confere medição de cliques, fontes da marca, área de toque e peso das imagens.
3. O teste da loja roda de novo no endereço que está no ar.

Uma [checagem agendada](.github/workflows/uptime.yml) confirma que o site e a API estão no ar.

O código da API e os dados do negócio não ficam neste repositório.

### Quem cuida

Raphael Nascimento cuida da operação e da gestão, e desenvolveu estes sistemas com IA. [Site](https://raphaelnascimento.com) e [LinkedIn](https://www.linkedin.com/in/raphaelnascimento96).
