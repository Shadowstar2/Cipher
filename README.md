# Cipher

Cipher is a client-side React, Vite, and TypeScript app with two separate modes: an educational Wave Encryption Lab and a Secure Mode that uses the browser's Web Crypto API. Text processing and key derivation happen locally in the browser.

## The four stages

1. **Index and hex:** each supported symbol maps to its position in the exact custom alphabet (A–Z, a–z, 0–9, space, punctuation), from 0 to 94. Unsupported characters normalize to a space. Line breaks, em dashes, and literal tildes use reversible printable escapes to pass through the 95-symbol stages. Indices are shown as uppercase, two-digit hexadecimal values (`00`–`5E`).
2. **Binary expansion:** each index is displayed as an eight-bit value. This is a padded representation of the custom index, not the character's ASCII code.
3. **Modular wave:** for character position `i`, compute `y = (x + floor(amp × sin(freq × i))) mod 95`, normalized to 0–94. Decryption subtracts the same offset at the same position.
4. **Keyed Base85:** a seeded Fisher–Yates shuffle creates the key-specific Base85 alphabet. Transformed values are appended as base-95 digits after a leading `1` sentinel, then the integer is represented in the shuffled base-85 alphabet. The sentinel preserves leading zero-valued symbols.

Line breaks and em dashes are represented with reversible escapes (`~n` for LF, `~r` for CR, `~m` for an em dash, and `~~` for a literal tilde) inside the 95-symbol pipeline, then restored during decryption. Secure Mode accepts em dashes and other Unicode text as UTF-8 directly. Use the same secret key, amplitude, and frequency to decrypt Wave Lab output. Patristocrat mode removes horizontal whitespace before encoding while preserving line breaks. The Wave Lab transform is an educational encoding scheme, not modern secure encryption; do not use it to protect sensitive data.

## Secure Mode

Secure Mode derives a non-exportable 256-bit AES-GCM key from the exact UTF-8 passphrase bytes using Argon2id (64 MiB memory, 2 iterations, parallelism 1, via `hash-wasm` WebAssembly running in a Web Worker) and a fresh 16-byte random salt. Each encryption also uses a fresh 12-byte random nonce and authenticates the `cipher-secure/v2` context plus the full payload header (version, KDF ID, parameters, salt, and nonce) as additional data. The `cpro2.` payload encodes that header and the AES-GCM ciphertext with its authentication tag as Base64url. Legacy `cpro1.` payloads (PBKDF2-HMAC-SHA256, 600,000 iterations) remain decryptable for backward compatibility. A wrong key or altered payload fails authentication.

The optional byte-wave view only inspects the completed encrypted bytes. Keys are kept in component memory and are not sent to an application server or stored for recovery. Use Secure Mode over HTTPS or localhost in a browser that supports Web Crypto.

## Development

```bash
npm install
npm run dev
```

## Cloudflare Pages

Create a Pages project connected to this repository and configure:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `/`

The `public/_redirects` file enables client-side SPA routes. The `public/_headers` file adds basic browser security headers. No server-side runtime or environment variables are required.

The site root (`/`) is the home page. The project history is at `/changelog`, and the adapted terms are at `/terms`.

Security issues can be reported using the process in [SECURITY.md](SECURITY.md).

To build locally, run `npm run build`; Vite writes the deployable site to `dist/`. You can inspect it using `npm run preview`.
