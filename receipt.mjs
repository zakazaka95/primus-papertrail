import { keccak256 as packedHash, pack } from '@ethersproject/solidity'
import { keccak256 } from '@ethersproject/keccak256'
import { recoverAddress } from '@ethersproject/transactions'
import { isAddress } from '@ethersproject/address'
import signers from './signers.json' with { type:'json' }

export function issuer(digest, signature) {
  const recovered = recoverAddress(digest,signature).toLowerCase()
  return Object.keys(signers).find(k=>signers[k].toLowerCase()===recovered) ?? 'unrecognized'
}
function requireStrings(...values) {
  if (!values.every(x=>typeof x==='string')) throw Error('Expected string fields in a Primus EVM attestation.')
}
// Reproduce the SDK 0.3.16 EVM wire layout with ethers. Never infer missing signed fields.
export function publicReceipt(a) {
  if(!a || !isAddress(a.recipient) || !a.request || !Array.isArray(a.reponseResolve) ||
     !Array.isArray(a.signatures) || a.signatures.length!==1 || typeof a.signatures[0]!=='string')
    throw Error('Choose a single-signer Primus EVM attestation JSON.')
  if(!Number.isSafeInteger(a.timestamp) || a.timestamp<1e12 || a.timestamp>8640000000000000)
    throw Error('Expected a timestamp in milliseconds.')
  const {url,header,method,body}=a.request
  requireStrings(url,header,method,body,a.data,a.attConditions,a.additionParams)
  let address
  try { address=new URL(url) } catch { throw Error('Invalid source URL.') }
  if (address.protocol!=='https:' || address.username || address.password) throw Error('Expected an HTTPS source.')
  const request=packedHash(['string','string','string','string'],[url,header,method,body])
  const encoded=a.reponseResolve.map(field=>{
    const fields=[field?.keyName,field?.parseType,field?.parsePath]
    requireStrings(...fields)
    return pack(['string','string','string'],fields).slice(2)
  })
  const response=keccak256('0x'+encoded.join(''))
  const digest=packedHash(['address','bytes32','bytes32','string','string','uint64','string'],
    [a.recipient,request,response,a.data,a.attConditions,a.timestamp,a.additionParams])
  return {digest,signature:a.signatures[0],origin:address.origin,timestamp:a.timestamp}
}
export function check(receipt, policy, now=Date.now()) {
  const {origin, timestamp,digest,signature}=receipt
  let expected
  try {expected=new URL(policy.origin)} catch {throw Error('Enter the expected HTTPS origin.')}
  if(expected.protocol!=='https:' || expected.username || expected.password || expected.search ||
    expected.hash || expected.pathname!=='/') throw Error('Use the HTTPS origin alone, without a path or query.')
  const hours=Number(policy.hours)
  if(!Number.isFinite(hours) || hours<=0 || hours>8760)throw Error('Choose a positive age limit of up to 8,760 hours.')
  let signer
  try {signer=issuer(digest,signature)} catch {throw Error('The EVM signature could not be read.')}
  const source = expected.origin===origin?'match':'different'
  const age=now-timestamp
  const freshness = age<0?'future':age<=hours*3600000?'current':'expired'
  const verdict=signer==='production' && source==='match' && freshness==='current'?'pass':'hold'
  return {signer,source,freshness,maxHours:hours,verdict}
}
