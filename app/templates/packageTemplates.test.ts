import assert from 'node:assert/strict';
import { createElement } from 'react';
import test from 'node:test';

import fixtureModule from './__fixtures__/broadway-template-module.ts';
import {
  adaptBroadwayTemplates,
  inputSchemaToFields,
  PackageTemplateContractError,
  preferPackagedTemplates,
  type BroadwayTemplateModule,
  type PackageTemplateEntry,
} from './packageTemplates.ts';
import { validateTemplateFontContract } from './fontContract.ts';
import type { TemplateDefinition } from './types.ts';

const PACKAGE = 'fixture-package';
const factory = (type: 'iframe', props: Record<string, unknown>) => createElement(type, props);

// Copies the data each case mutates; render functions are shared (structuredClone cannot copy functions).
function cloneFixture(): { BROADWAY_TEMPLATE_CONTRACT: string; templates: PackageTemplateEntry[] } {
  return {
    BROADWAY_TEMPLATE_CONTRACT: fixtureModule.BROADWAY_TEMPLATE_CONTRACT,
    templates: fixtureModule.templates.map((t) => ({
      ...t,
      presentation: { ...t.presentation },
      fonts: t.fonts.map((f) => ({ ...f })),
      inputSchema: {
        type: 'object' as const,
        properties: Object.fromEntries(Object.entries(t.inputSchema.properties).map(([key, value]) => [key, { ...value }])),
      },
      defaultProps: { ...t.defaultProps },
    })),
  };
}

function expectContractError(run: () => unknown, packageName: string, templateId: string | undefined, pattern?: RegExp) {
  assert.throws(run, (error: unknown) => {
    assert.ok(error instanceof PackageTemplateContractError, `expected PackageTemplateContractError, got ${String(error)}`);
    assert.equal(error.packageName, packageName);
    assert.equal(error.templateId, templateId);
    assert.match(error.message, new RegExp(packageName));
    if (templateId !== undefined) assert.match(error.message, new RegExp(templateId));
    if (pattern) assert.match(error.message, pattern);
    return true;
  });
}

function localStub(id: string, galleryScale: number, previewScale: number): TemplateDefinition {
  return {
    id,
    name: `Local ${id}`,
    Component: () => null,
    defaultProps: {},
    fields: [],
    width: 100,
    height: 100,
    galleryScale,
    previewScale,
    fonts: [],
  };
}

test('adapts the fictional fixture into two font-contract-valid definitions', () => {
  const templates = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  assert.deepEqual(templates.map((t) => t.id), ['fixture_bulletin_html', 'fixture_card_react']);
  validateTemplateFontContract(templates);

  const [bulletin, card] = templates;
  assert.equal(bulletin.name, 'Fixture Bulletin');
  assert.equal(bulletin.width, 800);
  assert.equal(bulletin.height, 600);
  assert.equal(bulletin.galleryScale, 0.25);
  assert.equal(bulletin.previewScale, 0.5);
  assert.equal(card.galleryScale, 0.4);
  assert.equal(card.previewScale, 0.6);
  assert.deepEqual(bulletin.fonts.map((f) => f.owner), [PACKAGE]);
  assert.match(bulletin.fonts[0].url, /^file:.*encode-sans-latin-700-normal\.woff2$/);
  assert.match(card.fonts[0].url, /^file:.*libre-franklin-latin-400-normal\.woff2$/);
});

test('maps all five field kinds with label, placeholder, rows and min/max/step', () => {
  const [bulletin, card] = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  assert.deepEqual(bulletin.fields, [
    { key: 'headline', label: 'Headline', type: 'text', placeholder: 'Fictional headline' },
    { key: 'summary', label: 'Summary', type: 'textarea', rows: 4 },
    { key: 'edition', label: 'Edition', type: 'number', min: 1, max: 99, step: 1 },
    { key: 'printedOn', label: 'Printed on', type: 'date' },
    { key: 'photo', label: 'Photo', type: 'image' },
  ]);
  assert.deepEqual(card.fields.map((f) => f.type), ['text', 'image']);
});

test('inputSchemaToFields rejects an unsupported kind naming package and property', () => {
  const schema = { type: 'object', properties: { color: { type: 'string', title: 'Color', 'x-broadway-kind': 'color' } } };
  expectContractError(() => inputSchemaToFields(PACKAGE, 'tpl', schema), PACKAGE, 'tpl', /"color"/);
});

