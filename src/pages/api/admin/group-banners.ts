
import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
  // 1. Periksa autentikasi dan role admin
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  // 2. Ambil data dari form
  const formData = await Astro.request.formData();

  const groupName = String(
    formData.get('group_banner_name') || ''
  ).trim();

  // 3. Validasi input
  if (!groupName) {
    return Astro.redirect(
      '/admin/form/create-group-banner?error=empty'
    );
  }

  // 4. Simpan ke Supabase
  const { error } = await auth.supabase
    .from('banner_group')
    .insert({
      group_name: groupName,
    });

  if (error) {
    console.error('CREATE GROUP BANNER ERROR:', error);

    return Astro.redirect(
      '/admin/form/create-group-banner?error=failed'
    );
  }

  // 5. Kembali ke halaman Manage Group Banner
  return Astro.redirect(
    '/admin/manage-group-banner?success=created'
  );
};