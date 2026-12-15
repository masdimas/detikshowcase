
import type { APIRoute } from 'astro';
import { createSupabaseServer } from '../../lib/supabase';

export const POST: APIRoute = async ({ request, cookies }) => {
  const formData = await request.formData();

  const email = String(formData.get('email') || '');
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return new Response(null, {
      status: 303,
      headers: {
        Location: '/admin?error=empty',
      },
    });
  }

const supabase = createSupabaseServer({
  request,
  cookies,
});

  // 1. Verifikasi email dan password
  const { data, error } =
  await supabase.auth.signInWithPassword({
    email,
    password,
  });

    if (error || !data.user) {
    return new Response(null, {
        status: 303,
        headers: {
        Location: '/admin?error=invalid',
        },
    });
    }

  if (error || !data.user) {
    return new Response(null, {
      status: 303,
      headers: {
        Location: '/admin?error=invalid',
      },
    });
  }

  // 2. Ambil data user dari tabel public.users
  const { data: profile, error: profileError } =
    await supabase
      .from('users')
      .select('full_name, role')
      .eq('id', data.user.id)
      .single();

  // 3. Pastikan user memiliki role admin
  if (profileError || profile?.role !== 'admin') {
    await supabase.auth.signOut();

    return new Response(null, {
      status: 303,
      headers: {
        Location: '/admin?error=unauthorized',
      },
    });
  }

  // 4. Jika berhasil, arahkan ke dashboard
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/admin/manage-banner-details',
    },
  });
};