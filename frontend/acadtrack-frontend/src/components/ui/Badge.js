import React from 'react';
import { CheckCircle2, Clock, XCircle, UploadCloud, Circle } from 'lucide-react';

// 'neutral' rides the surface tokens (no --color-neutral pair exists); every
// other tone name is resolved straight off its --color-<tone>[-soft] pair,
// so any token added to global.css (violet, teal, primary, …) works here
// with no map to keep in sync.
const softBg = (tone) => (tone === 'neutral' ? 'var(--color-surface-muted)' : `var(--color-${tone}-soft)`);
const solidFg = (tone) => (tone === 'neutral' ? 'var(--color-text-muted)' : `var(--color-${tone})`);
// `solid` badges use a dark-to-base gradient of the tone (via color-mix, so
// it needs no extra tokens) instead of a flat fill — same family of gradient
// as the CTA buttons / table headers, applied to status pills.
const solidGradient = (tone) => (tone === 'neutral'
  ? 'var(--color-text-muted)'
  : `linear-gradient(90deg, color-mix(in srgb, var(--color-${tone}) 55%, black), var(--color-${tone}))`);

// Maps a submission/account status string to a semantic tone + icon.
export const statusMeta = (status) => {
  switch (status) {
    case 'Approved':
    case 'Active':
    case 'Verified':
      return { tone: 'success', icon: CheckCircle2 };
    case 'Rejected':
    case 'Deleted':
    case 'Suspended':
      return { tone: 'danger', icon: XCircle };
    case 'Submitted':
      return { tone: 'info', icon: UploadCloud };
    case 'Pending':
    case 'Unverified':
      return { tone: 'warning', icon: Clock };
    default:
      return { tone: 'neutral', icon: Circle };
  }
};

/**
 * Status pill. Pass `status` to auto-derive tone+icon, or set tone/icon directly.
 * `solid` renders a filled pill (for use on tinted card backgrounds); otherwise
 * it renders a soft tinted pill (for use on neutral/white backgrounds).
 */
const Badge = ({ status, tone, icon: IconProp, solid = false, children, style }) => {
  const meta = status ? statusMeta(status) : null;
  const resolvedTone = tone || meta?.tone || 'neutral';
  const Icon = IconProp !== undefined ? IconProp : meta?.icon;
  const label = children ?? status;

  const colors = solid
    ? { background: solidGradient(resolvedTone), color: '#fff', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2)' }
    : { background: softBg(resolvedTone), color: solidFg(resolvedTone) };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '4px 10px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 700,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
        ...colors,
        ...style,
      }}
    >
      {Icon && <Icon size={13} strokeWidth={2.5} />}
      {label}
    </span>
  );
};

export default Badge;
