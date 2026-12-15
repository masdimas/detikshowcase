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

    const subGroupName = String(
        formData.get('sub_group_banner_name') || ''
    ).trim();

    const groupBannerId = Number(formData.get('group_banner_id'));

    // Validate sub group name
    if (!subGroupName) {
        return Astro.redirect(
            '/admin/form/create-sub-group-banner?error=empty'
        );
    }

    // Validate group banner ID
    if (!Number.isInteger(groupBannerId) || groupBannerId <= 0) {
        return Astro.redirect(
            '/admin/form/create-sub-group-banner?error=invalid-group'
        );
    }

    // Check whether the selected Group Banner exists
    const { data: group, error: groupError } = await auth.supabase
        .from('banner_group')
        .select('id')
        .eq('id', groupBannerId)
        .maybeSingle();

    if (groupError) {
        console.error('CHECK GROUP BANNER ERROR:', groupError);

        return Astro.redirect(
            '/admin/form/create-sub-group-banner?error=failed'
        );
    }

    if (!group) {
        return Astro.redirect(
            '/admin/form/create-sub-group-banner?error=invalid-group'
        );
    }

    // Insert Sub Group Banner
    const { error } = await auth.supabase
        .from('banner_sub_group')
        .insert({
            sub_group_name: subGroupName,
            banner_group_id: groupBannerId,
        });

    if (error) {
        console.error('CREATE SUB GROUP BANNER ERROR:', error);

        return Astro.redirect(
            '/admin/form/create-sub-group-banner?error=failed'
        );
    }

    return Astro.redirect(
        '/admin/manage-sub-group-banner?success=created'
    );
};