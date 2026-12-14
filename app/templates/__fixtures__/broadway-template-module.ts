/**
 * Fictional broadway-template/1 package module used by packageTemplates.test.ts.
 * All text is invented. Fonts are file: URLs into the installed @fontsource packages.
 */

import { createElement } from 'react';

import type { BroadwayTemplateModule } from '../packageTemplates.ts';

const encodeSansBold = new URL('../../../node_modules/@fontsource/encode-sans/files/encode-sans-latin-700-normal.woff2', import.meta.url).href;
const libreFranklinRegular = new URL('../../../node_modules/@fontsource/libre-franklin/files/libre-franklin-latin-400-normal.woff2', import.meta.url).href;

const escapeHtml = (value: unknown) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function FixtureCard(props: { headline: string; image: string }) {
  return createElement('article', null, createElement('h1', null, props.headline), createElement('img', { src: props.image, alt: '' }));
}

const fixtureModule: BroadwayTemplateModule = {
  BROADWAY_TEMPLATE_CONTRACT: 'broadway-template/1',
  templates: [
    {
      id: 'fixture_bulletin_html',
      name: 'Fixture Bulletin',
      width: 800,
      height: 600,
      presentation: { galleryScale: 0.25, previewScale: 0.5 },
      fonts: [{ id: 'encode-sans-700', family: 'Fixture Sans', style: 'normal', weight: 700, url: encodeSansBold }],
      inputSchema: {
        type: 'object',
        properties: {
          headline: { type: 'string', title: 'Headline', 'x-broadway-kind': 'text', 'x-broadway-placeholder': 'Fictional headline' },
          summary: { type: 'string', title: 'Summary', 'x-broadway-kind': 'textarea', 'x-broadway-rows': 4 },
          edition: { type: 'integer', title: 'Edition', 'x-broadway-kind': 'number', minimum: 1, maximum: 99, multipleOf: 1 },
          printedOn: { type: 'string', title: 'Printed on', 'x-broadway-kind': 'date' },
          photo: { type: 'string', title: 'Photo', 'x-broadway-kind': 'image' },
        },
      },
      defaultProps: { headline: 'Fictional Headline', summary: 'Fictional summary text.', edition: 1, printedOn: '2026-01-01', photo: '' },
      render: {
        kind: 'html',
        renderHtml: (props) =>
          `<!doctype html><html><head><meta charset="utf-8"><title>Fixture</title></head><body><h1>${escapeHtml(props.headline)}</h1><p>${escapeHtml(props.summary)}</p><p>No. ${escapeHtml(props.edition)} · ${escapeHtml(props.printedOn)}</p></body></html>`,
      },
    },
    {
      id: 'fixture_card_react',
      name: 'Fixture Card',
      width: 600,
      height: 400,
      presentation: { galleryScale: 0.4, previewScale: 0.6 },
      fonts: [{ id: 'libre-franklin-400', family: 'Fixture Text', style: 'normal', weight: 400, url: libreFranklinRegular }],
      inputSchema: {
        type: 'object',
        properties: {
          headline: { type: 'string', title: 'Card headline', 'x-broadway-kind': 'text' },
          photo: { type: 'string', title: 'Card photo', 'x-broadway-kind': 'image' },
        },
      },
      defaultProps: { headline: 'Fictional Card', photo: '' },
      render: { kind: 'react', Component: FixtureCard },
    },
  ],
};

export default fixtureModule;
