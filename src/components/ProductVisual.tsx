import React, { useState } from 'react';
import { Package } from 'lucide-react';
import {
  ProductAngleType,
  ProductGalleryImage,
  VisualArchetype,
} from '../types/shop';

interface ProductVisualProps {
  title: string;
  archetype: VisualArchetype;
  studioImage?: string;
  images?: ProductGalleryImage[];
  activeImageId?: string;
  angle?: ProductAngleType;
  colorHex?: string;
  secondaryHex?: string;
  className?: string;
  alt?: string;
  fit?: 'contain' | 'cover';
}

export function isSafeImageSrc(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getPrimaryPhotoAngle(archetype: VisualArchetype): ProductAngleType {
  if (archetype === 'smartphone') return 'back';
  return 'front';
}

function getCloseupTransform(archetype: VisualArchetype): string {
  switch (archetype) {
    case 'smartphone':
      return 'scale-[1.8] origin-[46%_28%]';
    case 'watch':
      return 'scale-[1.7] origin-[52%_48%]';
    case 'sneakers':
      return 'scale-[1.75] origin-[72%_62%]';
    case 'headphones':
      return 'scale-[1.7] origin-[45%_58%]';
    case 'laptop':
      return 'scale-[1.7] origin-[52%_68%]';
    case 'desktop':
      return 'scale-[1.7] origin-[42%_50%]';
    case 'camera':
      return 'scale-[1.7] origin-[44%_56%]';
    case 'keyboard':
      return 'scale-[1.7] origin-[75%_45%]';
    case 'jacket':
      return 'scale-[1.7] origin-[50%_38%]';
    default:
      return 'scale-[1.65] origin-center';
  }
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  title,
  archetype,
  studioImage,
  images,
  activeImageId,
  angle = 'front',
  colorHex = '#27272A',
  secondaryHex = '#71717A',
  className = '',
  alt,
  fit = 'contain',
}) => {
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  // 1. Check seller/gallery images array first
  let resolvedGalleryImg: ProductGalleryImage | undefined;
  if (images && images.length > 0) {
    if (activeImageId) {
      resolvedGalleryImg = images.find((img) => img.id === activeImageId);
    }
    if (!resolvedGalleryImg) {
      resolvedGalleryImg =
        images.find((img) => img.angle === angle) ||
        images.find((img) => img.isPrimary) ||
        images[0];
    }
  }

  if (
    resolvedGalleryImg &&
    isSafeImageSrc(resolvedGalleryImg.url) &&
    !failedUrls[resolvedGalleryImg.url]
  ) {
    const zoomClass =
      resolvedGalleryImg.angle === 'closeup' && resolvedGalleryImg.source !== 'seller-upload'
        ? getCloseupTransform(archetype)
        : '';
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-[#F5F5F7] ${className}`}>
        <img
          src={resolvedGalleryImg.url}
          alt={alt || `${title} — ${resolvedGalleryImg.label}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() =>
            setFailedUrls((prev) => ({ ...prev, [resolvedGalleryImg!.url]: true }))
          }
          className={`h-full w-full ${
            fit === 'contain' ? 'object-contain p-2' : 'object-cover'
          } transition-transform duration-300 ${zoomClass}`}
        />
      </div>
    );
  }

  // 2. Fallback to product's studioImage when matching primary/closeup angle
  const primaryPhotoAngle = getPrimaryPhotoAngle(archetype);
  const shouldUseStudioImg =
    Boolean(studioImage) &&
    isSafeImageSrc(studioImage) &&
    !failedUrls[studioImage!] &&
    (angle === primaryPhotoAngle || angle === 'closeup');

  if (shouldUseStudioImg && studioImage) {
    const zoomClass = angle === 'closeup' ? getCloseupTransform(archetype) : '';
    return (
      <div className={`relative flex items-center justify-center overflow-hidden bg-[#F5F5F7] ${className}`}>
        <img
          src={studioImage}
          alt={alt || `${title} — ${angle}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() =>
            setFailedUrls((prev) => ({ ...prev, [studioImage]: true }))
          }
          className={`h-full w-full ${
            fit === 'contain' ? 'object-contain p-2' : 'object-cover'
          } transition-transform duration-300 ${zoomClass}`}
        />
      </div>
    );
  }

  // 3. If a seller image was explicitly provided but failed to load, show clean missing-image fallback
  if (resolvedGalleryImg && failedUrls[resolvedGalleryImg.url]) {
    return (
      <div className={`relative flex flex-col items-center justify-center bg-zinc-100 p-4 text-center text-zinc-500 ${className}`}>
        <Package className="mb-2 h-8 w-8 stroke-[1.5]" />
        <span className="text-xs font-medium line-clamp-2">{title}</span>
      </div>
    );
  }

  // 4. Precision multi-angle studio SVG render matched to the exact product & color
  return (
    <div className={`relative overflow-hidden bg-[#F5F5F7] ${className}`}>
      <StudioAngleSvg
        archetype={archetype}
        angle={angle}
        primary={colorHex}
        secondary={secondaryHex}
        title={title}
      />
    </div>
  );
};

interface StudioAngleSvgProps {
  archetype: VisualArchetype;
  angle: ProductAngleType;
  primary: string;
  secondary: string;
  title: string;
}

const StudioAngleSvg: React.FC<StudioAngleSvgProps> = ({
  archetype,
  angle,
  primary,
  secondary,
  title,
}) => {
  const effectiveAngle: Exclude<ProductAngleType, 'extra'> =
    angle === 'extra' ? 'front' : angle;
  const uid = `${archetype}-${effectiveAngle}-${primary.replace('#', '')}`;
  const isLight =
    primary.toLowerCase() === '#f4f4f5' ||
    primary.toLowerCase() === '#fafafa' ||
    primary.toLowerCase() === '#eae6df' ||
    primary.toLowerCase() === '#e4e4e7' ||
    primary.toLowerCase() === '#d6d3cd' ||
    primary.toLowerCase() === '#d4d4d8';

  const strokeColor = isLight ? '#A1A1AA' : '#18181B';

  const renderShape = () => {
    switch (archetype) {
      case 'smartphone':
      case 'tablet': {
        const isTablet = archetype === 'tablet';
        const w = isTablet ? 210 : 124;
        const h = isTablet ? 250 : 246;
        const x = 200 - w / 2;
        const y = 150 - h / 2;

        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="190" y="32" width="18" height="236" rx="9" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1.5" />
              <rect x="193" y="74" width="3" height="26" rx="1.5" fill={secondary} />
              <rect x="193" y="108" width="3" height="26" rx="1.5" fill={secondary} />
              <rect x="206" y="88" width="3" height="36" rx="1.5" fill={secondary} />
              <circle cx="199" cy="256" r="2.5" fill="#18181B" />
            </g>
          );
        }

        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x={x} y={y} width={w} height={h} rx="22" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x={x + 14} y={y + 14} width={isTablet ? 52 : 56} height={isTablet ? 52 : 58} rx="14" fill={secondary} fillOpacity="0.28" stroke={strokeColor} strokeOpacity="0.35" />
              <circle cx={x + 29} cy={y + 29} r="10" fill="#18181B" stroke="#71717A" strokeWidth="2" />
              <circle cx={x + 29} cy={y + 29} r="4" fill="#3B82F6" fillOpacity="0.45" />
              <circle cx={x + 29} cy={y + 54} r="10" fill="#18181B" stroke="#71717A" strokeWidth="2" />
              {!isTablet && <circle cx={x + 54} cy={y + 41} r="10" fill="#18181B" stroke="#71717A" strokeWidth="2" />}
              <circle cx={x + 54} cy={y + 22} r="3.5" fill="#FEF3C7" />
              <rect x="188" y="148" width="24" height="6" rx="3" fill={strokeColor} fillOpacity="0.25" />
            </g>
          );
        }

        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="75" y="38" width="250" height="224" rx="34" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2.5" />
              <rect x="108" y="64" width="150" height="150" rx="32" fill={secondary} fillOpacity="0.22" stroke={strokeColor} strokeOpacity="0.4" strokeWidth="2" />
              <circle cx="148" cy="108" r="28" fill="#09090B" stroke="#71717A" strokeWidth="4" />
              <circle cx="148" cy="108" r="14" fill="#1E293B" />
              <circle cx="142" cy="102" r="5" fill="#93C5FD" fillOpacity="0.55" />
              <circle cx="148" cy="176" r="28" fill="#09090B" stroke="#71717A" strokeWidth="4" />
              <circle cx="148" cy="176" r="13" fill="#1E293B" />
              <circle cx="216" cy="142" r="28" fill="#09090B" stroke="#71717A" strokeWidth="4" />
              <circle cx="216" cy="142" r="13" fill="#1E293B" />
              <circle cx="216" cy="92" r="9" fill="#FEF3C7" stroke="#A1A1AA" />
            </g>
          );
        }

        return (
          <g>
            <rect x={x} y={y} width={w} height={h} rx="22" fill={primary} stroke={strokeColor} strokeWidth="2" />
            <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} rx="17" fill="#09090B" />
            <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx="14" fill="url(#screenGrad)" />
            {!isTablet && <rect x="180" y={y + 16} width="40" height="9" rx="4.5" fill="#09090B" />}
            <text x="200" y={y + 72} textAnchor="middle" fill="#FFFFFF" fontSize={isTablet ? '28' : '24'} fontWeight="600" fontFamily="Outfit, sans-serif">
              10:09
            </text>
            <rect x={x + 26} y={y + h - 42} width={w - 52} height="20" rx="10" fill="#FFFFFF" fillOpacity="0.16" />
          </g>
        );
      }

      case 'laptop':
      case 'monitor': {
        const isMonitor = archetype === 'monitor';
        if (effectiveAngle === 'side') {
          return (
            <g>
              {isMonitor ? (
                <>
                  <rect x="206" y="42" width="14" height="172" rx="4" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1.5" />
                  <path d="M214 130 L242 238 L175 246 L175 252 L255 252" fill="none" stroke={secondary} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                </>
              ) : (
                <>
                  <path d="M92 222 L292 222 L306 232 L84 232 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1.5" />
                  <path d="M254 222 L305 84 L314 87 L264 222 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1.5" />
                  <rect x="115" y="225" width="16" height="3" rx="1.5" fill="#18181B" />
                  <rect x="138" y="225" width="16" height="3" rx="1.5" fill="#18181B" />
                </>
              )}
            </g>
          );
        }

        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="68" y="54" width="264" height="172" rx="12" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="184" y="124" width="32" height="32" rx="8" fill={secondary} fillOpacity="0.35" />
              {isMonitor && (
                <>
                  <rect x="186" y="186" width="28" height="62" rx="4" fill={secondary} />
                  <rect x="140" y="244" width="120" height="8" rx="4" fill={secondary} />
                </>
              )}
              {!isMonitor && <rect x="68" y="222" width="264" height="12" rx="6" fill={secondary} />}
            </g>
          );
        }

        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="44" y="52" width="312" height="196" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="74" y="84" width="252" height="124" rx="8" fill="#18181B" fillOpacity="0.1" />
              {[0, 1, 2, 3].map((row) =>
                [0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
                  <rect
                    key={`${row}-${col}`}
                    x={84 + col * 30}
                    y={94 + row * 28}
                    width="24"
                    height="22"
                    rx="4"
                    fill="#18181B"
                    stroke="#52525B"
                    strokeWidth="1"
                  />
                ))
              )}
              <rect x="148" y="216" width="104" height="24" rx="6" fill={secondary} fillOpacity="0.3" stroke={strokeColor} strokeOpacity="0.25" />
            </g>
          );
        }

        return (
          <g>
            <rect x="66" y="44" width="268" height="168" rx="10" fill="#18181B" stroke={strokeColor} strokeWidth="2" />
            <rect x="74" y="52" width="252" height="152" rx="4" fill="url(#screenGrad)" />
            {isMonitor ? (
              <>
                <rect x="186" y="212" width="28" height="42" fill={secondary} />
                <rect x="136" y="250" width="128" height="8" rx="4" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1" />
              </>
            ) : (
              <>
                <path d="M52 214 L348 214 L362 238 L38 238 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="1.5" />
                <rect x="92" y="219" width="216" height="8" rx="2" fill="#18181B" fillOpacity="0.65" />
                <rect x="166" y="229" width="68" height="6" rx="2" fill={secondary} fillOpacity="0.45" />
              </>
            )}
          </g>
        );
      }

      case 'desktop': {
        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="96" y="96" width="208" height="108" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="116" y="138" width="168" height="28" rx="6" fill="#18181B" />
              {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={128 + i * 31} y="146" width="18" height="10" rx="2" fill="#52525B" />
              ))}
            </g>
          );
        }
        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="108" y="114" width="184" height="72" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="122" y="186" width="156" height="8" rx="4" fill="#18181B" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="64" y="68" width="272" height="164" rx="24" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="104" y="134" width="28" height="12" rx="6" fill="#18181B" />
              <rect x="148" y="134" width="28" height="12" rx="6" fill="#18181B" />
              <circle cx="204" cy="140" r="10" fill="#18181B" />
              <circle cx="282" cy="140" r="4" fill="#E4E4E7" />
            </g>
          );
        }
        return (
          <g>
            <rect x="96" y="102" width="208" height="96" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="112" y="186" width="176" height="12" rx="6" fill="#18181B" fillOpacity="0.85" />
            <rect x="138" y="146" width="18" height="7" rx="3.5" fill="#18181B" />
            <rect x="164" y="146" width="18" height="7" rx="3.5" fill="#18181B" />
            <circle cx="272" cy="150" r="3" fill="#22C55E" />
          </g>
        );
      }

      case 'component': {
        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="64" y="134" width="272" height="24" rx="4" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="84" y="126" width="212" height="10" rx="2" fill={secondary} />
              <rect x="308" y="140" width="24" height="12" rx="2" fill="#F59E0B" />
            </g>
          );
        }
        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="74" y="100" width="252" height="96" rx="8" fill="#18181B" stroke={strokeColor} strokeWidth="2" />
              <rect x="98" y="122" width="144" height="52" rx="4" fill="#27272A" stroke="#52525B" />
              {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={106 + i * 26} y="132" width="18" height="32" rx="2" fill="#09090B" />
              ))}
              <rect x="292" y="114" width="24" height="68" rx="3" fill="#F59E0B" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="54" y="68" width="292" height="164" rx="12" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="86" y="102" width="94" height="94" rx="8" fill="#09090B" stroke="#71717A" strokeWidth="2" />
              <rect x="196" y="102" width="118" height="94" rx="8" fill="#27272A" stroke="#52525B" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect key={i} x={208 + i * 16} y="182" width="10" height="26" rx="1.5" fill="#F59E0B" />
              ))}
            </g>
          );
        }
        return (
          <g>
            <rect x="68" y="104" width="264" height="92" rx="10" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="92" y="120" width="176" height="60" rx="6" fill="#09090B" fillOpacity="0.45" />
            <line x1="112" y1="138" x2="246" y2="138" stroke={secondary} strokeWidth="4" strokeLinecap="round" />
            <line x1="112" y1="156" x2="212" y2="156" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={278 + i * 8} y="120" width="5" height="60" rx="1" fill="#F59E0B" />
            ))}
          </g>
        );
      }

      case 'camera': {
        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="78" y="84" width="244" height="148" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="94" y="106" width="154" height="104" rx="6" fill="#09090B" stroke="#52525B" strokeWidth="2" />
              <rect x="100" y="112" width="142" height="92" rx="4" fill="url(#screenGrad)" />
              <rect x="166" y="56" width="68" height="32" rx="6" fill="#18181B" stroke={strokeColor} />
              <circle cx="282" cy="142" r="16" fill="#27272A" stroke="#71717A" strokeWidth="2" />
            </g>
          );
        }
        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="190" y="86" width="84" height="142" rx="12" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="108" y="104" width="86" height="106" rx="6" fill="#18181B" stroke="#52525B" strokeWidth="2" />
              <rect x="118" y="104" width="20" height="106" fill="#27272A" />
              <rect x="206" y="64" width="46" height="24" rx="4" fill="#18181B" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <circle cx="200" cy="150" r="102" fill="#18181B" stroke="#52525B" strokeWidth="5" />
              <circle cx="200" cy="150" r="82" fill="#27272A" stroke="#71717A" strokeWidth="2" />
              <circle cx="200" cy="150" r="62" fill="#09090B" />
              <circle cx="200" cy="150" r="46" fill="url(#lensGrad)" />
              <circle cx="182" cy="132" r="12" fill="#FFFFFF" fillOpacity="0.28" />
              <text x="200" y="84" textAnchor="middle" fill="#A1A1AA" fontSize="9" fontFamily="JetBrains Mono, monospace">
                24-70MM F/4 S
              </text>
            </g>
          );
        }
        return (
          <g>
            <rect x="78" y="86" width="244" height="144" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <path d="M150 86 L168 58 L232 58 L250 86 Z" fill="#18181B" stroke={strokeColor} strokeWidth="1.5" />
            <circle cx="200" cy="158" r="64" fill="#18181B" stroke="#52525B" strokeWidth="4" />
            <circle cx="200" cy="158" r="46" fill="url(#lensGrad)" />
            <circle cx="186" cy="142" r="10" fill="#FFFFFF" fillOpacity="0.3" />
            <rect x="94" y="76" width="24" height="10" rx="3" fill="#52525B" />
          </g>
        );
      }

      case 'keyboard': {
        if (effectiveAngle === 'side') {
          return (
            <g>
              <path d="M68 188 L332 162 L336 184 L68 198 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <rect key={i} x={84 + i * 30} y={168 - i * 2} width="22" height="10" rx="2" fill={secondary} />
              ))}
            </g>
          );
        }
        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="52" y="92" width="296" height="118" rx="12" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="130" y="132" width="140" height="34" rx="6" fill={secondary} fillOpacity="0.4" />
              <rect x="68" y="102" width="44" height="12" rx="4" fill="#18181B" />
              <rect x="288" y="102" width="44" height="12" rx="4" fill="#18181B" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="60" y="64" width="280" height="172" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect key={`${r}-${c}`} x={84 + c * 60} y={84 + r * 48} width="48" height="38" rx="6" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
                ))
              )}
              <circle cx="294" cy="103" r="18" fill="#18181B" stroke="#71717A" strokeWidth="3" />
            </g>
          );
        }
        return (
          <g>
            <rect x="46" y="88" width="308" height="126" rx="12" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            {[0, 1, 2, 3, 4].map((row) =>
              [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((col) => (
                <rect
                  key={`${row}-${col}`}
                  x={60 + col * 23}
                  y={102 + row * 20}
                  width={row === 4 && col === 4 ? 64 : 19}
                  height="16"
                  rx="3"
                  fill={row === 0 && col === 0 ? '#D97706' : secondary}
                  stroke={strokeColor}
                  strokeOpacity="0.35"
                />
              ))
            )}
            <circle cx="332" cy="110" r="8" fill="#18181B" stroke="#71717A" strokeWidth="2" />
          </g>
        );
      }

      case 'headphones':
      case 'earbuds':
      case 'speaker': {
        if (archetype === 'speaker') {
          if (effectiveAngle === 'closeup') {
            return (
              <g>
                <circle cx="200" cy="150" r="98" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <circle cx="200" cy="150" r="64" fill="#18181B" fillOpacity="0.15" />
                <circle cx="176" cy="150" r="5" fill="#18181B" />
                <circle cx="200" cy="150" r="5" fill="#18181B" />
                <circle cx="224" cy="150" r="5" fill="#18181B" />
              </g>
            );
          }
          if (effectiveAngle === 'side' || effectiveAngle === 'back') {
            return (
              <g>
                <rect x="132" y="54" width="136" height="192" rx="56" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                {effectiveAngle === 'back' && <rect x="188" y="218" width="24" height="10" rx="4" fill="#18181B" />}
              </g>
            );
          }
          return (
            <g>
              <rect x="132" y="54" width="136" height="192" rx="56" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <ellipse cx="200" cy="74" rx="52" ry="14" fill="#18181B" fillOpacity="0.85" />
              <circle cx="200" cy="74" r="18" fill="url(#lensGrad)" fillOpacity="0.45" />
            </g>
          );
        }

        if (archetype === 'earbuds') {
          if (effectiveAngle === 'back' || effectiveAngle === 'side') {
            return (
              <g>
                <rect x="128" y="76" width="144" height="148" rx="44" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <rect x="166" y="132" width="68" height="12" rx="6" fill={secondary} fillOpacity="0.45" />
                <circle cx="200" cy="176" r="5" fill="#18181B" fillOpacity="0.4" />
              </g>
            );
          }
          if (effectiveAngle === 'closeup') {
            return (
              <g>
                <circle cx="155" cy="134" r="46" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <rect x="142" y="160" width="22" height="72" rx="11" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <circle cx="252" cy="134" r="46" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <rect x="242" y="160" width="22" height="72" rx="11" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              </g>
            );
          }
          return (
            <g>
              <rect x="128" y="84" width="144" height="140" rx="42" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <path d="M128 134 H272" stroke={strokeColor} strokeOpacity="0.3" strokeWidth="2" />
              <circle cx="172" cy="112" r="14" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.5" />
              <circle cx="228" cy="112" r="14" fill="#FFFFFF" stroke={strokeColor} strokeWidth="1.5" />
              <circle cx="200" cy="158" r="3.5" fill="#22C55E" />
            </g>
          );
        }

        if (effectiveAngle === 'side') {
          return (
            <g>
              <path d="M200 44 V136" stroke={secondary} strokeWidth="12" strokeLinecap="round" />
              <ellipse cx="200" cy="172" rx="54" ry="70" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <ellipse cx="200" cy="172" rx="34" ry="48" fill="#18181B" fillOpacity="0.2" />
            </g>
          );
        }
        if (effectiveAngle === 'back') {
          return (
            <g>
              <path d="M112 162 C112 68, 288 68, 288 162" fill="none" stroke={primary} strokeWidth="22" strokeLinecap="round" />
              <rect x="92" y="140" width="38" height="92" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="270" y="140" width="38" height="92" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            </g>
          );
        }
        return (
          <g>
            <path d="M110 164 C110 66, 290 66, 290 164" fill="none" stroke={primary} strokeWidth="20" strokeLinecap="round" />
            <rect x="90" y="138" width="44" height="96" rx="22" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="266" y="138" width="44" height="96" rx="22" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="122" y="148" width="16" height="76" rx="8" fill="#18181B" fillOpacity="0.75" />
            <rect x="262" y="148" width="16" height="76" rx="8" fill="#18181B" fillOpacity="0.75" />
          </g>
        );
      }

      case 'watch':
      case 'smartwatch': {
        const isSmart = archetype === 'smartwatch';
        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="180" y="34" width="40" height="232" rx="14" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
              <rect x="174" y="98" width="52" height="104" rx="16" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="224" y="136" width="10" height="28" rx="4" fill="#52525B" />
            </g>
          );
        }
        if (effectiveAngle === 'back') {
          return (
            <g>
              <rect x="166" y="32" width="68" height="236" rx="10" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
              {isSmart ? (
                <rect x="148" y="92" width="104" height="116" rx="26" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              ) : (
                <circle cx="200" cy="150" r="64" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              )}
              <circle cx="200" cy="150" r="32" fill="#09090B" stroke="#71717A" strokeWidth="2" />
              <circle cx="192" cy="150" r="5" fill="#22C55E" fillOpacity="0.7" />
              <circle cx="208" cy="150" r="5" fill="#22C55E" fillOpacity="0.7" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              {isSmart ? (
                <rect x="106" y="46" width="188" height="208" rx="44" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="3" />
              ) : (
                <circle cx="200" cy="150" r="106" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="3" />
              )}
              <circle cx="200" cy="150" r="82" fill="#09090B" stroke="#71717A" strokeWidth="2" />
              <line x1="200" y1="150" x2="200" y2="96" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
              <line x1="200" y1="150" x2="242" y2="168" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="200" y1="150" x2="176" y2="112" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g>
            <rect x="166" y="30" width="68" height="240" rx="10" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
            {isSmart ? (
              <>
                <rect x="148" y="92" width="104" height="116" rx="26" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <rect x="158" y="102" width="84" height="96" rx="18" fill="#09090B" />
                <text x="200" y="148" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  10:09
                </text>
                <text x="200" y="170" textAnchor="middle" fill="#D97706" fontSize="10" fontFamily="JetBrains Mono, monospace">
                  72 BPM
                </text>
              </>
            ) : (
              <>
                <circle cx="200" cy="150" r="64" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
                <circle cx="200" cy="150" r="52" fill={primary} stroke="#71717A" strokeWidth="1.5" />
                <line x1="200" y1="150" x2="200" y2="112" stroke={isLight ? '#18181B' : '#FFFFFF'} strokeWidth="3.5" strokeLinecap="round" />
                <line x1="200" y1="150" x2="228" y2="162" stroke={isLight ? '#18181B' : '#FFFFFF'} strokeWidth="2.5" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      }

      case 'sneakers':
      case 'boots': {
        const isBoots = archetype === 'boots';
        if (effectiveAngle === 'back') {
          return (
            <g>
              <path d="M148 72 L252 72 L264 218 L136 218 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <rect x="130" y="214" width="140" height="24" rx="8" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
              <rect x="188" y="54" width="24" height="32" rx="10" fill={secondary} />
            </g>
          );
        }
        if (effectiveAngle === 'front') {
          return (
            <g>
              <path d="M142 86 C142 68, 258 68, 258 86 L274 202 C274 224, 126 224, 126 202 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1="168" y1={110 + i * 16} x2="232" y2={110 + i * 16} stroke={isLight ? '#18181B' : '#F4F4F5'} strokeWidth="4" strokeLinecap="round" />
              ))}
              <rect x="122" y="212" width="156" height="18" rx="9" fill={secondary} />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <path d="M56 176 L344 134 L344 228 L56 238 Z" fill={secondary} stroke={strokeColor} strokeWidth="2" />
              <path d="M56 90 L344 58 L344 138 L56 178 Z" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <rect key={i} x={76 + i * 38} y="224" width="24" height="16" rx="3" fill="#18181B" />
              ))}
            </g>
          );
        }
        return (
          <g>
            <path
              d={
                isBoots
                  ? 'M94 64 L164 64 L194 148 L294 166 C318 172, 326 198, 314 214 L86 214 L84 128 Z'
                  : 'M86 112 L144 108 L188 142 L292 162 C318 168, 326 196, 312 212 L84 212 Z'
              }
              fill={`url(#grad-${uid})`}
              stroke={strokeColor}
              strokeWidth="2"
            />
            <path d="M78 212 L322 212 C324 226, 310 234, 290 234 L84 234 C76 234, 74 222, 78 212 Z" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
            <line x1="178" y1="126" x2="218" y2="146" stroke={isLight ? '#18181B' : '#FFFFFF'} strokeWidth="4" strokeLinecap="round" />
            <line x1="194" y1="134" x2="234" y2="154" stroke={isLight ? '#18181B' : '#FFFFFF'} strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      }

      case 'jacket':
      case 'hoodie':
      case 'coat':
      case 'tshirt': {
        const isHood = archetype === 'jacket' || archetype === 'hoodie';
        const isLong = archetype === 'coat';
        const isShortSleeve = archetype === 'tshirt';
        const bodyBottom = isLong ? 268 : 238;

        if (effectiveAngle === 'side') {
          return (
            <g>
              <path d={`M166 70 L232 70 L248 ${bodyBottom} L152 ${bodyBottom} Z`} fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <path d="M180 96 L214 206 L186 212 L162 110 Z" fill={secondary} fillOpacity="0.6" stroke={strokeColor} strokeWidth="1.5" />
            </g>
          );
        }
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="64" y="46" width="272" height="208" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <line x1="200" y1="46" x2="200" y2="254" stroke={secondary} strokeWidth="5" strokeDasharray="6 4" />
              <rect x="190" y="122" width="20" height="36" rx="4" fill="#18181B" stroke="#A1A1AA" strokeWidth="2" />
            </g>
          );
        }
        return (
          <g>
            {isHood && (
              <path d="M164 68 C164 38, 236 38, 236 68" fill={secondary} stroke={strokeColor} strokeWidth="2" />
            )}
            <path
              d={
                isShortSleeve
                  ? `M142 68 L258 68 L314 114 L288 150 L258 130 L258 ${bodyBottom} L142 ${bodyBottom} L142 130 L112 150 L86 114 Z`
                  : `M142 68 L258 68 L318 186 L286 202 L258 136 L258 ${bodyBottom} L142 ${bodyBottom} L142 136 L114 202 L82 186 Z`
              }
              fill={`url(#grad-${uid})`}
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {effectiveAngle === 'front' && (archetype === 'jacket' || archetype === 'coat') && (
              <line x1="200" y1="74" x2="200" y2={bodyBottom - 6} stroke={strokeColor} strokeWidth="2" strokeOpacity="0.6" />
            )}
            {effectiveAngle === 'front' && archetype === 'hoodie' && (
              <path d="M164 172 H236 L246 218 H154 Z" fill={secondary} fillOpacity="0.4" stroke={strokeColor} strokeOpacity="0.35" />
            )}
            {effectiveAngle === 'back' && (
              <line x1="158" y1="92" x2="242" y2="92" stroke={strokeColor} strokeOpacity="0.25" strokeWidth="2" />
            )}
          </g>
        );
      }

      case 'chair': {
        if (effectiveAngle === 'side') {
          return (
            <g>
              <path d="M152 44 C138 98, 138 148, 152 182 L248 182" fill="none" stroke={`url(#grad-${uid})`} strokeWidth="14" strokeLinecap="round" />
              <line x1="200" y1="186" x2="200" y2="244" stroke="#52525B" strokeWidth="10" />
              <line x1="138" y1="246" x2="262" y2="246" stroke="#27272A" strokeWidth="8" strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g>
            <rect x="162" y="34" width="76" height="30" rx="10" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="142" y="70" width="116" height="108" rx="18" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="134" y="176" width="132" height="22" rx="10" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
            <line x1="200" y1="198" x2="200" y2="244" stroke="#52525B" strokeWidth="10" />
            <path d="M132 252 L200 242 L268 252" fill="none" stroke="#27272A" strokeWidth="8" strokeLinecap="round" />
          </g>
        );
      }

      case 'espresso': {
        if (effectiveAngle === 'closeup') {
          return (
            <g>
              <rect x="74" y="54" width="252" height="192" rx="16" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              <circle cx="200" cy="116" r="34" fill="#FFFFFF" stroke="#27272A" strokeWidth="4" />
              <line x1="200" y1="116" x2="220" y2="100" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
              <rect x="164" y="176" width="72" height="28" rx="6" fill="#18181B" />
              <line x1="236" y1="190" x2="310" y2="190" stroke="#18181B" strokeWidth="12" strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g>
            <rect x="114" y="54" width="172" height="196" rx="14" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="130" y="136" width="140" height="92" rx="6" fill="#18181B" fillOpacity="0.88" />
            <circle cx="200" cy="96" r="18" fill="#FFFFFF" stroke="#52525B" strokeWidth="2" />
            <rect x="176" y="138" width="48" height="18" rx="4" fill="#52525B" />
            <rect x="178" y="192" width="44" height="32" rx="6" fill="#FFFFFF" />
          </g>
        );
      }

      case 'backpack':
      case 'luggage': {
        const isLuggage = archetype === 'luggage';
        if (effectiveAngle === 'side') {
          return (
            <g>
              <rect x="156" y="56" width="88" height="186" rx="22" fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
              {isLuggage && (
                <>
                  <circle cx="174" cy="252" r="10" fill="#18181B" />
                  <circle cx="226" cy="252" r="10" fill="#18181B" />
                </>
              )}
            </g>
          );
        }
        return (
          <g>
            {isLuggage && <path d="M174 56 V32 H226 V56" fill="none" stroke="#52525B" strokeWidth="6" strokeLinecap="round" />}
            <rect x="124" y="58" width="152" height="184" rx={isLuggage ? 18 : 34} fill={`url(#grad-${uid})`} stroke={strokeColor} strokeWidth="2" />
            <rect x="142" y="142" width="116" height="72" rx="12" fill={secondary} fillOpacity="0.35" stroke={strokeColor} strokeOpacity="0.35" />
            {isLuggage && (
              <>
                <circle cx="144" cy="252" r="10" fill="#18181B" />
                <circle cx="256" cy="252" r="10" fill="#18181B" />
              </>
            )}
          </g>
        );
      }

      case 'lamp': {
        return (
          <g>
            <ellipse cx="200" cy="242" rx="58" ry="10" fill={secondary} stroke={strokeColor} strokeWidth="1.5" />
            <path d="M188 238 L156 122 L274 74" fill="none" stroke={`url(#grad-${uid})`} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="210" y="64" width="92" height="14" rx="7" transform="rotate(-18 256 71)" fill={primary} stroke={strokeColor} strokeWidth="1.5" />
            <ellipse cx="240" cy="138" rx="46" ry="54" fill="#FDE68A" fillOpacity="0.22" />
          </g>
        );
      }
    }
  };

  return (
    <svg
      viewBox="0 0 400 300"
      className="h-full w-full select-none"
      role="img"
      aria-label={`${title} (${effectiveAngle})`}
    >
      <defs>
        <linearGradient id={`grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={secondary} />
        </linearGradient>
        <linearGradient id="screenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="50%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <radialGradient id="lensGrad" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.5" />
          <stop offset="55%" stopColor="#1E1B4B" />
          <stop offset="100%" stopColor="#09090B" />
        </radialGradient>
        <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#09090B" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="#F5F5F7" />
      <ellipse cx="200" cy="256" rx="118" ry="18" fill="url(#floorShadow)" />
      {renderShape()}
    </svg>
  );
};
