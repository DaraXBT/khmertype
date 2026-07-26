'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error('KhmerType page error:', error);
  }, [error]);

  return (
    <div className="error-fallback" role="alert">
      <p>Something went wrong. Your results and settings are safe.</p>
      <button type="button" className="btn-primary" onClick={() => unstable_retry()}>
        Try again
      </button>
    </div>
  );
}
