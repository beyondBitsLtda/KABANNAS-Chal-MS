/* ==========================================================================
   AKAYA VILLA — Configuração e conteúdo do site
   Tudo o que muda com frequência (preços, fotos, contatos, textos) fica aqui.
   ========================================================================== */
(function () {
  'use strict';

  var UNSPLASH = 'https://images.unsplash.com/photo-';

  /** Monta a URL de uma imagem do Unsplash (CDN com redimensionamento sob demanda). */
  function img(id, w, h, q) {
    var url = UNSPLASH + id + '?auto=format&fit=crop&w=' + (w || 1600) + '&q=' + (q || 80);
    return h ? url + '&h=' + h : url;
  }

  /** srcset responsivo para a mesma foto. */
  function srcset(id, ratio) {
    return [480, 800, 1200, 1800].map(function (w) {
      return img(id, w, ratio ? Math.round(w * ratio) : null) + ' ' + w + 'w';
    }).join(', ');
  }

  window.AKAYA = window.AKAYA || {};

  window.AKAYA.config = {
    brand: {
      name: 'Akaya Villa',
      tagline: 'O despertar da natureza',
      city: 'Campo Grande • MS'
    },

    contact: {
      whatsapp: '5567992565023',              // somente dígitos, com DDI
      whatsappLabel: '(67) 99256-5023',
      instagram: 'chaledolagoms',
      address: 'R. Fluviópolis, S/N — Quadra 111, Lote 17',
      district: 'Parque Atlântico, Campo Grande — MS',
      mapsQuery: 'R. Fluviópolis, S/N Quadra 111 Lote 17 Parque Atlântico Campo Grande MS'
    },

    booking: {
      depositPct: 50,             // sinal para garantir a reserva
      cardFeePct: 5,              // acréscimo no cartão (valor ilustrativo)
      maxNights: 14,
      promoWeekdays: [1, 2, 3, 4], // noites de segunda a quinta com desconto
      storageKey: 'akaya.reservas.v1',
      monthsAhead: 12
    },

    extras: {
      breakfast: {
        id: 'cafe',
        name: 'Kit Café da Manhã',
        price: 50,
        unit: 'por casal, por manhã',
        desc: 'Pó de café, cappuccino, sachês de açúcar, suco de laranja e croissants fresquinhos, assados na hora pelo próprio hóspede.',
        image: img('1555507036-ab1f4038808a', 400, 400)
      },
      horse: {
        id: 'cavalo',
        name: 'Passeio a cavalo',
        price: null,                 // null = valor a combinar com a equipe
        unit: 'valor a combinar',
        desc: 'Passeio guiado pelos campos ao entardecer, no ritmo de vocês. A equipe confirma horário e valor pelo WhatsApp.',
        image: 'assets/img/cavalos/cavalo-rosilho.jpg'
      }
    },

    decorations: [
      { id: 'escapada', name: 'Escapada Romântica', desc: 'Pétalas de rosas espalhadas e balão de coração.' },
      { id: 'casa-comigo', name: 'Casa Comigo', desc: 'Pétalas de rosas na cama, balão de coração e a frase', phrase: 'CASA COMIGO' },
      { id: 'namora-comigo', name: 'Namora Comigo', desc: 'Pétalas de rosas na cama, balão de coração e a frase', phrase: 'NAMORA COMIGO' },
      { id: 'aniversario', name: 'Feliz Aniversário', desc: 'Pétalas de rosas na cama e balão de coração com a frase', phrase: 'FELIZ ANIVERSÁRIO' },
      { id: 'bodas', name: 'Aniversário de Casamento e Namoro', desc: 'Pétalas de rosas espalhadas na cama e balão de coração.' },
      { id: 'surpresa', name: 'Surpresas Românticas', desc: 'Pétalas de rosas, balão de coração e uma frase escolhida por vocês.', custom: true }
    ],

    stays: [
      {
        id: 'san-francisco',
        name: 'Chalé San Francisco',
        type: 'Chalé',
        category: 'Cabana premium',
        tagline: 'Conforto, natureza e privacidade.',
        cover: { id: '1601918774946-25832a4be0d6', alt: 'Cabana A-frame iluminada entre pinheiros ao anoitecer' },
        icon: 'mark-akaya',
        price: 760,
        promoPrice: 660,
        checkin: '18h',
        checkout: '15h',
        short: 'Chalé em madeira com pé-direito duplo, janelões para a mata e hidromassagem — o aconchego clássico para noites a dois.',
        description: 'Madeira, luz natural e silêncio. O Chalé San Francisco combina pé-direito duplo e janelões voltados para a mata com uma sala acolhedora e hidromassagem. Do lado de fora, pergolado com mesa, rede e fire pit para terminar a noite sob as estrelas.',
        highlights: ['Hidromassagem', 'Internet', 'Decoração romântica', 'Fire pit'],
        images: [
          { id: '1587061949409-02df41d5e562', alt: 'Chalé de madeira entre árvores altas' },
          { id: '1611892440504-42a792e24d32', alt: 'Suíte em madeira com luz quente e vista para o jardim' },
          { id: '1595521624992-48a59aef95e3', alt: 'Chalé com varanda de madeira na floresta' },
          { id: '1620626011761-996317b8d101', alt: 'Banheira branca cercada de plantas' },
          { id: '1475483768296-6163e08872a1', alt: 'Fogueira acesa ao anoitecer' }
        ],
        groups: [
          { title: 'Cozinha equipada', icon: 'i-pot', items: ['Fogão, forno, geladeira e micro-ondas', 'Churrasqueira com grelha (traga o carvão)', 'Sanduicheira', 'Forma para assar pizza', 'Baldinho para bebidas (traga o gelo)'] },
          { title: 'Higiene & conforto', icon: 'i-bath', items: ['Hidromassagem', 'Roupões de banho e roupões plush', 'Pantufas e toalhas de banho', 'Sabonete, espuma e sais de banho', 'Escova e pasta de dente', 'Shampoo e condicionador', 'Lenha, acendedor e pastilhas de álcool sólido'] },
          { title: 'Área externa', icon: 'i-fire', items: ['Pergolado com mesa', 'Rede', 'Fire pit'] }
        ],
        tips: ['Traga roupa de banho — aproveite a ducha ao ar livre em meio à natureza.', 'Use tênis confortáveis para a caminhada até o lago.']
      },
      {
        id: 'pyramid',
        name: 'Glamping Pyramid',
        type: 'Glamping',
        category: 'Glamping',
        tagline: 'Uma noite mágica sob as estrelas.',
        cover: { id: '1537905569824-f89f14cceb68', alt: 'Tenda iluminada sob o céu estrelado' },
        icon: 'i-pyramid',
        price: 790,
        promoPrice: 680,
        checkin: '14h',
        checkout: '11h',
        short: 'Pirâmide de vidro sob as copas das árvores: durma olhando a mata e acorde com a luz filtrada pelas folhas.',
        description: 'Glamping com conforto de hotel: estrutura em pirâmide com paredes de vidro, cortinas leves e hidromassagem. Cozinha prática com air fryer e cafeteira, Alexa para a trilha sonora da noite e ducha ao ar livre em meio à natureza.',
        highlights: ['Hidromassagem', 'Internet', 'Decoração romântica', 'Alexa'],
        images: [
          { id: '1504280390367-361c6d9f38f4', alt: 'Vista da mata a partir da entrada de uma tenda iluminada' },
          { id: '1578683010236-d716f9a3f461', alt: 'Quarto com paredes de vidro voltado para a natureza' },
          { id: '1537905569824-f89f14cceb68', alt: 'Tenda iluminada sob o céu estrelado' },
          { id: '1419242902214-272b3f66ee7a', alt: 'Céu estrelado em tons de violeta' },
          { id: '1474722883778-792e7990302f', alt: 'Taça de vinho tinto com uvas' }
        ],
        groups: [
          { title: 'Cozinha', icon: 'i-pot', items: ['Fogão, forno, frigobar e micro-ondas', 'Air fryer e churrasqueira com grelha', 'Cafeteira (pó e açúcar inclusos)', 'Tostadeira, sanduicheira e baldinho'] },
          { title: 'Conforto', icon: 'i-bath', items: ['Hidromassagem', 'Alexa', 'Roupões plush e pantufas', 'Toalhas, sabonete, espuma e sais', 'Escova e pasta de dente', 'Lenha e fósforos'] }
        ],
        tips: ['Traga um isopor térmico para complementar o frigobar.', 'Roupa de banho para a ducha ao ar livre.', 'Tênis para a caminhada até o lago.']
      },
      {
        id: 'cabana-mata',
        name: 'Cabana da Mata',
        type: 'Cabana',
        category: 'Banheira & hidro',
        tagline: 'Relaxamento com vista exclusiva para a mata.',
        cover: { id: '1600566752355-35792bedcfea', alt: 'Banheira diante de uma janela aberta para as árvores' },
        icon: 'i-bath',
        price: 890,
        promoPrice: 790,
        checkin: '16h',
        checkout: '13h',
        short: 'Cabana entre as árvores com banheira de frente para a natureza, cozinha completa e mesa para dois.',
        description: 'Escondida na mata, a Cabana da Mata é o refúgio mais completo: banheira com vista para a natureza, hidromassagem, cozinha equipada com Dolce Gusto e mesa para dois dentro da cabana. Na área externa, fire pit, rede e pergolado com Alexa.',
        highlights: ['Hidromassagem', 'Banheira com vista', 'Internet', 'Decoração romântica'],
        images: [
          { id: '1525113990976-399835c43838', alt: 'Cabana A-frame escura iluminada por cordões de luz' },
          { id: '1600566752355-35792bedcfea', alt: 'Banheiro escuro com banheira e janela para as árvores' },
          { id: '1590490360182-c33d57733427', alt: 'Quarto aconchegante com sofá e luz quente' },
          { id: '1556911220-bff31c812dba', alt: 'Cozinha equipada com bancada de mármore' },
          { id: '1441974231531-c6227db76b6e', alt: 'Trilha na floresta com luz do sol' }
        ],
        groups: [
          { title: 'Cozinha equipada', icon: 'i-pot', items: ['Fogão, forno, frigobar e micro-ondas', 'Churrasqueirinha com grelha (traga o carvão)', 'Tostadeira de pão de forma e sanduicheira', 'Forma para assar pizza', 'Baldinho para bebidas (traga o gelo)', 'Cafeteira Dolce Gusto', 'Pratos, talheres, panelas, taças e copos'] },
          { title: 'Higiene & conforto', icon: 'i-bath', items: ['Hidromassagem', 'Banheira com vista para a natureza', 'Mesa para dois dentro da cabana', 'Roupões de banho e roupões plush', 'Pantufas e toalhas de banho', 'Sabonete, espuma e sais de banho', 'Shampoo, condicionador e secador'] },
          { title: 'Área externa', icon: 'i-fire', items: ['Fire pit', 'Pergolado externo com Alexa e mesa', 'Rede', 'Lenha, fósforos e pastilhas de álcool sólido'] }
        ],
        tips: ['Traga tênis confortáveis para a caminhada até o lago.']
      }
    ],

    // Galeria: "id" = foto do Unsplash; "src" = arquivo local (fotos reais da casa)
    gallery: [
      { id: '1601918774946-25832a4be0d6', alt: 'Cabana A-frame entre pinheiros', w: 900, h: 1200 },
      { src: 'assets/img/cavalos/cavalo-rosilho.jpg', alt: 'Cavalo rosilho pastando ao entardecer', w: 900, h: 1200 },
      { id: '1447752875215-b2761acb3c5d', alt: 'Passarela de madeira entrando na mata', w: 900, h: 640 },
      { id: '1611892440504-42a792e24d32', alt: 'Suíte em madeira com vista para o jardim', w: 900, h: 640 },
      { id: '1517824806704-9040b037703b', alt: 'Glamping sob a Via Láctea', w: 900, h: 1100 },
      { id: '1600566752355-35792bedcfea', alt: 'Banheira com janela para as árvores', w: 900, h: 640 },
      { src: 'assets/img/cavalos/cavalo-palomino-entardecer.jpg', alt: 'Cavalo palomino ao pôr do sol, ao lado do picadeiro', w: 900, h: 1200 },
      { id: '1432405972618-c60b0225b8f9', alt: 'Cachoeira de água cristalina', w: 900, h: 640 },
      { id: '1585320806297-9794b3e4eeae', alt: 'Caminho de jardim florido', w: 900, h: 1100 },
      { id: '1525113990976-399835c43838', alt: 'Cabana iluminada ao anoitecer', w: 900, h: 700 },
      { id: '1474722883778-792e7990302f', alt: 'Taça de vinho e uvas', w: 900, h: 900 },
      { id: '1555507036-ab1f4038808a', alt: 'Croissants fresquinhos do kit café', w: 900, h: 760 }
    ]
  };

  window.AKAYA.img = img;
  window.AKAYA.srcset = srcset;
})();
