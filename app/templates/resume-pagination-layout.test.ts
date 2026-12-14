import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildResumeSchemaExample, parseResumeSchema } from './resumeSchema.ts';
import { RESUME_PAGE } from './resumeGeometry.ts';
import {
  SECTION_HEADING_HEIGHT,
  buildResumeExpertiseGroups,
  buildResumePaginatedCards,
  estimateCardHeight,
  formatEarlierPosition,
  formatEarlierPositions,
  resumeMainBudgets,
  type ResumeSecondaryCard
} from './resumeSecondaryLayout.ts';
import { countResumeLines, measureResumeText, type ResumeFontFace } from './resumeTextMetrics.ts';
import { STAFF_ARCHETYPE_BLOCK_HEIGHT, archetypeChartGeometry, archetypeRank } from './resumeArchetype.ts';

const fixture = JSON.parse(readFileSync(new URL('../../public/resume-pagination-example.json', import.meta.url), 'utf8'));
const load = (input: unknown) => {
  const parsed = parseResumeSchema(input, {} as never);
  assert.equal(parsed.ok, true, parsed.errors.join('\n'));
  return parsed.value!;
};

// Line counts measured in Chrome from the live preview of the fixture (fonts loaded, 1 preview px = 1 PDF pt).
const BROWSER_WRAPS: Array<{ text: string; fontSize: number; face: ResumeFontFace; width: number; lines: number }> = [
  {
    text: 'System Architecture • Distributed Systems • Performance Optimization • Observability • AI Integration • Real-Time Systems • Platform Engineering • Event-Driven Architecture',
    fontSize: 7,
    face: 'body',
    width: 135,
    lines: 5
  },
  { text: 'React • Next.js • TypeScript • Redux • Tailwind CSS • GraphQL • WebRTC • Webpack • Vite', fontSize: 7, face: 'body', width: 135, lines: 3 },
  {
    text: 'NestJS • Express • Django • Java • Kotlin • Python • Ruby • PHP • PostgreSQL • MySQL • DynamoDB • Redis • Docker • Nginx',
    fontSize: 7,
    face: 'body',
    width: 135,
    lines: 4
  },
  {
    text: 'AWS CDK • Lambda • Lambda@Edge • CloudFront • CloudFront Functions • API Gateway • S3 • SQS • SNS • Cognito • AppSync • IoT Core • ECS • ECR • Fargate • GitHub Actions • Grafana • Prometheus',
    fontSize: 7,
    face: 'body',
    width: 135,
    lines: 5
  },
  { text: 'Figma API • Style Dictionary • Design Tokens • Lighthouse CI • Datadog RUM • CI/CD • Agile • Scrum', fontSize: 7, face: 'body', width: 134, lines: 3 },
  { text: 'Designed reliable services, improved delivery workf. Coordinated the engineering team.', fontSize: 9.2, face: 'display', width: 332, lines: 2 },
  {
    text: 'Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved.',
    fontSize: 8.5,
    face: 'body',
    width: 341,
    lines: 4
  },
  {
    text: 'Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved deli.',
    fontSize: 8.5,
    face: 'body',
    width: 341,
    lines: 2
  },
  {
    text: 'Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, impr.',
    fontSize: 8,
    face: 'body',
    width: 332,
    lines: 3
  },
  {
    text: 'Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved delivery workflows, and helped engineers operate production systems. Designed reliable services, improved deliver.',
    fontSize: 8,
    face: 'body',
    width: 135,
    lines: 12
  }
];

test('word wrap matches the browser and never under-counts lines', () => {
  for (const sample of BROWSER_WRAPS) {
    const estimated = countResumeLines(sample.text, sample.width, { fontSize: sample.fontSize, face: sample.face });
    assert.equal(estimated, sample.lines, sample.text.slice(0, 40));
  }
  // Canvas widths with the packaged fonts. Summed glyph advances skip kerning, so they may run slightly wide, never narrow.
  for (const [value, style, browser] of [
    ['Web Developer at Example Company 1, Example City · 2010 – 2016', { fontSize: 8, face: 'body' }, 246.71],
    ['Founder & Lead Engineer', { fontSize: 10, face: 'display' }, 114.3]
  ] as const) {
    const width = measureResumeText(value, style);
    assert.ok(width >= browser - 0.1 && width <= browser * 1.02, `${value}: ${width} vs ${browser}`);
  }
  assert.equal(countResumeLines('', 100, { fontSize: 8, face: 'body' }), 0);
});

