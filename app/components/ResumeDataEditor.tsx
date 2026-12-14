import React from 'react';
import { Button } from '@gaulatti/bleecker/components/button';
import { Input } from '@gaulatti/bleecker/components/input';
import { Textarea } from '@gaulatti/bleecker/components/textarea';
import { Select } from '@gaulatti/bleecker/components/select';
import type {
  ResumeEducationItem,
  ResumeEarlierExperienceItem,
  ResumeEarlierPositionItem,
  ResumeExperienceItem,
  ResumeLanguageItem,
  ResumeSkillGroup,
  ResumeSpotlightItem,
  ResumeStaffArchetype
} from '../templates/TemplateResumeLetterP1';

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const SectionFrame: React.FC<{ title: string; onAdd: () => void; addLabel: string; children: React.ReactNode }> = ({ title, onAdd, addLabel, children }) => (
  <div className='rounded-xl border border-sand/40 dark:border-sand/30 bg-light-sand/50 dark:bg-dark-sand/50 p-3 space-y-3'>
    <div className='flex items-center justify-between'>
      <span className='text-xs font-semibold uppercase tracking-widest text-text-secondary'>{title}</span>
      <Button onClick={onAdd} className='text-xs px-2 py-1 rounded border border-sand/50 hover:border-sea transition-colors'>
        {addLabel}
      </Button>
    </div>
    {children}
  </div>
);

const RowActions: React.FC<{ onUp: () => void; onDown: () => void; onDelete: () => void; canMoveUp: boolean; canMoveDown: boolean }> = ({
  onUp,
  onDown,
  onDelete,
  canMoveUp,
  canMoveDown
}) => (
  <div className='flex items-center gap-2'>
    <Button onClick={onUp} disabled={!canMoveUp} className='text-xs px-2 py-1 rounded border border-sand/50 disabled:opacity-40'>
      Up
    </Button>
    <Button onClick={onDown} disabled={!canMoveDown} className='text-xs px-2 py-1 rounded border border-sand/50 disabled:opacity-40'>
      Down
    </Button>
    <Button onClick={onDelete} className='text-xs px-2 py-1 rounded border border-red-300 text-red-700 dark:text-red-300'>
      Remove
    </Button>
  </div>
);

const move = <T,>(arr: T[], from: number, to: number): T[] => {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

interface ExperienceEditorProps {
  value: ResumeExperienceItem[];
  onChange: (items: ResumeExperienceItem[]) => void;
}

export const ResumeExperienceEditor: React.FC<ExperienceEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () =>
    onChange([
      ...items,
      {
        id: uid('exp'),
        title: '',
        company: '',
        date: '',
        highlights: []
      }
    ]);

  const update = (id: string, patch: Partial<ResumeExperienceItem>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));

  return (
    <SectionFrame title='Experience Items' onAdd={addItem} addLabel='Add Job'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No experience entries yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <div className='grid grid-cols-1 gap-2'>
              <Input
                type='text'
                value={item.title}
                onChange={(e) => update(item.id, { title: e.target.value })}
                aria-label='Role or title'
                placeholder='Role or title'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
              <div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
                <Input
                  type='text'
                  value={item.company}
                  onChange={(e) => update(item.id, { company: e.target.value })}
                  aria-label='Company'
                  placeholder='Company'
                  className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
                <Input
                  type='text'
                  value={item.date}
                  onChange={(e) => update(item.id, { date: e.target.value })}
                  aria-label='Employment dates'
                  placeholder='Dates'
                  className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
              </div>
              <Textarea
                value={item.highlights.join('\n')}
                onChange={(e) =>
                  update(item.id, {
                    highlights: e.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean)
                  })
                }
                rows={4}
                aria-label='Highlights, one per line'
                placeholder='Highlights, one per line'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />

              <div className='rounded-md border border-sand/35 bg-light-sand/40 dark:bg-dark-sand/50 p-3 space-y-2'>
                <p className='text-xs font-semibold uppercase tracking-wide text-text-secondary'>Company Spotlight (optional)</p>
                <Input
                  type='text'
                  value={item.subSpotlight?.title || ''}
                  onChange={(e) =>
                    update(item.id, {
                      subSpotlight: {
                        ...(item.subSpotlight || {}),
                        title: e.target.value
                      }
                    })
                  }
                  aria-label='Spotlight title'
                  placeholder='Spotlight title'
                  className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
                <Input
                  type='text'
                  value={item.subSpotlight?.metric || ''}
                  onChange={(e) =>
                    update(item.id, {
                      subSpotlight: {
                        ...(item.subSpotlight || {}),
                        metric: e.target.value
                      }
                    })
                  }
                  aria-label='Spotlight metric'
                  placeholder='Spotlight metric'
                  className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
                <Textarea
                  value={item.subSpotlight?.impact || ''}
                  onChange={(e) =>
                    update(item.id, {
                      subSpotlight: {
                        ...(item.subSpotlight || {}),
                        impact: e.target.value
                      }
                    })
                  }
                  rows={2}
                  aria-label='Spotlight impact'
                  placeholder='Spotlight impact'
                  className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
              </div>
            </div>
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(item.id)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface EducationEditorProps {
  value: ResumeEducationItem[];
  onChange: (items: ResumeEducationItem[]) => void;
}

