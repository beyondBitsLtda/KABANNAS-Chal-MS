# Akaya Villa — site de cabanas com reserva online

Nova versão do site de hospedagem romântica (antigo **KABANNAS Chalé MS**), agora com a identidade visual da **Akaya Villa — O despertar da natureza**. O layout segue a referência *Forest Whisper*: hero escuro com moldura arredondada, títulos finos escalonados, card translúcido, borda de papel rasgado e polaroids com depoimentos.

> **Protótipo.** As reservas, os pagamentos e os depoimentos são **fictícios**, e as fotos são ilustrativas (Unsplash). Nada é enviado a servidores: as reservas ficam salvas só no navegador de quem testa.

## Como abrir

Não precisa instalar nada. Basta abrir o `index.html` no navegador (Edge, Chrome, Firefox ou Safari).
Para publicar, envie a pasta inteira para qualquer hospedagem estática (GitHub Pages, Netlify, Vercel etc.).

## Estrutura

```
index.html                 Página única (seções, modais e sprite de ícones/logo)
assets/css/styles.css      Design system: paleta, tipografia, componentes e responsivo
assets/js/config.js        CONTEÚDO EDITÁVEL: marca, contatos, preços, acomodações, decorações e galeria
assets/js/app.js           Interface: cabeçalho, cards com carrossel, detalhes, galeria/lightbox, mapa
assets/js/booking.js       Sistema de reservas (calendário, preços, extras, dados, sinal, "Minhas reservas")
assets/img/logo-akaya.svg  Wordmark vetorizado a partir do logo oficial
assets/img/favicon.svg     Monograma (A com a onda âmbar)
assets/img/selo-akaya.jpg  Selo circular original do logo
```

## Identidade visual

| Token | Cor | Uso |
|---|---|---|
| `--cacau` | `#4F2100` | Wordmark, títulos, botões principais |
| `--ambar` | `#F09803` | Onda do logo — destaques e CTAs |
| `--areia` | `#F8D5B5` | Fundo do logo — superfícies quentes |
| `--ouro` | `#B8863B` | Aro dourado — ícones e detalhes |
| `--linho` | `#FCF7F1` | Fundo da página |

Tipografia (Google Fonts): **Italiana** nos títulos, **Jost** no texto e nos preços (geométrica como o logo) e **Cormorant Garamond** itálico nos detalhes.

### Efeitos de profundidade (fiéis à referência)

- **Papel rasgado** (`#torn-paper` no sprite do `index.html`): borda orgânica gerada por ruído, com fibra branca no corte e sombra projetada. Usa `preserveAspectRatio="slice"`, então não distorce em telas largas. As cores vêm de `--torn-front` e `--torn-rim`.
- **Folhagem fora de foco** (`#fol-fern`, `#fol-pine`, `#fol-cluster`): SVGs vetoriais desfocados por CSS (`.fol--near`, `--mid`, `--corner`, `--memories`, `--cta`). A samambaia `.fol--near` atravessa o rasgo e invade a área creme, como se estivesse colada à lente.
- **Parallax**: no hero, as folhagens sobem mais rápido que a página e a foto mais devagar (variável `--sy`, atualizada em `app.js`). Fica desligado quando o sistema pede movimento reduzido.
- **Composição do hero**: a foto é deslocada para a cabana ficar à direita, e uma cópia desfocada da própria foto preenche a lateral esquerda.

## Sistema de reservas (demonstração)

1. **Datas** — escolha da acomodação e calendário de 2 meses com o preço de cada noite. Noites de segunda a quinta usam a diária com desconto (ponto âmbar). Noites ocupadas aparecem riscadas; o dia de uma noite ocupada ainda pode ser usado como check-out. Estadia máxima de 14 noites.
2. **Experiência** — Kit Café da Manhã (opcional) e decoração romântica inclusa (6 temas + frase personalizada).
3. **Seus dados** — nome, e-mail, WhatsApp (com máscara), horário previsto de chegada e consentimento LGPD. Não pedimos CPF (minimização de dados).
4. **Pagamento** — sinal de 50% via Pix (QR e código *ilustrativos*) ou cartão (+5%, valor ilustrativo).
5. **Confirmação** — código `AKV-XXXXX`, botão "Simular pagamento do sinal" e envio do resumo pelo WhatsApp.

Em **Minhas reservas** o hóspede vê as pré-reservas deste navegador, simula o pagamento ou cancela (as noites voltam a ficar livres).

A ocupação "de outros hóspedes" é gerada de forma determinística (sempre a mesma para cada acomodação), mais concentrada em sextas e sábados.

### Regras de preço

- Diária por noite: seg a qui = `promoPrice`; sex, sáb e dom = `price`.
- Kit café: R$ 50 **por manhã** (quantidade = número de noites). *Premissa a confirmar — o site antigo dizia apenas "por casal".*
- Sinal = 50% do total; taxa do cartão aplicada sobre o sinal.

## Como editar

Tudo em `assets/js/config.js`:

- **Preços / horários**: `price`, `promoPrice`, `checkin`, `checkout` de cada item em `stays`.
- **Fotos**: troque os IDs do Unsplash em `images` (ou use URLs próprias ajustando a função `img`).
- **Contato**: bloco `contact` (WhatsApp só com dígitos e DDI).
- **Regras**: bloco `booking` (`depositPct`, `cardFeePct`, `maxNights`, `promoWeekdays`).

## Antes de publicar de verdade

- [ ] Substituir as fotos de banco de imagens pelas **fotos reais** de cada acomodação (fotos de estoque não podem representar o imóvel).
- [ ] Substituir os depoimentos ilustrativos por **avaliações reais** (Google, Airbnb, Booking).
- [ ] Confirmar valores: taxa do cartão, cobrança do kit café por manhã.
- [ ] Conectar a um backend real de disponibilidade/pagamentos (ex.: gateway com Pix dinâmico) em vez do `localStorage`.
- [ ] Publicar **Política de Privacidade** (LGPD) antes de coletar dados reais de hóspedes.
- [ ] Remover o aviso de protótipo do rodapé.
