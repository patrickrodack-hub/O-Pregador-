import { jsPDF } from 'jspdf';
import {
  PrintableDocument,
  PrintableTable,
  PrintEngineConfig,
  PrintFontScale,
  PrintMarginScale,
  PrintPaperSize,
  PrintThemeId,
} from './printEngine';

type RgbTuple = [number, number, number];

interface PdfThemePalette {
  primary: RgbTuple;
  accent: RgbTuple;
  ink: RgbTuple;
  muted: RgbTuple;
  border: RgbTuple;
  surface: RgbTuple;
  tableHeaderBg: RgbTuple;
  tableHeaderText: RgbTuple;
  quoteBg: RgbTuple;
  stripeBg: RgbTuple;
}

const PDF_THEMES: Record<PrintThemeId, PdfThemePalette> = {
  institucional: {
    primary: [30, 58, 95],
    accent: [133, 77, 14],
    ink: [28, 25, 23],
    muted: [87, 83, 78],
    border: [204, 199, 194],
    surface: [247, 245, 240],
    tableHeaderBg: [30, 58, 95],
    tableHeaderText: [255, 255, 255],
    quoteBg: [244, 240, 232],
    stripeBg: [250, 248, 245],
  },
  economico: {
    primary: [17, 17, 17],
    accent: [40, 40, 40],
    ink: [0, 0, 0],
    muted: [75, 75, 75],
    border: [140, 140, 140],
    surface: [255, 255, 255],
    tableHeaderBg: [236, 236, 236],
    tableHeaderText: [0, 0, 0],
    quoteBg: [248, 248, 248],
    stripeBg: [255, 255, 255],
  },
  pulpito: {
    primary: [15, 23, 42],
    accent: [120, 53, 15],
    ink: [10, 10, 10],
    muted: [63, 63, 70],
    border: [161, 161, 170],
    surface: [248, 250, 252],
    tableHeaderBg: [15, 23, 42],
    tableHeaderText: [255, 255, 255],
    quoteBg: [254, 252, 232],
    stripeBg: [248, 250, 252],
  },
};

const PAPER_MM: Record<PrintPaperSize, [number, number]> = {
  A4: [210, 297],
  A5: [148, 210],
  Letter: [215.9, 279.4],
};

const MARGIN_MM: Record<PrintMarginScale, number> = {
  compact: 10,
  standard: 15,
  wide: 21,
};

interface PdfFontSpec {
  body: number;
  title: number;
  h2: number;
  meta: number;
  small: number;
  table: number;
}

const FONT_SPEC: Record<PrintFontScale, PdfFontSpec> = {
  sm: { body: 9, title: 16, h2: 11, meta: 7.5, small: 7, table: 8.2 },
  md: { body: 10, title: 18, h2: 12, meta: 8, small: 7.5, table: 8.8 },
  lg: { body: 11.5, title: 20, h2: 13.5, meta: 8.5, small: 8, table: 9.5 },
  xl: { body: 13, title: 22, h2: 15, meta: 9, small: 8.5, table: 10.2 },
};

const PT_TO_MM = 0.352778;

function lineHeightMm(pt: number, factor = 1.44): number {
  return pt * PT_TO_MM * factor;
}

/**
 * Normalizes rare Unicode glyphs into clean WinAnsi-safe text while preserving
 * all Portuguese accented letters, dashes, typographic quotes, and punctuation.
 */
