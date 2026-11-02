/**
 * Template Generator - Image Export Utility
 *
 * PNG Export: Uses html-to-image to export template renders as PNG images.
 * PDF Export: Uses @react-pdf/renderer for true vector PDFs with selectable text.
 *
 * CRITICAL: Image-to-PDF conversion is FORBIDDEN. Only vector PDF generation allowed.
 */

import React from 'react';
import { toPng } from 'html-to-image';
import type { ResumeLetterProps } from '../templates/TemplateResumeLetterP1';
import type { FifthbellLetterProps } from '../templates/TemplateFifthbellLetter';
import type { GaulattiLetterProps } from '../templates/TemplateGaulattiLetter';
import type { CdCoverProps } from '../templates/TemplateCdCover';
import { fontFaceCss, type TemplateFontAsset } from '../templates/fontContract.ts';

export type ImageExportFailureKind = 'font' | 'external-resource' | 'capture';

export class ImageExportError extends Error {
  readonly kind: ImageExportFailureKind;

  constructor(kind: ImageExportFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.kind = kind;
    this.name = 'ImageExportError';
  }
}

export function imageExportErrorMessage(reason: unknown): string {
  const error = reason instanceof ImageExportError ? reason : classifyCaptureError(reason);
  if (error.kind === 'font') return `PNG export stopped because a declared font is missing or could not load. ${error.message}`;
  if (error.kind === 'external-resource') return `PNG export stopped because an image or external resource cannot be embedded. Upload a local image or use a CORS-enabled source. ${error.message}`;
  return `PNG export could not capture this template. ${error.message}`;
}

function classifyCaptureError(reason: unknown): ImageExportError {
  const message = reason instanceof Error ? reason.message : String(reason || 'Unknown capture failure.');
  if (/font|cssrules|stylesheet/i.test(message)) return new ImageExportError('font', message, { cause: reason });
  if (/image|cors|fetch|resource|network/i.test(message)) return new ImageExportError('external-resource', message, { cause: reason });
  return new ImageExportError('capture', message, { cause: reason });
}

function blobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the font asset.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