export const ResumeEducationEditor: React.FC<EducationEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () =>
    onChange([
      ...items,
      {
        id: uid('edu'),
        degree: '',
        school: '',
        date: ''
      }
    ]);

  const update = (id: string, patch: Partial<ResumeEducationItem>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));

  return (
    <SectionFrame title='Education Items' onAdd={addItem} addLabel='Add Education'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No education entries yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <Input
              type='text'
              value={item.degree}
              onChange={(e) => update(item.id, { degree: e.target.value })}
              aria-label='Degree'
              placeholder='Degree'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
              <Input
                type='text'
                value={item.school}
                onChange={(e) => update(item.id, { school: e.target.value })}
                aria-label='School'
                placeholder='School'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
              <Input
                type='text'
                value={item.date}
                onChange={(e) => update(item.id, { date: e.target.value })}
                aria-label='Education dates'
                placeholder='Dates'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
            </div>
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(item.id)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface SkillGroupEditorProps {
  value: ResumeSkillGroup[];
  onChange: (items: ResumeSkillGroup[]) => void;
}

export const ResumeSkillGroupEditor: React.FC<SkillGroupEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () =>
    onChange([
      ...items,
      {
        id: uid('skills'),
        title: '',
        items: []
      }
    ]);

  const update = (id: string, patch: Partial<ResumeSkillGroup>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));
  const updateSkill = (id: string, skillIndex: number, nextValue: string) =>
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              items: item.items.map((skill, index) => (index === skillIndex ? nextValue : skill))
            }
          : item
      )
    );
  const addSkill = (id: string) =>
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              items: [...item.items, '']
            }
          : item
      )
    );
  const removeSkill = (id: string, skillIndex: number) =>
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              items: item.items.filter((_, index) => index !== skillIndex)
            }
          : item
      )
    );

  return (
    <SectionFrame title='Skill Groups' onAdd={addItem} addLabel='Add Group'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No skill groups yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <Input
              type='text'
              value={item.title}
              onChange={(e) => update(item.id, { title: e.target.value })}
              aria-label='Skill group title'
              placeholder='Group title'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <div className='space-y-2'>
              {(item.items || []).map((skill, skillIndex) => (
                <div key={`${item.id}-skill-${skillIndex}`} className='flex items-center gap-2'>
                  <Input
                    type='text'
                    value={skill}
                    onChange={(e) => updateSkill(item.id, skillIndex, e.target.value)}
                    aria-label={`Skill ${skillIndex + 1}`}
                    placeholder='Skill'
                    className='flex-1 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                  />
                  <Button
                    onClick={() => removeSkill(item.id, skillIndex)}
                    className='text-xs px-2 py-2 rounded border border-red-300 text-red-700 dark:text-red-300'
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button onClick={() => addSkill(item.id)} className='text-xs px-2 py-1 rounded border border-sand/50 hover:border-sea transition-colors'>
                Add Skill
              </Button>
            </div>
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(item.id)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface SpotlightEditorProps {
  value: ResumeSpotlightItem[];
  onChange: (items: ResumeSpotlightItem[]) => void;
}

export const ResumeSpotlightEditor: React.FC<SpotlightEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () =>
    onChange([
      ...items,
      {
        id: uid('spotlight'),
        title: '',
        metric: '',
        impact: ''
      }
    ]);

  const update = (id: string, patch: Partial<ResumeSpotlightItem>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));

  return (
    <SectionFrame title='Spotlights' onAdd={addItem} addLabel='Add Spotlight'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No spotlight entries yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <Input
              type='text'
              value={item.title}
              onChange={(e) => update(item.id, { title: e.target.value })}
              aria-label='Spotlight title'
              placeholder='Title'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <Input
              type='text'
              value={item.metric}
              onChange={(e) => update(item.id, { metric: e.target.value })}
              aria-label='Spotlight metric'
              placeholder='Metric'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <Textarea
              value={item.impact}
              onChange={(e) => update(item.id, { impact: e.target.value })}
              rows={3}
              aria-label='Spotlight impact'
              placeholder='Impact'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(item.id)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface EarlierExperienceEditorProps {
  value: ResumeEarlierExperienceItem[];
  onChange: (items: ResumeEarlierExperienceItem[]) => void;
}

export const ResumeEarlierExperienceEditor: React.FC<EarlierExperienceEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () => onChange([...items, { id: uid('earlier'), role: '', date: '', positions: [] }]);
  const update = (id: string, patch: Partial<ResumeEarlierExperienceItem>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));
  const setPositions = (id: string, positions: ResumeEarlierPositionItem[]) => update(id, { positions });

  return (
    <SectionFrame title='Earlier Experience' onAdd={addItem} addLabel='Add Role'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No earlier experience entries yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => {
          const positions = item.positions || [];
          const updatePosition = (positionId: string, patch: Partial<ResumeEarlierPositionItem>) =>
            setPositions(
              item.id,
              positions.map((position) => (position.id === positionId ? { ...position, ...patch } : position))
            );
          return (
            <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
              <div className='flex gap-2'>
                <Input
                  type='text'
                  value={item.role}
                  onChange={(e) => update(item.id, { role: e.target.value })}
                  aria-label='Earlier role'
                  placeholder='Role (e.g. Lead Web Developer)'
                  className='flex-1 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
                <Input
                  type='text'
                  value={item.date}
                  onChange={(e) => update(item.id, { date: e.target.value })}
                  aria-label='Earlier role dates'
                  placeholder='Dates (optional)'
                  className='w-36 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                />
              </div>
              <div className='space-y-2 pl-3 border-l border-sand/40'>
                {positions.map((position, positionIndex) => (
                  <div key={position.id} className='space-y-1'>
                    <div className='flex gap-2'>
                      <Input
                        type='text'
                        value={position.company}
                        onChange={(e) => updatePosition(position.id, { company: e.target.value })}
                        aria-label={`Position ${positionIndex + 1} company`}
                        placeholder='Company'
                        className='flex-1 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                      />
                      <Input
                        type='text'
                        value={position.location}
                        onChange={(e) => updatePosition(position.id, { location: e.target.value })}
                        aria-label={`Position ${positionIndex + 1} location`}
                        placeholder='Location (optional)'
                        className='flex-1 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                      />
                      <Input
                        type='text'
                        value={position.date}
                        onChange={(e) => updatePosition(position.id, { date: e.target.value })}
                        aria-label={`Position ${positionIndex + 1} dates`}
                        placeholder='Dates (optional)'
                        className='w-32 px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
                      />
                    </div>
                    <RowActions
                      canMoveUp={positionIndex > 0}
                      canMoveDown={positionIndex < positions.length - 1}
                      onUp={() => setPositions(item.id, move(positions, positionIndex, positionIndex - 1))}
                      onDown={() => setPositions(item.id, move(positions, positionIndex, positionIndex + 1))}
                      onDelete={() => setPositions(item.id, positions.filter((entry) => entry.id !== position.id))}
                    />
                  </div>
                ))}
                <Button
                  onClick={() => setPositions(item.id, [...positions, { id: uid('earlier-position'), company: '', location: '', date: '' }])}
                  className='text-xs px-2 py-1 rounded border border-sand/50 hover:border-sea transition-colors'
                >
                  Add Position
                </Button>
              </div>
              <RowActions
                canMoveUp={index > 0}
                canMoveDown={index < items.length - 1}
                onUp={() => onChange(move(items, index, index - 1))}
                onDown={() => onChange(move(items, index, index + 1))}
                onDelete={() => remove(item.id)}
              />
            </div>
          );
        })}
      </div>
    </SectionFrame>
  );
};

