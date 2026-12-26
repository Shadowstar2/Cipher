import { argon2id } from 'hash-wasm'

export type Argon2Request = {
  id: number
  password: Uint8Array
  salt: Uint8Array
  memorySize: number
  iterations: number
  parallelism: number
  hashLength: number
}

export type Argon2Response =
  | { id: number; ok: true; key: Uint8Array }
  | { id: number; ok: false; error: string }

type WorkerScope = {
  onmessage: ((event: MessageEvent<Argon2Request>) => void) | null
  postMessage: (message: Argon2Response, transfer?: Transferable[]) => void
}

const workerScope = self as unknown as WorkerScope

workerScope.onmessage = async (event: MessageEvent<Argon2Request>) => {
  const { id, password, salt, memorySize, iterations, parallelism, hashLength } = event.data
  try {
    const derived = await argon2id({
      password,
      salt,
      memorySize,
      iterations,
      parallelism,
      hashLength,
      outputType: 'binary',
    })
    const key = derived.byteOffset === 0 && derived.byteLength === derived.buffer.byteLength
      ? derived
      : derived.slice()
    workerScope.postMessage({ id, ok: true, key }, [key.buffer])
  } catch (cause) {
    const error = cause instanceof Error ? cause.message : 'Argon2id key derivation failed.'
    workerScope.postMessage({ id, ok: false, error })
  } finally {
    password.fill(0)
  }
}