test('renders html templates through an iframe whose srcDoc carries the packaged @font-face', () => {
  const [bulletin] = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  const element = bulletin.Component({ ...bulletin.defaultProps, headline: 'Fictional <b>' }) as unknown as { type: string; props: { srcDoc: string; title: string } };
  assert.equal(element.type, 'iframe');
  assert.equal(element.props.title, 'Fixture Bulletin');
  assert.match(element.props.srcDoc, /<head><style>@font-face\{font-family:'Fixture Sans'/);
  assert.match(element.props.srcDoc, /encode-sans-latin-700-normal\.woff2/);
  assert.match(element.props.srcDoc, /Fictional &lt;b&gt;/);
});

test('passes react templates through unchanged', () => {
  const [, card] = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  const fixtureCard = fixtureModule.templates[1].render;
  assert.equal(fixtureCard.kind, 'react');
  assert.equal(card.Component, fixtureCard.Component);
});

test('html templates need an element factory', () => {
  expectContractError(() => adaptBroadwayTemplates(PACKAGE, fixtureModule), PACKAGE, 'fixture_bulletin_html', /element factory/);
});

test('throws a package- and id-identifying error for each invalid module or template', () => {
  const wrongContract = { ...cloneFixture(), BROADWAY_TEMPLATE_CONTRACT: 'broadway-template/2' };
  expectContractError(() => adaptBroadwayTemplates(PACKAGE, wrongContract, { createElement: factory }), PACKAGE, undefined, /broadway-template\/1/);

  // Each case mutates one template (index into the fixture) and must name that template's id.
  const cases: Array<[string, number, (t: PackageTemplateEntry) => void, RegExp]> = [
    ['cross-origin font', 0, (t) => { t.fonts = [{ ...t.fonts[0], url: 'https://cdn.fifthbell.com/x.woff2' }]; }, /not a packaged local asset/],
    ['font url not woff2', 0, (t) => { t.fonts = [{ ...t.fonts[0], url: 'file:///x.woff' }]; }, /must end in \.woff2/],
    ['missing title', 0, (t) => { delete (t.inputSchema.properties.headline as { title?: string }).title; }, /needs a non-empty title/],
    ['unsupported kind', 0, (t) => { (t.inputSchema.properties.headline as { 'x-broadway-kind': string })['x-broadway-kind'] = 'color'; }, /unsupported field kind/],
    ['undeclared default', 0, (t) => { t.defaultProps = { ...t.defaultProps, extra: 'x' }; }, /"extra" is not declared/],
    ['wrong default type', 0, (t) => { t.defaultProps = { ...t.defaultProps, edition: 'one' }; }, /"edition" must be integer/],
    ['bad style', 1, (t) => { t.fonts = [{ ...t.fonts[0], style: 'oblique' as 'normal' }]; }, /style must be normal or italic/],
    ['bad presentation', 1, (t) => { t.presentation = { galleryScale: 0, previewScale: 1 }; }, /presentation must give/],
    ['bad dimensions', 1, (t) => { t.width = 0; }, /width and height/],
  ];

  for (const [, index, mutate, pattern] of cases) {
    const module = cloneFixture();
    mutate(module.templates[index]);
    expectContractError(() => adaptBroadwayTemplates(PACKAGE, module, { createElement: factory }), PACKAGE, module.templates[index].id, pattern);
  }

  const missingId = cloneFixture();
  (missingId.templates[0] as { id?: string }).id = '';
  expectContractError(() => adaptBroadwayTemplates(PACKAGE, missingId, { createElement: factory }), PACKAGE, undefined, /non-empty id/);
});

test('preferPackagedTemplates replaces in place with local scales, appends new ids, and keeps untouched locals', () => {
  const [bulletin, card] = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  const localA = localStub('local_a', 0.3, 0.7);
  const localB = localStub('fixture_card_react', 0.9, 0.11);
  const localC = localStub('local_c', 0.2, 0.2);

  const merged = preferPackagedTemplates(PACKAGE, [localA, localB, localC], [bulletin, card]);
  assert.deepEqual(merged.map((t) => t.id), ['local_a', 'fixture_card_react', 'local_c', 'fixture_bulletin_html']);

  assert.equal(merged[0], localA);
  assert.equal(merged[2], localC);

  const replaced = merged[1];
  assert.equal(replaced.Component, card.Component);
  assert.equal(replaced.galleryScale, 0.9);
  assert.equal(replaced.previewScale, 0.11);

  const appended = merged[3];
  assert.equal(appended.galleryScale, 0.25);
  assert.equal(appended.previewScale, 0.5);
});

test('preferPackagedTemplates rejects duplicate packaged ids naming package and id', () => {
  const [bulletin] = adaptBroadwayTemplates(PACKAGE, fixtureModule, { createElement: factory });
  expectContractError(() => preferPackagedTemplates(PACKAGE, [], [bulletin, bulletin]), PACKAGE, 'fixture_bulletin_html', /duplicated/);
});

test('preferPackagedTemplates with no packaged templates returns the locals unchanged', () => {
  const locals: TemplateDefinition[] = [localStub('one', 0.1, 0.1), localStub('two', 0.2, 0.2)];
  const merged = preferPackagedTemplates(PACKAGE, locals, []);
  assert.equal(merged.length, 2);
  assert.equal(merged[0], locals[0]);
  assert.equal(merged[1], locals[1]);
});

test('the fixture is typed as a broadway-template/1 module', () => {
  const typed: BroadwayTemplateModule = fixtureModule;
  assert.equal(typed.BROADWAY_TEMPLATE_CONTRACT, 'broadway-template/1');
});
