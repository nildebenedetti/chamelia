/**
 * Avatar helpers shared by the mascot stage.
 *
 * Avatar images live in `public/avatars` and are named after the mascot:
 *   Chamelia -> /avatars/chamelia.png
 *   Finley   -> /avatars/finley.png
 *   Pip      -> /avatars/pip.png
 */

const FALLBACK_MOOD = 'neutral';

export function slugifyMascotName(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getMascotAvatarSrc(mascotName) {
  const slug = slugifyMascotName(mascotName);
  return slug ? `/avatars/${slug}.png` : null;
}

/**
 * Supports both avatar formats used by the data sources:
 * - base config:  avatar_config.ascii_avatars[mood]
 * - brand rows:   avatar_config.mini_by_mood[mood] (+ face_ascii fallback)
 */
export function getAsciiAvatar(avatarConfig, mood = FALLBACK_MOOD) {
  if (!avatarConfig) return '';

  const requested = String(mood || FALLBACK_MOOD).toLowerCase();
  const moodCollections = [avatarConfig.mini_by_mood, avatarConfig.ascii_avatars].filter(
    (collection) => collection && typeof collection === 'object',
  );

  const candidates = [
    ...moodCollections.map((collection) => collection[requested]),
    ...moodCollections.map((collection) => collection[FALLBACK_MOOD]),
    avatarConfig.face_ascii,
  ];

  const lines = candidates.find((candidate) => Array.isArray(candidate)) ?? [];
  return lines.join('\n');
}
