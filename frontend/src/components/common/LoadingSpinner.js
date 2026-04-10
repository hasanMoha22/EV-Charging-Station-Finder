import React from 'react';

const LoadingSpinner = ({ size = 40, fullPage = true, text = '' }) => {
  const spinner = (
    <div style={{ textAlign: 'center' }}>
      <div style={{
        width: size, height: size,
        border: `3px solid #e2e8f0`,
        borderTop: `3px solid #10b981`,
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
        margin: '0 auto',
      }} />
      {text && <p style={{ marginTop: 12, color: '#64748b', fontSize: 14 }}>{text}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div style={{
        minHeight: '60vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
      }}>
        {spinner}
      </div>
    );
  }
  return spinner;
};

export default LoadingSpinner;
