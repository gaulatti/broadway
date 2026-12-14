/**
 * ResumeLetterPdf — @react-pdf/renderer Document
 *
 * Desert & Sea visual identity — warm Mediterranean aesthetic.
 * Data comes from runtime props (ResumeLetterProps).
 *
 * Visual Language:
 *  - Libre Franklin (body text) — clean, professional
 *  - Encode Sans (display/headings) — distinctive, refined
 *  - Asymmetric sidebar design with elevated experience cards
 *  - Subtle desert/sea gradients, warm sandy undertones
 *  - Fonts loaded as woff v1 format (woff2 NOT supported by @react-pdf/renderer)
 *
 * Palette (Desert & Sea):
 *   Light Sand  #f9f6f2   Sand        #e6d5b8   Desert      #c1814d
 *   Terracotta  #a65d57   Dusk        #694f5d   Sea         #2c5784
 *   Deep Sea    #1a374d   Text        #2d2d2d   Secondary   #595959
 */

import React from 'react';
import { Document, Page, View, Text, Link, StyleSheet, Font, Svg, Rect, Defs, LinearGradient, Stop, Path, Polygon, Line } from '@react-pdf/renderer';
import type { ResumeArchetypeScore, ResumeStaffArchetype } from '../templates/TemplateResumeLetterP1';
import { ARCHETYPE_LAYOUT, ARCHETYPE_LEGEND, ARCHETYPE_MUTED, archetypeChartGeometry, archetypeRank } from '../templates/resumeArchetype';
import type { ResumeLetterProps } from '../templates/TemplateResumeLetterP1';
import {
  buildResumePaginatedCards,
  EARLIER_GROUP_GAP,
  EARLIER_POSITION_SEPARATOR,
  EARLIER_POSITIONS_LINE_HEIGHT,
  type ResumeExpertiseGroup,
  type ResumeSecondaryCard
} from '../templates/resumeSecondaryLayout';
import { RESUME_PAGE, RESUME_TYPE, RESUME_CARD, RESUME_SIDEBAR } from '../templates/resumeGeometry';
import { assertResumePdfLayoutFits } from './resumePdfLayout';
import encodeSans500 from '@fontsource/encode-sans/files/encode-sans-latin-500-normal.woff?url';
import encodeSans600 from '@fontsource/encode-sans/files/encode-sans-latin-600-normal.woff?url';
import encodeSans700 from '@fontsource/encode-sans/files/encode-sans-latin-700-normal.woff?url';
import libreFranklin400 from '@fontsource/libre-franklin/files/libre-franklin-latin-400-normal.woff?url';
import libreFranklin500 from '@fontsource/libre-franklin/files/libre-franklin-latin-500-normal.woff?url';

// ─── Font Registration ──────────────────────────────────────────────────────

// The PDF uses the same packaged static font faces as the browser preview.
// WOFF (rather than WOFF2) is supported by react-pdf's font loader.
const fontSource = (asset: string) => (typeof window === 'undefined' ? asset : new URL(asset, window.location.origin).href);
Font.register({
  family: 'Libre Franklin',
  fonts: [
    { src: fontSource(libreFranklin400), fontWeight: 400 },
    { src: fontSource(libreFranklin500), fontWeight: 500 }
  ]
});
Font.register({
  family: 'Encode Sans',
  fonts: [
    { src: fontSource(encodeSans500), fontWeight: 500 },
    { src: fontSource(encodeSans600), fontWeight: 600 },
    { src: fontSource(encodeSans700), fontWeight: 700 }
  ]
});

// Disable automatic hyphenation to keep words intact across lines.
Font.registerHyphenationCallback((word) => [word]);

// ─── Desert & Sea Palette ───────────────────────────────────────────────────

const C = {
  LIGHT_SAND: '#f9f6f2',
  SAND: '#e6d5b8',
  DESERT: '#c1814d',
  TERRACOTTA: '#a65d57',
  DUSK: '#694f5d',
  SEA: '#2c5784',
  DEEP_SEA: '#1a374d',
  TEXT: '#2d2d2d',
  SECONDARY: '#595959'
} as const;
const CONTENT_SAFE_INSET = 18;
const SIDEBAR_WIDTH = RESUME_PAGE.primarySidebarWidth;
const SECONDARY_SIDEBAR_WIDTH = RESUME_PAGE.secondarySidebarWidth;

// ─── Refined Stylesheet ─────────────────────────────────────────────────────

