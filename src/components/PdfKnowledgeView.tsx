/**
 * PdfKnowledgeView: Technical Documentation Hub for PDF Technology.
 * Strictly separates pure PDF technical specifications & engine architecture (Sections 1-4)
 * from the platform's own sandbox architecture & evaluation workflow guide (Section 5).
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Layers,
  Cpu,
  CheckCircle2,
  Minus,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  BookOpen,
} from 'lucide-react';
import { SUPPORTED_ENGINES } from '../services/engineRegistry';
import { SAMPLE_PDFS, SamplePdfDefinition } from '../services/samplePdfs';

export type DocPageId =
  | 'overview'
  | 'object-model'
  | 'file-anatomy'
  | 'streams-operators'
  | 'rendering-pipeline'
  | 'engine-matrix'
  | 'fonts-cmap'
  | 'graphics-color'
  | 'interactive-security'
  | 'official-standards'
  | 'diagnostics'
  | 'lab-guide';

interface DocNavItem {
  id: DocPageId;
  groupLabel: string;
  title: string;
  shortTitle: string;
  standardRef: string;
  summary: string;
  keywords: string;
}

interface DocNavGroup {
  id: string;
  label: string;
  items: DocNavItem[];
}

interface PdfObjectTypeRow {
  typeName: string;
  syntaxExample: string;
  purpose: string;
  engineNote: string;
}

interface PageBoxRow {
  boxName: string;
  standardRef: string;
  meaning: string;
  renderingRule: string;
}

interface PdfStructureSegment {
  id: string;
  label: string;
  byteRole: string;
  standardRef: string;
  summary: string;
  example: string;
  compatibilityNote: string;
}

interface StreamFilterRow {
  filter: string;
  algorithm: string;
  typicalUse: string;
  compatibilityNote: string;
}

interface OperatorGroupRow {
  category: string;
  operators: string;
  semantics: string;
}

interface PipelineStep {
  step: string;
  title: string;
  standardRef: string;
  detail: string;
}

interface IndustryEngineRow {
  id: string;
  name: string;
  vendor: string;
  languageAndRuntime: string;
  description: string;
  capabilities: {
    textLayer: boolean;
    annotationLayer: boolean;
    cmykSupport: boolean;
    webAssembly: boolean;
    customDpr: boolean;
    hardwareAcceleration: boolean;
  };
}

interface FontTypeRow {
  fontType: string;
  standardRef: string;
  structure: string;
  renderingNote: string;
}

interface EngineSubsystemRow {
  subsystem: string;
  pdfjsV4: string;
  pdfjsV3: string;
  pdfium: string;
  mupdf: string;
}

interface OfficialStandardRow {
  code: string;
  officialId: string;
  publisherAndYear: string;
  scope: string;
  renderingNote: string;
}

interface TroubleshootingRow {
  symptom: string;
  standardRef: string;
  rootCause: string;
  engineBehavior: string;
  resolution: string;
}

const DOC_GROUPS: DocNavGroup[] = [
  {
    id: 'foundations',
    label: '一、概览与基础模型',
    items: [
      {
        id: 'overview',
        groupLabel: '概览与基础模型',
        title: 'PDF 技术概览与核心设计哲学',
        shortTitle: 'PDF 技术概览',
        standardRef: 'ISO 32000-1 / 32000-2 · Portable Document Format',
        summary:
          '从 PostScript 演进到国际标准 ISO 32000 的设计背景、四大架构原则（页面独立性、资源自包含、设备无关坐标、增量扩展）及完整知识脉络。',
        keywords: 'overview 概览 postscript pdf 设计原则 页面独立 目录',
      },
      {
        id: 'object-model',
        groupLabel: '概览与基础模型',
        title: '基础对象模型、逻辑树与五大页面框',
        shortTitle: '对象模型与页面框',
        standardRef: 'ISO 32000-2 §7.3 / §7.7 / §14.11.2',
        summary:
          '详解构成所有 PDF 文档的 8 种基本数据类型与间接引用（n 0 R），剖析 Catalog 到 Page 的逻辑结构树，以及 MediaBox / CropBox 等五大边界框体系。',
        keywords: 'object dictionary stream array catalog pages mediabox cropbox bleedbox trimbox',
      },
      {
        id: 'file-anatomy',
        groupLabel: '概览与基础模型',
        title: '四段式物理结构、线性化与增量更新',
        shortTitle: '物理结构剖析',
        standardRef: 'ISO 32000-2 §7.5 / Annex F (Linearized PDF)',
        summary:
          '剖析 PDF 二进制字节流的 Header、Body、Xref 与 Trailer 四大物理区块，并解释 PDF 1.5 对象流、Web 线性化懒加载与增量更新机制。',
        keywords: 'header body xref trailer startxref eof objstm 增量更新 线性化',
      },
    ],
  },
  {
    id: 'rendering',
    label: '二、内容流与渲染引擎',
    items: [
      {
        id: 'streams-operators',
        groupLabel: '内容流与渲染引擎',
        title: '内容流、压缩过滤器与绘制指令集',
        shortTitle: '内容流与绘制指令',
        standardRef: 'ISO 32000-2 §7.4 / §7.8 / §8 / §9',
        summary:
          '揭秘页面内容流如何通过逆波兰操作符（q/Q/cm/BT/ET/Tf/Tj/m/l/f/Do）完成页面绘制，以及 Flate/DCT/JPX/JBIG2 等数据流解压过滤与 XObject 复用。',
        keywords: 'stream filter flatedecode dctdecode jpx jbig2 ccitt xobject smask 操作符 指令',
      },
      {
        id: 'rendering-pipeline',
        groupLabel: '内容流与渲染引擎',
        title: 'PDF 渲染管线与并发解码原理',
        shortTitle: '渲染管线原理',
        standardRef: 'ISO 32000-2 §7.4–§11 · Canvas 2D / WASM',
        summary:
          '追踪二进制字节流从解压、对象树索引、字形映射、指令流状态机执行到最终像素光栅化的五步通用管线，以及多线程 Worker 解码机制。',
        keywords: 'pipeline 管线 worker blob esm wasm 光栅化 解码',
      },
      {
        id: 'engine-matrix',
        groupLabel: '内容流与渲染引擎',
        title: '主流 PDF 渲染引擎特性矩阵',
        shortTitle: '引擎特性矩阵',
        standardRef: 'PDF.js · PDFium · MuPDF 架构对比',
        summary:
          '横向对比业界三大主流开源 PDF 渲染引擎（PDF.js、PDFium、MuPDF）在线程模型、字体解码、矢量光栅化、色彩处理及 ISO 标准覆盖上的技术差异。',
        keywords: 'matrix 矩阵 引擎 pdfjs pdfium mupdf wasm dpr cmyk worker path2d',
      },
    ],
  },
  {
    id: 'typography-standards',
    label: '三、排版、图形与标准生态',
    items: [
      {
        id: 'fonts-cmap',
        groupLabel: '排版、图形与标准生态',
        title: 'PDF 字体系统全貌、Hinting 与 CMap 编码',
        shortTitle: '字体与 CMap 编码',
        standardRef: 'ISO 32000-2 §9.6–§9.10 · ISO/IEC 14496-22 · Adobe TN #5014',
        summary:
          '涵盖 Standard 14、Type 1、TrueType、Type 3 与 Type 0 (CIDFont) 五大字体架构、字体子集化策略，以及 Hinting 位移成因和 CJK CMap/ToUnicode 映射原理。',
        keywords: 'font type0 type1 type3 truetype cff subset hinting cmap tounicode cjk 中文 乱码',
      },
      {
        id: 'graphics-color',
        groupLabel: '排版、图形与标准生态',
        title: '坐标系、矢量路径、色彩空间与透明度',
        shortTitle: '矢量、色彩与透明组',
        standardRef: 'ISO 32000-2 §8.3 / §8.5 / §8.6 / §11 · ISO 15076-1',
        summary:
          '阐述左下角用户空间与 CTM 变换矩阵、非零/奇偶填充与 0pt 发丝线宽抗锯齿对齐、DeviceCMYK/ICCBased 到 sRGB 色域映射，以及 ExtGState 透明组。',
        keywords: 'ctm 坐标 path2d hairline 细线 抗锯齿 cmyk srgb icc 透明度 印章 发黑',
      },
      {
        id: 'interactive-security',
        groupLabel: '排版、图形与标准生态',
        title: '批注、交互表单、无障碍与数字签章',
        shortTitle: '表单、安全与签章',
        standardRef: 'ISO 32000-2 §7.6 / §12.5 / §12.7 / §12.8 / §14.7',
        summary:
          '解析独立于正文内容流的 /Annots 批注层、AcroForm 与已废弃 XFA 表单差异、Tagged PDF 语义树，以及 RC4/AES-256 加密权限与 PAdES 数字签名防篡改原理。',
        keywords: 'annots 批注 acroform xfa 表单 structtree 无障碍 加密 rc4 aes256 数字签名 byterange pades',
      },
      {
        id: 'official-standards',
        groupLabel: '排版、图形与标准生态',
        title: 'PDF 版本演进史与 ISO 衍生规范体系',
        shortTitle: 'ISO 官方标准体系',
        standardRef: 'ISO 32000 · ISO 19005 · ISO 15930 · ISO 14289',
        summary:
          '梳理从 PDF 1.0 到 ISO 32000-2 (PDF 2.0) 的演进里程碑，以及面向电子归档（PDF/A）、商业印刷（PDF/X）、无障碍（PDF/UA）和工程制图（PDF/E）的标准族。',
        keywords: 'pdf 1.4 1.7 2.0 pdf/a pdf/x pdf/ua pdf/e pdf/vt iso 19005 15930 14289',
      },
    ],
  },
  {
    id: 'diagnostics-group',
    label: '四、渲染兼容性排障',
    items: [
      {
        id: 'diagnostics',
        groupLabel: '渲染兼容性排障',
        title: '常见 PDF 渲染兼容性故障排查表',
        shortTitle: '兼容性故障排查',
        standardRef: 'ISO 32000 常见异常归因对照',
        summary:
          '针对中文方框乱码、表格细线粗细不均、印章水印发黑、跨版本换行偏移、XFA 表单空白、扫描件异常及加载卡顿等工程问题的成因分析与修复方案。',
        keywords: '故障 排查 乱码 方框 表格 细线 发黑 换行 xfa jbig2 卡顿 异常',
      },
    ],
  },
  {
    id: 'platform-guide',
    label: '五、本实验室使用指南',
    items: [
      {
        id: 'lab-guide',
        groupLabel: '本实验室使用指南',
        title: '沙箱隔离架构、内置引擎与评测流程',
        shortTitle: '实验室架构与指南',
        standardRef: 'iframe 沙箱 · SHA-256 指纹 · 像素差异评测',
        summary:
          '介绍当前 PDF 渲染实验室的独立 iframe 沙箱机制、支持的内置/CDN 版本渠道、多实例视觉比对流程，并可一键载入内置基准 PDF 样本进行实测。',
        keywords: '实验室 工作台 沙箱 iframe sha256 卷帘 基准 样本 测试',
      },
    ],
  },
];

const ALL_DOC_PAGES: DocNavItem[] = DOC_GROUPS.flatMap((g) => g.items);

const INDUSTRY_ENGINES: IndustryEngineRow[] = [
  {
    id: 'pdfjs',
    name: 'PDF.js',
    vendor: 'Mozilla',
    languageAndRuntime: 'JavaScript / TypeScript · Canvas 2D + Web Worker',
    description:
      '浏览器端应用最广泛的开源 PDF 渲染引擎（Firefox 内置内核），无需原生二进制依赖，直接在 Web Worker 中解析字节流并输出 Canvas 2D 指令与 DOM 文本/批注图层。',
    capabilities: {
      textLayer: true,
      annotationLayer: true,
      cmykSupport: true,
      webAssembly: false,
      customDpr: true,
      hardwareAcceleration: true,
    },
  },
  {
    id: 'pdfium',
    name: 'PDFium',
    vendor: 'Google',
    languageAndRuntime: 'C++ 核心 · FreeType + HarfBuzz + AGG (可编译为 WASM)',
    description:
      'Chromium / Chrome 内置的工业级高性能 PDF 渲染引擎，依托 FreeType 与 HarfBuzz 进行精密字体整形与微调，结合 AGG 原生像素缓冲实现高保真 CMYK 与复杂矢量渲染。',
    capabilities: {
      textLayer: true,
      annotationLayer: false,
      cmykSupport: true,
      webAssembly: true,
      customDpr: true,
      hardwareAcceleration: false,
    },
  },
  {
    id: 'mupdf',
    name: 'MuPDF',
    vendor: 'Artifex',
    languageAndRuntime: 'C 核心 · Fitz 光栅化架构 (可编译为 WASM)',
    description:
      '以轻量、高速与高精度抗锯齿著称的跨平台文档内核，采用 Display List 三角剖分与定制超采样滤波，在大幅面工程图纸、PDF/X 印刷色彩及复杂混合模式上表现突出。',
    capabilities: {
      textLayer: true,
      annotationLayer: true,
      cmykSupport: true,
      webAssembly: true,
      customDpr: true,
      hardwareAcceleration: false,
    },
  },
];

const PDF_OBJECT_TYPES: PdfObjectTypeRow[] = [
  {
    typeName: '布尔值 (Boolean)',
    syntaxExample: 'true / false',
    purpose: '表示开关状态，如 /NeedAppearances true 或加密权限标志位。',
    engineNote: '严格区分大小写，仅接受全小写 true 与 false。',
  },
  {
    typeName: '数值 (Integer / Real)',
    syntaxExample: '42 / -3.14159',
    purpose: '描述坐标位置、字号、缩放系数、矩阵分量与字节偏移。',
    engineNote: 'PDF 规范未规定定点数精度上限，但过高精度浮点在 CTM 矩阵乘法中可能引入舍入差异。',
  },
  {
    typeName: '字符串 (String)',
    syntaxExample: '(Hello) / <FEFF4E2D>',
    purpose: '存储文本字面量、文档元数据与字节序列；支持括号字面串与尖括号十六进制串。',
    engineNote: 'PDF 1.7 前常用 PDFDocEncoding 或 UTF-16BE（带 FEFF BOM），PDF 2.0 原生支持 UTF-8。',
  },
  {
    typeName: '名称 (Name)',
    syntaxExample: '/Type /Page /F1',
    purpose: '以斜杠开头的不可变原子标识符，用作字典键名、资源名与类型标签。',
    engineNote: '名称中的特殊字符（如空格、#）需用 #XX 十六进制转义，如 /Arial#20MT。',
  },
  {
    typeName: '数组 (Array)',
    syntaxExample: '[0 0 595 842]',
    purpose: '异构有序列表，常用于定义矩形区域（MediaBox）、变换矩阵、颜色分量与页面集合。',
    engineNote: '可嵌套任意对象或间接引用，如 /Kids [4 0 R 8 0 R]。',
  },
  {
    typeName: '字典 (Dictionary)',
    syntaxExample: '<< /Type /Catalog /Pages 2 0 R >>',
    purpose: '键值对集合，PDF 中几乎所有核心结构（Catalog、Page、Font、ExtGState）均由字典描述。',
    engineNote: '若缺失键或值为 null，通常视为未指定该属性并回退到规范默认值。',
  },
  {
    typeName: '流 (Stream)',
    syntaxExample: '<< /Length 128 /Filter /FlateDecode >> stream ... endstream',
    purpose: '附加二进制大数据的字典，用于承载页面绘制指令流、内嵌字体文件、图像像素与 ICC 配置。',
    engineNote: '必须作为间接对象存在；/Length 错误时宽松解析器会扫描 endstream，但可能截断数据。',
  },
  {
    typeName: '空值与间接引用',
    syntaxExample: 'null / 12 0 R',
    purpose: 'null 表示空占位；n g R（对象号 + 版本号 + R）允许对象树按需懒加载与跨页面复用资源。',
    engineNote: '损坏的交叉引用或循环引用（Circular Reference）需渲染器设置递归深度保护。',
  },
];

const PAGE_BOXES: PageBoxRow[] = [
  {
    boxName: 'MediaBox（介质框）',
    standardRef: 'ISO 32000-2 §14.11.2',
    meaning: '物理介质（纸张）的完整尺寸边界，如标准 A4 为 [0 0 595 842] pt。',
    renderingRule: '所有页面必须直接指定或从父级 /Pages 节点继承；其余四个边界框不能超出其语义基准。',
  },
  {
    boxName: 'CropBox（裁剪框）',
    standardRef: 'ISO 32000-2 §14.11.2',
    meaning: '定义屏幕显示与常规打印时的默认可见裁剪区域，若省略则默认等于 MediaBox。',
    renderingRule: '绝大多数 PDF 阅读器默认以 CropBox 与 MediaBox 的交集作为视口画布大小。',
  },
  {
    boxName: 'BleedBox（出血框）',
    standardRef: 'ISO 32000-2 §14.11.2 · PDF/X',
    meaning: '商业印刷中为裁切误差预留的延伸区域，通常比成书尺寸外扩 3mm（约 8.5pt）。',
    renderingRule: '常规屏幕预览不裁切到 BleedBox，仅印前软件与 PDF/X 预检工具重点校验。',
  },
  {
    boxName: 'TrimBox（裁切框）',
    standardRef: 'ISO 32000-2 §14.11.2 · PDF/X',
    meaning: '印刷成品裁切后的最终物理净尺寸边界。',
    renderingRule: 'PDF/X 标准强制要求明确定义 TrimBox 或 ArtBox，用于对齐装订与裁切标记。',
  },
  {
    boxName: 'ArtBox（作品框）',
    standardRef: 'ISO 32000-2 §14.11.2',
    meaning: '页面上核心有效排版内容（如插图或广告版心）的逻辑安全边界。',
    renderingRule: '常用于排版拼版软件计算内容居中或留白对齐，常规屏幕渲染不直接裁剪。',
  },
];

const STREAM_FILTERS: StreamFilterRow[] = [
  {
    filter: 'FlateDecode',
    algorithm: 'zlib / DEFLATE 无损压缩',
    typicalUse: '页面内容流、字体文件、矢量数据、无损位图与 PDF 1.5 对象流。',
    compatibilityNote: '最普及的通用压缩器，支持 Predictor（PNG/TIFF 差分预测器）提升图像压缩率。',
  },
  {
    filter: 'DCTDecode',
    algorithm: 'JPEG (ISO/IEC 10918-1) 有损压缩',
    typicalUse: '彩色或灰度连续色调照片（Image XObject）。',
    compatibilityNote: 'CMYK 编码的 JPEG 在 Adobe 标记下色彩通道可能反相，需要引擎按 /Decode 数组正确解码。',
  },
  {
    filter: 'JPXDecode',
    algorithm: 'JPEG 2000 小波压缩',
    typicalUse: '高分辨率医学影像、卫星地图与高保真出版图像（PDF 1.5+）。',
    compatibilityNote: '浏览器原生 Canvas 不支持 JPEG 2000，前端引擎需自带 OpenJPEG WASM 或 JS 解码器。',
  },
  {
    filter: 'CCITTFaxDecode',
    algorithm: 'ITU-T T.4 / T.6 (G3/G4 传真编码)',
    typicalUse: '黑白二值扫描件、档案影像与电子传真归档。',
    compatibilityNote: '依赖 /K、/Columns、/BlackIs1 参数；参数缺失或异常极易导致扫描文档全黑或反白。',
  },
  {
    filter: 'JBIG2Decode',
    algorithm: 'JBIG2 符号字典二值压缩 (ISO/IEC 14492)',
    typicalUse: '高压缩率黑白文本扫描文档（常见于扫描版合同与古籍档案）。',
    compatibilityNote: '实现复杂且曾出现过“符号错配替换数字”的保真风险，老版本解码器常存在渲染异常。',
  },
  {
    filter: 'ASCII85Decode / ASCIIHexDecode',
    algorithm: '文本安全编码（Base85 / Hex）',
    typicalUse: '将二进制数据编码为纯 7 位 ASCII 字符，便于早期文本协议传输与调试。',
    compatibilityNote: '常见于 PostScript 转出的老旧 PDF，可与 FlateDecode 串联成过滤器管道。',
  },
];

const OPERATOR_GROUPS: OperatorGroupRow[] = [
  {
    category: '图形状态栈与矩阵',
    operators: 'q / Q / cm / w / J / j / M / d / gs',
    semantics: '保存与恢复图形上下文、复合 CTM 变换矩阵、设置线宽/线帽/虚线及加载 ExtGState 透明度字典。',
  },
  {
    category: '色彩空间与着色',
    operators: 'cs / CS / sc / SC / rg / RG / k / K / g / G',
    semantics: '分别在填充（小写）与描边（大写）状态下设置 DeviceRGB、DeviceCMYK、DeviceGray 或 ICCBased 颜色。',
  },
  {
    category: '矢量路径与裁剪',
    operators: 'm / l / c / v / y / h / re / S / f / f* / B / W / W*',
    semantics: '移动画笔、直线、三次贝塞尔曲线、矩形、闭合、描边、非零(f)/奇偶(f*)填充，以及设置裁剪路径(W)。',
  },
  {
    category: '文本对象与字形绘制',
    operators: 'BT / ET / Tf / Td / TD / Tm / T* / Tj / TJ / \' / "',
    semantics: '开启文本块、指定字体与字号(Tf)、移动文本矩阵(Tm/Td)、按字符编码或带字距微调数组(TJ)输出文本。',
  },
  {
    category: '外部对象与复用',
    operators: 'Do / BI / ID / EI',
    semantics: '调用 /Resources 中的 Image XObject 位图或 Form XObject 可复用矢量模板，或内联小型位图。',
  },
];

const FONT_TYPES: FontTypeRow[] = [
  {
    fontType: 'Standard 14 Fonts',
    standardRef: 'ISO 32000-1 §9.6.2.2',
    structure: 'Helvetica / Times-Roman / Courier / Symbol / ZapfDingbats 家族，早期规范允许不嵌入字形文件。',
    renderingNote: '跨平台渲染差异的最大隐患之一：不同系统替代字体宽度或字距不同，PDF 2.0 与 PDF/A 已强制要求完整嵌入。',
  },
  {
    fontType: 'Type 1 & CFF (Type 1C)',
    standardRef: 'ISO 32000-2 §9.6.2 / §9.6.3',
    structure: '基于三次贝塞尔曲线的 PostScript 轮廓字体；CFF（Compact Font Format）大幅压缩了字形表体积。',
    renderingNote: '印刷与 LaTeX 文档极为常见；纯 JS 渲染器通常需将 CFF 封装为 OpenType 后交由系统字体引擎栅格化。',
  },
  {
    fontType: 'TrueType (TTF) & OpenType',
    standardRef: 'ISO 32000-2 §9.6.3 · ISO/IEC 14496-22',
    structure: '基于二次贝塞尔曲线与内嵌 Hinting 字节码指令，包含 OS/2、cmap、glyf、hmtx 等规范表。',
    renderingNote: '新版解析器加强了对损坏 TTF/OpenType 表的清洗校验；次像素 Hinting 在 FreeType 与浏览器间存在细微差异。',
  },
  {
    fontType: 'Type 3 用户自定义字体',
    standardRef: 'ISO 32000-2 §9.6.5',
    structure: '每个字形直接由一段普通 PDF 绘制指令流（/CharProcs）定义，可包含位图、渐变或任意矢量图形。',
    renderingNote: '常见于早期扫描矢量化、特殊数学符号与防复制 PDF；不支持系统 Hinting，缩放时性能与清晰度波动大。',
  },
  {
    fontType: 'Type 0 (CIDFont) 复合字体',
    standardRef: 'ISO 32000-2 §9.7 / §9.10',
    structure: '面向成千上万字符的 CJK 字体方案：由外部 Type0 编码映射（CMap）索引内部 CIDFontType0 (CFF) 或 CIDFontType2 (TTF)。',
    renderingNote: '需依赖标准 CMap 资源（如 Identity-H / UniGB-UTF16-H）显示，且依赖 ToUnicode 表保证文本复制与搜索正确。',
  },
];

const ENGINE_SUBSYSTEM_ROWS: EngineSubsystemRow[] = [
  {
    subsystem: '线程与执行模型',
    pdfjsV4: 'ES Module Web Worker',
    pdfjsV3: 'Classic / Blob Worker',
    pdfium: 'C++ 原生线程 / WASM Worker',
    mupdf: 'C 原生线程 / WASM Worker',
  },
  {
    subsystem: '字体排版解码',
    pdfjsV4: '严格 OpenType / WOFF2 校验',
    pdfjsV3: '宽松 TTF 表重构',
    pdfium: 'FreeType + HarfBuzz',
    mupdf: 'Fitz 原生光栅化',
  },
  {
    subsystem: '矢量路径绘制',
    pdfjsV4: 'Canvas Path2D API',
    pdfjsV3: 'Canvas 2D 上下文指令',
    pdfium: 'AGG 原生像素缓冲',
    mupdf: 'Display List 三角剖分',
  },
  {
    subsystem: '次像素抗锯齿',
    pdfjsV4: '浏览器合成器',
    pdfjsV3: '浏览器合成器',
    pdfium: 'AGG 次像素平滑',
    mupdf: '定制超采样滤波',
  },
  {
    subsystem: '官方标准覆盖',
    pdfjsV4: 'ISO 32000-1 / 部分 2.0',
    pdfjsV3: 'ISO 32000-1 (PDF 1.7)',
    pdfium: 'ISO 32000-2 / 19005 / 15076',
    mupdf: 'ISO 32000-2 / 15930 / 19005',
  },
];

const STRUCTURE_SEGMENTS: PdfStructureSegment[] = [
  {
    id: 'header',
    label: '1. 文件头 (Header)',
    byteRole: '声明规范版本与二进制标识',
    standardRef: 'ISO 32000-2 §7.5.2',
    summary:
      '位于文件第 1 行，指明遵循的 PDF 规范版本（如 %PDF-1.4、%PDF-1.7 或 %PDF-2.0）。紧随其后的高字节注释行（包含 4 个以上 >127 的字符）用于告知传输工具将文件视为二进制流而非纯文本。',
    example: `%PDF-1.7\n%âãÏÓ`,
    compatibilityNote:
      '部分非标准生成器会在文件头前残留 BOM 或空白字符，宽松解析器会向后扫描前 1024 字节定位 %PDF-，而严格解析器会直接报错。',
  },
  {
    id: 'body',
    label: '2. 对象体 (Body)',
    byteRole: '存储页面树、字体、图像与内容流',
    standardRef: 'ISO 32000-2 §7.5.3 / §7.5.7',
    summary:
      '由一系列带编号的间接对象（n 0 obj ... endobj）组成，包含 Catalog 根字典、Pages 页面树、Page 节点、Font 字体字典、XObject 图像以及使用 FlateDecode 压缩的页面绘制指令流。',
    example: `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n3 0 obj\n<< /Type /Page /MediaBox [0 0 595 842] /Contents 6 0 R >>\nendobj`,
    compatibilityNote:
      'PDF 1.5+（及 ISO 32000）支持将多个小对象打包进对象流（ObjStm）进一步压缩；若内容流中括号不匹配或操作符参数缺失，不同版本引擎的容错策略差异显著。',
  },
  {
    id: 'xref',
    label: '3. 交叉引用表 (Xref)',
    byteRole: 'O(1) 随机定位每个对象的字节偏移量',
    standardRef: 'ISO 32000-2 §7.5.4 / §7.5.8',
    summary:
      '记录体部每一个间接对象在文件中的精确 10 位字节偏移量（in-use 标记 n 或空闲标记 f）。解析器依赖它实现按页懒加载，无需全文扫描即可读取第 N 页。',
    example: `xref\n0 7\n0000000000 65535 f \n0000000015 00000 n \n0000000064 00000 n `,
    compatibilityNote:
      '若上游拼接 PDF 时未同步更新 xref 字节偏移，引擎会触发“全文件重建 xref 表”的修复流程，导致大型文档首屏加载耗时明显增加。',
  },
  {
    id: 'trailer',
    label: '4. 文件尾 (Trailer)',
    byteRole: '指明根对象入口与增量更新链',
    standardRef: 'ISO 32000-2 §7.5.5 / §7.5.6',
    summary:
      '包含 /Size（对象总数）、/Root（指向 Catalog 对象）、/Info（元数据）与 /Encrypt（加密字典），并在末尾通过 startxref 给出最后一个 xref 表的字节位置，以 %%EOF 结束。',
    example: `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n1842\n%%EOF`,
    compatibilityNote:
      '电子签章或表单填写常通过“增量更新（Incremental Update）”在 %%EOF 后追加新的修订块和 /Prev 指针，错误截断尾部会导致签名失效或页面丢失。',
  },
];

const PIPELINE_STEPS: PipelineStep[] = [
  {
    step: '01',
    title: '字节流解包',
    standardRef: 'ISO 32000-2 §7.4 (Filters)',
    detail: '校验文件头与 startxref 偏移，对 FlateDecode / ASCII85 / LZW 等压缩流进行解压。',
  },
  {
    step: '02',
    title: '对象树索引',
    standardRef: 'ISO 32000-2 §7.7.2 / §7.7.3',
    detail: '从 Catalog 出发遍历 Pages 树获取页面 MediaBox / CropBox 尺寸与资源字典。',
  },
  {
    step: '03',
    title: '字体与 CMap 映射',
    standardRef: 'ISO 32000-2 §9.6–9.10 · ISO/IEC 14496-22',
    detail: '解析内嵌 CFF/TTF 字形轮廓与 ToUnicode CMap，将字符编码映射为字形索引与 Unicode。',
  },
  {
    step: '04',
    title: '指令流状态机',
    standardRef: 'ISO 32000-2 §8.4 / §9.4',
    detail: '按顺序执行图形状态栈（q/Q）、CTM 变换矩阵（cm）、路径绘制与文本定位（BT/ET）。',
  },
  {
    step: '05',
    title: '光栅化合成',
    standardRef: 'ISO 32000-2 §10 / §11',
    detail: '结合目标设备的 DPI/DPR 与缩放比例，交由矢量路径引擎或原生光栅器输出位图。',
  },
];

const OFFICIAL_STANDARDS: OfficialStandardRow[] = [
  {
    code: 'PDF 1.4',
    officialId: 'Adobe PDF Reference 1.4',
    publisherAndYear: 'Adobe Systems · 2001',
    scope: '引入透明度模型（Alpha / Blend Mode）、128 位 RC4 加密与 Tagged PDF 基础',
    renderingNote: '兼容性最广的工业基准格式，几乎所有轻量级生成库（如报表导出工具）均默认输出此版本。',
  },
  {
    code: 'PDF 1.7',
    officialId: 'ISO 32000-1:2008',
    publisherAndYear: 'ISO/TC 171 · 2008',
    scope: '首个开放 ISO 国际核心标准，涵盖对象流（1.5）、AES 加密、3D 注解与完整图形状态',
    renderingNote: '当前所有主流浏览器内核及 PDF.js / PDFium / MuPDF 均视为必备基础支持标准。',
  },
  {
    code: 'PDF 2.0',
    officialId: 'ISO 32000-2:2020',
    publisherAndYear: 'ISO/TC 171 · 2017 / rev.2020',
    scope: '原生 UTF-8 文本字符串、页面级 OutputIntent、AES-256 加密，废弃 XFA 等旧版专有扩展',
    renderingNote: 'PDFium 与 MuPDF 对 2.0 新特性跟进更快；老版本浏览器 JS 引擎遇到部分 2.0 字典可能回退忽略。',
  },
  {
    code: 'PDF/A-1 ~ A-4',
    officialId: 'ISO 19005-1/2/3/4',
    publisherAndYear: 'ISO/TC 171 · 2005–2020',
    scope: '电子档案长期保存规范：强制嵌入全部字体、独立 ICC 色彩配置，禁止加密与 JS 脚本',
    renderingNote: '跨端渲染一致性最高；电子发票、司法卷宗与档案馆数字副本的首选合规格式（A-4 基于 PDF 2.0）。',
  },
  {
    code: 'PDF/X-1a ~ X-6',
    officialId: 'ISO 15930 系列',
    publisherAndYear: 'ISO/TC 130 · 2001–2020',
    scope: '商业印刷与印前盲交换规范：严格约束 CMYK / 专色通道、叠印及出血框（BleedBox）',
    renderingNote: '网页 sRGB Canvas 下容易出现 ΔE 色差，印刷审校需依赖支持完整 ICC Profile 的桌面或 WASM 内核。',
  },
  {
    code: 'PDF/UA-1 / UA-2',
    officialId: 'ISO 14289-1 / 14289-2',
    publisherAndYear: 'ISO/TC 171 · 2014 / 2024',
    scope: '通用无障碍规范：强制完整逻辑结构树（StructTreeRoot）、阅读顺序与图像替代文本',
    renderingNote: '直接影响文本图层选中顺序与屏幕阅读器语义提取准确性（UA-2 对齐 PDF 2.0）。',
  },
  {
    code: 'PDF/E & PDF/VT',
    officialId: 'ISO 24517-1 / ISO 16612-2',
    publisherAndYear: 'ISO/TC 171 · 2008 / 2010',
    scope: '分别面向工程图纸（CAD / 大幅面矢量）与高吞吐量可变数据印刷（账单 / 报表）',
    renderingNote: '工程大幅面常包含密集 Hairline 细线与 Hatch 填充，不同渲染引擎的细线抗锯齿策略差异明显。',
  },
];

const TROUBLESHOOTING_ROWS: TroubleshootingRow[] = [
  {
    symptom: '中文或日韩文字显示为空白、方框或乱码',
    standardRef: 'ISO 32000-2 §9.7 / §9.10 · Adobe TN #5014',
    rootCause: '缺少对应编码的 CMap 表、字体未完整内嵌或回退字体缺失字形',
    engineBehavior: '不同引擎的 cMapUrl 资源配置与系统字体映射策略不同，表现可能截然相反',
    resolution: '确保生成端嵌入字体子集并附带 ToUnicode 表；渲染端正确配置标准 .bcmap 映射表路径',
  },
  {
    symptom: '表格细边框在部分缩放比例下消失或粗细不均',
    standardRef: 'ISO 32000-2 §8.4.3.2 / §10.7.5 (Line Width 0)',
    rootCause: '0pt Hairline 线宽与非整数像素边界的次像素抗锯齿舍入差异',
    engineBehavior: 'Path2D 与传统 Canvas 路径、不同 DPR 下网格像素对齐策略不同',
    resolution: '生成表格时避免使用 0pt 线宽（建议 ≥0.5pt），或在渲染端对齐到物理像素半整数中心',
  },
  {
    symptom: '页面中的电子印章、水印或阴影区域发黑',
    standardRef: 'ISO 32000-2 §11.4 / §11.6 · ISO 15076-1',
    rootCause: 'Transparency Group 混合模式、SMask 软遮罩或 CMYK 转 RGB 异常',
    engineBehavior: '早期 JS 引擎对复杂透明组与分离色彩空间（Separation）支持不完整',
    resolution: '签章图片优先采用 sRGB + 显式 8-bit /SMask，避免多层嵌套非隔离透明组与专色混合',
  },
  {
    symptom: '同一文档在不同版本下文本行换行位置不一致',
    standardRef: 'ISO 32000-2 §9.6.2 · ISO/IEC 14496-22',
    rootCause: '字体宽度表（Widths）缺失或 TrueType Hinting / 字距表解析差异',
    engineBehavior: '严格校验模式会丢弃异常表并触发回退字体度量重算，导致字符宽度微偏',
    resolution: '校验内嵌字体 OS/2 与 hmtx 表完整性，避免依赖未嵌入的 Standard 14 字体进行精密排版',
  },
  {
    symptom: '动态表单页面显示“Please wait...”或控件内容空白',
    standardRef: 'ISO 32000-2 §12.7 (AcroForm vs XFA)',
    rootCause: '文档采用已废弃的 Adobe XFA XML 表单或缺少控件外观流（/AP）',
    engineBehavior: '多数浏览器内核仅支持 AcroForm；部分引擎仅对静态 XFA 提供有限降级转译',
    resolution: '业务表单统一迁移至标准 AcroForm，并在写入字段值时同步生成 /AP 外观绘制流',
  },
  {
    symptom: '扫描件出现全黑、反白或字符识别错位',
    standardRef: 'ISO 32000-2 §7.4.6 / §7.4.7 (CCITT / JBIG2)',
    rootCause: 'CCITTFaxDecode /BlackIs1 参数反相或 JBIG2 全局符号字典解码异常',
    engineBehavior: '原生 C++/WASM 内核与 JS 软解码器对异常扫描流参数的容错处理不同',
    resolution: '规范化二值图像 /Decode 与 /BlackIs1 标志；高安全合规场景建议用 Flate/CCITT 替代 JBIG2',
  },
  {
    symptom: '大文件首屏加载缓慢或解析阻塞主线程',
    standardRef: 'ISO 32000-2 §7.5.4 / Annex F (Linearized PDF)',
    rootCause: 'xref 偏移损坏触发全文件重建、未线性化导致必须整包下载后才能解析第 1 页',
    engineBehavior: '支持 HTTP Range 分片请求的引擎可对线性化 PDF 实现按页流式加载',
    resolution: '对大文档执行线性化优化（Linearization）并修复 xref 表，确保解析逻辑运行在独立 Worker 线程',
  },
];

interface PdfKnowledgeViewProps {
  initialDocId?: string;
  onTestSampleInWorkspace: (sample: SamplePdfDefinition) => void;
}

export const PdfKnowledgeView: React.FC<PdfKnowledgeViewProps> = ({
  initialDocId,
  onTestSampleInWorkspace,
}) => {
  const validInitialDoc = ALL_DOC_PAGES.some((d) => d.id === initialDocId)
    ? (initialDocId as DocPageId)
    : 'overview';

  const [activeDocId, setActiveDocId] = useState<DocPageId>(validInitialDoc);
  const [menuQuery, setMenuQuery] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>(STRUCTURE_SEGMENTS[0].id);

  const mainScrollRef = useRef<HTMLElement | null>(null);

  const activeDoc =
    ALL_DOC_PAGES.find((d) => d.id === activeDocId) || ALL_DOC_PAGES[0];
  const activeIndex = ALL_DOC_PAGES.findIndex((d) => d.id === activeDoc.id);
  const prevDoc = activeIndex > 0 ? ALL_DOC_PAGES[activeIndex - 1] : null;
  const nextDoc = activeIndex < ALL_DOC_PAGES.length - 1 ? ALL_DOC_PAGES[activeIndex + 1] : null;

  const filteredGroups = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return DOC_GROUPS;
    return DOC_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.shortTitle.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.standardRef.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      ),
    })).filter((group) => group.items.length > 0);
  }, [menuQuery]);

  const handleSelectDoc = (docId: DocPageId) => {
    setActiveDocId(docId);
    setMobileMenuOpen(false);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeSegment =
    STRUCTURE_SEGMENTS.find((s) => s.id === selectedSegmentId) || STRUCTURE_SEGMENTS[0];
  const platformEngines = Object.values(SUPPORTED_ENGINES);

  const renderDocContent = () => {
    switch (activeDoc.id) {
      case 'overview':
        return (
          <div className="flex flex-col gap-8">
            <div className="flex flex-wrap items-center gap-6 py-4 border-y border-neutral-200 dark:border-neutral-800">
              <div className="flex flex-col">
                <span className="text-lg font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                  {PDF_OBJECT_TYPES.length}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  基础对象类型
                </span>
              </div>
              <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-lg font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                  {PAGE_BOXES.length}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  标准页面边界框
                </span>
              </div>
              <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-lg font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                  {STREAM_FILTERS.length}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  核心流压缩过滤器
                </span>
              </div>
              <div className="h-7 w-px bg-neutral-200 dark:bg-neutral-800" aria-hidden="true" />
              <div className="flex flex-col">
                <span className="text-lg font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                  {OFFICIAL_STANDARDS.length}
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  国际 ISO 规范族
                </span>
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. 从 PostScript 到便携式文档格式（PDF）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF（Portable Document Format）由 Adobe Systems 于 1993 年推出，并于 2008 年正式成为国际标准化组织公开标准（ISO 32000-1）。与前身 PostScript 作为一门图灵完备的编程语言不同，PDF 剥离了循环、条件分支与全局可变状态等程序控制流，演进为一种<strong>声明式、结构化且支持随机访问</strong>的页面描述模型——这也是各类 PDF 阅读器能够在无需从第 1 页顺序解释到第 1000 页的情况下，直接按页提取并渲染任意页面的根本原因。
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                2. PDF 技术的四大核心设计原则
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    01. 页面独立性（Page Independence）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    每一页拥有独立的图形状态与内容流边界，通过交叉引用表（Xref）实现 O(1) 字节偏移跳转，支持超大文档的按需懒加载。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    02. 资源自包含（Self-Contained）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    字体轮廓、子集化字形、色彩 ICC 配置文件与高分辨率位图均可直接打包内嵌于文档流中，确保跨设备、跨操作系统排版一致。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    03. 设备无关坐标（Device-Independent）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    所有矢量与文本基于 1/72 英寸（pt）连续用户空间坐标描述，交由渲染器在目标显示器或印刷机上按任意 DPI/DPR 光栅化。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    04. 增量可扩展（Incremental Extensibility）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    支持在原始文件末尾追加修订块与新交叉引用表，既能实现快速保存，也使电子签章在不破坏原始字节摘要的前提下完成多方会签。
                  </p>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                3. PDF 技术专题目录
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ALL_DOC_PAGES.filter((d) => d.id !== 'overview' && d.id !== 'lab-guide').map(
                  (doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectDoc(doc.id)}
                      className="text-left p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-xl transition-colors cursor-pointer flex flex-col justify-between gap-2"
                    >
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
                          {doc.groupLabel}
                        </span>
                        <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {doc.title}
                        </span>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed line-clamp-2">
                          {doc.summary}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 pt-1">
                        <span>阅读章节</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  )
                )}
              </div>
            </section>
          </div>
        );

      case 'object-model':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. PDF 的 8 种基本对象类型
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 文档本质上是一张由带编号对象组成的有向图（Object Graph）。所有页面、字体、图像、批注与加密信息，均由 ISO 32000 定义的 8 种基础对象类型组合表达。
              </p>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">对象类型</th>
                        <th className="py-3 px-4 whitespace-nowrap">标准语法示例</th>
                        <th className="py-3 px-4">语义职责</th>
                        <th className="py-3 px-4">解析器注意点</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {PDF_OBJECT_TYPES.map((row) => (
                        <tr
                          key={row.typeName}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {row.typeName}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-700 dark:text-neutral-200 min-w-[180px]">
                            {row.syntaxExample}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[200px] leading-relaxed">
                            {row.purpose}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[200px] leading-relaxed">
                            {row.engineNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                2. 文档逻辑结构树（Catalog → Pages → Page）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                解析器读取文件尾 Trailer 中的 <code className="font-mono text-xs">/Root</code> 后，会沿如下树状层级定位目标页面与所需资源；为了优化万页文档的读取速度，中间的 <code className="font-mono text-xs">/Pages</code> 节点通常按平衡 B-Tree 组织，而非线性扁平数组：
              </p>
              <div className="bg-neutral-950 text-neutral-100 border border-neutral-800 rounded-xl p-4 overflow-x-auto">
                <pre className="text-xs font-mono leading-relaxed text-emerald-300 whitespace-pre">{`Trailer (/Root -> 1 0 R)
  └── Catalog 根字典 (1 0 obj)
        ├── /Pages -> 2 0 R         (页面树根节点，包含 /Count 与 /Kids)
        │     └── Page 节点 (3 0 obj)
        │           ├── /MediaBox [0 0 595 842]
        │           ├── /Resources << /Font << /F1 5 0 R >> /XObject << /Im1 7 0 R >> >>
        │           ├── /Contents 6 0 R       (页面绘制指令流，可为单个流或流数组)
        │           └── /Annots [9 0 R]       (批注与交互表单控件数组)
        ├── /Outlines -> 10 0 R     (书签大纲树)
        ├── /AcroForm -> 11 0 R     (全局交互表单字典)
        └── /StructTreeRoot -> 12 0 R (Tagged PDF / PDF/UA 逻辑语义结构树)`}</pre>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                3. 页面五大边界框（Page Boundaries）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                一张 PDF 页面在出版与屏幕展示流转中存在五个嵌套的矩形边界定义（单位均为 pt，以 <code className="font-mono text-xs">[llx lly urx ury]</code> 表示左下角与右上角坐标）：
              </p>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">边界框名称</th>
                        <th className="py-3 px-4 whitespace-nowrap">规范条款</th>
                        <th className="py-3 px-4">定义与业务含义</th>
                        <th className="py-3 px-4">渲染裁剪行为</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {PAGE_BOXES.map((box) => (
                        <tr
                          key={box.boxName}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {box.boxName}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                            {box.standardRef}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[200px] leading-relaxed">
                            {box.meaning}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[200px] leading-relaxed">
                            {box.renderingRule}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        );

      case 'file-anatomy':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-neutral-200/70 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl w-fit">
                {STRUCTURE_SEGMENTS.map((seg) => {
                  const isActive = seg.id === activeSegment.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setSelectedSegmentId(seg.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                          : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      {seg.label}
                    </button>
                  );
                })}
              </div>

              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                      {activeSegment.label}
                    </h2>
                    <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
                      {activeSegment.standardRef}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                    {activeSegment.summary}
                  </p>
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-1">
                    <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      引擎兼容性关注点
                    </span>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {activeSegment.compatibilityNote}
                    </p>
                  </div>
                </div>

                <div className="bg-neutral-950 text-neutral-100 p-4 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 pb-2 mb-2 border-b border-neutral-800">
                    <span>原始语法片段示例</span>
                    <span>{activeSegment.standardRef}</span>
                  </div>
                  <pre className="text-xs font-mono leading-relaxed overflow-x-auto text-emerald-300 whitespace-pre">
                    {activeSegment.example}
                  </pre>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                现代 PDF 物理存储演进特性
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    对象流与交叉引用流 (PDF 1.5+)
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    将数百个零散字典合并打包进压缩的 <code className="font-mono">/ObjStm</code>，并用二进制压缩的 <code className="font-mono">/XRef</code> 流取代明文 ASCII xref 表，显著缩减文件体积。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    Web 线性化 (Linearized PDF)
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    将第 1 页对象、提示表（Hint Table）和首屏资源重排到文件最前端，配合 HTTP Range 请求即可实现百兆大文件秒级首屏渲染。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    增量更新 (Incremental Update)
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    在原始 <code className="font-mono">%%EOF</code> 后追加修改后的对象与新的 Trailer（通过 <code className="font-mono">/Prev</code> 串联旧 xref），实现无损批注追加与数字签名保全。
                  </p>
                </div>
              </div>
            </section>
          </div>
        );

      case 'streams-operators':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. 流数据压缩与编码过滤器（Stream Filters）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 中的内容流、字体文件与图像像素通常包裹在 <code className="font-mono text-xs">stream ... endstream</code> 中，并通过 <code className="font-mono text-xs">/Filter</code> 声明解码管道（支持多级过滤器数组串联，如先 ASCII85 再 Flate 解压）。
              </p>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">过滤器名称</th>
                        <th className="py-3 px-4 whitespace-nowrap">底层编码/压缩算法</th>
                        <th className="py-3 px-4">典型应用场景</th>
                        <th className="py-3 px-4">跨引擎兼容性注意</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {STREAM_FILTERS.map((row) => (
                        <tr
                          key={row.filter}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-mono text-[11px] font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {row.filter}
                          </td>
                          <td className="py-3 px-4 text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
                            {row.algorithm}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[190px] leading-relaxed">
                            {row.typicalUse}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[200px] leading-relaxed">
                            {row.compatibilityNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                2. 页面内容流绘制操作符（逆波兰后缀语法）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                页面绘制指令流采用<strong>操作数在前、操作符在后</strong>的栈式语法（源自 PostScript）。渲染器按顺序把参数压入操作数栈，遇到操作符即弹出参数并更新状态机或提交绘制指令：
              </p>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">指令分类</th>
                        <th className="py-3 px-4 whitespace-nowrap">核心操作符</th>
                        <th className="py-3 px-4">功能语义说明</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {OPERATOR_GROUPS.map((row) => (
                        <tr
                          key={row.category}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {row.category}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
                            {row.operators}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            {row.semantics}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-neutral-950 text-neutral-100 border border-neutral-800 rounded-xl p-4 overflow-x-auto">
                <div className="text-[11px] font-mono text-neutral-400 pb-2 mb-2 border-b border-neutral-800">
                  典型页面内容流片段（绘制矩形框 + 文本输出）
                </div>
                <pre className="text-xs font-mono leading-relaxed text-emerald-300 whitespace-pre">{`q                          % 保存当前图形状态
  0.12 0.25 0.45 RG        % 设置描边颜色 (RGB)
  0.5 w                    % 设置线宽 0.5pt
  40 720 515 60 re S       % 构造矩形并描边 (S)
  BT                       % 进入文本对象块
    /F1 12 Tf              % 选用资源字典字体 /F1，字号 12pt
    56 752 Td              % 移动文本起点坐标
    (ISO 32000 PDF) Tj     % 绘制字符串
  ET                       % 结束文本对象块
Q                          % 恢复进入前的图形状态`}</pre>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                3. XObject 复用对象与软遮罩（SMask）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                重复出现在多页中的企业徽标、公章、矢量水印与模板底图通常封装为 <strong>Form XObject</strong>，通过单条 <code className="font-mono text-xs">/Fm1 Do</code> 指令复用；而位图图像则封装为 <strong>Image XObject</strong>，透明 PNG 中的 Alpha 通道在 PDF 中会被拆分为独立的 8-bit 灰度图对象挂载于 <code className="font-mono text-xs">/SMask</code> 键上，由渲染器在光栅合成阶段实时相乘。
              </p>
            </section>
          </div>
        );

      case 'rendering-pipeline':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. PDF 渲染通用五步管线（Stage 01 → Stage 05）
              </h2>
              <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-800 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                {PIPELINE_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="font-mono text-xs font-bold text-neutral-400 dark:text-neutral-500 tabular-nums mt-0.5 shrink-0">
                        {item.step}
                      </span>
                      <div className="flex flex-col gap-1">
                        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {item.title}
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0 sm:text-right pl-7 sm:pl-0">
                      {item.standardRef}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  2. 浏览器端并发解码与线程架构
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  WHATWG Web Workers · Canvas 2D · WebAssembly
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                由于 PDF 解压（Flate / JBIG2 / JPX）、字体解析与内容流状态机计算均为 CPU 密集型任务，现代前端与桌面内核普遍将解析管线与主渲染线程解耦：
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-500 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    <strong>JS 引擎线程分工</strong>：Worker 线程负责字节解包、Xref 索引与指令流编译（OperatorList），主线程接收序列化后的操作指令并驱动 Canvas 2D Path2D 绘制。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-500 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    <strong>Worker 模块演进</strong>：PDF.js v3 主要采用经典脚本 Worker（UMD / application/javascript），而 v4 全面转向标准 ES Module Worker（.mjs）。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-neutral-500 shrink-0 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    <strong>WASM 原生光栅化路径</strong>：PDFium / MuPDF 等 C/C++ 内核通过 WebAssembly 在内存中直接完成字体整形与抗锯齿光栅化，最终将 RGBA 位图缓冲区（ImageData）一次性提交给前端画布显示。
                  </span>
                </li>
              </ul>
            </section>
          </div>
        );

      case 'engine-matrix':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <div>
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  1. 主流开源 PDF 渲染引擎能力对比
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  对比纯前端 JavaScript 内核与 C/C++ WebAssembly 编译内核在运行架构及功能特性上的差异。
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {INDUSTRY_ENGINES.map((engine) => {
                  const capabilityItems = [
                    { label: '文本图层提取', supported: engine.capabilities.textLayer },
                    { label: '批注交互图层', supported: engine.capabilities.annotationLayer },
                    { label: 'CMYK 色彩管理', supported: engine.capabilities.cmykSupport },
                    { label: '自定义 DPR 缩放', supported: engine.capabilities.customDpr },
                    { label: 'WASM 原生内核', supported: engine.capabilities.webAssembly },
                    { label: 'Canvas 硬件加速', supported: engine.capabilities.hardwareAcceleration },
                  ];

                  return (
                    <div
                      key={engine.id}
                      className="flex flex-col justify-between gap-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100 dark:border-neutral-800">
                          <div className="w-7 h-7 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 flex items-center justify-center shrink-0">
                            <Cpu className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
                              {engine.name}
                            </h3>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {engine.vendor}
                            </span>
                          </div>
                        </div>

                        <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 leading-relaxed">
                          {engine.languageAndRuntime}
                        </div>

                        <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                          {engine.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-2">
                        <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                          核心特性支持
                        </span>
                        <div className="grid grid-cols-1 gap-y-1.5 text-[11px]">
                          {capabilityItems.map((cap) => (
                            <div
                              key={cap.label}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="text-neutral-700 dark:text-neutral-300 truncate">
                                {cap.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 shrink-0 font-medium ${
                                  cap.supported
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-neutral-400 dark:text-neutral-500'
                                }`}
                              >
                                {cap.supported ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>支持</span>
                                  </>
                                ) : (
                                  <>
                                    <Minus className="w-3 h-3" />
                                    <span>视封装而定</span>
                                  </>
                                )}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div>
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  2. 底层管线与技术子系统规范比对
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  对比 PDF.js 跨代版本与 C/C++ 原生内核在线程模型、字体解码、路径光栅化及标准覆盖上的差异。
                </p>
              </div>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">功能子系统</th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          PDF.js v4.x <span className="font-normal text-neutral-400">· Mozilla</span>
                        </th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          PDF.js v3.x <span className="font-normal text-neutral-400">· Mozilla</span>
                        </th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          PDFium <span className="font-normal text-neutral-400">· Google</span>
                        </th>
                        <th className="py-3 px-4 whitespace-nowrap">
                          MuPDF <span className="font-normal text-neutral-400">· Artifex</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-mono text-[11px]">
                      {ENGINE_SUBSYSTEM_ROWS.map((row) => (
                        <tr
                          key={row.subsystem}
                          className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40"
                        >
                          <td className="py-3 px-4 font-sans text-xs font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {row.subsystem}
                          </td>
                          <td className="py-3 px-4 text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
                            {row.pdfjsV4}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                            {row.pdfjsV3}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                            {row.pdfium}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                            {row.mupdf}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        );

      case 'fonts-cmap':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. PDF 五大字体架构全貌
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                字体处理是跨 PDF 引擎差异最集中的模块。PDF 规范先后兼容了多种字体格式，且实际业务文件通常采用<strong>字体子集化（Font Subsetting，如 <code className="font-mono text-xs">ABCDEF+NotoSansSC</code>）</strong>——仅嵌入文档实际使用到的字符字形以控制体积。
              </p>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">字体类型</th>
                        <th className="py-3 px-4 whitespace-nowrap">规范条款</th>
                        <th className="py-3 px-4">技术结构特点</th>
                        <th className="py-3 px-4">跨引擎渲染关注点</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {FONT_TYPES.map((row) => (
                        <tr
                          key={row.fontType}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {row.fontType}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                            {row.standardRef}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[200px] leading-relaxed">
                            {row.structure}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[200px] leading-relaxed">
                            {row.renderingNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  2. 字体度量、Hinting 与版本解析差异
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  ISO 32000-2 §9.6 / §9.8 · ISO/IEC 14496-22 (OpenType)
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 文本精确定位依赖字体内部的字形前进宽度（Advance Width）、上/下行高度（Ascender/Descender）及微调指令（Hinting）。当升级引擎大版本或跨内核比对时，常会观察到 1~2px 的文字基线或换行偏移。
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    新版 JS 引擎重构了字体清洗与 OpenType 表校验逻辑，对损坏的 OS/2 或 glyf 表会采取更严格的丢弃或重算策略。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    未内嵌字体时，不同操作系统和引擎会回退到不同的本地字体（如 Arial/Helvetica 替代品），引发换行偏差。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    HarfBuzz / FreeType（PDFium）与浏览器 Canvas fillText 在次像素 Hinting 上存在固有实现差异。
                  </span>
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  3. CJK 中日韩编码与 CMap / ToUnicode 映射机制
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  ISO 32000-2 §9.7 / §9.10 · Adobe Tech Note #5014
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                包含海量汉字的 PDF 通常采用 Type0 复合字体（CIDFont），字符字节流并不直接等于 Unicode，而必须通过 CMap 映射表转换为字形 ID（CID）。注意区分两张独立映射表：<strong>Encoding CMap</strong> 负责“显示哪个字形”，而 <strong>ToUnicode CMap</strong> 负责“复制/检索出什么字符”。
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    渲染引擎需要提供预定义 CMap 编码表（如 UniGB-UTF16-H、UniCNS-UTF16-H）才能还原对应的非内嵌字符集。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    复制文本与全文检索依赖 ToUnicode CMap；若缺失该表，页面虽可显示但复制出来是乱码。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    离线部署环境应预置常用二进制 .bcmap 映射文件，避免外网资源阻塞导致中文显示为空白。
                  </span>
                </li>
              </ul>
            </section>
          </div>
        );

      case 'graphics-color':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  1. 坐标系原点与 CTM 变换矩阵
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  ISO 32000-2 §8.3 (Coordinate Systems)
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 的默认用户空间原点 (0, 0) 位于页面左下角，Y 轴向上增长，默认单位为 1/72 英寸（pt）；而常规屏幕位图与浏览器 Canvas 坐标系原点在左上角，Y 轴向下增长。
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>A4 标准页面在 PDF 中通常表示为 MediaBox [0 0 595 842]（单位 pt）。</span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    渲染器通过初始视口矩阵进行 Y 轴翻转，并按 (scale × dpr) 缩放物理像素缓冲区。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    内容流中的 q / Q 指令保存与恢复图形状态栈，cm 操作符用于矩阵复合变换。
                  </span>
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  2. 矢量路径填充规则与发丝线宽对齐
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  ISO 32000-2 §8.5.3 / §10.7
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 支持非零环绕规则（f）与奇偶填充规则（f*），且允许将线宽设为 0（代表当前输出设备的最细可分辨像素，即 Hairline）。
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    在 DPR 为 1.0x 与 1.5x/2.0x 时，非整数坐标的 0.5pt 表格边线会触发不同的次像素抗锯齿混合。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    使用原生 Path2D 路径缓存比逐条调用 Canvas 上下文路径命令更高效，曲线细分与交叉填充更平滑。
                  </span>
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  3. 色彩空间转换与透明度混合组
                </h2>
                <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                  ISO 32000-2 §8.6 / §11 · ISO 15076-1 (ICC.1)
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                PDF 完整支持设备色彩空间（DeviceRGB / DeviceCMYK / DeviceGray）、基于 ICC 配置文件的独立色彩空间（ICCBased），以及印刷专色（Separation / DeviceN）。网页显示器通常运行在 sRGB（或 Display P3）色域下，渲染时必须经过色彩空间转换与混合计算。
              </p>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    近似公式转换 CMYK 与完整 ICC Profile 查表转换在饱和度与暗部阶调上存在肉眼可见的 ΔE 色差。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    印章、半透明水印涉及 ExtGState (/ca /CA) 与隔离透明组（Transparency Group，/BM Multiply/Screen 等混合模式），实现不当会导致黑底遮挡。
                  </span>
                </li>
              </ul>
            </section>
          </div>
        );

      case 'interactive-security':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. 批注系统（Annotations）与叠加层渲染
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                超链接、高亮划词、文本批注、图章与表单控件在 PDF 中并不直接写入页面内容流（/Contents），而是作为独立对象保存在页面字典的 <code className="font-mono text-xs">/Annots</code> 数组中。正因如此，浏览器端引擎通常需要额外维护一层叠加在位图画布之上的 <strong>AnnotationLayer（交互层）</strong>，以响应点击跳转、悬浮提示和表单输入。
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                2. 交互式表单：AcroForm 与 XFA
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col gap-2">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    AcroForm（ISO 32000 核心表单标准）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    基于 PDF 字典与 Widget 批注构建，支持输入框、复选框、单选组、下拉列表与签名域。每个控件可携带预渲染外观流（Appearance Stream, <code className="font-mono">/AP</code>），即使查看器不支持交互编辑也能正确静态打印展示。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 flex flex-col gap-2">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    XFA（XML Forms Architecture，PDF 2.0 已废弃）
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    Adobe 早期引入的动态 XML 流式表单。由于复杂度高且与 ISO 32000 架构割裂，ISO 32000-2（PDF 2.0）已正式将其废弃。部分历史表单若只含 XFA 数据而无 AcroForm 回退层，在常规阅读器中常显示提示页或空白。
                  </p>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                3. 逻辑结构树与无障碍语义（Tagged PDF）
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                由于页面内容流只关心“在坐标 (x, y) 绘制某个字符”，默认并不包含标题、段落、表格跨行或阅读顺序信息。Tagged PDF 通过在 Catalog 下构建 <code className="font-mono text-xs">/StructTreeRoot</code> 逻辑树（类似 HTML DOM 标签：<code className="font-mono text-xs">/H1</code>、<code className="font-mono text-xs">/P</code>、<code className="font-mono text-xs">/Table</code>、<code className="font-mono text-xs">/Figure</code>），支撑屏幕阅读器无障碍访问（PDF/UA）以及准确的文本流式重排提取。
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                4. 文档加密权限与电子数字签章（PAdES）
              </h2>
              <ul className="flex flex-col gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <span>
                    <strong>对称加密演进</strong>：由 Trailer 中的 <code className="font-mono">/Encrypt</code> 字典控制，支持 RC4 (40/128-bit)、AES-128（PDF 1.6）与 AES-256（PDF 2.0），分别加密每个间接对象的字符串与流数据。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <span>
                    <strong>双密码机制</strong>：区分 User Password（文档打开密码）与 Owner Password（权限密码，用于控制禁止打印、禁止复制或禁止批注的 <code className="font-mono">/P</code> 权限掩码，需客户端遵守）。
                  </span>
                </li>
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <span className="font-mono text-[11px] text-neutral-400 shrink-0 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <span>
                    <strong>数字签名与 /ByteRange 防篡改</strong>：签章时将 PKCS#7 / CAdES 签名包写入签名域的 <code className="font-mono">/Contents</code> 占位十六进制串中，并通过 <code className="font-mono">/ByteRange [0 offset1 offset2 len2]</code> 精确声明“除签名值本身以外的全部文件字节”参与摘要计算，配合增量更新实现多方连续会签与长期验证（LTV / DSS）。
                  </span>
                </li>
              </ul>
            </section>
          </div>
        );

      case 'official-standards':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                规范演进脉络
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                自 1993 年诞生以来，PDF 从 Adobe 私有规范演变为 ISO 32000 国际标准，并衍生出面向电子归档、商业印刷、无障碍访问与工程图纸等不同垂直领域的专用子集规范：PDF 1.4 引入透明度模型；PDF 1.5 引入对象流与交叉引用流；PDF 1.7 成为首个 ISO 32000-1 标准；而 PDF 2.0（ISO 32000-2）引入原生 UTF-8 字符串、页面级输出意图、AES-256 加密，并正式废弃 XFA 等非标准历史扩展。
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                ISO 32000 及衍生子集规范体系对照表
              </h2>
              <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                        <th className="py-3 px-4 whitespace-nowrap">规范简称</th>
                        <th className="py-3 px-4 whitespace-nowrap">官方标准编号</th>
                        <th className="py-3 px-4 whitespace-nowrap">发布机构与年份</th>
                        <th className="py-3 px-4">核心技术约束与演进重点</th>
                        <th className="py-3 px-4">跨引擎兼容性特点</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                      {OFFICIAL_STANDARDS.map((std) => (
                        <tr
                          key={std.code}
                          className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                        >
                          <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
                            {std.code}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-800 dark:text-neutral-200 whitespace-nowrap">
                            {std.officialId}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap tabular-nums">
                            {std.publisherAndYear}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[200px] leading-relaxed">
                            {std.scope}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[200px] leading-relaxed">
                            {std.renderingNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        );

      case 'diagnostics':
        return (
          <div className="flex flex-col gap-6">
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
              当 PDF 文档在不同版本或不同渲染引擎下出现排版偏移、缺失字形或色彩异常时，可对照下表定位对应的 ISO 标准条款、底层成因及通用工程修复方案。
            </p>

            <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-semibold">
                      <th className="py-3 px-4 whitespace-nowrap">常见异常现象</th>
                      <th className="py-3 px-4 whitespace-nowrap">对应官方标准条款</th>
                      <th className="py-3 px-4">底层技术成因</th>
                      <th className="py-3 px-4">跨版本 / 跨引擎表现</th>
                      <th className="py-3 px-4">通用排查与修复建议</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                    {TROUBLESHOOTING_ROWS.map((row, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 align-top"
                      >
                        <td className="py-3 px-4 font-semibold text-neutral-900 dark:text-neutral-100 min-w-[165px]">
                          {row.symptom}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-neutral-500 dark:text-neutral-400 min-w-[155px] leading-relaxed">
                          {row.standardRef}
                        </td>
                        <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 min-w-[180px] leading-relaxed">
                          {row.rootCause}
                        </td>
                        <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 min-w-[180px] leading-relaxed">
                          {row.engineBehavior}
                        </td>
                        <td className="py-3 px-4 text-neutral-700 dark:text-neutral-200 min-w-[185px] leading-relaxed">
                          {row.resolution}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'lab-guide':
        return (
          <div className="flex flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                1. 本实验室的沙箱隔离机制
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-7">
                为了在同一浏览器页面中安全对比多个版本的 PDF 渲染引擎，本平台为每个渲染实例分配独立的{' '}
                <code className="px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-800 font-mono text-xs text-neutral-900 dark:text-neutral-100">
                  iframe
                </code>{' '}
                沙箱上下文与同源 Blob/ESM Web Worker，通过 <code className="font-mono text-xs">MessageChannel</code> 双向桥接传输文档二进制流、渲染参数与分段耗时遥测，彻底隔离全局变量（如 <code className="font-mono text-xs">pdfjsLib</code>）与 WASM 线性内存。
              </p>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                2. 实验室当前内置与支持的引擎渠道
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {platformEngines.map((engine) => (
                  <div
                    key={engine.id}
                    className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                      <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                        {engine.name}
                      </span>
                      <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {engine.versions.length} 个渠道
                      </span>
                    </div>
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                      {engine.versions.map((v) => (
                        <div
                          key={v.id}
                          className="flex items-center justify-between text-xs py-1.5 font-mono tabular-nums"
                        >
                          <span className="text-neutral-800 dark:text-neutral-200">
                            v{v.version}
                          </span>
                          <span className="text-[11px] font-sans text-neutral-500 dark:text-neutral-400">
                            {v.source === 'builtin' ? '内置离线' : '官方 CDN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                3. 回归评测工作流
              </h2>
              <div className="grid grid-cols-1 gap-3">
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    01. 单引擎快速切换与多实例同屏比对
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    在“单引擎切换”或“多实例工作台”中加载待测 PDF，系统会在本地计算 SHA-256 指纹并同步页码、缩放与滚动位置，采集初始化 / 文档加载 / 首帧渲染三段耗时。
                  </p>
                </div>
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 flex flex-col gap-1">
                  <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                    02. 视觉差异分析与测试档案留存
                  </span>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    在“视觉比对与差异分析”页面使用卷帘滑块、透明度叠加或像素差异聚类框定位回归区域，并将评测报告保存至本地 IndexedDB 测试档案库。
                  </p>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                4. 一键载入实验室内置基准样本
              </h2>
              <div className="flex flex-col gap-2.5">
                {SAMPLE_PDFS.map((sample) => (
                  <div
                    key={sample.id}
                    className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {sample.name}
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {sample.description}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTestSampleInWorkspace(sample)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>载入工作台实测</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0">
      {/* Left Documentation Menu */}
      <aside className="w-full lg:w-[280px] shrink-0 bg-white dark:bg-neutral-900 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800 flex flex-col lg:h-full lg:overflow-hidden">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col gap-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen className="w-4 h-4 text-neutral-700 dark:text-neutral-300 shrink-0" />
              <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
                PDF 技术百科
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 rounded-md cursor-pointer"
            >
              <span>目录</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  mobileMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={menuQuery}
              onChange={(e) => {
                setMenuQuery(e.target.value);
                if (!mobileMenuOpen) setMobileMenuOpen(true);
              }}
              placeholder="检索文档页面或标准号..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-hidden focus:border-neutral-400 dark:focus:border-neutral-500"
            />
          </div>
        </div>

        <nav
          aria-label="技术文档目录菜单"
          className={`${
            mobileMenuOpen ? 'flex' : 'hidden'
          } lg:flex flex-col gap-5 p-4 flex-1 min-h-0 overflow-y-auto`}
        >
          {filteredGroups.length === 0 ? (
            <div className="py-6 text-center flex flex-col items-center gap-2">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                未找到匹配的文档页面
              </span>
              <button
                type="button"
                onClick={() => setMenuQuery('')}
                className="text-xs font-medium text-neutral-800 dark:text-neutral-200 underline cursor-pointer"
              >
                清除检索
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <div
                key={group.id}
                className={`flex flex-col gap-1.5 ${
                  group.id === 'platform-guide'
                    ? 'pt-4 border-t border-neutral-200 dark:border-neutral-800'
                    : ''
                }`}
              >
                <div className="px-2.5 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500">
                  {group.label}
                </div>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const isActive = item.id === activeDoc.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectDoc(item.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isActive
                            ? 'bg-neutral-900 text-white font-semibold dark:bg-white dark:text-neutral-900'
                            : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 hover:text-neutral-900 dark:hover:text-neutral-100'
                        }`}
                      >
                        <span className="truncate">{item.shortTitle}</span>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </nav>
      </aside>

      {/* Right Documentation Page Viewport */}
      <main
        ref={mainScrollRef}
        className="flex-1 min-w-0 bg-neutral-50/50 dark:bg-neutral-950 lg:h-full lg:overflow-y-auto"
      >
        <article className="max-w-4xl mx-auto px-6 sm:px-10 py-8 flex flex-col gap-8">
          {/* Document Breadcrumb & Header */}
          <header className="pb-6 border-b border-neutral-200 dark:border-neutral-800 flex flex-col gap-2.5">
            <nav
              aria-label="面包屑导航"
              className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400"
            >
              <button
                type="button"
                onClick={() => handleSelectDoc('overview')}
                className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors cursor-pointer"
              >
                PDF 技术百科
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              <span>{activeDoc.groupLabel}</span>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              <span className="text-neutral-900 dark:text-neutral-100 font-medium">
                {activeDoc.shortTitle}
              </span>
            </nav>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 text-balance mt-1">
              {activeDoc.title}
            </h1>

            <div className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
              {activeDoc.standardRef}
            </div>

            <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed mt-1">
              {activeDoc.summary}
            </p>
          </header>

          {/* Sub-page Body */}
          {renderDocContent()}

          {/* Prev / Next Sub-page Pagination */}
          <footer className="mt-4 pt-6 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevDoc ? (
              <button
                type="button"
                onClick={() => handleSelectDoc(prevDoc.id)}
                className="text-left p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-xl transition-colors cursor-pointer flex flex-col gap-1"
              >
                <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <ArrowLeft className="w-3 h-3" />
                  <span>上一篇</span>
                </span>
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                  {prevDoc.title}
                </span>
              </button>
            ) : (
              <div />
            )}

            {nextDoc && (
              <button
                type="button"
                onClick={() => handleSelectDoc(nextDoc.id)}
                className="text-right p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 rounded-xl transition-colors cursor-pointer flex flex-col items-end gap-1"
              >
                <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span>下一篇</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
                <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate max-w-full">
                  {nextDoc.title}
                </span>
              </button>
            )}
          </footer>
        </article>
      </main>
    </div>
  );
};
