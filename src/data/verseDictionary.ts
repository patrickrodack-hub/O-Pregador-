export interface VerseExplanationEntry {
  reference: string;
  book: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  text: string;
  explanation: string;
  application: string;
}

const RAW_VERSE_ENTRIES: VerseExplanationEntry[] = [
  {
    reference: 'Gn 1.1',
    book: 'Gênesis',
    testament: 'Antigo Testamento',
    text: 'No princípio, criou Deus os céus e a terra.',
    explanation: 'Estabelece a soberania absoluta de Deus como Criador eterno de toda a realidade visível e invisível, refutando o materialismo e o acaso.',
    application: 'Comece projetos e decisões reconhecendo que a vida e a história pertencem ao Criador.',
  },
  {
    reference: 'Gn 2.24',
    book: 'Gênesis',
    testament: 'Antigo Testamento',
    text: 'Portanto, deixará o varão o seu pai e a sua mãe e apegar-se-á à sua mulher, e serão ambos uma carne.',
    explanation: 'Institui o casamento como aliança exclusiva, permanente e complementar estabelecida por Deus antes da Queda.',
    application: 'Proteja a unidade conjugal com diálogo, fidelidade e prioridade sobre interferências externas.',
  },
  {
    reference: 'Gn 5.24',
    book: 'Gênesis',
    testament: 'Antigo Testamento',
    text: 'E andou Enoque com Deus; e não se viu mais, porquanto Deus para si o tomou.',
    explanation: 'Retrata a intimidade diária com Deus em meio a uma geração corrompida, culminando na trasladação de Enoque como tipo da esperança dos salvos.',
    application: 'Cultive comunhão constante com o Senhor no cotidiano, não apenas nos momentos de crise.',
  },
  {
    reference: 'Êx 15.26',
    book: 'Êxodo',
    testament: 'Antigo Testamento',
    text: 'Eu sou o Senhor que te sara.',
    explanation: 'Revela o nome redentor Jeová Rafá junto às águas amargas de Mara, associando a cura divina à obediência e confiança no Senhor.',
    application: 'Apresente suas enfermidades físicas e emocionais ao Deus que preserva e restaura o Seu povo.',
  },
  {
    reference: 'Lv 11.44',
    book: 'Levítico',
    testament: 'Antigo Testamento',
    text: 'Porque eu sou o Senhor, vosso Deus; portanto, vós vos santificareis e sereis santos, porque eu sou santo.',
    explanation: 'Fundamenta a ética da santificação não em costumes humanos, mas no próprio caráter puro e separado de Deus.',
    application: 'Busque pureza nas escolhas diárias como resposta de reverência à santidade do Pai.',
  },
  {
    reference: 'Dt 6.4',
    book: 'Deuteronômio',
    testament: 'Antigo Testamento',
    text: 'Ouve, Israel, o Senhor, nosso Deus, é o único Senhor.',
    explanation: 'O grande Shemá afirma o monoteísmo absoluto e convoca o povo da aliança à devoção exclusiva ao Deus verdadeiro.',
    application: 'Guarde o coração contra qualquer ídolo moderno que dispute o primeiro lugar com o Senhor.',
  },
  {
    reference: 'Dt 6.6-9',
    book: 'Deuteronômio',
    testament: 'Antigo Testamento',
    text: 'E estas palavras que hoje te ordeno estarão no teu coração; e as intimarás a teus filhos e delas falarás assentado em tua casa, e andando pelo caminho.',
    explanation: 'Estabelece o lar como a primeira escola bíblica, onde os pais transmitem a fé de forma natural, constante e coerente.',
    application: 'Mantenha a Palavra viva nas conversas cotidianas e no culto doméstico em família.',
  },
  {
    reference: 'Js 1.8',
    book: 'Josué',
    testament: 'Antigo Testamento',
    text: 'Não se aparte da tua boca o livro desta Lei; antes, medita nele dia e noite, para que tenhas cuidado de fazer conforme tudo quanto nele está escrito.',
    explanation: 'Liga a verdadeira prosperidade espiritual e liderança bem-sucedida à meditação contínua e à obediência prática às Escrituras.',
    application: 'Leia, medite e pratique a Palavra diariamente antes de assumir os desafios da liderança.',
  },
  {
    reference: 'Js 24.15',
    book: 'Josué',
    testament: 'Antigo Testamento',
    text: 'Porém, se vos parece mal aos vossos olhos servir ao Senhor, escolhei hoje a quem sirvais... porém eu e a minha casa serviremos ao Senhor.',
    explanation: 'Declaração decisiva de Josué em Siquém, mostrando que a fé exige escolha pessoal clara e liderança espiritual firme no lar.',
    application: 'Assuma uma posição clara de fidelidade ao Senhor diante de sua família e comunidade.',
  },
  {
    reference: '1 Sm 16.7',
    book: '1 Samuel',
    testament: 'Antigo Testamento',
    text: 'Porque o Senhor não vê como vê o homem. Pois o homem vê o que está diante dos olhos, porém o Senhor olha para o coração.',
    explanation: 'Ao ungir Davi, Deus revela que Seu critério de aprovação ministerial é a integridade interior, e não a aparência externa ou status.',
    application: 'Zele pela pureza das intenções do coração mais do que pela aprovação visível das pessoas.',
  },
  {
    reference: '1 Sm 17.45',
    book: '1 Samuel',
    testament: 'Antigo Testamento',
    text: 'Tu vens a mim com espada, e com lança, e com escudo; porém eu venho a ti em nome do Senhor dos Exércitos.',
    explanation: 'Demonstra que a vitória diante de gigantes espirituais não depende de armas humanas, mas da autoridade e fidelidade de Deus.',
    application: 'Enfrente os desafios do ministério e da vida confiando no poder do nome do Senhor.',
  },
  {
    reference: '1 Rs 18.42-45',
    book: '1 Reis',
    testament: 'Antigo Testamento',
    text: 'Elias subiu ao cume do Carmelo, e se inclinou por terra, e meteu o seu rosto entre os seus joelhos... e disse: Eis aqui uma pequena nuvem, como a mão de um homem.',
    explanation: 'Retrata a oração perseverante fundamentada na promessa de Deus: Elias orou sete vezes até discernir o primeiro sinal da resposta.',
    application: 'Não desista de orar diante do silêncio inicial; persevere até que a promessa se manifeste.',
  },
  {
    reference: '2 Cr 7.14',
    book: '2 Crônicas',
    testament: 'Antigo Testamento',
    text: 'E se o meu povo, que se chama pelo meu nome, se humilhar, e orar, e buscar a minha face, e se converter dos seus maus caminhos, então, eu ouvirei dos céus, e perdoarei os seus pecados, e sararei a sua terra.',
    explanation: 'Apresenta o caminho bíblico do avivamento: humilhação, oração, busca genuína de Deus e arrependimento real por parte do Seu povo.',
    application: 'Comece o clamor por avivamento pelo quebrantamento pessoal e pela restauração da comunhão.',
  },
  {
    reference: 'Ed 7.10',
    book: 'Esdras',
    testament: 'Antigo Testamento',
    text: 'Porque Esdras tinha preparado o seu coração para buscar a Lei do Senhor, e para a cumprir, e para ensinar em Israel os seus estatutos e os seus direitos.',
    explanation: 'Define a ordem indispensável do ministério de ensino: primeiro estudar, segundo praticar, e somente então ensinar a outros.',
    application: 'Permita que a Palavra transforme primeiro sua própria vida antes de proclamá-la no púlpito.',
  },
  {
    reference: 'Ne 8.8',
    book: 'Neemias',
    testament: 'Antigo Testamento',
    text: 'E leram no livro, na Lei de Deus, e declarando, e explicando o sentido, faziam que, lendo, se entendesse.',
    explanation: 'Modelo clássico da pregação expositiva: leitura reverente das Escrituras, explicação clara do sentido e aplicação compreensível ao povo.',
    application: 'Busque clareza e fidelidade ao texto para que todos os ouvintes entendam a vontade de Deus.',
  },
  {
    reference: 'Sl 1.1-3',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Antes, tem o seu prazer na lei do Senhor, e na sua lei medita de dia e de noite. Pois será como a árvore plantada junto a ribeiros de águas.',
    explanation: 'Contrasta o caminho do justo com o dos ímpios, mostrando que a estabilidade espiritual nasce de raízes profundas na Palavra.',
    application: 'Alimente sua mente diariamente nas Escrituras para produzir frutos constantes mesmo em estações secas.',
  },
  {
    reference: 'Sl 23.1-4',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'O Senhor é o meu pastor; nada me faltará... Ainda que eu andasse pelo vale da sombra da morte, não temeria mal algum, porque tu estás comigo.',
    explanation: 'Celebra a provisão, direção e companhia íntima do Bom Pastor tanto nos pastos verdejantes quanto nos vales escuros da vida.',
    application: 'Descanse na presença ativa do Senhor, certo de que Ele conduz e protege cada passo.',
  },
  {
    reference: 'Sl 85.6',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Não tornarás a vivificar-nos, para que o teu povo se alegre em ti?',
    explanation: 'Súplica comunitária por restauração espiritual cuja finalidade última é a alegria renovada do povo na presença de Deus.',
    application: 'Ore para que Deus reacenda o primeiro amor e o regozijo santo na congregação.',
  },
  {
    reference: 'Sl 91.1',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Aquele que habita no esconderijo do Altíssimo, à sombra do Onipotente descansará.',
    explanation: 'A proteção espiritual prometida neste salmo pertence a quem "habita" (permanece em comunhão constante) e não apenas visita o altar nas urgências.',
    application: 'Faça da comunhão com Deus a sua morada permanente, encontrando paz sob o cuidado do Altíssimo.',
  },
  {
    reference: 'Sl 95.1-6',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Vinde, cantemos ao Senhor; jubilemos à rocha da nossa salvação... Ó, vinde, adoremos e prostremo-nos; ajoelhemos diante do Senhor que nos criou.',
    explanation: 'Une alegria vibrante e profunda reverência no culto público, fundamentando a adoração na criação e na redenção operadas por Deus.',
    application: 'Aproxime-se do culto com gratidão alegre e coração reverente diante da majestade divina.',
  },
  {
    reference: 'Sl 103.2-3',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Bendize, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios. Ele é o que perdoa todas as tuas iniquidades e sara todas as tuas enfermidades.',
    explanation: 'Exalta a compaixão integral de Deus, que alcança primeiro a alma (perdão dos pecados) e estende misericórdia sobre o corpo.',
    application: 'Cultive memória grata relembrando os livramentos e benefícios do Senhor em sua trajetória.',
  },
  {
    reference: 'Sl 119.9',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Com que purificará o jovem o seu caminho? Observando-o conforme a tua palavra.',
    explanation: 'Aponta a prática consciente das Escrituras como o meio eficaz de preservação moral e espiritual na juventude.',
    application: 'Submeta escolhas, amizades e hábitos ao crivo claro da Palavra de Deus.',
  },
  {
    reference: 'Sl 119.105',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Lâmpada para os meus pés é tua palavra e luz, para o meu caminho.',
    explanation: 'As Escrituras oferecem tanto orientação imediata para o passo seguinte ("lâmpada para os pés") quanto visão segura para o futuro ("luz para o caminho").',
    application: 'Busque direção bíblica antes de tomar decisões importantes na família ou no ministério.',
  },
  {
    reference: 'Sl 119.130',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'A exposição das tuas palavras dá luz e dá entendimento aos símplices.',
    explanation: 'Mostra que a abertura e explicação fiel das Escrituras dissipam trevas espirituais e concedem sabedoria aos humildes de coração.',
    application: 'Valorize o ensino expositivo e a leitura atenta da Bíblia na igreja local e na EBD.',
  },
  {
    reference: 'Sl 127.1-2',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Se o Senhor não edificar a casa, em vão trabalham os que a edificam; se o Senhor não guardar a cidade, em vão vigia a sentinela.',
    explanation: 'Ensina que todo esforço familiar ou ministerial sem a dependência de Deus resulta em desgaste estéril, enquanto a bênção divina traz paz e fruto.',
    application: 'Entregue sua família e seu ministério à direção de Deus, unindo trabalho diligente e total confiança.',
  },
  {
    reference: 'Sl 127.3-5',
    book: 'Salmos',
    testament: 'Antigo Testamento',
    text: 'Eis que os filhos são herança do Senhor, e o fruto do ventre, o seu galardão. Como flechas na mão do valente, assim são os filhos da mocidade.',
    explanation: 'Valoriza os filhos como dádiva confiada por Deus aos pais para serem moldados, protegidos e lançados com propósito santo no mundo.',
    application: 'Invista tempo, oração e exemplo cristão na formação espiritual das novas gerações.',
  },
  {
    reference: 'Pv 3.9-10',
    book: 'Provérbios',
    testament: 'Antigo Testamento',
    text: 'Honra ao Senhor com a tua fazenda e com as primícias de toda a tua renda; e se encherão os teus celeiros abundantemente.',
    explanation: 'Ensina a mordomia fiel e a gratidão prática: colocar Deus em primeiro lugar nas finanças expressa confiança na Sua provisão.',
    application: 'Administre seus recursos com integridade, generosidade e temor do Senhor.',
  },
  {
    reference: 'Pv 11.30',
    book: 'Provérbios',
    testament: 'Antigo Testamento',
    text: 'O fruto do justo é árvore de vida, e o que ganha almas é sábio.',
    explanation: 'Declara que a mais elevada expressão de sabedoria espiritual é conduzir pessoas ao conhecimento salvador de Deus.',
    application: 'Dedique-se ao evangelismo pessoal com sabedoria, amor e dependência do Espírito Santo.',
  },
  {
    reference: 'Pv 22.6',
    book: 'Provérbios',
    testament: 'Antigo Testamento',
    text: 'Instrui o menino no caminho em que deve andar, e, até quando envelhecer, não se desviará dele.',
    explanation: 'Princípio de sabedoria que destaca o valor duradouro da educação cristã intencional desde a infância.',
    application: 'Ensine os valores do Evangelho às crianças no lar e na EBD com amor e constância.',
  },
  {
    reference: 'Ec 4.12',
    book: 'Eclesiastes',
    testament: 'Antigo Testamento',
    text: 'E, se alguém quiser prevalecer contra um, os dois lhe resistirão; e o cordão de três dobras não se quebra tão depressa.',
    explanation: 'Exalta a força da comunhão e da aliança — especialmente aplicada ao casamento e à igreja quando Cristo é a terceira dobra que une e sustenta.',
    application: 'Fortaleça laços de comunhão verdadeira e mantenha Cristo no centro dos seus relacionamentos.',
  },
  {
    reference: 'Is 6.1-8',
    book: 'Isaías',
    testament: 'Antigo Testamento',
    text: 'Depois disso, ouvi a voz do Senhor, que dizia: A quem enviarei, e quem há de ir por nós? Então, disse eu: Eis-me aqui, envia-me a mim.',
    explanation: 'A visão da santidade de Deus leva Isaías ao quebrantamento, à purificação e à prontidão voluntária para o envio missionário.',
    application: 'Deixe que a contemplação da glória de Deus purifique seu coração e desperte disponibilidade para servir.',
  },
  {
    reference: 'Is 53.4-5',
    book: 'Isaías',
    testament: 'Antigo Testamento',
    text: 'Verdadeiramente, ele tomou sobre si as nossas enfermidades e as nossas dores levou sobre si... e, pelas suas pisaduras, fomos sarados.',
    explanation: 'Profecia messiânica central sobre o sacrifício substitutivo de Cristo na cruz, trazendo reconciliação espiritual e consolo restaurador.',
    application: 'Aproxime-se da cruz com gratidão pela paz conquistada por Cristo e fé em Seu poder restaurador.',
  },
  {
    reference: 'Is 59.2',
    book: 'Isaías',
    testament: 'Antigo Testamento',
    text: 'Mas as vossas iniquidades fazem divisão entre vós e o vosso Deus, e os vossos pecados encobrem o seu rosto de vós, para que vos não ouça.',
    explanation: 'Esclarece que a barreira entre a humanidade e Deus nunca é falta de poder divino, mas o pecado não confessado.',
    application: 'Pratique o arrependimento rápido e sincero para manter o canal da oração sempre desimpedido.',
  },
  {
    reference: 'Dn 1.8',
    book: 'Daniel',
    testament: 'Antigo Testamento',
    text: 'E Daniel propôs no seu coração não se contaminar com a porção do manjar do rei.',
    explanation: 'Mostra que decisões firmes tomadas antecipadamente no coração protegem o jovem cristão diante de pressões culturais.',
    application: 'Estabeleça convicções bíblicas claras antes que surjam as situações de tentação.',
  },
  {
    reference: 'Jl 2.28-29',
    book: 'Joel',
    testament: 'Antigo Testamento',
    text: 'E há de ser que, depois, derramarei o meu Espírito sobre toda a carne, e vossos filhos e vossas filhas profetizarão.',
    explanation: 'Promessa profética cumprida inauguralmente no Dia de Pentecostes (Atos 2), estendendo o derramamento do Espírito sem distinção de idade ou classe.',
    application: 'Busque a plenitude do Espírito Santo com fé de que a promessa permanece viva para a Igreja hoje.',
  },
  {
    reference: 'Hc 3.2',
    book: 'Habacuque',
    testament: 'Antigo Testamento',
    text: 'Aviva, ó Senhor, a tua obra no meio dos anos, no meio dos anos a notifica; na ira lembra-te da misericórdia.',
    explanation: 'Oração humilde por renovação espiritual em tempos sombrios, apelando exclusivamente à misericórdia e fidelidade de Deus.',
    application: 'Clame pelo avivamento da obra de Deus em sua geração, confiando mais na graça do Senhor do que nas circunstâncias.',
  },
  {
    reference: 'Ml 3.10',
    book: 'Malaquias',
    testament: 'Antigo Testamento',
    text: 'Trazei todos os dízimos à casa do tesouro, para que haja mantimento na minha casa.',
    explanation: 'Convoca o povo à fidelidade no sustento da Casa do Senhor, rompendo com a negligência espiritual e confiando na provisão divina.',
    application: 'Contribua com fidelidade e alegria para o avanço da obra local e missionária.',
  },
  {
    reference: 'Mt 5.16',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Assim resplandeça a vossa luz diante dos homens, para que vejam as vossas boas obras e glorifiquem a vosso Pai, que está nos céus.',
    explanation: 'As boas obras do cristão não existem para vaidade pessoal, mas para tornar visível a bondade de Deus e atrair outros à Sua glória.',
    application: 'Viva com integridade no trabalho, na vizinhança e na família para que Cristo seja glorificado.',
  },
  {
    reference: 'Mt 6.6',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Mas tu, quando orares, entra no teu aposento e, fechando a tua porta, ora a teu Pai, que vê o que está oculto.',
    explanation: 'Jesus ensina que a oração genuína nasce na sinceridade do secreto, longe da busca por aplausos religiosos.',
    application: 'Separe diariamente um momento reservado e sem distrações para conversar com o Pai.',
  },
  {
    reference: 'Mt 6.33',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Mas buscai primeiro o Reino de Deus, e a sua justiça, e todas essas coisas vos serão acrescentadas.',
    explanation: 'Reordena as prioridades humanas: quando o governo de Deus ocupa o primeiro lugar, a ansiedade material dá lugar à confiança no Pai.',
    application: 'Alinhe agenda, decisões financeiras e metas pessoais aos propósitos eternos do Reino.',
  },
  {
    reference: 'Mt 7.24-25',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Todo aquele, pois, que escuta estas minhas palavras e as pratica, assemelhá-lo-ei ao homem prudente, que edificou a sua casa sobre a rocha.',
    explanation: 'Ouvir a Palavra sem praticá-la constrói sobre areia; a obediência concreta firma a vida e a família sobre a Rocha inabalável.',
    application: 'Transforme cada mensagem ouvida no culto em um passo prático de obediência durante a semana.',
  },
  {
    reference: 'Mt 8.16-17',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Para que se cumprisse o que fora dito pelo profeta Isaías, que diz: Ele tomou sobre si as nossas enfermidades e levou as nossas doenças.',
    explanation: 'Mateus confirma que as curas operadas por Jesus expressam Sua compaixão messiânica e o cumprimento direto de Isaías 53.',
    application: 'Ore pelos enfermos com compaixão e confiança no poder restaurador de Jesus.',
  },
  {
    reference: 'Mt 9.35-38',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'A seara é realmente grande, mas poucos são os ceifeiros. Rogai, pois, ao Senhor da seara que mande ceifeiros para a sua seara.',
    explanation: 'Revela o coração compassivo de Jesus diante das multidões aflitas e estabelece a oração como ponto de partida para o envio evangelístico.',
    application: 'Interceda por mais obreiros e disponha-se a anunciar o Evangelho às pessoas ao seu redor.',
  },
  {
    reference: 'Mt 16.18',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Também eu te digo que tu és Pedro e sobre esta pedra edificarei a minha igreja, e as portas do inferno não prevalecerão contra ela.',
    explanation: 'Cristo é o edificador e o dono soberano da Igreja, edificada sobre a confissão de quem Ele é — o Cristo, Filho do Deus vivo.',
    application: 'Sirva à igreja local com esperança inabalável, sabendo que Cristo garante a vitória do Seu povo.',
  },
  {
    reference: 'Mt 19.6',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Assim não são mais dois, mas uma só carne. Portanto, o que Deus ajuntou não separe o homem.',
    explanation: 'Jesus reafirma o propósito original da criação para o matrimônio como aliança indissolúvel abençoada por Deus.',
    application: 'Honre e proteja o casamento com perdão, respeito e fidelidade mútua.',
  },
  {
    reference: 'Mt 28.18-20',
    book: 'Mateus',
    testament: 'Novo Testamento',
    text: 'Portanto, ide, ensinai todas as nações, batizando-as em nome do Pai, e do Filho, e do Espírito Santo... e eis que eu estou convosco todos os dias.',
    explanation: 'A Grande Comissão une a autoridade suprema de Cristo, o chamado universal a fazer discípulos e a garantia de Sua presença contínua.',
    application: 'Envolva-se na evangelização, no discipulado e no sustento da obra missionária.',
  },
  {
    reference: 'Mc 10.42-45',
    book: 'Marcos',
    testament: 'Novo Testamento',
    text: 'Porque o Filho do Homem também não veio para ser servido, mas para servir e dar a sua vida em resgate de muitos.',
    explanation: 'Define o padrão revolucionário da liderança cristã: grandeza no Reino de Deus mede-se pelo serviço sacrificial e humilde.',
    application: 'Exerça qualquer liderança na igreja servindo com mansidão e cuidado genuíno pelas pessoas.',
  },
  {
    reference: 'Mc 16.15',
    book: 'Marcos',
    testament: 'Novo Testamento',
    text: 'Ide por todo o mundo, pregai o evangelho a toda criatura.',
    explanation: 'Mandamento direto do Cristo ressurreto confirmando que a mensagem da salvação destina-se a todas as pessoas sem exceção.',
    application: 'Aproveite oportunidades diárias para testemunhar do amor e da graça de Cristo.',
  },
  {
    reference: 'Lc 9.23',
    book: 'Lucas',
    testament: 'Novo Testamento',
    text: 'Se alguém quer vir após mim, negue-se a si mesmo, e tome cada dia a sua cruz, e siga-me.',
    explanation: 'Resume as três marcas do discipulado diário: renúncia ao egoísmo, fidelidade a Cristo sob oposição e imitação do Mestre.',
    application: 'Renove a cada manhã a entrega da sua vontade ao senhorio de Jesus.',
  },
  {
    reference: 'Jo 1.14',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'E o Verbo se fez carne e habitou entre nós, e vimos a sua glória, como a glória do Unigênito do Pai, cheio de graça e de verdade.',
    explanation: 'Afirma a encarnação real do Filho eterno de Deus, que "tabernaculou" entre nós revelando plenamente graça e verdade.',
    application: 'Contemple em Jesus o modelo perfeito de equilíbrio entre amor gracioso e firmeza na verdade.',
  },
  {
    reference: 'Jo 3.16',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.',
    explanation: 'Síntese suprema do Evangelho: o amor soberano do Pai, a entrega sacrificial do Filho e a vida eterna recebida mediante a fé.',
    application: 'Anuncie com simplicidade e convicção que o amor de Deus alcança todo aquele que crê em Jesus.',
  },
  {
    reference: 'Jo 4.23-24',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'Mas a hora vem, e agora é, em que os verdadeiros adoradores adorarão o Pai em espírito e em verdade.',
    explanation: 'A adoração aceitável a Deus não depende de um local geográfico, mas de sinceridade vivificada pelo Espírito e alinhada à verdade das Escrituras.',
    application: 'Adore ao Pai com sinceridade de coração e fidelidade doutrinária em toda a sua vida.',
  },
  {
    reference: 'Jo 6.9',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'Está aqui um rapaz que tem cinco pães de cevada e dois peixinhos; mas que é isso para tantos?',
    explanation: 'Mostra que o pouco entregue com generosidade nas mãos de Jesus torna-se instrumento de multiplicação sobrenatural.',
    application: 'Coloque seus dons e recursos — mesmo que pareçam pequenos — à disposição do Senhor.',
  },
  {
    reference: 'Jo 14.1-3',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'Não se turbe o vosso coração; credes em Deus, crede também em mim... virei outra vez e vos levarei para mim mesmo.',
    explanation: 'Promessa pessoal de Jesus aos discípulos entristecidos, garantindo morada eterna e o retorno certo para buscar Sua Igreja.',
    application: 'Encontre consolo nas tribulações presentes fixando o olhar na promessa da volta de Cristo.',
  },
  {
    reference: 'Jo 14.26',
    book: 'João',
    testament: 'Novo Testamento',
    text: 'Mas o Consolador, o Espírito Santo, que o Pai enviará em meu nome, esse vos ensinará todas as coisas e vos fará lembrar de tudo quanto vos tenho dito.',
    explanation: 'Revela o ministério docente do Espírito Santo como Mestre interior que ilumina as Escrituras e fortalece os discípulos.',
    application: 'Ore sempre pedindo a iluminação do Espírito antes de estudar ou pregar a Bíblia.',
  },
  {
    reference: 'At 1.8',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'Mas recebereis a virtude do Espírito Santo, que há de vir sobre vós; e ser-me-eis testemunhas tanto em Jerusalém como em toda a Judeia e Samaria e até aos confins da terra.',
    explanation: 'Promessa central de revestimento de poder (gr. dynamis) cujo propósito direto é capacitar a Igreja para o testemunho cristão em toda a terra.',
    application: 'Busque o poder do Espírito Santo para testemunhar de Cristo com coragem e compaixão.',
  },
  {
    reference: 'At 2.1-4',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'E todos foram cheios do Espírito Santo e começaram a falar em outras línguas, conforme o Espírito Santo lhes concedia que falassem.',
    explanation: 'Narra o cumprimento histórico de Pentecostes quando a igreja unida em oração foi batizada no Espírito Santo para iniciar a missão mundial.',
    application: 'Valorize a unidade em oração na igreja local e busque renovo espiritual contínuo.',
  },
  {
    reference: 'At 2.42-47',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'E perseveravam na doutrina dos apóstolos, e na comunhão, e no partir do pão, e nas orações.',
    explanation: 'Apresenta os quatro pilares de uma igreja saudável e avivada, resultando em temor santo, generosidade e salvação contínua de vidas.',
    application: 'Mantenha o equilíbrio entre ensino bíblico, comunhão fraternal, Ceia do Senhor e oração.',
  },
  {
    reference: 'At 6.1-7',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'Escolhei, pois, irmãos, dentre vós, sete varões de boa reputação, cheios do Espírito Santo e de sabedoria.',
    explanation: 'Registra a origem do serviço diaconal, unindo organização prática, assistência social e elevado padrão espiritual dos obreiros.',
    application: 'Trate cada serviço prático na igreja como ministério espiritual que requer caráter e sabedoria.',
  },
  {
    reference: 'At 13.2-3',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'Disse o Espírito Santo: Apartai-me a Barnabé e a Saulo para a obra a que os tenho chamado. Então, jejuando, e orando, e pondo sobre eles as mãos, os despediram.',
    explanation: 'Mostra o modelo bíblico de separação ministerial e envio missionário: direção do Espírito confirmada pela igreja em oração e jejum.',
    application: 'Discirna chamados e decisões ministeriais em comunhão, oração e submissão ao Espírito Santo.',
  },
  {
    reference: 'At 20.28',
    book: 'Atos dos Apóstolos',
    testament: 'Novo Testamento',
    text: 'Olhai, pois, por vós e por todo o rebanho sobre que o Espírito Santo vos constituiu bispos, para apascentardes a igreja de Deus, que ele resgatou com seu próprio sangue.',
    explanation: 'Exortação solene de Paulo aos presbíteros de Éfeso lembrando o valor inestimável da Igreja e o dever do cuidado pessoal e pastoral.',
    application: 'Cuide da própria vida espiritual para poder zelar fielmente pelas almas confiadas por Deus.',
  },
  {
    reference: 'Rm 1.16',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Porque não me envergonho do evangelho de Cristo, pois é o poder de Deus para salvação de todo aquele que crê.',
    explanation: 'Declara a suficiência e eficácia sobrenatural do Evangelho para salvar pecadores de qualquer origem quando recebido pela fé.',
    application: 'Pregue a mensagem simples e completa da cruz sem envergonhar-se nem adulterá-la.',
  },
  {
    reference: 'Rm 3.23',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Porque todos pecaram e destituídos estão da glória de Deus.',
    explanation: 'Confirma a universalidade do pecado humano, mostrando que ninguém alcança a salvação por mérito próprio, mas somente pela graça em Cristo.',
    application: 'Cultive humildade diante da graça e compaixão por todos os que ainda precisam do Salvador.',
  },
  {
    reference: 'Rm 5.1',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Sendo, pois, justificados pela fé, temos paz com Deus por nosso Senhor Jesus Cristo.',
    explanation: 'O resultado imediato da justificação pela fé é a reconciliação objetiva com Deus, encerrando a inimizade causada pelo pecado.',
    application: 'Desfrute da paz com Deus baseada nos méritos perfeitos de Cristo, não na culpa do passado.',
  },
  {
    reference: 'Rm 5.8',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Mas Deus prova o seu amor para conosco em que Cristo morreu por nós, sendo nós ainda pecadores.',
    explanation: 'A maior demonstração histórica do amor divino não esperou nossa melhora moral: Cristo entregou-Se por nós quando éramos pecadores.',
    application: 'Deixe o amor imerecido de Deus motivar gratidão profunda e perdão sincero ao próximo.',
  },
  {
    reference: 'Rm 6.23',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Porque o salário do pecado é a morte, mas o dom gratuito de Deus é a vida eterna, por Cristo Jesus, nosso Senhor.',
    explanation: 'Contrasta o que merecemos pelo pecado ("salário") com o que Deus oferece por misericórdia ("dom gratuito") em Jesus Cristo.',
    application: 'Receba e anuncie a vida eterna como presente da graça de Deus em Cristo.',
  },
  {
    reference: 'Rm 10.17',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'De sorte que a fé é pelo ouvir, e o ouvir pela palavra de Deus.',
    explanation: 'Esclarece que a fé salvadora e perseverante nasce e cresce pela exposição fiel à Palavra de Cristo.',
    application: 'Alimente sua fé diariamente ouvindo, lendo e pregando as Sagradas Escrituras.',
  },
  {
    reference: 'Rm 12.1-2',
    book: 'Romanos',
    testament: 'Novo Testamento',
    text: 'Rogo-vos, pois, irmãos, pela compaixão de Deus, que apresenteis o vosso corpo em sacrifício vivo, santo e agradável a Deus... e transformai-vos pela renovação do vosso entendimento.',
    explanation: 'A resposta racional às misericórdias de Deus é a consagração integral da vida e a renovação contínua da mente pela Palavra.',
    application: 'Viva cada dia como culto vivo a Deus, resistindo aos moldes seculares.',
  },
  {
    reference: '1 Co 11.23-26',
    book: '1 Coríntios',
    testament: 'Novo Testamento',
    text: 'Porque, todas as vezes que comerdes este pão e beberdes este cálice, anunciais a morte do Senhor, até que venha.',
    explanation: 'Texto clássico da instituição da Santa Ceia: memorial do Calvário, comunhão presente do Corpo e proclamação da volta de Cristo.',
    application: 'Participe da Mesa do Senhor com autoexame reverente, gratidão e esperança viva.',
  },
  {
    reference: '1 Co 15.51-54',
    book: '1 Coríntios',
    testament: 'Novo Testamento',
    text: 'Nem todos dormiremos, mas todos seremos transformados, num momento, num abrir e fechar de olhos, ante a última trombeta.',
    explanation: 'Descreve a transformação instantânea do corpo mortal em glorioso no Arrebatamento, consumando a vitória definitiva sobre a morte.',
    application: 'Permaneça firme e abundante na obra do Senhor, sabendo que seu trabalho não é vão.',
  },
  {
    reference: '2 Co 5.7',
    book: '2 Coríntios',
    testament: 'Novo Testamento',
    text: 'Porque andamos por fé e não por vista.',
    explanation: 'O cristão orienta suas decisões pelas promessas eternas de Deus e não apenas pelas aparências passageiras do momento.',
    application: 'Confie na fidelidade do Senhor mesmo quando o cenário imediato parecer contrário.',
  },
  {
    reference: '2 Co 5.17',
    book: '2 Coríntios',
    testament: 'Novo Testamento',
    text: 'Assim que, se alguém está em Cristo, nova criatura é: as coisas velhas já passaram; eis que tudo se fez novo.',
    explanation: 'Afirma a transformação radical operada pela regeneração em Cristo, inaugurando nova identidade, propósito e comunhão.',
    application: 'Viva à altura da nova criação em Cristo, deixando para trás antigos hábitos pecaminosos.',
  },
  {
    reference: '2 Co 12.9',
    book: '2 Coríntios',
    testament: 'Novo Testamento',
    text: 'A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza.',
    explanation: 'Resposta de Cristo a Paulo diante do espinho na carne, revelando que a graça divina é plenamente suficiente para sustentar o servo em suas limitações.',
    application: 'Em vez de desanimar diante das fraquezas, dependa ainda mais do poder capacitador de Cristo.',
  },
  {
    reference: 'Gl 5.22-23',
    book: 'Gálatas',
    testament: 'Novo Testamento',
    text: 'Mas o fruto do Espírito é: amor, gozo, paz, longanimidade, benignidade, bondade, fé, mansidão, temperança.',
    explanation: 'Apresenta no singular ("fruto") o caráter integrado de Cristo produzido pelo Espírito Santo na vida do crente obediente.',
    application: 'Peça ao Espírito que amadureça em você todas as virtudes do caráter cristão, especialmente no trato diário.',
  },
  {
    reference: 'Ef 2.8-10',
    book: 'Efésios',
    testament: 'Novo Testamento',
    text: 'Porque pela graça sois salvos, por meio da fé; e isso não vem de vós; é dom de Deus... Porque somos feitura sua, criados em Cristo Jesus para as boas obras.',
    explanation: 'Define claramente a ordem bíblica: salvos exclusivamente pela graça mediante a fé, recriados em Cristo para frutificar em boas obras.',
    application: 'Agradeça pela salvação gratuita e sirva ao próximo com boas obras preparadas por Deus.',
  },
  {
    reference: 'Ef 5.18',
    book: 'Efésios',
    testament: 'Novo Testamento',
    text: 'E não vos embriagueis com vinho, em que há contenda, mas enchei-vos do Espírito.',
    explanation: 'Mandamento no presente contínuo no grego ("sede continuamente cheios"), resultando em louvor, gratidão e harmonia no lar.',
    application: 'Submeta diariamente sua mente e vontades à direção plena do Espírito Santo.',
  },
  {
    reference: 'Ef 5.25-29',
    book: 'Efésios',
    testament: 'Novo Testamento',
    text: 'Vós, maridos, amai vossa mulher, como também Cristo amou a igreja e a si mesmo se entregou por ela.',
    explanation: 'Eleva o amor conjugal ao padrão sacrificial de Cristo, marcado por cuidado, proteção, respeito e entrega.',
    application: 'Expresse amor prático, honra e cuidado espiritual constante no casamento.',
  },
  {
    reference: 'Fp 4.11-19',
    book: 'Filipenses',
    testament: 'Novo Testamento',
    text: 'Posso todas as coisas naquele que me fortalece... O meu Deus, segundo as suas riquezas, suprirá todas as vossas necessidades em glória, por Cristo Jesus.',
    explanation: 'No contexto original, Paulo fala do contentamento cristão em qualquer circunstância (escassez ou abundância) sustentado pela força e provisão de Cristo.',
    application: 'Cultive contentamento grato e confiança na provisão fiel do Pai em todas as fases da vida.',
  },
  {
    reference: '1 Ts 4.13-18',
    book: '1 Tessalonicenses',
    testament: 'Novo Testamento',
    text: 'Porque o mesmo Senhor descerá do céu... e os que morreram em Cristo ressuscitarão primeiro; depois, nós, os que ficarmos vivos, seremos arrebatados... Portanto, consolai-vos uns aos outros.',
    explanation: 'Texto fundamental sobre o Arrebatamento da Igreja e a ressurreição dos salvos, dado por Paulo para consolar os enlutados e firmar a esperança.',
    application: 'Use a certeza da volta de Jesus para consolar os aflitos e perseverar em santidade.',
  },
  {
    reference: '1 Tm 3.1-13',
    book: '1 Timóteo',
    testament: 'Novo Testamento',
    text: 'Convém, pois, que o bispo seja irrepreensível... Da mesma sorte os diáconos sejam honestos, não de língua dobre.',
    explanation: 'Estabelece os requisitos morais, familiares e espirituais de presbíteros e diáconos, priorizando o caráter provado acima de habilidades isoladas.',
    application: 'Avalie continuamente seu testemunho no lar, na igreja e na comunidade à luz destes princípios.',
  },
  {
    reference: '1 Tm 4.12',
    book: '1 Timóteo',
    testament: 'Novo Testamento',
    text: 'Ninguém despreze a tua mocidade; mas sê o exemplo dos fiéis, na palavra, no trato, na caridade, no espírito, na fé, na pureza.',
    explanation: 'Encoraja jovens líderes a conquistarem respeito espiritual pela coerência de caráter, amor, fé e pureza de vida.',
    application: 'Seja referência positiva para outros jovens e para toda a igreja mediante conduta exemplar.',
  },
  {
    reference: '2 Tm 2.15',
    book: '2 Timóteo',
    testament: 'Novo Testamento',
    text: 'Procura apresentar-te a Deus aprovado, como obreiro que não tem de que se envergonhar, que maneja bem a palavra da verdade.',
    explanation: 'Convoca cada ministro ao estudo diligente e à interpretação fiel ("cortar em linha reta") das Escrituras, buscando antes de tudo a aprovação de Deus.',
    application: 'Dedique preparo sério e oração a cada mensagem ou aula de EBD que ministrar.',
  },
  {
    reference: '2 Tm 4.2',
    book: '2 Timóteo',
    testament: 'Novo Testamento',
    text: 'Que pregues a palavra, instes a tempo e fora de tempo, redarguas, repreendas, exortes, com toda a longanimidade e doutrina.',
    explanation: 'Solene encargo pastoral: a missão central do púlpito é proclamar fielmente a Palavra de Deus com paciência e sã doutrina em todas as estações.',
    application: 'Mantenha a exposição bíblica no centro de suas pregações, unindo firmeza doutrinária e mansidão.',
  },
  {
    reference: 'Tt 2.11-13',
    book: 'Tito',
    testament: 'Novo Testamento',
    text: 'Porque a graça de Deus se há manifestado, trazendo salvação a todos os homens, ensinando-nos que, renunciando à impiedade... aguardemos a bem-aventurada esperança.',
    explanation: 'Liga o passado (graça que salva), o presente (graça que educa para a piedade) e o futuro (esperança da vinda gloriosa de Cristo).',
    application: 'Permita que a graça de Deus eduque suas escolhas enquanto aguarda com alegria o retorno de Jesus.',
  },
  {
    reference: 'Hb 1.14',
    book: 'Hebreus',
    testament: 'Novo Testamento',
    text: 'Não são, porventura, todos eles espíritos ministradores, enviados para servir a favor daqueles que hão de herdar a salvação?',
    explanation: 'Define corretamente o papel dos anjos santos como servos de Deus enviados em favor dos redimidos — nunca objetos de culto.',
    application: 'Adore exclusivamente a Deus e descanse na proteção providencial que Ele ordena sobre os Seus.',
  },
  {
    reference: 'Hb 11.1-3',
    book: 'Hebreus',
    testament: 'Novo Testamento',
    text: 'Ora, a fé é o firme fundamento das coisas que se esperam e a prova das coisas que se não veem.',
    explanation: 'Descreve a fé bíblica como título seguro e convicção interior baseada na fidelidade absoluta do Deus que prometeu.',
    application: 'Apoie suas decisões na Palavra confiável de Deus, mesmo antes de enxergar o cumprimento visível.',
  },
  {
    reference: 'Hb 11.6',
    book: 'Hebreus',
    testament: 'Novo Testamento',
    text: 'Ora, sem fé é impossível agradar-lhe, porque é necessário que aquele que se aproxima de Deus creia que ele existe e que é galardoador dos que o buscam.',
    explanation: 'Mostra que o relacionamento agradável a Deus requer confiança real em Sua existência pessoal e em Sua bondade fiel para com os que O buscam.',
    application: 'Busque ao Senhor em oração com expectativa confiante em Sua bondade e fidelidade.',
  },
  {
    reference: 'Hb 12.2',
    book: 'Hebreus',
    testament: 'Novo Testamento',
    text: 'Olhando para Jesus, autor e consumador da fé.',
    explanation: 'Convida o crente a desviar o olhar das distrações e do cansaço para fixá-lo em Cristo, que iniciou e completará nossa jornada de fé.',
    application: 'Nas horas de desgaste ministerial, renove o ânimo contemplando a perseverança e a vitória de Jesus.',
  },
  {
    reference: 'Hb 12.14',
    book: 'Hebreus',
    testament: 'Novo Testamento',
    text: 'Segui a paz com todos e a santificação, sem a qual ninguém verá o Senhor.',
    explanation: 'Une o zelo pela paz fraternal à busca diligente por santidade prática como marcas inseparáveis dos salvos.',
    application: 'Promova reconciliação e guarde sua vida em pureza diante de Deus.',
  },
  {
    reference: 'Tg 5.14-15',
    book: 'Tiago',
    testament: 'Novo Testamento',
    text: 'Está alguém entre vós doente? Chame os presbíteros da igreja, e orem sobre ele, ungindo-o com azeite em nome do Senhor; e a oração da fé salvará o doente.',
    explanation: 'Orienta o cuidado pastoral aos enfermos por meio da oração da fé acompanhada da unção com azeite em nome do Senhor.',
    application: 'Pratique a visitação pastoral e a oração fervorosa pelos irmãos enfermos da igreja.',
  },
  {
    reference: 'Tg 5.16',
    book: 'Tiago',
    testament: 'Novo Testamento',
    text: 'Confessai as vossas culpas uns aos outros e orai uns pelos outros, para que sareis; a oração feita por um justo pode muito em seus efeitos.',
    explanation: 'Destaca o poder eficaz da oração fervorosa nascida de um coração reto e reconciliado com Deus e com os irmãos.',
    application: 'Cultive uma vida de integridade e intercessão perseverante pela igreja e pelos perdidos.',
  },
  {
    reference: '1 Pe 1.15-16',
    book: '1 Pedro',
    testament: 'Novo Testamento',
    text: 'Mas, como é santo aquele que vos chamou, sede vós também santos em toda a vossa maneira de viver; porquanto escrito está: Sede santos, porque eu sou santo.',
    explanation: 'Aplica o princípio eterno da santidade a todas as dimensões do comportamento cristão em meio a uma cultura secular.',
    application: 'Permita que o caráter santo de Deus molde suas palavras, negócios, lazer e relacionamentos.',
  },
  {
    reference: '1 Pe 5.1-4',
    book: '1 Pedro',
    testament: 'Novo Testamento',
    text: 'Apascentai o rebanho de Deus que está entre vós, tendo cuidado dele, não por força, mas voluntariamente... mas servindo de exemplo ao rebanho.',
    explanation: 'Retrata a ética do pastoreio bíblico: cuidado voluntário, desinteressado, humilde e exemplar diante do Supremo Pastor.',
    application: 'Lidere pelo exemplo de integridade e amor às ovelhas, lembrando que o rebanho pertence a Deus.',
  },
  {
    reference: '3 Jo 2',
    book: '3 João',
    testament: 'Novo Testamento',
    text: 'Amado, desejo que te vá bem em todas as coisas e que tenhas saúde, assim como bem vai a tua alma.',
    explanation: 'Saudação pastoral de João a Gaio, colocando a saúde espiritual da alma como parâmetro e fundamento do verdadeiro bem-estar integral.',
    application: 'Priorize a saúde da sua alma na Palavra e na oração acima de qualquer busca material.',
  },
  {
    reference: 'Ap 22.12',
    book: 'Apocalipse',
    testament: 'Novo Testamento',
    text: 'Eis que cedo venho, e o meu galardão está comigo para dar a cada um segundo a sua obra.',
    explanation: 'Lembra à Igreja a iminência do retorno de Cristo e a fidelidade do Senhor em recompensar todo serviço prestado a Ele.',
    application: 'Sirva com dedicação e alegria, sabendo que nenhuma obra feita para Cristo será esquecida.',
  },
  {
    reference: 'Ap 22.20',
    book: 'Apocalipse',
    testament: 'Novo Testamento',
    text: 'Aquele que testifica estas coisas diz: Certamente, cedo venho. Amém! Ora, vem, Senhor Jesus!',
    explanation: 'Encerramento do cânon bíblico expressando o anseio amoroso da Igreja pela manifestação gloriosa do seu Redentor.',
    application: 'Viva cada dia com vigilância serena e esperança ativa na breve volta do Senhor.',
  },
];

