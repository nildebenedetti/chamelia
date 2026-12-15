'use client';

import { useEffect, useMemo, useState } from 'react';
import BrandSwitcher from '@/components/BrandSwitcher';
import ChatPanel from '@/components/ChatPanel';
import MascotStage from '@/components/MascotStage';
import { applyTheme, getMoodOverrides } from '@/utils/theme';

const BASE_BRAND_ID = 'chamelia-base';

/**
 * Client orchestrator for the showcase.
 *
 * The page (Server Component) loads the sanitized brand objects and passes
 * them here. Brand switching, mood changes and theming stay entirely on the
 * client, so the initial render is immediate and no configuration is fetched
 * after hydration.
 */
export default function BrandExperience({
  brands = [],
  initialBrandId = BASE_BRAND_ID,
  errorMessage = null,
}) {
  const safeBrands = useMemo(
    () =>
      (Array.isArray(brands) ? brands : []).filter(
        (brand) => brand && brand.brandId,
      ),
    [brands],
  );

  const [activeBrandId, setActiveBrandId] = useState(() => {
    if (safeBrands.some((brand) => brand.brandId === initialBrandId)) {
      return initialBrandId;
    }

    const baseBrand = safeBrands.find(
      (brand) => brand.brandId === BASE_BRAND_ID,
    );

    return baseBrand?.brandId ?? safeBrands[0]?.brandId ?? null;
  });

  const activeBrand = useMemo(
    () =>
      safeBrands.find((brand) => brand.brandId === activeBrandId) ??
      safeBrands[0] ??
      null,
    [safeBrands, activeBrandId],
  );

  if (errorMessage) {
    return (
      <main className="app-shell">
        <div className="app-error" role="alert">
          <h1 className="h4 mb-2">The stage could not be prepared</h1>
          <p className="mb-0">{errorMessage}</p>
        </div>
      </main>
    );
  }

  if (!activeBrand) {
    return (
      <main className="app-shell">
        <div className="app-error" role="alert">
          <h1 className="h4 mb-2">No brand configuration found</h1>
          <p className="mb-0">
            Add a brand to the database or check the local base configuration.
          </p>
        </div>
      </main>
    );
  }

  const isBase = activeBrand.brandId === BASE_BRAND_ID;

  return (
    <main className="app-shell">
      <ModeIntro
        brand={activeBrand}
        isBase={isBase}
        onReturnToBase={() => setActiveBrandId(BASE_BRAND_ID)}
      />

      <BrandSwitcher
        brands={safeBrands}
        activeBrandId={activeBrand.brandId}
        onSelect={setActiveBrandId}
      />

      {/* Keying the scene remounts mood + chat state when the brand changes. */}
      <BrandScene
        key={activeBrand.brandId}
        brand={activeBrand}
        mode={isBase ? 'base' : 'brand'}
      />
    </main>
  );
}

function ModeIntro({ brand, isBase, onReturnToBase }) {
  if (isBase) {
    return (
      <header className="intro-banner">
        <div className="intro-banner__copy">
          <span className="mode-pill">
            <span aria-hidden="true">✿</span> Chamelia · Base mode
          </span>
          <h1 className="intro-banner__title">A brand page that talks back.</h1>
          <p className="intro-banner__lead">
            Chamelia is a brand concierge who wears a company&apos;s story like a
            second skin. Ask her about the platform, or pick a brand treatment
            below and watch her palette, voice and mascot transform in real
            time.
          </p>
        </div>
        <span className="intro-banner__mark" aria-hidden="true">
          ✿
        </span>
      </header>
    );
  }

  return (
    <header className="brand-banner">
      <div className="brand-banner__copy">
        <span className="mode-pill mode-pill--brand">
          Brand treatment active
        </span>
        <p className="brand-banner__title">{brand.brandName}</p>
        <p className="brand-banner__lead">
          Now speaking with {brand.mascotName}
          {brand.mascotRole ? ` — ${brand.mascotRole}` : ''}.
        </p>
      </div>

      <button
        type="button"
        className="btn btn-brand-outline btn-sm"
        onClick={onReturnToBase}
      >
        ← Return to Chamelia
      </button>
    </header>
  );
}

function BrandScene({ brand, mode }) {
  const [mood, setMood] = useState(brand.defaultMood ?? 'neutral');

  const moodOverrides = useMemo(
    () => getMoodOverrides(brand.themeConfig, mood),
    [brand.themeConfig, mood],
  );

  useEffect(() => {
    applyTheme(brand.themeConfig, moodOverrides, {
      brandId: brand.brandId,
      mood,
      mode,
    });
  }, [brand.themeConfig, brand.brandId, mode, mood, moodOverrides]);

  return (
    <div className="brand-scene">
      <MascotStage brand={brand} />

      <ChatPanel
        slug={brand.brandId}
        brandName={brand.brandName}
        mascotName={brand.mascotName}
        icebreakers={brand.icebreakers}
        avatarConfig={brand.avatarConfig}
        mood={mood}
        onMoodChange={setMood}
      />
    </div>
  );
}