function sanitizePdfText(raw: string): string {
  return (raw || '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/[\u2713\u2714]/g, '-')
    .replace(/\u2610/g, '[ ]')
    .replace(/\u2022/g, '-')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function buildPdfFilename(doc: PrintableDocument): string {
  const slug = doc.title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 52);
  return `${doc.code.toLowerCase()}-${slug || 'documento'}.pdf`;
}

export interface GeneratedPdfResult {
  blob: Blob;
  filename: string;
  pageCount: number;
}

/**
 * Generates a crisp, native vector PDF honoring the exact GIPP Print Engine settings:
 * paper format (A4/A5/Letter), orientation, margins, 1 or 2 columns, font scale,
 * ink theme, repeating institutional headers/footers with automatic page numbers,
 * and smart page breaks (zero orphan headings, repeating table headers, intact boxes).
 */
export function buildHighQualityPdf(
  doc: PrintableDocument,
  config: PrintEngineConfig
): { pdf: jsPDF; filename: string; pageCount: number } {
  const [baseW, baseH] = PAPER_MM[config.paperSize];
  const pageWidth = config.orientation === 'landscape' ? baseH : baseW;
  const pageHeight = config.orientation === 'landscape' ? baseW : baseH;
  const margin = MARGIN_MM[config.margins];
  const palette = PDF_THEMES[config.theme];
  const fonts = FONT_SPEC[config.fontSize];
  const bodyFactor = config.theme === 'pulpito' ? 1.56 : 1.44;
  const bodyLH = lineHeightMm(fonts.body, bodyFactor);

  const headerZoneH = config.showHeader ? 16.5 : 0;
  const footerZoneH = 10.5;
  const contentTop = margin + headerZoneH;
  const contentBottom = pageHeight - margin - footerZoneH;
  const printableWidth = pageWidth - margin * 2;

  const pdf = new jsPDF({
    orientation: config.orientation,
    unit: 'mm',
    format: [pageWidth, pageHeight],
    compress: true,
  });

  const institution = sanitizePdfText(config.institutionName.trim() || 'Púlpito & Palavra');
  const department = sanitizePdfText(config.departmentName.trim());
  const minister = sanitizePdfText(config.ministerName.trim());
  const location = sanitizePdfText(config.locationLabel.trim());

  pdf.setProperties({
    title: sanitizePdfText(`${doc.title} — ${institution}`),
    subject: sanitizePdfText(doc.kindLabel),
    author: minister || institution,
    creator: 'Púlpito & Palavra · Motor de Impressão Padrão GIPP',
  });

  const setTextColor = (rgb: RgbTuple) => pdf.setTextColor(rgb[0], rgb[1], rgb[2]);
  const setDrawColor = (rgb: RgbTuple) => pdf.setDrawColor(rgb[0], rgb[1], rgb[2]);
  const setFillColor = (rgb: RgbTuple) => pdf.setFillColor(rgb[0], rgb[1], rgb[2]);

  let cursorY = contentTop;

  const ensureFullWidthSpace = (neededMm: number) => {
    if (cursorY + neededMm > contentBottom && cursorY > contentTop + 2) {
      pdf.addPage();
      cursorY = contentTop;
    }
  };

  // ============================================================
  // 1. DOCUMENT TITLE BLOCK (PAGE 1, FULL WIDTH)
  // ============================================================
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(fonts.meta);
  setTextColor(palette.accent);
  const kindText = sanitizePdfText(doc.kindLabel);
  pdf.text(kindText, margin, cursorY + fonts.meta * PT_TO_MM);
  cursorY += lineHeightMm(fonts.meta, 1.35);

  pdf.setFont('times', 'bold');
  pdf.setFontSize(fonts.title);
  setTextColor(palette.ink);
  const titleLines = pdf.splitTextToSize(sanitizePdfText(doc.title), printableWidth) as string[];
  const titleLH = lineHeightMm(fonts.title, 1.18);
  for (const line of titleLines) {
    pdf.text(line, margin, cursorY + fonts.title * PT_TO_MM);
    cursorY += titleLH;
  }

  if (doc.subtitle) {
    cursorY += 0.8;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(fonts.meta);
    setTextColor(palette.muted);
    const subLines = pdf.splitTextToSize(sanitizePdfText(doc.subtitle), printableWidth) as string[];
    const subLH = lineHeightMm(fonts.meta, 1.35);
    for (const line of subLines) {
      pdf.text(line, margin, cursorY + fonts.meta * PT_TO_MM);
      cursorY += subLH;
    }
  }

  cursorY += 3.5;

  // ============================================================
  // 2. TECHNICAL METADATA GRID (FULL WIDTH, INTACT)
  // ============================================================
  if (config.showMetadataGrid && doc.metadata.length > 0) {
    const items = doc.metadata.slice(0, 4);
    const gridCols = printableWidth < 130 ? Math.min(2, items.length) : items.length;
    const cellW = printableWidth / gridCols;
    const rowsCount = Math.ceil(items.length / gridCols);

    for (let r = 0; r < rowsCount; r++) {
      const rowItems = items.slice(r * gridCols, (r + 1) * gridCols);
      let rowH = 10;

      const measured = rowItems.map((item) => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fonts.small);
        const labelLines = pdf.splitTextToSize(sanitizePdfText(item.label), cellW - 4.5) as string[];
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fonts.meta);
        const valLines = pdf.splitTextToSize(sanitizePdfText(item.value), cellW - 4.5) as string[];
        const h =
          3.4 +
          labelLines.length * lineHeightMm(fonts.small, 1.25) +
          valLines.length * lineHeightMm(fonts.meta, 1.3);
        if (h > rowH) rowH = h;
        return { labelLines, valLines };
      });

      ensureFullWidthSpace(rowH + 1);

      // Row surface & outer border
      if (config.theme !== 'economico') {
        setFillColor(palette.surface);
        pdf.rect(margin, cursorY, printableWidth, rowH, 'F');
      }
      setDrawColor(palette.border);
      pdf.setLineWidth(0.25);
      pdf.rect(margin, cursorY, printableWidth, rowH, 'S');

      measured.forEach((cell, idx) => {
        const cellX = margin + idx * cellW;
        if (idx > 0) {
          pdf.line(cellX, cursorY, cellX, cursorY + rowH);
        }
        let cy = cursorY + 2;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fonts.small);
        setTextColor(palette.muted);
        for (const l of cell.labelLines) {
          pdf.text(l, cellX + 2.2, cy + fonts.small * PT_TO_MM);
          cy += lineHeightMm(fonts.small, 1.25);
        }
        cy += 0.4;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fonts.meta);
        setTextColor(palette.ink);
        for (const v of cell.valLines) {
          pdf.text(v, cellX + 2.2, cy + fonts.meta * PT_TO_MM);
          cy += lineHeightMm(fonts.meta, 1.3);
        }
      });

      cursorY += rowH;
    }

    cursorY += 4;
  }

  // ============================================================
  // 3. KEY VERSE / GOLDEN TEXT QUOTE BLOCK (FULL WIDTH, INTACT)
  // ============================================================
  if (config.showKeyQuote && doc.keyQuote) {
    const quoteInnerW = printableWidth - 8;
    const quoteFontPt = fonts.body + 0.6;
    const quoteLH = lineHeightMm(quoteFontPt, 1.42);

    pdf.setFont('times', 'italic');
    pdf.setFontSize(quoteFontPt);
    const qLines = pdf.splitTextToSize(
      `"${sanitizePdfText(doc.keyQuote.text)}"`,
      quoteInnerW
    ) as string[];

    const qLabelLH = lineHeightMm(fonts.small, 1.3);
    const qRefLH = lineHeightMm(fonts.meta, 1.3);
    const boxH = 5.2 + qLabelLH + qLines.length * quoteLH + qRefLH + 1;

    ensureFullWidthSpace(boxH + 2);

    setFillColor(palette.quoteBg);
    pdf.rect(margin, cursorY, printableWidth, boxH, 'F');
    setDrawColor(palette.border);
    pdf.setLineWidth(0.3);
    pdf.line(margin, cursorY, margin + printableWidth, cursorY);
    pdf.line(margin, cursorY + boxH, margin + printableWidth, cursorY + boxH);

    let qy = cursorY + 2.6;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(fonts.small);
    setTextColor(palette.accent);
    pdf.text(sanitizePdfText(doc.keyQuote.label), margin + 4, qy + fonts.small * PT_TO_MM);
    qy += qLabelLH + 0.4;

    pdf.setFont('times', 'italic');
    pdf.setFontSize(quoteFontPt);
    setTextColor(palette.ink);
    for (const line of qLines) {
      pdf.text(line, margin + 4, qy + quoteFontPt * PT_TO_MM);
      qy += quoteLH;
    }

    qy += 0.6;
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(fonts.meta);
    setTextColor(palette.muted);
    pdf.text(sanitizePdfText(doc.keyQuote.reference), margin + 4, qy + fonts.meta * PT_TO_MM);

    cursorY += boxH + 5;
  }

  // ============================================================
  // 4. SECTIONS FLOW (SUPPORTS TRUE 1-COLUMN & 2-COLUMN PAGINATION)
  // ============================================================
  const isTwoCol = config.columns === 2;
  const colGap = 7;
  const colWidth = isTwoCol ? (printableWidth - colGap) / 2 : printableWidth;

  let colIndex: 0 | 1 = 0;
  let colTopY = cursorY;
  let colBottoms: [number, number] = [cursorY, cursorY];
  const dividerDrawnOnPage = new Set<number>();

  const colX = () => (colIndex === 0 ? margin : margin + colWidth + colGap);

  const drawColumnDividerIfNeeded = () => {
    if (!isTwoCol) return;
    const currentPage = pdf.getNumberOfPages();
    if (dividerDrawnOnPage.has(currentPage)) return;
    dividerDrawnOnPage.add(currentPage);
    const divX = margin + colWidth + colGap / 2;
    const bottomY = Math.max(colBottoms[0], colBottoms[1], colTopY + 10);
    setDrawColor(palette.border);
    pdf.setLineWidth(0.2);
    pdf.line(divX, colTopY, divX, Math.min(bottomY, contentBottom));
  };

  const advanceColumnOrPage = () => {
    colBottoms[colIndex] = Math.max(colBottoms[colIndex], cursorY);
    if (isTwoCol && colIndex === 0) {
      colIndex = 1;
      cursorY = colTopY;
      return;
    }
    if (isTwoCol) {
      drawColumnDividerIfNeeded();
    }
    pdf.addPage();
    colIndex = 0;
    colTopY = contentTop;
    cursorY = contentTop;
    colBottoms = [contentTop, contentTop];
  };

  const ensureColumnSpace = (neededMm: number) => {
    if (cursorY + neededMm > contentBottom && cursorY > colTopY + 1) {
      advanceColumnOrPage();
    }
  };

  const h2LH = lineHeightMm(fonts.h2, 1.24);
  const metaLH = lineHeightMm(fonts.meta, 1.35);

  for (const sec of doc.sections) {
    const cleanHeading = sanitizePdfText(sec.heading);
    const indexStr = sec.indexLabel ? sanitizePdfText(sec.indexLabel) : '';
    const metaRightStr = sec.metaRight ? sanitizePdfText(sec.metaRight) : '';

    const indexW = indexStr ? 9.5 : 0;
    const rightReserve = metaRightStr ? 16 : 0;
    const headingAvailW = Math.max(25, colWidth - indexW - rightReserve);

    pdf.setFont('times', 'bold');
    pdf.setFontSize(fonts.h2);
    const headingLines = pdf.splitTextToSize(cleanHeading, headingAvailW) as string[];
    const headingBlockH = headingLines.length * h2LH + 2.6;

    // Keep-with-next: measure minimum first body piece so headings NEVER orphan!
    let firstPieceMinH = 0;
    if (sec.paragraphs.length > 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fonts.body);
      const p0Lines = pdf.splitTextToSize(sanitizePdfText(sec.paragraphs[0]), colWidth) as string[];
      firstPieceMinH = Math.min(2, p0Lines.length) * bodyLH + 1.5;
    } else if (sec.bullets && sec.bullets.length > 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fonts.body);
      const b0Lines = pdf.splitTextToSize(sanitizePdfText(sec.bullets[0]), colWidth - 5) as string[];
      firstPieceMinH = Math.min(2, b0Lines.length) * bodyLH + 1.5;
    }

    ensureColumnSpace(headingBlockH + firstPieceMinH);

    // Draw section heading row
    const sx = colX();
    if (indexStr) {
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(fonts.meta);
      setTextColor(palette.primary);
      pdf.text(indexStr, sx, cursorY + fonts.h2 * PT_TO_MM);
    }

    pdf.setFont('times', 'bold');
    pdf.setFontSize(fonts.h2);
    setTextColor(palette.primary);
    headingLines.forEach((hl, i) => {
      pdf.text(hl, sx + indexW, cursorY + fonts.h2 * PT_TO_MM + i * h2LH);
    });

    if (metaRightStr) {
      pdf.setFont('courier', 'normal');
      pdf.setFontSize(fonts.small);
      setTextColor(palette.muted);
      pdf.text(metaRightStr, sx + colWidth, cursorY + fonts.h2 * PT_TO_MM, { align: 'right' });
    }

    cursorY += headingLines.length * h2LH + 1;
    setDrawColor(palette.border);
    pdf.setLineWidth(0.25);
    pdf.line(sx, cursorY, sx + colWidth, cursorY);
    cursorY += 2.2;

    // Draw paragraphs with smart line pagination
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(fonts.body);
    setTextColor(palette.ink);

    for (const rawP of sec.paragraphs) {
      const pLines = pdf.splitTextToSize(sanitizePdfText(rawP), colWidth) as string[];
      // Avoid leaving a single orphan line before break if 2+ lines exist
      if (pLines.length >= 2 && cursorY + bodyLH * 2 > contentBottom && cursorY > colTopY + 1) {
        advanceColumnOrPage();
      }

      for (let li = 0; li < pLines.length; li++) {
        ensureColumnSpace(bodyLH);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fonts.body);
        setTextColor(palette.ink);
        pdf.text(pLines[li], colX(), cursorY + fonts.body * PT_TO_MM);
        cursorY += bodyLH;
      }
      cursorY += 1.6;
    }

    // Draw bullets
    if (sec.bullets && sec.bullets.length > 0) {
      const bulletIndent = 4.5;
      for (const rawB of sec.bullets) {
        const bLines = pdf.splitTextToSize(sanitizePdfText(rawB), colWidth - bulletIndent) as string[];
        const bHeight = bLines.length * bodyLH;
        if (bHeight <= (contentBottom - contentTop) * 0.4) {
          ensureColumnSpace(bHeight + 1);
        } else {
          ensureColumnSpace(bodyLH * 2);
        }

        const bx = colX();
        setFillColor(palette.primary);
        pdf.circle(bx + 1.5, cursorY + fonts.body * PT_TO_MM * 0.65, 0.55, 'F');

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fonts.body);
        setTextColor(palette.ink);
        for (let li = 0; li < bLines.length; li++) {
          if (li > 0 && cursorY + bodyLH > contentBottom) {
            advanceColumnOrPage();
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(fonts.body);
            setTextColor(palette.ink);
          }
          pdf.text(bLines[li], colX() + bulletIndent, cursorY + fonts.body * PT_TO_MM);
          cursorY += bodyLH;
        }
        cursorY += 1.1;
      }
    }

    // Draw section inline references
    if (config.showReferences && sec.references && sec.references.length > 0) {
      const refText = `Referências: ${sanitizePdfText(sec.references.join(' · '))}`;
      pdf.setFont('helvetica', 'italic');
      pdf.setFontSize(fonts.meta);
      const rLines = pdf.splitTextToSize(refText, colWidth) as string[];
      ensureColumnSpace(rLines.length * metaLH + 1);
      setTextColor(palette.muted);
      for (const rl of rLines) {
        pdf.text(rl, colX(), cursorY + fonts.meta * PT_TO_MM);
        cursorY += metaLH;
      }
    }

    cursorY += 3.8;
    colBottoms[colIndex] = Math.max(colBottoms[colIndex], cursorY);
  }

  // Exit 2-column region cleanly before full-width trailing blocks
  if (isTwoCol) {
    colBottoms[colIndex] = Math.max(colBottoms[colIndex], cursorY);
    if (colBottoms[1] > colTopY) {
      drawColumnDividerIfNeeded();
    }
    cursorY = Math.max(colBottoms[0], colBottoms[1]) + 2.5;
  }

  // ============================================================
  // 5. TABLES (FULL WIDTH, REPEATING TABLE HEADER ON PAGE BREAK!)
  // ============================================================
  const drawTable = (tbl: PrintableTable) => {
    const colCount = Math.max(1, tbl.columns.length);
    let colWidths: number[];
    if (colCount === 2) {
      colWidths = [printableWidth * 0.28, printableWidth * 0.72];
    } else if (colCount === 3) {
      const firstHeader = tbl.columns[0].toLowerCase();
      if (firstHeader.includes('etapa') || firstHeader.includes('dia')) {
        colWidths = [printableWidth * 0.14, printableWidth * 0.28, printableWidth * 0.58];
      } else {
        colWidths = [printableWidth * 0.34, printableWidth * 0.44, printableWidth * 0.22];
      }
    } else {
      colWidths = Array.from({ length: colCount }, () => printableWidth / colCount);
    }

    const tblLH = lineHeightMm(fonts.table, 1.35);
    const padX = 2.2;
    const padY = 1.8;

    const measureRow = (cells: string[], bold: boolean) => {
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.setFontSize(fonts.table);
      let maxLines = 1;
      const wrapped = cells.map((cell, idx) => {
        const w = Math.max(12, colWidths[idx] - padX * 2);
        const lines = pdf.splitTextToSize(sanitizePdfText(cell), w) as string[];
        if (lines.length > maxLines) maxLines = lines.length;
        return lines;
      });
      return { wrapped, height: maxLines * tblLH + padY * 2 };
    };

    const headerMeasure = measureRow(tbl.columns, true);
    const firstRowMeasure = tbl.rows.length > 0 ? measureRow(tbl.rows[0], false) : { wrapped: [], height: 0 };

    // Keep table title + header + first data row together!
    const titleH = lineHeightMm(fonts.h2 - 1, 1.3) + 1.5;
    ensureFullWidthSpace(titleH + headerMeasure.height + firstRowMeasure.height + 2);

    // Table title
    pdf.setFont('times', 'bold');
    pdf.setFontSize(fonts.h2 - 1);
    setTextColor(palette.primary);
    pdf.text(sanitizePdfText(tbl.title), margin, cursorY + (fonts.h2 - 1) * PT_TO_MM);
    cursorY += titleH;

    const drawHeaderRow = () => {
      setFillColor(palette.tableHeaderBg);
      pdf.rect(margin, cursorY, printableWidth, headerMeasure.height, 'F');
      setDrawColor(palette.border);
      pdf.setLineWidth(0.25);
      pdf.rect(margin, cursorY, printableWidth, headerMeasure.height, 'S');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fonts.table);
      setTextColor(palette.tableHeaderText);

      let cx = margin;
      headerMeasure.wrapped.forEach((lines, idx) => {
        if (idx > 0) {
          pdf.line(cx, cursorY, cx, cursorY + headerMeasure.height);
        }
        lines.forEach((l, li) => {
          pdf.text(l, cx + padX, cursorY + padY + fonts.table * PT_TO_MM + li * tblLH);
        });
        cx += colWidths[idx];
      });
      cursorY += headerMeasure.height;
    };

    drawHeaderRow();

    tbl.rows.forEach((row, rIdx) => {
      const m = measureRow(row, false);
      if (cursorY + m.height > contentBottom) {
        pdf.addPage();
        cursorY = contentTop;
        drawHeaderRow();
      }

      if (rIdx % 2 === 1 && config.theme !== 'economico') {
        setFillColor(palette.stripeBg);
        pdf.rect(margin, cursorY, printableWidth, m.height, 'F');
      }

      setDrawColor(palette.border);
      pdf.setLineWidth(0.22);
      pdf.rect(margin, cursorY, printableWidth, m.height, 'S');

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fonts.table);
      setTextColor(palette.ink);

      let cx = margin;
      m.wrapped.forEach((lines, idx) => {
        if (idx > 0) {
          pdf.line(cx, cursorY, cx, cursorY + m.height);
        }
        lines.forEach((l, li) => {
          pdf.text(l, cx + padX, cursorY + padY + fonts.table * PT_TO_MM + li * tblLH);
        });
        cx += colWidths[idx];
      });
      cursorY += m.height;
    });

    cursorY += 5;
  };

  if (config.showTables && doc.tables && doc.tables.length > 0) {
    for (const tbl of doc.tables) {
      drawTable(tbl);
    }
  }

  // ============================================================
  // 6. CONSOLIDATED BIBLICAL REFERENCES BOX (FULL WIDTH, INTACT)
  // ============================================================
  if (config.showReferences && doc.references && doc.references.length > 0) {
    const innerW = printableWidth - 7;
    const refsJoined = sanitizePdfText(doc.references.join(' · '));
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(fonts.meta);
    const refLines = pdf.splitTextToSize(refsJoined, innerW) as string[];
    const boxH = 5.5 + lineHeightMm(fonts.small, 1.3) + refLines.length * lineHeightMm(fonts.meta, 1.45);

    ensureFullWidthSpace(boxH + 2);

    if (config.theme !== 'economico') {
      setFillColor(palette.surface);
      pdf.rect(margin, cursorY, printableWidth, boxH, 'F');
    }
    setDrawColor(palette.border);
    pdf.setLineWidth(0.25);
    pdf.rect(margin, cursorY, printableWidth, boxH, 'S');

    let by = cursorY + 2.5;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(fonts.small);
    setTextColor(palette.primary);
    pdf.text('Referências Bíblicas Consolidadas', margin + 3.5, by + fonts.small * PT_TO_MM);
    by += lineHeightMm(fonts.small, 1.3) + 0.5;

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(fonts.meta);
    setTextColor(palette.ink);
    for (const rl of refLines) {
      pdf.text(rl, margin + 3.5, by + fonts.meta * PT_TO_MM);
      by += lineHeightMm(fonts.meta, 1.45);
    }

    cursorY += boxH + 4;
  }

  // ============================================================
  // 7. SUPPORT NOTES / EXPOSITORY COMMENTARY (FULL WIDTH, INTACT)
  // ============================================================
  if (config.showSupportNotes && doc.supportNotes && doc.supportNotes.length > 0) {
    const innerW = printableWidth - 7;
    for (const note of doc.supportNotes) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fonts.body - 0.5);
      const noteLH = lineHeightMm(fonts.body - 0.5, bodyFactor);
      const nLines = pdf.splitTextToSize(sanitizePdfText(note.text), innerW) as string[];
      const boxH = 5.5 + lineHeightMm(fonts.small, 1.3) + nLines.length * noteLH;

      if (boxH < contentBottom - contentTop - 4) {
        ensureFullWidthSpace(boxH + 2);
      } else {
        ensureFullWidthSpace(24);
      }

      if (config.theme !== 'economico') {
        setFillColor(palette.surface);
        pdf.rect(margin, cursorY, printableWidth, Math.min(boxH, contentBottom - cursorY), 'F');
      }
      setDrawColor(palette.border);
      pdf.setLineWidth(0.25);
      pdf.rect(margin, cursorY, printableWidth, Math.min(boxH, contentBottom - cursorY), 'S');

      let ny = cursorY + 2.5;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fonts.small);
      setTextColor(palette.primary);
      pdf.text(sanitizePdfText(note.label), margin + 3.5, ny + fonts.small * PT_TO_MM);
      ny += lineHeightMm(fonts.small, 1.3) + 0.5;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fonts.body - 0.5);
      setTextColor(palette.ink);
      for (const nl of nLines) {
        if (ny + noteLH > contentBottom - 2) {
          pdf.addPage();
          ny = contentTop + 2;
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(fonts.body - 0.5);
          setTextColor(palette.ink);
        }
        pdf.text(nl, margin + 3.5, ny + (fonts.body - 0.5) * PT_TO_MM);
        ny += noteLH;
      }

      cursorY = ny + 4.5;
    }
  }

  // ============================================================
  // 8. RULED NOTES AREA (FULL WIDTH, INTACT)
  // ============================================================
  if (config.showRuledNotesArea) {
    const linesCount = 6;
    const lineSpacing = 6.5;
    const notesBoxH = 8 + linesCount * lineSpacing;
    ensureFullWidthSpace(notesBoxH + 2);

    setDrawColor(palette.border);
    pdf.setLineWidth(0.25);
    pdf.rect(margin, cursorY, printableWidth, notesBoxH, 'S');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(fonts.small);
    setTextColor(palette.primary);
    pdf.text('Anotações do Ministro / Participante', margin + 3.5, cursorY + 4.5);

    for (let i = 1; i <= linesCount; i++) {
      const ly = cursorY + 5.5 + i * lineSpacing;
      setDrawColor(palette.border);
      pdf.setLineWidth(0.18);
      pdf.line(margin + 3.5, ly, margin + printableWidth - 3.5, ly);
    }

    cursorY += notesBoxH + 5;
  }

  // ============================================================
  // 9. SIGNATURE BLOCK (FULL WIDTH, NEVER SPLIT)
  // ============================================================
  if (config.showSignatureBlock) {
    const sigBlockH = 22;
    ensureFullWidthSpace(sigBlockH + 2);

    const gap = 16;
    const slotW = (printableWidth - gap) / 2;
    const lineY = cursorY + 13;

    setDrawColor(palette.ink);
    pdf.setLineWidth(0.3);
    pdf.line(margin, lineY, margin + slotW, lineY);
    pdf.line(margin + slotW + gap, lineY, margin + printableWidth, lineY);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(fonts.small);
    setTextColor(palette.muted);
    pdf.text(
      minister || 'Ministro / Pregador Responsável',
      margin + slotW / 2,
      lineY + 4,
      { align: 'center' }
    );
    pdf.text(
      department || 'Coordenação Ministerial',
      margin + slotW + gap + slotW / 2,
      lineY + 4,
      { align: 'center' }
    );

    cursorY += sigBlockH;
  }

  // ============================================================
  // 10. FINAL PASS: REPEATING GIPP HEADER & FOOTER ON ALL PAGES
  // ============================================================
  const totalPages = pdf.getNumberOfPages();
  const headerSubline = [department, location].filter(Boolean).join(' · ');
  const footerLeftText = sanitizePdfText(
    [config.footerMotto.trim() || 'Púlpito & Palavra', doc.bibliographicFooter || '']
      .filter(Boolean)
      .join(' · ')
  );

  for (let p = 1; p <= totalPages; p++) {
    pdf.setPage(p);

    // Repeating Institutional Header
    if (config.showHeader) {
      const topY = margin;
      pdf.setFont('times', 'bold');
      pdf.setFontSize(12);
      setTextColor(palette.primary);
      pdf.text(institution, margin, topY + 4.2);

      if (headerSubline) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.5);
        setTextColor(palette.muted);
        pdf.text(headerSubline, margin, topY + 8.3);
      }

      // Right institutional metadata
      const rightX = pageWidth - margin;
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(7.8);
      setTextColor(palette.primary);
      pdf.text(sanitizePdfText(doc.code), rightX, topY + 3.8, { align: 'right' });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.2);
      setTextColor(palette.muted);
      pdf.text(`Emitido em ${sanitizePdfText(doc.issuedAt)}`, rightX, topY + 7.4, {
        align: 'right',
      });

      if (minister) {
        pdf.text(`Resp.: ${minister}`, rightX, topY + 10.6, { align: 'right' });
      }

      // Crisp GIPP bottom header divider
      setDrawColor(palette.primary);
      pdf.setLineWidth(0.55);
      pdf.line(margin, topY + 12.6, pageWidth - margin, topY + 12.6);
    }

    // Repeating Institutional Footer + Automatic Page Numbers
    const footerLineY = pageHeight - margin - 6.8;
    setDrawColor(palette.border);
    pdf.setLineWidth(0.25);
    pdf.line(margin, footerLineY, pageWidth - margin, footerLineY);

    const footerTextY = footerLineY + 4.2;
    const rightReserveW = config.showPageNumbers ? 32 : 28;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.2);
    setTextColor(palette.muted);
    const trimmedFooter =
      pdf.splitTextToSize(footerLeftText, Math.max(40, printableWidth - rightReserveW))[0] ||
      footerLeftText;
    pdf.text(trimmedFooter, margin, footerTextY);

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.4);
    setTextColor(palette.muted);
    const rightFooterLabel = config.showPageNumbers
      ? `Página ${p} de ${totalPages}`
      : sanitizePdfText(doc.code);
    pdf.text(rightFooterLabel, pageWidth - margin, footerTextY, { align: 'right' });
  }

  return {
    pdf,
    filename: buildPdfFilename(doc),
    pageCount: totalPages,
  };
}

export function generateHighQualityPdfBlob(
  doc: PrintableDocument,
  config: PrintEngineConfig
): GeneratedPdfResult {
  const { pdf, filename, pageCount } = buildHighQualityPdf(doc, config);
  const blob = pdf.output('blob');
  return { blob, filename, pageCount };
}

export function downloadHighQualityPdf(
  doc: PrintableDocument,
  config: PrintEngineConfig
): { filename: string; pageCount: number } {
  const { pdf, filename, pageCount } = buildHighQualityPdf(doc, config);
  pdf.save(filename);
  return { filename, pageCount };
}
