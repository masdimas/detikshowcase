
import { defineMiddleware } from 'astro:middleware';
import { createSupabaseServer } from './lib/supabase';

export const onRequest = defineMiddleware(
  async ({ request, cookies, url, redirect }, next) => {
    // Hanya lindungi halaman di bawah /admin
    if (!url.pathname.startsWith('/admin')) {
      return next();
    }

    // Halaman login tetap bisa diakses tanpa autentikasi
    if (url.pathname === '/admin' || url.pathname === '/admin/') {
      return next();
    }

    const supabase = createSupabaseServer({
      request,
      cookies,
    });

    // Verifikasi session user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return redirect('/admin/');
    }

    // Periksa role user
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      return redirect('/admin/?error=unauthorized');
    }

    return next();
  }
);