# Security Policy

## Reporting a vulnerability

Please report suspected vulnerabilities privately through [GitHub Security Advisories](https://github.com/Shadowstar2/Cipher/security/advisories/new). Include the affected release or commit, the impact you observed, and steps to reproduce it. Do not include real passphrases, plaintext, or other sensitive data in a report.

If GitHub does not offer private reporting for this repository, open a brief public issue asking the maintainers for a private contact method. Do not post exploit details, payloads, or other information that could put users at risk in that issue.

We will review reports as we are able. We cannot promise a response or fix timeline. Please allow time for investigation and a fix before sharing technical details publicly.

## Scope and limitations

Reports about Secure Mode should cover issues that could affect confidentiality or integrity, including key derivation, AES-GCM use, nonce or salt handling, payload parsing, or unintended disclosure of user-entered data.

The Wave Encryption Lab is an educational, reversible encoding and visualization. It is intentionally not secure encryption. Its ability to be decoded or analyzed is not a security vulnerability. Functional bugs in the Wave Lab can be reported through the repository's normal issue tracker.

Cipher has not undergone an independent security audit. Do not send real secrets or sensitive data when reporting an issue.
