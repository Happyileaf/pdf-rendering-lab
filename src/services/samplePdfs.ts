/**
 * Sample PDF Generator
 * Generates standards-compliant valid PDF-1.4 binary ArrayBuffers in pure TypeScript.
 * Provides instant test files for visual compatibility testing without network dependencies.
 */

export interface SamplePdfDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  pageCount: number;
  generate: () => ArrayBuffer;
}

function buildPdfString(contentStream: string, pageBox = [0, 0, 595, 842]): ArrayBuffer {
  const encoder = new TextEncoder();
  const objects: string[] = [];

  // Object 1: Catalog
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');

  // Object 2: Pages tree
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj');

  // Object 3: Page definition
  objects.push(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [${pageBox.join(' ')}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj`
  );

  // Object 4: Font F1 (Helvetica-Bold)
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj');

  // Object 5: Font F2 (Courier)
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj');

  // Object 6: Content Stream
  const streamBytes = encoder.encode(contentStream);
  const streamObj = `6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${contentStream}\nendstream\nendobj`;
  objects.push(streamObj);

  // Assemble PDF with xref table
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const xrefOffsets: number[] = [0];

  for (let i = 0; i < objects.length; i++) {
    xrefOffsets.push(encoder.encode(pdf).length);
    pdf += objects[i] + '\n';
  }

  const startXref = encoder.encode(pdf).length;
  pdf += 'xref\n';
  pdf += `0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';

  for (let i = 1; i <= objects.length; i++) {
    const offset = xrefOffsets[i].toString().padStart(10, '0');
    pdf += `${offset} 00000 n \n`;
  }

  pdf += 'trailer\n';
  pdf += `<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += 'startxref\n';
  pdf += `${startXref}\n`;
  pdf += '%%EOF\n';

  return encoder.encode(pdf).buffer as ArrayBuffer;
}

export const SAMPLE_PDFS: SamplePdfDefinition[] = [
  {
    id: 'acid-test-vectors',
    name: '矢量图形与抗锯齿基准测试',
    category: '图形与渲染管线',
    description: '评测路径栅格化、细发丝边框、次像素曲线细分与多边形填充规则。',
    pageCount: 1,
    generate: () => {
      const stream = `
q
0.96 0.97 0.98 rg 0 0 595 842 re f
Q

% Header banner
q
0.06 0.09 0.16 rg 40 760 515 50 re f
1 1 1 rg
BT
/F1 18 Tf
56 780 Td
(PDF RENDERING COMPATIBILITY BENCHMARK) Tj
ET
Q

% Section 1: Geometric Antialiasing Matrix
q
0.2 0.25 0.35 RG
1 w
40 500 240 230 re S

0.1 0.1 0.1 rg
BT
/F1 12 Tf
55 705 Td
(1. Vector Subpixel Tessellation) Tj
ET

% Radiating rays from center
q
120 600 m
1 w
0.2 0.4 0.8 RG
${Array.from({ length: 16 }, (_, i) => {
  const angle = (i * Math.PI) / 8;
  const x = Math.round(120 + 65 * Math.cos(angle));
  const y = Math.round(600 + 65 * Math.sin(angle));
  return `120 600 m ${x} ${y} l S`;
}).join('\n')}
Q

% Curved Bezier test
q
0.8 0.2 0.3 RG
2 w
190 540 m
210 660 250 560 260 670 c S
Q
Q

% Section 2: Color Space & Opacity Blending
q
0.2 0.25 0.35 RG
1 w
315 500 240 230 re S

0.1 0.1 0.1 rg
BT
/F1 12 Tf
330 705 Td
(2. Color & Shape Fill Matrix) Tj
ET

% Overlapping primary shapes
0.85 0.2 0.2 rg 340 570 80 80 re f
0.2 0.5 0.85 rg 380 540 80 80 re f
0.9 0.7 0.1 rg 420 580 80 80 re f

% Nested concentric circles simulated by polygons
0.1 0.6 0.4 RG
1.5 w
390 580 60 60 re S
395 585 50 50 re S
400 590 40 40 re S
Q

% Section 3: Font Metrics & Kerning Baseline
q
0.2 0.25 0.35 RG
1 w
40 240 515 230 re S

0.1 0.1 0.1 rg
BT
/F1 13 Tf
55 445 Td
(3. Font Metrics, Kerning & Optical Alignment) Tj
ET

BT
/F2 11 Tf
55 410 Td
(Courier Fixed Pitch:  0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ) Tj
0 -22 Td
(Tabular Alignment:    $12,450.00  +14.2%  Latency: 18.4ms [OK]) Tj
0 -22 Td
(Glyph Delta Boundary: AV WA To Ta Ty Vo Yo We We. .. --- ===) Tj
ET

BT
/F1 10 Tf
55 330 Td
(The quick brown fox jumps over the lazy dog. 1234567890!@#$%^&*) Tj
0 -18 Td
(Small Caps and Subpixel Kerning Comparison Line [Target Scale 100%]) Tj
ET

% Fine hairline grid for scale calibration
0.7 0.7 0.7 RG
0.5 w
55 260 485 0.5 re f
55 280 485 0.5 re f
Q

% Footer
q
0.4 0.45 0.5 rg
BT
/F2 9 Tf
40 200 Td
(Engine Verification Hash: C7A4-9F81-22B0-LAB | Standard Geometry Frame) Tj
ET
Q
      `.trim();
      return buildPdfString(stream);
    },
  },
  {
    id: 'typography-cjk-test',
    name: '字体排版与文本度量矩阵',
    category: '文字与字体引擎',
    description: '评测字符包围盒边界、行距基线、文本矩阵变换及字体容错机制。',
    pageCount: 1,
    generate: () => {
      const stream = `
q
1 1 1 rg 0 0 595 842 re f
Q

% Decorative top border
q
0.1 0.15 0.25 rg 0 820 595 22 re f
0.25 0.5 0.95 rg 0 816 595 4 re f
Q

BT
/F1 22 Tf
0.1 0.15 0.2 rg
45 765 Td
(Typography & Font Matrix Stress Test) Tj
ET

BT
/F2 11 Tf
0.4 0.45 0.5 rg
45 745 Td
(Standardizing Type Metrics across Independent Rendering Runtimes) Tj
ET

% Paragraph 1
BT
/F1 11 Tf
0.15 0.2 0.25 rg
45 690 Td
(Cross-engine font consistency represents one of the most critical challenges in PDF) Tj
0 -16 Td
(rendering. Subtle differences in TrueType rasterization, hinting rules, font) Tj
0 -16 Td
(metrics tables, and glyph advance widths can cause line wrapping deviations) Tj
0 -16 Td
(and optical misalignment across different PDF.js revisions and WASM runtimes.) Tj
ET

% Boxed comparison table
q
0.85 0.88 0.92 rg 45 440 505 180 re f
0.7 0.75 0.8 RG 1 w 45 440 505 180 re S

% Table header
0.2 0.25 0.35 rg 45 590 505 30 re f
1 1 1 rg
BT
/F1 10 Tf
60 600 Td (ENGINE SPECIFICATION) Tj
160 0 Td (PARSER PIPELINE) Tj
140 0 Td (FONT SANITIZATION) Tj
ET

% Row 1
0.1 0.1 0.1 rg
BT
/F2 10 Tf
60 565 Td (PDF.js v4.x) Tj
160 0 Td (ESM / Streamed) Tj
140 0 Td (Strict OpenType (WOFF2)) Tj
ET

% Row 2
BT
/F2 10 Tf
60 535 Td (PDF.js v3.x) Tj
160 0 Td (UMD / Worker) Tj
140 0 Td (Permissive TTF Tables) Tj
ET

% Row 3
BT
/F2 10 Tf
60 505 Td (PDFium (C++)) Tj
160 0 Td (FreeType WASM) Tj
140 0 Td (Native HarfBuzz Shaper) Tj
ET

% Row 4
BT
/F2 10 Tf
60 475 Td (MuPDF) Tj
160 0 Td (Fitz Engine) Tj
140 0 Td (Direct Font Rasterizer) Tj
ET
Q

% High-density paragraph testing kerning
BT
/F1 9 Tf
0.2 0.25 0.3 rg
45 380 Td
(Kerning Pair Verification Matrix: [AW] [AV] [WA] [Te] [To] [Ty] [YA] [VA] [LT] [P.] [A,] [r-] [f?] ) Tj
0 -15 Td
(Ascender / Descender Alignment Limits: b d f h k l t g j p q y Q | ( ) [ ] { } / \\) Tj
ET

% Color swatch bars for gamma & color space test
q
0.9 0.1 0.1 rg 45 310 80 20 re f
0.1 0.8 0.2 rg 135 310 80 20 re f
0.1 0.4 0.9 rg 225 310 80 20 re f
0.9 0.8 0.1 rg 315 310 80 20 re f
0.6 0.1 0.8 rg 405 310 80 20 re f
Q
      `.trim();
      return buildPdfString(stream);
    },
  },
  {
    id: 'financial-ledger-test',
    name: '财务对账单与高密度表格',
    category: '复杂表格与商业排版',
    description: '测试精准单元格对齐线、等宽数字基线、单元格内边距与折叠边框。',
    pageCount: 1,
    generate: () => {
      const stream = `
q
1 1 1 rg 0 0 595 842 re f
Q

% Header
q
0.12 0.16 0.24 rg 40 750 515 45 re f
1 1 1 rg
BT
/F1 16 Tf
55 766 Td
(QUARTERLY REVENUE AUDIT REPORT - Q4) Tj
ET
Q

BT
/F2 9 Tf
0.4 0.45 0.5 rg
40 730 Td
(AUDIT ID: LAB-2026-X89 // CURRENCY: USD // GENERATED: BROWSER IN-MEMORY ENGINE) Tj
ET

% Grid Table
q
0.8 0.82 0.85 RG
1 w

% Table Frame
40 380 515 320 re S

% Table Header Row
0.93 0.95 0.98 rg 40 670 515 30 re f
0.15 0.2 0.3 rg
BT
/F1 10 Tf
55 680 Td (ITEM CODE) Tj
110 0 Td (DESCRIPTION) Tj
170 0 Td (UNITS) Tj
65 0 Td (UNIT COST) Tj
70 0 Td (TOTAL (USD)) Tj
ET

% Rows
${[
  ['SKU-0091', 'Render Pipeline Core v4', '1,420', '$450.00', '$639,000.00'],
  ['SKU-0092', 'WASM Native JIT Shaper', '890', '$780.00', '$694,200.00'],
  ['SKU-0093', 'CMap Glyph Cache Buffer', '4,200', '$125.00', '$525,000.00'],
  ['SKU-0094', 'Color Management Profile', '2,100', '$210.00', '$441,000.00'],
  ['SKU-0095', 'Differential Pixel Analyzer', '750', '$920.00', '$690,000.00'],
  ['SKU-0096', 'MessageChannel Transport', '3,400', '$85.00', '$289,000.00'],
  ['SKU-0097', 'Subpixel Tessellation Mesh', '1,150', '$540.00', '$621,000.00'],
]
  .map((row, idx) => {
    const y = 635 - idx * 34;
    return `
0.85 0.87 0.9 RG 0.5 w 40 ${y - 8} 515 0.5 re f
0.1 0.1 0.1 rg
BT
/F2 9.5 Tf
55 ${y} Td (${row[0]}) Tj
110 0 Td (${row[1]}) Tj
175 0 Td (${row[2]}) Tj
65 0 Td (${row[3]}) Tj
70 0 Td (${row[4]}) Tj
ET`;
  })
  .join('\n')}

% Total Row
0.9 0.93 0.97 rg 40 380 515 34 re f
0.1 0.15 0.25 rg
BT
/F1 11 Tf
55 393 Td (TOTAL AUDITED BALANCE) Tj
350 0 Td ($3,899,200.00) Tj
ET
Q

% Authorization Stamp simulated with rotated vector
q
0.8 0.15 0.15 RG
1.5 w
380 260 140 50 re S
0.8 0.15 0.15 rg
BT
/F1 11 Tf
395 288 Td (VERIFIED & AUDITED) Tj
/F2 8 Tf
400 273 Td (HASH: 8A99-OK-MATCH) Tj
ET
Q
      `.trim();
      return buildPdfString(stream);
    },
  },
];
