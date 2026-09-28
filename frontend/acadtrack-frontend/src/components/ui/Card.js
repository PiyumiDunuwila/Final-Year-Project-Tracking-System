import React from 'react';

const Card = ({ children, style, padding = '20px 24px', as: Tag = 'div', className, ...rest }) => (
  <Tag
    className={className}
    style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: 'var(--shadow-sm)',
      padding,
      ...style,
    }}
    {...rest}
  >
    {children}
  </Tag>
);

export default Card;
