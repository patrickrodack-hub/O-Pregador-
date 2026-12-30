import { jsPDF } from 'jspdf';
import { EbdLesson, EbdSlide } from '../types';

export interface EbdArtworkOption {
  key: string;
  label: string;
  theme: string;
  url: string;
}

export const EBD_ARTWORK_LIBRARY: EbdArtworkOption[] = [
  {
    key: 'scriptures_light',
    label: 'Escrituras & Púlpito',
    theme: 'Palavra, Doutrina, Estudo Bíblico, Obreiros',
    url: '/assets/ebd/scriptures_light.jpg',
  },
  {
    key: 'pentecost_spirit',
    label: 'Cenáculo & Pentecostes',
    theme: 'Espírito Santo, Avivamento, Oração, Atos',
    url: '/assets/ebd/pentecost_spirit.jpg',
  },
  {
    key: 'christian_family',
    label: 'Família & Oliveira',
    theme: 'Família Cristã, Lar, Casamento, Legado',
    url: '/assets/ebd/christian_family.jpg',
  },
  {
    key: 'missions_world',
    label: 'Galileia & Missões',
    theme: 'Evangelismo, Missões, Chamado, Discipulado',
    url: '/assets/ebd/missions_world.jpg',
  },
  {
    key: 'youth_courage',
    label: 'Caminho & Coragem',
    theme: 'Jovens, Fé, Davi, Propósito, Perseverança',
    url: '/assets/ebd/youth_courage.jpg',
  },
  {
    key: 'church_fellowship',
    label: 'Comunhão & Graça',
    theme: 'Igreja, Santa Ceia, Koinonia, Fraternidade',
    url: '/assets/ebd/church_fellowship.jpg',
  },
];

export function resolveArtworkUrlByKeyOrLesson(keyOrHint?: string, lesson?: EbdLesson): string {
  if (keyOrHint) {
    const direct = EBD_ARTWORK_LIBRARY.find(
      (a) => a.key === keyOrHint || a.url === keyOrHint
    );
    if (direct) return direct.url;
    if (keyOrHint.startsWith('/') || keyOrHint.startsWith('data:image/')) {
      return keyOrHint;
    }
  }

  if (lesson?.coverImage) return lesson.coverImage;

  const haystack = `${lesson?.title ?? ''} ${lesson?.quarterTitle ?? ''} ${lesson?.classLevel ?? ''}`.toLowerCase();
  if (/esp[ií]rito|pentecoste|atos|avivamento|ora[çc][ãa]o/.test(haystack)) {
    return '/assets/ebd/pentecost_spirit.jpg';
  }
  if (/fam[ií]lia|lar|casamento|filho|pais/.test(haystack)) {
    return '/assets/ebd/christian_family.jpg';
  }
  if (/miss[õo]es|evangelis|pescador|disc[ií]pulo|comiss[ãa]o/.test(haystack)) {
    return '/assets/ebd/missions_world.jpg';
  }
  if (/jovem|juventude|davi|coragem|identidade|crian[çc]a/.test(haystack)) {
    return '/assets/ebd/youth_courage.jpg';
  }
  if (/ceia|comunh[ãa]o|igreja|p[ãa]o|gra[çc]a/.test(haystack)) {
    return '/assets/ebd/church_fellowship.jpg';
  }
  return '/assets/ebd/scriptures_light.jpg';
}

