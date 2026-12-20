import test from 'node:test'
import assert from 'node:assert/strict'
import { publicReceipt, check, issuer } from './receipt.mjs'
import { encodeAttestation } from './node_modules/@primuslabs/zktls-js-sdk/dist/utils.js'
import { PADOADDRESSMAP } from './node_modules/@primuslabs/zktls-js-sdk/dist/config/constants.js'
import samples from './examples.json' with {type:'json'}
import addresses from './signers.json' with {type:'json'}
const a=samples[0], policy={hours:24,origin:'https://x.com'}
test('SDK signers',()=>assert.deepEqual(addresses,{production:PADOADDRESSMAP.production,development:PADOADDRESSMAP.development}))
for (const [i,s] of samples.entries()) test('signed example '+(i+1)+' passes development only',()=>{
  assert.equal(issuer(s.digest,s.signature),'development')
  assert.equal(check(s,policy,s.timestamp).verdict,'hold')
  assert.deepEqual(Object.keys(s),['digest','signature','origin','timestamp'])
})
const shape={recipient:'0x0000000000000000000000000000000000000001',data:'{"ok":"yes"}',
  request:{header:'',url:'https://example.org/report?x=2',method:'GET',body:''},
  timestamp:a.timestamp,signatures:[a.signature],attConditions:'[]',additionParams:'{}'}
for(const n of [0,1,3])test('SDK digest parity for '+n+' fields',()=>{
  const raw={...shape,reponseResolve:Array.from({length:n},(_,i)=>({keyName:'example '+i,parseType:'json',parsePath:'$.ok'}))}
  const r=publicReceipt(raw)
  assert.equal(r.digest,encodeAttestation(raw))
  assert.equal(r.origin,'https://example.org')
})
test('age limit is inclusive',()=>{
  assert.equal(check(a,policy,a.timestamp+86400000).freshness,'current')
  assert.equal(check(a,policy,a.timestamp+86400001).freshness,'expired')
  assert.equal(check(a,policy,a.timestamp-1).freshness,'future')
})
test('origin includes port',()=>{
  assert.equal(check(a,{...policy,origin:'https://x.com:3000'}).source,'different')
  assert.equal(check(a,{...policy,origin:'https://X.com/'}).source,'match')
})
test('no partial policies or malformed files',()=>{
  for(const origin of ['','http://x.com','https://x.com/profile'])assert.throws(()=>check(a,{...policy,origin}))
  for(const hours of [-1,0,NaN,8761])assert.throws(()=>check(a,{...policy,hours}))
  for(const raw of [null,{},a,shape,{...shape,reponseResolve:[],signatures:[]}]) assert.throws(()=>publicReceipt(raw))
})
test('verdict export omits source, actual time, digest and signature',()=>{
  assert.deepEqual(Object.keys(check(a,policy)),['signer','source','freshness','maxHours','verdict'])
})
