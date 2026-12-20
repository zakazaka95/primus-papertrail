# Papertrail

[Open Papertrail](https://zakazaka95.github.io/primus-papertrail/) · [Read the one-page brief](./Papertrail-Builder.pdf) · [Tests](./test.mjs)

A signature can be genuine and still come from a development environment. Papertrail separates signer, source and freshness in a local check for a single Primus EVM attestation.

## Try it

Both **Full example** and **Partial example** should show a development signer. Change the expected origin to `https://example.org` to see a source mismatch independently of the signature result. Choose **Clear attestation** to remove the current receipt. The export retains only the mode, policy age limit and verdicts.

## Check a local file

Supply the signed public object with a single request, one EVM signature, and the SDK's exact `reponseResolve` spelling. Use a public attestation only. The browser accepts up to 1 MB. Never select files containing private inputs. Keep signed strings exactly as issued. The origin includes scheme, hostname and port. Enter an HTTPS origin without a path. Age is measured against the device clock, in milliseconds, with an inclusive maximum. Future timestamps are held.

[receipt.mjs](./receipt.mjs) uses ethers to encode the SDK's EVM field layout and recover the signing address. The signer list is pinned to the production and development addresses in Primus zkTLS SDK 0.3.16. No signing keys, wallets or remote verifier are involved. Opening a local file recomputes its digest in memory. File content stays in this tab.

## Reproduce the samples

Run `node sync.mjs --check` with network access. This fetches two [public examples from the pinned Primus repository](https://github.com/primus-labs/zktls-att-verification/tree/c5f99a42f6ab3a8913dabdcac360a2be6429e945/data), uses their public portion, checks digest parity with the SDK's `encodeAttestation`, confirms the development address and verifies that production `verifyAttestation` declines each one. Omit the flag to regenerate signer and example files.

The demo ships just the digest, signature, origin and timestamp for each published example. Only the digest and signature are checked in demo mode. Displayed sample context is copied from the pinned source and can be reproduced with the script. Local files follow the full encoding path.

## Scope

A pass means a recognized production signature, an exact origin match and a timestamp within the chosen window. It does not establish identity or eligibility. Check the intended recipient, request details, conditions and application requirements separately. This independent diagnostic tool covers single-request EVM attestations only. It does not implement proof generation or multi-attestor network verification.

## Local setup

Use Node.js 22.12 or newer. The committed `index.html` opens directly in a modern browser. To rebuild from the saved inputs, run the following commands.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Independent community project by [zakazaka95](https://github.com/zakazaka95).
