export const getBaseUrl = () => {
    if (typeof window !== 'undefined') return '';
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
    if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
    return 'http://localhost:3000';
};

// normalize output from either JSON or DB row, keeping only UI relevant data thus the sensitive info is omitted! use this to prepare data to serve in client component.
export function transformForFrontend(data) {

    if (!data || data.trim === '') return;


    const brandId = data.brand_id;
    const brandName = data.brand_name;
    const tagline = data.tagline;
    const mascotRole = data.mascot_identity.role;
    const mascotName = data.mascot_identity.mascot_name;
    const mascotCatchphrase = data.catchphrase;
    const themeConfig = data.theme_config;
    const avatarConfig = data.avatar_config


    const frontendReadyData = {
        mascotName,
        mascotRole,
        mascotCatchphrase,
        brandId,
        brandName,
        tagline,
        themeConfig,
        avatarConfig,

    };



    return frontendReadyData;


}