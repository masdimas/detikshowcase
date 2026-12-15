
import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';
import sanitizeHtml from 'sanitize-html';

export const POST: APIRoute = async (Astro) => {
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  const { supabase } = auth;

  try {
    const formData = await Astro.request.formData();

    // 1. Ambil data utama
    const id = Number(formData.get('id'));

    const bannerName = String(
      formData.get('banner_name') ?? ''
    ).trim();

    const groupBannerId = Number(
      formData.get('group_banner_id')
    );

    const subGroupValue = String(
      formData.get('sub_group_banner_id') ?? ''
    ).trim();

    const subGroupBannerId = subGroupValue
      ? Number(subGroupValue)
      : null;

    // 2. Validasi data utama
    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !bannerName ||
      !Number.isInteger(groupBannerId) ||
      groupBannerId <= 0 ||
      (subGroupBannerId !== null &&
        (!Number.isInteger(subGroupBannerId) ||
          subGroupBannerId <= 0))
    ) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=invalid-data`
      );
    }

    // 3. Ambil Medium yang dipilih
    const selectedMediumIds = formData
      .getAll('medium_banner_id[]')
      .map((value) => Number(value));

    if (
      selectedMediumIds.some(
        (mediumId) =>
          !Number.isInteger(mediumId) || mediumId <= 0
      ) ||
      new Set(selectedMediumIds).size !==
        selectedMediumIds.length
    ) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=invalid-medium`
      );
    }

    if (selectedMediumIds.length === 0) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=medium-required`
      );
    }

    // 4. Fungsi validasi URL
    const isValidUrl = (value: string) => {
      try {
        const url = new URL(value);

        return (
          url.protocol === 'https:' ||
          url.protocol === 'http:'
        );
      } catch {
        return false;
      }
    };

    // 5. Ambil dan sanitasi detail Medium
    const mediumDetails = selectedMediumIds.map(
      (mediumId) => {
        const thumbnailUrl = String(
          formData.get(
            `medium_details[${mediumId}][thumbnail_url]`
          ) ?? ''
        ).trim();

        const previewUrl = String(
          formData.get(
            `medium_details[${mediumId}][preview_url]`
          ) ?? ''
        ).trim();

        const rulesAndSpecification = String(
          formData.get(
            `medium_details[${mediumId}][rules_and_specification]`
          ) ?? ''
        );

        const safeRulesAndSpecification = sanitizeHtml(
          rulesAndSpecification,
          {
            allowedTags: [
              'p',
              'br',
              'strong',
              'b',
              'em',
              'i',
              'u',
              'ul',
              'ol',
              'li',
              'h1',
              'h2',
              'h3',
              'h4',
              'h5',
              'h6',
              'blockquote',
              'a',
            ],
            allowedAttributes: {
              a: ['href'],
            },
            allowedSchemes: [
              'http',
              'https',
              'mailto',
            ],
            allowProtocolRelative: false,
          }
        );

        return {
          banner_id: id,
          banner_medium_id: mediumId,
          thumbnail_url: thumbnailUrl,
          preview_url: previewUrl,
          rules_and_specification:
            safeRulesAndSpecification,
        };
      }
    );

    // 6. Validasi URL dan isi Rules
    const invalidDetail = mediumDetails.some(
      (detail) =>
        !isValidUrl(detail.thumbnail_url) ||
        !isValidUrl(detail.preview_url) ||
        !detail.rules_and_specification.trim()
    );

    if (invalidDetail) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=invalid-detail`
      );
    }

    // 7. Pastikan Banner masih tersedia
    const {
      data: existingBanner,
      error: bannerCheckError,
    } = await supabase
      .from('banners')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (bannerCheckError || !existingBanner) {
      console.error(
        'BANNER CHECK ERROR:',
        bannerCheckError
      );

      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=not-found`
      );
    }

    // 8. Validasi Group Banner
    const { data: group, error: groupError } =
      await supabase
        .from('banner_group')
        .select('id')
        .eq('id', groupBannerId)
        .maybeSingle();

    if (groupError || !group) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=invalid-group`
      );
    }

    // 9. Validasi Sub Group Banner
    if (subGroupBannerId !== null) {
      const {
        data: subGroup,
        error: subGroupError,
      } = await supabase
        .from('banner_sub_group')
        .select('id, banner_group_id')
        .eq('id', subGroupBannerId)
        .maybeSingle();

      if (
        subGroupError ||
        !subGroup ||
        subGroup.banner_group_id !== groupBannerId
      ) {
        return Astro.redirect(
          `/admin/form/edit-banner-details?id=${id}&error=invalid-sub-group`
        );
      }
    }

    // 10. Validasi Medium Banner
    const { data: mediums, error: mediumError } =
      await supabase
        .from('banner_medium')
        .select('id')
        .in('id', selectedMediumIds);

    if (
      mediumError ||
      !mediums ||
      mediums.length !== selectedMediumIds.length
    ) {
      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=invalid-medium`
      );
    }

    // 11. Ambil detail Medium yang sudah tersimpan
    const {
      data: existingDetails,
      error: detailsError,
    } = await supabase
      .from('banner_medium_details')
      .select('id, banner_medium_id')
      .eq('banner_id', id);

    if (detailsError) {
      console.error(
        'FETCH MEDIUM DETAILS ERROR:',
        detailsError
      );

      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=details-failed`
      );
    }

    // 12. Update data utama Banner
    const { error: updateBannerError } = await supabase
      .from('banners')
      .update({
        banner_name: bannerName,
        banner_group_id: groupBannerId,
        banner_sub_group_id: subGroupBannerId,
      })
      .eq('id', id);

    if (updateBannerError) {
      console.error(
        'UPDATE BANNER ERROR:',
        updateBannerError
      );

      return Astro.redirect(
        `/admin/form/edit-banner-details?id=${id}&error=update-failed`
      );
    }

    // 13. Identifikasi Medium yang sudah tersimpan
    const existingMediumIds = (
      existingDetails ?? []
    ).map((detail) =>
      Number(detail.banner_medium_id)
    );

    // 14. Hapus Medium yang tidak lagi dipilih
    const removedMediumIds = existingMediumIds.filter(
      (mediumId) =>
        !selectedMediumIds.includes(mediumId)
    );

    if (removedMediumIds.length > 0) {
      const { error: deleteError } = await supabase
        .from('banner_medium_details')
        .delete()
        .eq('banner_id', id)
        .in('banner_medium_id', removedMediumIds);

      if (deleteError) {
        console.error(
          'DELETE MEDIUM DETAILS ERROR:',
          deleteError
        );

        return Astro.redirect(
          `/admin/form/edit-banner-details?id=${id}&error=delete-failed`
        );
      }
    }

    // 15. Update atau Insert detail Medium
    for (const detail of mediumDetails) {
      const existingDetail = (
        existingDetails ?? []
      ).find(
        (item) =>
          Number(item.banner_medium_id) ===
          detail.banner_medium_id
      );

      if (existingDetail) {
        const { error: updateDetailError } =
          await supabase
            .from('banner_medium_details')
            .update({
              thumbnail_url: detail.thumbnail_url,
              preview_url: detail.preview_url,
              rules_and_specification:
                detail.rules_and_specification,
            })
            .eq('id', existingDetail.id)
            .eq('banner_id', id);

        if (updateDetailError) {
          console.error(
            'UPDATE MEDIUM DETAIL ERROR:',
            updateDetailError
          );

          return Astro.redirect(
            `/admin/form/edit-banner-details?id=${id}&error=detail-update-failed`
          );
        }
      } else {
        const { error: insertDetailError } =
          await supabase
            .from('banner_medium_details')
            .insert(detail);

        if (insertDetailError) {
          console.error(
            'INSERT MEDIUM DETAIL ERROR:',
            insertDetailError
          );

          return Astro.redirect(
            `/admin/form/edit-banner-details?id=${id}&error=detail-insert-failed`
          );
        }
      }
    }

    // 16. Berhasil
    return Astro.redirect(
      '/admin/manage-banner-details?success=updated'
    );

  } catch (error) {
    console.error(
      'UPDATE BANNER DETAILS API ERROR:',
      error
    );

    return Astro.redirect(
      '/admin/manage-banner-details?error=update-failed'
    );
  }
};