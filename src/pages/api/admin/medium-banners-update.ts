
import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
    const auth = await requireAdmin(Astro);

    if (!auth.authorized) {
        return auth.response;
    }

    const formData = await Astro.request.formData();

    const id = Number(formData.get('id'));
    const mediumName = String(
        formData.get('medium_banner_name') || ''
    ).trim();

    // Validasi ID
    if (!Number.isInteger(id) || id <= 0) {
        return Astro.redirect(
            '/admin/manage-medium-banner?error=not-found'
        );
    }

    // Validasi nama Medium Banner
    if (!mediumName) {
        return Astro.redirect(
            `/admin/form/edit-medium-banner?id=${id}&error=empty`
        );
    }

    // Update data Medium Banner
    const { data, error } = await auth.supabase
        .from('banner_medium')
        .update({
            medium_name: mediumName,
        })
        .eq('id', id)
        .select('id')
        .maybeSingle();

    if (error) {
        console.error('UPDATE MEDIUM BANNER ERROR:', error);

        return Astro.redirect(
            `/admin/form/edit-medium-banner?id=${id}&error=update-failed`
        );
    }

    if (!data) {
        return Astro.redirect(
            '/admin/manage-medium-banner?error=not-found'
        );
    }

    return Astro.redirect(
        '/admin/manage-medium-banner?success=updated'
    );
};
