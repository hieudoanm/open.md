import type { FC } from 'react';

const Loading: FC = () => (
  <main className="bg-base-200 text-base-content flex min-h-screen items-center justify-center">
    <div className="flex items-center gap-3">
      <span className="loading loading-spinner loading-md text-primary" />
      <span className="text-base-content/60 text-sm">Loading notes…</span>
    </div>
  </main>
);

export default Loading;
