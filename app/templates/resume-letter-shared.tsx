/**
 * Shared constants and components for Resume Letter templates
 * Used by both TemplateResumeLetterP1 and TemplateResumeLetterP2
 */

import React from 'react';
import { RESUME_CARD, RESUME_TYPE } from './resumeGeometry';
import { ARCHETYPE_LAYOUT, ARCHETYPE_LEGEND, ARCHETYPE_MUTED, archetypeChartGeometry, archetypeRank } from './resumeArchetype';
import type { ResumeArchetypeScore, ResumeStaffArchetype } from './TemplateResumeLetterP1';
import { EARLIER_GROUP_GAP, EARLIER_POSITION_SEPARATOR, EARLIER_POSITIONS_LINE_HEIGHT, type ResumeEarlierGroup } from './resumeSecondaryLayout';

// ─── Desert & Sea Palette ───────────────────────────────────────────────────

export const C = {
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

// ─── Typography ─────────────────────────────────────────────────────────────

export const FONT_DISPLAY = "'Encode Sans', -apple-system, system-ui, sans-serif";
export const FONT_BODY = "'Libre Franklin', -apple-system, system-ui, sans-serif";

// ─── Layout Constants ───────────────────────────────────────────────────────

export const CONTENT_SAFE_INSET = 18;
export const CARD_VERTICAL_PADDING = RESUME_CARD.verticalPadding;
export const CARD_GAP = RESUME_CARD.gap;

// ─── Shared Components ──────────────────────────────────────────────────────

export const Bullet = ({ text }: { text: string }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '2px' }}>
    <span
      style={{
        width: '5px',
        height: '5px',
        borderRadius: '50%',
        backgroundColor: C.DESERT,
        marginRight: '6px',
        marginTop: '4px',
        flexShrink: 0,
        display: 'inline-block'
      }}
    />
    <span
      style={{
        fontFamily: FONT_BODY,
        color: C.TEXT,
        ...RESUME_TYPE.bullet
      }}
    >
      {text}
    </span>
  </div>
);

export const SectionHeading = ({ label }: { label: string }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '7px',
      marginTop: '16px',
      marginBottom: '9px'
    }}
  >
    <span
      style={{
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        border: `1.3px solid ${C.TERRACOTTA}`,
        backgroundColor: C.TERRACOTTA,
        display: 'inline-block',
        flexShrink: 0
      }}
    />
    <span
      style={{
        fontFamily: FONT_DISPLAY,
        color: C.SEA,
        textTransform: 'uppercase',
        ...RESUME_TYPE.section
      }}
    >
      {label}
    </span>
  </div>
);

interface SnapshotCardProps {
  title?: string;
  date?: string;
  variant?: 'default' | 'highlight';
  frameless?: boolean;
  children: React.ReactNode;
}

export const SnapshotCard = ({ title, date, variant = 'default', frameless = false, children }: SnapshotCardProps) => {
  const isHighlight = variant === 'highlight';

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        background: '#ffffff',
        border: 'none',
        borderWidth: 0,
        borderRadius: '8px',
        padding: `${CARD_VERTICAL_PADDING}px 12px`,
        boxShadow: frameless || isHighlight ? 'none' : `0 1px 3px ${C.SAND}60, 0 1px 2px ${C.SAND}40`,
        position: 'relative',
        marginBottom: `${CARD_GAP}px`
      }}
    >
      {/* Date badge */}
      {date && (
        <div
          style={{
            position: 'absolute',
            right: '10px',
            top: '8px',
            backgroundColor: `${C.SAND}55`,
            padding: '2px 7px',
            borderRadius: '5px',
            fontFamily: FONT_BODY,
            fontSize: '7px',
            color: C.SECONDARY,
            letterSpacing: '0.4px'
          }}
        >
          {date}
        </div>
      )}

      <div style={{ paddingRight: date ? '72px' : 0 }}>
        {title ? (
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontWeight: 500,
              fontSize: '9px',
              color: C.DEEP_SEA,
              marginBottom: '5px',
              letterSpacing: '-0.1px'
            }}
          >
            {title}
          </div>
        ) : null}
        {children}
      </div>
    </div>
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

