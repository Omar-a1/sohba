import { useEffect, useState } from 'react';

// Deterministic muted earth-tone swatches for monogram fallbacks
const MONOGRAM_SWATCHES = [
  { bg: '#E5ECE8', fg: '#1F3A30' }, // forest sage
  { bg: '#F0E4D8', fg: '#6B4226' }, // warm clay
  { bg: '#E8E4DA', fg: '#44403C' }, // limestone
  { bg: '#EFE8D5', fg: '#614B1F' }, // muted ochre
  { bg: '#E6ECE4', fg: '#2F4630' }, // dry olive
  { bg: '#F2E5E1', fg: '#7A352A' }, // soft terracotta
  { bg: '#E4E7E6', fg: '#2E4040' }, // river slate
  { bg: '#EBE6DE', fg: '#4A3F35' }, // espresso parchment
];

function isSafeImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getSwatch(name) {
  if (!name || typeof name !== 'string') return MONOGRAM_SWATCHES[0];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % MONOGRAM_SWATCHES.length;
  return MONOGRAM_SWATCHES[index];
}

export function Avatar({ src, name = '', size = 'md', className = '' }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = isSafeImageUrl(src) && !failed;
  const swatch = getSwatch(name);
  const initials = getInitials(name);
  const classes = `avatar avatar--${size}${className ? ` ${className}` : ''}`;

  return (
    <span
      className={classes}
      style={
        showImage
          ? undefined
          : { backgroundColor: swatch.bg, color: swatch.fg }
      }
      aria-label={name || 'Avatar'}
    >
      {showImage ? (
        <img
          src={src.trim()}
          alt={name || 'Profile portrait'}
          className="avatar__img"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="avatar__initials" aria-hidden="true">
          {initials}
        </span>
      )}
    </span>
  );
}

export default Avatar;
