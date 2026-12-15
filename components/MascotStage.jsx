"use client";

import Image from "next/image";
import { useId, useMemo, useState } from "react";
import { getMascotAvatarSrc } from "@/utils/avatar";

/**
 * Shows the active mascot: image avatar, name, role and tagline.
 */
export default function MascotStage({ brand }) {
  const nameId = useId();
  const [imageFailed, setImageFailed] = useState(false);

  const avatarSrc = useMemo(
    () => getMascotAvatarSrc(brand?.mascotName),
    [brand?.mascotName],
  );

  if (!brand) return null;

  const tagline = brand.mascotCatchphrase ?? brand.tagline;

  return (
    <section className="mascot-stage" aria-labelledby={nameId}>
      <h2 id={nameId} className="mascot-stage__name">
        {brand.mascotName ?? "Mascot"}
      </h2>

      <div className="mascot-stage__portrait">
        {avatarSrc && !imageFailed ? (
          <Image
            src={avatarSrc}
            alt={`${brand.mascotName ?? "Mascot"} avatar`}
            width={260}
            height={271}
            className="mascot-stage__image"
            onError={() => setImageFailed(true)}
            priority
          />
        ) : null}
      </div>

      {brand.mascotRole ? (
        <p className="mascot-stage__role">{brand.mascotRole}</p>
      ) : null}

      <p className="mascot-stage__brand">
        At{" "}
        {brand.brandName === "Chamelia"
          ? "Chamelia Mascot Concierge Services"
          : (brand.brandName ?? brand.brandId)}
      </p>

      {tagline ? <p className="mascot-stage__tagline">{tagline}</p> : null}
    </section>
  );
}
