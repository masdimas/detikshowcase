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
            '/admin/manage-sub-group-banner?error=not-found'
        );
    }

    // Delete Sub Group Banner
    const { data, error } = await auth.supabase
        .from('banner_sub_group')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle();

    if (error) {
        console.error('DELETE SUB GROUP BANNER ERROR:', error);

        // Foreign key constraint
        if (error.code === '23503') {
            return Astro.redirect(
                '/admin/manage-sub-group-banner?error=in-use'
            );
        }

        return Astro.redirect(
            '/admin/manage-sub-group-banner?error=delete-failed'
        );
    }

    if (!data) {
        return Astro.redirect(
            '/admin/manage-sub-group-banner?error=not-found'
        );
    }

    return Astro.redirect(
        '/admin/manage-sub-group-banner?success=deleted'
    );
};