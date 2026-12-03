# Akaya Villa — site de refúgios com reserva online

Nova versão do site de hospedagem (antigo **KABANNAS Chalé MS**) com a identidade da **Akaya Villa — O despertar da natureza**. Conteúdo e seções seguem o mockup da marca: hero com a passarela na mata, faixa de diferenciais, "Refúgios exclusivos", "Natureza preservada" e "Paisagismo inspirador", comodidades, a seção **Momento com Cavalos** e a faixa final com o logo empilhado. Os efeitos de profundidade (papel rasgado e folhagem desfocada) foram mantidos.

> **Protótipo.** As reservas, os pagamentos e os depoimentos são **fictícios**. As fotos são ilustrativas (Unsplash), **exceto as dos cavalos**, que são reais. Nada é enviado a servidores: as reservas ficam salvas só no navegador de quem testa.

## Como abrir

Não precisa instalar nada. Basta abrir o `index.html` no navegador (Edge, Chrome, Firefox ou Safari).
Para publicar, envie a pasta inteira para qualquer hospedagem estática (GitHub Pages, Netlify, Vercel etc.).

### Site no ar (GitHub Pages)

<https://beyondbitsltda.github.io/KABANNAS-Chal-MS/> — publicado a partir da branch `main` (raiz do repositório). Cada push na `main` atualiza o site em cerca de 1 minuto. O arquivo `.nojekyll` faz o Pages servir os arquivos como estão.

### Versão publicada (prévia no claude.ai)

A prévia está em <https://claude.ai/artifact/7NhxiBb4MzCdDRe2tzEC9u> e começa visível só para o dono, que decide com quem compartilhar.
Esse ambiente não carrega imagens remotas, então a publicação usa a pasta `dist/` (ignorada pelo git), uma cópia do site com as fotos do Unsplash baixadas como JPEG locais. O código-fonte continua usando a CDN do Unsplash.
A localização é um cartão-link "Abrir no Google Maps" em vez de mapa embutido: funciona em qualquer hospedagem e não carrega rastreadores do Google até o clique.

## Seções (na ordem da página)

| # | Seção | Âncora | Origem do conteúdo |
|---|---|---|---|
| 1 | Hero "O melhor refúgio de natureza do Brasil" + 5 diferenciais | `#inicio` | Mockup |
| 2 | Refúgios exclusivos: reserva rápida, 3 acomodações, cenários e comodidades | `#acomodacoes` | Mockup + dados reais (preços e horários) |
| 3 | Momento com Cavalos (passeio a cavalo) | `#cavalos` | Post "Momento com Cavalos" + fotos reais |
| 4 | Experiências: decorações românticas e natureza | `#experiencias` | Site antigo |
| 5 | Gastronomia: kit café e espaços gourmet | `#gastronomia` | Site antigo |
| 6 | Depoimentos (polaroids) | `#depoimentos` | Ilustrativos |
| 7 | Galeria com lightbox | `#galeria` | Unsplash + fotos reais dos cavalos |
| 8 | Perguntas frequentes + contato e mapa | `#contato` | Site antigo |
| 9 | Faixa final "Mais que uma estadia…" | — | Mockup |

## Estrutura

```
index.html                    Página única (seções, modais e sprite com marca, cavalo, ícones e folhagens)
assets/css/styles.css         Design system: paleta, tipografia, componentes e responsivo
assets/js/config.js           CONTEÚDO EDITÁVEL: marca, contatos, preços, acomodações, extras, decorações e galeria
assets/js/app.js              Interface: cabeçalho, cards, detalhes, galeria/lightbox, mapa, parallax
assets/js/booking.js          Sistema de reservas (calendário, preços, extras, dados, sinal, "Minhas reservas")
assets/img/cavalos/           Fotos reais dos cavalos (otimizadas, sem metadados)
assets/img/logo-akaya.svg     Wordmark original vetorizado (A com a onda âmbar)
assets/img/favicon.svg        Monograma
```