interface StaffArchetypeEditorProps {
  value: ResumeStaffArchetype | null;
  onChange: (value: ResumeStaffArchetype | null) => void;
}

const NO_SECONDARY = '__none__';

/** The four staff-engineering archetypes, in chart order (clockwise from top-left). */
const STARTER_ARCHETYPES = [
  { id: 'tech_lead', label: 'Tech Lead' },
  { id: 'right_hand', label: 'Right Hand' },
  { id: 'solver', label: 'Solver' },
  { id: 'architect', label: 'Architect' }
];

const clampScore = (raw: string) => {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.min(5, Math.max(0, parsed)) : 0;
};

export const ResumeStaffArchetypeEditor: React.FC<StaffArchetypeEditorProps> = ({ value, onChange }) => {
  if (!value) {
    return (
      <SectionFrame
        title='Staff Archetype'
        addLabel='Add Archetype Chart'
        onAdd={() =>
          onChange({
            primary: STARTER_ARCHETYPES[0].id,
            secondary: '',
            archetypes: STARTER_ARCHETYPES.map((item) => ({ ...item, demonstrated: 0, affinity: 0 }))
          })
        }
      >
        <p className='text-xs text-text-secondary italic'>No archetype chart. It appears in the page-1 sidebar between Education and Expertise.</p>
      </SectionFrame>
    );
  }

  const options = value.archetypes.map((item) => ({ label: item.label || item.id, value: item.id }));
  const update = (index: number, patch: Partial<ResumeStaffArchetype['archetypes'][number]>) =>
    onChange({ ...value, archetypes: value.archetypes.map((item, i) => (i === index ? { ...item, ...patch } : item)) });

  return (
    <SectionFrame title='Staff Archetype' addLabel='Remove Chart' onAdd={() => onChange(null)}>
      <div className='grid grid-cols-2 gap-2'>
        <label className='text-xs text-text-secondary space-y-1'>
          <span>Primary (bold)</span>
          <Select aria-label='Primary archetype' value={value.primary} onChange={(primary: string) => onChange({ ...value, primary, secondary: value.secondary === primary ? '' : value.secondary })} options={options} />
        </label>
        <label className='text-xs text-text-secondary space-y-1'>
          <span>Secondary</span>
          <Select
            aria-label='Secondary archetype'
            value={value.secondary || NO_SECONDARY}
            onChange={(secondary: string) => onChange({ ...value, secondary: secondary === NO_SECONDARY ? '' : secondary })}
            options={[{ label: 'None', value: NO_SECONDARY }, ...options.filter((option) => option.value !== value.primary)]}
          />
        </label>
      </div>
      <p className='text-xs text-text-secondary'>Scores run 0–5. Order sets the chart corners, clockwise from top-left.</p>
      <div className='space-y-3'>
        {value.archetypes.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <Input
              type='text'
              value={item.label}
              onChange={(e) => update(index, { label: e.target.value })}
              aria-label={`Archetype ${index + 1} label`}
              placeholder='Label'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <div className='grid grid-cols-2 gap-2'>
              <Input
                type='number'
                min={0}
                max={5}
                step={0.1}
                value={item.demonstrated}
                onChange={(e) => update(index, { demonstrated: clampScore(e.target.value) })}
                aria-label={`${item.label || 'Archetype'} demonstrated score`}
                placeholder='Demonstrated'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
              <Input
                type='number'
                min={0}
                max={5}
                step={0.1}
                value={item.affinity}
                onChange={(e) => update(index, { affinity: clampScore(e.target.value) })}
                aria-label={`${item.label || 'Archetype'} affinity score`}
                placeholder='Affinity'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
            </div>
            <div className='flex items-center gap-2'>
              <Button
                onClick={() => onChange({ ...value, archetypes: move(value.archetypes, index, index - 1) })}
                disabled={index === 0}
                className='text-xs px-2 py-1 rounded border border-sand/50 disabled:opacity-40'
              >
                Up
              </Button>
              <Button
                onClick={() => onChange({ ...value, archetypes: move(value.archetypes, index, index + 1) })}
                disabled={index === value.archetypes.length - 1}
                className='text-xs px-2 py-1 rounded border border-sand/50 disabled:opacity-40'
              >
                Down
              </Button>
            </div>
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface ContactLinksEditorProps {
  value: string[];
  onChange: (items: string[]) => void;
}

export const ResumeContactLinksEditor: React.FC<ContactLinksEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () => onChange([...items, '']);

  const update = (index: number, nextValue: string) => onChange(items.map((item, itemIndex) => (itemIndex === index ? nextValue : item)));
  const remove = (index: number) => onChange(items.filter((_, itemIndex) => itemIndex !== index));

  return (
    <SectionFrame title='Contact Links' onAdd={addItem} addLabel='Add Link'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No contact links yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={`contact-link-${index}`} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <Input
              type='text'
              value={item}
              onChange={(e) => update(index, e.target.value)}
              aria-label={`Contact link ${index + 1}`}
              placeholder='Contact link'
              className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
            />
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(index)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};

interface LanguageEditorProps {
  value: ResumeLanguageItem[];
  onChange: (items: ResumeLanguageItem[]) => void;
}

export const ResumeLanguageEditor: React.FC<LanguageEditorProps> = ({ value, onChange }) => {
  const items = value || [];

  const addItem = () =>
    onChange([
      ...items,
      {
        id: uid('lang'),
        language: '',
        proficiency: ''
      }
    ]);

  const update = (id: string, patch: Partial<ResumeLanguageItem>) => onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));

  return (
    <SectionFrame title='Languages' onAdd={addItem} addLabel='Add Language'>
      {items.length === 0 && <p className='text-xs text-text-secondary italic'>No language entries yet.</p>}
      <div className='space-y-3'>
        {items.map((item, index) => (
          <div key={item.id} className='rounded-lg border border-sand/40 bg-white dark:bg-sand/30 p-3 space-y-2'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
              <Input
                type='text'
                value={item.language}
                onChange={(e) => update(item.id, { language: e.target.value })}
                aria-label='Language'
                placeholder='Language'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
              <Input
                type='text'
                value={item.proficiency}
                onChange={(e) => update(item.id, { proficiency: e.target.value })}
                aria-label='Language proficiency'
                placeholder='Proficiency'
                className='w-full px-3 py-2 text-sm border border-sand/40 rounded-md bg-white dark:bg-sand'
              />
            </div>
            <RowActions
              canMoveUp={index > 0}
              canMoveDown={index < items.length - 1}
              onUp={() => onChange(move(items, index, index - 1))}
              onDown={() => onChange(move(items, index, index + 1))}
              onDelete={() => remove(item.id)}
            />
          </div>
        ))}
      </div>
    </SectionFrame>
  );
};
