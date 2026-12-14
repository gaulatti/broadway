/**
 * Package template adapter (broadway-template/1).
 *
 * Converts a template package module into validated TemplateDefinitions. The adapter imports no
 * package modules: rendering of html templates goes through an element factory supplied by the caller.
 */

import type { FieldDef, FieldType, TemplateDefinition } from './types.ts';
import { fontFaceCss, validateTemplateFontContract, type TemplateFontAsset } from './fontContract.ts';

export const BROADWAY_TEMPLATE_CONTRACT = 'broadway-template/1';

export type PackageFieldKind = 'text' | 'textarea' | 'number' | 'date' | 'image';

const FIELD_KINDS: readonly PackageFieldKind[] = ['text', 'textarea', 'number', 'date', 'image'];

/** One declared input. `title` is the label; x-broadway-* keys carry the form metadata. */
export interface PackageInputProperty {
  type: 'string' | 'number' | 'integer';
  title: string;
  'x-broadway-kind': PackageFieldKind;
  'x-broadway-placeholder'?: string;
  'x-broadway-rows'?: number;
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
}

export interface PackageInputSchema {
  type: 'object';
  properties: Record<string, PackageInputProperty>;
}

/** Font faces declared by a package. The owner is always the package name and is not declared by the module. */
export type PackageFontAsset = Omit<TemplateFontAsset, 'owner'>;

export type PackageRender =
  | { kind: 'react'; Component: React.FC<any> }
  | { kind: 'html'; renderHtml: (props: Record<string, unknown>) => string };

export interface PackageTemplateEntry {
  id: string;
  name: string;
  width: number;
  height: number;
  presentation: { galleryScale: number; previewScale: number };
  fonts: readonly PackageFontAsset[];
  inputSchema: PackageInputSchema;
  defaultProps: Record<string, unknown>;
  render: PackageRender;
}

export interface BroadwayTemplateModule {
  BROADWAY_TEMPLATE_CONTRACT: string;
  templates: readonly PackageTemplateEntry[];
}

/** Creates the iframe element that hosts an html template. Supplied by the caller (for example React.createElement). */
export type HtmlFrameElementFactory = (type: 'iframe', props: Record<string, unknown>) => React.ReactElement;

export interface AdaptOptions {
  createElement?: HtmlFrameElementFactory;
}

export class PackageTemplateContractError extends Error {
  readonly packageName: string;
  readonly templateId: string | undefined;

  constructor(packageName: string, templateId: string | undefined, detail: string) {
    super(templateId === undefined ? `Package "${packageName}": ${detail}` : `Package "${packageName}" template "${templateId}": ${detail}`);
    this.name = 'PackageTemplateContractError';
    this.packageName = packageName;
    this.templateId = templateId;
  }
}

