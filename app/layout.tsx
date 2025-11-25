import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Flex Living Ops Dashboard',
  description: 'Internal toolkit for reviewing Hostaway data and property insights.'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
