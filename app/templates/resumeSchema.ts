import type { ResumeLetterProps } from './TemplateResumeLetterP1';

export const RESUME_SCHEMA_VERSION = '2.1.0' as const;
/** 2.0.0 stored earlier experience as free text; each text entry loads as a role with no positions. */
export const RESUME_LEGACY_SCHEMA_VERSIONS = ['2.0.0'] as const;
export const RESUME_TEMPLATE_ID = 'resume_letter' as const;

export interface ResumeTemplateSchema {
  schemaVersion: typeof RESUME_SCHEMA_VERSION;
  templateId: typeof RESUME_TEMPLATE_ID;
  profile: {
    name: string;
    title: string;
    email: string;
    phone?: string;
    location: string;
    links?: string[];
    website?: string;
    introStatement?: string;
  };
  languages?: Array<
    | string
    | {
        language?: string;
        proficiency?: string;
      }
  >;
  spotlights?: Array<{
    title?: string;
    metric?: string;
    impact?: string;
  }>;
  experience: Array<{
    title: string;
    company: string;
    date: string;
    highlights: string[];
    subSpotlight?: {
      title?: string;
      metric?: string;
      impact?: string;
    };
  }>;
  earlierExperiences?: Array<{
    role: string;
    date?: string;
    positions?: Array<{
      company: string;
      location?: string;
      date?: string;
    }>;
  }>;
  education?: Array<{
    degree?: string;
    school?: string;
    date?: string;
  }>;
  staffArchetype?: {
    primary: string;
    secondary?: string;
    archetypes: Array<{
      id: string;
      label: string;
      demonstrated: number;
      affinity: number;
    }>;
  };
  skillGroups?: Array<{
    title?: string;
    items: string[];
  }>;
}

export interface ResumeSchemaParseResult {
  ok: boolean;
  errors: string[];
  value?: ResumeLetterProps;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const ensureString = (value: unknown, path: string, errors: string[], required = true): string => {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (!required && (value === undefined || value === null)) {
    return '';
  }
  errors.push(`${path} must be a string.`);
  return '';
};

const ensureStringArray = (value: unknown, path: string, errors: string[]): string[] => {
  if (Array.isArray(value) && value.every((entry) => typeof entry === 'string')) {
    return value.map((entry) => entry.trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\n|·|,|;/)
      .map((entry) => entry.replace(/^[-*•\s]+/, '').trim())
      .filter(Boolean);
  }
  errors.push(`${path} must be an array of strings (or a delimited string).`);
  return [];
};

export const buildResumeSchemaExample = (props: ResumeLetterProps): ResumeTemplateSchema => ({
  schemaVersion: RESUME_SCHEMA_VERSION,
  templateId: RESUME_TEMPLATE_ID,
  profile: {
    name: props.name,
    title: props.title,
    email: props.email,
    phone: props.phone || '',
    location: props.location,
    links: props.contactLinks || [],
    introStatement: props.introStatement || ''
  },
  languages: (props.languages || []).map((item) => ({
    language: item.language || '',
    proficiency: item.proficiency || ''
  })),
  spotlights: (props.spotlights || []).map((item) => ({
    title: item.title || '',
    metric: item.metric || '',
    impact: item.impact || ''
  })),
  experience: (props.experience || []).map((entry) => ({
    title: entry.title,
    company: entry.company,
    date: entry.date,
    highlights: entry.highlights || [],
    subSpotlight: entry.subSpotlight
      ? {
          title: entry.subSpotlight.title || '',
          metric: entry.subSpotlight.metric || '',
          impact: entry.subSpotlight.impact || ''
        }
      : undefined
  })),
  earlierExperiences: (props.earlierExperiences || []).map((group) => ({
    role: group.role,
    date: group.date || '',
    positions: (group.positions || []).map((position) => ({
      company: position.company,
      location: position.location || '',
      date: position.date || ''
    }))
  })),
  education: (props.education || []).map((entry) => ({
    degree: entry.degree,
    school: entry.school,
    date: entry.date
  })),
  ...(props.staffArchetype
    ? {
        staffArchetype: {
          primary: props.staffArchetype.primary,
          secondary: props.staffArchetype.secondary,
          archetypes: props.staffArchetype.archetypes.map(({ id, label, demonstrated, affinity }) => ({ id, label, demonstrated, affinity }))
        }
      }
    : {}),
  skillGroups: (props.skillGroups || []).map((group) => ({
    title: group.title,
    items: group.items || []
  }))
});

/** The archetype chart has four corners, so a staff archetype lists exactly four archetypes. */
export const STAFF_ARCHETYPE_COUNT = 4;
export const STAFF_ARCHETYPE_SCORE_MAX = 5;

const parseStaffArchetype = (value: unknown, errors: string[]): ResumeLetterProps['staffArchetype'] => {
  if (value === undefined || value === null) return null;
  if (!isRecord(value)) {
    errors.push('staffArchetype must be an object when provided.');
    return null;
  }
  const list = value.archetypes;
  if (!Array.isArray(list) || list.length !== STAFF_ARCHETYPE_COUNT) {
    errors.push(`staffArchetype.archetypes must list exactly ${STAFF_ARCHETYPE_COUNT} archetypes.`);
    return null;
  }
  const score = (raw: unknown, path: string) => {
    if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > STAFF_ARCHETYPE_SCORE_MAX) {
      errors.push(`${path} must be a number from 0 to ${STAFF_ARCHETYPE_SCORE_MAX}.`);
      return 0;
    }
    return raw;
  };
  const archetypes = list.map((entry, index) => {
    const path = `staffArchetype.archetypes[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${path} must be an object.`);
      return { id: '', label: '', demonstrated: 0, affinity: 0 };
    }
    const id = ensureString(entry.id, `${path}.id`, errors);
    const label = ensureString(entry.label, `${path}.label`, errors);
    if (typeof entry.id === 'string' && !id) errors.push(`${path}.id must not be empty.`);
    if (typeof entry.label === 'string' && !label) errors.push(`${path}.label must not be empty.`);
    return { id, label, demonstrated: score(entry.demonstrated, `${path}.demonstrated`), affinity: score(entry.affinity, `${path}.affinity`) };
  });
  const ids = archetypes.map((entry) => entry.id);
  if (new Set(ids).size !== ids.length) errors.push('staffArchetype.archetypes ids must be unique.');
  const primary = ensureString(value.primary, 'staffArchetype.primary', errors);
  const secondary = ensureString(value.secondary, 'staffArchetype.secondary', errors, false);
  if (!ids.includes(primary)) errors.push('staffArchetype.primary must be one of the archetype ids.');
  if (secondary && !ids.includes(secondary)) errors.push('staffArchetype.secondary must be one of the archetype ids.');
  if (secondary && secondary === primary) errors.push('staffArchetype.secondary must differ from the primary.');
  return { primary, secondary, archetypes };
};

