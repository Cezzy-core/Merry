import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Merry Match home">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <span>Merry Match</span>
      </Link>
      <span className="header-note">a little more magic, from afar</span>
    </header>
  );
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="page-shell">{children}</main>
      <footer className="site-footer">Made with a little holiday magic <span aria-hidden="true">♥</span></footer>
    </>
  );
}
