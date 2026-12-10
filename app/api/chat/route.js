import { supabase } from '@/lib/supabase/client.js';
import { runChameliaAgent } from '@/lib/chameliaAgent.js';

const BASE_SLUG = 'chamelia-base';

async function resolveContract(slug) {
  if (!slug || slug === BASE_SLUG) return null;

  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .eq('brand_id', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load brand contract "${slug}": ${error.message}`);
  }

  return data;
}

export async function POST(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
  }

  const { slug, messages } = body;

  if (slug !== undefined && slug !== null && typeof slug !== 'string') {
    return Response.json({ error: '"slug" must be a string.' }, { status: 400 });
  }

  if (messages !== undefined && !Array.isArray(messages)) {
    return Response.json({ error: '"messages" must be an array.' }, { status: 400 });
  }

  const normalizedSlug = typeof slug === 'string' ? slug.trim() : '';

  try {
    const contract = await resolveContract(normalizedSlug);

    if (normalizedSlug && normalizedSlug !== BASE_SLUG && !contract) {
      return Response.json(
        { error: `No active brand contract found for "${normalizedSlug}".` },
        { status: 404 },
      );
    }

    const result = await runChameliaAgent({
      contract,
      messages: messages ?? [],
    });

    return Response.json(result);
  } catch (error) {
    console.error('[api/chat] request failed:', error);

    return Response.json(
      { error: 'The stage could not be prepared. Please try again.' },
      { status: 500 },
    );
  }
}
