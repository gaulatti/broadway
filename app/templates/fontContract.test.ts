import assert from 'node:assert/strict';
import test from 'node:test';

import { fontFaceCss, isPackagedFontUrl, TemplateFontContractError, validateTemplateFontContract, type TemplateFontAsset } from './fontContract.ts';

const localFont: TemplateFontAsset = { id: 'display-700', family: 'Display', style: 'normal', weight: 700, url: '/assets/display.woff2', owner: 'test-package' };

function withPageLocation<T>(origin: string, run: () => T): T {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', { value: { origin }, configurable: true, writable: true });
  try {
    return run();
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'location', descriptor);
    else delete (globalThis as { location?: unknown }).location;
  }
}

test('rejects cross-origin http(s) font assets, including the cited CDN URL, when a page origin exists', () => {
  withPageLocation('https://app.example', () => {
    assert.equal(isPackagedFontUrl('https://cdn.fifthbell.com/x.woff2'), false);
    assert.equal(isPackagedFontUrl('https://app.example.evil.test/x.woff2'), false);
    assert.equal(isPackagedFontUrl('http://app.example/x.woff2'), false);
    assert.throws(() => validateTemplateFontContract([{ id: 'cdn', fonts: [{ ...localFont, url: 'https://cdn.fifthbell.com/x.woff2' }] }]), /not a packaged local asset/);
  });
});

test('rejects http(s) font assets when no page origin is defined', () => {
  assert.equal(globalThis.location, undefined);
  assert.equal(isPackagedFontUrl('https://app.example/x.woff2'), false);
  assert.equal(isPackagedFontUrl('http://localhost/x.woff2'), false);
});

test('accepts file: font assets', () => {
  assert.equal(isPackagedFontUrl('file:///srv/app/node_modules/@fontsource/encode-sans/files/encode-sans-latin-700-normal.woff2'), true);
  validateTemplateFontContract([{ id: 'file', fonts: [{ ...localFont, url: 'file:///srv/font.woff2' }] }]);
});

test('accepts same-origin http(s) font assets when the page origin matches', () => {
  withPageLocation('https://app.example', () => {
    assert.equal(isPackagedFontUrl('https://app.example/fonts/display.woff2'), true);
    assert.equal(isPackagedFontUrl('http://app.example/fonts/display.woff2'), false);
    assert.equal(isPackagedFontUrl('https://app.example:8443/fonts/display.woff2'), false);
  });
  assert.equal(globalThis.location, undefined);
});

test('keeps the existing accepted local forms unchanged', () => {
  for (const url of ['/assets/a.woff2', './a.woff2', '../a.woff2', 'data:font/woff2;base64,AAAA', 'data:application/font-woff;base64,AAAA']) {
    assert.equal(isPackagedFontUrl(url), true, url);
  }
});

test('accepts template-package-owned local font assets and emits their exact face', () => {
  validateTemplateFontContract([{ id: 'valid', fonts: [localFont] }]);
  assert.match(fontFaceCss([localFont]), /font-family:'Display'.*font-weight:700.*\/assets\/display\.woff2/);
});

test('rejects a registered template without declared packaged fonts', () => {
  assert.throws(() => validateTemplateFontContract([{ id: 'missing' }]), TemplateFontContractError);
});

test('rejects remote runtime font assets and duplicate faces', () => {
  assert.throws(() => validateTemplateFontContract([{ id: 'remote', fonts: [{ ...localFont, url: 'https://fonts.example/font.woff2' }] }]), /not a packaged local asset/);
  assert.throws(() => validateTemplateFontContract([{ id: 'duplicate', fonts: [localFont, localFont] }]), /duplicate font face id/);
});
