export interface PastoralAppealModel {
  id: string;
  category:
    | 'Salvação'
    | 'Reconciliação'
    | 'Espírito Santo'
    | 'Consagração'
    | 'Fé & Livramento'
    | 'Família';
  title: string;
  keyVerseRef: string;
  conclusionText: string;
  prayerDirection: string;
}

export interface HomileticIllustration {
  id: string;
  theme: string;
  title: string;
  narrative: string;
  pulpitBridge: string;
}

export interface PulpitImpactQuote {
  id: string;
  theme: string;
  quote: string;
  authorOrContext: string;
}

export const PASTORAL_APPEAL_MODELS: PastoralAppealModel[] = [
  {
    id: 'appeal-salvacao',
    category: 'Salvação',
    title: 'Apelo Evangelístico de Salvação e Entrega a Cristo',
    keyVerseRef: '2 Coríntios 6.2 / Apocalipse 3.20',
    conclusionText:
      'A Palavra de Deus não chegou ao seu coração por acaso nesta noite. Cristo já pagou o preço completo na cruz do Calvário e hoje Ele bate à porta da sua vida. Não deixe para amanhã a decisão que define a sua eternidade: Eis aqui agora o tempo aceitável, eis aqui agora o dia da salvação! Venha ao altar e entregue seu caminho ao Senhor Jesus.',
    prayerDirection:
      'Convide os ouvintes a colocarem a mão sobre o coração, chame à frente aqueles que desejam confessar a Cristo como Salvador e conduza a oração de entrega e perdão de pecados.',
  },
  {
    id: 'appeal-reconciliacao',
    category: 'Reconciliação',
    title: 'Apelo de Reconciliação (De Volta à Casa do Pai)',
    keyVerseRef: 'Lucas 15.20 / Apocalipse 2.5',
    conclusionText:
      'Talvez você já tenha provado da mesa do Pai, já tenha cantado nos átrios do Senhor, mas as circunstâncias ou as feridas da caminhada esfriaram a sua fé. Ouça a voz do Espírito hoje: o Pai ainda está esperando de braços abertos, com vestes novas e anel de aliança. Não há condenação para quem volta ao altar. Hoje é a sua noite de retorno à Casa do Pai!',
    prayerDirection:
      'Estenda as mãos em direção à nave da igreja e chame com amor pastoral aqueles que desejam se reconciliar e reescrever sua história com Deus.',
  },
  {
    id: 'appeal-espirito-santo',
    category: 'Espírito Santo',
    title: 'Apelo de Revestimento de Poder e Batismo com o Espírito Santo',
    keyVerseRef: 'Atos 1.8 / Atos 2.39',
    conclusionText:
      'A promessa do derramamento do Espírito não ficou restrita ao cenáculo de Jerusalém: ela é para vós, para vossos filhos e para todos os que o Senhor nosso Deus chamar! A Igreja não vence pela força do braço humano, mas pela virtude do Espírito Santo. Se você tem sede de mais poder, de renovo espiritual e de comunhão profunda, coloque-se de pé e venha buscar a plenitude do Espírito no altar!',
    prayerDirection:
      'Conduza a igreja em adoração reverente, imponha as mãos com os obreiros sobre os que têm sede de renovo e batismo no Espírito Santo.',
  },
  {
    id: 'appeal-consagracao',
    category: 'Consagração',
    title: 'Apelo de Consagração, Santidade e Renúncia no Altar',
    keyVerseRef: 'Romanos 12.1-2 / Josué 3.5',
    conclusionText:
      'Santificai-vos, porque amanhã o Senhor fará maravilhas no meio de vós! Deus está procurando vasos limpos, corações inteiros e vidas que não negociam sua aliança com o mundo. O fogo do céu só desce onde há altar concertado e sacrifício vivo. Quem deseja renovar seu voto de fidelidade e consagração diante do Senhor, apresente-se hoje como oferta viva no altar!',
    prayerDirection:
      'Convoque obreiros, jovens e famílias a dobrarem os joelhos ou se aproximarem do altar em sinal de quebrantamento e consagração total.',
  },
  {
    id: 'appeal-fe-livramento',
    category: 'Fé & Livramento',
    title: 'Apelo de Fé, Consolo e Livramento em Meio à Tempestade',
    keyVerseRef: 'Salmo 46.1 / Isaías 41.10',
    conclusionText:
      'A tempestade pode ter abalado o barco, mas não abalou a Palavra dAquele que governa o vento e o mar. O mesmo Deus que abriu caminho no Mar Vermelho e entrou na fornalha ardente está presente neste lugar. Entregue agora o fardo pesado, a ansiedade e a causa impossível nas mãos do Senhor, pois Ele é socorro bem presente na angústia!',
    prayerDirection:
      'Chame à frente os que enfrentam lutas severas, enfermidades ou portas fechadas para receberem oração da fé e unção pastoral.',
  },
  {
    id: 'appeal-familia',
    category: 'Família',
    title: 'Apelo de Edificação e Restauração da Família no Altar',
    keyVerseRef: 'Josué 24.15 / Salmo 127.1',
    conclusionText:
      'Se o Senhor não edificar a casa, em vão trabalham os que a edificam. Nossa maior riqueza depois da salvação é a nossa família no altar de Deus. Hoje é dia de declarar com autoridade espiritual: "Eu e a minha casa serviremos ao Senhor!" Traga seu cônjuge, seus filhos ou interceda pelos seus familiares neste altar.',
    prayerDirection:
      'Peça que as famílias deem as mãos e conduza uma oração profética de cobertura espiritual, perdão mútuo e paz nos lares.',
  },
];

