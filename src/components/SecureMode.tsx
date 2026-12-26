import { useMemo, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowLeftRight, Check, Copy, Eye, EyeOff, KeyRound, LockKeyhole, RefreshCw, ShieldAlert, ShieldCheck, UnlockKeyhole } from 'lucide-react'
import { decryptSecure, encryptSecure, generateSecureKey, inspectCiphertext, isSecurePayload, secureCryptoAvailable } from '../lib/secureCipher'
import SiteFooter from './SiteFooter'

type Mode = 'encrypt' | 'decrypt'
type Props = { onBack: () => void }

export default function SecureMode({ onBack }: Props) {
  const [mode, setMode] = useState<Mode>('encrypt')
  const [input, setInput] = useState('')
  const [key, setKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [output, setOutput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [keyCopied, setKeyCopied] = useState(false)
  const supported = secureCryptoAvailable()
  const inspection = useMemo(() => isSecurePayload(output) ? inspectCiphertext(output) : null, [output])
  const shortKey = key.length > 0 && [...key].length < 12

  const selectMode = (nextMode: Mode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    setInput('')
    setOutput('')
    setError('')
  }
  const swap = () => {
    if (!output) return
    setInput(output)
    setOutput('')
    setError('')
    setMode(mode === 'encrypt' ? 'decrypt' : 'encrypt')
  }
  const run = async () => {
    setError('')
    setOutput('')
    if (!supported) { setError('Web Crypto is unavailable. Open Cipher over HTTPS or localhost in a supported browser.'); return }
    if (!key.length) { setError('Enter a key or generate a random key to continue.'); return }
    if (mode === 'decrypt' && !input.length) { setError('Paste a Secure Mode payload to decrypt.'); return }
    setBusy(true)
    try {
      const value = mode === 'encrypt' ? await encryptSecure(input, key) : await decryptSecure(input, key)
      setOutput(value)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Secure Mode could not complete this operation.')
    } finally {
      setBusy(false)
    }
  }
  const copyOutput = async () => {
    if (!output) return
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1600) }
    catch { setError('Clipboard access was blocked by this browser. Select and copy the output manually.') }
  }
  const copyKey = async () => {
    if (!key) return
    try { await navigator.clipboard.writeText(key); setKeyCopied(true); window.setTimeout(() => setKeyCopied(false), 1600) }
    catch { setError('Clipboard access was blocked by this browser. Reveal and select the key to copy it manually.') }
  }
  const makeKey = () => {
    try { setKey(generateSecureKey()); setKeyCopied(false); setError('') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'A secure random key could not be generated.') }
  }
  const wavePoints = inspection?.samples.map((value, index) => {
    const x = inspection.samples.length <= 1 ? 0 : index / (inspection.samples.length - 1) * 1000
    const y = 112 - value / 255 * 96
    return `${x},${y}`
  }).join(' ') ?? ''

  return <main className="min-h-screen px-4 pb-12 pt-7 sm:px-7 lg:px-10">
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <a href="/" className="flex items-center gap-3" aria-label="Cipher home"><span className="grid h-10 w-10 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint"><ShieldCheck size={21}/></span><span><span className="block font-semibold tracking-tight text-white">Cipher <span className="text-mint">Secure</span></span><span className="text-[10px] uppercase tracking-[.22em] text-slate-500">AUTHENTICATED ENCRYPTION</span></span></a>
        <button onClick={onBack} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 transition hover:border-mint/40 hover:text-mint"><ArrowLeft size={14}/>Back to Cipher Home</button>
      </header>

      <section className="mb-6 flex flex-wrap items-end justify-between gap-5"><div><div className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.2em] text-mint"><ShieldCheck size={14}/> Secure Mode · AES-GCM</div><h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Authenticated encryption<span className="text-slate-500">.</span></h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">Encrypt in your browser with AES-256-GCM and a key derived from your passphrase using Argon2id.</p></div>
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/70 p-1"><button onClick={() => selectMode('encrypt')} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition ${mode === 'encrypt' ? 'bg-mint font-semibold text-slate-950' : 'text-slate-400 hover:text-white'}`}><LockKeyhole size={15}/>Encrypt</button><button onClick={() => selectMode('decrypt')} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition ${mode === 'decrypt' ? 'bg-mint font-semibold text-slate-950' : 'text-slate-400 hover:text-white'}`}><UnlockKeyhole size={15}/>Decrypt</button></div>
      </section>

      {!supported && <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm leading-6 text-amber-100"><ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-300"/><p><strong>Web Crypto is unavailable.</strong> Secure Mode needs a supported browser on HTTPS or localhost. You can still use the Wave Encryption Lab.</p></div>}

      <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="panel p-5">
          <h2 className="mb-5 flex items-center gap-2 text-sm font-semibold text-white"><KeyRound size={16} className="text-mint"/>Custom key</h2>
          <label htmlFor="secure-key" className="mb-2 block text-xs font-medium text-slate-400">Passphrase</label>
          <div className="flex gap-2"><div className="relative min-w-0 flex-1"><input id="secure-key" value={key} onChange={event => { setKey(event.target.value); setKeyCopied(false); setOutput(''); setError('') }} type={showKey ? 'text' : 'password'} autoComplete="off" className="field secret-field w-full pl-3 pr-12 font-mono text-xs" placeholder="Enter your own key"/><button aria-label={showKey ? 'Hide passphrase' : 'Show passphrase'} onClick={() => setShowKey(!showKey)} className="absolute right-2 top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md border border-slate-700 bg-slate-950 text-slate-300 shadow-sm transition hover:border-mint/40 hover:text-mint">{showKey ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div><button onClick={copyKey} disabled={!key} title={keyCopied ? 'Key copied' : 'Copy key'} aria-label={keyCopied ? 'Key copied' : 'Copy key'} className="icon-button disabled:opacity-40">{keyCopied ? <Check size={16}/> : <Copy size={16}/>}</button><button onClick={makeKey} disabled={!supported} title="Generate 32-byte random key" aria-label="Generate random key" className="icon-button disabled:opacity-40"><RefreshCw size={16}/></button></div>
          {shortKey && <p className="mt-2 text-xs text-amber-200/90">This passphrase is short and may be easier to guess. A longer phrase or generated key is stronger.</p>}
          <p className="mt-2 text-[10px] leading-4 text-slate-500">Keys are never stored or recoverable. You are responsible for choosing and safeguarding your key.</p>
          <div className="my-5 border-t border-slate-800"/><p className="text-[10px] leading-5 text-slate-500">Your exact passphrase text is converted to UTF-8 bytes for key derivation. It is not trimmed or normalized.</p>
        </aside>

        <section className="panel min-w-0 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Secure message</h2><button onClick={swap} disabled={!output || busy} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs text-slate-300 transition hover:border-mint/40 hover:text-mint disabled:opacity-40"><ArrowLeftRight size={14}/>Swap output to input</button></div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="min-w-0"><div className="mb-3 flex items-center justify-between"><label htmlFor="secure-source" className="text-xs font-semibold uppercase tracking-wider text-slate-300">{mode === 'encrypt' ? 'Plaintext' : 'Secure payload'}</label><span className="font-mono text-[10px] text-slate-500">{new TextEncoder().encode(input).length} BYTES</span></div><textarea id="secure-source" value={input} onChange={event => { setInput(event.target.value); setOutput(''); setError('') }} spellCheck={false} className="field min-h-[180px] w-full resize-y font-mono text-sm leading-6" placeholder={mode === 'encrypt' ? 'Type or paste text to encrypt…' : 'Paste a cpro2. or cpro1. payload to decrypt…'}/></div>
            <div className="min-w-0"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-semibold uppercase tracking-wider text-mint">Output</h3><div className="flex items-center gap-3"><span className="rounded-md border border-mint/20 bg-mint/5 px-2 py-1 font-mono text-[10px] text-mint/80">{busy ? 'WORKING' : !output ? 'READY' : mode === 'encrypt' ? 'ENCRYPTED' : 'DECRYPTED'}{output ? ` · ${output.length} CHARS` : ''}</span><button onClick={copyOutput} disabled={!output || busy} title="Copy output" aria-label={copied ? 'Output copied' : 'Copy output'} className="copy-button disabled:opacity-40">{copied ? <Check size={14}/> : <Copy size={14}/>}<span>{copied ? 'Copied' : 'Copy'}</span></button></div></div><div aria-live="polite" className="code-box min-h-[180px] whitespace-pre-wrap break-all text-sm text-mint">{output || <span className="text-slate-600">{mode === 'encrypt' ? 'Encrypted output appears here…' : 'Decrypted text appears here…'}</span>}</div></div>
          </div>

          {error && <p role="alert" className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs leading-5 text-rose-200">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-[10px] text-slate-500"><ArrowDown size={12}/>Fresh random salt and nonce for every encryption.</p><button onClick={run} disabled={!supported || busy || !key} className="inline-flex items-center justify-center gap-2 rounded-lg bg-mint px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40">{busy ? <RefreshCw size={15} className="animate-spin"/> : mode === 'encrypt' ? <LockKeyhole size={15}/> : <UnlockKeyhole size={15}/>} {busy ? 'Working…' : mode === 'encrypt' ? 'Encrypt message' : 'Decrypt payload'}</button></div>

          {inspection && mode === 'encrypt' && <details className="mt-5 border-t border-slate-800 pt-4"><summary className="cursor-pointer text-xs font-medium text-slate-300 marker:text-mint hover:text-mint">Ciphertext Byte Wave</summary><div className="mt-4"><div className="mb-2 flex flex-wrap justify-between gap-2 font-mono text-[10px] text-slate-500"><span>{inspection.byteLength} ENCRYPTED BYTES · {inspection.samples.length} SAMPLES</span><span>SHANNON ENTROPY {inspection.entropyBits.toFixed(2)} BITS/BYTE</span></div><div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/70 p-2"><svg viewBox="0 0 1000 120" role="img" aria-label="Visual waveform of encrypted ciphertext byte values" className="h-36 min-w-[500px] w-full"><line x1="0" x2="1000" y1="64" y2="64" stroke="#263244" strokeDasharray="4 6"/><polyline points={wavePoints} fill="none" stroke="#6ee7c2" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/></svg></div><p className="mt-2 text-[10px] leading-4 text-slate-500">Visualization only. These samples are read from the finished encrypted payload and do not affect cryptography.</p></div></details>}
        </section>
      </div>
      <p className="mt-8 text-[10px] leading-5 text-slate-600">Processed locally with Web Crypto. No account or server-side key storage.</p>
      <SiteFooter/>
    </div>
  </main>
}
