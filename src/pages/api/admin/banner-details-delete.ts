
import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  const { supabase } = auth;

  try {
    const formData = await Astro.request.formData();

    // 1. Ambil ID Banner
    const id = Number(formData.get('id'));

    if (!Number.isInteger(id) || id <= 0) {
      return Astro.redirect(
        '/admin/manage-banner-details?error=invalid-id'
      );
    }

    // 2. Hapus Banner
    // Detail Medium otomatis terhapus karena ON DELETE CASCADE
    const { data: deletedBanner, error: deleteError } =
      await supabase
        .from('banners')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle();

    if (deleteError) {
      console.error('DELETE BANNER ERROR:', deleteError);

      return Astro.redirect(
        '/admin/manage-banner-details?error=delete-failed'
      );
    }

    // 3. Pastikan Banner ditemukan
    if (!deletedBanner) {
      return Astro.redirect(
        '/admin/manage-banner-details?error=not-found'
      );
    }

    // 4. Berhasil
    return Astro.redirect(
      '/admin/manage-banner-details?success=deleted'
    );

  } catch (error) {
    console.error('DELETE BANNER API ERROR:', error);

    return Astro.redirect(
      '/admin/manage-banner-details?error=delete-failed'
    );
  }
};