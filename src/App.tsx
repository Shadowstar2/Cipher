import { useMemo, useState } from 'react'
import { Activity, ArrowDown, ArrowLeftRight, Check, Copy, Eye, EyeOff, LockKeyhole, RefreshCw, SlidersHorizontal, UnlockKeyhole, Waves } from 'lucide-react'
import WaveGraph from './components/WaveGraph'
import { decryptPipeline, encryptPipeline, generateSecretKey } from './lib/cipher'

type Mode = 'encrypt' | 'decrypt'
function App() {
  const [mode, setMode] = useState<Mode>('encrypt')
  const [input, setInput] = useState('THE SIGNAL IS IN THE STATIC.')
  const [key, setKey] = useState('cipher-01')
  const [amp, setAmp] = useState(25)
  const [freq, setFreq] = useState(0.8)
  const [patristocrat, setPatristocrat] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState('')
  const result = useMemo(() => encryptPipeline(input, key, amp, freq, patristocrat), [input, key, amp, freq, patristocrat])
  const decrypted = useMemo(() => { if (mode !== 'decrypt') return ''; try { return decryptPipeline(input, key, amp, freq) } catch { return '' } }, [mode, input, key, amp, freq])
  const decryptError = mode === 'decrypt' && input && !decrypted ? 'Unable to decode. Check the key, wave settings, and ciphertext.' : ''
  const output = mode === 'encrypt' ? (input ? result.ciphertext : '') : decrypted
  const copy = async (value: string, name: string) => { try { await navigator.clipboard.writeText(value); setCopied(name); window.setTimeout(() => setCopied(''), 1600) } catch { setCopied('') } }
  const changeMode = (nextMode: Mode) => { if (nextMode !== mode) setInput(''); setMode(nextMode) }
  const swap = () => { setInput(output); setMode(mode === 'encrypt' ? 'decrypt' : 'encrypt') }
  const countBytes = result.binary ? result.binary.split(' ').length : 0
  return <main className="min-h-screen px-4 pb-12 pt-7 sm:px-7 lg:px-10">
    <div className="mx-auto max-w-[1440px]">
      <header className="mb-8 flex items-center justify-between border-b border-slate-800/80 pb-5">
        <a href="#top" className="flex items-center gap-3" aria-label="Cipher home"><span className="grid h-10 w-10 place-items-center rounded-xl border border-mint/25 bg-mint/10 text-mint"><Waves size={21}/></span><span><span className="block font-semibold tracking-tight text-white">Cipher</span><span className="text-[10px] uppercase tracking-[.22em] text-slate-500">WAVE ENCRYPTION LAB</span></span></a>
        <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-[11px] text-slate-400 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-mint shadow-[0_0_8px_#6ee7c2]"/>ALL PROCESSING STAYS IN YOUR BROWSER</div>
      </header>

      <section id="top" className="mb-7 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end"><div><div className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.2em] text-mint"><Activity size={14}/> Cryptographic playground</div><h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Encode a signal.<br className="sm:hidden"/> <span className="text-slate-500">Shape its wave.</span></h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">A four-stage transform that maps text to indices, shifts each value through a modular sine wave, then packs the result into keyed Base85.</p></div>
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/70 p-1"><button onClick={() => changeMode('encrypt')} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition ${mode === 'encrypt' ? 'bg-mint text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'}`}><LockKeyhole size={15}/>Encrypt</button><button onClick={() => changeMode('decrypt')} className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm transition ${mode === 'decrypt' ? 'bg-mint text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'}`}><UnlockKeyhole size={15}/>Decrypt</button></div>
      </section>

      <section className="panel mb-5 p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Message workspace</h2><button onClick={swap} disabled={!output} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs text-slate-300 transition hover:border-mint/40 hover:text-mint disabled:opacity-40"><ArrowLeftRight size={14}/>Swap output to input</button></div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="min-w-0"><div className="mb-3 flex items-center justify-between"><label htmlFor="source" className="text-xs font-semibold uppercase tracking-wider text-slate-300">{mode === 'encrypt' ? 'Plaintext input' : 'Keyed Base85 ciphertext'}</label><span className="font-mono text-[10px] text-slate-500">{[...input].length} CHARS</span></div><textarea id="source" value={input} onChange={e => setInput(e.target.value)} spellCheck={false} className="field min-h-[150px] w-full resize-y font-mono text-sm leading-6" placeholder={mode === 'encrypt' ? 'Type a message to encode…' : 'Paste ciphertext to decode…'}/><p className="mt-2 text-[10px] text-slate-500">{mode === 'encrypt' ? 'Unsupported characters become spaces.' : 'Key and wave settings must match encryption.'}</p></div>
          <div className="min-w-0"><div className="mb-3 flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-wider text-mint">{mode === 'encrypt' ? 'Keyed Base85 output' : 'Plaintext output'}</h3><span className="rounded-md border border-mint/20 bg-mint/5 px-2 py-1 font-mono text-[10px] text-mint/80">{mode === 'encrypt' ? `INPUT ${result.normalizedText.length} → OUTPUT ${output.length} CHARS` : `OUTPUT ${output.length} CHARS`}</span></div><div className="relative"><div aria-live="polite" className="code-box min-h-[150px] whitespace-pre-wrap break-all pr-12 text-sm text-mint">{output || <span className="text-slate-600">{mode === 'encrypt' ? 'Encoded output appears here…' : 'Decoded text appears here…'}</span>}</div><button onClick={() => copy(output, 'output')} disabled={!output} title="Copy output" aria-label={copied === 'output' ? 'Output copied' : 'Copy output'} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-lg border border-mint/20 bg-mint/10 text-mint transition hover:bg-mint/20 disabled:opacity-40">{copied === 'output' ? <Check size={16}/> : <Copy size={16}/>}</button></div>{decryptError && <p role="alert" className="mt-2 text-xs text-rose-300">{decryptError}</p>}<p className="mt-2 flex items-center gap-2 text-[10px] text-slate-500"><ArrowDown size={12}/>{mode === 'encrypt' ? 'Sentinel-protected base-95 packed as keyed Base85.' : 'Recovered via inverse wave and base-95 unpacking.'}</p></div>
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="panel p-5"><div className="mb-5 flex items-center gap-2 text-sm font-semibold text-white"><SlidersHorizontal size={16} className="text-mint"/>Controls</div>
          <label className="mb-2 block text-xs font-medium text-slate-400" htmlFor="secret">Base85 shuffle key</label><div className="flex gap-2"><div className="relative min-w-0 flex-1"><input id="secret" value={key} onChange={e => setKey(e.target.value)} type={showKey ? 'text' : 'password'} autoComplete="off" className="field w-full pl-3 pr-10 font-mono text-xs" placeholder="Enter a key"/><button aria-label={showKey ? 'Hide key' : 'Show key'} onClick={() => setShowKey(!showKey)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">{showKey ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div><button onClick={() => copy(key, 'key')} disabled={!key} title={copied === 'key' ? 'Key copied' : 'Copy key'} aria-label={copied === 'key' ? 'Key copied' : 'Copy key'} className="icon-button disabled:opacity-40">{copied === 'key' ? <Check size={16}/> : <Copy size={16}/>}</button><button onClick={() => setKey(generateSecretKey())} title="Generate random key" aria-label="Generate random key" className="icon-button"><RefreshCw size={16}/></button></div><p className="mt-2 text-[10px] leading-4 text-slate-500">Seeds the Base85 alphabet shuffle. Use the same key and wave settings to decode. This is obfuscation, not secure encryption.</p>
          <div className="my-5 border-t border-slate-800"/><div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white"><Activity size={15} className="text-mint"/>Wave parameters</div>
          <div className="mb-5"><div className="mb-2 flex items-center justify-between"><label htmlFor="amp" className="text-xs text-slate-400">Amplitude</label><span className="value">{amp}<small> / 94</small></span></div><input id="amp" type="range" min="1" max="94" value={amp} onChange={e => setAmp(Number(e.target.value))} className="range"/></div>
          <div><div className="mb-2 flex items-center justify-between"><label htmlFor="freq" className="text-xs text-slate-400">Frequency</label><span className="value">{freq.toFixed(1)}<small> Hz</small></span></div><input id="freq" type="range" min="0.1" max="3" step="0.1" value={freq} onChange={e => setFreq(Number(e.target.value))} className="range"/></div>
          <div className="my-5 border-t border-slate-800"/><label className="flex cursor-pointer items-center justify-between gap-3"><span><span className="block text-xs font-medium text-slate-300">Patristocrat mode</span><span className="text-[10px] text-slate-500">Remove whitespace before encoding</span></span><input type="checkbox" checked={patristocrat} onChange={e => setPatristocrat(e.target.checked)} className="toggle"/></label>
        </aside>

        <div className="min-w-0 space-y-5">
          {mode === 'encrypt' ? <>
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="panel p-5"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"><span className="stage">01</span>Custom hexadecimal</div><button onClick={() => copy(result.hex, 'hex')} aria-label="Copy hexadecimal" className="copy-button">{copied === 'hex' ? <Check size={14}/> : <Copy size={14}/>}<span>{copied === 'hex' ? 'Copied' : 'Copy'}</span></button></div><div className="code-box min-h-[78px]">{result.hex || <span className="text-slate-600">Hex bytes appear here…</span>}</div><p className="mt-3 text-[10px] text-slate-500">95-symbol index → 2-digit hex byte</p></section>
              <section className="panel p-5"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"><span className="stage">02</span>8-bit expansion</div><span className="rounded-md border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-400">{countBytes} BYTES · {countBytes * 8} BITS</span></div><div className="code-box min-h-[78px]">{result.binary || <span className="text-slate-600">Binary stream appears here…</span>}</div><div className="mt-3 flex items-center justify-between text-[10px] text-slate-500"><span>Each symbol padded to 8 bits</span><button onClick={() => copy(result.binary, 'binary')} aria-label="Copy binary" className="copy-button">{copied === 'binary' ? <Check size={14}/> : <Copy size={14}/>}<span>{copied === 'binary' ? 'Copied' : 'Copy'}</span></button></div></section>
            </div>
            <section className="panel p-5"><div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"><span className="stage">03</span>Modular wave transform</div><span className="rounded-md border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-400">{result.points.length} POINTS</span></div><WaveGraph points={result.points}/></section>
            </> : <section className="panel p-5"><div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"><span className="stage">↺</span>Reverse transform</div><p className="text-sm leading-6 text-slate-400">Ciphertext is unpacked from keyed Base85, converted back from base 95, then the sine-wave offset is reversed using the selected amplitude and frequency.</p></section>}
        </div>
      </div>
      <footer className="mt-8 flex flex-col gap-2 border-t border-slate-800/80 pt-5 text-[10px] text-slate-600 sm:flex-row sm:items-center sm:justify-between"><span className="inline-flex items-center gap-1.5"><LockKeyhole size={11}/> Client-side only · No network requests</span><span>95-CHAR INDEX <b className="text-slate-500">·</b> SINE MOD 95 <b className="text-slate-500">·</b> KEYED BASE85</span></footer>
    </div>
  </main>
}

export default App
