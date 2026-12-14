/**
 * Resume Letter pagination plan.
 *
 * One plan drives the live preview (TemplateResumeLetterP1/P2) and the vector
 * PDF (ResumeLetterPdf). Heights are modelled from the rendered components:
 * every constant below mirrors a padding, margin, gap or line height in
 * resume-letter-shared.tsx and the two page templates, and text is word-wrapped
 * against real font widths (resumeTextMetrics). The preview is the larger of
 * the two renderers, so a plan that fits the preview also fits the PDF, whose
 * layout is still verified after rendering by assertResumePdfLayoutFits.
 */

import type { ResumeLetterProps } from './TemplateResumeLetterP1';
import { RESUME_PAGE, RESUME_SIDEBAR } from './resumeGeometry.ts';
import { countResumeLines, measureResumeText, type ResumeTextStyle } from './resumeTextMetrics.ts';
import { STAFF_ARCHETYPE_BLOCK_HEIGHT } from './resumeArchetype.ts';

export type ResumeSecondaryCard =
  | {
      section: 'Experience';
      type: 'experience';
      id: string;
      title: string;
      company: string;
      date: string;
      highlights: string[];
      subSpotlight?: {
        title?: string;
        metric?: string;
        impact?: string;
      };
    }
  | {
      section: 'Spotlight';
      type: 'spotlight';
      id: string;
      title: string;
      metric?: string;
      impact?: string;
    }
  | {
      section: 'Earlier Experience';
      type: 'earlier';
      id: string;
      groups: ResumeEarlierGroup[];
    };

/** An earlier role with its positions already formatted for display (see formatEarlierPositions). */
export interface ResumeEarlierGroup {
  id: string;
  role: string;
  date: string;
  positions: string[];
}

export interface ResumeExpertiseGroup {
  id: string;
  title: string;
  text: string;
}

export interface ResumePagePlan {
  /** Main-column cards on page 1. */
  primary: ResumeSecondaryCard[];
  /** Main-column cards for each page after the first. */
  secondary: ResumeSecondaryCard[][];
  /** Expertise groups for the page-1 sidebar and for each later page's sidebar (same length as `secondary`). */
  expertise: {
    primary: ResumeExpertiseGroup[];
    secondary: ResumeExpertiseGroup[][];
  };
}

// ─── Text styles (mirror the rendered components) ───────────────────────────

/** Line height the browser uses for `line-height: normal` with both packaged faces. */
const NORMAL_LINE_HEIGHT = 1.5;

const T = {
  name: { fontSize: 24, face: 'display' },
  title: { fontSize: 9, face: 'body', letterSpacing: 1.2, uppercase: true },
  contact: { fontSize: 8, face: 'body' },
  role: { fontSize: 10, face: 'display', letterSpacing: -0.2 },
  company: { fontSize: 8, face: 'bodyMedium', letterSpacing: 0.2 },
  date: { fontSize: 7, face: 'body', letterSpacing: 0.4 },
  bullet: { fontSize: 8.5, face: 'body' },
  subTitle: { fontSize: 8.6, face: 'display' },
  subMetric: { fontSize: 9.2, face: 'display' },
  subImpact: { fontSize: 8, face: 'body' },
  snapshotTitle: { fontSize: 9, face: 'display', letterSpacing: -0.1 },
  snapshotMetric: { fontSize: 10.5, face: 'display', letterSpacing: -0.2 },
  snapshotImpact: { fontSize: 8, face: 'body' },
  earlierRole: { fontSize: 8.5, face: 'display' },
  earlierPositions: { fontSize: 8, face: 'body' },
  sidebarGroup: { fontSize: 7.5, face: 'display', letterSpacing: 0.2 },
  sidebarText: { fontSize: 7, face: 'body' },
  sidebarLanguage: { fontSize: 8, face: 'body' },
  sidebarIntro: { fontSize: 8, face: 'body' },
  continuedName: { fontSize: 18, face: 'display', letterSpacing: -0.3 }
} satisfies Record<string, ResumeTextStyle>;

const lines = (text: string | undefined, width: number, style: ResumeTextStyle) => countResumeLines(text || '', width, style);

// ─── Main column geometry ────────────────────────────────────────────────────