async function buildEmbeddedFontCss(fonts: readonly TemplateFontAsset[], ownerDocument: Document): Promise<string> {
  if (!fonts.length) throw new ImageExportError('font', 'The selected template declares no packaged font faces.');
  const dataUrls = new Map<string, string>();
  for (const font of fonts) {
    try {
      const url = new URL(font.url, ownerDocument.baseURI);
      if (url.origin !== window.location.origin) throw new Error(`Font ${font.id} points outside Broadway.`);
      const response = await fetch(url, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Font ${font.id} returned HTTP ${response.status}.`);
      dataUrls.set(font.id, await blobAsDataUrl(await response.blob()));
    } catch (reason) {
      throw new ImageExportError('font', reason instanceof Error ? reason.message : `Font ${font.id} could not load.`, { cause: reason });
    }
  }

  if (ownerDocument.fonts) {
    await ownerDocument.fonts.ready;
    for (const font of fonts) {
      const loaded = await ownerDocument.fonts.load(`${font.style} ${font.weight} 16px "${font.family}"`);
      if (!loaded.length) throw new ImageExportError('font', `Font ${font.family} ${font.weight} ${font.style} is unavailable in the preview.`);
    }
  }
  return fontFaceCss(fonts, dataUrls);
}

/**
 * Wait for all images within a node to complete loading
 */
async function waitForImages(node: HTMLElement): Promise<void> {
  const images = Array.from(node.querySelectorAll('img'));

  const imagePromises = images.map((img) => {
    if (img.complete && img.naturalHeight !== 0) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        img.removeEventListener('load', onLoad);
        img.removeEventListener('error', onError);
      };
      const onLoad = () => {
        clearTimeout(timeout);
        cleanup();
        resolve();
      };
      const onError = () => {
        clearTimeout(timeout);
        cleanup();
        reject(new ImageExportError('external-resource', `Image ${img.currentSrc || img.src || '(unknown)'} failed to load.`));
      };
      const timeout = setTimeout(() => { cleanup(); reject(new ImageExportError('external-resource', `Image ${img.currentSrc || img.src || '(unknown)'} timed out.`)); }, 10000);
      img.addEventListener('load', onLoad, { once: true });
      img.addEventListener('error', onError, { once: true });
    });
  });

  await Promise.all(imagePromises);

  for (const img of images) {
    const source = img.currentSrc || img.src;
    if (!source || source.startsWith('data:') || source.startsWith('blob:')) continue;
    const url = new URL(source, node.ownerDocument.baseURI);
    if (url.origin === window.location.origin) continue;
    try {
      const response = await fetch(url, { credentials: 'omit', mode: 'cors' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch (reason) {
      throw new ImageExportError('external-resource', `External image ${url.hostname} is not embeddable.`, { cause: reason });
    }
  }
}

/**
 * Compose the final PNG: page background colour, the backdrop photo center-cropped to fill the
 * canvas (object-fit: cover), then the transparent capture of everything else on top.
 */
async function compositeBackdrop(backdrop: HTMLImageElement, overlayDataUrl: string, width: number, height: number): Promise<Blob> {
  if (!backdrop.naturalWidth || !backdrop.naturalHeight) throw new ImageExportError('external-resource', 'The cover photo has no pixels to export.');
  const overlay = new Image();
  overlay.src = overlayDataUrl;
  await overlay.decode();

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new ImageExportError('capture', 'The browser could not allocate a canvas for this export size.');

  const body = backdrop.ownerDocument.body;
  context.fillStyle = backdrop.ownerDocument.defaultView?.getComputedStyle(body).backgroundColor || '#000';
  context.fillRect(0, 0, width, height);
  const scale = Math.max(width / backdrop.naturalWidth, height / backdrop.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  context.drawImage(backdrop, (backdrop.naturalWidth - sourceWidth) / 2, (backdrop.naturalHeight - sourceHeight) / 2, sourceWidth, sourceHeight, 0, 0, width, height);
  context.drawImage(overlay, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ImageExportError('capture', 'The browser could not encode the PNG at this size.'))), 'image/png');
    } catch (reason) {
      reject(new ImageExportError('external-resource', 'The cover photo cannot be embedded in the PNG. Upload a local image or use a CORS-enabled source.', { cause: reason }));
    }
  });
}

/**
 * Resolve the actual capture target for a preview node.
 * Handlebars templates render inside an iframe, so we capture the iframe body
 * instead of the wrapper div. React templates render directly and are returned as-is.
 */
function resolveCaptureTarget(node: HTMLElement): HTMLElement {
  const iframe = node.querySelector('iframe');
  if (iframe && iframe.contentDocument && iframe.contentDocument.body) {
    return iframe.contentDocument.body;
  }
  return node;
}

/**
 * Export a DOM node to PNG with exact dimensions
 *
 * @param node - The HTML element to capture
 * @param filename - Desired filename for the download
 * @param width - Output width in pixels
 * @param height - Output height in pixels
 */
export async function exportNodeToPng(
  node: HTMLElement,
  filename: string = 'template.png',
  width: number = node.offsetWidth,
  height: number = node.offsetHeight,
  fonts: readonly TemplateFontAsset[]
): Promise<void> {
  try {
    const targetNode = resolveCaptureTarget(node);
    const fontEmbedCSS = await buildEmbeddedFontCss(fonts, targetNode.ownerDocument);

    // Wait for fonts to load - CRITICAL for proper text rendering.
    // Handlebars templates render inside an iframe, so also wait for iframe fonts.
    const fontPromises: Array<Promise<unknown>> = [];
    if (document.fonts && document.fonts.ready) {
      fontPromises.push(document.fonts.ready);
    }
    const iframe = node.querySelector('iframe');
    if (iframe && iframe.contentDocument && iframe.contentDocument.fonts && iframe.contentDocument.fonts.ready) {
      fontPromises.push(iframe.contentDocument.fonts.ready);
    }
    await Promise.all(fontPromises);

    // Wait for images to load
    await waitForImages(targetNode);

    // A full-bleed photo marked data-export-backdrop is painted on a canvas instead of inside the
    // SVG capture, where a large photo can be dropped silently. Everything else is captured as usual.
    const backdrop = targetNode.querySelector<HTMLImageElement>('img[data-export-backdrop]');
    const captureOptions = {
      width,
      height,
      pixelRatio: 1,
      fontEmbedCSS,
      ...(backdrop ? { filter: (domNode: HTMLElement) => domNode !== backdrop, style: { background: 'transparent' } } : {})
    };

    // CRITICAL: Do a first render pass to trigger all image loads and state updates
    // This ensures React state (like dominant color from onLoad) is fully updated
    await toPng(targetNode, { ...captureOptions, cacheBust: false });

    // Wait for React to flush all state updates
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Now capture the final render with all state updates applied
    const dataUrl = await toPng(targetNode, {
      ...captureOptions,
      cacheBust: true,
      // Include external fonts and resources
      includeQueryParams: true,
      // Custom fetch function to handle CORS for external images
      fetchRequestInit: {
        mode: 'cors',
        credentials: 'omit'
      }
    });

    const blob = backdrop ? await compositeBackdrop(backdrop, dataUrl, width, height) : await (await fetch(dataUrl)).blob();

    // Convert to blob and download
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;

    document.body.appendChild(link);
    link.click();

    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Export failed:', error);
    throw error instanceof ImageExportError ? error : classifyCaptureError(error);
  }
}

/**
 * Generate a true vector PDF using @react-pdf/renderer.
 *
 * Produces paginated US Letter output with selectable text and embedded fonts.
 * Data comes from the props argument passed by the caller.
 *
 * Uses dynamic imports so @react-pdf/renderer is only loaded in the browser,
 * never on the server.
 *
 * CRITICAL: This is the ONLY way to generate resume PDFs. Raster image-to-PDF
 * conversion is FORBIDDEN.
 *
 * @param props    - Resume data to render in the PDF
 * @param filename - Download filename (`.pdf` extension added if missing)
 */
export async function generateResumePdf(props: ResumeLetterProps, filename: string = 'resume.pdf'): Promise<void> {
  // Dynamic imports keep @react-pdf/renderer out of the SSR bundle and allow
  // the heavy renderer to be code-split / lazy-loaded on first use.
  const [{ pdf }, { ResumeLetterPdf }] = await Promise.all([import('@react-pdf/renderer'), import('../pdf/ResumeLetterPdf')]);

  // Pass the props to ResumeLetterPdf
  const element = React.createElement(ResumeLetterPdf, props);
  const blob = await pdf(element as Parameters<typeof pdf>[0]).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function generateFifthbellLetterPdf(props: FifthbellLetterProps, filename: string = 'fifthbell-letter.pdf'): Promise<void> {
  const [{ pdf }, { FifthbellLetterPdf }] = await Promise.all([import('@react-pdf/renderer'), import('../pdf/FifthbellLetterPdf')]);

  const element = React.createElement(FifthbellLetterPdf, props);
  const blob = await pdf(element as Parameters<typeof pdf>[0]).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function generateGaulattiLetterPdf(props: GaulattiLetterProps, filename: string = 'gaulatti-letter.pdf'): Promise<void> {
  const [{ pdf }, { GaulattiLetterPdf }] = await Promise.all([import('@react-pdf/renderer'), import('../pdf/GaulattiLetterPdf')]);
  const blob = await pdf(React.createElement(GaulattiLetterPdf, props) as Parameters<typeof pdf>[0]).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Print-size PDF with vector text and the editable background image. */
export async function generateCdCoverPdf(node: HTMLElement, props: CdCoverProps, filename: string = 'cd-cover.pdf'): Promise<void> {
  const target = resolveCaptureTarget(node);
  await waitForImages(target);
  const image = target.querySelector<HTMLImageElement>('img.cover-image');
  if (!image || !image.naturalWidth || !image.naturalHeight) throw new ImageExportError('external-resource', 'The CD cover image did not load.');

  // Bake the preview's image shade into the background. React-PDF's SVG gradient
  // renders darker than the browser's CSS gradient, while typography stays vector.
  const canvas = document.createElement('canvas');
  canvas.width = 1500;
  canvas.height = 1500;
  const context = canvas.getContext('2d');
  if (!context) throw new ImageExportError('capture', 'The browser could not prepare the cover image.');
  const crop = Math.min(image.naturalWidth, image.naturalHeight);
  context.drawImage(image, (image.naturalWidth - crop) / 2, (image.naturalHeight - crop) / 2, crop, crop, 0, 0, 1500, 1500);
  const shade = context.createLinearGradient(0, 0, 0, 1500);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  shade.addColorStop(0.3, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(0.48, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.88)');
  context.fillStyle = shade;
  context.fillRect(0, 0, 1500, 1500);
  let backgroundDataUrl: string;
  try {
    backgroundDataUrl = canvas.toDataURL('image/png');
  } catch (reason) {
    throw new ImageExportError('external-resource', 'The cover image cannot be embedded in a print PDF. Upload a local image or use a CORS-enabled source.', { cause: reason });
  }

  const [{ pdf }, { CdCoverPdf }] = await Promise.all([import('@react-pdf/renderer'), import('../pdf/CdCoverPdf')]);
  const element = React.createElement(CdCoverPdf, { ...props, backgroundDataUrl });
  const blob = await pdf(element as Parameters<typeof pdf>[0]).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
