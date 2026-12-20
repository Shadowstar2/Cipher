export default function SiteFooter() {
  return <footer className="mt-10 border-t border-slate-800/80 pt-5 text-center text-xs text-slate-500">
    <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
      <span>© 2026 Shadow Software</span><span aria-hidden="true">·</span>
      <a href="/terms" className="text-slate-300 transition hover:text-mint">Terms of Service</a><span aria-hidden="true">·</span>
      <a href="/changelog" className="text-slate-300 transition hover:text-mint">Changelog</a><span aria-hidden="true">·</span>
      <a href="https://github.com/shadowstar2/cipher" target="_blank" rel="noreferrer" className="text-slate-300 transition hover:text-mint">GitHub</a>
    </nav>
  </footer>
}