const PRIMARY_MAIN_WIDTH = RESUME_PAGE.width - RESUME_PAGE.primarySidebarWidth - RESUME_PAGE.primaryLeft - RESUME_PAGE.primaryRight;
const SECONDARY_MAIN_WIDTH = RESUME_PAGE.width - RESUME_PAGE.secondarySidebarWidth - RESUME_PAGE.secondaryLeft - RESUME_PAGE.secondaryRight;

/** SectionHeading: 16 margin-top + 9px display label + 9 margin-bottom. */
export const SECTION_HEADING_HEIGHT = 16 + 9 * NORMAL_LINE_HEIGHT + 9;
/** Page 2+ main-column footer ("Generated with Broadway"), pinned to the bottom. */
const SECONDARY_FOOTER_HEIGHT = 16 + 1 + 7 + 7 * NORMAL_LINE_HEIGHT;
const SECONDARY_MAIN_BUDGET = RESUME_PAGE.height - RESUME_PAGE.top - RESUME_PAGE.secondaryBottom - SECONDARY_FOOTER_HEIGHT;

/** Page-1 identity header (name, title, contacts) plus its rule. */
export const estimatePrimaryHeaderHeight = (props: ResumeLetterProps) => {
  const contacts = [props.phone || '', ...(props.contactLinks || [])].map((value) => value.trim()).filter(Boolean);
  const contactWidth = Math.min(190, Math.max(0, ...contacts.map((value) => measureResumeText(value, T.contact))));
  const identityWidth = PRIMARY_MAIN_WIDTH - contactWidth - 10 - 8;

  const identity =
    lines(props.name, identityWidth, T.name) * 24 * 0.98 +
    6 +
    lines(props.title, identityWidth, T.title) * 9 * 1.4 +
    3 +
    (lines(props.email, identityWidth, T.contact) + lines(props.location, identityWidth, T.contact)) * 8 * 1.35;
  const contactLines = contacts.reduce((sum, value) => sum + lines(value, 190, T.contact), 0);
  const contactColumn = contactLines * 8 * 1.35 + Math.max(0, contacts.length - 1) * 2;

  return Math.max(identity, contactColumn) + 12 + 1 + 8;
};

export const estimateCardHeight = (card: ResumeSecondaryCard, mainWidth: number) => {
  if (card.type === 'experience') {
    const inner = mainWidth - 2 * 4;
    const badgeWidth = card.date ? measureResumeText(card.date, T.date) + 16 : 0;
    const identityWidth = inner - (card.date ? badgeWidth + 8 : 0);
    const identity = lines(card.title || 'Experience', identityWidth, T.role) * 12 + (card.company ? 3 + lines(card.company, identityWidth, T.company) * 9.6 : 0);
    const header = Math.max(identity, card.date ? 6 + 7 * NORMAL_LINE_HEIGHT : 0);

    const sub = card.subSpotlight;
    const subWidth = inner - 3 - 1 - 16;
    // The header's 5px bottom margin collapses into the spotlight's 7px top margin.
    const spotlight = sub
      ? 7 +
        2 +
        12 +
        (sub.title ? lines(sub.title, subWidth, T.subTitle) * 8.6 * 1.2 + 2 : 0) +
        (sub.metric ? lines(sub.metric, subWidth, T.subMetric) * 9.2 * 1.2 + 2 : 0) +
        (sub.impact ? lines(sub.impact, subWidth, T.subImpact) * 8 * 1.4 : 0) +
        6
      : 5;

    const highlights =
      card.highlights.reduce((sum, line) => sum + lines(line, inner - 11, T.bullet) * 8.5 * 1.45 + 2, 0) + Math.max(0, card.highlights.length - 1) * 2;

    return 6 + header + spotlight + highlights + 6 + 6;
  }

  if (card.type === 'spotlight') {
    const inner = mainWidth - 24;
    return (
      12 +
      (card.title ? lines(card.title, inner, T.snapshotTitle) * 9 * NORMAL_LINE_HEIGHT + 5 : 0) +
      (card.metric ? lines(card.metric, inner, T.snapshotMetric) * 10.5 * 1.2 + (card.impact ? 4 : 0) : 0) +
      (card.impact ? lines(card.impact, inner, T.snapshotImpact) * 8 * 1.38 : 0) +
      6
    );
  }

  const inner = mainWidth - 24;
  return (
    12 +
    card.groups.reduce((sum, group) => sum + estimateEarlierGroupHeight(group, inner), 0) +
    Math.max(0, card.groups.length - 1) * EARLIER_GROUP_GAP +
    6
  );
};

