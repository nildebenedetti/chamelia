'use client';

import Image from 'next/image';
import { useId, useMemo, useState } from 'react';
import { getAsciiAvatar, getMascotAvatarSrc } from '@/utils/avatar';

const MOOD_LABELS = {
  neutral: 'Composed',
  proud: 'Proud',
  wink: 'Playful',
  grumpy: 'Boundary set',
  curious: 'Curious',
};

/**
 * Shows the active mascot: image avatar, mood-specific ASCII expression,
 * name, role and tagline. It re-renders whenever the parent updates `mood`.
 */
export default function MascotStage({ brand, mood = 'neutral' }) {
  const nameId = useId();
  const [imageFailed, setImageFailed] = useState(false);

  const avatarSrc = useMemo(
    () => getMascotAvatarSrc(brand?.mascotName),
    [brand?.mascotName],
  );

  const asciiAvatar = useMemo(
    () => getAsciiAvatar(brand?.avatarConfig, mood),
    [brand?.avatarConfig, mood],
  );

  if (!brand) return null;

  const isBase = !brand.brandId || brand.brandId === 'chamelia-base';
  const moodLabel = MOOD_LABELS[mood] ?? mood;

  return (
    <section className="mascot-stage" aria-labelledby={nameId}>
      <div className="mascot-stage__portrait">
        {avatarSrc && !imageFailed ? (
          <Image
            src={avatarSrc}
            alt={`${brand.mascotName ?? 'Mascot'} avatar`}
            width={260}
            height={271}
            className="mascot-stage__image"
            onError={() => setImageFailed(true)}
            priority
          />
        ) : null}

        {asciiAvatar ? (
          <pre
            key={mood}
            className="mascot-stage__ascii"
            aria-label={`${brand.mascotName ?? 'Mascot'} ${mood} ASCII avatar`}
          >
            {asciiAvatar}
          </pre>
        ) : null}
      </div>

      <div className="mascot-stage__body">
        <div className="mascot-stage__badges">
          <span
            key={mood}
            className={`mood-badge mood-badge--${mood}`}
            aria-live="polite"
            aria-label={`Mood: ${mood}. ${moodLabel}`}
          >
            [{mood}]
          </span>
          <span className="mode-badge">
            {isBase ? 'Base mode' : 'Contract active'}
          </span>
        </div>

        <p className="mascot-stage__brand">
          {brand.brandName ?? brand.brandId}
        </p>

        <h2 id={nameId} className="mascot-stage__name">
          {brand.mascotName ?? 'Mascot'}
        </h2>

        {brand.mascotRole ? (
          <p className="mascot-stage__role">{brand.mascotRole}</p>
        ) : null}

        {brand.tagline ? (
          <p className="mascot-stage__tagline">{brand.tagline}</p>
        ) : null}
      </div>
    </section>
  );
}