export function buildDefaultSlidesForLesson(lesson: EbdLesson): EbdSlide[] {
  const coverImg = resolveArtworkUrlByKeyOrLesson(lesson.coverImage, lesson);
  const slides: EbdSlide[] = [];

  // 1. Cover Slide
  slides.push({
    id: `sl-cover-${lesson.id}`,
    layout: 'cover',
    kicker: `Escola Bíblica Dominical · Classe ${lesson.classLevel} · Lição ${lesson.lessonNumber}`,
    title: lesson.title,
    subtitle: lesson.quarterTitle,
    scriptureRef: lesson.goldenTextRef,
    imageUrl: coverImg,
    speakerNotes: `Acolha a classe com alegria, apresente o tema da Lição ${lesson.lessonNumber} e inicie com uma oração pedindo iluminação do Espírito Santo.`,
  });

  // 2. Golden Text & Practical Truth
  slides.push({
    id: `sl-golden-${lesson.id}`,
    layout: 'scripture',
    kicker: 'Texto Áureo & Verdade Prática',
    title: 'Fundamento Bíblico da Lição',
    scriptureText: lesson.goldenText,
    scriptureRef: lesson.goldenTextRef,
    body: `Verdade Prática: ${lesson.practicalTruth}`,
    imageUrl: '/assets/ebd/scriptures_light.jpg',
    speakerNotes:
      'Convide toda a classe a ler em coro o Texto Áureo e a Verdade Prática. Destaque a frase central que guiará toda a aula.',
  });

  // 3. Class Reading or Objectives
  if (lesson.classReadingVerses && lesson.classReadingVerses.length > 0) {
    slides.push({
      id: `sl-reading-${lesson.id}`,
      layout: 'split-image',
      kicker: `Leitura Bíblica em Classe · ${lesson.classReadingRef || lesson.goldenTextRef}`,
      title: 'Texto Bíblico Base da Aula',
      bullets: lesson.classReadingVerses.slice(0, 4).map((v) => `${v.ref} — “${v.text}”`),
      scriptureRef: lesson.classReadingRef || lesson.goldenTextRef,
      imageUrl: coverImg,
      speakerNotes:
        'Faça a leitura alternada com os alunos (professor lê um versículo, classe lê o próximo) para estimular participação desde o início.',
    });
  }

  slides.push({
    id: `sl-objectives-${lesson.id}`,
    layout: 'topic',
    kicker: 'Objetivos Pedagógicos da Aula',
    title: 'O que Vamos Aprender Hoje',
    body:
      lesson.introduction?.slice(0, 260) ||
      `Roteiro planejado para ${lesson.durationMinutes} minutos de exposição participativa e aplicação prática.`,
    bullets: lesson.objectives,
    imageUrl: '/assets/ebd/scriptures_light.jpg',
    speakerNotes:
      'Apresente rapidamente os objetivos para que a turma saiba aonde a aula vai chegar e o que aplicar durante a semana.',
  });

  // 4. Rich Commentary Topics (CPAD Model) OR Teaching Script fallback
  if (lesson.commentaryTopics && lesson.commentaryTopics.length > 0) {
    lesson.commentaryTopics.forEach((topic, idx) => {
      const topicImg =
        topic.imageUrl ||
        EBD_ARTWORK_LIBRARY[(idx + 1) % EBD_ARTWORK_LIBRARY.length].url;
      slides.push({
        id: `sl-topic-${idx}-${lesson.id}`,
        layout: idx % 2 === 0 ? 'split-image' : 'topic',
        kicker: `Tópico ${topic.numeral} · Comentário Expositivo`,
        title: topic.title,
        body: topic.synopsis,
        bullets: topic.subtopics.map(
          (st) => `${st.number}. ${st.title} (${st.references.slice(0, 2).join('; ')})`
        ),
        scriptureRef: topic.subtopics[0]?.references[0] || lesson.goldenTextRef,
        imageUrl: topicImg,
        speakerNotes:
          topic.teacherTip ||
          topic.subtopics.map((st) => `${st.title}: ${st.content.slice(0, 140)}...`).join(' | '),
      });
    });
  } else {
    lesson.teachingScript
      .filter((s) => !/abertura|revis[ãa]o|ora[çc][ãa]o final/i.test(s.stage))
      .slice(0, 4)
      .forEach((stage, idx) => {
        slides.push({
          id: `sl-stage-${idx}-${lesson.id}`,
          layout: idx % 2 === 0 ? 'split-image' : 'topic',
          kicker: `Etapa ${idx + 1} · ${stage.minutes} min`,
          title: stage.stage,
          body: stage.guidance,
          bullets: stage.points,
          imageUrl: EBD_ARTWORK_LIBRARY[(idx + 1) % EBD_ARTWORK_LIBRARY.length].url,
          speakerNotes: stage.guidance,
        });
      });
  }

  // 5. Theological Subsidy & Vocabulary Slide
  if (lesson.theologicalSubsidy || (lesson.glossaryTerms && lesson.glossaryTerms.length > 0)) {
    slides.push({
      id: `sl-subsidy-${lesson.id}`,
      layout: 'subsidy',
      kicker: 'Subsídio Teológico & Vocabulário Bíblico (Modelo CPAD)',
      title: lesson.theologicalSubsidy?.title || 'Termos-Chave para Aprofundamento',
      body:
        lesson.theologicalSubsidy?.content ||
        lesson.complementaryMaterial.summary,
      bullets: lesson.glossaryTerms?.slice(0, 3).map(
        (g) => `${g.term}${g.original ? ` (${g.original})` : ''}: ${g.meaning}`
      ),
      imageUrl: '/assets/ebd/scriptures_light.jpg',
      speakerNotes:
        lesson.theologicalSubsidy?.sourceNote ||
        'Use este slide para enriquecer o repertório bíblico da classe sem sobrecarregar com termos técnicos.',
    });
  }

  // 6. Classroom Dynamic & Practical Applications
  slides.push({
    id: `sl-dynamic-${lesson.id}`,
    layout: 'dynamic',
    kicker: lesson.classroomDynamic
      ? `Dinâmica Interativa · ${lesson.classroomDynamic.durationMinutes} min`
      : 'Aplicação Prática na Semana',
    title: lesson.classroomDynamic?.title || 'Vivendo a Palavra no Dia a Dia',
    body:
      lesson.classroomDynamic?.reflectionQuestion ||
      'Como transformar o estudo de hoje em atitudes visíveis durante a semana?',
    bullets:
      lesson.classroomDynamic?.steps.slice(0, 3) || lesson.practicalApplications.slice(0, 4),
    imageUrl: '/assets/ebd/church_fellowship.jpg',
    speakerNotes:
      lesson.classroomDynamic?.objective ||
      'Conduza este momento estimulando respostas curtas e testemunhos objetivos dos alunos.',
  });

  // 7. Interactive Quiz Slides (Hora da Revisão — up to 2 highlight questions)
  lesson.questionnaire.slice(0, 2).forEach((q, idx) => {
    slides.push({
      id: `sl-quiz-${idx}-${lesson.id}`,
      layout: 'quiz',
      kicker: `Hora da Revisão · Pergunta ${idx + 1}`,
      title: 'Vamos Fixar a Lição!',
      quizQuestion: q.question,
      quizAnswer: q.answer,
      scriptureRef: q.reference,
      imageUrl: coverImg,
      speakerNotes: `Leia a pergunta para a turma, aguarde a participação dos alunos e clique em "Revelar Resposta" para confirmar em ${q.reference}.`,
    });
  });

  // 8. Closing & Prayer Slide
  slides.push({
    id: `sl-closing-${lesson.id}`,
    layout: 'closing',
    kicker: 'Conclusão & Compromisso Semanal',
    title: 'Aplicando a Palavra em Oração',
    body:
      lesson.conclusion ||
      lesson.practicalTruth,
    bullets: lesson.practicalApplications.slice(0, 3),
    scriptureRef: lesson.goldenTextRef,
    imageUrl: coverImg,
    speakerNotes:
      'Convide a classe a ficar de pé para a oração final e lembre todos da Leitura Diária da próxima lição.',
  });

  return slides;
}

