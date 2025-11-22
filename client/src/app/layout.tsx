import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Job Import Admin',
  description: 'Import history dashboard',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-50">
        <main className="max-w-5xl mx-auto p-4">{children}</main>
      </body>
    </html>
  );
}
