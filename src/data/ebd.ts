import { EbdLesson } from '../types';

export const INITIAL_EBD_LESSONS: EbdLesson[] = [
  {
    id: 'ebd-01',
    quarterTitle: 'A Igreja Cheia do Espírito Santo no Livro de Atos',
    editionTag: 'Revista Interativa · Modelo Pedagógico CPAD · 1º Trimestre',
    lessonNumber: 1,
    title: 'O Nascimento da Igreja e o Derramamento de Pentecostes',
    classLevel: 'Adultos',
    coverImage: '/assets/ebd/pentecost_spirit.jpg',
    goldenText:
      'E todos foram cheios do Espírito Santo e começaram a falar em outras línguas, conforme o Espírito Santo lhes concedia que falassem.',
    goldenTextRef: 'Atos 2.4',
    practicalTruth:
      'A Igreja nasceu revestida de poder do alto para proclamar a salvação em Cristo com ousadia, unidade espiritual e fidelidade absoluta à Palavra de Deus.',
    classReadingRef: 'Atos 2.1-8, 37-42',
    classReadingVerses: [
      {
        ref: 'At 2.1',
        text: 'Cumprindo-se o dia de Pentecostes, estavam todos reunidos no mesmo lugar;',
      },
      {
        ref: 'At 2.2',
        text: 'e, de repente, veio do céu um som, como de um vento veemente e impetuoso, e encheu toda a casa em que estavam assentados.',
      },
      {
        ref: 'At 2.3',
        text: 'E foram vistas por eles línguas repartidas, como que de fogo, as quais pousaram sobre cada um deles.',
      },
      {
        ref: 'At 2.4',
        text: 'E todos foram cheios do Espírito Santo e começaram a falar em outras línguas, conforme o Espírito Santo lhes concedia que falassem.',
      },
      {
        ref: 'At 2.38',
        text: 'E disse-lhes Pedro: Arrependei-vos, e cada um de vós seja batizado em nome de Jesus Cristo para perdão dos pecados, e recebereis o dom do Espírito Santo.',
      },
      {
        ref: 'At 2.42',
        text: 'E perseveravam na doutrina dos apóstolos, e na comunhão, e no partir do pão, e nas orações.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: 'Jl 2.28-32', theme: 'A profecia do derramamento do Espírito sobre toda a carne' },
      { day: 'Terça', ref: 'At 1.4-8', theme: 'A ordem de Cristo para aguardar o revestimento de poder' },
      { day: 'Quarta', ref: 'At 2.1-13', theme: 'O dia de Pentecostes e os sinais sobrenaturais em Jerusalém' },
      { day: 'Quinta', ref: 'At 2.14-24', theme: 'O sermão cristocêntrico de Pedro à multidão' },
      { day: 'Sexta', ref: 'At 2.37-41', theme: 'Arrependimento genuíno e três mil conversões' },
      { day: 'Sábado', ref: 'At 2.42-47', theme: 'Os quatro pilares da perseverança da Igreja Primitiva' },
    ],
    objectives: [
      'Compreender o contexto histórico, bíblico e profético da Festa de Pentecostes no plano redentor de Deus.',
      'Identificar os sinais sobrenaturais de Atos 2 e seu propósito missionário centrado na glorificação de Cristo.',
      'Aplicar os quatro pilares de Atos 2.42 (doutrina, comunhão, partir do pão e oração) à vida cotidiana da igreja local.',
    ],
    introduction:
      'O livro de Atos dos Apóstolos é a ponte inspirada entre os Evangelhos e as Epístolas. Escrito por Lucas, ele registra não apenas a história dos primeiros cristãos, mas a continuidade da obra de Jesus Cristo por meio do Espírito Santo na Igreja. Em Pentecostes, um grupo de cerca de 120 discípulos orando em unidade foi revestido de poder do alto, inaugurando a era da Igreja militante e missionária. Estudar esta lição nos reconecta às raízes apostólicas e pentecostais da nossa fé.',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'A Preparação Espiritual Antes do Derramamento',
        synopsis:
          'Antes de o poder do Espírito descer sobre o cenáculo, houve obediência à Palavra de Cristo, perseverança em oração e unidade sincera entre os irmãos.',
        imageUrl: '/assets/ebd/pentecost_spirit.jpg',
        teacherTip:
          'Enfatize que os discípulos não ficaram ociosos durante os dez dias entre a Ascensão e Pentecostes: eles se dedicaram à oração unânime e ao estudo das Escrituras.',
        subtopics: [
          {
            number: '1',
            title: 'Obediência à promessa do Pai',
            content:
              'Jesus determinou expressamente que os apóstolos não se ausentassem de Jerusalém, mas aguardassem a promessa do Pai (At 1.4-5). Na economia divina, o revestimento de poder não nasce de ativismo humano ou pressa ministerial, mas da submissão confiante à agenda de Deus. Antes de enviar os discípulos até os confins da terra, o Senhor os chamou à dependência total do Espírito.',
            references: ['Lc 24.49', 'At 1.4-8'],
          },
          {
            number: '2',
            title: 'Unidade no cenáculo (homothymadon)',
            content:
              'Lucas emprega repetidamente o termo grego homothymadon ("unanimemente", "em um só acordo") para descrever o ambiente espiritual da primeira comunidade (At 1.14; 2.1). Onde há contenda, vaidade ou divisão, o Espírito é entristecido (Ef 4.30); porém, onde o povo de Deus se reúne em humildade, perdão mútuo e oração perseverante, cria-se o altar propício para o avivamento.',
            references: ['At 1.14', 'Sl 133.1-3', 'Ef 4.3'],
          },
          {
            number: '3',
            title: 'O cumprimento profético da Festa das Semanas',
            content:
              'Pentecostes ocorria cinquenta dias após a Páscoa, celebrando as primícias da colheita de trigo (Lv 23.15-21). Assim como Cristo, nossa Páscoa, foi sacrificado exatamente no tempo determinado, o Espírito Santo desceu no quinquagésimo dia para inaugurar as primícias da grande colheita espiritual entre judeus e gentios de todas as nações.',
            references: ['Lv 23.15-21', 'At 2.1', '1 Co 5.7'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Os Sinais de Pentecostes e a Pregação Cristocêntrica',
        synopsis:
          'Os sinais audíveis e visíveis de Atos 2 atraíram a multidão, mas foi a proclamação bíblica de Jesus crucificado e ressurreto que converteu cerca de três mil almas.',
        imageUrl: '/assets/ebd/scriptures_light.jpg',
        teacherTip:
          'Mostre à classe o equilíbrio saudável da teologia pentecostal clássica: poder do Espírito Santo sempre caminha de mãos dadas com exposição fiel das Escrituras.',
        subtopics: [
          {
            number: '1',
            title: 'Vento impetuoso e línguas como de fogo',
            content:
              'O som como de vento veemente simboliza a soberania, a força e o sopro vivificador do Espírito (gr. pneuma; hb. ruach — Ez 37.9; Jo 3.8). As línguas repartidas como de fogo remetem à presença purificadora e santificadora de Deus, tal como na sarça ardente e no monte Sinai (Êx 3.2; 19.18), pousando individualmente sobre cada crente para capacitá-lo a testemunhar.',
            references: ['At 2.2-3', 'Ez 37.9', 'Mt 3.11'],
          },
          {
            number: '2',
            title: 'O falar em outras línguas e o alcance universal',
            content:
              'Todos foram cheios do Espírito Santo e começaram a falar em outras línguas conforme o Espírito concedia (At 2.4). A promessa de Joel 2.28-32 rompia barreiras sociais, geracionais e geográficas: jovens e velhos, servos e servas receberiam o revestimento. Diferentemente de Babel, onde a confusão de línguas dispersou os homens, em Pentecostes o Espírito unifica povos diferentes em torno das grandezas de Deus.',
            references: ['At 2.4-11', 'Jl 2.28-32', 'Gn 11.7-9'],
          },
          {
            number: '3',
            title: 'O sermão de Pedro: Escritura, Cruz e Ressurreição',
            content:
              'Diante da perplexidade e da zombaria de alguns, Pedro levanta-se e fundamenta sua explicação inteiramente nas Escrituras (Joel 2, Salmo 16 e Salmo 110). Ele não exalta a experiência acima de Cristo; antes, aponta diretamente para Jesus de Nazaré — morto segundo o propósito redentor de Deus, ressuscitado com poder e exaltado como Senhor e Cristo (At 2.36).',
            references: ['At 2.14-36', 'Sl 16.8-11', 'Sl 110.1'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'Os Quatro Pilares da Igreja que Persevera',
        synopsis:
          'O avivamento verdadeiro não termina na emoção de um culto: ele produz discípulos constantes na doutrina, na comunhão, na Ceia e na vida de oração.',
        imageUrl: '/assets/ebd/church_fellowship.jpg',
        teacherTip:
          'Desenhe no quadro quatro colunas sustentando o telhado "Igreja Saudável" e convide os alunos a avaliarem qual pilar precisa ser fortalecido hoje.',
        subtopics: [
          {
            number: '1',
            title: 'Perseverança na doutrina dos apóstolos',
            content:
              'O primeiro pilar listado por Lucas é o ensino apostólico (gr. didache). Os novos convertidos não dependiam apenas de experiências pontuais; eles mergulharam no aprendizado sistemático das Escrituras e dos ensinos de Jesus transmitidos pelos apóstolos. Uma igreja sem Escola Bíblica sólida torna-se vulnerável a ventos de doutrina (Ef 4.14).',
            references: ['At 2.42', 'Ef 4.14', '2 Tm 3.16-17'],
          },
          {
            number: '2',
            title: 'Comunhão fraternal (koinonia) e partir do pão',
            content:
              'A koinonia cristã ia muito além de cumprimentos cordiais no templo: incluía cuidado mútuo, generosidade prática com os necessitados e celebração reverente da Ceia do Senhor de casa em casa. O Evangelho cria uma família espiritual visível onde ninguém caminha sozinho.',
            references: ['At 2.42-46', '1 Co 11.23-26', 'Gl 6.2'],
          },
          {
            number: '3',
            title: 'Constância nas orações e crescimento dado por Deus',
            content:
              'A igreja orava unida nos momentos públicos e nos lares. Como fruto natural dessa saúde espiritual — doutrina, comunhão, adoração e oração — havia temor santo, alegria genuína, graça diante de todo o povo e acréscimo diário de salvos operado pelo próprio Senhor.',
            references: ['At 2.42,47', '1 Ts 5.17', 'At 4.31'],
          },
        ],
      },
    ],
    conclusion:
      'O Pentecostes não foi apenas um evento isolado do primeiro século, mas o modelo permanente de dependência do Espírito Santo para a Igreja em todas as gerações. Quando nos unimos em oração, permanecemos firmes na Palavra e proclamamos a Cristo com ousadia, o Senhor continua transformando vidas e edificando Sua Igreja para a glória de Deus.',
    theologicalSubsidy: {
      title: 'Subsídio Teológico — O Significado de "Cheios do Espírito" em Lucas-Atos',
      content:
        'Nos escritos de Lucas, a expressão "ser cheio do Espírito Santo" (gr. pimplemi) destaca o revestimento capacitador para o testemunho profético e missionário (Lc 1.41,67; At 2.4; 4.8,31). Na tradição teológica pentecostal clássica (refletida nas obras de estudo da CPAD e na Bíblia de Estudo Pentecostal), distingue-se a regeneração operada pelo Espírito na conversão (Jo 3.5; 1 Co 12.13) do batismo no Espírito Santo como revestimento de poder para servir e testemunhar (At 1.8; 2.4). Além disso, Efésios 5.18 ordena no imperativo presente contínuo: "enchei-vos do Espírito", demonstrando que a plenitude espiritual precisa ser buscada e renovada diariamente.',
      sourceNote:
        'Síntese autoral baseada em estudos clássicos de Atos (Bíblia de Estudo Obreiro Aprovado / CPAD; Comentário Bíblico Expositivo Wiersbe — NT; Bíblia de Estudo Pentecostal).',
    },
    glossaryTerms: [
      {
        term: 'Pentecostes',
        original: 'Gr. Pentēkostē (Πεντηκοστή)',
        meaning: 'Literalmente "quinquagésimo dia"; designava a Festa das Semanas (Shavuot), celebrada 50 dias após a oferta das primícias na Páscoa.',
      },
      {
        term: 'Unanimemente',
        original: 'Gr. Homothymadon (ὁμοθυμαδόν)',
        meaning: 'Com uma só mente, paixão e propósito; indica profunda harmonia espiritual e relacional entre os discípulos.',
      },
      {
        term: 'Comunhão',
        original: 'Gr. Koinōnia (κοινωνία)',
        meaning: 'Participação em comum, parceria fraternal e compartilhamento generoso de bens, afetos e fé no Corpo de Cristo.',
      },
      {
        term: 'Doutrina',
        original: 'Gr. Didachē (διδαχή)',
        meaning: 'Ensino sistemático e autorizado da Palavra de Deus transmitido por Cristo e pelos apóstolos para edificação da Igreja.',
      },
    ],
    classroomDynamic: {
      title: 'Dinâmica das Quatro Colunas da Igreja Saudável',
      durationMinutes: 8,
      objective:
        'Levar a classe a diagnosticar de forma prática e participativa como os 4 pilares de Atos 2.42 se manifestam hoje na rotina pessoal e congregacional.',
      materials: [
        'Quadro branco ou cartolina dividida em 4 colunas (Doutrina, Comunhão, Partir do Pão, Orações)',
        'Caneta para quadro ou notas adesivas para os alunos',
      ],
      steps: [
        'Divida a classe em 4 pequenos grupos (ou duplas), atribuindo um pilar de Atos 2.42 a cada grupo.',
        'Dê 3 minutos para que cada grupo responda: "Qual é o maior desafio atual para viver este pilar e uma ação prática para fortalecê-lo nesta semana?"',
        'Peça a um representante de cada grupo para compartilhar em 1 minuto e anote as ações no quadro.',
        'Conclua mostrando que, se uma coluna enfraquece, toda a estrutura espiritual sente o impacto.',
      ],
      reflectionQuestion:
        'Entre os quatro pilares de Atos 2.42, qual deles tem recebido menos atenção em sua rotina cristã e qual passo prático você pode dar hoje?',
    },
    durationMinutes: 50,
    teachingScript: [
      {
        stage: 'Abertura, Oração e Leitura em Classe',
        minutes: 7,
        guidance:
          'Acolha alunos e visitantes, ore pedindo iluminação do Espírito Santo e conduza a leitura alternada de Atos 2.1-8, 37-42.',
        points: [
          'Pergunta quebra-gelo: O que diferencia uma reunião social comum de uma Igreja cheia do Espírito Santo?',
          'Leia o Texto Áureo (At 2.4) e a Verdade Prática em coro com a classe.',
        ],
      },
      {
        stage: 'Tópico I — A Preparação Espiritual (At 1.4-14; 2.1)',
        minutes: 12,
        guidance:
          'Exponha a obediência à promessa, a perseverança unânime em oração no cenáculo e o simbolismo das primícias em Pentecostes.',
        points: [
          'Destaque o termo grego homothymadon (unidade de propósito).',
          'Conecte Levítico 23 (primícias do trigo) à colheita espiritual das nações.',
        ],
      },
      {
        stage: 'Tópico II — Sinais e Sermão Cristocêntrico (At 2.2-36)',
        minutes: 13,
        guidance:
          'Explique os sinais do vento, fogo e línguas, enfatizando como Pedro interpretou tudo à luz de Joel 2 e pregou a Cristo crucificado e ressurreto.',
        points: [
          'O Espírito Santo sempre glorifica Jesus Cristo (Jo 16.14).',
          'Experiência espiritual autêntica é confirmada pelas Escrituras.',
        ],
      },
      {
        stage: 'Tópico III — Os Quatro Pilares + Dinâmica (At 2.42-47)',
        minutes: 13,
        guidance:
          'Apresente os quatro pilares e aplique a dinâmica das quatro colunas para engajar a participação da turma.',
        points: [
          'Doutrina, comunhão, partir do pão e orações geram crescimento saudável.',
        ],
      },
      {
        stage: 'Hora da Revisão e Oração Final',
        minutes: 5,
        guidance:
          'Projete ou leia as perguntas da Hora da Revisão e encerre orando por renovo espiritual e amor pela Palavra.',
        points: ['Lembre a turma da Leitura Diária para a próxima lição.'],
      },
    ],
    questionnaire: [
      {
        question: 'Qual era a atitude dos cerca de 120 discípulos antes do derramamento do Espírito em Atos 2?',
        answer: 'Estavam reunidos em unidade no cenáculo, obedecendo à ordem de Cristo e perseverando unanimemente em oração e súplicas.',
        reference: 'Atos 1.14-15; 2.1',
      },
      {
        question: 'O que a Festa de Pentecostes celebrava no Antigo Testamento e qual sua relação com Atos 2?',
        answer: 'Celebrava as primícias da colheita de trigo cinquenta dias após a Páscoa (Lv 23.15-21); em Atos 2, marcou as primícias da grande colheita espiritual das nações.',
        reference: 'Levítico 23.15-21; Atos 2.1,41',
      },
      {
        question: 'Qual profeta do Antigo Testamento Pedro citou para explicar biblicamente o fenômeno de Pentecostes?',
        answer: 'O profeta Joel (Joel 2.28-32), afirmando que nos últimos dias Deus derramaria do Seu Espírito sobre toda a carne.',
        reference: 'Atos 2.16-17',
      },
      {
        question: 'Qual foi o tema central do primeiro sermão cristão pregado por Pedro em Atos 2?',
        answer: 'A pessoa e a obra de Jesus Cristo: Sua morte redentora, Sua ressurreição gloriosa e Sua exaltação à direita de Deus como Senhor e Cristo.',
        reference: 'Atos 2.22-36',
      },
      {
        question: 'Quais são os quatro pilares de perseverança da Igreja Primitiva listados em Atos 2.42?',
        answer: 'A doutrina dos apóstolos, a comunhão (koinonia), o partir do pão e as orações.',
        reference: 'Atos 2.42',
      },
    ],
    practicalApplications: [
      'Avaliar honestamente se nossa rotina semanal contempla os quatro pilares de Atos 2.42.',
      'Cultivar espírito de unidade, perdão e oração intercessória pelos cultos e pela liderança da igreja.',
      'Buscar diariamente a plenitude do Espírito Santo (Ef 5.18) para testemunhar de Cristo com coragem e mansidão.',
      'Valorizar a Escola Bíblica Dominical como coluna de preservação da sã doutrina.',
    ],
    biblicalReferences: ['Lv 23.15-21', 'Jl 2.28-32', 'At 1.4-14', 'At 2.1-47', 'Ef 4.14', 'Ef 5.18'],
    complementaryMaterial: {
      summary:
        'Pentecostes (gr. pentekoste, quinquagésimo dia) correspondia à Festa das Semanas no Antigo Testamento (Lv 23.15-21). Em Atos 2, o Espírito Santo capacitou a Igreja com poder missionário, transformando discípulos antes temerosos em testemunhas intrépidas de Cristo.',
      recommendedReading: [
        'Bíblia de Estudo Obreiro Aprovado (CPAD) — Introdução e Notas de Atos dos Apóstolos',
        'Comentário Bíblico Expositivo Wiersbe (Novo Testamento Conciso — Atos 1–2)',
        'Teologia Sistemática Pentecostal (CPAD) — Capítulo sobre Pneumatologia',
      ],
      visualTip:
        'Utilize os Slides Animados desta lição destacando a ilustração do cenáculo e o diagrama dos 4 pilares de Atos 2.42.',
    },
    updatedAt: '2026-02-18',
  },
  {
    id: 'ebd-02',
    quarterTitle: 'A Família Cristã Segundo o Propósito de Deus',
    editionTag: 'Revista Interativa · Modelo Pedagógico CPAD · 2º Trimestre',
    lessonNumber: 2,
    title: 'O Lar Edificado na Rocha: Aliança, Perdão e Legado Espiritual',
    classLevel: 'Adultos',
    coverImage: '/assets/ebd/christian_family.jpg',
    goldenText:
      'Se o Senhor não edificar a casa, em vão trabalham os que a edificam.',
    goldenTextRef: 'Salmos 127.1',
    practicalTruth:
      'A família cristã só permanece firme diante das crises culturais quando Cristo é o centro da aliança conjugal e do ensino diário no lar.',
    classReadingRef: 'Salmos 127.1-5; Efésios 5.21-33; 6.1-4',
    classReadingVerses: [
      {
        ref: 'Sl 127.1',
        text: 'Se o Senhor não edificar a casa, em vão trabalham os que a edificam; se o Senhor não guardar a cidade, em vão vigia a sentinela.',
      },
      {
        ref: 'Sl 127.3',
        text: 'Eis que os filhos são herança do Senhor, e o fruto do ventre, o seu galardão.',
      },
      {
        ref: 'Ef 5.21',
        text: 'Sujeitando-vos uns aos outros no temor de Deus.',
      },
      {
        ref: 'Ef 5.25',
        text: 'Vós, maridos, amai vossa mulher, como também Cristo amou a igreja e a si mesmo se entregou por ela.',
      },
      {
        ref: 'Ef 6.4',
        text: 'E vós, pais, não provoqueis a ira a vossos filhos, mas criai-os na doutrina e admoestação do Senhor.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: 'Gn 2.18-24', theme: 'A instituição divina da família no Éden' },
      { day: 'Terça', ref: 'Dt 6.4-9', theme: 'O culto doméstico e o ensino contínuo aos filhos' },
      { day: 'Quarta', ref: 'Js 24.14-15', theme: 'A decisão firme de servir ao Senhor em casa' },
      { day: 'Quinta', ref: 'Sl 128.1-6', theme: 'A bem-aventurança do lar que teme a Deus' },
      { day: 'Sexta', ref: 'Ef 5.21-33', theme: 'O casamento como reflexo de Cristo e a Igreja' },
      { day: 'Sábado', ref: 'Cl 3.12-21', theme: 'Amor, perdão e harmonia nas relações familiares' },
    ],
    objectives: [
      'Reafirmar a origem divina e a natureza pactual da família segundo as Escrituras.',
      'Expor os papéis complementares de amor sacrificial, respeito mútuo e diálogo no lar cristão.',
      'Incentivar o resgate do culto doméstico e do discipulado intencional dos filhos.',
    ],
    introduction:
      'A família é a primeira instituição criada por Deus — anterior ao Estado e à própria Igreja local. Em uma época marcada pela fragilidade dos vínculos, pela sobrecarga digital e pela inversão de valores, a Escola Bíblica Dominical tem o dever urgente de resgatar o projeto original do Criador. O Salmo 127 e a Carta aos Efésios mostram que um lar abençoado não é resultado de sorte, mas de submissão mútua a Cristo e cultivo diário da Palavra.',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'Deus como o Arquiteto da Casa (Sl 127.1-2)',
        synopsis:
          'Sem a direção do Senhor, o esforço humano para construir estabilidade emocional e espiritual no lar torna-se cansativo e vulnerável.',
        imageUrl: '/assets/ebd/christian_family.jpg',
        teacherTip:
          'Destaque que "casa" no hebraico (bayit) refere-se tanto à morada quanto à dinastia/família inteira.',
        subtopics: [
          {
            number: '1',
            title: 'A insuficiência dos esforços puramente humanos',
            content:
              'Salomão não condena o trabalho diligente nem a prudência, mas adverte contra a autossuficiência que exclui Deus do centro do lar (Sl 127.1-2). Recursos materiais, conforto e boa educação não substituem a presença santificadora do Espírito Santo na mesa da família.',
            references: ['Sl 127.1-2', 'Mt 7.24-27'],
          },
          {
            number: '2',
            title: 'A aliança conjugal instituída no Éden',
            content:
              'O casamento não é um contrato temporário sujeito a humores passageiros, mas uma aliança sagrada diante de Deus (Ml 2.14-15). Os três princípios de Gênesis 2.24 — deixar, unir-se e tornar-se uma só carne — estabelecem proteção emocional, lealdade exclusiva e unidade de propósito.',
            references: ['Gn 2.24', 'Ml 2.14-15', 'Mt 19.4-6'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Relacionamentos Transformados pelo Espírito (Ef 5.18-33)',
        synopsis:
          'O segredo de Paulo para o lar harmonioso em Efésios 5 começa no versículo 18: "enchei-vos do Espírito". A plenitude espiritual muda a maneira como falamos e servimos em casa.',
        imageUrl: '/assets/ebd/church_fellowship.jpg',
        teacherTip:
          'Leia Efésios 5.21 antes de ler os versículos 22 e 25, mostrando o princípio da mútua sujeição no temor de Cristo.',
        subtopics: [
          {
            number: '1',
            title: 'Amor sacrificial e respeito edificante',
            content:
              'O marido é convocado a amar sua esposa com o padrão altíssimo do Calvário — amor que serve, protege, honra e renuncia ao egoísmo (Ef 5.25). A esposa responde com respeito sábio e cooperação voluntária (Ef 5.22,33). Não há espaço bíblico para autoritarismo, grosseria ou indiferença dentro de um lar cristão.',
            references: ['Ef 5.21-33', '1 Pe 3.7', 'Cl 3.18-19'],
          },
          {
            number: '2',
            title: 'Perdão rápido e comunicação restauradora',
            content:
              'Todo lar enfrenta tensões, cansaço e diferenças de temperamento. A diferença do lar edificado na Rocha é a prática de Efésios 4.26-32: não dormir alimentando ressentimento, substituir palavras ásperas por palavras que transmitem graça e perdoar assim como Cristo nos perdoou.',
            references: ['Ef 4.26-32', 'Cl 3.13', 'Pv 15.1'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'O Culto Doméstico e o Legado às Próximas Gerações',
        synopsis:
          'A igreja apoia a formação espiritual, mas a responsabilidade primária de discipular os filhos pertence aos pais no ambiente cotidiano do lar.',
        imageUrl: '/assets/ebd/scriptures_light.jpg',
        teacherTip:
          'Desmistifique o culto doméstico: 10 a 15 minutos constantes com leitura bíblica breve, conversa e oração valem mais que reuniões longas e raras.',
        subtopics: [
          {
            number: '1',
            title: 'Os filhos como herança confiada por Deus',
            content:
              'Em Salmos 127.3-5, os filhos são chamados de herança do Senhor e flechas na mão do valente. Flechas exigem preparo cuidadoso, direção clara e lançamento consciente para um alvo nobre — jamais abandono diante das telas ou rigidez sem afeto (Ef 6.4).',
            references: ['Sl 127.3-5', 'Ef 6.1-4', 'Pv 22.6'],
          },
          {
            number: '2',
            title: 'Ensinando a Palavra no ritmo da vida diária',
            content:
              'Deuteronômio 6.6-7 mostra que a fé é transmitida de forma natural: "assentado em tua casa, e andando pelo caminho, e deitando-te, e levantando-te". Quando os filhos veem coerência entre o que os pais cantam no templo e como vivem na sala de estar, a fé torna-se desejável e sólida.',
            references: ['Dt 6.4-9', '2 Tm 1.5', '2 Tm 3.15'],
          },
        ],
      },
    ],
    conclusion:
      'Nenhuma família é perfeita, mas toda família entregue ao senhorio de Jesus Cristo pode ser restaurada e fortalecida. Decida hoje, como Josué, fazer do seu lar um santuário de oração, perdão e fidelidade à Palavra de Deus.',
    theologicalSubsidy: {
      title: 'Subsídio Pastoral — O Conceito Bíblico de Aliança (Berith) na Família',
      content:
        'No Antigo Testamento, o termo hebraico berith (aliança) designa um pacto solene fundamentado na fidelidade (hesed) e não na conveniência momentânea. Ao aplicar esse conceito ao casamento (Ml 2.14; Pv 2.17), a Bíblia eleva a família acima de meros arranjos sociais. Em Efésios 5.32, Paulo revela o "grande mistério": o lar cristão é uma parábola viva do amor fiel de Cristo pela Sua Igreja.',
      sourceNote:
        'Síntese pedagógica alinhada à grade temática de Família Cristã (CPAD / Comentário Expositivo Wiersbe — Efésios).',
    },
    glossaryTerms: [
      {
        term: 'Aliança',
        original: 'Hb. Berîth (בְּרִית)',
        meaning: 'Pacto solene de fidelidade mútua selado diante de Deus, sustentado por compromisso e amor leal.',
      },
      {
        term: 'Amor Ágape',
        original: 'Gr. Agapē (ἀγάπη)',
        meaning: 'Amor sacrificial, volitivo e constante que busca o bem do cônjuge e dos filhos independentemente de méritos.',
      },
      {
        term: 'Admoestação',
        original: 'Gr. Nouthesia (νουθεσία)',
        meaning: 'Instrução amorosa que coloca a verdade de Deus na mente e no coração dos filhos com equilíbrio e firmeza.',
      },
    ],
    classroomDynamic: {
      title: 'Mapa do Altar no Lar (Compromisso Semanal)',
      durationMinutes: 7,
      objective: 'Ajudar cada aluno a identificar um hábito concreto para fortalecer o ambiente espiritual da sua casa nesta semana.',
      materials: ['Cartões pequenos ou caderno pessoal dos alunos'],
      steps: [
        'Peça que cada aluno escreva silenciosamente 2 hábitos que deseja cultivar em casa (ex.: culto doméstico de 10 min, refeição sem celular, pedido de perdão).',
        'Convide 2 ou 3 voluntários a compartilharem uma prática que já funciona bem em sua família.',
        'Encerre formando um círculo de oração intercedendo especificamente pelas famílias da igreja.',
      ],
      reflectionQuestion:
        'Se Jesus fosse hoje um hóspede visível em sua mesa de jantar, qual atitude familiar Ele mais elogiaria e qual Ele convidaria a ajustar?',
    },
    durationMinutes: 50,
    teachingScript: [
      {
        stage: 'Abertura e Leitura Bíblica em Classe',
        minutes: 7,
        guidance: 'Ore pelas famílias presentes e faça a leitura responsiva de Salmos 127.1-5 e Efésios 5.21-25.',
        points: ['Pergunta inicial: Qual memória espiritual da casa dos seus pais marcou você para sempre?'],
      },
      {
        stage: 'Tópico I — Deus como Arquiteto do Lar',
        minutes: 12,
        guidance: 'Exponha Salmos 127.1-2 e Gênesis 2.24, diferenciando contrato social de aliança bíblica.',
        points: ['A casa firme precisa de fundamento na Rocha (Mt 7.24).'],
      },
      {
        stage: 'Tópico II — Amor, Respeito e Perdão em Cristo',
        minutes: 14,
        guidance: 'Mostre a conexão entre ser cheio do Espírito (Ef 5.18) e viver em harmonia conjugal e familiar.',
        points: ['Prática de Efésios 4.26-32 nas tensões do cotidiano.'],
      },
      {
        stage: 'Tópico III — Culto Doméstico e Legado + Dinâmica',
        minutes: 12,
        guidance: 'Incentive a prática semanal do culto doméstico e conduza a dinâmica do Mapa do Altar no Lar.',
        points: ['Pequenos hábitos constantes formam grandes raízes espirituais.'],
      },
      {
        stage: 'Revisão e Oração pelas Famílias',
        minutes: 5,
        guidance: 'Revise as 3 perguntas principais e ore pelos casais, pais, filhos e familiares ainda não convertidos.',
        points: ['Incentive o desafio da semana sem telas durante as refeições.'],
      },
    ],
    questionnaire: [
      {
        question: 'Qual é o alerta central de Salmos 127.1 para quem deseja construir uma família saudável?',
        answer: 'Sem a direção e a bênção do Senhor edificando a casa, todo esforço puramente humano torna-se insuficiente e vão.',
        reference: 'Salmos 127.1',
      },
      {
        question: 'Qual é o padrão bíblico que Paulo apresenta ao marido em Efésios 5.25?',
        answer: 'Amar sua esposa sacrificialmente, assim como Cristo amou a Igreja e a si mesmo se entregou por ela.',
        reference: 'Efésios 5.25',
      },
      {
        question: 'De acordo com Deuteronômio 6.6-7, em que momentos os pais devem ensinar a Palavra aos filhos?',
        answer: 'De forma contínua na rotina diária: em casa, andando pelo caminho, ao deitar e ao levantar.',
        reference: 'Deuteronômio 6.6-7',
      },
      {
        question: 'Qual equilíbrio Efésios 6.4 exige dos pais na criação dos filhos?',
        answer: 'Não provocar a ira dos filhos por excesso de rigor ou injustiça, mas criá-los na disciplina e admoestação do Senhor.',
        reference: 'Efésios 6.4',
      },
    ],
    practicalApplications: [
      'Instituir ou retomar o culto doméstico ao menos 2 vezes por semana (10 a 15 minutos).',
      'Praticar o perdão rápido e palavras de encorajamento dentro de casa.',
      'Reservar tempo de qualidade sem telas para ouvir cônjuge e filhos com atenção genuína.',
    ],
    biblicalReferences: ['Gn 2.24', 'Dt 6.4-9', 'Js 24.15', 'Sl 127.1-5', 'Ef 5.18-33', 'Ef 6.1-4'],
    complementaryMaterial: {
      summary:
        'A família cristã é a célula vital da igreja e o primeiro campo de discipulado. O modelo de Efésios 5–6 une espiritualidade pentecostal (v. 18) com responsabilidade afetiva e pedagógica diária.',
      recommendedReading: [
        'Bíblia de Estudo Obreiro Aprovado (CPAD) — Notas sobre Efésios 5–6',
        'Comentário Bíblico Expositivo Wiersbe (NT Conciso — Efésios)',
      ],
      visualTip:
        'Use o slide "Aliança e Culto Doméstico" para estimular testemunhos breves sobre práticas familiares saudáveis.',
    },
    updatedAt: '2026-02-20',
  },
  {
    id: 'ebd-03',
    quarterTitle: 'Fundamentos da Fé para a Juventude Cristã',
    editionTag: 'Revista Interativa · Jovens · Modelo CPAD',
    lessonNumber: 3,
    title: 'Identidade em Cristo em Tempos de Pressão Digital',
    classLevel: 'Jovens',
    coverImage: '/assets/ebd/youth_courage.jpg',
    goldenText:
      'E não vos conformeis com este mundo, mas transformai-vos pela renovação do vosso entendimento, para que experimenteis qual seja a boa, agradável e perfeita vontade de Deus.',
    goldenTextRef: 'Romanos 12.2',
    practicalTruth:
      'A mente renovada diariamente pela Palavra protege o jovem cristão contra a aprovação superficial e firma sua identidade inabalável em Cristo.',
    classReadingRef: 'Romanos 12.1-2; Filipenses 4.8; 1 Timóteo 4.12',
    classReadingVerses: [
      {
        ref: 'Rm 12.1',
        text: 'Rogo-vos, pois, irmãos, pela compaixão de Deus, que apresenteis o vosso corpo em sacrifício vivo, santo e agradável a Deus, que é o vosso culto racional.',
      },
      {
        ref: 'Rm 12.2',
        text: 'E não vos conformeis com este mundo, mas transformai-vos pela renovação do vosso entendimento, para que experimenteis qual seja a boa, agradável e perfeita vontade de Deus.',
      },
      {
        ref: 'Fp 4.8',
        text: 'Quanto ao mais, irmãos, tudo o que é verdadeiro, tudo o que é honesto, tudo o que é justo, tudo o que é puro, tudo o que é amável, tudo o que é de boa fama, se há alguma virtude, e se há algum louvor, nisso pensai.',
      },
      {
        ref: '1 Tm 4.12',
        text: 'Ninguém despreze a tua mocidade; mas sê o exemplo dos fiéis, na palavra, no trato, no amor, no espírito, na fé, na pureza.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: 'Sl 139.13-16', theme: 'Criados com valor e propósito eterno por Deus' },
      { day: 'Terça', ref: 'Rm 12.1-2', theme: 'Culto racional e renovação da mente' },
      { day: 'Quarta', ref: 'Fp 4.8', theme: 'O filtro bíblico dos pensamentos e conteúdos' },
      { day: 'Quinta', ref: '1 Jo 2.15-17', theme: 'Vencendo as seduções passageiras deste século' },
      { day: 'Sexta', ref: 'Cl 3.1-4', theme: 'Pensar nas coisas que são de cima' },
      { day: 'Sábado', ref: '1 Tm 4.12-16', theme: 'Juventude que inspira pela palavra e pureza' },
    ],
    objectives: [
      'Diagnosticar como os algoritmos e a busca por aprovação digital tentam redefinir o valor pessoal do jovem.',
      'Compreender o contraste bíblico entre "conformar-se" (pressão externa) e "transformar-se" (obra interna do Espírito).',
      'Aplicar o filtro de Filipenses 4.8 e estabelecer disciplinas práticas de leitura bíblica e serviço na igreja local.',
    ],
    introduction:
      'Nunca uma geração esteve tão conectada e, ao mesmo tempo, tão pressionada pela comparação, pela ansiedade e pela crise de identidade. Em Romanos 12, após onze capítulos de profunda exposição sobre a graça e a salvação, o apóstolo Paulo convoca os crentes a uma resposta prática: oferecer a vida inteira como culto racional e recusar o molde passageiro deste século. Esta lição equipa a juventude cristã para viver com autenticidade, coragem e propósito real.',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'Recusando o Molde Passageiro Deste Século',
        synopsis:
          'O mundo tenta comprimir o jovem cristão em seus padrões de consumo, vaidade e relativismo moral; a Palavra chama à contracultura do Reino.',
        imageUrl: '/assets/ebd/youth_courage.jpg',
        teacherTip:
          'Use a metáfora da forma de barro: "conformar-se" significa deixar-se pressionar por fora até assumir o formato da caixa do mundo.',
        subtopics: [
          {
            number: '1',
            title: 'A armadilha da aprovação superficial',
            content:
              'Métricas digitais, curtidas e comparações irreais produzem um ciclo exaustivo de insegurança ou soberba. Porém, o valor do jovem cristão não oscila com tendências da internet: foi selado na cruz de Cristo e confirmado pela adoção como filho de Deus (Jo 1.12; Gl 2.20).',
            references: ['Gl 1.10', 'Jo 1.12', 'Sl 139.14'],
          },
          {
            number: '2',
            title: 'O culto racional: corpo, mente e escolhas',
            content:
              'Paulo liga diretamente a consagração do corpo (Rm 12.1) à renovação da mente (Rm 12.2). Não existe espiritualidade autêntica que separe o louvor de domingo das escolhas privadas de segunda a sábado — inclusive no uso do celular, nos relacionamentos e nos estudos.',
            references: ['Rm 12.1', '1 Co 6.19-20'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Metamorfose Espiritual: A Renovação da Mente',
        synopsis:
          'O Espírito Santo não faz maquiagem externa: Ele produz uma transformação profunda de caráter a partir do contato diário com a verdade bíblica.',
        imageUrl: '/assets/ebd/scriptures_light.jpg',
        teacherTip:
          'Explore o verbo grego metamorphoo (Rm 12.2) — a mesma palavra da Transfiguração de Jesus em Mateus 17.2.',
        subtopics: [
          {
            number: '1',
            title: 'De dentro para fora (metamorphoo)',
            content:
              'Enquanto o mundo tenta moldar de fora para dentro (syschematizo), Deus opera uma metamorfose de dentro para fora (metamorphoo). A leitura orante das Escrituras recalibra nossos desejos, valores e critérios de decisão.',
            references: ['Rm 12.2', '2 Co 3.18', 'Sl 119.9-11'],
          },
          {
            number: '2',
            title: 'O filtro prático de Filipenses 4.8',
            content:
              'Aquilo que alimenta continuamente a mente acaba moldando o coração. Paulo fornece seis filtros claros para avaliar músicas, séries, conversas e redes: é verdadeiro? honesto? justo? puro? amável? de boa fama? Guardar a mente é um ato de inteligência espiritual.',
            references: ['Fp 4.8', 'Pv 4.23', 'Cl 3.2'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'Juventude com Propósito, Exemplo e Serviço Real',
        synopsis:
          'A identidade em Cristo amadurece quando o jovem deixa de ser apenas consumidor de conteúdo e passa a servir com coragem na igreja e na sociedade.',
        imageUrl: '/assets/ebd/missions_world.jpg',
        teacherTip:
          'Convide a turma a identificar dons práticos que podem ser colocados em ação na igreja local já neste mês.',
        subtopics: [
          {
            number: '1',
            title: 'Exemplo em seis dimensões (1 Tm 4.12)',
            content:
              'Paulo instrui o jovem Timóteo a não esperar a velhice para ter impacto espiritual, mas tornar-se referência na palavra, na conduta, no amor, no espírito, na fé e na pureza. A autoridade espiritual nasce da coerência.',
            references: ['1 Tm 4.12', 'Dn 1.8', '1 Jo 2.14'],
          },
          {
            number: '2',
            title: 'Experimentando a vontade de Deus na prática',
            content:
              'Muitos jovens desejam descobrir a vontade de Deus para o futuro (carreira, casamento, ministério), mas negligenciam a vontade revelada para o hoje: santidade, gratidão, comunhão presencial e serviço ao próximo (1 Ts 4.3; 5.18).',
            references: ['Rm 12.2', '1 Ts 4.3', 'Mt 28.19-20'],
          },
        ],
      },
    ],
    conclusion:
      'Ser jovem cristão hoje exige coragem para nadar contra a corrente sem perder a doçura do Evangelho. Quando entregamos nossa mente à renovação do Espírito Santo, descobrimos que a vontade de Deus não é um fardo, mas o caminho bom, agradável e perfeito para uma vida plena.',
    theologicalSubsidy: {
      title: 'Subsídio Exegético — Syschematizo vs. Metamorphoo em Romanos 12.2',
      content:
        'A força pedagógica de Romanos 12.2 reside no contraste entre dois verbos gregos no imperativo presente contínuo. Syschematizo ("conformar-se") deriva de schema — a aparência externa, mutável e superficial, como uma máscara ou moda passageira. Já metamorphoo ("transformar-se") deriva de morphe — a forma essencial e genuína. A gramática no tempo presente indica processo contínuo: "deixem de se moldar a este século e continuem sendo transformados dia após dia".',
      sourceNote:
        'Análise lexical adaptada para classe de Jovens (Comentário Bíblico Bruce NVI; Comentário Wiersbe — Romanos).',
    },
    glossaryTerms: [
      {
        term: 'Conformar-se',
        original: 'Gr. Syschēmatizō (συσχηματίζω)',
        meaning: 'Assumir a forma externa ou padrão superficial de algo; ceder passivamente à pressão cultural do ambiente.',
      },
      {
        term: 'Transformar-se',
        original: 'Gr. Metamorphoō (μεταμορφόω)',
        meaning: 'Mudança profunda de natureza e caráter operada pelo Espírito Santo de dentro para fora.',
      },
      {
        term: 'Culto Racional',
        original: 'Gr. Logikēn latreian (λογικὴν λατρείαν)',
        meaning: 'Adoração consciente, espiritual e coerente que envolve toda a existência e inteligência do crente.',
      },
    ],
    classroomDynamic: {
      title: 'Teste do Filtro de Filipenses 4.8',
      durationMinutes: 8,
      objective: 'Exercitar o discernimento cristão frente a situações reais do cotidiano universitário, profissional e digital.',
      materials: ['Quadro branco com duas colunas: "Molde do Mundo" vs. "Mente Renovada"'],
      steps: [
        'Peça à turma que liste 4 pressões reais enfrentadas por jovens hoje (ex.: redes sociais, relativismo na faculdade, pressa afetiva, comparação financeira).',
        'Para cada pressão, construam juntos a resposta da "Mente Renovada" ancorada em um versículo bíblico.',
        'Lance o desafio dos 7 dias: "Bíblia antes das telas" nos primeiros 15 minutos da manhã.',
      ],
      reflectionQuestion:
        'Se alguém analisasse apenas o seu histórico de tempo e atenção da última semana, o que concluiria que está moldando a sua mente?',
    },
    durationMinutes: 50,
    teachingScript: [
      {
        stage: 'Conexão Inicial e Leitura em Classe',
        minutes: 8,
        guidance: 'Peça aos alunos que citem pressões cotidianas nas redes, faculdade ou trabalho e leiam juntos Romanos 12.1-2 e Filipenses 4.8.',
        points: ['Comparação constante', 'Ansiedade por aprovação', 'Relativização dos valores bíblicos'],
      },
      {
        stage: 'Tópico I — Não Entrar na Forma do Mundo',
        minutes: 13,
        guidance: 'Explique o verbo "conformar-se" e mostre que nossa identidade já foi definida por Cristo na cruz.',
        points: ['O mundo molda de fora para dentro; o Espírito transforma de dentro para fora.'],
      },
      {
        stage: 'Tópico II — Metamorfose e o Filtro de Filipenses 4.8',
        minutes: 14,
        guidance: 'Aplique os seis critérios de Paulo ao consumo diário de conteúdos, amizades e entretenimento.',
        points: ['Aquilo que alimenta a mente dirige os afetos e as escolhas.'],
      },
      {
        stage: 'Tópico III — Propósito, Serviço e Dinâmica',
        minutes: 10,
        guidance: 'Conduza o quadro comparativo e desafie os jovens a se engajarem em um ministério da igreja local.',
        points: ['Definir o desafio "Bíblia antes das telas" com a turma.'],
      },
      {
        stage: 'Revisão e Oração pela Juventude',
        minutes: 5,
        guidance: 'Aplique as perguntas de fixação e ore por firmeza espiritual, sabedoria nas decisões e ousadia no testemunho.',
        points: ['Reforçar a leitura diária da semana seguinte.'],
      },
    ],
    questionnaire: [
      {
        question: 'O que significa literalmente "não vos conformeis com este século" em Romanos 12.2?',
        answer: 'Não permitir que os padrões, modas e valores passageiros desta era moldem o pensamento e o comportamento do cristão.',
        reference: 'Romanos 12.2',
      },
      {
        question: 'Qual a diferença entre conformação (syschematizo) e transformação (metamorphoo)?',
        answer: 'A conformação é uma pressão externa e superficial; a transformação é uma mudança profunda de essência operada pelo Espírito de dentro para fora.',
        reference: 'Romanos 12.2; 2 Coríntios 3.18',
      },
      {
        question: 'Quais virtudes compõem o filtro mental ensinado por Paulo em Filipenses 4.8?',
        answer: 'Tudo o que é verdadeiro, honesto, justo, puro, amável, de boa fama, virtuoso e digno de louvor.',
        reference: 'Filipenses 4.8',
      },
      {
        question: 'Em quais áreas 1 Timóteo 4.12 convoca o jovem cristão a ser exemplo dos fiéis?',
        answer: 'Na palavra, no trato (conduta), no amor, no espírito, na fé e na pureza.',
        reference: '1 Timóteo 4.12',
      },
    ],
    practicalApplications: [
      'Estabelecer a regra "Bíblia antes das telas" nos primeiros 15 minutos do dia.',
      'Aplicar o filtro de Filipenses 4.8 às redes sociais, músicas e conversas semanais.',
      'Servir ativamente em um ministério da igreja local (evangelismo, louvor, mídia, recepção ou EBD).',
    ],
    biblicalReferences: ['Sl 139.13-16', 'Rm 12.1-2', '2 Co 3.18', 'Fp 4.8', 'Cl 3.1-4', '1 Tm 4.12'],
    complementaryMaterial: {
      summary:
        'A palavra grega metamorphoo (transformai-vos) é a mesma usada na Transfiguração de Jesus (Mt 17.2), revelando que Deus deseja refletir o caráter de Cristo através da juventude.',
      recommendedReading: [
        'Comentário Bíblico Bruce NVI (Romanos 12)',
        'Bíblia do Pregador Pentecostal (SBB) — Notas à Juventude',
        'Comentário Bíblico Expositivo Wiersbe (NT Conciso — Romanos)',
      ],
      visualTip:
        'Use os Slides Animados da lição para projetar a tabela comparativa "Molde do Mundo vs. Mente Renovada" e o Quiz interativo.',
    },
    updatedAt: '2026-02-20',
  },
  {
    id: 'ebd-04',
    quarterTitle: 'Missão, Evangelismo e Discipulado no Novo Testamento',
    editionTag: 'Revista Interativa · Adolescentes · Modelo CPAD',
    lessonNumber: 4,
    title: 'Pescadores de Homens: Coragem para Falar de Jesus na Escola e Entre Amigos',
    classLevel: 'Adolescentes',
    coverImage: '/assets/ebd/missions_world.jpg',
    goldenText:
      'Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo.',
    goldenTextRef: 'Mateus 28.19',
    practicalTruth:
      'Jesus chama adolescentes comuns para serem Suas testemunhas autênticas, começando pelos amigos, pela escola e pela própria família.',
    classReadingRef: 'Mateus 4.18-22; 28.18-20; Atos 1.8',
    classReadingVerses: [
      {
        ref: 'Mt 4.19',
        text: 'E disse-lhes: Vinde após mim, e eu vos farei pescadores de homens.',
      },
      {
        ref: 'Mt 28.18',
        text: 'E, chegando-se Jesus, falou-lhes, dizendo: É-me dado todo o poder no céu e na terra.',
      },
      {
        ref: 'Mt 28.19',
        text: 'Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo;',
      },
      {
        ref: 'Mt 28.20',
        text: 'ensinando-as a guardar todas as coisas que eu vos tenho mandado; e eis que eu estou convosco todos os dias, até à consumação dos séculos.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: 'Mt 4.18-22', theme: 'O chamado às margens do mar da Galileia' },
      { day: 'Terça', ref: 'Mt 5.13-16', theme: 'Sal da terra e luz do mundo' },
      { day: 'Quarta', ref: 'Jo 1.40-46', theme: 'André e Filipe: "Vem e vê!"' },
      { day: 'Quinta', ref: 'Rm 1.16', theme: 'Não se envergonhar do Evangelho' },
      { day: 'Sexta', ref: '1 Pe 3.15', theme: 'Responder com mansidão e temor' },
      { day: 'Sábado', ref: 'Mt 28.18-20', theme: 'A Grande Comissão e a promessa da presença' },
    ],
    objectives: [
      'Mostrar que o chamado missionário começa com seguir Jesus de perto antes de falar dEle.',
      'Vencer a timidez e o medo de críticas na escola com estratégias bíblicas de testemunho natural.',
      'Ensinar a apresentar o Evangelho com simplicidade, empatia e coerência de vida.',
    ],
    introduction:
      'Muitos adolescentes pensam que evangelismo é tarefa exclusiva de pastores ou missionários em países distantes. Mas quando Jesus caminhou à beira do mar da Galileia, Ele chamou pescadores jovens e comuns, prometendo: "Vinde após mim, e eu vos farei pescadores de homens". Evangelizar não significa discutir ou impor crenças, mas compartilhar com amor o Jesus que transformou nossa própria vida.',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'Primeiro Seguir, Depois Pescar (Mt 4.19)',
        synopsis:
          'Ninguém consegue apresentar com entusiasmo um Cristo com quem não caminha todos os dias.',
        imageUrl: '/assets/ebd/missions_world.jpg',
        teacherTip:
          'Ressalte a promessa "Eu vos farei": Jesus não exige que estejamos prontos antes de começar — Ele nos capacita no caminho.',
        subtopics: [
          {
            number: '1',
            title: 'O convite pessoal de Jesus',
            content:
              'Antes de entregar uma tarefa aos discípulos, Jesus os convidou para um relacionamento ("Vinde após mim"). Quanto mais conhecemos a graça e o caráter de Cristo na leitura bíblica e na oração, mais natural se torna falar dEle.',
            references: ['Mt 4.19', 'Mc 3.14'],
          },
          {
            number: '2',
            title: 'O método simples de André e Filipe: "Vem e vê"',
            content:
              'Você não precisa saber responder a todas as perguntas difíceis de teologia para ser usado por Deus. Em João 1, André levou seu irmão Pedro a Jesus e Filipe disse a Natanael simplesmente: "Vem e vê". Compartilhar o que Deus fez em você e convidar um amigo para a igreja já é evangelismo real.',
            references: ['Jo 1.40-46', 'Jo 4.28-29'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Vencendo a Vergonha na Escola e nas Redes (Rm 1.16)',
        synopsis:
          'A coerência no caráter, o respeito aos professores e a amizade verdadeira abrem portas que nenhum debate agressivo consegue abrir.',
        imageUrl: '/assets/ebd/youth_courage.jpg',
        teacherTip:
          'Converse abertamente sobre o medo de zombarias na escola — valide o sentimento e mostre como Jesus promete estar conosco todos os dias.',
        subtopics: [
          {
            number: '1',
            title: 'Testemunho silencioso que fala alto',
            content:
              'Antes de os amigos ouvirem nossas palavras, eles observam nossas atitudes: honestidade nas provas, recusa ao bullying, respeito aos colegas isolados e domínio da língua. Assim brilha a luz diante dos homens (Mt 5.16).',
            references: ['Mt 5.13-16', 'Fp 2.15'],
          },
          {
            number: '2',
            title: 'Mansidão e coragem ao explicar a fé',
            content:
              'Pedro orienta que estejamos sempre preparados para responder a todo aquele que pedir a razão da esperança que há em nós — porém "com mansidão e temor" (1 Pe 3.15). Firmeza bíblica jamais precisa de arrogância.',
            references: ['1 Pe 3.15', 'Rm 1.16', 'Cl 4.5-6'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'A Promessa que Sustenta a Missão (Mt 28.18-20)',
        synopsis:
          'Não vamos sozinhos: vamos sob a autoridade de Cristo e acompanhados pela Sua presença todos os dias.',
        imageUrl: '/assets/ebd/pentecost_spirit.jpg',
        teacherTip:
          'Mostre a estrutura sanduíche de Mateus 28.18-20: começa com "Todo poder me foi dado" e termina com "Eu estou convosco todos os dias".',
        subtopics: [
          {
            number: '1',
            title: 'Fazer discípulos, não apenas ouvintes',
            content:
              'Na Grande Comissão, o verbo principal no original grego é "fazei discípulos" (matheteusate). Isso envolve anunciar o Evangelho, caminhar junto na amizade cristã e ajudar outros a conhecerem e obedecerem a Jesus.',
            references: ['Mt 28.19-20', '2 Tm 2.2'],
          },
          {
            number: '2',
            title: 'Oração estratégica por amigos',
            content:
              'Todo grande avivamento começou em oração. Quando um adolescente escolhe orar diariamente por 3 amigos da escola, Deus cria oportunidades inesperadas de conversa, consolo e convite.',
            references: ['At 1.8', 'Cl 4.2-4'],
          },
        ],
      },
    ],
    conclusion:
      'Deus colocou você exatamente na escola, no bairro e na família onde está porque há pessoas ali que só ouvirão o amor de Jesus através da sua voz e do seu exemplo. Aceite hoje o chamado para ser sal e luz!',
    theologicalSubsidy: {
      title: 'Subsídio Pedagógico — O Verbo Central da Grande Comissão',
      content:
        'Em Mateus 28.19-20, embora apareçam quatro ações em português ("ide", "ensinai/fazei discípulos", "batizando", "ensinando"), no texto grego há apenas um imperativo principal: matheteusate ("fazei discípulos"). Os demais são particípios que explicam como cumprir a ordem: "enquanto ides" (no curso normal da vida — escola, casa, trabalho), batizando e ensinando a guardar a Palavra.',
      sourceNote:
        'Subsídio exegético de Mateus 28 para professores de Adolescentes e Jovens (Wiersbe NT Conciso / CPAD).',
    },
    glossaryTerms: [
      {
        term: 'Fazer Discípulos',
        original: 'Gr. Mathēteuō (μαθητεύω)',
        meaning: 'Conduzir alguém a tornar-se aprendiz e seguidor comprometido de Jesus Cristo.',
      },
      {
        term: 'Evangelho',
        original: 'Gr. Euangelion (εὐαγγέλιον)',
        meaning: 'Literalmente "Boas Novas": o anúncio alegre da salvação gratuita em Jesus Cristo.',
      },
      {
        term: 'Testemunha',
        original: 'Gr. Martys (μάρτυς)',
        meaning: 'Aquele que relata com fidelidade o que viu, ouviu e experimentou pessoalmente.',
      },
    ],
    classroomDynamic: {
      title: 'Projeto "3 Amigos em Oração"',
      durationMinutes: 8,
      objective: 'Transformar a lição em prática missionária concreta já na próxima segunda-feira na escola.',
      materials: ['Pequenos cartões em branco e canetas'],
      steps: [
        'Entregue um cartão a cada adolescente e peça que escreva o primeiro nome de 3 amigos ou colegas que ainda não conhecem Jesus.',
        'Peça que pensem em um gesto concreto de gentileza para praticar com um deles esta semana.',
        'Ensaie em duplas (2 minutos) como contar em 60 segundos "o que Jesus significa para mim" sem usar jargões difíceis.',
        'Façam uma oração coletiva levantando os cartões diante de Deus.',
      ],
      reflectionQuestion:
        'Qual amigo seu está passando por um momento difícil e precisa ouvir uma palavra de esperança vinda de você esta semana?',
    },
    durationMinutes: 45,
    teachingScript: [
      {
        stage: 'Quebra-Gelo e Leitura em Classe',
        minutes: 7,
        guidance: 'Pergunte quem tem dificuldade de falar de Jesus na escola e leiam Mateus 4.18-22 e 28.18-20.',
        points: ['Validar desafios reais sem julgamento.'],
      },
      {
        stage: 'Tópico I — Seguir Antes de Pescar',
        minutes: 10,
        guidance: 'Mostre a história de André e Filipe (Jo 1) e a simplicidade do convite "Vem e vê".',
        points: ['Não precisamos ser perfeitos, mas sinceros.'],
      },
      {
        stage: 'Tópico II — Luz na Escola e nas Redes',
        minutes: 11,
        guidance: 'Discuta atitudes práticas: honestidade, combate ao bullying e mansidão (1 Pe 3.15).',
        points: ['Caráter coerente abre portas para o Evangelho.'],
      },
      {
        stage: 'Tópico III — Grande Comissão + Dinâmica "3 Amigos"',
        minutes: 12,
        guidance: 'Explique Mateus 28.18-20 e aplique a dinâmica do cartão de oração pelos amigos.',
        points: ['Jesus promete estar conosco todos os dias.'],
      },
      {
        stage: 'Quiz e Oração Missionária',
        minutes: 5,
        guidance: 'Revise as 3 questões principais e ore pelos amigos anotados nos cartões.',
        points: ['Combinar de compartilhar experiências no domingo seguinte.'],
      },
    ],
    questionnaire: [
      {
        question: 'O que Jesus prometeu aos pescadores da Galileia se eles O seguissem?',
        answer: 'Que Ele mesmo os faria pescadores de homens.',
        reference: 'Mateus 4.19',
      },
      {
        question: 'Qual postura 1 Pedro 3.15 recomenda quando explicamos nossa fé a alguém?',
        answer: 'Responder com mansidão e temor (respeito), mantendo boa consciência.',
        reference: '1 Pedro 3.15',
      },
      {
        question: 'Qual é a promessa final de Jesus na Grande Comissão para encorajar seus discípulos?',
        answer: '"E eis que eu estou convosco todos os dias, até à consumação dos séculos."',
        reference: 'Mateus 28.20',
      },
    ],
    practicalApplications: [
      'Orar diariamente por 3 amigos da escola ou do bairro.',
      'Demonstrar o amor de Cristo acolhendo colegas excluídos e mantendo integridade nas atividades.',
      'Convidar um amigo para o culto de adolescentes ou para a Escola Bíblica Dominical.',
    ],
    biblicalReferences: ['Mt 4.18-22', 'Mt 5.13-16', 'Mt 28.18-20', 'Jo 1.40-46', 'Rm 1.16', '1 Pe 3.15'],
    complementaryMaterial: {
      summary:
        'A Grande Comissão não é exclusiva de missionários em tempo integral: começa no "indo" cotidiano de cada adolescente cheio do Espírito Santo.',
      recommendedReading: [
        'Bíblia de Estudo Obreiro Aprovado (CPAD) — Notas sobre Mateus 28',
        'Comentário Bíblico Expositivo Wiersbe (NT Conciso — Mateus)',
      ],
      visualTip:
        'Projete a ilustração dos barcos na Galileia nos Slides Animados enquanto narra o chamado de Pedro e André.',
    },
    updatedAt: '2026-02-20',
  },
  {
    id: 'ebd-05',
    quarterTitle: 'Grandes Heróis da Fé para Crianças',
    editionTag: 'Revista Interativa · Juniores e Crianças · Modelo CPAD',
    lessonNumber: 5,
    title: 'Davi, o Pequeno Pastor que Confiou no Grande Deus',
    classLevel: 'Crianças',
    coverImage: '/assets/ebd/youth_courage.jpg',
    goldenText:
      'Tu vens a mim com espada, e com lança, e com escudo; porém eu venho a ti em nome do Senhor dos Exércitos.',
    goldenTextRef: '1 Samuel 17.45',
    practicalTruth:
      'Quando confiamos em Deus e obedecemos de coração, Ele nos dá coragem para vencer qualquer medo ou gigante.',
    classReadingRef: '1 Samuel 17.32-37, 45-49',
    classReadingVerses: [
      {
        ref: '1 Sm 17.37',
        text: 'Disse mais Davi: O Senhor me livrou da mão do leão e da do urso; ele me livrará da mão deste filisteu.',
      },
      {
        ref: '1 Sm 17.45',
        text: 'Davi, porém, disse ao filisteu: Tu vens a mim com espada, e com lança, e com escudo; porém eu venho a ti em nome do Senhor dos Exércitos.',
      },
      {
        ref: '1 Sm 17.47',
        text: 'E saberá toda esta congregação que o Senhor salva, não com espada, nem com lança; porque do Senhor é a guerra.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: '1 Sm 16.7', theme: 'Deus olha o coração, não a aparência' },
      { day: 'Terça', ref: '1 Sm 17.32-37', theme: 'Lembrando os livramentos de Deus' },
      { day: 'Quarta', ref: '1 Sm 17.45-47', theme: 'A batalha pertence ao Senhor' },
      { day: 'Quinta', ref: 'Sl 23.1', theme: 'O Senhor é o meu Pastor' },
      { day: 'Sexta', ref: 'Sl 56.3', theme: 'Quando sentir medo, confie em Deus' },
      { day: 'Sábado', ref: 'Fp 4.13', theme: 'Fortalecidos em Cristo Jesus' },
    ],
    objectives: [
      'Ensinar às crianças que Deus valoriza a fidelidade no coração e nas pequenas tarefas diárias.',
      'Ajudar cada criança a transformar o medo (escuro, provas, solidão) em oração confiante.',
      'Memorizar 1 Samuel 17.45b de forma alegre e participativa.',
    ],
    introduction:
      'Você já sentiu que era pequeno demais diante de um problema bem grandão? Na Bíblia, conhecemos um menino chamado Davi, o caçula de oito irmãos, que cuidava das ovelhas do seu pai no campo. Quando um gigante assustou todo o exército de Israel, Davi não confiou em músculos nem em uma armadura pesada — ele confiou no Deus vivo que sempre cuidava dele!',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'Fiel nas Tarefas Pequenas (1 Sm 16.7; 17.15-20)',
        synopsis:
          'Antes de enfrentar o gigante no vale, Davi foi obediente aos pais e zeloso cuidando das ovelhas quando ninguém estava olhando.',
        imageUrl: '/assets/ebd/youth_courage.jpg',
        teacherTip:
          'Pergunte às crianças quais tarefas pequenas elas podem fazer em casa para ajudar mamãe e papai com alegria.',
        subtopics: [
          {
            number: '1',
            title: 'Deus olha para o coração',
            content:
              'Os irmãos mais velhos de Davi eram altos e fortes, mas Deus disse ao profeta Samuel que não olha para a aparência externa, e sim para o coração (1 Sm 16.7). Para Jesus, toda criança tem um valor imenso!',
            references: ['1 Sm 16.7', 'Mt 19.14'],
          },
          {
            number: '2',
            title: 'Obediência pronta ao pai Jessé',
            content:
              'Quando o pai pediu que Davi levasse alimento para os irmãos no acampamento, Davi levantou-se bem cedo, deixou as ovelhas em segurança e obedeceu sem reclamar (1 Sm 17.20). Quem é fiel no pouco é preparado por Deus para grandes vitórias.',
            references: ['1 Sm 17.17-20', 'Ef 6.1'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Lembrando o Cuidado de Deus (1 Sm 17.32-40)',
        synopsis:
          'A coragem de Davi não era teimosia: ela vinha de lembrar como Deus já o havia protegido do leão e do urso no campo.',
        imageUrl: '/assets/ebd/scriptures_light.jpg',
        teacherTip:
          'Mostre um saquinho com 5 pedrinhas lisas para deixar a narrativa visual e inesquecível.',
        subtopics: [
          {
            number: '1',
            title: 'A armadura que não servia',
            content:
              'O rei Saul tentou colocar sua armadura pesada em Davi, mas Davi mal conseguia andar com ela. Deus usa você do jeitinho que Ele te criou, com os dons que você já tem!',
            references: ['1 Sm 17.38-40'],
          },
          {
            number: '2',
            title: 'A memória das bênçãos vence o medo',
            content:
              'Davi lembrou: "O Senhor que me livrou do leão e do urso vai me livrar agora". Sempre que o medo bater, podemos lembrar das vezes em que Jesus já nos protegeu e respondeu nossas orações.',
            references: ['1 Sm 17.37', 'Sl 56.3'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'A Vitória Vem em Nome do Senhor (1 Sm 17.45-50)',
        synopsis:
          'Davi enfrentou Golias declarando que a batalha pertence ao Senhor — e Deus deu uma vitória completa para que todos conhecessem Seu poder.',
        imageUrl: '/assets/ebd/pentecost_spirit.jpg',
        teacherTip:
          'Reforce que o propósito da vitória foi glorificar a Deus ("para que toda a terra saiba que há Deus em Israel").',
        subtopics: [
          {
            number: '1',
            title: 'O Nome do Senhor é mais forte que qualquer gigante',
            content:
              'Golias confiou na espada e na lança, mas Davi confiou no Senhor dos Exércitos. Hoje nossos "gigantes" podem ser o medo do escuro, uma prova difícil ou alguém que nos entristece — e Jesus é maior do que todos eles!',
            references: ['1 Sm 17.45-47', 'Fp 4.13'],
          },
        ],
      },
    ],
    conclusion:
      'Assim como Deus estava com o pequeno pastor Davi no vale de Elá, Jesus está ao seu lado todos os dias. Seja fiel em casa, ore sempre que sentir medo e confie no grande Deus!',
    theologicalSubsidy: {
      title: 'Auxílio Pedagógico Infantil — Como Ensinar Coragem Bíblica Sem Fantasia',
      content:
        'Ao ensinar 1 Samuel 17 para crianças, o foco central nunca deve ser transformar Davi em um super-herói humano, mas apontar para a grandeza e a fidelidade de Deus (v. 46-47). A criança aprende que a fé verdadeira não elimina desafios, mas nos assegura a companhia protetora do Senhor em cada passo.',
      sourceNote:
        'Orientação didática inspirada na metodologia de revistas infantis da EBD (CPAD — Primários e Juniores).',
    },
    glossaryTerms: [
      {
        term: 'Senhor dos Exércitos',
        original: 'Hb. YHWH Tsebaoth',
        meaning: 'Título que revela Deus como o Rei todo-poderoso que comanda todos os anjos do céu.',
      },
      {
        term: 'Funda',
        original: 'Hb. Qela',
        meaning: 'Instrumento simples de couro e cordas usado pelos pastores para proteger o rebanho contra animais ferozes.',
      },
    ],
    classroomDynamic: {
      title: 'Cartaz "Meu Deus é Maior que Meus Medos!"',
      durationMinutes: 10,
      objective: 'Ajudar as crianças a expressarem seus medos com naturalidade e entregá-los em oração a Jesus.',
      materials: ['Folhas de papel sulfite, lápis de cor e 5 pedrinhas lisas para ilustração'],
      steps: [
        'Distribua uma folha para cada criança dobrada ao meio.',
        'Na parte esquerda, peça que desenhem algo que às vezes dá medo (escuro, tempestade, prova, etc.).',
        'Na parte direita, escrevam em letras grandes: "DEUS É MAIOR!" e desenhem um coração ou o cajado de pastor.',
        'Orem juntos entregando cada medo nas mãos de Jesus.',
      ],
      reflectionQuestion:
        'O que você pode dizer para Jesus em oração na próxima vez que sentir medo?',
    },
    durationMinutes: 40,
    teachingScript: [
      {
        stage: 'Cântico, Acolhida e Oração',
        minutes: 6,
        guidance: 'Cante um corinho alegre sobre confiança em Deus e ore com as crianças.',
        points: ['Relembre que Deus ouve a voz de cada criança.'],
      },
      {
        stage: 'Contação Ilustrada da História (1 Sm 17)',
        minutes: 15,
        guidance: 'Use os Slides Animados e as 5 pedrinhas para narrar com expressividade a fidelidade de Davi.',
        points: [
          'Davi era fiel cuidando das ovelhas antes de enfrentar gigantes.',
          'A vitória veio pelo nome do Senhor, não pela armadura de Saul.',
        ],
      },
      {
        stage: 'Dinâmica Criativa e Memorização',
        minutes: 13,
        guidance: 'Conduza o desenho "Deus é Maior!" e memorize 1 Samuel 17.45b em coro divertido.',
        points: ['Cada criança leva o desenho para mostrar aos pais.'],
      },
      {
        stage: 'Oração pelos Pedidos das Crianças',
        minutes: 6,
        guidance: 'Ouça pedidos de oração das crianças e ore entregando cada necessidade a Jesus.',
        points: ['Reforçar que Jesus cuida delas todos os dias.'],
      },
    ],
    questionnaire: [
      {
        question: 'O que Davi fazia fielmente antes de ir até o acampamento dos soldados?',
        answer: 'Ele cuidava das ovelhas de seu pai Jessé e obedecia aos seus pais.',
        reference: '1 Samuel 17.15',
      },
      {
        question: 'Por que Davi não usou a armadura do rei Saul?',
        answer: 'Porque era muito pesada e não estava acostumado com ela; sua confiança estava no Senhor.',
        reference: '1 Samuel 17.38-39',
      },
      {
        question: 'Em nome de quem Davi disse que iria enfrentar o gigante Golias?',
        answer: 'Em nome do Senhor dos Exércitos, o Deus de Israel.',
        reference: '1 Samuel 17.45',
      },
    ],
    practicalApplications: [
      'Obedecer aos pais com alegria nas pequenas tarefas de casa.',
      'Orar a Jesus sempre que sentir medo ou tristeza.',
      'Lembrar todos os dias que Deus olha o coração e ama cada criança.',
    ],
    biblicalReferences: ['1 Sm 16.7', '1 Sm 17.15-50', 'Sl 23.1', 'Sl 56.3', 'Fp 4.13'],
    complementaryMaterial: {
      summary:
        'A fidelidade de Davi no anonimato do pastoreio o preparou para a vitória pública no vale de Elá.',
      recommendedReading: ['Bíblia de Estudo Obreiro Aprovado (CPAD) — Notas sobre 1 Samuel 17'],
      visualTip:
        'Leve 5 pedrinhas lisas em um saquinho de tecido e projete os Slides Animados da lição para prender a atenção visual.',
    },
    updatedAt: '2026-02-20',
  },
  {
    id: 'ebd-06',
    quarterTitle: 'Formação de Obreiros e Líderes Ministeriais',
    editionTag: 'Revista Interativa · Obreiros e Liderança · Modelo CPAD',
    lessonNumber: 6,
    title: 'Caráter Aprovado: Qualificações Bíblicas do Diácono e do Presbítero',
    classLevel: 'Obreiros',
    coverImage: '/assets/ebd/scriptures_light.jpg',
    goldenText:
      'Porque os que servirem bem como diáconos adquirirão para si uma boa posição e muita confiança na fé que há em Cristo Jesus.',
    goldenTextRef: '1 Timóteo 3.13',
    practicalTruth:
      'Na obra de Deus, o caráter aprovado precede o cargo e sustenta a autoridade espiritual do obreiro diante da igreja e da sociedade.',
    classReadingRef: 'Atos 6.1-7; 1 Timóteo 3.1-13',
    classReadingVerses: [
      {
        ref: 'At 6.3',
        text: 'Escolhei, pois, irmãos, dentre vós, sete varões de boa reputação, cheios do Espírito Santo e de sabedoria, aos quais constituamos sobre este importante negócio.',
      },
      {
        ref: '1 Tm 3.2',
        text: 'Convém, pois, que o bispo seja irrepreensível, marido de uma mulher, vigilante, sóbrio, honesto, hospitaleiro, apto para ensinar;',
      },
      {
        ref: '1 Tm 3.8',
        text: 'Da mesma sorte os diáconos sejam honestos, não de língua dobre, não dados a muito vinho, não cobiçosos de torpe ganância,',
      },
      {
        ref: '1 Tm 3.9',
        text: 'guardando o mistério da fé em uma pura consciência.',
      },
      {
        ref: '1 Tm 3.13',
        text: 'Porque os que servirem bem como diáconos adquirirão para si uma boa posição e muita confiança na fé que há em Cristo Jesus.',
      },
    ],
    dailyReadings: [
      { day: 'Segunda', ref: 'At 6.1-7', theme: 'A instituição do diaconato e a harmonia da igreja' },
      { day: 'Terça', ref: '1 Tm 3.1-7', theme: 'Requisitos de caráter para o presbiterato' },
      { day: 'Quarta', ref: '1 Tm 3.8-13', theme: 'Fidelidade e boa consciência no diaconato' },
      { day: 'Quinta', ref: 'Tt 1.5-9', theme: 'Apego firme à fiel palavra da doutrina' },
      { day: 'Sexta', ref: '1 Pe 5.1-5', theme: 'Pastoreio voluntário, humilde e exemplar' },
      { day: 'Sábado', ref: '2 Tm 2.15-26', theme: 'Obreiro aprovado que maneja bem a Palavra' },
    ],
    objectives: [
      'Demonstrar que as qualificações de 1 Timóteo 3 e Tito 1 priorizam caráter cristão maduro acima de talentos naturais.',
      'Analisar o equilíbrio entre vida espiritual, vida familiar, integridade financeira e testemunho público do obreiro.',
      'Conduzir os obreiros presentes a uma autoavaliação reverente e renovação do voto de serviço humilde.',
    ],
    introduction:
      'Uma das marcas mais impressionantes das Epístolas Pastorais é o padrão ético e espiritual estabelecido por Deus para a liderança da Igreja. Ao listar os requisitos para presbíteros/bispos e diáconos em 1 Timóteo 3, Paulo menciona apenas uma competência técnica específica ("apto para ensinar"); todos os demais critérios referem-se ao caráter, ao domínio próprio, à família e à reputação. Dons sem caráter geram escândalo; caráter forjado pelo Espírito sustenta ministérios frutíferos por toda a vida.',
    commentaryTopics: [
      {
        numeral: 'I',
        title: 'Vida Pessoal e Governo Amoroso do Lar (1 Tm 3.2-5)',
        synopsis:
          'O lar é o primeiro campo de prova do ministério: a maneira como o obreiro trata sua família revela como cuidará da Casa de Deus.',
        imageUrl: '/assets/ebd/christian_family.jpg',
        teacherTip:
          'Esclareça que "irrepreensível" (anepilempton) não significa impecabilidade absoluta, mas integridade transparente sem brechas que desabonem o Evangelho.',
        subtopics: [
          {
            number: '1',
            title: 'Irrepreensível, sóbrio e equilibrado',
            content:
              'Vigilância espiritual, sobriedade emocional e temperança protegem o obreiro contra reações impulsivas, contendas desnecessárias e escândalos. Quem lidera o povo de Deus precisa ser governado primeiro pelo fruto do Espírito (Gl 5.22-23).',
            references: ['1 Tm 3.2-3', 'Gl 5.22-23'],
          },
          {
            number: '2',
            title: 'Fidelidade conjugal e cuidado paternal',
            content:
              'Paulo pergunta de forma direta: "se alguém não sabe governar a sua própria casa, terá cuidado da igreja de Deus?" (1 Tm 3.5). Governar bem não significa autoritarismo doméstico, mas liderança amorosa, exemplo diário de oração e presença ativa junto à esposa e aos filhos.',
            references: ['1 Tm 3.4-5', 'Tt 1.6'],
          },
        ],
      },
      {
        numeral: 'II',
        title: 'Integridade Financeira e Testemunho Perante os de Fora',
        synopsis:
          'A credibilidade do púlpito dentro do templo depende diretamente da honestidade do obreiro no comércio, no trabalho e na vizinhança.',
        imageUrl: '/assets/ebd/scriptures_light.jpg',
        teacherTip:
          'Destaque o alerta de Paulo contra "língua dobre" (falar uma coisa na frente e outra por trás) e "torpe ganância".',
        subtopics: [
          {
            number: '1',
            title: 'Palavra honrada e desapego à avareza',
            content:
              'Tanto presbíteros quanto diáconos devem ser livres da avareza e da cobiça (1 Tm 3.3,8). Pontualidade nos compromissos, transparência nos negócios e discrição no falar honram o nome de Cristo perante a comunidade.',
            references: ['1 Tm 3.3,7-8', '2 Co 8.21'],
          },
          {
            number: '2',
            title: 'Maturidade espiritual contra a soberba',
            content:
              'O aviso "não neófito" (recém-convertido, 1 Tm 3.6) protege o próprio irmão contra a vaidade precoce. Na obra de Deus, o tempo de preparo, aprendizado e serviço discreto é bênção, não atraso.',
            references: ['1 Tm 3.6,10', '1 Pe 5.5-6'],
          },
        ],
      },
      {
        numeral: 'III',
        title: 'Cheios do Espírito, Sabedoria e Fidelidade Doutrinária',
        synopsis:
          'Mesmo para servir às mesas em Atos 6, os apóstolos exigiram homens cheios do Espírito Santo e de sabedoria — pois na Igreja nenhum serviço é meramente secular.',
        imageUrl: '/assets/ebd/church_fellowship.jpg',
        teacherTip:
          'Encerre o tópico enfatizando a recompensa prometida em 1 Timóteo 3.13: boa posição e intrepidez na fé.',
        subtopics: [
          {
            number: '1',
            title: 'O tripé de Atos 6.3',
            content:
              'Boa reputação (caráter aprovado), cheios do Espírito Santo (vida devocional ardente) e cheios de sabedoria (discernimento prático para resolver crises sem gerar atrito). Esse tripé continua sendo o padrão ouro para todo diácono, presbítero, evangelista e pastor.',
            references: ['At 6.3-5', '1 Tm 3.9'],
          },
          {
            number: '2',
            title: 'Apego à sã doutrina e coração de servo',
            content:
              'O obreiro guarda "o mistério da fé em uma pura consciência" (1 Tm 3.9) e maneja bem a Palavra da verdade (2 Tm 2.15). Quanto maior a responsabilidade recebida, maior deve ser a disposição para servir com humildade, seguindo o exemplo do Supremo Pastor.',
            references: ['2 Tm 2.15', '1 Pe 5.2-4', 'Mc 10.45'],
          },
        ],
      },
    ],
    conclusion:
      'Servir na Casa de Deus é um dos maiores privilégios concedidos ao ser humano. Que cada obreiro presente busque não apenas ocupar um cargo, mas cultivar diariamente um caráter irrepreensível, uma família abençoada e um coração cheio do Espírito Santo.',
    theologicalSubsidy: {
      title: 'Subsídio Ministerial — Os Quatro Círculos de Aprovação do Obreiro',
      content:
        'A análise de 1 Timóteo 3.1-13 revela que o obreiro é avaliado em quatro círculos concêntricos: (1) Vida interior com Deus (pura consciência, apego à fé); (2) Vida familiar (fidelidade conjugal e cuidado do lar); (3) Vida eclesiástica (aptidão para servir e ensinar, sem ser contencioso); e (4) Vida pública (bom testemunho perante os de fora). A fragilidade em qualquer um desses círculos compromete a eficácia espiritual dos demais.',
      sourceNote:
        'Subsídio de formação ministerial baseado em 1 Timóteo 3 e Tito 1 (Obreiro de Valor — Betel; Bíblia de Estudo Obreiro Aprovado — CPAD).',
    },
    glossaryTerms: [
      {
        term: 'Irrepreensível',
        original: 'Gr. Anepilēmptos (ἀνεπίλημπτος)',
        meaning: 'Sem motivo justo de acusação; vida íntegra que não oferece brecha moral para difamação do Evangelho.',
      },
      {
        term: 'Diácono',
        original: 'Gr. Diakonos (διάκονος)',
        meaning: 'Servo, ministro assistente; aquele que serve com disposição prática para cuidar das necessidades da Igreja.',
      },
      {
        term: 'Presbítero / Bispo',
        original: 'Gr. Presbyteros / Episkopos',
        meaning: 'Ancião maduro na fé e supervisor espiritual encarregado de zelar pela doutrina e pelo cuidado pastoral do rebanho.',
      },
    ],
    classroomDynamic: {
      title: 'Autoavaliação Silenciosa dos 4 Círculos do Obreiro',
      durationMinutes: 8,
      objective: 'Promover reflexão humilde e compromisso de crescimento pessoal sem expor ninguém em público.',
      materials: ['Folha individual ou bloco de notas com os 4 círculos: Deus · Família · Igreja · Sociedade'],
      steps: [
        'Peça a cada obreiro que avalie silenciosamente (de 1 a 5) seu momento atual em cada um dos quatro círculos.',
        'Convide-os a circularem a área que mais precisa de vigilância e oração nos próximos 30 dias.',
        'Encerre com uma oração de consagração de mãos unidas pedindo graça e renovo ministerial.',
      ],
      reflectionQuestion:
        'Qual das qualificações de 1 Timóteo 3 o Espírito Santo está destacando hoje para o seu crescimento ministerial?',
    },
    durationMinutes: 55,
    teachingScript: [
      {
        stage: 'Introdução Pastoral e Leitura em Classe',
        minutes: 8,
        guidance: 'Leia Atos 6.1-7 e 1 Timóteo 3.1-13, ressaltando o foco esmagador das Escrituras no caráter.',
        points: ['Caráter sustenta dons; dons sem caráter geram escândalo.'],
      },
      {
        stage: 'Tópico I — Vida Pessoal e Familiar',
        minutes: 14,
        guidance: 'Exponha sobriedade, fidelidade conjugal e governo amoroso do próprio lar.',
        points: ['O lar é o primeiro campo de prova do ministério.'],
      },
      {
        stage: 'Tópico II — Integridade Financeira e Testemunho Externo',
        minutes: 14,
        guidance: 'Trate de honestidade, palavra firme, desapego à cobiça e bom testemunho comunitário.',
        points: ['A credibilidade da igreja na cidade reflete a integridade dos obreiros.'],
      },
      {
        stage: 'Tópico III — Tripé de Atos 6 + Autoavaliação',
        minutes: 14,
        guidance: 'Destaque o binômio boa reputação + Espírito Santo + sabedoria e conduza a dinâmica dos 4 círculos.',
        points: ['Concluir com oração de consagração pelos obreiros.'],
      },
      {
        stage: 'Revisão e Consagração Final',
        minutes: 5,
        guidance: 'Revise as 3 questões essenciais e encerre em oração fervorosa pela liderança da igreja.',
        points: ['Entregar o plano de leitura diária da próxima lição.'],
      },
    ],
    questionnaire: [
      {
        question: 'Quais três critérios básicos os apóstolos estabeleceram para a escolha dos sete em Atos 6.3?',
        answer: 'Boa reputação, cheios do Espírito Santo e cheios de sabedoria.',
        reference: 'Atos 6.3',
      },
      {
        question: 'Por que Paulo afirma que o presbítero não deve ser neófito (recém-convertido)?',
        answer: 'Para que, ensoberbecendo-se com a posição, não caia na condenação do diabo.',
        reference: '1 Timóteo 3.6',
      },
      {
        question: 'O que significa "guardar o mistério da fé em uma pura consciência"?',
        answer: 'Manter fidelidade doutrinária às verdades do Evangelho acompanhada de coerência ética e sinceridade diante de Deus.',
        reference: '1 Timóteo 3.9',
      },
      {
        question: 'Qual recompensa espiritual 1 Timóteo 3.13 promete aos que servem bem como diáconos?',
        answer: 'Adquirir boa posição (respeito espiritual) e muita confiança (ousadia) na fé em Cristo Jesus.',
        reference: '1 Timóteo 3.13',
      },
    ],
    practicalApplications: [
      'Realizar uma autoavaliação periódica em oração diante de 1 Timóteo 3.',
      'Zelar pela pontualidade, postura reverente, cuidado familiar e bom testemunho dentro e fora do templo.',
      'Dedicar tempo semanal ao estudo sistemático da Bíblia para manejar bem a Palavra (2 Tm 2.15).',
    ],
    biblicalReferences: ['At 6.1-7', '1 Tm 3.1-13', '2 Tm 2.15', 'Tt 1.5-9', '1 Pe 5.1-5'],
    complementaryMaterial: {
      summary:
        'A palavra "irrepreensível" (gr. anepilempton) indica uma vida íntegra na qual não há acusação justa que desabone o Evangelho.',
      recommendedReading: [
        'Obreiro de Valor (Abrahão Cipriano — Editora Betel)',
        'Bíblia de Estudo Obreiro Aprovado (CPAD) — Notas às Epístolas Pastorais',
        'Comentário Bíblico Expositivo Wiersbe (NT Conciso — 1 Timóteo)',
      ],
      visualTip:
        'Utilize os Slides Animados desta lição para projetar os 4 Círculos de Aprovação do Obreiro e o questionário interativo.',
    },
    updatedAt: '2026-02-20',
  },
];
