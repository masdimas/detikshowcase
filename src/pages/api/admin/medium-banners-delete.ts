import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
    // Authentication & Authorization
    const auth = await requireAdmin(Astro);

    if (!auth.authorized) {
        return auth.response;
    }

    try {
        const formData = await Astro.request.formData();
        const id = Number(formData.get('id'));

        // Validasi ID
        if (!Number.isInteger(id) || id <= 0) {
            return Astro.redirect(
                '/admin/manage-medium-banner?error=not-found'
            );
        }

        // Delete Medium Banner
        const { data, error } = await auth.supabase
            .from('banner_medium')
            .delete()
            .eq('id', id)
            .select('id')
            .maybeSingle();

        if (error) {
            console.error('DELETE MEDIUM BANNER ERROR:', error);

            // Medium masih digunakan oleh Banner
            if (error.code === '23503') {
                return Astro.redirect(
                    '/admin/manage-medium-banner?error=in-use'
                );
            }

            return Astro.redirect(
                '/admin/manage-medium-banner?error=delete-failed'
            );
        }

        // Medium Banner tidak ditemukan
        if (!data) {
            return Astro.redirect(
                '/admin/manage-medium-banner?error=not-found'
            );
        }

        // Berhasil dihapus
        return Astro.redirect(
            '/admin/manage-medium-banner?success=deleted'
        );

    } catch (error) {
        console.error('DELETE MEDIUM BANNER API ERROR:', error);

        return Astro.redirect(
            '/admin/manage-medium-banner?error=delete-failed'
        );
    }
};