const S = StyleSheet.create({
  page: {
    backgroundColor: '#ffffff',
    flexDirection: 'row-reverse',
    fontFamily: 'Libre Franklin',
    fontSize: 9.5,
    color: C.TEXT
  },

  // ── Left sidebar — desert gradient feel ──────────────────────────────────
  sidebar: {
    height: RESUME_PAGE.height,
    width: SIDEBAR_WIDTH,
    paddingTop: 28 + CONTENT_SAFE_INSET,
    paddingBottom: 28 + CONTENT_SAFE_INSET,
    paddingLeft: 18,
    paddingRight: 18 + CONTENT_SAFE_INSET,
    flexDirection: 'column',
    borderLeftWidth: 1,
    borderLeftColor: C.SAND,
    borderLeftStyle: 'solid',
    position: 'relative'
  },
  sidebarName: {
    fontFamily: 'Encode Sans',
    fontWeight: 600,
    fontSize: 22,
    color: C.DEEP_SEA,
    letterSpacing: -0.6,
    lineHeight: 0.95,
    marginBottom: 6
  },
  sidebarTitle: {
    fontFamily: 'Encode Sans',
    fontWeight: 400,
    fontSize: 8,
    color: C.DESERT,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 18,
    lineHeight: 1.4
  },
  contactBlock: {
    marginBottom: 14
  },
  contactLabel: {
    fontFamily: 'Encode Sans',
    fontWeight: 600,
    fontSize: 7,
    color: C.TERRACOTTA,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 5
  },
  contactText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.TEXT,
    lineHeight: 1.4,
    marginBottom: 2
  },
  contactLink: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.SEA,
    lineHeight: 1.4,
    marginBottom: 2
  },
  sidebarMetaBlock: {
    flexShrink: 0,
    marginBottom: 16
  },
  sidebarMetaLabel: {
    fontFamily: 'Encode Sans',
    color: C.TERRACOTTA,
    textTransform: 'uppercase',
    ...RESUME_TYPE.sidebarHeading
  },
  sidebarMetaText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.35,
    marginBottom: 3
  },
  sidebarIntro: {
    flexShrink: 0,
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    color: C.TEXT,
    ...RESUME_TYPE.intro
  },
  sidebarBottom: {
    marginTop: 'auto',
    flexDirection: 'column'
  },
  sidebarLogoWrap: {
    width: 24,
    height: 31
  },
  sidebarRule: {
    width: 48,
    height: 2,
    marginTop: 10,
    backgroundColor: C.DESERT,
    opacity: 0.4
  },

  // ── Main content area ─────────────────────────────────────────────────────
  mainContent: {
    height: RESUME_PAGE.height,
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: 28 + CONTENT_SAFE_INSET,
    paddingRight: RESUME_PAGE.primaryRight,
    paddingBottom: RESUME_PAGE.primaryBottom,
    paddingLeft: RESUME_PAGE.primaryLeft,
    flexDirection: 'column'
  },
  mainHeaderRow: {
    flexShrink: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    columnGap: 10
  },
  mainHeaderIdentity: {
    flex: 1,
    paddingRight: 8
  },
  mainName: {
    fontFamily: 'Encode Sans',
    color: C.DEEP_SEA,
    ...RESUME_TYPE.name
  },
  mainTitle: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 9,
    color: C.DESERT,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    lineHeight: 1.4
  },
  mainIdentityContact: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.35,
    marginTop: 0
  },
  mainContactColumn: {
    maxWidth: 190,
    alignItems: 'flex-end'
  },
  mainContactText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.35,
    textAlign: 'right',
    marginBottom: 2
  },
  mainContactLink: {
    textDecoration: 'none',
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.SEA,
    lineHeight: 1.35,
    textAlign: 'right',
    marginBottom: 2
  },
  mainHeaderRule: {
    height: 1,
    backgroundColor: C.DESERT,
    opacity: 0.5,
    marginBottom: 8
  },
  sectionHeader: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 9
  },
  sectionMarker: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.TERRACOTTA,
    marginRight: 6,
    marginTop: 1,
    flexShrink: 0
  },
  sectionMarkerHollow: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: C.TERRACOTTA,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    marginRight: 6,
    marginTop: 1,
    flexShrink: 0
  },
  sectionLabel: {
    fontFamily: 'Encode Sans',
    color: C.SEA,
    textTransform: 'uppercase',
    ...RESUME_TYPE.section
  },

  // ── Experience card with elevation ────────────────────────────────────────
  expCard: {
    flexShrink: 0,
    backgroundColor: 'transparent',
    marginBottom: RESUME_CARD.gap,
    paddingVertical: RESUME_CARD.verticalPadding,
    paddingHorizontal: RESUME_CARD.horizontalPadding,
    flexDirection: 'column'
  },
  expDateBadge: {
    backgroundColor: '#f7f3ed',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.SECONDARY,
    letterSpacing: 0.4
  },
  expHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    columnGap: 8,
    marginBottom: 5
  },
  expHeaderMain: {
    flex: 1
  },
  expRole: {
    fontFamily: 'Encode Sans',
    color: C.DEEP_SEA,
    marginBottom: 2,
    ...RESUME_TYPE.role
  },
  expCompany: {
    fontFamily: 'Libre Franklin',
    color: C.TERRACOTTA,
    marginBottom: 0,
    ...RESUME_TYPE.company
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 2,
    alignItems: 'flex-start'
  },
  bulletMark: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: C.DESERT,
    marginRight: 6,
    marginTop: 4,
    flexShrink: 0
  },
  bulletText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    flex: 1,
    color: C.TEXT,
    ...RESUME_TYPE.bullet
  },
  expSubSpotlight: {
    marginTop: 7,
    marginLeft: 0,
    marginBottom: 6,
    borderLeftWidth: 3,
    borderLeftColor: C.SEA,
    borderLeftStyle: 'solid',
    borderTopWidth: 1,
    borderTopColor: C.SAND,
    borderTopStyle: 'solid',
    borderRightWidth: 1,
    borderRightColor: C.SAND,
    borderRightStyle: 'solid',
    borderBottomWidth: 1,
    borderBottomColor: C.SAND,
    borderBottomStyle: 'solid',
    borderTopRightRadius: 7,
    borderBottomRightRadius: 7,
    paddingVertical: RESUME_CARD.spotlightVerticalPadding,
    paddingHorizontal: RESUME_CARD.spotlightHorizontalPadding,
    backgroundColor: '#f6f8fb'
  },
  expSubSpotlightTitle: {
    fontFamily: 'Encode Sans',
    color: C.DEEP_SEA,
    ...RESUME_TYPE.spotlightTitle
  },
  expSubSpotlightMetric: {
    fontFamily: 'Encode Sans',
    color: C.SEA,
    ...RESUME_TYPE.spotlightMetric
  },
  expSubSpotlightImpact: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    color: C.TEXT,
    ...RESUME_TYPE.spotlightImpact
  },

  // ── Page 2 specific styles ───────────────────────────────────────────────
  page2: {
    backgroundColor: '#ffffff',
    flexDirection: 'row-reverse',
    fontFamily: 'Libre Franklin',
    fontSize: 8.5,
    color: C.TEXT
  },
  page2Sidebar: {
    height: RESUME_PAGE.height,
    width: SECONDARY_SIDEBAR_WIDTH,
    paddingTop: 28 + CONTENT_SAFE_INSET,
    paddingBottom: RESUME_PAGE.secondaryBottom,
    paddingLeft: 16,
    paddingRight: 16 + CONTENT_SAFE_INSET,
    borderLeftWidth: 1,
    borderLeftColor: C.SAND,
    borderLeftStyle: 'solid',
    position: 'relative',
    flexDirection: 'column'
  },
  page2Name: {
    fontFamily: 'Encode Sans',
    fontWeight: 500,
    fontSize: 18,
    color: C.DEEP_SEA,
    letterSpacing: -0.3,
    lineHeight: 1,
    marginBottom: 6
  },
  page2Continued: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.SECONDARY,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 14
  },
  page2AsideCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: C.SAND,
    borderStyle: 'solid',
    borderRadius: 8,
    padding: 10
  },
  page2AsideSpacer: {
    flex: 1
  },
  page2AsideLogo: {
    marginBottom: 10
  },
  page2AsideRule: {
    height: 1,
    backgroundColor: C.DEEP_SEA,
    opacity: 0.3,
    marginBottom: 6
  },
  page2AsideFooter: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.DEEP_SEA,
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  sidebarPageNumber: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.DEEP_SEA,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: 6
  },
  page2Main: {
    height: RESUME_PAGE.height,
    flex: 1,
    paddingTop: 28 + CONTENT_SAFE_INSET,
    paddingBottom: RESUME_PAGE.secondaryBottom,
    paddingLeft: RESUME_PAGE.secondaryLeft,
    paddingRight: 24 + CONTENT_SAFE_INSET,
    flexDirection: 'column'
  },
  snapshotCard: {
    flexShrink: 0,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: RESUME_CARD.gap,
    paddingVertical: RESUME_CARD.verticalPadding,
    paddingHorizontal: 12,
    flexDirection: 'column'
  },
  snapshotHighlightCard: {
    backgroundColor: '#ffffff'
  },
  snapshotDateBadge: {
    position: 'absolute',
    right: 10,
    top: 10,
    backgroundColor: C.SAND,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 6.5,
    color: C.SECONDARY,
    letterSpacing: 0.4
  },
  snapshotHighlightBadge: {
    position: 'absolute',
    right: 10,
    top: 10,
    backgroundColor: C.SEA,
    borderWidth: 1,
    borderColor: C.SEA,
    borderStyle: 'solid',
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontFamily: 'Encode Sans',
    fontWeight: 600,
    fontSize: 6.3,
    color: C.SAND,
    textAlign: 'center',
    lineHeight: 1.1,
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  snapshotTitle: {
    fontFamily: 'Encode Sans',
    fontWeight: 600,
    fontSize: 9.2,
    color: C.DEEP_SEA,
    marginBottom: 4,
    letterSpacing: -0.1
  },
  snapshotTitleWithDate: {
    paddingRight: 60
  },
  snapshotTitleWithBadge: {
    paddingRight: 74
  },
  snapshotMetric: {
    fontFamily: 'Encode Sans',
    fontWeight: 600,
    fontSize: 10.3,
    color: C.SEA,
    lineHeight: 1.2,
    marginBottom: 4,
    letterSpacing: -0.2
  },
  snapshotImpact: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.38
  },
  snapshotText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8.5,
    color: C.SEA,
    lineHeight: 1.35
  },
  snapshotSkillRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4
  },
  snapshotSkillDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.DESERT,
    marginRight: 5,
    marginTop: 4,
    flexShrink: 0
  },
  // No `flex: 1` here (unlike snapshotSkillText): in a column it zeroes the
  // paragraph's height and the next role group overlaps it.
  earlierPositions: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: EARLIER_POSITIONS_LINE_HEIGHT,
    marginTop: 2
  },
  snapshotSkillText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.35,
    flex: 1
  },
  snapshotSkillBody: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 8,
    color: C.TEXT,
    lineHeight: 1.35
  },
  spacer: { flex: 1 },
  footerRule: {
    height: 0.5,
    backgroundColor: C.SAND,
    marginBottom: 6,
    marginTop: 16
  },
  footerText: {
    fontFamily: 'Libre Franklin',
    fontWeight: 400,
    fontSize: 7,
    color: C.SECONDARY,
    textAlign: 'left',
    letterSpacing: 0.6
  }
});