export const parseResumeSchema = (input: unknown, base: ResumeLetterProps): ResumeSchemaParseResult => {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return { ok: false, errors: ['Root JSON value must be an object.'] };
  }

  const schemaVersion = ensureString(input.schemaVersion, 'schemaVersion', errors);
  const templateId = ensureString(input.templateId, 'templateId', errors);

  const isLegacy = (RESUME_LEGACY_SCHEMA_VERSIONS as readonly string[]).includes(schemaVersion);
  if (schemaVersion !== RESUME_SCHEMA_VERSION && !isLegacy) {
    errors.push(`schemaVersion must be "${RESUME_SCHEMA_VERSION}" (or legacy ${RESUME_LEGACY_SCHEMA_VERSIONS.map((v) => `"${v}"`).join(', ')}).`);
  }
  if (templateId !== RESUME_TEMPLATE_ID) {
    errors.push(`templateId must be "${RESUME_TEMPLATE_ID}".`);
  }

  const profile = input.profile;
  if (!isRecord(profile)) {
    errors.push('profile must be an object.');
  }

  const experience = input.experience;
  if (!Array.isArray(experience)) {
    errors.push('experience must be an array.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const parsedProfile = profile as Record<string, unknown>;
  const parsedExperience = experience as Array<unknown>;
  const profileLinks = parsedProfile.links;
  const normalizedContactLinks =
    profileLinks !== undefined
      ? ensureStringArray(profileLinks, 'profile.links', errors)
      : (() => {
          const legacyWebsite = ensureString(parsedProfile.website, 'profile.website', errors, false);
          return legacyWebsite ? [legacyWebsite] : [];
        })();

  const normalizedExperience = parsedExperience.map((entry, index) => {
    if (!isRecord(entry)) {
      errors.push(`experience[${index}] must be an object.`);
      return {
        id: uid('exp'),
        title: '',
        company: '',
        date: '',
        highlights: [] as string[]
      };
    }

    return {
      id: uid('exp'),
      title: ensureString(entry.title, `experience[${index}].title`, errors),
      company: ensureString(entry.company, `experience[${index}].company`, errors),
      date: ensureString(entry.date, `experience[${index}].date`, errors),
      highlights: ensureStringArray(entry.highlights, `experience[${index}].highlights`, errors),
      subSpotlight: (() => {
        const value = entry.subSpotlight;
        if (value === undefined || value === null) {
          return undefined;
        }
        if (!isRecord(value)) {
          errors.push(`experience[${index}].subSpotlight must be an object when provided.`);
          return undefined;
        }
        const title = ensureString(value.title, `experience[${index}].subSpotlight.title`, errors, false);
        const metric = ensureString(value.metric, `experience[${index}].subSpotlight.metric`, errors, false);
        const impact = ensureString(value.impact, `experience[${index}].subSpotlight.impact`, errors, false);
        if (!title && !metric && !impact) {
          return undefined;
        }
        return { title, metric, impact };
      })()
    };
  });

  const languages = input.languages;
  const normalizedLanguages: ResumeLetterProps['languages'] = [];
  if (languages !== undefined && languages !== null) {
    if (!Array.isArray(languages)) {
      errors.push('languages must be an array when provided.');
    } else {
      languages.forEach((entry, index) => {
        if (typeof entry === 'string') {
          normalizedLanguages.push({
            id: uid('lang'),
            language: entry.trim(),
            proficiency: ''
          });
          return;
        }
        if (!isRecord(entry)) {
          errors.push(`languages[${index}] must be a string or object.`);
          return;
        }
        normalizedLanguages.push({
          id: uid('lang'),
          language: ensureString(entry.language, `languages[${index}].language`, errors, false),
          proficiency: ensureString(entry.proficiency, `languages[${index}].proficiency`, errors, false)
        });
      });
    }
  }

  const spotlights = input.spotlights;
  const legacySpotlight = input.spotlight;
  const normalizedSpotlights: ResumeLetterProps['spotlights'] = [];
  if (spotlights !== undefined && spotlights !== null) {
    if (!Array.isArray(spotlights)) {
      errors.push('spotlights must be an array when provided.');
    } else {
      spotlights.forEach((entry, index) => {
        if (!isRecord(entry)) {
          errors.push(`spotlights[${index}] must be an object.`);
          return;
        }
        normalizedSpotlights.push({
          id: uid('spotlight'),
          title: ensureString(entry.title, `spotlights[${index}].title`, errors, false),
          metric: ensureString(entry.metric, `spotlights[${index}].metric`, errors, false),
          impact: ensureString(entry.impact, `spotlights[${index}].impact`, errors, false)
        });
      });
    }
  } else if (legacySpotlight !== undefined && legacySpotlight !== null) {
    if (!isRecord(legacySpotlight)) {
      errors.push('spotlight must be an object when provided.');
    } else {
      normalizedSpotlights.push({
        id: uid('spotlight'),
        title: ensureString(legacySpotlight.title, 'spotlight.title', errors, false),
        metric: ensureString(legacySpotlight.metric, 'spotlight.metric', errors, false),
        impact: ensureString(legacySpotlight.impact, 'spotlight.impact', errors, false)
      });
    }
  }

  const earlierExperiences = input.earlierExperiences;
  const legacyEarlierExperience = input.earlierExperience;
  const normalizedEarlierExperiences: ResumeLetterProps['earlierExperiences'] = [];
  const legacyEarlierGroup = (text: string) => ({ id: uid('earlier'), role: text, date: '', positions: [] });
  if (earlierExperiences !== undefined && earlierExperiences !== null) {
    if (!Array.isArray(earlierExperiences)) {
      errors.push('earlierExperiences must be an array when provided.');
    } else if (isLegacy) {
      earlierExperiences.forEach((entry, index) => {
        const text = typeof entry === 'string' ? entry.trim() : isRecord(entry) ? ensureString(entry.text, `earlierExperiences[${index}].text`, errors, false) : null;
        if (text === null) {
          errors.push(`earlierExperiences[${index}] must be a string or object.`);
        } else if (text) {
          normalizedEarlierExperiences.push(legacyEarlierGroup(text));
        }
      });
    } else {
      earlierExperiences.forEach((entry, index) => {
        const path = `earlierExperiences[${index}]`;
        if (!isRecord(entry)) {
          errors.push(`${path} must be an object with a role and positions.`);
          return;
        }
        const positions = entry.positions;
        if (positions !== undefined && positions !== null && !Array.isArray(positions)) {
          errors.push(`${path}.positions must be an array when provided.`);
          return;
        }
        normalizedEarlierExperiences.push({
          id: uid('earlier'),
          role: ensureString(entry.role, `${path}.role`, errors),
          date: ensureString(entry.date, `${path}.date`, errors, false),
          positions: ((positions as unknown[] | undefined) || []).flatMap((position, positionIndex) => {
            const positionPath = `${path}.positions[${positionIndex}]`;
            if (!isRecord(position)) {
              errors.push(`${positionPath} must be an object.`);
              return [];
            }
            return [
              {
                id: uid('earlier-position'),
                company: ensureString(position.company, `${positionPath}.company`, errors),
                location: ensureString(position.location, `${positionPath}.location`, errors, false),
                date: ensureString(position.date, `${positionPath}.date`, errors, false)
              }
            ];
          })
        });
      });
    }
  } else if (legacyEarlierExperience !== undefined) {
    const text = ensureString(legacyEarlierExperience, 'earlierExperience', errors, false);
    if (text) {
      normalizedEarlierExperiences.push(legacyEarlierGroup(text));
    }
  }

  const education = input.education;
  const normalizedEducation: ResumeLetterProps['education'] = [];
  if (education !== undefined && education !== null) {
    if (!Array.isArray(education)) {
      errors.push('education must be an array when provided.');
    } else {
      education.forEach((entry, index) => {
        if (!isRecord(entry)) {
          errors.push(`education[${index}] must be an object.`);
          return;
        }
        normalizedEducation.push({
          id: uid('edu'),
          degree: ensureString(entry.degree, `education[${index}].degree`, errors, false),
          school: ensureString(entry.school, `education[${index}].school`, errors, false),
          date: ensureString(entry.date, `education[${index}].date`, errors, false)
        });
      });
    }
  }

  const staffArchetype = parseStaffArchetype(input.staffArchetype, errors);

  const skillGroups = input.skillGroups;
  const legacyTechnicalSkills = input.technicalSkills;
  const normalizedSkillGroups: ResumeLetterProps['skillGroups'] = [];

  if (Array.isArray(skillGroups)) {
    skillGroups.forEach((entry, index) => {
      if (!isRecord(entry)) {
        errors.push(`skillGroups[${index}] must be an object.`);
        return;
      }
      normalizedSkillGroups.push({
        id: uid('skills'),
        title: ensureString(entry.title, `skillGroups[${index}].title`, errors, false),
        items: ensureStringArray(entry.items, `skillGroups[${index}].items`, errors)
      });
    });
  } else if (skillGroups !== undefined) {
    errors.push('skillGroups must be an array when provided.');
  } else if (isRecord(legacyTechnicalSkills)) {
    // Backward compatibility with v1 payloads.
    const frontend = ensureStringArray(legacyTechnicalSkills.frontendUI, 'technicalSkills.frontendUI', errors);
    const backend = ensureStringArray(legacyTechnicalSkills.backendCloud, 'technicalSkills.backendCloud', errors);
    const tools = ensureStringArray(legacyTechnicalSkills.toolsMedia, 'technicalSkills.toolsMedia', errors);

    if (frontend.length > 0) normalizedSkillGroups.push({ id: uid('skills'), title: 'Frontend', items: frontend });
    if (backend.length > 0) normalizedSkillGroups.push({ id: uid('skills'), title: 'Backend & Cloud', items: backend });
    if (tools.length > 0) normalizedSkillGroups.push({ id: uid('skills'), title: 'Tools & Media', items: tools });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const next: ResumeLetterProps = {
    ...base,
    name: ensureString(parsedProfile.name, 'profile.name', errors),
    title: ensureString(parsedProfile.title, 'profile.title', errors),
    email: ensureString(parsedProfile.email, 'profile.email', errors),
    phone: ensureString(parsedProfile.phone, 'profile.phone', errors, false),
    location: ensureString(parsedProfile.location, 'profile.location', errors),
    contactLinks: normalizedContactLinks,
    languages: normalizedLanguages,
    introStatement: ensureString(parsedProfile.introStatement, 'profile.introStatement', errors, false),
    experience: normalizedExperience,
    earlierExperiences: normalizedEarlierExperiences,
    spotlights: normalizedSpotlights,
    education: normalizedEducation,
    staffArchetype,
    skillGroups: normalizedSkillGroups
  };

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, errors: [], value: next };
};