/** Earlier Experience: each role on its own line ("Role · dates"), its positions run in below, separated by •. */
export const EARLIER_POSITION_SEPARATOR = ' • ';
export const EARLIER_POSITIONS_LINE_HEIGHT = 1.45;
export const EARLIER_GROUP_GAP = 5;

export const formatEarlierRole = (group: Pick<ResumeEarlierGroup, 'role' | 'date'>) => (group.date ? `${group.role} · ${group.date}` : group.role);

type EarlierPositionInput = { company: string; location?: string; date?: string };

/** "Company (Location · dates)"; the parentheses are left out when there is neither. */
export const formatEarlierPosition = (position: EarlierPositionInput) => {
  const detail = [clean(position.location), clean(position.date)].filter(Boolean).join(' · ');
  return detail ? `${clean(position.company)} (${detail})` : clean(position.company);
};

/** "A, B and C" */
const joinCompanies = (companies: string[]) =>
  companies.length < 2 ? companies.join('') : `${companies.slice(0, -1).join(', ')} and ${companies[companies.length - 1]}`;

/**
 * Formats a role's positions in their authored order. Consecutive positions
 * that share a location and have no dates of their own print as one entry,
 * the location written once: "CyberCenter, Cumplo and LINETS (Santiago, Chile)".
 * Positions with dates never merge, so each date stays with its company.
 */
export const formatEarlierPositions = (positions: EarlierPositionInput[]): string[] => {
  const entries: string[] = [];
  let run: EarlierPositionInput[] = [];
  const flush = () => {
    if (run.length > 1) entries.push(`${joinCompanies(run.map((position) => clean(position.company)))} (${clean(run[0].location)})`);
    else if (run.length === 1) entries.push(formatEarlierPosition(run[0]));
    run = [];
  };
  for (const position of positions) {
    const location = clean(position.location);
    const mergeable = Boolean(location) && !clean(position.date);
    if (!mergeable) {
      flush();
      entries.push(formatEarlierPosition(position));
    } else {
      if (run.length > 0 && clean(run[0].location) !== location) flush();
      run.push(position);
    }
  }
  flush();
  return entries;
};

const estimateEarlierGroupHeight = (group: ResumeEarlierGroup, width: number) =>
  lines(formatEarlierRole(group), width, T.earlierRole) * 8.5 * NORMAL_LINE_HEIGHT +
  (group.positions.length > 0 ? 2 + lines(group.positions.join(EARLIER_POSITION_SEPARATOR), width, T.earlierPositions) * 8 * EARLIER_POSITIONS_LINE_HEIGHT : 0);

// ─── Sidebar geometry ────────────────────────────────────────────────────────

/** Sidebar section label ("Education", "Expertise", ...) plus its 6px gap. */
const SIDEBAR_HEADING_HEIGHT = 8 * NORMAL_LINE_HEIGHT + 6;
const SIDEBAR_SECTION_GAP = 16;
/** Logo, rule and page number pinned to the bottom of every sidebar. */
const SIDEBAR_FOOTER_HEIGHT = 59.5;

const estimateExpertiseGroupHeight = (group: ResumeExpertiseGroup, width: number) =>
  lines(group.title, width, T.sidebarGroup) * 7.5 * NORMAL_LINE_HEIGHT + 3 + lines(group.text, width, T.sidebarText) * 7 * 1.35;

/** Height of an Expertise block holding `groups`, including the section's bottom gap. */
const estimateExpertiseBlockHeight = (groups: ResumeExpertiseGroup[], width: number) =>
  groups.length === 0
    ? 0
    : SIDEBAR_HEADING_HEIGHT + groups.reduce((sum, group) => sum + estimateExpertiseGroupHeight(group, width), 0) + (groups.length - 1) * 7 + SIDEBAR_SECTION_GAP;

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export const buildResumeExpertiseGroups = (props: ResumeLetterProps): ResumeExpertiseGroup[] =>
  (props.skillGroups || [])
    .filter((group) => Boolean(group))
    .map((group, index) => ({
      id: group.id || `skills-group-${index}`,
      title: clean(group.title) || 'Skills',
      text: (group.items || [])
        .map((item) => clean(item))
        .filter(Boolean)
        .join(' • ')
    }));