const contractError = (packageName: string, templateId: string | undefined, detail: string) => new PackageTemplateContractError(packageName, templateId, detail);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isPositiveInteger = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0;
const isPositiveNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Maps a package input schema to Broadway field definitions, in declaration order. */
export function inputSchemaToFields(packageName: string, templateId: string, schema: unknown): Array<FieldDef<Record<string, unknown>>> {
  if (!isRecord(schema) || schema.type !== 'object' || !isRecord(schema.properties)) {
    throw contractError(packageName, templateId, 'inputSchema must be an object schema with properties.');
  }

  return Object.entries(schema.properties).map(([key, raw]) => {
    if (!isRecord(raw)) throw contractError(packageName, templateId, `property "${key}" must be an object.`);

    const kind = raw['x-broadway-kind'];
    if (typeof kind !== 'string' || !FIELD_KINDS.includes(kind as PackageFieldKind)) {
      throw contractError(packageName, templateId, `property "${key}" has unsupported field kind "${String(kind)}".`);
    }
    const jsonType = raw.type;
    const allowedJsonTypes = kind === 'number' ? ['number', 'integer'] : ['string'];
    if (typeof jsonType !== 'string' || !allowedJsonTypes.includes(jsonType)) {
      throw contractError(packageName, templateId, `property "${key}" kind "${kind}" requires JSON type ${allowedJsonTypes.join(' or ')}.`);
    }
    if (!isNonEmptyString(raw.title)) throw contractError(packageName, templateId, `property "${key}" needs a non-empty title (label).`);

    const field: FieldDef<Record<string, unknown>> = { key, label: raw.title, type: kind as FieldType };
    if (raw['x-broadway-placeholder'] !== undefined) {
      if (typeof raw['x-broadway-placeholder'] !== 'string') throw contractError(packageName, templateId, `property "${key}" placeholder must be a string.`);
      field.placeholder = raw['x-broadway-placeholder'];
    }
    if (raw['x-broadway-rows'] !== undefined) {
      if (!isPositiveInteger(raw['x-broadway-rows'])) throw contractError(packageName, templateId, `property "${key}" rows must be a positive integer.`);
      field.rows = raw['x-broadway-rows'];
    }
    if (raw.minimum !== undefined) {
      if (typeof raw.minimum !== 'number' || !Number.isFinite(raw.minimum)) throw contractError(packageName, templateId, `property "${key}" minimum must be a finite number.`);
      field.min = raw.minimum;
    }
    if (raw.maximum !== undefined) {
      if (typeof raw.maximum !== 'number' || !Number.isFinite(raw.maximum)) throw contractError(packageName, templateId, `property "${key}" maximum must be a finite number.`);
      field.max = raw.maximum;
    }
    if (raw.multipleOf !== undefined) {
      if (!isPositiveNumber(raw.multipleOf)) throw contractError(packageName, templateId, `property "${key}" multipleOf must be a positive number.`);
      field.step = raw.multipleOf;
    }
    return field;
  });
}

function validateDefaultProps(packageName: string, templateId: string, properties: Record<string, PackageInputProperty>, defaults: unknown): void {
  if (!isRecord(defaults)) throw contractError(packageName, templateId, 'defaultProps must be an object.');
  for (const key of Object.keys(defaults)) {
    if (!Object.hasOwn(properties, key)) throw contractError(packageName, templateId, `defaultProps "${key}" is not declared in inputSchema.`);
  }
  for (const [key, property] of Object.entries(properties)) {
    if (!Object.hasOwn(defaults, key)) throw contractError(packageName, templateId, `defaultProps "${key}" is missing.`);
    const value = defaults[key];
    const matches = property.type === 'integer' ? Number.isInteger(value) : typeof value === property.type;
    if (!matches) throw contractError(packageName, templateId, `defaultProps "${key}" must be ${property.type}.`);
  }
}

function injectFontStyle(html: string, style: string): string {
  const head = /<head\b[^>]*>/i.exec(html);
  if (!head) return style + html;
  const at = head.index + head[0].length;
  return html.slice(0, at) + style + html.slice(at);
}

function validateFonts(packageName: string, templateId: string, fonts: unknown): TemplateFontAsset[] {
  if (!Array.isArray(fonts)) throw contractError(packageName, templateId, 'fonts must be an array.');
  const owned: TemplateFontAsset[] = fonts.map((font) => {
    if (!isRecord(font)) throw contractError(packageName, templateId, 'each font must be an object.');
    if (font.style !== 'normal' && font.style !== 'italic') throw contractError(packageName, templateId, `font "${String(font.id)}" style must be normal or italic.`);
    if (typeof font.url !== 'string' || !font.url.trim().toLowerCase().endsWith('.woff2')) {
      throw contractError(packageName, templateId, `font "${String(font.id)}" url must end in .woff2.`);
    }
    return { ...(font as unknown as TemplateFontAsset), owner: packageName };
  });
  try {
    validateTemplateFontContract([{ id: templateId, fonts: owned }]);
  } catch (error) {
    throw contractError(packageName, templateId, error instanceof Error ? error.message : String(error));
  }
  return owned;
}

