import type { Argon2Request, Argon2Response } from './argon2Worker'

const PREFIX_V1 = 'cpro1.'
const VERSION_V1 = 1
const PBKDF2_ITERATIONS = 600_000
const CONTEXT_V1 = 'cipher-secure/v1'

const PREFIX_V2 = 'cpro2.'
const VERSION_V2 = 2
const KDF_ARGON2ID = 1
const CONTEXT_V2 = 'cipher-secure/v2'

const SALT_BYTES = 16
const IV_BYTES = 12
const TAG_BYTES = 16
const KEY_BYTES = 32
const V2_HEADER_BYTES = 1 + 1 + 4 + 4 + 1 + SALT_BYTES + IV_BYTES

const ARGON2_MEMORY_KIB = 65_536
const ARGON2_ITERATIONS = 2
const ARGON2_PARALLELISM = 1

const MIN_ARGON2_MEMORY_KIB = 8 * 1024
const MAX_ARGON2_MEMORY_KIB = 256 * 1024
const MIN_ARGON2_ITERATIONS = 1
const MAX_ARGON2_ITERATIONS = 16
const MIN_ARGON2_PARALLELISM = 1
const MAX_ARGON2_PARALLELISM = 8

const encoder = new TextEncoder()

type Argon2Params = {
  memorySize: number
  iterations: number
  parallelism: number
}

type PendingArgon2Request = {
  resolve: (key: Uint8Array) => void
  reject: (error: Error) => void
}

let argon2Worker: Worker | null = null
let nextWorkerRequestId = 1
const pendingRequests = new Map<number, PendingArgon2Request>()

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

function resetArgon2Worker(error: Error): void {
  if (argon2Worker) {
    argon2Worker.terminate()
    argon2Worker = null
  }
  for (const pending of pendingRequests.values()) {
    pending.reject(error)
  }
  pendingRequests.clear()
}

function getArgon2Worker(): Worker {
  if (argon2Worker) return argon2Worker
  const worker = new Worker(new URL('./argon2Worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (event: MessageEvent<Argon2Response>) => {
    const response = event.data
    const pending = pendingRequests.get(response.id)
    if (!pending) return
    pendingRequests.delete(response.id)
    if (response.ok) {
      pending.resolve(response.key)
    } else {
      pending.reject(new Error(response.error))
    }
  }
  worker.onerror = () => {
    resetArgon2Worker(new Error('Argon2id worker failed unexpectedly. Please try again.'))
  }
  worker.onmessageerror = () => {
    resetArgon2Worker(new Error('Argon2id worker returned unreadable data. Please try again.'))
  }
  argon2Worker = worker
  return worker
}

async function deriveArgon2idBytes(passwordBytes: Uint8Array, salt: Uint8Array, params: Argon2Params): Promise<Uint8Array> {
  if (typeof Worker === 'undefined') {
    const { argon2id } = await import('hash-wasm')
    return argon2id({
      password: passwordBytes,
      salt,
      memorySize: params.memorySize,
      iterations: params.iterations,
      parallelism: params.parallelism,
      hashLength: KEY_BYTES,
      outputType: 'binary',
    })
  }
  const worker = getArgon2Worker()
  const id = nextWorkerRequestId++
  const passwordCopy = passwordBytes.slice()
  const saltCopy = salt.slice()
  const request: Argon2Request = {
    id,
    password: passwordCopy,
    salt: saltCopy,
    memorySize: params.memorySize,
    iterations: params.iterations,
    parallelism: params.parallelism,
    hashLength: KEY_BYTES,
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject })
    try {
      worker.postMessage(request, [passwordCopy.buffer, saltCopy.buffer])
    } catch (cause) {
      passwordCopy.fill(0)
      pendingRequests.delete(id)
      reject(cause instanceof Error ? cause : new Error('Failed to start Argon2id key derivation.'))
    }
  })
}

async function deriveV2AesKey(passphrase: string, salt: Uint8Array, params: Argon2Params): Promise<CryptoKey> {
  if (!passphrase.length) throw new Error('Enter a key before continuing.')
  const subtle = getCrypto().subtle
  const passwordBytes = utf8Exact(passphrase)
  let keyBytes: Uint8Array | null = null
  try {
    keyBytes = await deriveArgon2idBytes(passwordBytes, salt, params)
    return await subtle.importKey('raw', keyBytes, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  } finally {
    passwordBytes.fill(0)
    if (keyBytes) keyBytes.fill(0)
  }
}

async function deriveV1AesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  if (!passphrase.length) throw new Error('Enter a key before continuing.')
  const subtle = getCrypto().subtle
  const passwordBytes = utf8Exact(passphrase)
  try {
    const keyMaterial = await subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveKey'])
    return await subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
  } finally {
    passwordBytes.fill(0)
  }
}

function makeV1Aad(): Uint8Array {
  const context = encoder.encode(CONTEXT_V1)
  const aad = new Uint8Array(context.length + 1)
  aad.set(context)
  aad[context.length] = VERSION_V1
  return aad
}

function makeV2Aad(header: Uint8Array): Uint8Array {
  return concatBytes(encoder.encode(CONTEXT_V2), header)
}

function buildV2Header(params: Argon2Params, salt: Uint8Array, iv: Uint8Array): Uint8Array {
  const header = new Uint8Array(V2_HEADER_BYTES)
  const view = new DataView(header.buffer)
  header[0] = VERSION_V2
  header[1] = KDF_ARGON2ID
  view.setUint32(2, params.memorySize, false)
  view.setUint32(6, params.iterations, false)
  header[10] = params.parallelism
  header.set(salt, 11)
  header.set(iv, 11 + SALT_BYTES)
  return header
}

