import React from 'react';
import GroupComponent from "../components/GroupComponent";

const Admin1 = () => {
  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      background: 'radial-gradient(1100px 520px at 15% -10%, #124a70 0%, transparent 60%), linear-gradient(165deg, #0B3B5C 0%, #082B44 60%, #061F32 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      boxSizing: 'border-box'
    }}>
      <GroupComponent />
    </div>
  );
};

export default Admin1;
