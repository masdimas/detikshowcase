import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
    const auth = await requireAdmin(Astro);

    if (!auth.authorized) {
        return auth.response;
    }

    const formData = await Astro.request.formData();

    const mediumName = String(
        formData.get('medium_banner_name') || ''
    ).trim();

    // Validasi input
    if (!mediumName) {
        return Astro.redirect(
            '/admin/manage-medium-banner?error=empty'
        );
    }

    // Insert ke database
    const { error } = await auth.supabase
        .from('banner_medium')
        .insert({
            medium_name: mediumName,
        });

    if (error) {
        console.error('CREATE MEDIUM BANNER ERROR:', error);

        return Astro.redirect(
            '/admin/manage-medium-banner?error=failed'
        );
    }

    return Astro.redirect(
        '/admin/manage-medium-banner?success=created'
    );
};