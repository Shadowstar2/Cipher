# Cipher

Cipher is a client-side React, Vite, and TypeScript playground for a reversible text transform. It maps symbols through a custom 95-character alphabet, applies a modular sine wave, and packs the values into a keyed Base85 representation. The browser performs all encoding and decoding locally.

## The four stages

1. **Index and hex:** each supported symbol maps to its position in the exact custom alphabet (A–Z, a–z, 0–9, space, punctuation), from 0 to 94. Unsupported characters normalize to a space. Line breaks and literal tildes use reversible printable escapes to pass through the 95-symbol stages. Indices are shown as uppercase, two-digit hexadecimal values (`00`–`5E`).
2. **Binary expansion:** each index is displayed as an eight-bit value. This is a padded representation of the custom index, not the character's ASCII code.
3. **Modular wave:** for character position `i`, compute `y = (x + floor(amp × sin(freq × i))) mod 95`, normalized to 0–94. Decryption subtracts the same offset at the same position.
4. **Keyed Base85:** a seeded Fisher–Yates shuffle creates the key-specific Base85 alphabet. Transformed values are appended as base-95 digits after a leading `1` sentinel, then the integer is represented in the shuffled base-85 alphabet. The sentinel preserves leading zero-valued symbols.

Line breaks are represented with reversible escapes (`~n` for LF, `~r` for CR, and `~~` for a literal tilde) inside the 95-symbol pipeline, then restored during decryption. Use the same secret key, amplitude, and frequency to decrypt. Patristocrat mode removes horizontal whitespace before encoding while preserving line breaks. The transform is an educational encoding scheme, not modern secure encryption; do not use it to protect sensitive data.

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

To build locally, run `npm run build`; Vite writes the deployable site to `dist/`. You can inspect it using `npm run preview`.
