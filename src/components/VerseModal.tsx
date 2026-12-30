import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Copy,
  Database,
  GitBranch,
  Languages,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import {
  lookupLocalVerse,
  saveVerseToLocalCache,
  VerseExplanationEntry,
} from '../data/verseDictionary';
import { shareOrCopyText } from '../utils/exportHelpers';
import {
  getAllOfflineCommentaries,
  lookupOfflineBibleReference,
  searchKnowledgeModules,
} from '../utils/offlineDb';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface VerseModalProps {
  reference: string | null;
  onClose: () => void;
  onGenerateFromVerse: (reference: string, text: string) => void;
  onNotify: (msg: string) => void;
}

interface LexicalTermCard {
  keywordPt: string;
  language: 'Hebraico' | 'Grego Koiné';
  originalScript: string;
  transliteration: string;
  strongCode: string;
  rootMeaning: string;
  homileticEmphasis: string;
}

interface CrossRefItem {
  ref: string;
  theme: string;
  preview: string;
}

interface LexiconRule {
  triggers: string[];
  ot: Omit<LexicalTermCard, 'language'>;
  nt: Omit<LexicalTermCard, 'language'>;
  crossRefs: CrossRefItem[];
}

const THEOLOGICAL_LEXICON_RULES: LexiconRule[] = [
  {
    triggers: ['amor', 'amou', 'amar', 'misericórdia', 'benignidade', 'compaixão', 'bondade'],
    ot: {
      keywordPt: 'Misericórdia / Amor Leal',
      originalScript: 'חֶסֶד',
      transliteration: 'Chesed',
      strongCode: 'H2617',
      rootMeaning:
        'Amor pactual inabalável, lealdade de aliança e bondade fiel que age em favor do necessitado.',
      homileticEmphasis:
        'Destaque no púlpito que o amor de Deus no Antigo Testamento não é um sentimento passageiro, mas fidelidade de aliança (Chesed).',
    },
    nt: {
      keywordPt: 'Amor Sacrificial',
      originalScript: 'ἀγάπη',
      transliteration: 'Agapē',
      strongCode: 'G26',
      rootMeaning:
        'Amor abnegado, deliberado e sacrificial que busca o bem eterno do outro independentemente de mérito.',
      homileticEmphasis:
        'Enfatize que o amor Ágape se prova na ação redentora da cruz, e não apenas em palavras.',
    },
    crossRefs: [
      { ref: 'João 3.16', theme: 'Amor Redentor de Deus', preview: 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito...' },
      { ref: 'Romanos 5.8', theme: 'Prova do Amor Divino', preview: 'Mas Deus prova o seu amor para conosco, em que Cristo morreu por nós...' },
      { ref: 'Lamentações 3.22-23', theme: 'Misericórdias Renovadas', preview: 'As misericórdias do Senhor são a causa de não sermos consumidos...' },
    ],
  },
  {
    triggers: ['fé', 'crer', 'crê', 'confia', 'confiança', 'fiel', 'fidelidade', 'creu'],
    ot: {
      keywordPt: 'Fidelidade / Firmeza',
      originalScript: 'אֱמוּנָה',
      transliteration: 'Emunah',
      strongCode: 'H530',
      rootMeaning:
        'Firmeza, estabilidade inabalável, mãos sustentadas (como as de Moisés) e confiança que permanece firme.',
      homileticEmphasis:
        'No hebraico, ter fé (Emunah) significa apoiar todo o peso da vida sobre a rocha da fidelidade de Deus.',
    },
    nt: {
      keywordPt: 'Fé / Convicção Viva',
      originalScript: 'πίστις',
      transliteration: 'Pistis',
      strongCode: 'G4102',
      rootMeaning:
        'Certeza persuadida por Deus, entrega confiante a Cristo e fidelidade ativa à Sua Palavra.',
      homileticEmphasis:
        'Mostre à igreja que Pistis não é otimismo humano, mas convicção gerada pelo ouvir da Palavra de Cristo.',
    },
    crossRefs: [
      { ref: 'Hebreus 11.1', theme: 'Natureza da Fé', preview: 'Ora, a fé é o firme fundamento das coisas que se esperam...' },
      { ref: 'Romanos 10.17', theme: 'Origem da Fé', preview: 'De sorte que a fé é pelo ouvir, e o ouvir pela palavra de Deus.' },
      { ref: 'Habacuque 2.4', theme: 'Viver pela Fé', preview: 'Mas o justo viverá pela sua fé.' },
    ],
  },
  {
    triggers: ['graça', 'favor', 'dom', 'gratuitamente', 'misericordioso'],
    ot: {
      keywordPt: 'Favor Gracioso',
      originalScript: 'חֵן',
      transliteration: 'Chen',
      strongCode: 'H2580',
      rootMeaning:
        'Inclinar-se favoravelmente ao inferior; favor imerecido concedido por um rei soberano.',
      homileticEmphasis:
        'Explique que "achar graça (Chen) aos olhos do Senhor" é ver o Rei do Universo inclinar-Se para levantar o humilde.',
    },
    nt: {
      keywordPt: 'Graça Redentora & Capacitadora',
      originalScript: 'χάρις',
      transliteration: 'Charis',
      strongCode: 'G5485',
      rootMeaning:
        'Favor divino imerecido que não apenas perdoa o pecador, mas opera poder transformador no crente.',
      homileticEmphasis:
        'Pregue a graça (Charis) tanto como perdão gratuito quanto como força divina que nos sustenta na fraqueza.',
    },
    crossRefs: [
      { ref: 'Efésios 2.8-9', theme: 'Salvação pela Graça', preview: 'Porque pela graça sois salvos, por meio da fé; e isto não vem de vós...' },
      { ref: '2 Coríntios 12.9', theme: 'Graça Suficiente', preview: 'A minha graça te basta, porque o meu poder se aperfeiçoa na fraqueza.' },
      { ref: 'Tito 2.11', theme: 'Graça Pedagógica', preview: 'Porque a graça de Deus se há manifestado, trazendo salvação a todos...' },
    ],
  },
  {
    triggers: ['paz', 'descanso', 'tranquilidade', 'prosperidade', 'segurança', 'aquietai'],
    ot: {
      keywordPt: 'Paz Integral / Plenitude',
      originalScript: 'שָׁלוֹם',
      transliteration: 'Shalom',
      strongCode: 'H7965',
      rootMeaning:
        'Integridade completa, harmonia com Deus, saúde espiritual, plenitude e ausência de ruptura.',
      homileticEmphasis:
        'Ensine que Shalom vai muito além da ausência de guerra: é a presença restauradora de Deus governando o interior.',
    },
    nt: {
      keywordPt: 'Paz Reconciliadora',
      originalScript: 'εἰρήνη',
      transliteration: 'Eirēnē',
      strongCode: 'G1515',
      rootMeaning:
        'Unir o que estava quebrado; estado de reconciliação com Deus por meio de Cristo e guarda da mente.',
      homileticEmphasis:
        'Destaque que a paz de Cristo (Eirēnē) funciona como uma sentinela militar guardando o coração e os pensamentos.',
    },
    crossRefs: [
      { ref: 'Filipenses 4.6-7', theme: 'A Paz que Excede Todo Entendimento', preview: 'E a paz de Deus, que excede todo o entendimento, guardará os vossos corações...' },
      { ref: 'João 14.27', theme: 'A Paz de Cristo', preview: 'Deixo-vos a paz, a minha paz vos dou; não vo-la dou como o mundo a dá.' },
      { ref: 'Isaías 26.3', theme: 'Perfeita Paz em Deus', preview: 'Tu conservarás em paz aquele cuja mente está firme em ti...' },
    ],
  },
  {
    triggers: ['espírito', 'vento', 'sopro', 'consolador', 'unção', 'poder', 'força', 'fortalece'],
    ot: {
      keywordPt: 'Espírito / Sopro Vivificador',
      originalScript: 'רוּחַ',
      transliteration: 'Ruach',
      strongCode: 'H7307',
      rootMeaning:
        'Sopro divino, vento impetuoso e energia criadora do Espírito de Deus que dá vida ao que estava seco.',
      homileticEmphasis:
        'Associe Ruach ao vale de ossos secos: quando o Sopro do Espírito entra, há vida e levantamento.',
    },
    nt: {
      keywordPt: 'Poder Sobrenatural / Espírito',
      originalScript: 'δύναμις / πνεῦμα',
      transliteration: 'Dynamis / Pneuma',
      strongCode: 'G1411 / G4151',
      rootMeaning:
        'Capacidade miraculosa inerente, poder explosivo e eficaz do Espírito Santo operando na Igreja.',
      homileticEmphasis:
        'Explique que Dynamis não é força meramente humana, mas virtude do alto para testemunhar com ousadia.',
    },
    crossRefs: [
      { ref: 'Atos 1.8', theme: 'Revestimento de Poder', preview: 'Mas recebereis a virtude do Espírito Santo, que há de vir sobre vós...' },
      { ref: 'Zacarias 4.6', theme: 'Pelo Espírito do Senhor', preview: 'Não por força nem por violência, mas pelo meu Espírito, diz o Senhor...' },
      { ref: 'Filipenses 4.13', theme: 'Fortalecimento em Cristo', preview: 'Posso todas as coisas em Cristo que me fortalece.' },
    ],
  },
  {
    triggers: ['palavra', 'escritura', 'lei', 'mandamento', 'voz', 'diz', 'disse', 'verbo', 'verdade'],
    ot: {
      keywordPt: 'Palavra Eficaz / Decreto',
      originalScript: 'דָּבָר',
      transliteration: 'Dabar',
      strongCode: 'H1697',
      rootMeaning:
        'Palavra-ação; pronunciamento divino carregado de poder executivo que realiza aquilo que declara.',
      homileticEmphasis:
        'Em hebraico, Dabar significa tanto "palavra" quanto "acontecimento": quando Deus fala, o milagre já começa a acontecer.',
    },
    nt: {
      keywordPt: 'Verbo / Palavra Viva',
      originalScript: 'λόγος / ῥῆμα',
      transliteration: 'Logos / Rhēma',
      strongCode: 'G3056 / G4487',
      rootMeaning:
        'A expressão eterna da mente de Deus encarnada em Cristo (Logos) e a palavra viva aplicada pelo Espírito (Rhēma).',
      homileticEmphasis:
        'Mostre que a Palavra de Deus é viva e eficaz, discernindo os pensamentos e intenções do coração.',
    },
    crossRefs: [
      { ref: 'Hebreus 4.12', theme: 'Eficácia da Palavra', preview: 'Porque a palavra de Deus é viva e eficaz, e mais penetrante do que espada alguma...' },
      { ref: 'Salmo 119.105', theme: 'Direção pela Palavra', preview: 'Lâmpada para os meus pés é tua palavra, e luz para o meu caminho.' },
      { ref: 'Isaías 55.11', theme: 'A Palavra Não Volta Vazia', preview: 'Assim será a minha palavra, que sair da minha boca; ela não voltará para mim vazia...' },
    ],
  },
  {
    triggers: ['salvação', 'salvar', 'salvo', 'socorro', 'refúgio', 'livramento', 'redentor', 'guarda'],
    ot: {
      keywordPt: 'Salvação / Livramento Amplo',
      originalScript: 'יְשׁוּעָה',
      transliteration: 'Yeshuah',
      strongCode: 'H3444',
      rootMeaning:
        'Tirar de um lugar estreito para um lugar espaçoso; vitória, socorro e libertação divina (raiz do nome Jesus).',
      homileticEmphasis:
        'Lembre à igreja que, onde o homem vê um beco estreito, Deus abre espaço amplo de livramento (Yeshuah).',
    },
    nt: {
      keywordPt: 'Salvação Plena',
      originalScript: 'σωτηρία',
      transliteration: 'Sōtēria',
      strongCode: 'G4991',
      rootMeaning:
        'Resgate completo do perigo eterno, restauração, cura espiritual e preservação até a glória.',
      homileticEmphasis:
        'Pregue que Sōtēria abrange perdão do passado, transformação no presente e glorificação no futuro.',
    },
    crossRefs: [
      { ref: 'Salmo 46.1', theme: 'Refúgio e Socorro Bem Presente', preview: 'Deus é o nosso refúgio e fortaleza, socorro bem presente na angústia.' },
      { ref: 'Atos 4.12', theme: 'Exclusividade da Salvação em Cristo', preview: 'E em nenhum outro há salvação, porque também debaixo do céu nenhum outro nome há...' },
      { ref: 'Isaías 41.10', theme: 'Presença e Socorro Divino', preview: 'Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus...' },
    ],
  },
  {
    triggers: ['santo', 'santidade', 'puro', 'justo', 'justiça', 'glória', 'adoração', 'temor'],
    ot: {
      keywordPt: 'Santidade / Peso de Glória',
      originalScript: 'קָדוֹשׁ / כָּבוֹד',
      transliteration: 'Qadosh / Kabod',
      strongCode: 'H6918 / H3519',
      rootMeaning:
        'Separado, transcendente e puro (Qadosh); peso, honra e esplendor manifesto da presença de Deus (Kabod).',
      homileticEmphasis:
        'Explique que "Glória" no hebraico (Kabod) significa "peso": onde a glória de Deus desce, a leviandade dá lugar à reverência.',
    },
    nt: {
      keywordPt: 'Consagrado / Glória',
      originalScript: 'ἅγιος / δόξα',
      transliteration: 'Hagios / Doxa',
      strongCode: 'G40 / G1391',
      rootMeaning:
        'Separado do pecado para pertencer exclusivamente a Deus (Hagios) e refletir o esplendor do caráter de Cristo (Doxa).',
      homileticEmphasis:
        'Chame a igreja a viver como povo exclusivo de Deus, refletindo o caráter santo de Cristo no mundo.',
    },
    crossRefs: [
      { ref: '1 Pedro 1.15-16', theme: 'Chamado à Santidade', preview: 'Mas, como é santo aquele que vos chamou, sede vós também santos em toda a vossa maneira de viver...' },
      { ref: 'Isaías 6.3', theme: 'Santidade e Glória do Senhor', preview: 'Santo, Santo, Santo é o Senhor dos Exércitos; toda a terra está cheia da sua glória.' },
      { ref: 'Hebreus 12.14', theme: 'Paz e Santificação', preview: 'Segui a paz com todos, e a santificação, sem a qual ninguém verá o Senhor.' },
    ],
  },
];

function buildLexiconAndCrossRefs(entry: VerseExplanationEntry): {
  lexicalCards: LexicalTermCard[];
  crossReferences: CrossRefItem[];
} {
  const isOT = entry.testament.toLowerCase().includes('antigo');
  const combinedText = `${entry.text} ${entry.explanation} ${entry.book}`.toLowerCase();

  const matchedRules = THEOLOGICAL_LEXICON_RULES.filter((rule) =>
    rule.triggers.some((t) => combinedText.includes(t))
  );

  // Always include at least 2 rich theological terms even if no specific keyword matched
  const activeRules =
    matchedRules.length >= 2
      ? matchedRules.slice(0, 4)
      : [
          ...matchedRules,
          ...THEOLOGICAL_LEXICON_RULES.filter((r) => !matchedRules.includes(r)).slice(
            0,
            2 - matchedRules.length
          ),
        ];

  const lexicalCards: LexicalTermCard[] = activeRules.map((rule) => {
    const spec = isOT ? rule.ot : rule.nt;
    return {
      ...spec,
      language: isOT ? 'Hebraico' : 'Grego Koiné',
    };
  });

  const seenRefs = new Set<string>([entry.reference.toLowerCase()]);
  const crossReferences: CrossRefItem[] = [];
  for (const rule of activeRules) {
    for (const cr of rule.crossRefs) {
      const norm = cr.ref.toLowerCase();
      if (!seenRefs.has(norm)) {
        seenRefs.add(norm);
        crossReferences.push(cr);
      }
    }
  }

  return {
    lexicalCards,
    crossReferences: crossReferences.slice(0, 6),
  };
}

export const VerseModal: React.FC<VerseModalProps> = ({
  reference,
  onClose,
  onGenerateFromVerse,
  onNotify,
}) => {
  const [activeRef, setActiveRef] = useState<string | null>(reference);
  const [refHistory, setRefHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'explanacao' | 'lexico' | 'cruzadas'>('explanacao');
  const [entry, setEntry] = useState<VerseExplanationEntry | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>('Acervo Offline');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromOffline, setFromOffline] = useState(true);

  useEffect(() => {
    setActiveRef(reference);
    setRefHistory([]);
    setActiveTab('explanacao');
  }, [reference]);

  useEffect(() => {
    if (!activeRef) {
      setEntry(null);
      setError(null);
      setLoading(false);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    let cancelled = false;

    const resolveReference = async () => {
      const local = lookupLocalVerse(activeRef);
      const offlineBible = await lookupOfflineBibleReference(activeRef);

      if (cancelled) return;

      // 1. Both curated dictionary AND full offline Bible found
      if (local) {
        setEntry({
          ...local,
          text: offlineBible?.text || local.text,
        });
        setSourceLabel(offlineBible ? `${offlineBible.versionName} · Offline` : 'Acervo Offline');
        setFromOffline(true);
        setError(null);
        setLoading(false);
        return;
      }

      // 2. Found in 100% offline IndexedDB Bible
      if (offlineBible) {
        let explanation = `Texto integral localizado na base bíblica offline (${offlineBible.versionName}), em ${offlineBible.book}, capítulo ${offlineBible.chapter} (${offlineBible.testament}).`;
        let application = `Observe o contexto imediato de ${offlineBible.book} ${offlineBible.chapter} ao expor esta passagem no púlpito ou na EBD, aplicando a verdade central com clareza pastoral.`;
        let enrichedSource = `${offlineBible.versionName} · Offline`;

        try {
          const [moduleHits, offlineComs] = await Promise.all([
            searchKnowledgeModules(`${offlineBible.reference} ${offlineBible.book} ${offlineBible.chapter}`, {
              limit: 2,
            }),
            getAllOfflineCommentaries(),
          ]);

          const matchedCom = offlineComs.find(
            (c) =>
              c.passage.toLowerCase().includes(offlineBible.book.toLowerCase()) &&
              c.passage.includes(String(offlineBible.chapter))
          );

          if (moduleHits.length > 0) {
            const topHit = moduleHits[0];
            explanation = `${topHit.snippet} (Fonte offline: ${topHit.moduleTitle} — ${topHit.section.title})`;
            enrichedSource = `${offlineBible.versionName} + ${topHit.moduleTitle}`;
          } else if (matchedCom) {
            explanation = matchedCom.expositoryAnalysis;
            application = matchedCom.pastoralApplication;
            enrichedSource = `${offlineBible.versionName} + Comentário Offline`;
          }
        } catch {
          // Keep clean offline base explanation
        }

        if (cancelled) return;
        setEntry({
          reference: offlineBible.reference,
          book: offlineBible.book,
          testament: offlineBible.testament,
          text: offlineBible.text,
          explanation,
          application,
        });
        setSourceLabel(enrichedSource);
        setFromOffline(true);
        setError(null);
        setLoading(false);
        return;
      }

      // 3. Fetch from server-side Gemini endpoint and cache locally
      setLoading(true);
      setError(null);
      setEntry(null);
      setFromOffline(false);

      try {
        const res = await fetch('/api/verse-lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: activeRef }),
        });
        const data = await parseJsonResponseSafe<
          VerseExplanationEntry & { error?: string }
        >(res, 'Não foi possível consultar este versículo.');
        if (!res.ok) {
          throw new Error(data.error || 'Não foi possível consultar este versículo.');
        }
        if (cancelled) return;
        const fetched = data as VerseExplanationEntry;
        setEntry(fetched);
        setSourceLabel('Consulta Online (Salvo em Cache)');
        saveVerseToLocalCache(activeRef, fetched);
      } catch (err: unknown) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Sem conexão para consultar esta referência. Baixe a Bíblia completa na aba Base Offline & PDF para consultar 100% dos versículos sem internet.';
        setError(msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    resolveReference();

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeRef, onClose]);

  const enrichedLexicon = useMemo(
    () => (entry ? buildLexiconAndCrossRefs(entry) : { lexicalCards: [], crossReferences: [] }),
    [entry]
  );

  if (!reference || !activeRef) return null;

  const navigateToCrossRef = (nextRef: string) => {
    setRefHistory((prev) => [...prev, activeRef]);
    setActiveRef(nextRef);
    setActiveTab('explanacao');
  };

  const navigateBackRef = () => {
    if (refHistory.length === 0) return;
    const prevRef = refHistory[refHistory.length - 1];
    setRefHistory((prev) => prev.slice(0, -1));
    setActiveRef(prevRef);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="verse-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              {refHistory.length > 0 && (
                <button
                  type="button"
                  onClick={navigateBackRef}
                  className="inline-flex items-center gap-1 rounded-md bg-stone-100 dark:bg-stone-800 px-2 py-0.5 text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:opacity-80"
                >
                  <ArrowLeft className="w-3 h-3" />
                  Voltar ({refHistory[refHistory.length - 1]})
                </button>
              )}
              <BookOpen className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
              <span>{entry ? `${entry.book} · ${entry.testament}` : 'Referência Bíblica'}</span>
              {entry && fromOffline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Database className="w-3 h-3" />
                    {sourceLabel}
                  </span>
                </>
              )}
            </div>
            <h2
              id="verse-modal-title"
              className="mt-1 font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100 truncate"
            >
              {entry?.reference || activeRef}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
            aria-label="Fechar janela do versículo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs (Melhoria 3 — Explanação, Léxico Original Hebraico/Grego & Referências Cruzadas) */}
        {entry && !loading && (
          <div className="px-6 pt-2.5 border-b border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-[#14171C] flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('explanacao')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'explanacao'
                  ? 'border-[#1E3A5F] dark:border-[#D4A359] text-[#1E3A5F] dark:text-[#D4A359]'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Explanação & Púlpito</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('lexico')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'lexico'
                  ? 'border-[#1E3A5F] dark:border-[#D4A359] text-[#1E3A5F] dark:text-[#D4A359]'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>
                Léxico Original ({entry.testament.toLowerCase().includes('antigo') ? 'Hebraico' : 'Grego'})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('cruzadas')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'cruzadas'
                  ? 'border-[#1E3A5F] dark:border-[#D4A359] text-[#1E3A5F] dark:text-[#D4A359]'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Referências Cruzadas ({enrichedLexicon.crossReferences.length})</span>
            </button>
          </div>
        )}

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {loading && (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-sm text-stone-500 dark:text-stone-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#1E3A5F] dark:text-[#D4A359]" />
              <span>Buscando texto bíblico e breve explanação...</span>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-300">
              {error}
            </div>
          )}

          {entry && !loading && (
            <>
              <blockquote className="py-4 border-y border-stone-200 dark:border-stone-800">
                <p className="font-editorial italic text-lg sm:text-xl leading-relaxed text-stone-900 dark:text-stone-100">
                  “{entry.text}”
                </p>
                <footer className="mt-2 font-mono text-xs text-stone-500 dark:text-stone-400">
                  {entry.reference}
                </footer>
              </blockquote>

              {activeTab === 'explanacao' && (
                <div className="space-y-4 text-sm leading-relaxed">
                  <div>
                    <h3 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
                      Breve Explanação Bíblica
                    </h3>
                    <p className="text-stone-700 dark:text-stone-300">{entry.explanation}</p>
                  </div>

                  {entry.application && (
                    <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-4">
                      <h3 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1">
                        Aplicação Ministerial
                      </h3>
                      <p className="text-stone-700 dark:text-stone-300">{entry.application}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'lexico' && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span>
                      Estudo de palavras-chave no idioma original ({entry.testament}) para enriquecer a exegese no púlpito:
                    </span>
                  </div>

                  {enrichedLexicon.lexicalCards.map((lex, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {lex.keywordPt}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-[#D4A359]/15 dark:text-[#D4A359]">
                            {lex.language} · Strong {lex.strongCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-editorial text-lg font-bold text-[#1E3A5F] dark:text-[#D4A359]">
                            {lex.originalScript}
                          </span>
                          <span className="font-mono text-xs italic text-stone-600 dark:text-stone-400">
                            ({lex.transliteration})
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                        <strong className="text-stone-900 dark:text-stone-100">Raiz Exegética:</strong>{' '}
                        {lex.rootMeaning}
                      </p>

                      <p className="text-xs text-[#1E3A5F] dark:text-[#E5C287] leading-relaxed pt-1 border-t border-stone-200/70 dark:border-stone-800">
                        <strong>Ênfase Homilética:</strong> {lex.homileticEmphasis}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'cruzadas' && (
                <div className="space-y-3">
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Clique em qualquer referência paralela abaixo para abrir o versículo imediatamente nesta janela:
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    {enrichedLexicon.crossReferences.map((cr) => (
                      <div
                        key={cr.ref}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359]">
                              {cr.ref}
                            </span>
                            <span aria-hidden="true" className="text-stone-400">·</span>
                            <span className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                              {cr.theme}
                            </span>
                          </div>
                          <p className="text-xs italic text-stone-600 dark:text-stone-400 line-clamp-2">
                            “{cr.preview}”
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigateToCrossRef(cr.ref)}
                          className="self-start sm:self-center px-3 py-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap shrink-0"
                        >
                          Ler {cr.ref} →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#16191E] flex flex-wrap items-center justify-between gap-2.5">
          {entry ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const lexSummary = enrichedLexicon.lexicalCards
                    .map((l) => `- ${l.keywordPt} (${l.originalScript} / ${l.transliteration} - ${l.strongCode}): ${l.rootMeaning}`)
                    .join('\n');
                  const res = await shareOrCopyText(
                    entry.reference,
                    `"${entry.text}" (${entry.reference})\n\nExplanação: ${entry.explanation}\n\nLéxico Original:\n${lexSummary}`
                  );
                  onNotify(
                    res === 'copied' || res === 'shared'
                      ? `Versículo ${entry.reference} e estudo lexical copiados.`
                      : 'Não foi possível copiar.'
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar texto + léxico
              </button>

              <button
                type="button"
                onClick={() => {
                  const ref = entry.reference;
                  const txt = entry.text;
                  onClose();
                  onGenerateFromVerse(ref, txt);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Gerar ministração
              </button>
            </div>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
