import { LiturgyGuide } from '../types';

export const LITURGY_GUIDES: LiturgyGuide[] = [
  {
    id: 'lit-santa-ceia',
    title: 'Cerimônia da Santa Ceia do Senhor',
    category: 'Santa Ceia',
    subtitle: 'Memorial do sacrifício de Cristo, comunhão do Corpo e anúncio de Sua volta',
    estimatedMinutes: 35,
    primaryScriptures: [
      {
        ref: '1 Coríntios 11.23-26',
        text: 'Porque eu recebi do Senhor o que também vos ensinei: que o Senhor Jesus, na noite em que foi traído, tomou o pão; e, tendo dado graças, o partiu e disse: Tomai, comei; isto é o meu corpo que é partido por vós; fazei isto em memória de mim. Semelhantemente também, depois de cear, tomou o cálice, dizendo: Este cálice é o Novo Testamento no meu sangue; fazei isto, todas as vezes que beberdes, em memória de mim. Porque, todas as vezes que comerdes este pão e beberdes este cálice, anunciais a morte do Senhor, até que venha.',
      },
      {
        ref: '1 Coríntios 11.27-29',
        text: 'Examine-se, pois, o homem a si mesmo, e assim coma deste pão, e beba deste cálice.',
      },
      {
        ref: 'Mateus 26.26-29',
        text: 'E, enquanto comiam, Jesus tomou o pão, e, abençoando-o, o partiu, e o deu aos discípulos, e disse: Tomai, comei, isto é o meu corpo.',
      },
    ],
    guidelines: [
      'Preparar antecipadamente a mesa com toalha limpa, pão ázimo (ou pão comum cortado com reverência), cálice e suco de uva integral.',
      'Orientar a igreja com amor e clareza: participam os crentes batizados nas águas que estão em comunhão com Cristo e com sua igreja local.',
      'Conduzir um momento breve de silêncio e autoexame antes da distribuição dos elementos, convidando ao arrependimento e perdão mútuo.',
      'Organizar diáconos e presbíteros previamente escalados para distribuição ordeira, reverente e silenciosa.',
    ],
    suggestedHymnIds: ['hc-39', 'hc-291', 'hc-22', 'hc-525'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Convocação e Louvor Reverente',
        details: 'Hino clássico da Harpa Cristã alusivo à cruz e ao sangue de Cristo, preparando o ambiente de solenidade.',
        hymnIds: ['hc-39', 'hc-291'],
      },
      {
        step: '02',
        title: 'Leitura Bíblica e Exortação Breve',
        details: 'Leitura de 1 Coríntios 11.23-29 e breve meditação sobre o tríplice olhar da Ceia: passado (Calvário), presente (comunhão e autoexame) e futuro (volta de Cristo).',
      },
      {
        step: '03',
        title: 'Momento de Autoexame e Confissão',
        details: 'Breve pausa para oração pessoal silenciosa, reconciliação no coração e gratidão pela graça.',
      },
      {
        step: '04',
        title: 'Consagração e Distribuição do Pão',
        details: 'O ministro ora dando graças pelo pão (símbolo do corpo partido de Cristo). Os obreiros distribuem à igreja; todos comem juntos após a palavra pastoral.',
        hymnIds: ['hc-22'],
      },
      {
        step: '05',
        title: 'Consagração e Distribuição do Cálice',
        details: 'O ministro ora dando graças pelo cálice (símbolo do sangue da Nova Aliança). Os obreiros servem a congregação; todos participam em unidade.',
      },
      {
        step: '06',
        title: 'Hino Final, Ação de Graças e Bênção Apostólica',
        details: 'Seguindo o exemplo de Jesus e os discípulos (Mt 26.30), entoa-se um hino de louvor e encerra-se com a Bênção Apostólica (2 Co 13.13).',
        hymnIds: ['hc-525', 'hc-187'],
      },
    ],
    ministerialDeclarations: [
      'Sobre o pão: "Irmãos, este pão representa o corpo do nosso Senhor Jesus Cristo, entregue na cruz por amor de nós. Comamos todos em memória dele."',
      'Sobre o cálice: "Este cálice simboliza a Nova Aliança no sangue precioso de Jesus, derramado para remissão de pecados. Bebamos todos anunciando a morte do Senhor, até que Ele venha."',
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração de Ação de Graças pelo Pão',
        text: 'Pai Santo, em nome de Jesus, rendemos graças por este pão que nos lembra o corpo entregue no Calvário. Consagramos este momento à Tua glória. Purifica nossos corações e fortalece a unidade da Tua Igreja. Amém.',
      },
      {
        occasion: 'Oração de Ação de Graças pelo Cálice',
        text: 'Senhor nosso Deus, agradecemos pelo sangue da Nova Aliança que nos purifica de todo pecado e nos abre o novo e vivo caminho. Renova nossa esperança na breve volta de Cristo Jesus. Amém.',
      },
    ],
  },
  {
    id: 'lit-batismo',
    title: 'Cerimônia de Batismo nas Águas',
    category: 'Batismo nas Águas',
    subtitle: 'Ordenança bíblica por imersão como testemunho público de fé em Cristo',
    estimatedMinutes: 45,
    primaryScriptures: [
      {
        ref: 'Mateus 28.19-20',
        text: 'Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo; ensinando-as a guardar todas as coisas que eu vos tenho mandado.',
      },
      {
        ref: 'Romanos 6.3-4',
        text: 'De sorte que fomos sepultados com ele pelo batismo na morte; para que, como Cristo ressuscitou dos mortos pela glória do Pai, assim andemos nós também em novidade de vida.',
      },
      {
        ref: 'Atos 8.36-38',
        text: 'E disse Filipe: É lícito, se crês de todo o coração. E, respondendo ele, disse: Creio que Jesus Cristo é o Filho de Deus.',
      },
    ],
    guidelines: [
      'Realizar previamente o curso preparatório de novos convertidos assegurando profissão de fé consciente e arrependimento genuíno.',
      'Orientar os candidatos quanto ao vestuário adequado, toalhas, ordem de entrada e saída do tanque batismal ou rio.',
      'Garantir apoio de obreiros e diaconisas nas laterais do batistério para segurança e acolhimento dos batizandos.',
      'Manter a postura segura ao imergir: uma mão apoiando as costas/ombros e a outra firmando as mãos cruzadas do candidato sobre o peito.',
    ],
    suggestedHymnIds: ['hc-15', 'hc-39', 'hc-107', 'hc-1'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Abertura com Louvor e Oração',
        details: 'Cânticos de júbilo pela salvação e oração consagrando a cerimônia e os candidatos.',
        hymnIds: ['hc-15', 'hc-1'],
      },
      {
        step: '02',
        title: 'Mensagem Breve sobre o Significado do Batismo',
        details: 'Exposição clara de Romanos 6.3-4: o batismo não salva por si mesmo, mas é testemunho público de obediência, sepultamento da velha natureza e ressurreição para nova vida em Cristo.',
      },
      {
        step: '03',
        title: 'Profissão Pública de Fé dos Candidatos',
        details: 'O ministro dirige perguntas claras aos candidatos diante da igreja e das testemunhas.',
      },
      {
        step: '04',
        title: 'Ministração do Batismo por Imersão',
        details: 'Cada candidato entra no batistério, ouve a fórmula batismal bíblica e é imerso uma única vez em nome da Santíssima Trindade.',
        hymnIds: ['hc-39', 'hc-107'],
      },
      {
        step: '05',
        title: 'Oração de Bênção e Boas-Vindas à Igreja',
        details: 'Oração final pelos novos membros batizados, entrega de certificados (quando aplicável) e abraço fraternal.',
      },
    ],
    ministerialDeclarations: [
      'Pergunta pública aos candidatos: "Você crê de todo o coração que Jesus Cristo é o Filho de Deus, seu único e suficiente Salvador, e promete servi-Lo fielmente segundo as Escrituras?"',
      'Fórmula batismal: "Irmão(ã) [Nome], mediante a tua pública profissão de fé em Jesus Cristo como teu Salvador, eu te batizo em nome do Pai, e do Filho, e do Espírito Santo. Amém!"',
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração pelos Recém-Batizados',
        text: 'Senhor Deus Todo-Poderoso, glorificamos o Teu nome por cada vida que hoje desceu às águas batismais em obediência à Tua Palavra. Guarda estes Teus filhos em santidade, enche-os do Espírito Santo e firma seus passos na comunhão da Tua Igreja. Em nome de Jesus, amém.',
      },
    ],
  },
  {
    id: 'lit-casamento',
    title: 'Cerimônia Religiosa de Casamento',
    category: 'Casamento',
    subtitle: 'Aliança sagrada perante Deus, a Igreja e a sociedade',
    estimatedMinutes: 45,
    primaryScriptures: [
      {
        ref: 'Gênesis 2.24',
        text: 'Portanto, deixará o varão o seu pai e a sua mãe e apegar-se-á à sua mulher, e serão ambos uma carne.',
      },
      {
        ref: 'Mateus 19.6',
        text: 'Assim não são mais dois, mas uma só carne. Portanto, o que Deus ajuntou não separe o homem.',
      },
      {
        ref: '1 Coríntios 13.4-7',
        text: 'O amor é sofredor, é benigno; o amor não é invejoso; o amor não trata com leviandade, não se ensoberbece... tudo sofre, tudo crê, tudo espera, tudo suporta.',
      },
      {
        ref: 'Efésios 5.25, 31-33',
        text: 'Vós, maridos, amai vossa mulher, como também Cristo amou a igreja e a si mesmo se entregou por ela.',
      },
    ],
    guidelines: [
      'Realizar aconselhamento pré-marital com os noivos semanas antes da cerimônia, verificando também a regularidade civil conforme legislação vigente.',
      'Alinhar previamente com a equipe de música e cerimonial a ordem de entrada e o tempo da ministração (objetiva, calorosa e centrada em Cristo).',
      'Confirmar nomes completos dos noivos, pais e padrinhos antes do início do culto.',
    ],
    suggestedHymnIds: ['hc-141', 'hc-43', 'hc-107', 'hc-581'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Cortejo e Entrada dos Noivos',
        details: 'Entrada do noivo, pais, padrinhos e noiva sob música solene e reverente.',
        hymnIds: ['hc-141', 'hc-43'],
      },
      {
        step: '02',
        title: 'Saudação Pastoral e Oração Inicial',
        details: 'Boas-vindas às famílias e convidados, reconhecendo a presença de Deus como testemunha principal da aliança.',
      },
      {
        step: '03',
        title: 'Leitura Bíblica e Mensagem aos Noivos',
        details: 'Exposição concisa sobre o amor sacrificial, respeito mútuo, perdão e Cristo como centro do novo lar (Ef 5; Ec 4.12).',
      },
      {
        step: '04',
        title: 'Consentimento e Votos Matrimoniais',
        details: 'Os noivos ficam frente a frente, de mãos dadas, e proferem livremente seus votos de amor e fidelidade.',
      },
      {
        step: '05',
        title: 'Bênção e Troca de Alianças',
        details: 'Oração breve pelas alianças (símbolo de aliança contínua e fidelidade) seguida da colocação mútua pelos noivos.',
      },
      {
        step: '06',
        title: 'Oração de Consagração e Declaração Pastoral',
        details: 'Os noivos se ajoelham (opcional) para a bênção pastoral; o ministro declara solenemente constituído o matrimônio.',
        hymnIds: ['hc-107', 'hc-581'],
      },
    ],
    ministerialDeclarations: [
      'Votos: "Eu, [Nome], recebo a ti, [Nome], como meu legítimo(a) esposo(a), prometendo diante de Deus e destas testemunhas amar-te, honrar-te e ser-te fiel na alegria e na tristeza, na saúde e na doença, todos os dias da nossa vida, até que a morte nos separe."',
      'Troca de alianças: "[Nome], recebe esta aliança como sinal do meu amor, do meu respeito e da minha fidelidade diante de Deus."',
      'Declaração final: "Pela autoridade da Palavra de Deus e como ministro do Evangelho, eu vos declaro marido e mulher, em nome do Pai, do Filho e do Espírito Santo. O que Deus ajuntou, não separe o homem!"',
    ],
    suggestedPrayers: [
      {
        occasion: 'Bênção Pastoral sobre o Novo Lar',
        text: 'Senhor nosso Deus, autor da família, derrama Tua rica bênção sobre [Noivo] e [Noiva]. Que a Tua Palavra seja lâmpada para este lar, que o amor de Cristo nunca falte entre eles, e que a paz, a fidelidade e a provisão divina acompanhem todos os seus dias. Em nome de Jesus, amém.',
      },
    ],
  },
  {
    id: 'lit-noivado',
    title: 'Cerimônia Cristã de Noivado',
    category: 'Noivado',
    subtitle: 'Compromisso sério de preparação para o casamento sob a bênção das famílias e de Deus',
    estimatedMinutes: 30,
    primaryScriptures: [
      {
        ref: 'Provérbios 18.22',
        text: 'O que acha uma mulher acha uma coisa boa e alcançou a benevolência do Senhor.',
      },
      {
        ref: 'Provérbios 3.5-6',
        text: 'Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento. Reconhece-o em todos os teus caminhos, e ele endireitará as tuas veredas.',
      },
      {
        ref: '1 Tessalonicenses 4.3-4',
        text: 'Porque esta é a vontade de Deus, a vossa santificação... que cada um de vós saiba possuir o seu vaso em santificação e honra.',
      },
    ],
    guidelines: [
      'Esclarecer que o noivado é um tempo honroso de preparo espiritual, emocional e prático para o casamento, preservando a pureza e o respeito mútuo.',
      'Envolver os pais de ambos os noivos com palavras de gratidão e pedido de bênção familiar.',
      'Orientar o casal a participar do aconselhamento de noivos da igreja durante o período até o casamento.',
    ],
    suggestedHymnIds: ['hc-141', 'hc-43', 'hc-151'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Acolhimento das Famílias e Oração de Abertura',
        details: 'Agradecimento pela presença dos pais, familiares e amigos neste marco de compromisso, seguido de cântico de gratidão.',
        hymnIds: ['hc-141'],
      },
      {
        step: '02',
        title: 'Leitura Bíblica e Palavra Pastoral',
        details: 'Breve reflexão sobre sabedoria, pureza, diálogo e planejamento do lar sob a direção de Deus.',
      },
      {
        step: '03',
        title: 'Manifestação dos Pais e Compromisso dos Noivos',
        details: 'Momento breve de consentimento e bênção dos pais seguido da confirmação do propósito do casal.',
      },
      {
        step: '04',
        title: 'Oração e Colocação das Alianças de Noivado',
        details: 'Os noivos colocam as alianças na mão direita como símbolo de compromisso de caminharem rumo ao altar.',
      },
      {
        step: '05',
        title: 'Oração Final de Consagração',
        details: 'Intercessão pela proteção espiritual, provisão e maturidade do casal até o dia do matrimônio.',
        hymnIds: ['hc-43', 'hc-151'],
      },
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração pelo Período de Noivado',
        text: 'Pai Celestial, apresentamos diante de Ti o compromisso de [Noivo] e [Noiva]. Concede-lhes sabedoria, pureza, paciência e plena direção em cada decisão preparatória para o casamento. Abençoa suas famílias e guarda seus corações em Cristo Jesus. Amém.',
      },
    ],
  },
  {
    id: 'lit-apresentacao',
    title: 'Apresentação de Crianças ao Senhor',
    category: 'Apresentação de Crianças',
    subtitle: 'Ato bíblico de consagração da criança e compromisso espiritual dos pais',
    estimatedMinutes: 15,
    primaryScriptures: [
      {
        ref: 'Lucas 2.22',
        text: 'E, cumprindo-se os dias da purificação, segundo a lei de Moisés, o levaram a Jerusalém, para o apresentarem ao Senhor.',
      },
      {
        ref: 'Marcos 10.14, 16',
        text: 'Deixai vir os pequeninos a mim e não os impeçais, porque dos tais é o Reino de Deus... E, tomando-os nos seus braços e impondo-lhes as mãos, os abençoou.',
      },
      {
        ref: '1 Samuel 1.27-28',
        text: 'Por este menino orava eu; e o Senhor me concedeu a minha petição que eu lhe tinha pedido. Pelo que também ao Senhor eu o entreguei, por todos os dias que viver.',
      },
    ],
    guidelines: [
      'Esclarecer com gentileza que a apresentação não é batismo infantil, mas um ato bíblico de gratidão e consagração da criança a Deus (seguindo o exemplo de Ana com Samuel e de Maria e José com Jesus).',
      'Convidar os pais (e avós, se oportuno) à frente do púlpito; confirmar previamente o nome completo da criança.',
      'Entregar o certificado de apresentação e orientar a igreja a interceder pela família.',
    ],
    suggestedHymnIds: ['hc-151', 'hc-141', 'hc-43'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Convite aos Pais e à Criança',
        details: 'O ministro chama os pais à frente com alegria e lê um dos textos bíblicos sugeridos.',
      },
      {
        step: '02',
        title: 'Compromisso dos Pais e da Igreja',
        details: 'O ministro exorta os pais a criarem a criança na disciplina e admoestação do Senhor (Ef 6.4; Pv 22.6) e pede o compromisso de oração da congregação.',
      },
      {
        step: '03',
        title: 'Oração de Consagração e Bênção',
        details: 'O ministro toma a criança nos braços (ou impõe suavemente as mãos sobre ela no colo dos pais, conforme o conforto do bebê) e ora pedindo proteção, saúde e salvação futura.',
      },
      {
        step: '04',
        title: 'Entrega do Certificado e Saudação da Igreja',
        details: 'Apresentação oficial à congregação acompanhada de aplausos ou um cântico breve de gratidão.',
        hymnIds: ['hc-151', 'hc-43'],
      },
    ],
    ministerialDeclarations: [
      'Compromisso aos pais: "Pais, vocês assumem hoje diante de Deus e desta igreja o compromisso de amar, proteger e ensinar a Palavra de Deus a [Nome da criança], conduzindo-a pelo exemplo de vida cristã até que pessoalmente confesse a Cristo como Salvador?"',
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração de Consagração da Criança',
        text: 'Senhor nosso Deus, fonte de toda vida, louvamos o Teu nome pela dádiva de [Nome da criança]. Nós a apresentamos hoje ao Senhor. Guarda-a de todo mal, concede-lhe saúde, sabedoria e estatura espiritual, e derrama graça abundante sobre seus pais para instruí-la no Teu santo caminho. Em nome de Jesus, amém.',
      },
    ],
  },
  {
    id: 'lit-posse',
    title: 'Culto Solene de Posse Pastoral ou de Diretoria',
    category: 'Culto de Posse',
    subtitle: 'Transmissão de liderança com ordem, gratidão e compromisso diante da igreja',
    estimatedMinutes: 60,
    primaryScriptures: [
      {
        ref: 'Josué 1.6-9',
        text: 'Esforça-te e tem bom ânimo... não to mandei eu? Esforça-te e tem bom ânimo; não pasmes, nem te espantes, porque o Senhor, teu Deus, é contigo, por onde quer que andares.',
      },
      {
        ref: 'Atos 20.28',
        text: 'Olhai, pois, por vós e por todo o rebanho sobre que o Espírito Santo vos constituiu bispos, para apascentardes a igreja de Deus, que ele resgatou com seu próprio sangue.',
      },
      {
        ref: '1 Tessalonicenses 5.12-13',
        text: 'E rogamo-vos, irmãos, que reconheçais os que trabalham entre vós, e que presidem sobre vós no Senhor, e vos admoestam; e que os tenhais em grande estima e amor, por causa da sua obra.',
      },
    ],
    guidelines: [
      'Prestar justa homenagem e gratidão ao pastor ou liderança que encerra o ciclo, reconhecendo seu trabalho no Senhor.',
      'Ler a ata ou carta oficial de designação/eleição conforme o estatuto da igreja e da convenção.',
      'Conduzir o ato de posse com sobriedade, unidade e oração coletiva de toda a congregação.',
    ],
    suggestedHymnIds: ['hc-581', 'hc-1', 'hc-115', 'hc-525'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Abertura Solene e Louvor Congregacional',
        details: 'Oração inicial, louvor congregacional com hinos clássicos, leitura devocional e apresentação das autoridades eclesiásticas e visitantes.',
        hymnIds: ['hc-581', 'hc-1'],
      },
      {
        step: '02',
        title: 'Gratidão pela Gestão Anterior',
        details: 'Reconhecimento honroso e oração de despedida/bênção pelo obreiro ou diretoria anterior.',
      },
      {
        step: '03',
        title: 'Ministração da Palavra',
        details: 'Mensagem bíblica sobre liderança serva, unidade do rebanho e fidelidade à missão (Js 1; 1 Pe 5.1-4).',
      },
      {
        step: '04',
        title: 'Leitura do Termo e Compromisso Público',
        details: 'Leitura do ato de posse e compromisso do empossado diante da igreja de zelar pela sã doutrina, pelo rebanho e pela transparência administrativa.',
      },
      {
        step: '05',
        title: 'Oração de Posse e Imposição de Mãos',
        details: 'O presbitério/ministério impõe as mãos sobre o novo líder e sua família, pedindo sabedoria, unção e proteção.',
        hymnIds: ['hc-115'],
      },
      {
        step: '06',
        title: 'Palavra do Empossado e Bênção Final',
        details: 'Breve saudação de gratidão e visão pastoral do empossado seguida de hino de louvor e Bênção Apostólica (2 Co 13.13).',
        hymnIds: ['hc-525'],
      },
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração de Posse',
        text: 'Deus Eterno, Tu que constituis pastores e líderes segundo o Teu coração, abençoa Teu servo [Nome] e sua família nesta nova missão. Dá-lhe discernimento, mansidão, ousadia na pregação e amor profundo por cada ovelha. Une a igreja em paz e prosperidade espiritual. Em nome de Jesus, amém.',
      },
    ],
  },
  {
    id: 'lit-ordenacao',
    title: 'Culto de Ordenação e Consagração Ministerial',
    category: 'Culto de Ordenação',
    subtitle: 'Separação solene para o serviço de Diáconos, Presbíteros, Evangelistas e Pastores',
    estimatedMinutes: 75,
    primaryScriptures: [
      {
        ref: 'Atos 13.2-3',
        text: 'Disse o Espírito Santo: Apartai-me a Barnabé e a Saulo para a obra a que os tenho chamado. Então, jejuando, e orando, e pondo sobre eles as mãos, os despediram.',
      },
      {
        ref: '1 Timóteo 4.14',
        text: 'Não desprezes o dom que há em ti, o qual te foi dado por profecia, com a imposição das mãos do presbitério.',
      },
      {
        ref: '2 Timóteo 4.5',
        text: 'Mas tu sê sóbrio em tudo, sofre as aflições, faze a obra de um evangelista, cumpre o teu ministério.',
      },
    ],
    guidelines: [
      'A consagração deve ser precedida por observação de caráter, aprovação ministerial/convencional e sabatina bíblica conforme o estatuto da igreja.',
      'Convidar a esposa do candidato a permanecer ao seu lado durante a oração de consagração, honrando a parceria familiar no ministério.',
      'Selecionar abaixo a guia específica do ofício a ser consagrado (Diácono, Presbítero, Evangelista ou Pastor).',
    ],
    suggestedHymnIds: ['hc-127', 'hc-115', 'hc-1', 'hc-107'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Culto de Adoração e Leitura Bíblica',
        details: 'Louvor solene e leitura dos requisitos bíblicos correspondentes ao ofício.',
        hymnIds: ['hc-1', 'hc-127'],
      },
      {
        step: '02',
        title: 'Mensagem sobre Vocação e Fidelidade Ministerial',
        details: 'Exortação fundamentada em 1 Timóteo 3, Atos 6 ou 2 Timóteo 2.15.',
      },
      {
        step: '03',
        title: 'Chamada Nominal e Exame Público dos Candidatos',
        details: 'Os candidatos se apresentam diante do púlpito e respondem publicamente ao compromisso doutrinário e ético.',
      },
      {
        step: '04',
        title: 'Oração de Consagração com Imposição de Mãos',
        details: 'Os ministros ordenados impõem as mãos em oração reverente, pedindo unção, graça e perseverança.',
        hymnIds: ['hc-115'],
      },
      {
        step: '05',
        title: 'Entrega de Credencial/Certificado e Reconhecimento',
        details: 'Apresentação oficial dos novos obreiros à igreja com abraço ministerial e cântico de consagração.',
        hymnIds: ['hc-107'],
      },
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração Geral de Consagração',
        text: 'Senhor da Seara, apresentamos estes Teus servos que hoje são separados para o santo ministério. Reveste-os de humildade, sabedoria e poder do Espírito Santo. Guarda suas famílias e faz deles instrumentos aprovados para a edificação da Tua Igreja. Amém.',
      },
    ],
    subVariants: [
      {
        id: 'ord-diaconos',
        label: 'Consagração de Diáconos',
        biblicalQualification:
          'Atos 6.1-7 e 1 Timóteo 3.8-13 — Obreiros de boa reputação, cheios do Espírito Santo e de sabedoria, honestos, não de língua dobre, dedicados ao serviço prático, à assistência social e à ordem do culto.',
        examinationQuestions: [
          'Você reconhece o diaconato como chamado para servir com humildade à igreja, aos necessitados e ao ministério pastoral?',
          'Promete manter irrepreensível testemunho no lar, nas finanças e na igreja, guardando o mistério da fé em pura consciência?',
        ],
        procedures: [
          'Leitura de Atos 6.1-6 e 1 Timóteo 3.8-13.',
          'Posicionamento dos candidatos e esposas diante do altar.',
          'Oração de consagração com imposição de mãos pelo pastor presidente e presbitério.',
          'Orientação prática quanto à escala de serviço, Santa Ceia e ação social.',
        ],
        prayer:
          'Pai Eterno, consagramos estes irmãos ao santo ofício diaconal. Concede-lhes coração servo como o de Estêvão e Filipe, cheios de fé e do Espírito Santo, para que sirvam com alegria e alcancem confiança na fé em Cristo Jesus. Amém.',
      },
      {
        id: 'ord-presbiteros',
        label: 'Consagração de Presbíteros',
        biblicalQualification:
          '1 Timóteo 3.1-7, Tito 1.5-9 e 1 Pedro 5.1-4 — Obreiros maduros na fé, aptos para ensinar, irrepreensíveis no lar e na comunidade, cooperadores diretos do pastor no ensino, aconselhamento e zelo doutrinário.',
        examinationQuestions: [
          'Você crê plenamente nas Sagradas Escrituras como única regra infalível de fé e prática e compromete-se a defender a sã doutrina?',
          'Promete auxiliar fielmente o ministério pastoral no cuidado das ovelhas, na disciplina restauradora e no ensino da Palavra?',
        ],
        procedures: [
          'Leitura de Tito 1.5-9 e 1 Pedro 5.1-4.',
          'Compromisso público diante do ministério e da congregação.',
          'Imposição de mãos pelo colégio pastoral com oração de separação ao presbiterato.',
          'Entrega da credencial e reconhecimento junto ao corpo de presbíteros.',
        ],
        prayer:
          'Senhor Jesus, Supremo Pastor da Igreja, derrama sobre estes novos presbíteros espírito de sabedoria, mansidão e firmeza na Palavra. Que sejam exemplos para o rebanho e guardiões fiéis da sã doutrina. Amém.',
      },
      {
        id: 'ord-evangelistas',
        label: 'Consagração de Evangelistas',
        biblicalQualification:
          'Efésios 4.11, Atos 21.8 e 2 Timóteo 4.5 — Ministros chamados com paixão especial pela proclamação do Evangelho, abertura de frentes missionárias, cruzadas evangelísticas e fortalecimento de congregações.',
        examinationQuestions: [
          'Você assume diante de Deus o compromisso de pregar a Palavra a tempo e fora de tempo, levando a mensagem da cruz aos perdidos com integridade?',
          'Compromete-se a atuar em comunhão, respeito e submissão à igreja e à convenção ministerial a que pertence?',
        ],
        procedures: [
          'Leitura de Efésios 4.11-12 e 2 Timóteo 4.1-5.',
          'Exame público da vocação evangelística e fidelidade doutrinária.',
          'Consagração com imposição de mãos por pastores e evangelistas ordenados.',
          'Oração especial por ousadia, sinais acompanhando a pregação e proteção nas viagens.',
        ],
        prayer:
          'Deus de missões, separa hoje estes evangelistas pelo poder do Teu Espírito. Abre portas de eficácia por onde passarem, concede graça na proclamação do Evangelho e muitas vidas salvas para a glória de Cristo. Amém.',
      },
      {
        id: 'ord-pastoral',
        label: 'Consagração Pastoral',
        biblicalQualification:
          'Efésios 4.11, Atos 20.28 e 1 Timóteo 3.1-7 — Ministro chamado ao pastoreio integral do rebanho de Deus: pregar, ensinar, administrar ordenanças, zelar pelas almas e conduzir a igreja em santidade e missão.',
        examinationQuestions: [
          'Você tem convicção interior do chamado divino para o santo ministério pastoral e promete exercê-lo não por interesse material, mas por amor a Cristo e às ovelhas?',
          'Promete cuidar de si mesmo, de sua família e da sã doutrina, administrando fielmente as ordenanças de Cristo e o rebanho confiado a você?',
        ],
        procedures: [
          'Leitura da aprovação convencional/ministerial e de Atos 20.28-32.',
          'Juramento solene de fidelidade às Escrituras e à ética pastoral.',
          'Ajoelhamento do candidato (com a esposa ao lado) e imposição de mãos pelo conselho de pastores.',
          'Entrega da Bíblia Pastoral e da credencial de Ministro do Evangelho.',
        ],
        prayer:
          'Pai Santo, nós consagramos hoje este Teu servo ao santo ministério pastoral. Unge sua cabeça com o óleo fresco do Espírito Santo, guarda-o na humildade, dá-lhe compaixão pelas almas, coragem na verdade e fidelidade até o fim da carreira. Em nome de Jesus, amém.',
      },
    ],
  },
  {
    id: 'lit-funebre',
    title: 'Culto Fúnebre e Consolo Pastoral',
    category: 'Culto Fúnebre',
    subtitle: 'Reverência, consolo espiritual e proclamação da esperança da ressurreição em Cristo',
    estimatedMinutes: 30,
    primaryScriptures: [
      {
        ref: 'João 11.25-26',
        text: 'Disse-lhe Jesus: Eu sou a ressurreição e a vida; quem crê em mim, ainda que esteja morto, viverá.',
      },
      {
        ref: 'Salmo 23.1-4',
        text: 'Ainda que eu andasse pelo vale da sombra da morte, não temeria mal algum, porque tu estás comigo; a tua vara e o teu cajado me consolam.',
      },
      {
        ref: '1 Tessalonicenses 4.13-14',
        text: 'Não quero, porém, irmãos, que sejais ignorantes acerca dos que já dormem, para que não vos entristeçais, como os demais, que não têm esperança.',
      },
      {
        ref: 'Apocalipse 14.13',
        text: 'Bem-aventurados os mortos que, desde agora, morrem no Senhor. Sim, diz o Espírito, para que descansem dos seus trabalhos, e as suas obras os seguem.',
      },
    ],
    guidelines: [
      'Acolher a família enlutada com empatia silenciosa, respeito e sensibilidade antes de iniciar qualquer palavra pública.',
      'Evitar sermões longos ou tom acusatório; pregar com compaixão, dignidade e clareza a esperança da vida eterna em Cristo.',
      'Quando o falecido era crente fiel, celebrar com gratidão seu testemunho e o descanso no Senhor; quando não havia profissão pública conhecida, focar no consolo divino aos vivos e no convite amoroso à reconciliação com Deus.',
      'Manter a cerimônia no sepultamento breve, serena e esperançosa.',
    ],
    suggestedHymnIds: ['hc-2', 'hc-187', 'hc-578', 'hc-43'],
    ceremonyOrder: [
      {
        step: '01',
        title: 'Saudação Compassiva e Oração de Consolo',
        details: 'Reconhecimento da dor da separação e clamor para que o Espírito Consolador abrace os familiares.',
      },
      {
        step: '02',
        title: 'Hino de Esperança Cristã',
        details: 'Cântico sereno da Harpa Cristã sobre o lar celestial e o conforto em Deus.',
        hymnIds: ['hc-2', 'hc-187', 'hc-578'],
      },
      {
        step: '03',
        title: 'Leitura Bíblica e Mensagem de Esperança',
        details: 'Palavra de 10 a 15 minutos destacando a compaixão de Jesus (Jo 11.35 — "Jesus chorou"), a brevidade da vida (Sl 90.12) e a vitória definitiva sobre a morte em Cristo.',
      },
      {
        step: '04',
        title: 'Oração pela Família Enlutada',
        details: 'Intercessão nominal pelos cônjuges, filhos e parentes próximos, pedindo força para os próximos dias.',
      },
      {
        step: '05',
        title: 'Palavra Breve no Sepultamento',
        details: 'Leitura de 1 Coríntios 15.54-57 ou Salmo 121, oração final entregando a família aos cuidados do Pai e despedida respeitosa.',
        hymnIds: ['hc-43'],
      },
    ],
    consolationNotes: [
      'Chorar diante da perda não é falta de fé: o próprio Jesus chorou diante do túmulo de Lázaro (Jo 11.35).',
      'Para quem parte em Cristo, a morte não é o ponto final, mas a travessia para a presença eterna do Senhor (Fp 1.23; 2 Co 5.8).',
      'Acompanhe a família nas semanas seguintes ao sepultamento, quando a casa fica silenciosa e o cuidado pastoral é ainda mais necessário.',
    ],
    suggestedPrayers: [
      {
        occasion: 'Oração de Consolo no Velório',
        text: 'Pai de misericórdias e Deus de toda consolação, somente o Senhor conhece a profundidade da dor que esta família sente hoje. Enxuga as lágrimas, fortalece os corações abatidos e renova em todos nós a esperança viva na ressurreição em Cristo Jesus. Amém.',
      },
      {
        occasion: 'Oração Final no Sepultamento',
        text: 'Senhor Eterno, entregamos este momento em Tuas soberanas mãos. Agradecemos pela vida que compartilhamos e descansamos na promessa de que em Cristo a morte foi vencida. Acompanha esta família no retorno ao lar com a Tua paz que excede todo entendimento. Amém.',
      },
    ],
  },
];
