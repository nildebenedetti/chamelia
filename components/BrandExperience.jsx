import Link from 'next/link';
import {
  getInitialConfigList,
  getConfigByMode,
} from '@/lib/services/brandConfigService';
import { BRAND_LIST } from '@/utils/config';
import ChatPanel from '@/components/ChatPanel.jsx';

export default async function BrandExperience({ searchParams }) {
  const params = (await searchParams) ?? {};
  const brandId =
    typeof params.brand === 'string' && params.brand.trim() !== ''
      ? params.brand.trim()
      : null;
  const mode = brandId ? 'brand' : 'base';

  let initialList = null;
  let activeConfig = null;
  let errorMessage = null;

  try {
    // 1. Carica la lista iniziale delle configurazioni
    initialList = await getInitialConfigList();

    // 2. Carica la configurazione specifica in base a mode e brandId (searchParams)
    activeConfig = await getConfigByMode({ mode, brandId });
  } catch (err) {
    errorMessage =
      err instanceof Error
        ? err.message
        : 'Errore nel caricamento delle configurazioni';
  }

  const brands = Array.isArray(BRAND_LIST) ? BRAND_LIST : [];
  const safeActiveConfig = activeConfig ?? {};

  return (
    <main style={{ padding: '2rem', fontFamily: 'monospace' }}>
      {/* Link che aggiornano i searchParams iterando su BRAND_LIST */}
      <nav
        style={{
          marginBottom: '1.5rem',
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <Link
          href="/"
          style={{ fontWeight: !brandId ? 'bold' : 'normal' }}
        >
          Base (Chamelia)
        </Link>

        {brands.map((brandItem, index) => {
          const isObject = typeof brandItem === 'object' && brandItem !== null;
          const id = isObject
            ? brandItem.brand_id ?? brandItem.brandId ?? brandItem.id ?? brandItem.slug
            : brandItem;

          if (!id) return null;

          const label = isObject
            ? brandItem.brand_name ?? brandItem.brandName ?? brandItem.name ?? id
            : id;

          const isActive = brandId === id;

          return (
            <Link
              key={`${id}-${index}`}
              href={`/?brand=${encodeURIComponent(id)}`}
              style={{ fontWeight: isActive ? 'bold' : 'normal' }}
            >
              Brand: {label}
            </Link>
          );
        })}
      </nav>

      {errorMessage ? (
        <p style={{ color: '#c00' }}>{errorMessage}</p>
      ) : (
        <>
          <ChatPanel
            key={brandId ?? 'chamelia-base'}
            slug={brandId}
            brandName={safeActiveConfig.brandName}
            mascotName={safeActiveConfig.mascotName}
            tagline={safeActiveConfig.tagline}
            icebreakers={safeActiveConfig.icebreakers}
          />

          {/* Dati restituiti da getConfigByMode per la selezione corrente */}
          <section style={{ marginBottom: '2rem' }}>
            <h2>
              Configurazione attiva (mode: {mode}
              {brandId ? `, brand: ${brandId}` : ''})
            </h2>
            <h3>
              {safeActiveConfig.brandName ??
                safeActiveConfig.brandId ??
                'Configurazione attiva'}
            </h3>
            {safeActiveConfig.tagline && <p>{safeActiveConfig.tagline}</p>}

            <pre
              style={{
                background: '#111',
                color: '#eee',
                padding: '1rem',
                overflowX: 'auto',
              }}
            >
              {JSON.stringify(safeActiveConfig, null, 2)}
            </pre>
          </section>

          {/* Dati restituiti da getInitialConfigList */}
          <section>
            <h2>Lista configurazioni iniziale (getInitialConfigList)</h2>
            <pre
              style={{
                background: '#1a1a1a',
                color: '#9ee493',
                padding: '1rem',
                overflowX: 'auto',
              }}
            >
              {JSON.stringify(initialList, null, 2)}
            </pre>
          </section>
        </>
      )}
    </main>
  );
}