import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sprout Studio — Video Builder',
  description: 'JSON-driven kids educational video builder, powered by Next.js + Remotion.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