/** Space the page-1 sidebar leaves for Expertise after Education, the staff archetype, Languages, the intro and the footer. */
const primarySidebarExpertiseBudget = (props: ResumeLetterProps) => {
  const width = RESUME_SIDEBAR.primaryContentWidth;
  const education = (props.education || []).filter((item) => item && (clean(item.degree) || clean(item.school) || clean(item.date)));
  const languages = (props.languages || []).filter((item) => item && (clean(item.language) || clean(item.proficiency)));
  const intro = clean(props.introStatement);

  const educationHeight =
    education.length === 0
      ? 0
      : SIDEBAR_HEADING_HEIGHT +
        education.reduce((sum, item) => {
          const school = `${item.school || ''}${clean(item.date) ? ` · ${item.date}` : ''}`;
          return sum + lines(item.degree || 'Education', width, T.sidebarGroup) * 7.5 * NORMAL_LINE_HEIGHT + 3 + lines(school, width, T.sidebarText) * 7 * 1.35;
        }, 0) +
        (education.length - 1) * 7 +
        SIDEBAR_SECTION_GAP;
  const languageHeight =
    languages.length === 0
      ? 0
      : SIDEBAR_HEADING_HEIGHT +
        languages.reduce((sum, item) => {
          const label = `${item.language || ''}${clean(item.proficiency) ? ` — ${item.proficiency}` : ''}`;
          return sum + lines(label, width, T.sidebarLanguage) * 8 * 1.35;
        }, 0) +
        (languages.length - 1) * 3 +
        SIDEBAR_SECTION_GAP;
  const introHeight = intro ? lines(intro, width, T.sidebarIntro) * 8 * 1.45 + 20 : 0;
  const archetypeHeight = props.staffArchetype ? STAFF_ARCHETYPE_BLOCK_HEIGHT : 0;

  return RESUME_PAGE.height - 2 * RESUME_PAGE.top - SIDEBAR_FOOTER_HEIGHT - educationHeight - archetypeHeight - languageHeight - introHeight;
};

/** Space a page-2+ sidebar leaves for Expertise under the "Name / Continued" block. */
const secondarySidebarExpertiseBudget = (props: ResumeLetterProps) => {
  const nameHeight = lines(props.name, RESUME_SIDEBAR.secondaryContentWidth, T.continuedName) * 18 + 6 + 8 * NORMAL_LINE_HEIGHT + SIDEBAR_SECTION_GAP;
  return RESUME_PAGE.height - RESUME_PAGE.top - RESUME_PAGE.secondaryBottom - nameHeight - SIDEBAR_FOOTER_HEIGHT - SIDEBAR_SECTION_GAP;
};

/** Fill `budget` with as many leading groups as fit; at least one when `force` so pagination always advances. */
const takeGroups = (groups: ResumeExpertiseGroup[], budget: number, width: number, force: boolean) => {
  let count = 0;
  while (count < groups.length && estimateExpertiseBlockHeight(groups.slice(0, count + 1), width) <= budget) {
    count += 1;
  }
  if (count === 0 && force && groups.length > 0) {
    count = 1;
  }
  return count;
};

// ─── Cards ───────────────────────────────────────────────────────────────────

