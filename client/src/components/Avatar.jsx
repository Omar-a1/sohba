import { useEffect, useState } from 'react';

// Deterministic theme-aware swatches for monogram fallbacks
const MONOGRAM_SWATCHES = [
  { bg: 'var(--avatar-0-bg)', fg: 'var(--avatar-0-fg)' }, // forest sage
  { bg: 'var(--avatar-1-bg)', fg: 'var(--avatar-1-fg)' }, // warm clay
  { bg: 'var(--avatar-2-bg)', fg: 'var(--avatar-2-fg)' }, // limestone
  { bg: 'var(--avatar-3-bg)', fg: 'var(--avatar-3-fg)' }, // muted ochre
  { bg: 'var(--avatar-4-bg)', fg: 'var(--avatar-4-fg)' }, // dry olive
  { bg: 'var(--avatar-5-bg)', fg: 'var(--avatar-5-fg)' }, // soft terracotta
  { bg: 'var(--avatar-6-bg)', fg: 'var(--avatar-6-fg)' }, // river slate
  { bg: 'var(--avatar-7-bg)', fg: 'var(--avatar-7-fg)' }, // espresso parchment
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