## Identidade visual

- **Logo**: versão horizontal no cabeçalho (marca "Λ" + AKAYA VILLA + assinatura) e versão empilhada na faixa final, como no mockup e no post. A marca é o símbolo `#mark-akaya` do sprite.
- **Cavalo em traço dourado**: símbolo `#horse-line`, inspirado no post "Momento com Cavalos".

| Token | Cor | Uso |
|---|---|---|
| `--cacau` | `#4F2100` | Textos e botões escuros |
| `--ambar` | `#F09803` | Onda do logo, filetes e destaques |
| Dourado do mockup | `#F1D9A8` / `#E9B455` | Título do hero, ícones e botões `.btn-gold` |
| `--areia` | `#F8D5B5` | Superfícies quentes |
| `--linho` | `#FCF7F1` | Fundo da página |

Tipografia (Google Fonts): **Italiana** nos títulos, **Jost** no texto, no logo e nos preços, e **Cormorant Garamond** itálico em frases de destaque ("Momento com Cavalos", citações).

### Efeitos de profundidade

- **Papel rasgado** (`#torn-paper`): borda orgânica com fibra branca e sombra. As cores vêm de `--torn-front` e `--torn-rim`.
- **Folhagem fora de foco** (`#fol-fern`, `#fol-pine`, `#fol-cluster`): SVGs desfocados por CSS. A samambaia do hero atravessa o rasgo, como se estivesse colada à lente.
- **Parallax** no hero (`--sy`, em `app.js`). Fica desligado quando o sistema pede movimento reduzido.

## Sistema de reservas (demonstração)

1. **Datas** — acomodação e calendário de 2 meses com o preço de cada noite. Noites de segunda a quinta têm desconto. Noites ocupadas aparecem riscadas. Estadia máxima de 14 noites.
2. **Experiência** — extras: Kit Café da Manhã (R$ 50 por manhã) e **Passeio a cavalo** (valor a combinar), além da decoração romântica inclusa (6 temas + frase personalizada).
3. **Seus dados** — nome, e-mail, WhatsApp e consentimento LGPD (sem CPF).
4. **Pagamento** — sinal de 50% via Pix (QR ilustrativo) ou cartão (+5%, valor ilustrativo).
5. **Confirmação** — código `AKV-XXXXX`, pagamento simulado e resumo pelo WhatsApp. A mensagem já informa se o hóspede quer o passeio a cavalo.

O botão "Incluir na reserva" da seção de cavalos abre a reserva com o passeio já marcado.

## Como editar

Tudo em `assets/js/config.js`:

- **Acomodações**: `name`, `category`, `tagline`, `cover` (foto do card), `price`, `promoPrice`, `checkin` e `checkout`.
- **Passeio a cavalo**: `extras.horse`. Se tiver preço fixo, preencha `price` (hoje `null` = "a combinar").
- **Galeria**: itens com `id` (Unsplash) ou `src` (arquivo local).
- **Contato** e **regras de reserva**: blocos `contact` e `booking`.

## Antes de publicar de verdade

- [ ] **Confirmar os itens que vieram do mockup** e não existiam no site antigo: *piscina aquecida*, *gastronomia regional*, *atendimento personalizado* e o título "o melhor refúgio de natureza do Brasil".
- [ ] **Confirmar os detalhes do passeio a cavalo**: condutor, público iniciante, horário ao entardecer e valor.
- [ ] **Fotos com crianças** (como a do post "Momento com Cavalos") só com autorização por escrito dos responsáveis (LGPD, art. 14). Por isso ficaram fora do site.
- [ ] Substituir as fotos de banco de imagens por fotos reais das acomodações, da cachoeira, do jardim e da passarela.
- [ ] Substituir os depoimentos ilustrativos por avaliações reais.
- [ ] Conectar a um backend real de disponibilidade e pagamentos.
- [ ] Publicar a Política de Privacidade (LGPD) e remover o aviso de protótipo do rodapé.
