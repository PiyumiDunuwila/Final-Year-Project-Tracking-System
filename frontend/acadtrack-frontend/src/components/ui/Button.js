import React from 'react';

const SIZES = {
  sm: { padding: '7px 14px', fontSize: '13px', gap: '6px', radius: 'var(--radius-sm)' },
  md: { padding: '10px 20px', fontSize: '14px', gap: '8px', radius: 'var(--radius-md)' },
};

const VARIANTS = {
  primary: {
    background: 'var(--color-primary)',
    color: 'var(--color-primary-foreground)',
    border: '1px solid transparent',
  },
  secondary: {
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    border: '1px solid var(--color-border-strong)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--color-text-muted)',
    border: '1px solid transparent',
  },
  success: {
    background: 'var(--color-success)',
    color: '#fff',
    border: '1px solid transparent',
  },
  danger: {
    background: 'var(--color-danger)',
    color: '#fff',
    border: '1px solid transparent',
  },
  dangerGhost: {
    background: 'var(--color-danger-soft)',
    color: 'var(--color-danger)',
    border: '1px solid transparent',
  },
  // Standalone CTA — "+ New order" style vivid blue pill, kept visually
  // distinct from the neutral outline `secondary` variant above.
  cta: {
    background: 'var(--color-secondary-gradient)',
    color: 'var(--color-secondary-foreground)',
    border: '1px solid rgba(255,255,255,0.25)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3), 0 6px 16px -4px rgba(23,80,224,0.55)',
  },
};

/**
 * Shared button primitive. Icon is a lucide-react component (not an element).
 */
const Button = ({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconSize = 16,
  loading = false,
  disabled = false,
  fullWidth = false,
  children,
  style,
  onClick,
  type = 'button',
  ...rest
}) => {
  const s = SIZES[size] || SIZES.md;
  const v = VARIANTS[variant] || VARIANTS.primary;
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className="at-focusable"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: s.gap,
        padding: s.padding,
        fontSize: s.fontSize,
        borderRadius: s.radius,
        fontWeight: 600,
        fontFamily: 'var(--font-body)',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.6 : 1,
        width: fullWidth ? '100%' : 'auto',
        transition: 'background-color 150ms var(--ease), border-color 150ms var(--ease), transform 100ms var(--ease)',
        ...v,
        ...style,
      }}
      {...rest}
    >
      {loading ? (
        <span
          className="at-spinner"
          style={{
            width: 14, height: 14, borderRadius: '50%',
            border: '2px solid currentColor',
            borderTopColor: 'transparent',
            display: 'inline-block',
          }}
        />
      ) : Icon ? (
        <Icon size={iconSize} strokeWidth={2} />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