// ─── Visual Components ──────────────────────────────────────────────────────

const SectionHeading = ({ label, hollow = false }: { label: string; hollow?: boolean }) => (
  <View style={S.sectionHeader}>
    <View style={hollow ? S.sectionMarkerHollow : S.sectionMarker} />
    <Text style={S.sectionLabel}>{label.toUpperCase()}</Text>
  </View>
);

const BulletLines = ({ highlights }: { highlights: string[] }) => (
  <>
    {(highlights || []).filter(Boolean).map((line, i) => (
      <View key={i} style={S.bulletRow}>
        <View style={S.bulletMark} />
        <Text style={S.bulletText}>{line}</Text>
      </View>
    ))}
  </>
);

const toExternalUrl = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
};

const BrandLogoMark = () => (
  <Svg viewBox='0 0 1000 1289.11' style={S.sidebarLogoWrap}>
    <Path
      d='M130.76,132.41h503.79C568.89,51.62,468.71,0,356.48,0c-85.56,0-164.12,30.01-225.72,80.07-19.2,15.6-36.75,33.15-52.35,52.34h52.35Z'
      fill={C.DEEP_SEA}
      fillRule='evenodd'
    />
    <Path
      d='M867.59,421.58v503.79c80.8-65.67,132.41-165.84,132.41-278.07,0-85.56-30.01-164.12-80.07-225.72-15.6-19.2-33.15-36.75-52.34-52.35v52.35Z'
      fill={C.DEEP_SEA}
      fillRule='evenodd'
    />
    <Path
      d='M582.21,1156.69H78.41c65.67,80.8,165.84,132.41,278.07,132.41,85.56,0,164.12-30.01,225.72-80.07,19.2-15.6,36.75-33.15,52.35-52.34h-52.35Z'
      fill={C.DEEP_SEA}
      fillRule='evenodd'
    />
    <Path
      d='M356.49,1003.43C160.11,1003.43.35,843.67.35,647.3s159.76-356.13,356.13-356.13,356.13,159.76,356.13,356.13-159.76,356.13-356.13,356.13ZM356.49,421.58c-124.46,0-225.72,101.26-225.72,225.72s101.26,225.72,225.72,225.72,225.72-101.26,225.72-225.72-101.26-225.72-225.72-225.72Z'
      fill={C.DEEP_SEA}
    />
    <Path
      d='M681.87,780.25c21.13-43.23,33.02-90.93,33.4-141.07h-.02c0-.8.02-1.59.02-2.38v-347.39c-53.33,13.4-97.76,45.8-123.61,88.53l90.21,402.31Z'
      fill={C.DEEP_SEA}
      fillRule='evenodd'
    />
    <Path
      d='M490.84,320.34c-43.23-21.13-90.93-33.02-141.07-33.4v.02c-.8,0-1.59-.02-2.38-.02H0c13.4,53.33,45.8,97.76,88.53,123.61l402.31-90.21Z'
      fill={C.DEEP_SEA}
      fillRule='evenodd'
    />
  </Svg>
);

