import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'formkit — a typed form library for Next.js',
  description:
    'Schema validation, async field validation, multi-step forms and accessible errors, with no dependencies beyond React.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <footer className="site-footer">
          <p>formkit is a demo library. Every name and address in it is invented.</p>
        </footer>
      </body>
    </html>
  );
}
