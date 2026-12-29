import Link from 'next/link';
import type { FC } from 'react';

const NotFound: FC = () => (
  <main className="bg-base-200 text-base-content flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
    <div className="space-y-2">
      <p className="text-base-content/50 text-sm font-medium tracking-wide uppercase">
        404
      </p>
      <h1 className="text-3xl font-semibold">Note not found</h1>
      <p className="text-base-content/60 max-w-md">
        This page does not exist in the open-md Notes app.
      </p>
    </div>
    <Link href="/" className="btn btn-primary">
      Back to notes
    </Link>
  </main>
);

export default NotFound;
