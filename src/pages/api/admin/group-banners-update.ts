import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  const formData = await Astro.request.formData();

  const id = Number(formData.get('id'));

  const groupName = String(
    formData.get('group_banner_name') || ''
  ).trim();

  if (!Number.isInteger(id) || id <= 0) {
    return Astro.redirect(
      '/admin/manage-group-banner?error=not-found'
    );
  }

  if (!groupName) {
    return Astro.redirect(
      `/admin/form/edit-group-banner?id=${id}&error=empty`
    );
  }

  const { data, error } = await auth.supabase
    .from('banner_group')
    .update({
      group_name: groupName,
    })
    .eq('id', id)
    .select('id')
    .maybeSingle();


  if (error) {
    console.error('UPDATE GROUP BANNER ERROR:', error);

    return Astro.redirect(
      `/admin/form/edit-group-banner?id=${id}&error=failed`
    );
  }

  if (!data) {
    return Astro.redirect(
      '/admin/manage-group-banner?error=not-found'
    );
  }

  return Astro.redirect(
    '/admin/manage-group-banner?success=updated'
  );
};