export type SlideThemeId = 'classic' | 'midnight' | 'parchment' | 'cpad-blue';

interface PdfThemePalette {
  bg: [number, number, number];
  panel: [number, number, number];
  accent: [number, number, number];
  title: [number, number, number];
  body: [number, number, number];
  muted: [number, number, number];
}

const PDF_SLIDE_PALETTES: Record<SlideThemeId, PdfThemePalette> = {
  classic: {
    bg: [250, 248, 245],
    panel: [242, 237, 229],
    accent: [30, 58, 95],
    title: [28, 25, 23],
    body: [68, 64, 60],
    muted: [120, 113, 108],
  },
  midnight: {
    bg: [15, 20, 29],
    panel: [26, 33, 46],
    accent: [212, 163, 89],
    title: [248, 246, 240],
    body: [214, 211, 209],
    muted: [168, 162, 158],
  },
  parchment: {
    bg: [246, 238, 222],
    panel: [236, 224, 198],
    accent: [122, 62, 18],
    title: [43, 32, 20],
    body: [78, 60, 41],
    muted: [115, 92, 66],
  },
  'cpad-blue': {
    bg: [18, 38, 66],
    panel: [26, 53, 90],
    accent: [234, 184, 88],
    title: [255, 255, 255],
    body: [226, 232, 240],
    muted: [173, 192, 219],
  },
};

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    if (url.startsWith('data:image/')) return url;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('image-load-error'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    const maxW = 960;
    const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return null;
  }
}

