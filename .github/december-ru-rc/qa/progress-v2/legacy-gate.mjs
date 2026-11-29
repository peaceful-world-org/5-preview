// A cutover guard, not a lock on previously shipped v1 writers.
// Never mutate legacy storage. A conflict pauses new recording until recovery.
import {sameSettledLegacy,coversLegacy} from './legacy-import.mjs';
const GUEST='00000000-0000-0000-0000-000000000000';

// Never infer account ownership from matching aggregate totals.
export function legacyUpgradeAction(offer,snapshot,account){
  if(!offer||!['offered','local'].includes(offer.state)||!snapshot||account?.transitioning||account?.unavailable||account?.deletionPending)return 'none';
  if(account?.signedIn){
    if(!account.owner||account.owner===GUEST||snapshot.ownerId!==account.owner)return 'none';
    if(!account.syncError&&!account.syncing&&!snapshot.legacyPending&&snapshot.reconciliation?.state==='complete'){
      try{if(coversLegacy(snapshot.baseline,offer.baseline))return 'none';}catch(_){}
    }
    return 'confirm-account';
  }
  if(account?.owner||snapshot.ownerId!==GUEST)return 'none';
  return offer.state==='offered'?'retain-device':'none';
}
export function createLegacyGate({storage,ledger,capture,onBlocked=()=>{}}){
  let initial=null,offer=null,reason=null;
  function block(code){
    if(!reason){reason=code;offer=null;onBlocked(code);}
    return false;
  }
  async function prepare(options){
    try{initial=capture(storage);}catch(_){block('legacy-unreadable-or-unfinished');return null;}
    try{
      // Even an empty capture is staged, so later v1 changes cannot silently
      // replace a previously preserved device snapshot.
      const staged=await ledger.stageLegacy(initial.raw,options);
      offer=Object.values(initial.baseline).some(n=>n>0)?staged:null;
      if(!check())return null;
      return offer;
    }catch(_){block('legacy-snapshot-conflict');return null;}
  }
  function check(){
    if(reason)return false;
    if(!initial)return block('legacy-not-prepared');
    try{
      const next=capture(storage);
      return sameSettledLegacy(next.raw,initial.raw)||block('legacy-source-changed');
    }catch(_){return block('legacy-unreadable-or-unfinished');}
  }
  async function adopt(id,{deviceOnly=false,expectedOwner}={}){
    if(!check()||!offer||offer.id!==id)throw Error('Legacy progress needs recovery before import');
    const owner=deviceOnly?GUEST:expectedOwner;
    const result=owner===undefined?await ledger.adoptLegacy(id):await ledger.adoptLegacy(id,owner);
    offer=null;
    check();
    return result;
  }
  function policy(base){
    return Object.freeze({plan:()=>check()?base.plan():Object.freeze({record:false,day:null})});
  }
  return Object.freeze({prepare,check,adopt,policy,reason:()=>reason});
}
