import { ArrowRight, ShieldCheck, Waves } from 'lucide-react'
import SiteFooter from './SiteFooter'

export type AppView = 'home' | 'wave-lab' | 'secure'
type Props = { onSelect: (view: AppView) => void }

export default function HomeSelector({ onSelect }: Props) {
  return <main className="min-h-screen px-4 pb-12 pt-7 sm:px-7 lg:px-10">
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-14 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint"><Waves size={21}/></span><span><span className="block font-semibold tracking-tight text-white">Cipher</span><span className="text-[10px] uppercase tracking-[.22em] text-slate-500">CRYPTOGRAPHY PLAYGROUND</span></span></div>
        <nav aria-label="Main navigation" className="flex items-center gap-4 text-xs text-slate-400 sm:gap-6"><a href="/changelog" className="transition hover:text-mint">Changelog</a><a href="/terms" className="transition hover:text-mint">Terms</a></nav>
      </header>

      <section className="mb-9"><div className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.2em] text-mint"><span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_#6ee7c2]"/>Choose a workspace</div><h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">Cipher<span className="text-slate-500">.</span></h1><p className="mt-4 max-w-2xl text-sm leading-6 text-slate-400">Explore a visual encoding pipeline or use browser-native authenticated encryption. Choose a mode to get started.</p></section>

      <div className="grid gap-5 lg:grid-cols-2">
        <button onClick={() => onSelect('wave-lab')} className="group panel flex min-h-[270px] flex-col p-6 text-left transition hover:-translate-y-0.5 hover:border-cyan-400/40 hover:shadow-[0_20px_54px_-36px_rgba(56,189,248,.4)] sm:p-8">
          <div className="mb-7 flex w-full items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300"><Waves size={23}/></span><span className="rounded-full border border-cyan-300/20 bg-cyan-300/5 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-cyan-200">Educational / Visual</span></div>
          <h2 className="text-xl font-semibold text-white">Wave Encryption Lab</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">Original 4-stage visual pipeline: custom 95-char hex, 8-bit binary, modular sine wave, and keyed Base85.</p>
          <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-medium text-cyan-200">Open Wave Lab <ArrowRight size={16} className="transition group-hover:translate-x-1"/></span>
        </button>

        <button onClick={() => onSelect('secure')} className="group panel flex min-h-[270px] flex-col p-6 text-left transition hover:-translate-y-0.5 hover:border-mint/40 hover:shadow-[0_20px_54px_-36px_rgba(110,231,194,.36)] sm:p-8">
          <div className="mb-7 flex w-full items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint"><ShieldCheck size={23}/></span><span className="rounded-full border border-mint/25 bg-mint/5 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-mint">Production-Grade</span></div>
          <h2 className="text-xl font-semibold text-white">Secure Mode <span className="text-slate-500">(AEAD)</span></h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">Real browser cryptography using Web Crypto (PBKDF2-SHA256 + AES-256-GCM) with your own custom key.</p>
          <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-medium text-mint">Open Secure Mode <ArrowRight size={16} className="transition group-hover:translate-x-1"/></span>
        </button>
      </div>

      <p className="mt-10 text-center text-xs leading-5 text-slate-500">Secure Mode uses authenticated encryption in your browser. Your passphrase is never stored or sent to a Cipher server.</p>
      <SiteFooter/>
    </div>
  </main>
}
