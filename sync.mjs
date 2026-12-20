// Match both upstream examples in memory. Persist just their public receipt fields.
import { readFile, writeFile } from 'node:fs/promises'
import { PADOADDRESSMAP } from './node_modules/@primuslabs/zktls-js-sdk/dist/config/constants.js'
import { encodeAttestation } from './node_modules/@primuslabs/zktls-js-sdk/dist/utils.js'
import { PrimusZKTLS } from '@primuslabs/zktls-js-sdk'
import assert from 'node:assert/strict'
async function store(file, data) {
  const source=JSON.stringify(data,null,2)+'\n'
  if(process.argv.includes('--check'))assert.equal(await readFile(file,'utf8'),source)
  else await writeFile(file,source)
}
await store('signers.json',{production:PADOADDRESSMAP.production,development:PADOADDRESSMAP.development})
const {issuer,publicReceipt}=await import('./receipt.mjs')
const examples=[]
const sdk=new PrimusZKTLS()
for(const file of ['attestation_data','partial_attestation_data']) {
  const r=await fetch('https://raw.githubusercontent.com/primus-labs/zktls-att-verification/c5f99a42f6ab3a8913dabdcac360a2be6429e945/data/'+file+'.json',{signal:AbortSignal.timeout(15000)})
  if(!r.ok)throw Error('Upstream fixture unavailable')
  const {public_data:attestation}=await r.json()
  const receipt=publicReceipt(attestation)
  assert.equal(receipt.digest,encodeAttestation(attestation))
  assert.equal(issuer(receipt.digest,receipt.signature),'development')
  assert.equal(await sdk.verifyAttestation(attestation),false)
  examples.push(receipt)
}
await store('examples.json',examples)
console.log('Both examples match the SDK digest and development address. Production check declined both.')
