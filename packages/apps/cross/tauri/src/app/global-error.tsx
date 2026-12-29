'use client';

import type { FC } from 'react';
import { useEffect } from 'react';
import './globals.css';

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'An unexpected error occurred.';

const GlobalError: FC<{
  error: unknown;
  retry: () => void;
}> = ({ error, retry }) => {
  useEffect(() => {
    console.error('[open-md] global error', error);
  }, [error]);

  return (
    <html lang="en" data-theme="open-md">
      <body className="bg-base-200 text-base-content">
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
          <div className="space-y-2">
            <p className="text-base-content/50 text-sm font-medium tracking-wide uppercase">
              open-md Notes
            </p>
            <h1 className="text-3xl font-semibold">Something went wrong</h1>
            <p className="text-base-content/60 max-w-md">
              {errorMessage(error)}
            </p>
          </div>
          <button type="button" onClick={retry} className="btn btn-primary">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
