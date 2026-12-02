import { getConfigByMode } from "@/lib/services/brandConfigService";

export default async function BrandExperience({ searchParams}) {
  const params = await searchParams ?? '';
  const brandId = params?.brand || null;
  const mode = brandId ? 'brand' : 'base';

  const config = await getConfigByMode({ mode, brandId });


  return (
    <main style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem' }}>
        <a href="/">Base (Chamelia)</a>
        <a href="/?brand=aegis-apex">Brand: aegis-apex</a>
      </div>

      <h1>{config.brand_name ?? config.contract_title ?? config.brand_id}</h1>
      <p>{config.tagline}</p>

      <pre style={{ background: '#111', color: '#eee', padding: '1rem', overflowX: 'auto' }}>
        {JSON.stringify(config, null, 2)}
      </pre>
    </main>
  )
}