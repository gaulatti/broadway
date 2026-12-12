/**
 * Text metrics for resume pagination.
 *
 * Pagination runs before anything is rendered (the same plan drives the live
 * preview and the @react-pdf export), so it cannot measure the DOM. Instead it
 * word-wraps text against the real advance widths of the packaged fonts.
 *
 * Widths are in 1/10000 em and were measured with canvas `measureText` against
 * the @fontsource files Broadway ships (Libre Franklin 400/500, Encode Sans 500).
 * Kerning is ignored, which only ever makes the estimate slightly wider.
 */

export type ResumeFontFace = 'body' | 'bodyMedium' | 'display';

const CHARS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~•·–—’“”éáíóúñü…';

const WIDTHS: Record<ResumeFontFace, number[]> = {
  body: [
    2140, 2440, 4090, 6030, 6050, 9160, 7780, 2400, 2860, 2860, 3800, 5570, 2120, 3810, 2090, 3420, 6880, 4650, 5990, 6410, 6490, 6540, 6610, 5990, 6680,
    6580, 2090, 2290, 5440, 5570, 5440, 5230, 8340, 7270, 6990, 7070, 7220, 6280, 6010, 7390, 7350, 2900, 4180, 7010, 6020, 9060, 7570, 7640, 6900, 7650,
    6960, 6410, 6450, 7090, 7070, 10450, 6880, 6750, 6310, 2870, 3420, 2870, 4760, 5180, 2850, 5480, 5990, 5420, 5990, 5810, 3790, 6020, 5840, 2390, 2390,
    5640, 2390, 9060, 5840, 5990, 5970, 5990, 3830, 5120, 3870, 5790, 5470, 7960, 5440, 5300, 4820, 3050, 2610, 3050, 5680, 3110, 2010, 5580, 8800, 2220,
    3980, 3990, 5810, 5480, 2390, 5990, 5790, 5840, 5790, 7490
  ],
  bodyMedium: [
    2120, 2510, 4280, 6030, 6210, 9250, 7970, 2420, 2940, 2940, 4070, 5650, 2250, 3810, 2220, 3490, 6940, 4790, 6130, 6490, 6610, 6610, 6690, 6060, 6730,
    6660, 2220, 2380, 5540, 5650, 5540, 5270, 8340, 7410, 7070, 7120, 7310, 6360, 6110, 7430, 7400, 2980, 4270, 7140, 6100, 9190, 7570, 7670, 6980, 7680,
    7040, 6520, 6560, 7130, 7150, 10570, 7010, 6940, 6470, 2960, 3490, 2960, 4760, 5260, 2920, 5520, 6020, 5450, 6020, 5820, 3860, 6110, 5880, 2470, 2470,
    5760, 2480, 9100, 5880, 5990, 6010, 6020, 3960, 5170, 4010, 5830, 5550, 8030, 5590, 5410, 4930, 3240, 2580, 3240, 5810, 3200, 2160, 5660, 8890, 2280,
    4190, 4210, 5820, 5520, 2470, 5990, 5830, 5880, 5830, 7930
  ],
  display: [
    2465, 2650, 4015, 5935, 5450, 9610, 7645, 2180, 3380, 3380, 4725, 5415, 2450, 4300, 2450, 3345, 6380, 3810, 5065, 5175, 6045, 5230, 5905, 4825, 6380,
    5905, 2450, 2450, 5415, 5415, 5415, 4655, 9850, 6910, 6405, 5885, 7155, 5965, 5760, 6855, 7350, 2640, 2640, 6325, 5475, 8980, 7460, 7385, 6290, 7385,
    6645, 5450, 6045, 7205, 6750, 10830, 6540, 6045, 5895, 3380, 3355, 3380, 5935, 5745, 5395, 5285, 5800, 4510, 5800, 5270, 3715, 5800, 5815, 2460, 2460,
    5405, 2455, 8645, 5815, 5700, 5800, 5800, 3750, 4625, 3890, 5765, 5455, 8645, 5225, 5455, 4740, 3580, 2535, 3580, 5415, 3630, 2450, 4500, 9000, 2450,
    4440, 4440, 5270, 5285, 2460, 5700, 5765, 5815, 5765, 7155
  ]
};

/** Characters outside the table are treated as a wide capital, so unknown glyphs over-estimate. */
const FALLBACK_WIDTH = 7500;

const INDEX = new Map(Array.from(CHARS).map((char, index) => [char, index]));

export interface ResumeTextStyle {
  fontSize: number;
  face: ResumeFontFace;
  letterSpacing?: number;
  uppercase?: boolean;
}

export const measureResumeText = (text: string, style: ResumeTextStyle) => {
  const table = WIDTHS[style.face];
  const value = style.uppercase ? text.toUpperCase() : text;
  let units = 0;
  let count = 0;
  for (const char of value) {
    const index = INDEX.get(char);
    units += index === undefined ? FALLBACK_WIDTH : table[index];
    count += 1;
  }
  return (units / 10000) * style.fontSize + count * (style.letterSpacing || 0);
};

/**
 * Greedy word wrap at spaces, matching `word-break: keep-all; overflow-wrap: normal`.
 * Words are never split, so a word wider than the line occupies a line of its own.
 */
export const countResumeLines = (text: string, maxWidth: number, style: ResumeTextStyle) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return 0;
  }
  const space = measureResumeText(' ', style);
  let lines = 1;
  let lineWidth = 0;
  for (const word of words) {
    const wordWidth = measureResumeText(word, style);
    if (lineWidth === 0) {
      lineWidth = wordWidth;
    } else if (lineWidth + space + wordWidth <= maxWidth) {
      lineWidth += space + wordWidth;
    } else {
      lines += 1;
      lineWidth = wordWidth;
    }
  }
  return lines;
};
