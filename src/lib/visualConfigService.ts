import type { VisualConfig, ExplorerProject } from '../../shared/visual-config';
import { DEFAULT_VISUAL_CONFIG } from './defaultVisualConfig';

let cachedConfig: VisualConfig | null = null;
let fetchPromise: Promise<VisualConfig> | null = null;

/**
 * Fetches the active published visual configuration.
 * Always falls back gracefully to DEFAULT_VISUAL_CONFIG if the endpoint is not yet initialized.
 */
export async function getPublishedVisualConfig(): Promise<VisualConfig> {
  if (cachedConfig) return cachedConfig;
  if (fetchPromise) return fetchPromise;

  fetchPromise = (async () => {
    try {
      // Check local storage override first (useful for admin preview mode)
      const previewJson = sessionStorage.getItem('attaie_visual_preview_config');
      if (previewJson) {
        const parsed = JSON.parse(previewJson) as VisualConfig;
        if (parsed && parsed.projects && typeof parsed.projects === 'object') {
          cachedConfig = parsed;
          return parsed;
        }
      }
    } catch {
      // Network or file absent — fallback silently
      // Storage failures do not prevent reading the published server configuration.
    }

    // Check published file/endpoint
    const res = await fetch('/visual-config/read.php', { headers: { Accept: 'application/json' } });
    if (res.status === 404) {
      // Safe fallback to our verified default configuration
      // An unconfigured endpoint has no project records; outages still reject below.
      cachedConfig = DEFAULT_VISUAL_CONFIG;
      return DEFAULT_VISUAL_CONFIG;
    }
    if (!res.ok) throw new Error('Failed to fetch published project plans');
    const data = await res.json() as VisualConfig;
    if (!data || !data.projects || typeof data.projects !== 'object' || Array.isArray(data.projects)) {
      throw new Error('Invalid published project plan configuration');
    }
    cachedConfig = data;
    return data;
  })().finally(() => { fetchPromise = null; });

  return fetchPromise;
}

/**
 * Gets visual configuration for a specific project by ID.
 */
export async function getProjectVisualConfig(projectId: number): Promise<ExplorerProject | null> {
  if (!Number.isInteger(projectId) || projectId < 1) throw new Error('Invalid project ID');
  const config = await getPublishedVisualConfig();
  const project = config.projects[projectId];
  if (project && !Array.isArray(project.floors)) throw new Error('Invalid published project floor configuration');
  return project || null;
}

/**
 * Invalidate cached visual configuration (e.g. after admin updates).
 */
export function invalidateVisualConfigCache(): void {
  cachedConfig = null;
  fetchPromise = null;
}