export const HOMILETIC_ILLUSTRATIONS: HomileticIllustration[] = [
  {
    id: 'illust-ourives',
    theme: 'Provação & Fé',
    title: 'O Fogo do Ourives e o Reflexo do Rosto',
    narrative:
      'Certo discípulo perguntou a um antigo ourives como ele sabia o momento exato de retirar a prata do crisol ardente, sem deixá-la queimar e sem tirá-la impura. O ourives respondeu: "Eu não tiro os olhos da fornalha nem por um segundo. Sei que a purificação terminou no exato instante em que consigo enxergar o reflexo nítido do meu próprio rosto na prata derretida."',
    pulpitBridge:
      'Assim age o Senhor nas provas da nossa vida ( Malaquias 3.3 ): Ele nunca nos abandona no fogo; Ele governa a temperatura da fornalha até que o caráter e a imagem de Cristo sejam refletidos em nós.',
  },
  {
    id: 'illust-ancora',
    theme: 'Esperança & Firmeza',
    title: 'A Âncora Lançada para Cima (Além do Véu)',
    narrative:
      'Nos mares antigos, quando um navio enfrentava ventos contrários perto do porto e não conseguia atracar, um pequeno barco a remo levava a âncora principal até a rocha firme dentro do cais seguro. Depois, os marinheiros puxavam a corrente a partir do navio, aproximando a embarcação da rocha inabalável.',
    pulpitBridge:
      'Em Hebreus 6.19, nossa esperança é chamada de "âncora da alma". Diferente dos navios do mundo que lançam âncoras para baixo no fundo instável do mar, nossa âncora foi levada por Cristo para cima, presa na Rocha Eterna do Santo dos Santos!',
  },
  {
    id: 'illust-vaso-kintsugi',
    theme: 'Graça & Restauração',
    title: 'O Vaso Quebrado Restaurado com Ouro',
    narrative:
      'Na arte antiga de restauração de cerâmicas preciosas, quando um vaso se quebrava, o artesão não jogava os cacos fora nem tentava esconder as rachaduras com cola comum. Ele unia cada fragmento com ouro puro derretido. Depois de restaurado, justamente onde estavam as cicatrizes, o vaso brilhava com valor ainda maior do que antes da queda.',
    pulpitBridge:
      'Na Casa do Oleiro Divino (Jeremias 18.4), Deus não descarta vasos feridos: onde houve quebra, a graça de Cristo preenche com o ouro da redenção, transformando cicatrizes em testemunho vivo.',
  },
  {
    id: 'illust-farol',
    theme: 'Santidade & Testemunho',
    title: 'O Farol na Costa Rochosa',
    narrative:
      'Um viajante observava um grande farol marítimo durante uma noite de vendaval e perguntou ao guardião: "Você não teme que a fúria das ondas apague a luz?" O guardião sorriu e disse: "As ondas batem na rocha lá embaixo, mas minha única tarefa é manter o vidro limpo e o óleo aceso lá em cima."',
    pulpitBridge:
      'A Igreja é coluna e farol da verdade neste mundo (Mateus 5.14-16). Nossa missão não é discutir com a escuridão, mas manter a lâmpada limpa em santidade e cheia do óleo do Espírito Santo.',
  },
  {
    id: 'illust-arvore-inverno',
    theme: 'Oração & Perseverança',
    title: 'As Raízes Invisíveis no Tempo de Seca',
    narrative:
      'Durante uma longa estação de seca, duas árvores estavam lado a lado. Uma tinha galhos vistosos, mas raízes rasas; a outra crescia devagar na superfície, porque durante o inverno havia aprofundado suas raízes em busca dos lençóis de água subterrâneos. Quando veio o vento forte e o calor intenso, apenas a árvore de raízes profundas permaneceu verde.',
    pulpitBridge:
      'Como declara Jeremias 17.7-8, o crente cuja raiz está escondida na vida secreta de oração e na Palavra não teme quando vem o calor, nem deixa de dar fruto.',
  },
  {
    id: 'illust-manuscrito-rei',
    theme: 'Salvação & Cruz',
    title: 'A Dívida Paga com o Selo Real',
    narrative:
      'No primeiro século, quando um cidadão quitava integralmente sua dívida ou cumpria toda a sua sentença, o juiz carimbava sobre o pergaminho de cobrança uma única palavra grega: "Tetelestai" — Está consumado, pago até o último centavo. Se alguém tentasse cobrar aquela dívida novamente, bastava exibir o documento selado.',
    pulpitBridge:
      'Na cruz do Calvário (João 19.30), Jesus bradou "Tetelestai — Está consumado!". O escrito de dívida que era contra nós foi cravado na cruz (Colossenses 2.14); o inimigo não tem mais direito legal de acusar quem está em Cristo.',
  },
];

