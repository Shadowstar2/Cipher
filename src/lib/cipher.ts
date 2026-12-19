export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~'
export const BASE85_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~'
export type WavePoint = { index: number; char: string; inputVal: number; transformedVal: number }
export type EncryptResult = { normalizedText: string; hex: string; binary: string; points: WavePoint[]; ciphertext: string }

if (ALPHABET.length !== 95 || BASE85_ALPHABET.length !== 85) throw new Error('Cipher alphabet configuration is invalid.')

function makeKeyedAlphabet(secretKey: string): string {
  let seed = 0x811c9dc5
  for (const byte of new TextEncoder().encode(secretKey)) { seed ^= byte; seed = Math.imul(seed, 0x01000193) >>> 0 }
  const chars = [...BASE85_ALPHABET]
  let state = seed
  const random = () => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  for (let i = chars.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [chars[i], chars[j]] = [chars[j], chars[i]] }
  return chars.join('')
}

function waveOffset(amp: number, freq: number, index: number): number { return Math.floor(amp * Math.sin(freq * index)) }
function validateParameters(amp: number, freq: number) {
  if (!Number.isInteger(amp) || amp < 1 || amp > 94) throw new Error('Amplitude must be an integer from 1 to 94.')
  if (!Number.isFinite(freq) || freq < 0.1 || freq > 3) throw new Error('Frequency must be between 0.1 and 3.0.')
}

export function encryptPipeline(input: string, secretKey: string, amp: number, freq: number, patristocrat = false): EncryptResult {
  validateParameters(amp, freq)
  const source = patristocrat ? input.replace(/[^\S\r\n]+/gu, '') : input
  const normalizedText = [...source].map(char => char === '\n' || char === '\r' || char === '—' ? char : ALPHABET.includes(char) ? char : ' ').join('')
  // Escape line endings, em dashes, and the marker so they remain reversible in the printable alphabet.
  const encodedText = [...normalizedText].map(char => char === '\n' ? '~n' : char === '\r' ? '~r' : char === '—' ? '~m' : char === '~' ? '~~' : char).join('')
  const values = [...encodedText].map(char => ALPHABET.indexOf(char))
  const hex = values.map(value => value.toString(16).toUpperCase().padStart(2, '0')).join(' ')
  const binary = values.map(value => value.toString(2).padStart(8, '0')).join(' ')
  const points = values.map((x, index) => ({ index, char: encodedText[index], inputVal: x, transformedVal: ((x + waveOffset(amp, freq, index)) % 95 + 95) % 95 }))
  let packed = 1n
  for (const { transformedVal } of points) packed = packed * 95n + BigInt(transformedVal)
  const alphabet = makeKeyedAlphabet(secretKey)
  let ciphertext = ''
  while (packed > 0n) { const digit = Number(packed % 85n); ciphertext = alphabet[digit] + ciphertext; packed /= 85n }
  return { normalizedText, hex, binary, points, ciphertext }
}

export function decryptPipeline(ciphertext: string, secretKey: string, amp: number, freq: number): string {
  validateParameters(amp, freq)
  if (!ciphertext) return ''
  const alphabet = makeKeyedAlphabet(secretKey)
  const indices = new Map<string, number>([...alphabet].map((char, index): [string, number] => [char, index]))
  let packed = 0n
  for (const char of ciphertext) {
    const digit = indices.get(char)
    if (digit === undefined) throw new Error(`Ciphertext contains an invalid character: “${char}”.`)
    packed = packed * 85n + BigInt(digit)
  }
  if (packed < 1n) throw new Error('Ciphertext is corrupted or missing its sentinel.')
  const reversed: number[] = []
  while (packed > 1n) { reversed.push(Number(packed % 95n)); packed /= 95n }
  const transformed = reversed.reverse()
  const values = transformed.map((value, index) => ((value - waveOffset(amp, freq, index)) % 95 + 95) % 95)
  const encodedText = values.map(value => ALPHABET[value]).join('')
  let plaintext = ''
  for (let i = 0; i < encodedText.length; i++) {
    const char = encodedText[i]
    if (char !== '~') { plaintext += char; continue }
    const escape = encodedText[++i]
    if (escape === 'n') plaintext += '\n'
    else if (escape === 'r') plaintext += '\r'
    else if (escape === 'm') plaintext += '—'
    else if (escape === '~') plaintext += '~'
    else throw new Error('Ciphertext contains an invalid line-break escape.')
  }
  return plaintext
}

export function generateSecretKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