const SnapshotCard = ({
  title,
  date,
  variant = 'default',
  frameless = false,
  children
}: {
  title?: string;
  date?: string;
  variant?: 'default' | 'highlight';
  frameless?: boolean;
  children: React.ReactNode;
}) => {
  const isHighlight = variant === 'highlight';

  return (
    <View
      wrap={false}
      style={isHighlight ? [S.snapshotCard, S.snapshotHighlightCard] : frameless ? [S.snapshotCard, { backgroundColor: 'transparent' }] : S.snapshotCard}
    >
      {date && <Text style={S.snapshotDateBadge}>{date}</Text>}
      {title ? <Text style={date ? [S.snapshotTitle, S.snapshotTitleWithDate] : S.snapshotTitle}>{title}</Text> : null}
      {children}
    </View>
  );
};

interface ExpEntryProps {
  role: string;
  company: string;
  date: string;
  highlights: string[];
  subSpotlight?: {
    title?: string;
    metric?: string;
    impact?: string;
  };
}

// Card-based experience entry with modern styling
const ExpEntry = ({ role, company, date, highlights, subSpotlight }: ExpEntryProps) => {
  const hasSubSpotlight = Boolean(subSpotlight?.title?.trim() || subSpotlight?.metric?.trim() || subSpotlight?.impact?.trim());

  return (
    <View style={S.expCard} wrap={false}>
      <View style={S.expHeaderRow}>
        <View style={S.expHeaderMain}>
          <Text style={S.expRole}>{role}</Text>
          {company.trim() && <Text style={S.expCompany}>{company}</Text>}
        </View>
        {date.trim() && <Text style={S.expDateBadge}>{date}</Text>}
      </View>

      {hasSubSpotlight && (
        <View style={S.expSubSpotlight}>
          {subSpotlight?.title?.trim() && <Text style={S.expSubSpotlightTitle}>{subSpotlight.title}</Text>}
          {subSpotlight?.metric?.trim() && <Text style={S.expSubSpotlightMetric}>{subSpotlight.metric}</Text>}
          {subSpotlight?.impact?.trim() && <Text style={S.expSubSpotlightImpact}>{subSpotlight.impact}</Text>}
        </View>
      )}

      <BulletLines highlights={highlights} />
    </View>
  );
};