export const PULPIT_IMPACT_QUOTES: PulpitImpactQuote[] = [
  {
    id: 'quote-1',
    theme: 'Oração',
    quote: 'Quem se ajoelha diante de Deus no secreto permanece de pé diante de qualquer gigante em público.',
    authorOrContext: 'Máxima Homilética de Púlpito',
  },
  {
    id: 'quote-2',
    theme: 'Palavra & Avivamento',
    quote: 'O fogo do Espírito Santo nunca queima fora das margens da Palavra escrita de Deus: a Escritura é a lenha e o Espírito é a chama.',
    authorOrContext: 'Princípio de Exposição Pentecostal',
  },
  {
    id: 'quote-3',
    theme: 'Fé & Soberania',
    quote: 'Quando você não puder rastrear a mão de Deus nas circunstâncias, confie plenamente no coração de Deus revelado nas promessas.',
    authorOrContext: 'Charles H. Spurgeon (adaptado)',
  },
  {
    id: 'quote-4',
    theme: 'Graça & Cruz',
    quote: 'A graça de Deus é gratuita para nós que a recebemos pela fé, mas custou a Cristo tudo o que o Céu possuía.',
    authorOrContext: 'Reflexão Cristocêntrica',
  },
  {
    id: 'quote-5',
    theme: 'Santidade',
    quote: 'Deus não procura vasos de ouro vazios de consagração, mas vasos quebrantados e limpos que Ele possa encher com a Sua glória.',
    authorOrContext: 'Apelo de Consagração Ministerial',
  },
  {
    id: 'quote-6',
    theme: 'Púlpito & Missão',
    quote: 'Um sermão sem Cristo é como um poço sem água; toda linha da Escritura conduz o pecador ao Calvário e a Igreja à esperança da glória.',
    authorOrContext: 'Homilética Cristocêntrica',
  },
];
