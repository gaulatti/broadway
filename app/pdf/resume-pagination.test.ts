import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import React from 'react';
import { pdf } from '@react-pdf/renderer';
import { transformWithEsbuild } from 'vite';
import { parseResumeSchema } from '../templates/resumeSchema.ts';
import { buildResumePaginatedCards } from '../templates/resumeSecondaryLayout.ts';
import { assertResumePdfLayoutFits } from './resumePdfLayout.ts';
import { STAFF_ARCHETYPE_BLOCK_HEIGHT } from '../templates/resumeArchetype.ts';

// Exercise the real TSX document and real packaged fonts under the Node test runner.
const require = createRequire(import.meta.url);
const filename = new URL('./ResumeLetterPdf.tsx', import.meta.url);
let { code } = await transformWithEsbuild(readFileSync(filename, 'utf8'), filename.pathname, { jsx: 'transform', format: 'esm' });
code = code.replace(/from ['"]([^'"]+)['"]/g, (match, specifier: string) => {
  if (specifier.endsWith('?url'))
    return `from 'data:text/javascript,export default ${encodeURIComponent(JSON.stringify(require.resolve(specifier.slice(0, -4))))}'`;
  const target = specifier.startsWith('.') ? new URL(`${specifier}.ts`, filename) : pathToFileURL(require.resolve(specifier));
  return `from ${JSON.stringify(target.href)}`;
});
const { ResumeLetterPdf } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const fixture = JSON.parse(readFileSync(new URL('../../public/resume-pagination-example.json', import.meta.url), 'utf8'));

async function render(input = fixture) {
  const parsed = parseResumeSchema(input, {} as never);
  assert.equal(parsed.ok, true);
  const props = parsed.value!;
  const document = ResumeLetterPdf(props);
  let layout: any;
  const stream = await pdf(
    React.cloneElement(document, {
      onRender: (result: any) => {
        document.props.onRender(result);
        layout = result._INTERNAL__LAYOUT__DATA_;
      }
    })
  ).toBuffer();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return { layout, props, bytes: Buffer.concat(chunks) };
}

function text(node: any): string {
  return node.type === 'TEXT_INSTANCE' ? node.value : (node.children || []).map(text).join(' ');
}

test('JSON import exports complete Letter pages that follow the pagination plan', async () => {
  const { layout, props, bytes } = await render();
  const plan = buildResumePaginatedCards(props);
  // The page-1 header leaves room for two experience cards; the rest and the
  // grouped Earlier Experience follow on page 2, keeping the resume to two pages.
  assert.equal(plan.primary.length, 2);
  assert.equal(plan.secondary.length, 1);
  assert.deepEqual(
    plan.secondary[0].map((card) => card.type),
    ['experience', 'experience', 'earlier']
  );
  assert.equal(layout.children.length, 2);
  assert.equal((bytes.toString('latin1').match(/\/Type \/Page\b/g) || []).length, 2);
  for (const [index, page] of layout.children.entries()) {
    assert.equal(page.box.width, 612);
    assert.equal(page.box.height, 792);
    assert.match(text(page), new RegExp(`Page\\s+${index + 1}`));
  }
  const output = text(layout);
  for (const entry of props.experience) {
    for (const value of [entry.title, entry.company, ...entry.highlights, ...Object.values(entry.subSpotlight || {})]) {
      assert.ok(output.includes(value), 'all experience text reaches the PDF');
    }
  }
  for (const group of props.earlierExperiences) {
    assert.ok(output.includes(group.role) && output.includes(group.date), 'each earlier role and its dates reach the PDF');
    for (const position of group.positions) assert.ok(output.includes(position.company) && output.includes(`(${position.location})`));
  }
  for (const group of props.skillGroups) assert.ok(output.includes(group.items.join(' • ')));
  assertResumePdfLayoutFits(layout, 2);
});

test('oversized sidebar content fails export instead of silently clipping text', async () => {
  await assert.rejects(
    render({ ...fixture, profile: { ...fixture.profile, introStatement: 'A deliberately oversized fictional profile. '.repeat(200) } }),
    /exceeds the printable area|pagination overflowed/
  );
});