function validateArgon2Params(params: Argon2Params): void {
  if (params.parallelism < MIN_ARGON2_PARALLELISM || params.parallelism > MAX_ARGON2_PARALLELISM) {
    throw new Error(`Unsupported Argon2id parallelism parameter: ${params.parallelism}.`)
  }
  if (params.iterations < MIN_ARGON2_ITERATIONS || params.iterations > MAX_ARGON2_ITERATIONS) {
    throw new Error(`Unsupported Argon2id iteration parameter: ${params.iterations}.`)
  }
  if (params.memorySize < MIN_ARGON2_MEMORY_KIB || params.memorySize > MAX_ARGON2_MEMORY_KIB) {
    throw new Error(`Unsupported Argon2id memory parameter: ${params.memorySize} KiB.`)
  }
  if (params.memorySize < 8 * params.parallelism) {
    throw new Error('Invalid Argon2id parameters in Secure Mode payload.')
  }
}

function unpackV1Payload(payload: string): Uint8Array {
  const bytes = decodeBase64Url(payload.slice(PREFIX_V1.length))
  const minimumLength = 1 + SALT_BYTES + IV_BYTES + TAG_BYTES
  if (bytes.length < minimumLength) throw new Error('The Secure Mode payload is incomplete or truncated.')
  if (bytes[0] !== VERSION_V1) throw new Error(`Unsupported Secure Mode payload version: ${bytes[0]}.`)
  return bytes
}

function unpackV2Payload(payload: string): {
  header: Uint8Array
  params: Argon2Params
  salt: Uint8Array
  iv: Uint8Array
  ciphertext: Uint8Array
} {
  const bytes = decodeBase64Url(payload.slice(PREFIX_V2.length))
  const minimumLength = V2_HEADER_BYTES + TAG_BYTES
  if (bytes.length < minimumLength) throw new Error('The Secure Mode payload is incomplete or truncated.')
  if (bytes[0] !== VERSION_V2) throw new Error(`Unsupported Secure Mode payload version: ${bytes[0]}.`)
  if (bytes[1] !== KDF_ARGON2ID) throw new Error(`Unsupported Secure Mode KDF identifier: ${bytes[1]}.`)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const params: Argon2Params = {
    memorySize: view.getUint32(2, false),
    iterations: view.getUint32(6, false),
    parallelism: bytes[10],
  }
  validateArgon2Params(params)
  const header = bytes.slice(0, V2_HEADER_BYTES)
  const salt = bytes.slice(11, 11 + SALT_BYTES)
  const iv = bytes.slice(11 + SALT_BYTES, V2_HEADER_BYTES)
  const ciphertext = bytes.slice(V2_HEADER_BYTES)
  return { header, params, salt, iv, ciphertext }
}

export function isSecurePayload(payload: string): boolean {
  return payload.startsWith(PREFIX_V2) || payload.startsWith(PREFIX_V1)
}

export async function encryptSecure(plaintext: string, passphrase: string): Promise<string> {
  const webCrypto = getCrypto()
  if (!passphrase.length) throw new Error('Enter a key before continuing.')
  const params: Argon2Params = {
    memorySize: ARGON2_MEMORY_KIB,
    iterations: ARGON2_ITERATIONS,
    parallelism: ARGON2_PARALLELISM,
  }
  const salt = webCrypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = webCrypto.getRandomValues(new Uint8Array(IV_BYTES))
  const header = buildV2Header(params, salt, iv)
  const key = await deriveV2AesKey(passphrase, salt, params)
  const ciphertext = new Uint8Array(await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: makeV2Aad(header), tagLength: 128 },
    key,
    encoder.encode(plaintext),
  ))
  return PREFIX_V2 + encodeBase64Url(concatBytes(header, ciphertext))
}

export async function decryptSecure(payload: string, passphrase: string): Promise<string> {
  const webCrypto = getCrypto()
  if (payload.startsWith(PREFIX_V2)) {
    const { header, params, salt, iv, ciphertext } = unpackV2Payload(payload)
    const key = await deriveV2AesKey(passphrase, salt, params)
    try {
      const plaintext = await webCrypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: makeV2Aad(header), tagLength: 128 },
        key,
        ciphertext,
      )
      return new TextDecoder('utf-8', { fatal: true }).decode(plaintext)
    } catch {
      throw new Error('Wrong key or modified ciphertext — decryption failed.')
    }
  }
  if (payload.startsWith(PREFIX_V1)) {
    const envelope = unpackV1Payload(payload)
    const saltStart = 1
    const ivStart = saltStart + SALT_BYTES
    const ciphertextStart = ivStart + IV_BYTES
    const salt = envelope.slice(saltStart, ivStart)
    const iv = envelope.slice(ivStart, ciphertextStart)
    const ciphertext = envelope.slice(ciphertextStart)
    const key = await deriveV1AesKey(passphrase, salt)
    try {
      const plaintext = await webCrypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: makeV1Aad(), tagLength: 128 },
        key,
        ciphertext,
      )
      return new TextDecoder('utf-8', { fatal: true }).decode(plaintext)
    } catch {
      throw new Error('Wrong key or modified ciphertext — decryption failed.')
    }
  }
  throw new Error('This is not a Secure Mode payload. It must start with cpro2. or cpro1.')
}

/** Inspect only the already-encrypted bytes. This helper does not affect encryption or decryption. */
export function inspectCiphertext(payload: string): CiphertextInspection {
  const encrypted = payload.startsWith(PREFIX_V2)
    ? unpackV2Payload(payload).ciphertext
    : payload.startsWith(PREFIX_V1)
      ? unpackV1Payload(payload).slice(1 + SALT_BYTES + IV_BYTES)
      : (() => { throw new Error('This is not a Secure Mode payload. It must start with cpro2. or cpro1.') })()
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