export const ExpEntry = ({ role, company, date, highlights, subSpotlight }: ExpEntryProps) => {
  const hasSubSpotlight = Boolean(subSpotlight?.title?.trim() || subSpotlight?.metric?.trim() || subSpotlight?.impact?.trim());

  return (
    <div
      style={{
        backgroundColor: 'transparent',
        borderRadius: 0,
        padding: `${CARD_VERTICAL_PADDING}px ${RESUME_CARD.horizontalPadding}px`,
        position: 'relative',
        marginBottom: `${CARD_GAP}px`
      }}
    >
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '5px'
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                color: C.DEEP_SEA,
                marginBottom: company ? '3px' : 0,
                ...RESUME_TYPE.role
              }}
            >
              {role}
            </div>

            {company && (
              <div
                style={{
                  fontFamily: FONT_BODY,
                  color: C.TERRACOTTA,
                  ...RESUME_TYPE.company
                }}
              >
                {company}
              </div>
            )}
          </div>

          {date && (
            <div
              style={{
                backgroundColor: `${C.SAND}50`,
                padding: '3px 8px',
                borderRadius: '5px',
                fontSize: '7px',
                color: C.SECONDARY,
                fontFamily: FONT_BODY,
                letterSpacing: '0.4px',
                whiteSpace: 'nowrap'
              }}
            >
              {date}
            </div>
          )}
        </div>

        {hasSubSpotlight && (
          <div
            style={{
              marginTop: '7px',
              marginLeft: '0px',
              marginBottom: '6px',
              borderLeft: `3px solid ${C.SEA}`,
              borderTop: `1px solid ${C.SAND}`,
              borderRight: `1px solid ${C.SAND}`,
              borderBottom: `1px solid ${C.SAND}`,
              background: `linear-gradient(90deg, ${C.SEA}14 0%, #ffffff 80%)`,
              borderRadius: '0 7px 7px 0',
              padding: '6px 8px'
            }}
          >
            {subSpotlight?.title?.trim() && (
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  color: C.DEEP_SEA,
                  ...RESUME_TYPE.spotlightTitle
                }}
              >
                {subSpotlight.title}
              </div>
            )}
            {subSpotlight?.metric?.trim() && (
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  color: C.SEA,
                  ...RESUME_TYPE.spotlightMetric
                }}
              >
                {subSpotlight.metric}
              </div>
            )}
            {subSpotlight?.impact?.trim() && (
              <div
                style={{
                  fontFamily: FONT_BODY,
                  color: C.TEXT,
                  ...RESUME_TYPE.spotlightImpact
                }}
              >
                {subSpotlight.impact}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {(highlights || []).filter(Boolean).map((line, index) => (
            <Bullet key={`${role}-${index}`} text={line} />
          ))}
        </div>
      </div>
    </div>
  );
};

