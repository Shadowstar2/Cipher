const PREFIX = 'cpro1.'
const VERSION = 1
const SALT_BYTES = 16
const IV_BYTES = 12
const TAG_BYTES = 16
const PBKDF2_ITERATIONS = 600_000
const CONTEXT = 'cipher-secure/v1'
const encoder = new TextEncoder()

export type CiphertextInspection = {
  byteLength: number
  entropyBits: number
  samples: number[]
}

function getCrypto(): Crypto {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Secure Mode requires Web Crypto. Open Cipher over HTTPS or localhost in a supported browser.')
  }
  return globalThis.crypto
}

function utf8Exact(value: string): Uint8Array {
  for (const character of value) {
    const code = character.charCodeAt(0)
    if (character.length === 1 && code >= 0xd800 && code <= 0xdfff) {
      throw new Error('The key contains an invalid Unicode character. Remove the incomplete character and try again.')
    }
  }
  return encoder.encode(value)
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!passphrase.length) throw new Error('Enter a key before continuing.')
  const subtle = getCrypto().subtle
  const keyMaterial = await subtle.importKey('raw', utf8Exact(passphrase), 'PBKDF2', false, ['deriveKey'])
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function makeAad(): Uint8Array {
  const context = encoder.encode(CONTEXT)
  const aad = new Uint8Array(context.length + 1)
  aad.set(context)
  aad[context.length] = VERSION
  return aad
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) { result.set(part, offset); offset += part.length }
  return result
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/u, '')
}

function decodeBase64Url(encoded: string): Uint8Array {
  if (!encoded || !/^[A-Za-z0-9_-]+$/u.test(encoded)) throw new Error('The Secure Mode payload is not valid Base64url.')
  try {
    const base64 = encoded.replace(/-/gu, '+').replace(/_/gu, '/')
    const padded = base64 + '='.repeat((4 - base64.length % 4) % 4)
    const binary = atob(padded)
    return Uint8Array.from(binary, character => character.charCodeAt(0))
  } catch {
    throw new Error('The Secure Mode payload is not valid Base64url.')
  }
}

function unpackPayload(payload: string): Uint8Array {
  if (!payload.startsWith(PREFIX)) throw new Error('This is not a Secure Mode payload. It must start with cpro1.')
  const bytes = decodeBase64Url(payload.slice(PREFIX.length))
  const minimumLength = 1 + SALT_BYTES + IV_BYTES + TAG_BYTES
  if (bytes.length < minimumLength) throw new Error('The Secure Mode payload is incomplete or truncated.')
  if (bytes[0] !== VERSION) throw new Error(`Unsupported Secure Mode payload version: ${bytes[0]}.`)
  return bytes
}

export async function encryptSecure(plaintext: string, passphrase: string): Promise<string> {
  const webCrypto = getCrypto()
  const salt = webCrypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = webCrypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await deriveAesKey(passphrase, salt)
  const ciphertext = new Uint8Array(await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: makeAad(), tagLength: 128 },
    key,
    encoder.encode(plaintext),
  ))
  const envelope = concatBytes(new Uint8Array([VERSION]), salt, iv, ciphertext)
  return PREFIX + encodeBase64Url(envelope)
}

export async function decryptSecure(payload: string, passphrase: string): Promise<string> {
  const webCrypto = getCrypto()
  const envelope = unpackPayload(payload)
  const saltStart = 1
  const ivStart = saltStart + SALT_BYTES
  const ciphertextStart = ivStart + IV_BYTES
  const salt = envelope.slice(saltStart, ivStart)
  const iv = envelope.slice(ivStart, ciphertextStart)
  const ciphertext = envelope.slice(ciphertextStart)
  const key = await deriveAesKey(passphrase, salt)
  try {
    const plaintext = await webCrypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: makeAad(), tagLength: 128 },
      key,
      ciphertext,
    )
    return new TextDecoder('utf-8', { fatal: true }).decode(plaintext)
  } catch {
    throw new Error('Wrong key or modified ciphertext — decryption failed.')
  }
}

/** Inspect only the already-encrypted bytes. This helper does not affect encryption or decryption. */
export function inspectCiphertext(payload: string): CiphertextInspection {
  const envelope = unpackPayload(payload)
  const encrypted = envelope.slice(1 + SALT_BYTES + IV_BYTES)
  const frequencies = new Uint32Array(256)
  for (const byte of encrypted) frequencies[byte]++
  let entropyBits = 0
  for (const count of frequencies) {
    if (!count) continue
    const probability = count / encrypted.length
    entropyBits -= probability * Math.log2(probability)
  }
  return { byteLength: encrypted.length, entropyBits, samples: Array.from(encrypted.slice(0, 256)) }
}

export function secureCryptoAvailable(): boolean {
  return typeof globalThis.crypto !== 'undefined' && !!globalThis.crypto.subtle
}

export function generateSecureKey(): string {
  const bytes = getCrypto().getRandomValues(new Uint8Array(32))
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