export async function exportEbdSlidesToPdf(
  lesson: EbdLesson,
  slides: EbdSlide[],
  themeId: SlideThemeId
): Promise<void> {
  // 16:9 widescreen PDF (297mm x 167mm)
  const W = 297;
  const H = 167;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [W, H],
    compress: true,
  });

  const palette = PDF_SLIDE_PALETTES[themeId] ?? PDF_SLIDE_PALETTES.classic;

  // Preload unique slide images
  const imageCache = new Map<string, string | null>();
  for (const sl of slides) {
    if (sl.imageUrl && !imageCache.has(sl.imageUrl)) {
      imageCache.set(sl.imageUrl, await loadImageAsDataUrl(sl.imageUrl));
    }
  }

  slides.forEach((slide, idx) => {
    if (idx > 0) doc.addPage([W, H], 'landscape');

    // Background
    doc.setFillColor(...palette.bg);
    doc.rect(0, 0, W, H, 'F');

    // Top thin accent strip
    doc.setFillColor(...palette.accent);
    doc.rect(0, 0, W, 2.5, 'F');

    const imgData = slide.imageUrl ? imageCache.get(slide.imageUrl) : null;
    const hasSideImage = Boolean(imgData) && (slide.layout === 'cover' || slide.layout === 'split-image' || slide.layout === 'closing');

    const textX = 16;
    const textMaxW = hasSideImage ? 156 : W - 32;

    if (hasSideImage && imgData) {
      // Right 16:9-framed illustration panel
      doc.setFillColor(...palette.panel);
      doc.roundedRect(180, 16, 102, 126, 3, 3, 'F');
      try {
        doc.addImage(imgData, 'JPEG', 182, 18, 98, 122, undefined, 'FAST');
      } catch {
        // Skip image if jsPDF rejects format
      }
    }

    // Kicker
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...palette.accent);
    doc.text(slide.kicker, textX, 19);

    // Title
    doc.setFont('times', 'bold');
    doc.setFontSize(slide.layout === 'cover' ? 24 : 20);
    doc.setTextColor(...palette.title);
    const titleLines = doc.splitTextToSize(slide.title, textMaxW);
    doc.text(titleLines, textX, 31);
    let y = 31 + titleLines.length * (slide.layout === 'cover' ? 9.5 : 8) + 4;

    if (slide.subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(...palette.muted);
      const subLines = doc.splitTextToSize(slide.subtitle, textMaxW);
      doc.text(subLines, textX, y);
      y += subLines.length * 6 + 4;
    }

    if (slide.scriptureText) {
      doc.setFillColor(...palette.panel);
      const quoteLines = doc.splitTextToSize(`“${slide.scriptureText}”`, textMaxW - 10);
      const boxH = quoteLines.length * 6.5 + 14;
      doc.roundedRect(textX, y, textMaxW, boxH, 2.5, 2.5, 'F');
      doc.setFont('times', 'italic');
      doc.setFontSize(13.5);
      doc.setTextColor(...palette.title);
      doc.text(quoteLines, textX + 5, y + 8);
      if (slide.scriptureRef) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...palette.accent);
        doc.text(`— ${slide.scriptureRef}`, textX + 5, y + boxH - 4);
      }
      y += boxH + 6;
    }

    if (slide.quizQuestion) {
      doc.setFillColor(...palette.panel);
      const qLines = doc.splitTextToSize(`Pergunta: ${slide.quizQuestion}`, textMaxW - 10);
      const qH = qLines.length * 6.5 + 10;
      doc.roundedRect(textX, y, textMaxW, qH, 2.5, 2.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(...palette.title);
      doc.text(qLines, textX + 5, y + 8);
      y += qH + 6;

      if (slide.quizAnswer) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11.5);
        doc.setTextColor(...palette.body);
        const aLines = doc.splitTextToSize(
          `Gabarito (${slide.scriptureRef || 'Bíblia'}): ${slide.quizAnswer}`,
          textMaxW
        );
        doc.text(aLines, textX, y + 3);
        y += aLines.length * 5.8 + 4;
      }
    }

    if (slide.body && y < H - 24) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11.5);
      doc.setTextColor(...palette.body);
      const bodyLines = doc.splitTextToSize(slide.body, textMaxW);
      const maxBodyLines = Math.max(2, Math.floor((H - 28 - y) / 5.5));
      doc.text(bodyLines.slice(0, maxBodyLines), textX, y);
      y += Math.min(bodyLines.length, maxBodyLines) * 5.5 + 5;
    }

    if (slide.bullets && slide.bullets.length > 0 && y < H - 22) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.8);
      doc.setTextColor(...palette.body);
      for (const b of slide.bullets) {
        if (y > H - 20) break;
        const bLines = doc.splitTextToSize(`•  ${b}`, textMaxW - 2);
        doc.text(bLines.slice(0, 3), textX + 1, y);
        y += Math.min(bLines.length, 3) * 5.3 + 2.5;
      }
    }

    // Footer bar
    doc.setDrawColor(...palette.muted);
    doc.setLineWidth(0.2);
    doc.line(16, H - 12, W - 16, H - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...palette.muted);
    doc.text(
      `Púlpito & Palavra · EBD ${lesson.classLevel} · Lição ${lesson.lessonNumber} — ${lesson.title.slice(0, 62)}`,
      16,
      H - 6.5
    );
    doc.text(
      `Slide ${idx + 1} / ${slides.length}`,
      W - 16,
      H - 6.5,
      { align: 'right' }
    );
  });

  const slug = lesson.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 45);
  doc.save(`ebd-licao-${lesson.lessonNumber}-${slug || 'slides'}.pdf`);
}