/** Sidebar "Expertise" block; page 1 shows the groups that fit and later pages continue the rest. */
/** Staff archetype: four archetypes on the corners of a square chart; the ranking is the label weight and colour. */
export const SidebarStaffArchetype = ({ staff, width }: { staff: ResumeStaffArchetype; width: number }) => {
  const L = ARCHETYPE_LAYOUT;
  const chart = archetypeChartGeometry(width);
  const [topLeft, topRight, bottomRight, bottomLeft] = staff.archetypes;
  const label = (item: ResumeArchetypeScore) => {
    const rank = archetypeRank(staff, item.id);
    return (
      <span style={{ fontWeight: rank === 'primary' ? 700 : 500, color: rank === 'primary' ? C.DEEP_SEA : rank === 'secondary' ? C.TEXT : ARCHETYPE_MUTED }}>
        {item.label}
      </span>
    );
  };
  const row: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    height: `${L.labelRowHeight}px`,
    lineHeight: `${L.labelRowHeight}px`,
    fontFamily: FONT_DISPLAY,
    fontSize: `${L.labelFontSize}px`,
    whiteSpace: 'nowrap'
  };
  return (
    <div style={{ marginBottom: '16px' }}>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: '8px', color: C.TERRACOTTA, letterSpacing: '1.4px', textTransform: 'uppercase' as const, marginBottom: '6px', fontWeight: 500 }}>
        Staff Archetype
      </div>
      <div style={row}>
        {label(topLeft)}
        {label(topRight)}
      </div>
      <svg width={width} height={L.chartHeight} viewBox={`0 0 ${width} ${L.chartHeight}`} style={{ display: 'block', margin: `${L.rowGap}px 0` }} aria-hidden='true'>
        {[1, 2, 3, 4, 5].map((score) => (
          <polygon key={score} points={chart.ring(score)} fill='none' stroke='#d9d9d9' strokeWidth={0.5} />
        ))}
        <line x1={chart.corners[0][0]} y1={chart.corners[0][1]} x2={chart.corners[2][0]} y2={chart.corners[2][1]} stroke='#d9d9d9' strokeWidth={0.5} />
        <line x1={chart.corners[1][0]} y1={chart.corners[1][1]} x2={chart.corners[3][0]} y2={chart.corners[3][1]} stroke='#d9d9d9' strokeWidth={0.5} />
        <polygon points={chart.shape(staff.archetypes.map((item) => item.demonstrated))} fill={C.DEEP_SEA} fillOpacity={0.18} stroke={C.DEEP_SEA} strokeWidth={1} />
        <polygon points={chart.shape(staff.archetypes.map((item) => item.affinity))} fill='none' stroke={C.DESERT} strokeWidth={1} strokeDasharray='2.5 2' />
      </svg>
      <div style={row}>
        {label(bottomLeft)}
        {label(bottomRight)}
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginTop: `${L.legendGap}px`,
          height: `${L.legendRowHeight}px`,
          fontFamily: FONT_BODY,
          fontSize: `${L.legendFontSize}px`,
          color: C.SECONDARY,
          whiteSpace: 'nowrap'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
          <span style={{ width: '7px', height: '7px', backgroundColor: 'rgba(26, 55, 77, 0.18)', border: `1px solid ${C.DEEP_SEA}`, boxSizing: 'border-box' }} />
          {ARCHETYPE_LEGEND.demonstrated}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
          <svg width={10} height={2} aria-hidden='true'>
            <line x1={0} y1={1} x2={10} y2={1} stroke={C.DESERT} strokeWidth={1} strokeDasharray='2.5 2' />
          </svg>
          {ARCHETYPE_LEGEND.affinity}
        </span>
      </div>
    </div>
  );
};

export const SidebarExpertise = ({ groups }: { groups: Array<{ id: string; title: string; text: string }> }) =>
  groups.length === 0 ? null : (
    <div style={{ marginBottom: '16px' }}>
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: '8px',
          color: C.TERRACOTTA,
          letterSpacing: '1.4px',
          textTransform: 'uppercase' as const,
          marginBottom: '6px',
          fontWeight: 500
        }}
      >
        Expertise
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
        {groups.map((group) => (
          <div key={`sidebar-expertise-${group.id}`}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: '7.5px',
                color: C.DEEP_SEA,
                letterSpacing: '0.2px',
                fontWeight: 500,
                marginBottom: '3px'
              }}
            >
              {group.title}
            </div>
            <div
              style={{
                fontFamily: FONT_BODY,
                fontSize: '7px',
                color: C.TEXT,
                lineHeight: '1.35'
              }}
            >
              {group.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

/** Earlier Experience: one line per role ("Role · dates"), with that role's positions run in below. */
export const EarlierExperienceCard = ({ groups }: { groups: ResumeEarlierGroup[] }) => (
  <SnapshotCard frameless>
    <div style={{ display: 'flex', flexDirection: 'column', gap: `${EARLIER_GROUP_GAP}px` }}>
      {groups.map((group) => (
        <div key={group.id}>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 500, fontSize: '8.5px', color: C.DEEP_SEA }}>
            {group.role}
            {group.date && <span style={{ color: C.SECONDARY }}> · {group.date}</span>}
          </div>
          {group.positions.length > 0 && (
            <div style={{ marginTop: '2px', fontFamily: FONT_BODY, fontWeight: 400, fontSize: '8px', color: C.TEXT, lineHeight: EARLIER_POSITIONS_LINE_HEIGHT }}>
              {group.positions.map((position, index) => (
                <React.Fragment key={`${group.id}-${index}`}>
                  {index > 0 && <span style={{ color: C.DESERT }}>{EARLIER_POSITION_SEPARATOR}</span>}
                  {position}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  </SnapshotCard>
);
