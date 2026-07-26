'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error('KhmerType fatal error:', error);
  }, [error]);

  // global-error replaces the root layout, so it must render its own
  // <html>/<body> and cannot rely on the app stylesheets.
  return (
    <html lang="km">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#151518', color: '#ececef' }}>
        <div style={{ maxWidth: '28rem', margin: '20vh auto', textAlign: 'center', padding: '1rem' }}>
          <h1 style={{ fontSize: '1.2rem', marginBottom: '0.75rem' }}>KhmerType hit a fatal error</h1>
          <p style={{ marginBottom: '1.25rem', opacity: 0.8 }}>
            Your results and settings are stored locally and are safe.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{
              padding: '0.5rem 1.25rem',
              borderRadius: '8px',
              border: '1px solid #3a3a43',
              background: '#e2b714',
              color: '#151518',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
