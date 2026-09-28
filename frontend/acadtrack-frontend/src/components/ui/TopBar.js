import React from 'react';

/**
 * The header bar at the top of every dashboard page — navy in light mode,
 * near-black in dark mode (kept apart from --color-primary so the header
 * doesn't turn bright blue in dark mode; blue stays reserved for accents).
 * `right` is an optional node (buttons, avatar) rendered on the right edge.
 */
const TopBar = ({ title, subtitle, right }) => (
  <div
    style={{
      background: 'var(--color-header-bg)',
      minHeight: '84px',
      display: 'flex',
      alignItems: 'center',
      padding: '18px 32px',
      justifyContent: 'space-between',
      gap: '16px',
      flexWrap: 'wrap',
    }}
  >
    <div>
      <div style={{ fontSize: '21px', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-heading)', letterSpacing: '-0.01em' }}>
        {title}
      </div>
      {subtitle && (
        <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.68)', marginTop: '3px' }}>
          {subtitle}
        </div>
      )}
    </div>
    {right && <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>{right}</div>}
  </div>
);

export default TopBar;
