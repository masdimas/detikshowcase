import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';

export const POST: APIRoute = async (Astro) => {
    const auth = await requireAdmin(Astro);

    if (!auth.authorized) {
        return auth.response;
    }

    const formData = await Astro.request.formData();

    const id = Number(formData.get('id'));

    const subGroupName = String(
        formData.get('sub_group_banner_name') || ''
    ).trim();

    const groupBannerId = Number(formData.get('group_banner_id'));

    // Validate ID
    if (!Number.isInteger(id) || id <= 0) {
        return Astro.redirect(
            '/admin/manage-sub-group-banner?error=not-found'
        );
    }

    // Validate Sub Group Banner Name
    if (!subGroupName) {
        return Astro.redirect(
            `/admin/form/edit-sub-group-banner?id=${id}&error=empty`
        );
    }

    // Validate Group Banner ID
    if (!Number.isInteger(groupBannerId) || groupBannerId <= 0) {
        return Astro.redirect(
            `/admin/form/edit-sub-group-banner?id=${id}&error=invalid-group`
        );
    }

    // Check Group Banner
    const { data: group, error: groupError } = await auth.supabase
        .from('banner_group')
        .select('id')
        .eq('id', groupBannerId)
        .maybeSingle();

    if (groupError) {
        console.error('CHECK GROUP BANNER ERROR:', groupError);

        return Astro.redirect(
            `/admin/form/edit-sub-group-banner?id=${id}&error=failed`
        );
    }

    if (!group) {
        return Astro.redirect(
            `/admin/form/edit-sub-group-banner?id=${id}&error=invalid-group`
        );
    }

    // Update Sub Group Banner
    const { data, error } = await auth.supabase
        .from('banner_sub_group')
        .update({
            sub_group_name: subGroupName,
            banner_group_id: groupBannerId,
        })
        .eq('id', id)
        .select('id')
        .maybeSingle();

    if (error) {
        console.error('UPDATE SUB GROUP BANNER ERROR:', error);

        return Astro.redirect(
            `/admin/form/edit-sub-group-banner?id=${id}&error=failed`
        );
    }

    if (!data) {
        return Astro.redirect(
            '/admin/manage-sub-group-banner?error=not-found'
        );
    }

    return Astro.redirect(
        '/admin/manage-sub-group-banner?success=updated'
    );
};