test('additional experience remains paginated with matching visible page numbers', async () => {
  const extended = { ...fixture, experience: [...fixture.experience, ...fixture.experience, ...fixture.experience] };
  const { layout, props } = await render(extended);
  const plan = buildResumePaginatedCards(props);
  assert.equal(layout.children.length, plan.secondary.length + 1);
  assert.ok(layout.children.length > 2);
  for (const [index, page] of layout.children.entries()) assert.match(text(page), new RegExp(`Page\\s+${index + 1}`));
});

test('expertise that overflows the page-1 sidebar is exported on the continuation sidebar', async () => {
  const input = { ...fixture, experience: fixture.experience.slice(0, 1), earlierExperiences: [] };
  const { layout, props } = await render(input);
  const plan = buildResumePaginatedCards(props);
  assert.equal(layout.children.length, 2);
  const [page1, page2] = layout.children.map(text);
  for (const group of plan.expertise.primary) assert.ok(page1.includes(group.text));
  assert.ok(plan.expertise.secondary[0].length > 0);
  for (const group of plan.expertise.secondary[0]) {
    assert.ok(page2.includes(group.title) && page2.includes(group.text), 'continued group reaches page 2');
    assert.ok(!page1.includes(group.text), 'continued group is not duplicated on page 1');
  }
  assertResumePdfLayoutFits(layout, 2);
});

test('earlier experience role groups stack without overlapping in the PDF', async () => {
  const { layout, props } = await render();
  const roles = props.earlierExperiences.map((group) => group.role);
  // Each role group is a View whose first Text is "Role · dates"; collect them in document order.
  const groups: any[] = [];
  const walk = (node: any) => {
    const first = node.children?.[0];
    if (node.type === 'VIEW' && first?.type === 'TEXT' && roles.some((role) => text(first).startsWith(role))) groups.push(node);
    else (node.children || []).forEach(walk);
  };
  walk(layout);
  assert.equal(groups.length, roles.length);
  for (const group of groups) {
    for (const child of group.children) {
      if (child.type === 'TEXT') assert.ok(child.box.height > 0, `"${text(child).slice(0, 40)}" has ${child.lines?.length} lines but no height`);
    }
    const bottom = Math.max(...group.children.map((child: any) => child.box.top + child.box.height));
    assert.ok(group.box.height >= bottom - 0.01, 'a role group is at least as tall as its contents');
  }
  for (let i = 1; i < groups.length; i++) {
    assert.ok(groups[i].box.top >= groups[i - 1].box.top + groups[i - 1].box.height, `group ${i} overlaps the one above it`);
  }
});

test('the staff archetype chart renders in the page-1 PDF sidebar within its reserved height', async () => {
  const staffArchetype = {
    primary: 'beta',
    secondary: 'alpha',
    archetypes: [
      { id: 'alpha', label: 'Alpha', demonstrated: 4.5, affinity: 4.9 },
      { id: 'beta', label: 'Beta', demonstrated: 4.5, affinity: 4.9 },
      { id: 'gamma', label: 'Gamma', demonstrated: 4.5, affinity: 3.6 },
      { id: 'delta', label: 'Delta', demonstrated: 4.1, affinity: 3.5 }
    ]
  };
  const { layout } = await render({ ...fixture, staffArchetype });
  assertResumePdfLayoutFits(layout, layout.children.length);
  const find = (node: any): any =>
    node.type === 'VIEW' && node.children?.[0]?.type === 'TEXT' && /^Staff Archetype/i.test(text(node.children[0]).trim()) ? node : (node.children || []).map(find).find(Boolean);
  const block = find(layout.children[0]);
  assert.ok(block, 'the block is on page 1');
  assert.equal(find(layout.children[1]), undefined, 'and only there');
  for (const label of ['Alpha', 'Beta', 'Gamma', 'Delta', 'Demonstrated', 'Next-role affinity']) assert.ok(text(block).includes(label));
  assert.ok(block.box.height + 16 <= STAFF_ARCHETYPE_BLOCK_HEIGHT + 0.5, `rendered ${block.box.height + 16}pt, reserved ${STAFF_ARCHETYPE_BLOCK_HEIGHT}pt`);
});
