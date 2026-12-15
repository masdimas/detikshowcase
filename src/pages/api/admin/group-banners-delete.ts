import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
  // Authentication & Authorization
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  // Get form data
  const formData = await Astro.request.formData();
  const id = Number(formData.get('id'));

  // Validate ID
  if (!Number.isInteger(id) || id <= 0) {
    return Astro.redirect(
      '/admin/manage-group-banner?error=not-found'
    );
  }

  // Delete Group Banner
  const { data, error } = await auth.supabase
    .from('banner_group')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('DELETE GROUP BANNER ERROR:', error);

    // Foreign key constraint
    if (error.code === '23503') {
      return Astro.redirect(
        '/admin/manage-group-banner?error=in-use'
      );
    }

    return Astro.redirect(
      '/admin/manage-group-banner?error=delete-failed'
    );
  }

  // Check whether a row was deleted
  if (!data) {
    return Astro.redirect(
      '/admin/manage-group-banner?error=not-found'
    );
  }

  // Redirect after successful deletion
  return Astro.redirect(
    '/admin/manage-group-banner?success=deleted'
  );
};