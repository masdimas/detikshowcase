import type { APIRoute } from 'astro';
import { requireAdmin } from '../../../lib/admin-auth';
import sanitizeHtml from 'sanitize-html';

interface MediumDetailInput {
  banner_medium_id: number;
  thumbnail_url: string;
  preview_url: string;
  rules_and_specification: string;
}

const redirectToForm = (Astro: Parameters<APIRoute>[0], error?: string) => {
  const url = new URL('/admin/form/create-banner-details', Astro.url);

  if (error) {
    url.searchParams.set('error', error);
  }

  return Response.redirect(url, 303);
};

export const POST: APIRoute = async (Astro) => {
  // 1. Authentication & Authorization
  const auth = await requireAdmin(Astro);

  if (!auth.authorized) {
    return auth.response;
  }

  const { supabase } = auth;

  try {
    // 2. Ambil data dari form
    const formData = await Astro.request.formData();

    const bannerName = String(
      formData.get('banner_name') ?? ''
    ).trim();

    const groupId = Number(
      formData.get('group_banner_id')
    );

    const subGroupValue = String(
    formData.get('sub_group_banner_id') ?? ''
    ).trim();

    const subGroupId = subGroupValue
    ? Number(subGroupValue)
    : null;

    const selectedMediumIds = formData
      .getAll('medium_banner_id[]')
      .map((value) => Number(value));

    // 3. Validasi input dasar
    if (
        !bannerName ||
        !Number.isInteger(groupId) ||
        groupId <= 0 ||
        (subGroupId !== null &&
            (!Number.isInteger(subGroupId) || subGroupId <= 0)) ||
        selectedMediumIds.length === 0
        ) {
        return redirectToForm(Astro, 'empty');
    }

    if (
      selectedMediumIds.some(
        (id) => !Number.isInteger(id) || id <= 0
      ) ||
      new Set(selectedMediumIds).size !== selectedMediumIds.length
    ) {
      return redirectToForm(Astro, 'invalid-medium');
    }

    // 4. Validasi Group Banner
    const { data: group, error: groupError } = await supabase
      .from('banner_group')
      .select('id')
      .eq('id', groupId)
      .maybeSingle();

    if (groupError || !group) {
      console.error('VALIDATE GROUP ERROR:', groupError);
      return redirectToForm(Astro, 'invalid-group');
    }

    // 5. Validasi Sub Group Banner hanya jika dipilih
    if (subGroupId !== null) {
    const { data: subGroup, error: subGroupError } = await supabase
        .from('banner_sub_group')
        .select('id, banner_group_id')
        .eq('id', subGroupId)
        .maybeSingle();

        if (
            subGroupError ||
            !subGroup ||
            subGroup.banner_group_id !== groupId
        ) {
            console.error('VALIDATE SUB GROUP ERROR:', subGroupError);
            return redirectToForm(Astro, 'invalid-sub-group');
        }
    }

    // 6. Validasi Medium Banner
    const { data: mediums, error: mediumError } = await supabase
      .from('banner_medium')
      .select('id')
      .in('id', selectedMediumIds);

    if (
      mediumError ||
      !mediums ||
      mediums.length !== selectedMediumIds.length
    ) {
      console.error('VALIDATE MEDIUM ERROR:', mediumError);
      return redirectToForm(Astro, 'invalid-medium');
    }

    // 7. Ambil detail masing-masing medium
    const mediumDetails: MediumDetailInput[] = [];

    for (const mediumId of selectedMediumIds) {
      const prefix = `medium_details[${mediumId}]`;

      const thumbnailUrl = String(
        formData.get(`${prefix}[thumbnail_url]`) ?? ''
      ).trim();

      const previewUrl = String(
        formData.get(`${prefix}[preview_url]`) ?? ''
      ).trim();

      const rulesAndSpecification = String(
        formData.get(`${prefix}[rules_and_specification]`) ?? ''
      ).trim();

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
        allowedSchemes: ['http', 'https', 'mailto'],
        allowProtocolRelative: false,
      }
    );
      

      // Validasi URL
      const isValidUrl = (value: string) => {
        try {
          const url = new URL(value);
          return url.protocol === 'http:' || url.protocol === 'https:';
        } catch {
          return false;
        }
      };

      // Validasi isi rich text editor
      const plainRules = rulesAndSpecification
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .trim();

      if (
        !thumbnailUrl ||
        !previewUrl ||
        !isValidUrl(thumbnailUrl) ||
        !isValidUrl(previewUrl) ||
        !plainRules
      ) {
        return redirectToForm(Astro, 'empty');
      }

      mediumDetails.push({
        banner_medium_id: mediumId,
        thumbnail_url: thumbnailUrl,
        preview_url: previewUrl,
        rules_and_specification: safeRulesAndSpecification,
      });
    }

    // 8. Insert Banner
    const { data: banner, error: bannerError } = await supabase
        .from('banners')
        .insert({
            banner_name: bannerName,
            banner_group_id: groupId,
            banner_sub_group_id: subGroupId,
        })
        .select('id')
        .single();

    if (bannerError || !banner) {
      console.error('CREATE BANNER ERROR:', bannerError);
      return redirectToForm(Astro, 'failed');
    }

    // 9. Insert Banner Medium Details
    const detailRows = mediumDetails.map((detail) => ({
      banner_id: banner.id,
      banner_medium_id: detail.banner_medium_id,
      thumbnail_url: detail.thumbnail_url,
      preview_url: detail.preview_url,
      rules_and_specification: detail.rules_and_specification,
    }));

    const { error: detailError } = await supabase
      .from('banner_medium_details')
      .insert(detailRows);

    if (detailError) {
      console.error('CREATE BANNER DETAILS ERROR:', detailError);

      // 10. Rollback: hapus data detail jika ada,
      // kemudian hapus banner yang sudah dibuat.
      const { error: rollbackDetailError } = await supabase
        .from('banner_medium_details')
        .delete()
        .eq('banner_id', banner.id);

      if (rollbackDetailError) {
        console.error(
          'ROLLBACK DETAIL ERROR:',
          rollbackDetailError
        );
      }

      const { error: rollbackBannerError } = await supabase
        .from('banners')
        .delete()
        .eq('id', banner.id);

      if (rollbackBannerError) {
        console.error(
          'ROLLBACK BANNER ERROR:',
          rollbackBannerError
        );
      }

      return redirectToForm(Astro, 'failed');
    }

    // 11. Berhasil
    return Response.redirect(
      new URL(
        '/admin/manage-banner-details?success=created',
        Astro.url
      ),
      303
    );

  } catch (error) {
    console.error('BANNER DETAILS API ERROR:', error);
    return redirectToForm(Astro, 'failed');
  }
};