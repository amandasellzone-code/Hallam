import { useEffect } from 'react';

export default function ShowcaseLandingPage() {
  useEffect(() => {
    document.title = 'Creative Agency | Hallam Agency';
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', margin: 0, padding: 0, overflow: 'hidden', position: 'fixed', top: 0, left: 0, zIndex: 9999 }}>
      <iframe
        src="/landing.html"
        title="Hallam Creative Agency"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        }}
      />
    </div>
  );
}
