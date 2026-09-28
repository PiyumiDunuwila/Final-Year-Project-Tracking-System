import React from 'react';

/**
 * Always a solid gradient circle with a white initial — deliberately not a
 * soft/tinted variant. A pastel-on-pastel avatar reads fine in a light theme
 * but disappears against a dark card (too little contrast between the tint
 * and the surface it sits on), so one solid treatment is used everywhere.
 * `translucent` is the one exception, for sitting directly on the header bar.
 */
const Avatar = ({ name, size = 40, translucent = false }) => {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const background = translucent ? 'rgba(255,255,255,0.2)' : 'var(--color-secondary-gradient)';
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.42,
        fontWeight: 700,
        fontFamily: 'var(--font-heading)',
        flexShrink: 0,
      }}
    >
      {initial}
    </div>
  );
};

export default Avatar;
