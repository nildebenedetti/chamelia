export const getBaseUrl = () => {
    if (typeof window !== 'undefined') return '';
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
    if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
    return 'http://localhost:3000';
};

// normalize output from either JSON or DB row, keeping only UI relevant data thus the sensitive info is omitted! use this to prepare data to serve in client component.
export function transformForFrontend(data) {

    if (!data) return;

    const mascotIdentity = data.mascot_identity ?? {};

    const brandId = data.brand_id;
    const brandName = data.brand_name;
    const tagline = data.tagline ?? data.catchphrase;
    const mascotRole = mascotIdentity.role;
    const mascotName = mascotIdentity.mascot_name;
    const mascotCatchphrase = mascotIdentity.catchphrase ?? data.catchphrase;
    const themeConfig = data.theme_config;
    const avatarConfig = data.avatar_config
    const icebreakers = Array.isArray(data.icebreakers) ? data.icebreakers : [];
    const defaultMood = mascotIdentity.ui_prompts?.default_mood ?? 'neutral';


    const frontendReadyData = {
        mascotName,
        mascotRole,
        mascotCatchphrase,
        brandId,
        brandName,
        tagline,
        themeConfig,
        avatarConfig,
        icebreakers,
        defaultMood,

    };



    return frontendReadyData;


}