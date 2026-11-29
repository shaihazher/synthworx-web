'use strict';
const intakeEndpoint=new URL('api/intake',document.currentScript.src);
const form=document.querySelector('#request'),srt=document.querySelector('#srt'),info=document.querySelector('#packet-status'),notice=document.querySelector('#receipt');
const submit=document.querySelector('#submit'),download=document.querySelector('#download'),removeFile=document.querySelector('#remove-srt');
const query=new URLSearchParams(location.search);
const tier=query.get('service');if(['studio','catalog','pilot'].includes(tier))form.elements.service.value=tier;
const source=(query.get('src')||'website').replace(/[^a-z0-9-]/gi,'').slice(0,45);
let packet=null,generation=0,requestId=crypto.randomUUID();
form.oninput=()=>{requestId=crypto.randomUUID();notice.textContent='';};
async function prepareFile() {
  const revision = ++generation;
  const file = srt.files[0];
  packet = null;
  download.hidden = true;
  removeFile.hidden = !file;
  info.textContent = '';
  srt.setCustomValidity('');
  submit.disabled = Boolean(file);
  if (!file) return;

  try {
    const diagnostics = await CaptionDeskPacket.fromFile(file);
    if (revision !== generation) return;
    packet = diagnostics;
    info.textContent = packet.cues + ' cue blocks and ' + packet.findings.length + ' technical findings. Only the diagnostics will be sent.';
    download.hidden = false;
  } catch (error) {
    if (revision !== generation) return;
    const message = error.message + ' To send without diagnostics, remove the selected SRT.';
    info.textContent = message;
    srt.setCustomValidity(message);
  } finally {
    if (revision === generation) submit.disabled = false;
  }
}
srt.onchange = prepareFile;
removeFile.onclick = () => {
  srt.value = '';
  requestId = crypto.randomUUID();
  notice.textContent = '';
  prepareFile();
  srt.focus();
};
download.onclick=()=>{if(!packet)return;const url=URL.createObjectURL(new Blob([JSON.stringify(packet)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='caption-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);};
form.onsubmit=async e=>{
  e.preventDefault();
  if (submit.disabled || (srt.files.length && !packet)) return;
  notice.textContent='';const fields=Object.fromEntries(new FormData(form));if(fields.website)return;
  if(packet&&(!fields.title.trim()||!fields.version.trim())){notice.textContent='Add a title alias and revision label for these diagnostics.';return;}
  submit.disabled=true;
  srt.disabled = true;
  removeFile.disabled = true;
  try{
    const body=JSON.stringify({...fields,source,requestId,packet});
    if(new TextEncoder().encode(body).length>3*1024*1024)throw Error('This diagnostics packet is too large for the web form. Download it and email it to the desk.');
    const r=await fetch(intakeEndpoint,{method:'POST',headers:{'content-type':'application/json'},body});const d=await r.json();
    if(!r.ok||!d.receipt)throw Error(d.message||'The form could not confirm receipt. Retry or use the email intake below.');
    notice.textContent='Received. Your reference is '+d.receipt+'. We aim to reply within two U.S. business days. Keep this reference for a recheck.';
    form.reset();
    form.elements.service.value = fields.service;
    prepareFile();
    requestId=crypto.randomUUID();
  }catch(err){notice.textContent=err instanceof SyntaxError?'The online intake is unavailable. Please use the email intake below.':err.message;}
  finally {
    submit.disabled = false;
    srt.disabled = false;
    removeFile.disabled = false;
  }
};
