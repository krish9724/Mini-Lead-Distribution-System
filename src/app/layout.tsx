import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Prowider | Mini Lead Distribution System',
  description: 'A reliable and fair lead distribution engine with real-time updates and concurrency control.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <header className="header">
          <div className="nav-container">
            <Link href="/" className="logo">
              Prowider <span className="logo-dot"></span>
            </Link>
            <nav className="nav-links">
              <Link href="/" className="nav-link">
                Home
              </Link>
              <Link href="/request-service" className="nav-link">
                Request Service
              </Link>
              <Link href="/dashboard" className="nav-link">
                Dashboard
              </Link>
              <Link href="/test-tools" className="nav-link">
                Test Tools
              </Link>
            </nav>
          </div>
        </header>

        <main className="main-content">
          {children}
        </main>

        <footer className="footer">
          <p>© {new Date().getFullYear()} Prowider. Engineering Assignment by Krish Gupta.</p>
        </footer>
      </body>
    </html>
  );
}