/** Adapts a broadway-template/1 module into validated TemplateDefinitions. Throws PackageTemplateContractError. */
export function adaptBroadwayTemplates(packageName: string, module: unknown, options: AdaptOptions = {}): TemplateDefinition[] {
  if (!isRecord(module)) throw contractError(packageName, undefined, 'module must export an object.');
  if (module.BROADWAY_TEMPLATE_CONTRACT !== BROADWAY_TEMPLATE_CONTRACT) {
    throw contractError(packageName, undefined, `BROADWAY_TEMPLATE_CONTRACT must be "${BROADWAY_TEMPLATE_CONTRACT}".`);
  }
  if (!Array.isArray(module.templates)) throw contractError(packageName, undefined, 'templates must be an array.');

  return module.templates.map((entry: unknown) => {
    if (!isRecord(entry) || !isNonEmptyString(entry.id)) throw contractError(packageName, undefined, 'every template needs a non-empty id.');
    const id = entry.id;
    if (!isNonEmptyString(entry.name)) throw contractError(packageName, id, 'name must be a non-empty string.');
    if (!isPositiveInteger(entry.width) || !isPositiveInteger(entry.height)) throw contractError(packageName, id, 'width and height must be positive integers.');

    const presentation = entry.presentation;
    if (!isRecord(presentation) || !isPositiveNumber(presentation.galleryScale) || !isPositiveNumber(presentation.previewScale)) {
      throw contractError(packageName, id, 'presentation must give positive galleryScale and previewScale.');
    }

    const fonts = validateFonts(packageName, id, entry.fonts);

    if (!isRecord(entry.inputSchema)) throw contractError(packageName, id, 'inputSchema must be an object schema.');
    const fields = inputSchemaToFields(packageName, id, entry.inputSchema);
    const properties = (entry.inputSchema as { properties: Record<string, PackageInputProperty> }).properties;
    validateDefaultProps(packageName, id, properties, entry.defaultProps);
    const defaultProps = entry.defaultProps as Record<string, unknown>;

    const render = entry.render;
    if (!isRecord(render)) throw contractError(packageName, id, 'render must be an object.');
    let Component: TemplateDefinition['Component'];
    if (render.kind === 'react') {
      if (typeof render.Component !== 'function') throw contractError(packageName, id, 'react render needs a Component function.');
      Component = render.Component as TemplateDefinition['Component'];
    } else if (render.kind === 'html') {
      if (typeof render.renderHtml !== 'function') throw contractError(packageName, id, 'html render needs a renderHtml function.');
      const createElement = options.createElement;
      if (!createElement) throw contractError(packageName, id, 'html templates need an element factory in adapter options.');
      const renderHtml = render.renderHtml as (props: Record<string, unknown>) => string;
      const style = `<style>${fontFaceCss(fonts)}</style>`;
      const { name, width, height } = entry as { name: string; width: number; height: number };
      Component = (props: Record<string, unknown>) =>
        createElement('iframe', {
          title: name,
          width,
          height,
          style: { border: 0, width, height },
          srcDoc: injectFontStyle(renderHtml(props), style),
        });
    } else {
      throw contractError(packageName, id, `render kind "${String(render.kind)}" is not supported.`);
    }

    return {
      id,
      name: entry.name,
      Component,
      defaultProps: defaultProps as TemplateDefinition['defaultProps'],
      fields: fields as TemplateDefinition['fields'],
      width: entry.width,
      height: entry.height,
      galleryScale: presentation.galleryScale,
      previewScale: presentation.previewScale,
      fonts,
    };
  });
}

/**
 * Merges packaged templates over local ones. A packaged id that matches a local template takes the local
 * position and local scales; an unmatched packaged id is appended with its own presentation. Locals without
 * a packaged match are returned unchanged.
 */
export function preferPackagedTemplates(packageName: string, localTemplates: readonly TemplateDefinition[], packagedTemplates: readonly TemplateDefinition[]): TemplateDefinition[] {
  const packagedById = new Map<string, TemplateDefinition>();
  for (const template of packagedTemplates) {
    if (packagedById.has(template.id)) throw contractError(packageName, template.id, 'is duplicated in the packaged templates.');
    packagedById.set(template.id, template);
  }

  const consumed = new Set<string>();
  const result: TemplateDefinition[] = [];
  for (const local of localTemplates) {
    const packaged = packagedById.get(local.id);
    if (!packaged) {
      result.push(local);
      continue;
    }
    consumed.add(local.id);
    result.push({ ...packaged, galleryScale: local.galleryScale, previewScale: local.previewScale });
  }
  for (const template of packagedTemplates) {
    if (!consumed.has(template.id)) result.push(template);
  }
  return result;
}
