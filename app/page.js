import BrandExperience from '@/components/BrandExperience.jsx';
import { getShowcaseList } from '@/lib/services/brandConfigService.js';

/**
 * Server Component entry point.
 *
 * `getShowcaseList()` runs on the server (cached) and returns already sanitized
 * configuration objects: the local Chamelia base persona plus the showcase
 * brands loaded from Supabase. Passing them as props means the client renders
 * the first scene immediately, with no configuration fetch on mount.
 */
export default async function HomePage() {
  let showcase = { base: null, brands: [] };
  let errorMessage = null;

  try {
    showcase = await getShowcaseList();
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : 'Unable to load the brand configurations.';
  }

  const brands = [showcase.base, ...(showcase.brands ?? [])].filter(Boolean);

  return <BrandExperience brands={brands} errorMessage={errorMessage} />;
}