function normalizeRefKey(ref: string): string {
  return ref
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/:/g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

const BOOK_ABBR_MAP: Record<string, string> = {
  genesis: 'gn',
  exodo: 'ex',
  levitico: 'lv',
  numeros: 'nm',
  deuteronomio: 'dt',
  josue: 'js',
  juizes: 'jz',
  rute: 'rt',
  '1 samuel': '1 sm',
  '2 samuel': '2 sm',
  '1 reis': '1 rs',
  '2 reis': '2 rs',
  '1 cronicas': '1 cr',
  '2 cronicas': '2 cr',
  esdras: 'ed',
  neemias: 'ne',
  ester: 'et',
  salmo: 'sl',
  salmos: 'sl',
  proverbios: 'pv',
  eclesiastes: 'ec',
  cantares: 'ct',
  isaias: 'is',
  jeremias: 'jr',
  lamentacoes: 'lm',
  ezequiel: 'ez',
  daniel: 'dn',
  oseias: 'os',
  joel: 'jl',
  amos: 'am',
  obadias: 'ob',
  jonas: 'jn',
  miqueias: 'mq',
  naum: 'na',
  habacuque: 'hc',
  sofonias: 'sf',
  ageu: 'ag',
  zacarias: 'zc',
  malaquias: 'ml',
  mateus: 'mt',
  marcos: 'mc',
  lucas: 'lc',
  joao: 'jo',
  atos: 'at',
  'atos dos apostolos': 'at',
  romanos: 'rm',
  '1 corintios': '1 co',
  '2 corintios': '2 co',
  galatas: 'gl',
  efesios: 'ef',
  filipenses: 'fp',
  colossenses: 'cl',
  '1 tessalonicenses': '1 ts',
  '2 tessalonicenses': '2 ts',
  '1 timoteo': '1 tm',
  '2 timoteo': '2 tm',
  tito: 'tt',
  filemom: 'fm',
  hebreus: 'hb',
  tiago: 'tg',
  '1 pedro': '1 pe',
  '2 pedro': '2 pe',
  '1 joao': '1 jo',
  '2 joao': '2 jo',
  '3 joao': '3 jo',
  judas: 'jd',
  apocalipse: 'ap',
};

function canonicalizeRef(raw: string): string {
  let norm = normalizeRefKey(raw);
  for (const [full, abbr] of Object.entries(BOOK_ABBR_MAP)) {
    if (norm.startsWith(full + ' ')) {
      norm = abbr + norm.slice(full.length);
      break;
    }
  }
  return norm;
}

const VERSE_CACHE_STORAGE_KEY = 'pulpito_palavra_verse_cache_v1';

function loadCachedVerses(): Record<string, VerseExplanationEntry> {
  try {
    const raw = localStorage.getItem(VERSE_CACHE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, VerseExplanationEntry>) : {};
  } catch {
    return {};
  }
}

export function saveVerseToLocalCache(ref: string, entry: VerseExplanationEntry): void {
  try {
    const current = loadCachedVerses();
    current[canonicalizeRef(ref)] = entry;
    localStorage.setItem(VERSE_CACHE_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

export function lookupLocalVerse(rawReference: string): VerseExplanationEntry | null {
  const target = canonicalizeRef(rawReference);

  // 1. Check user offline cache first
  const cached = loadCachedVerses();
  if (cached[target]) return cached[target];

  // 2. Exact match in built-in dictionary
  for (const entry of RAW_VERSE_ENTRIES) {
    if (canonicalizeRef(entry.reference) === target) {
      return entry;
    }
  }

  // 3. Chapter + starting verse match (e.g., clicking "Hb 11.1-6" matches "Hb 11.1-3" or "Hb 11.1")
  const targetBase = target.split('-')[0].split(',')[0].trim();
  for (const entry of RAW_VERSE_ENTRIES) {
    const entryBase = canonicalizeRef(entry.reference).split('-')[0].split(',')[0].trim();
    if (entryBase === targetBase) {
      return { ...entry, reference: rawReference };
    }
  }

  return null;
}

export function splitReferences(raw: string): string[] {
  return raw
    .split(/[;·]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
