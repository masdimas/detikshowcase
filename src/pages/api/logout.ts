import type { APIRoute } from 'astro';
import { createSupabaseServer } from '../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  const supabase = createSupabaseServer({
    request,
    cookies,
  });

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error('LOGOUT ERROR:', error.message);
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: '/admin/',
    },
  });
};