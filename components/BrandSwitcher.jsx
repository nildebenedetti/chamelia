'use client';

import { useId } from 'react';

const BASE_BRAND_ID = 'chamelia-base';

/**
 * Interactive selector for the default Chamelia persona and the showcase
 * brands. All brand data is already available in props, so switching never
 * triggers a client-side fetch.
 */
export default function BrandSwitcher({
  brands = [],
  activeBrandId,
  onSelect,
  disabled = false,
}) {
  const headingId = useId();

  if (!Array.isArray(brands) || brands.length === 0) return null;

  const activeIsBase = activeBrandId === BASE_BRAND_ID;

  return (
    <section className="brand-switcher" aria-labelledby={headingId}>
      <div className="brand-switcher__heading">
        <div>
          <p className="brand-switcher__eyebrow">Live transformation</p>
          <h2 id={headingId} className="brand-switcher__title">
            Try a brand treatment
          </h2>
        </div>
        <span
          className={`brand-switcher__mode${
            activeIsBase ? '' : ' brand-switcher__mode--brand'
          }`}
        >
          {activeIsBase ? 'Base mode' : 'Brand mode'}
        </span>
      </div>

      <div
        className="brand-switcher__options"
        role="group"
        aria-label="Select an active brand"
      >
        {brands.map((brand) => {
          const isBase = !brand.brandId || brand.brandId === BASE_BRAND_ID;
          const isActive = brand.brandId === activeBrandId;
          const accent =
            brand.themeConfig?.accent_primary ??
            'var(--chamelia-accent-primary)';
          const flower =
            brand.themeConfig?.camellia_flower ??
            'var(--chamelia-camellia-flower)';

          return (
            <button
              key={brand.brandId}
              type="button"
              className={`brand-option${
                isActive ? ' brand-option--active' : ''
              }${isBase ? ' brand-option--base' : ''}`}
              aria-pressed={isActive}
              aria-label={
                isBase
                  ? 'Return to Chamelia base mode'
                  : `Try the ${brand.brandName} brand treatment`
              }
              onClick={() => onSelect?.(brand.brandId)}
              disabled={disabled}
            >
              <span className="brand-option__top">
                <span className="brand-option__meta">
                  {isBase ? 'Signature' : 'Live treatment'}
                </span>
                <span className="brand-option__swatches" aria-hidden="true">
                  <span style={{ backgroundColor: accent }} />
                  <span style={{ backgroundColor: flower }} />
                </span>
              </span>

              <span className="brand-option__name">
                {brand.brandName ?? brand.brandId}
              </span>

              <span className="brand-option__mascot">
                {isBase
                  ? 'The original concierge · base mode'
                  : `with ${brand.mascotName ?? 'mascot'}`}
              </span>

              <span className="brand-option__cta">
                {isActive
                  ? 'On stage ✓'
                  : isBase
                    ? 'Return to base →'
                    : 'Try this brand →'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