// ─── Document ────────────────────────────────────────────────────────────────

const PdfEarlierExperience = ({ card }: { card: Extract<ResumeSecondaryCard, { type: 'earlier' }> }) => (
  <SnapshotCard frameless>
    {card.groups.map((group, groupIndex) => (
      <View key={group.id} style={{ marginTop: groupIndex > 0 ? EARLIER_GROUP_GAP : 0 }} wrap={false}>
        <Text style={{ fontFamily: 'Encode Sans', fontWeight: 500, fontSize: 8.5, color: C.DEEP_SEA }}>
          {group.role}
          {group.date ? <Text style={{ color: C.SECONDARY }}>{` · ${group.date}`}</Text> : null}
        </Text>
        {group.positions.length > 0 && (
          <Text style={S.earlierPositions}>
            {group.positions.map((position, index) => (
              <React.Fragment key={`${group.id}-${index}`}>
                {index > 0 && <Text style={{ color: C.DESERT }}>{EARLIER_POSITION_SEPARATOR}</Text>}
                {position}
              </React.Fragment>
            ))}
          </Text>
        )}
      </View>
    ))}
  </SnapshotCard>
);

const PdfStaffArchetype = ({ staff }: { staff: ResumeStaffArchetype }) => {
  const L = ARCHETYPE_LAYOUT;
  const width = RESUME_SIDEBAR.primaryContentWidth;
  const chart = archetypeChartGeometry(width);
  const [topLeft, topRight, bottomRight, bottomLeft] = staff.archetypes;
  const label = (item: ResumeArchetypeScore) => {
    const rank = archetypeRank(staff, item.id);
    return (
      <Text
        style={{
          fontFamily: 'Encode Sans',
          fontSize: L.labelFontSize,
          lineHeight: L.labelRowHeight / L.labelFontSize,
          fontWeight: rank === 'primary' ? 700 : 500,
          color: rank === 'primary' ? C.DEEP_SEA : rank === 'secondary' ? C.TEXT : ARCHETYPE_MUTED
        }}
      >
        {item.label}
      </Text>
    );
  };
  const row = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, height: L.labelRowHeight };
  const legendText = { fontFamily: 'Libre Franklin', fontWeight: 400, fontSize: L.legendFontSize, color: C.SECONDARY, marginLeft: 3 };
  return (
    <View style={S.sidebarMetaBlock} wrap={false}>
      <Text style={S.sidebarMetaLabel}>Staff Archetype</Text>
      <View style={row}>
        {label(topLeft)}
        {label(topRight)}
      </View>
      <Svg width={width} height={L.chartHeight} viewBox={`0 0 ${width} ${L.chartHeight}`} style={{ marginVertical: L.rowGap }}>
        {[1, 2, 3, 4, 5].map((score) => (
          <Polygon key={score} points={chart.ring(score)} fill='none' stroke='#d9d9d9' strokeWidth={0.5} />
        ))}
        <Line x1={chart.corners[0][0]} y1={chart.corners[0][1]} x2={chart.corners[2][0]} y2={chart.corners[2][1]} stroke='#d9d9d9' strokeWidth={0.5} />
        <Line x1={chart.corners[1][0]} y1={chart.corners[1][1]} x2={chart.corners[3][0]} y2={chart.corners[3][1]} stroke='#d9d9d9' strokeWidth={0.5} />
        <Polygon points={chart.shape(staff.archetypes.map((item) => item.demonstrated))} fill={C.DEEP_SEA} fillOpacity={0.18} stroke={C.DEEP_SEA} strokeWidth={1} />
        <Polygon points={chart.shape(staff.archetypes.map((item) => item.affinity))} fill='none' stroke={C.DESERT} strokeWidth={1} strokeDasharray='2.5 2' />
      </Svg>
      <View style={row}>
        {label(bottomLeft)}
        {label(bottomRight)}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: L.legendRowHeight, marginTop: L.legendGap }}>
        <View style={{ width: 7, height: 7, backgroundColor: 'rgba(26, 55, 77, 0.18)', borderWidth: 1, borderColor: C.DEEP_SEA }} />
        <Text style={legendText}>{ARCHETYPE_LEGEND.demonstrated}</Text>
        <Svg width={10} height={2} style={{ marginLeft: 10 }}>
          <Line x1={0} y1={1} x2={10} y2={1} stroke={C.DESERT} strokeWidth={1} strokeDasharray='2.5 2' />
        </Svg>
        <Text style={legendText}>{ARCHETYPE_LEGEND.affinity}</Text>
      </View>
    </View>
  );
};