export const buildResumeSecondaryCards = (props: ResumeLetterProps): ResumeSecondaryCard[] => {
  const timeline = (props.experience || []).filter(
    (item) => item && (clean(item.title) || clean(item.company) || clean(item.date) || (item.highlights || []).some((line) => clean(line)))
  );
  const spotlightItems = (props.spotlights || []).filter((item) => item && (clean(item.title) || clean(item.metric) || clean(item.impact)));
  const earlierGroups: ResumeEarlierGroup[] = (props.earlierExperiences || [])
    .filter((group) => group && clean(group.role))
    .map((group) => ({
      id: group.id,
      role: clean(group.role),
      date: clean(group.date),
      positions: formatEarlierPositions((group.positions || []).filter((position) => position && clean(position.company)))
    }));

  return [
    ...spotlightItems.map((spotlight) => ({
      section: 'Spotlight' as const,
      type: 'spotlight' as const,
      id: `spotlight-${spotlight.id}`,
      title: clean(spotlight.title) || 'Outstanding Achievement',
      metric: clean(spotlight.metric),
      impact: clean(spotlight.impact)
    })),
    ...timeline.map((item) => ({
      section: 'Experience' as const,
      type: 'experience' as const,
      id: `experience-${item.id}`,
      title: clean(item.title),
      company: clean(item.company),
      date: clean(item.date),
      highlights: (item.highlights || []).map((line) => clean(line)).filter(Boolean),
      subSpotlight:
        item.subSpotlight && (clean(item.subSpotlight.title) || clean(item.subSpotlight.metric) || clean(item.subSpotlight.impact))
          ? {
              title: clean(item.subSpotlight.title),
              metric: clean(item.subSpotlight.metric),
              impact: clean(item.subSpotlight.impact)
            }
          : undefined
    })),
    ...(earlierGroups.length > 0
      ? [
          {
            section: 'Earlier Experience' as const,
            type: 'earlier' as const,
            id: 'earlier-group',
            groups: earlierGroups
          }
        ]
      : [])
  ];
};

/** Main-column budget for cards and section headings on page 1 and on later pages. */
export const resumeMainBudgets = (props: ResumeLetterProps) => ({
  primary: RESUME_PAGE.height - RESUME_PAGE.top - RESUME_PAGE.primaryBottom - estimatePrimaryHeaderHeight(props),
  secondary: SECONDARY_MAIN_BUDGET
});

const paginateMainColumn = (props: ResumeLetterProps) => {
  const cards = buildResumeSecondaryCards(props);
  const budgets = resumeMainBudgets(props);
  const pages: ResumeSecondaryCard[][] = [];
  let current: ResumeSecondaryCard[] = [];
  let used = 0;

  cards.forEach((card) => {
    const isPrimary = pages.length === 0;
    const budget = isPrimary ? budgets.primary : budgets.secondary;
    const width = isPrimary ? PRIMARY_MAIN_WIDTH : SECONDARY_MAIN_WIDTH;
    const needsHeading = current.length === 0 || current[current.length - 1].section !== card.section;
    const required = (needsHeading ? SECTION_HEADING_HEIGHT : 0) + estimateCardHeight(card, width);

    if (current.length > 0 && used + required > budget) {
      pages.push(current);
      current = [card];
      used = SECTION_HEADING_HEIGHT + estimateCardHeight(card, SECONDARY_MAIN_WIDTH);
      return;
    }

    current.push(card);
    used += required;
  });

  if (current.length > 0) {
    pages.push(current);
  }
  return pages;
};

export const buildResumePaginatedCards = (props: ResumeLetterProps): ResumePagePlan => {
  const [primary = [], ...secondary] = paginateMainColumn(props);

  const groups = buildResumeExpertiseGroups(props);
  const primaryCount = takeGroups(groups, primarySidebarExpertiseBudget(props), RESUME_SIDEBAR.primaryContentWidth, false);
  const expertisePrimary = groups.slice(0, primaryCount);
  const expertiseSecondary: ResumeExpertiseGroup[][] = [];
  const secondaryBudget = secondarySidebarExpertiseBudget(props);
  let remaining = groups.slice(primaryCount);
  while (remaining.length > 0) {
    const count = takeGroups(remaining, secondaryBudget, RESUME_SIDEBAR.secondaryContentWidth, true);
    expertiseSecondary.push(remaining.slice(0, count));
    remaining = remaining.slice(count);
  }

  // Sidebar overflow may need more continuation pages than the main column does.
  const pageCount = Math.max(secondary.length, expertiseSecondary.length);
  while (secondary.length < pageCount) secondary.push([]);
  while (expertiseSecondary.length < pageCount) expertiseSecondary.push([]);

  return { primary, secondary, expertise: { primary: expertisePrimary, secondary: expertiseSecondary } };
};

export const buildResumeSecondaryPages = (props: ResumeLetterProps) => buildResumePaginatedCards(props).secondary;
