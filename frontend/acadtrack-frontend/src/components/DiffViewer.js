import React from 'react';

// Renders diffWords()-style chunks: [{ value, added, removed }]
const DiffViewer = ({ chunks }) => {
  if (!chunks || chunks.length === 0) {
    return <div style={{ fontSize: '13px', color: '#636363' }}>No differences to show.</div>;
  }

  return (
    <div style={{
      fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap',
      background: '#fafafa', border: '1px solid #e0e0e0', borderRadius: '8px',
      padding: '14px', maxHeight: '320px', overflowY: 'auto'
    }}>
      {chunks.map((part, i) => (
        <span
          key={i}
          style={{
            background: part.added ? '#d4f7dc' : part.removed ? '#ffd9d9' : 'transparent',
            color: part.added ? '#276749' : part.removed ? '#9b2c2c' : '#0b0f19',
            textDecoration: part.removed ? 'line-through' : 'none'
          }}
        >
          {part.value}
        </span>
      ))}
    </div>
  );
};

export default DiffViewer;
