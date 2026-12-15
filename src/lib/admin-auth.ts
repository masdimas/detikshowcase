import type { APIContext } from 'astro';
import { createSupabaseServer } from './supabase';

export async function requireAdmin(
  Astro: Pick<APIContext, 'request' | 'cookies' | 'redirect'>
) {
  const supabase = createSupabaseServer({
    request: Astro.request,
    cookies: Astro.cookies,
  });

  // 1. Periksa autentikasi
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      authorized: false as const,
      response: Astro.redirect('/admin/'),
    };
  }

  // 2. Ambil profil user
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('full_name, role')
    .eq('id', user.id)
    .single();

  // 3. Periksa role
  if (profileError || profile?.role !== 'admin') {
    console.error('PROFILE DEBUG:', {
      userId: user.id,
      profileError: profileError?.message,
      profileCode: profileError?.code,
      profile,
    });

    return {
      authorized: false as const,
      response: Astro.redirect('/admin/?error=unauthorized'),
    };
  }

  // 4. Kembalikan data user
  return {
    authorized: true as const,
    supabase,
    user,
    profile,
  };
}