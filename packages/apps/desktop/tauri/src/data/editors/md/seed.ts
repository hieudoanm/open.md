import type { Note } from '@/lib/editors/md/types';
import index from '../../../../notes/index.md';
import aiUnslopDesign from '../../../../notes/ai-unslop-design.md';
import assetsStarter from '../../../../notes/assets-starter.md';
import big3Platform from '../../../../notes/big-3-platform.md';
import colourSystem from '../../../../notes/colour-system.md';
import freeOpenCodeModels from '../../../../notes/free-open-code-models.md';
import fromTokensToLlm from '../../../../notes/from-tokens-to-llm.md';
import graphicDesignStyles from '../../../../notes/graphic-design-styles.md';
import neuroimaging from '../../../../notes/neuroimaging.md';
import openSourceLaunchChecklist from '../../../../notes/open-source-launch-checklist.md';
import systemDesign from '../../../../notes/system-design.md';
import variantsVsProperties from '../../../../notes/variants-vs-properties.md';

const VAULT_FILES = [
  ['index', index],
  ['ai-unslop-design', aiUnslopDesign],
  ['assets-starter', assetsStarter],
  ['big-3-platform', big3Platform],
  ['colour-system', colourSystem],
  ['free-open-code-models', freeOpenCodeModels],
  ['from-tokens-to-llm', fromTokensToLlm],
  ['graphic-design-styles', graphicDesignStyles],
  ['neuroimaging', neuroimaging],
  ['open-source-launch-checklist', openSourceLaunchChecklist],
  ['system-design', systemDesign],
  ['variants-vs-properties', variantsVsProperties],
] as const;

const titleFromId = (id: string): string =>
  id
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const seedNotes = (): Note[] =>
  VAULT_FILES.map(([id, content]) => ({
    id,
    title: titleFromId(id),
    content,
    createdAt: 0,
    updatedAt: 0,
  }));