const mainUsage = (cards: ResumeSecondaryCard[], width: number) =>
  cards.reduce((sum, card, index) => sum + (index === 0 || cards[index - 1].section !== card.section ? SECTION_HEADING_HEIGHT : 0) + estimateCardHeight(card, width), 0);

test('every main-column page stays inside its budget once the page-1 header is accounted for', () => {
  const props = load(fixture);
  const plan = buildResumePaginatedCards(props);
  const budgets = resumeMainBudgets(props);

  // The page-1 header (name, title, five contact lines) leaves room for two experience cards, not three.
  assert.ok(budgets.primary < RESUME_PAGE.height - RESUME_PAGE.top - RESUME_PAGE.primaryBottom - 60);
  assert.equal(plan.primary.length, 2);
  assert.ok(mainUsage(plan.primary, RESUME_PAGE.width - RESUME_PAGE.primarySidebarWidth - RESUME_PAGE.primaryLeft - RESUME_PAGE.primaryRight) <= budgets.primary);
  for (const page of plan.secondary) {
    assert.ok(mainUsage(page, RESUME_PAGE.width - RESUME_PAGE.secondarySidebarWidth - RESUME_PAGE.secondaryLeft - RESUME_PAGE.secondaryRight) <= budgets.secondary);
  }

  assert.equal(plan.secondary.length, 1, 'the fixture fits the two-page target');
  const ids = [...plan.primary, ...plan.secondary.flat()].map((card) => card.id);
  assert.equal(new Set(ids).size, ids.length, 'no card is rendered twice');
  assert.equal(ids.length, props.experience.length + 1, 'every experience card and the earlier-experience group are placed');
});

test('expertise that does not fit the page-1 sidebar continues, in order, on the next sidebar', () => {
  const props = load(fixture);
  const plan = buildResumePaginatedCards(props);
  const all = buildResumeExpertiseGroups(props);

  assert.equal(plan.expertise.secondary.length, plan.secondary.length);
  assert.ok(plan.expertise.primary.length > 0 && plan.expertise.primary.length < all.length);
  assert.deepEqual([...plan.expertise.primary, ...plan.expertise.secondary.flat()], all);
});

test('sidebar overflow alone adds a continuation page with an empty main column', () => {
  const props = load({ ...fixture, experience: fixture.experience.slice(0, 1), earlierExperiences: [] });
  const plan = buildResumePaginatedCards(props);

  assert.equal(plan.primary.length, 1);
  assert.equal(plan.secondary.length, 1);
  assert.deepEqual(plan.secondary[0], []);
  assert.ok(plan.expertise.secondary[0].length > 0);
});

test('a short resume stays on one page', () => {
  const props = load({ ...fixture, experience: fixture.experience.slice(0, 1), earlierExperiences: [], skillGroups: fixture.skillGroups.slice(0, 2) });
  const plan = buildResumePaginatedCards(props);
  assert.deepEqual(plan.secondary, []);
  assert.deepEqual(plan.expertise.secondary, []);
  assert.equal(plan.expertise.primary.length, 2);
});

test('earlier experience is grouped by role, keeping the authored order of roles and positions', () => {
  const props = load(fixture);
  const plan = buildResumePaginatedCards(props);
  const earlier = [...plan.primary, ...plan.secondary.flat()].find((card) => card.type === 'earlier');
  assert.ok(earlier?.type === 'earlier');
  assert.deepEqual(
    earlier.groups.map((group) => [group.role, group.date, group.positions.length]),
    [
      ['Web Developer', '2010 – 2016', 1], // ten positions, one location: one entry
      ['IT Manager', '2008 – 2010', 1]
    ]
  );
  // The ten Example City positions are consecutive, so they print as one entry.
  assert.deepEqual(earlier.groups[0].positions, [
    `${Array.from({ length: 9 }, (_, i) => `Example Company ${i + 1}`).join(', ')} and Example Company 10 (Example City)`
  ]);
  assert.deepEqual(earlier.groups[1].positions, ['Example Company 11 (Example City)']);

  // Reordering in the JSON (or the editor) is reflected as-is.
  const reordered = load({ ...fixture, earlierExperiences: [...fixture.earlierExperiences].reverse() });
  const reorderedCard = [...buildResumePaginatedCards(reordered).primary, ...buildResumePaginatedCards(reordered).secondary.flat()].find(
    (card) => card.type === 'earlier'
  );
  assert.ok(reorderedCard?.type === 'earlier');
  assert.deepEqual(
    reorderedCard.groups.map((group) => group.role),
    ['IT Manager', 'Web Developer']
  );
});