const PdfSidebarExpertise = ({ groups }: { groups: ResumeExpertiseGroup[] }) =>
  groups.length === 0 ? null : (
    <View style={S.sidebarMetaBlock}>
      <Text style={S.sidebarMetaLabel}>Expertise</Text>
      {groups.map((group) => (
        <View key={`sidebar-expertise-${group.id}`} style={{ marginBottom: 7 }}>
          <Text
            style={{
              fontFamily: 'Encode Sans',
              fontWeight: 500,
              fontSize: 7.5,
              color: C.DEEP_SEA,
              letterSpacing: 0.2,
              marginBottom: 3
            }}
          >
            {group.title}
          </Text>
          <Text
            style={{
              fontFamily: 'Libre Franklin',
              fontWeight: 400,
              fontSize: 7,
              color: C.TEXT,
              lineHeight: 1.35
            }}
          >
            {group.text}
          </Text>
        </View>
      ))}
    </View>
  );

export type ResumeLetterPdfProps = ResumeLetterProps;

export const ResumeLetterPdf: React.FC<ResumeLetterPdfProps> = (props) => {
  const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  const { name, title, email, phone, location, contactLinks, languages, introStatement, education } = props;
  const links = (contactLinks || []).map((item) => clean(item)).filter(Boolean);
  const languageItems = (languages || []).filter((item) => item && (clean(item.language) || clean(item.proficiency)));
  const educationItems = (education || []).filter((item) => item && (clean(item.degree) || clean(item.school) || clean(item.date)));
  const {
    primary: primaryCards,
    secondary: secondaryPages,
    expertise: { primary: expertiseGroups, secondary: secondaryExpertise }
  } = buildResumePaginatedCards(props);

  return (
    <Document
      onRender={(result) => {
        // Renderer 4.3 exposes layout at runtime but omits it from OnRenderProps.
        const { _INTERNAL__LAYOUT__DATA_ } = result as unknown as { _INTERNAL__LAYOUT__DATA_: Parameters<typeof assertResumePdfLayoutFits>[0] };
        assertResumePdfLayoutFits(_INTERNAL__LAYOUT__DATA_, secondaryPages.length + 1);
      }}
    >
      {/* ══════════════════════════════════════ PAGE 1 ══════════════════════════════════════ */}
      <Page size='LETTER' style={S.page}>
        {/* Sidebar */}
        <View style={S.sidebar}>
          {/* Subtle vertical gradient background */}
          <Svg
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: SIDEBAR_WIDTH,
              height: 792
            }}
          >
            <Defs>
              <LinearGradient id='desertGradient' x1='0' y1='0' x2='0' y2='1'>
                <Stop offset='0%' stopColor={C.DESERT} stopOpacity='0.08' />
                <Stop offset='50%' stopColor={C.TERRACOTTA} stopOpacity='0.03' />
                <Stop offset='100%' stopColor={C.SEA} stopOpacity='0.07' />
              </LinearGradient>
            </Defs>
            <Rect x='0' y='0' width={`${SIDEBAR_WIDTH}`} height='792' fill='url(#desertGradient)' />
          </Svg>

          {educationItems.length > 0 && (
            <View style={S.sidebarMetaBlock}>
              <Text style={S.sidebarMetaLabel}>Education</Text>
              {educationItems.map((item) => (
                <View key={`sidebar-education-${item.id}`} style={{ marginBottom: 7 }}>
                  <Text
                    style={{
                      fontFamily: 'Encode Sans',
                      fontWeight: 500,
                      fontSize: 7.5,
                      color: C.DEEP_SEA,
                      letterSpacing: 0.2,
                      marginBottom: 3
                    }}
                  >
                    {item.degree || 'Education'}
                  </Text>
                  <Text
                    style={{
                      fontFamily: 'Libre Franklin',
                      fontWeight: 400,
                      fontSize: 7,
                      color: C.TEXT,
                      lineHeight: 1.35
                    }}
                  >
                    {item.school}
                    {clean(item.date) ? ` · ${item.date}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {props.staffArchetype && <PdfStaffArchetype staff={props.staffArchetype} />}

          <PdfSidebarExpertise groups={expertiseGroups} />

          {languageItems.length > 0 && (
            <View style={S.sidebarMetaBlock}>
              <Text style={S.sidebarMetaLabel}>Languages</Text>
              {languageItems.map((item, index) => (
                <Text key={`language-${index}`} style={S.sidebarMetaText}>
                  {item.language}
                  {clean(item.proficiency) ? ` — ${item.proficiency}` : ''}
                </Text>
              ))}
            </View>
          )}

          {introStatement?.trim() && <Text style={S.sidebarIntro}>{introStatement}</Text>}

          <View style={S.sidebarBottom}>
            <BrandLogoMark />
            <View style={S.sidebarRule} />
            <Text style={S.sidebarPageNumber}>Page 1</Text>
          </View>
        </View>

        {/* Main Content Area */}
        <View style={S.mainContent}>
          <View style={S.mainHeaderRow}>
            <View style={S.mainHeaderIdentity}>
              <Text style={S.mainName}>{name}</Text>
              <Text style={S.mainTitle}>{title}</Text>
              <Text style={[S.mainIdentityContact, { marginTop: 3 }]}>{email}</Text>
              <Text style={S.mainIdentityContact}>{location}</Text>
            </View>
            <View style={S.mainContactColumn}>
              {phone?.trim() && <Text style={S.mainContactText}>{phone}</Text>}
              {links.map((link, index) => {
                const href = toExternalUrl(link);
                return (
                  <Link key={`contact-main-link-${index}`} src={href} style={S.mainContactLink}>
                    {link}
                  </Link>
                );
              })}
            </View>
          </View>

          <View style={S.mainHeaderRule} />

          {primaryCards.map((card, index) => {
            const showSectionHeading = index === 0 || primaryCards[index - 1].section !== card.section;
            return (
              <React.Fragment key={card.id}>
                {showSectionHeading && <SectionHeading label={card.section} />}
                {card.type === 'experience' && (
                  <ExpEntry
                    role={card.title || 'Experience'}
                    company={card.company}
                    date={card.date}
                    highlights={card.highlights}
                    subSpotlight={card.subSpotlight}
                  />
                )}
                {card.type === 'spotlight' && (
                  <SnapshotCard title={card.title || 'Outstanding Achievement'} variant='highlight'>
                    {card.metric && <Text style={S.snapshotMetric}>{card.metric}</Text>}
                    {card.impact && <Text style={S.snapshotImpact}>{card.impact}</Text>}
                  </SnapshotCard>
                )}
                {card.type === 'earlier' && <PdfEarlierExperience card={card} />}
              </React.Fragment>
            );
          })}
        </View>
      </Page>

      {/* ══════════════════════════════════════ SECONDARY PAGES ══════════════════════════════════════ */}
      {secondaryPages.map((cards, pageIndex) => (
        <Page key={`secondary-${pageIndex}`} size='LETTER' style={S.page2}>
          <View style={S.page2Sidebar}>
            <Svg
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: SECONDARY_SIDEBAR_WIDTH,
                height: 792
              }}
            >
              <Defs>
                <LinearGradient id={`desertGradientP2-${pageIndex}`} x1='0' y1='0' x2='0' y2='1'>
                  <Stop offset='0%' stopColor={C.DESERT} stopOpacity='0.12' />
                  <Stop offset='50%' stopColor={C.TERRACOTTA} stopOpacity='0.04' />
                  <Stop offset='100%' stopColor={C.SEA} stopOpacity='0.1' />
                </LinearGradient>
              </Defs>
              <Rect x='0' y='0' width={`${SECONDARY_SIDEBAR_WIDTH}`} height='792' fill={`url(#desertGradientP2-${pageIndex})`} />
            </Svg>

            <Text style={S.page2Name}>{name}</Text>
            <Text style={S.page2Continued}>Continued</Text>

            <PdfSidebarExpertise groups={secondaryExpertise[pageIndex] || []} />

            <View style={S.page2AsideSpacer} />
            <View style={S.page2AsideLogo}>
              <BrandLogoMark />
            </View>
            <View style={S.page2AsideRule} />
            <Text style={S.page2AsideFooter}>Page {pageIndex + 2}</Text>
          </View>

          <View style={S.page2Main}>
            {cards.map((card, index) => {
              const showSectionHeading = index === 0 || cards[index - 1].section !== card.section;
              return (
                <React.Fragment key={card.id}>
                  {showSectionHeading && <SectionHeading label={card.section} />}
                  {card.type === 'experience' && (
                    <ExpEntry
                      role={card.title || 'Experience'}
                      company={card.company}
                      date={card.date}
                      highlights={card.highlights}
                      subSpotlight={card.subSpotlight}
                    />
                  )}
                  {card.type === 'spotlight' && (
                    <SnapshotCard title={card.title || 'Outstanding Achievement'} variant='highlight'>
                      {card.metric && <Text style={S.snapshotMetric}>{card.metric}</Text>}
                      {card.impact && <Text style={S.snapshotImpact}>{card.impact}</Text>}
                    </SnapshotCard>
                  )}
                  {card.type === 'earlier' && <PdfEarlierExperience card={card} />}
                </React.Fragment>
              );
            })}

            <View style={S.spacer} />

            <View style={S.footerRule} />
            <Text style={S.footerText}>Generated with Broadway · broadway.gaulatti.com</Text>
          </View>
        </Page>
      ))}
    </Document>
  );
};
