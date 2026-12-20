import { $, make, put, save } from './ui.mjs'
import samples from './examples.json'
import { publicReceipt, check } from './receipt.mjs'
let data, index, verdict, revision=0
function row(label,status,note,good) {
  const wrap=make('div'), line=make('div',null,'line')
  line.append(make('b',label),make('strong',status,good?'good':'warn'))
  wrap.append(line,make('small',note))
  return wrap
}
function hide(text) {
  verdict=undefined
  $('#slip').hidden=true
  $('#checks').replaceChildren()
  put('#error',text)
}
function render() {
  if(!data)return
  try {
    const result=check(data,{hours:$('#limit').value,origin:$('#origin').value})
    verdict=result
    const {signer,source,freshness,verdict:status}=result
    $('#slip').hidden=false
    put('#error','')
    put('#kind',['Primus sample · full','Primus sample · partial'][index]??'Local attestation')
    put('#verdict',status)
    $('#verdict').classList.toggle('good',status==='pass')
    put('#title',signer==='development'?'Development signer':status==='pass'?'Policy matched':'Review required')
    put('#summary',signer==='development'?'This signature matches the Primus development address. Production use stays on hold.':
        status==='pass'?'All three local checks passed. Review the signed fields before relying on this result.':'One or more checks need attention before use.')
    $('#checks').replaceChildren(
      row('01  Signature',signer,'Compared with the SDK 0.3.16 signing addresses.',signer==='production'),
      row('02  Source',source,data.origin,source==='match'),
      row('03  Freshness',freshness,'Issued '+new Date(data.timestamp).toISOString().replace('T',' ').slice(0,19)+' UTC',freshness==='current'))
    put('#scope',index>=0?'Sample context comes from the pinned publication. The signature is checked against its published digest.':'Digest recomputed locally from the supplied public attestation.')
  } catch(e){hide(e.message)}
}
function select(i) {
  revision++
  index=i
  data=undefined
  $('#file').value=''
  $('#full').setAttribute('aria-pressed',String(i===0))
  $('#part').setAttribute('aria-pressed',String(i===1))
  $('#sample').hidden=i<0
  if(i>=0){data=samples[i];render()}else hide('Choose a local file or an example.')
}
async function read(file) {
  select(-1)
  const key=revision
  if(!file || file.size>1000000)return hide('Select one JSON file under 1 MB.')
  try{
    const text=await file.text()
    if(key!==revision)return
    data=publicReceipt(JSON.parse(text))
    render()
  }catch{if(key===revision)hide('Unable to read this attestation. Choose a complete signed Primus EVM object.')}
}
$('#full').onclick=()=>select(0)
$('#part').onclick=()=>select(1)
$('#file').onchange=e=>read(e.target.files[0])
$('#drop').ondragover=e=>{e.preventDefault();$('#drop').classList.add('hot')}
$('#drop').ondragleave=()=>$('#drop').classList.remove('hot')
$('#drop').ondrop=e=>{
  e.preventDefault()
  $('#drop').classList.remove('hot')
  read(e.dataTransfer.files.length===1?e.dataTransfer.files[0]:null)
}
$('#clear').onclick=()=>{select(-1);$('#origin').value='';$('#limit').value='24'}
$('#origin').oninput=render
$('#limit').onchange=render
$('#download').onclick=()=>{render();if(verdict)save('local-verdict.json',{...verdict,mode:index<0?'local':'demo'})}
$('#again').onclick=render
select(0)