test('consecutive earlier positions in one location are listed once, in authored order', () => {
  const at = (company: string, location = '', date = '') => ({ company, location, date });
  assert.deepEqual(
    formatEarlierPositions([at('Alpha', 'North City'), at('Beta', 'East Town'), at('Gamma', 'East Town'), at('Delta', 'East Town'), at('Epsilon', 'North City')]),
    ['Alpha (North City)', 'Beta, Gamma and Delta (East Town)', 'Epsilon (North City)'],
    'only adjacent positions merge; the authored order is kept'
  );
  assert.deepEqual(formatEarlierPositions([at('Alpha', 'East Town'), at('Beta', 'East Town')]), ['Alpha and Beta (East Town)']);
  assert.deepEqual(
    formatEarlierPositions([at('Alpha', 'East Town'), at('Beta', 'East Town', 'Jan 2015 – Mar 2015'), at('Gamma', 'East Town')]),
    ['Alpha (East Town)', 'Beta (East Town · Jan 2015 – Mar 2015)', 'Gamma (East Town)'],
    'a dated position keeps its own entry so its dates stay with it'
  );
  assert.deepEqual(formatEarlierPositions([at('Alpha'), at('Beta')]), ['Alpha', 'Beta'], 'positions without a location never merge');
  assert.equal(formatEarlierPosition(at('Example Co', '', 'Jan 2015 – Mar 2015')), 'Example Co (Jan 2015 – Mar 2015)');
});

test('schema 2.1.0 validates earlier roles and positions; 2.0.0 text entries still load', () => {
  const missingRole = parseResumeSchema({ ...fixture, earlierExperiences: [{ positions: [{ company: 'Example Co' }] }] }, {} as never);
  assert.equal(missingRole.ok, false);
  assert.ok(missingRole.errors.some((error) => error.includes('earlierExperiences[0].role')));

  const badPositions = parseResumeSchema({ ...fixture, earlierExperiences: [{ role: 'Developer', positions: 'Example Co' }] }, {} as never);
  assert.equal(badPositions.ok, false);

  const legacy = load({ ...fixture, schemaVersion: '2.0.0', earlierExperiences: [{ text: 'Web Developer at Example Co · 2010' }, 'Analyst at Example Org'] });
  assert.deepEqual(
    legacy.earlierExperiences.map((group) => [group.role, group.positions.length]),
    [
      ['Web Developer at Example Co · 2010', 0],
      ['Analyst at Example Org', 0]
    ]
  );

  const legacyShapeOnNewVersion = parseResumeSchema({ ...fixture, earlierExperiences: [{ text: 'Web Developer at Example Co' }] }, {} as never);
  assert.equal(legacyShapeOnNewVersion.ok, false, '2.1.0 files must use role groups');
  assert.equal(parseResumeSchema({ ...fixture, schemaVersion: '1.0.0' }, {} as never).ok, false);
});

test('the downloadable JSON template round-trips earlier role groups', () => {
  const props = load(fixture);
  const exported = JSON.parse(JSON.stringify(buildResumeSchemaExample(props)));
  assert.equal(exported.schemaVersion, '2.1.0');
  const strip = (groups: typeof props.earlierExperiences) =>
    groups.map(({ role, date, positions }) => ({ role, date, positions: positions.map(({ company, location, date: when }) => ({ company, location, date: when })) }));
  assert.deepEqual(strip(load(exported).earlierExperiences), strip(props.earlierExperiences));
});

const archetypes = {
  primary: 'beta',
  secondary: 'alpha',
  archetypes: [
    { id: 'alpha', label: 'Alpha', demonstrated: 4.5, affinity: 4.9 },
    { id: 'beta', label: 'Beta', demonstrated: 4.5, affinity: 4.9 },
    { id: 'gamma', label: 'Gamma', demonstrated: 4.5, affinity: 3.6 },
    { id: 'delta', label: 'Delta', demonstrated: 4.1, affinity: 3.5 }
  ]
};

test('staff archetype parses, ranks and round-trips through the downloadable template', () => {
  const props = load({ ...fixture, staffArchetype: archetypes });
  assert.deepEqual(props.staffArchetype, archetypes);
  assert.equal(archetypeRank(props.staffArchetype!, 'beta'), 'primary');
  assert.equal(archetypeRank(props.staffArchetype!, 'alpha'), 'secondary');
  assert.equal(archetypeRank(props.staffArchetype!, 'gamma'), 'other');
  assert.deepEqual(load(JSON.parse(JSON.stringify(buildResumeSchemaExample(props)))).staffArchetype, archetypes);

  // Absent means no chart, even when the base props (e.g. the gallery defaults) carry one.
  const base = { ...props };
  const parsed = parseResumeSchema(fixture, base as never);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.value!.staffArchetype, null);
  assert.equal(load({ ...fixture, staffArchetype: { ...archetypes, secondary: undefined } }).staffArchetype!.secondary, '');
});

test('invalid staff archetypes are rejected with a reason', () => {
  const errorsFor = (staffArchetype: unknown) => {
    const result = parseResumeSchema({ ...fixture, staffArchetype }, {} as never);
    assert.equal(result.ok, false);
    return result.errors.join(' | ');
  };
  assert.match(errorsFor({ ...archetypes, archetypes: archetypes.archetypes.slice(0, 3) }), /exactly 4/);
  assert.match(errorsFor({ ...archetypes, archetypes: archetypes.archetypes.map((a, i) => (i === 0 ? { ...a, affinity: 5.5 } : a)) }), /affinity must be a number from 0 to 5/);
  assert.match(errorsFor({ ...archetypes, archetypes: archetypes.archetypes.map((a, i) => (i === 0 ? { ...a, demonstrated: '4' } : a)) }), /demonstrated must be a number/);
  assert.match(errorsFor({ ...archetypes, primary: 'omega' }), /primary must be one of the archetype ids/);
  assert.match(errorsFor({ ...archetypes, secondary: 'beta' }), /secondary must differ from the primary/);
  assert.match(errorsFor({ ...archetypes, archetypes: archetypes.archetypes.map((a) => ({ ...a, id: 'same' })), primary: 'same' }), /ids must be unique/);
  assert.match(errorsFor({ ...archetypes, archetypes: archetypes.archetypes.map((a, i) => (i === 1 ? { ...a, label: ' ' } : a)) }), /label must not be empty/);
});

test('the staff archetype block takes its height from the page-1 sidebar and Expertise continues on page 2', () => {
  const without = buildResumePaginatedCards(load(fixture));
  const withChart = buildResumePaginatedCards(load({ ...fixture, staffArchetype: archetypes }));
  assert.ok(withChart.expertise.primary.length < without.expertise.primary.length, 'fewer Expertise groups fit on page 1');
  const titles = (plan: typeof without) => [...plan.expertise.primary, ...plan.expertise.secondary.flat()].map((group) => group.title);
  assert.deepEqual(titles(withChart), titles(without), 'every group still appears once, in order');
  assert.equal(withChart.secondary.length, without.secondary.length, 'the main column is unaffected');
  assert.ok(STAFF_ARCHETYPE_BLOCK_HEIGHT > 100 && STAFF_ARCHETYPE_BLOCK_HEIGHT < 160);
});

test('archetype scores plot from the centre (0) to the corners (5), clockwise from top-left', () => {
  const chart = archetypeChartGeometry(135);
  assert.equal(chart.shape([5, 5, 5, 5]), chart.ring(5));
  assert.equal(chart.shape([0, 0, 0, 0]), Array(4).fill(`${chart.cx},${chart.cy}`).join(' '));
  const [tl, tr, br, bl] = chart.corners;
  assert.ok(tl[0] < tr[0] && tl[1] === tr[1] && br[1] > tr[1] && bl[0] === tl[0]);
  assert.equal(chart.shape([2.5, 0, 0, 0]).split(' ')[0], `${(chart.cx + tl[0]) / 2},${(chart.cy + tl[1]) / 2}`);
});
