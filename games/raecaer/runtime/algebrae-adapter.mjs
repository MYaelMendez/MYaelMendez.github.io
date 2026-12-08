/* Algebræ v0.2 × Games.llm — local simulation authority gate.
 * This module is NOT an identity provider, cryptographic signature or remote authorization.
 */
export const OMEGA = Object.freeze(['observe', 'render', 'write', 'publish']);
export function canonical(value) {
  if (value === null || typeof value !== 'object') {
    const s = JSON.stringify(value);
    if (s === undefined) throw new TypeError('Unsupported canonical value');
    return s;
  }
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
export async function sha256(input) {
  const bytes = new TextEncoder().encode(input);
  if (!globalThis.crypto?.subtle) throw new Error('SHA256_UNAVAILABLE: use HTTPS or localhost');
  const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2,'0')).join('');
}
export const subset = (a,b) => (a & ~b) === 0;
export const effective = p => p.H & p.E & p.A & p.T;
export const permissionNames = mask => OMEGA.filter((_,i)=>((mask >>> i)&1) === 1);
function assertPolicy(p) {
  if (!p || !['H','E','A','T'].every(k=>Number.isInteger(p[k]) && p[k]>=0 && p[k]<=15)) throw new TypeError('INVALID_POLICY');
}
function validateMod(mod) {
  if (!mod || typeof mod !== 'object' || Array.isArray(mod)) throw new TypeError('INVALID_MOD');
  const keys=Object.keys(mod).sort();
  if (keys.join(',') !== 'baseSpeed,drsGain,windMultiplier') throw new TypeError('UNSUPPORTED_MOD_KEYS');
  const bounds={baseSpeed:[260,520],drsGain:[40,180],windMultiplier:[0,2.5]};
  for (const [k,[a,b]] of Object.entries(bounds)) if(!Number.isFinite(mod[k]) || mod[k]<a || mod[k]>b) throw new TypeError('MOD_OUT_OF_BOUNDS: '+k);
  return Object.freeze({...mod});
}
export async function proposalDigest(q) {return sha256(canonical(q));}
export function createAdapter({policy={H:15,E:7,A:7,T:4}, initialRules={baseSpeed:355,drsGain:85,windMultiplier:1}, onApply=()=>{}}={}) {
  assertPolicy(policy); validateMod(initialRules);
  let currentPolicy={...policy}, rules={...initialRules}, draft=null, reviewed=null, seal=null, receipt=null;
  const status=()=>({effective:permissionNames(effective(currentPolicy)), rules:{...rules},proposal:draft?{...draft}:null,review:reviewed?{...reviewed}:null,seal:seal?{digest:seal.digest,source:'LOCAL_INPUT_NOT_IDENTITY'}:null,receipt:receipt?structuredClone(receipt):null});
  const invalidate=()=>{reviewed=null;seal=null};
  return {
    status,
    setPolicy(p){assertPolicy(p);currentPolicy={...p};invalidate();return status();},
    edit(){invalidate();return status();},
    async propose({agent='codemode',intent='modify racer physics',target='games://raecaer/rules',revision='v1.1',mod}) {
      const next=validateMod(mod);
      draft={G:String(agent),I:String(intent),C:{mod:next},X:String(target),a:'write',rev:String(revision)};
      invalidate();receipt=null;
      return {proposal:structuredClone(draft),digest:await proposalDigest(draft),effective:permissionNames(effective(currentPolicy))};
    },
    async review(){
      if(!draft) return {ok:false,code:'NO_PROPOSAL'};
      if(!(effective(currentPolicy)&4)) return {ok:false,code:'OUT_OF_SCOPE'};
      reviewed={digest:await proposalDigest(draft),policy:{...currentPolicy},permissions:effective(currentPolicy)};
      return {ok:true,digest:reviewed.digest,confirmPrefix:reviewed.digest.slice(0,8),permissions:permissionNames(reviewed.permissions),proposal:structuredClone(draft)};
    },
    async approve(prefix){
      if(!reviewed||!draft) return {ok:false,code:'REVIEW_REQUIRED'};
      const d=await proposalDigest(draft);
      if(d!==reviewed.digest) return {ok:false,code:'STALE_REVIEW'};
      if(!(effective(currentPolicy)&4))return {ok:false,code:'OUT_OF_SCOPE'};
      if(!subset(effective(currentPolicy),reviewed.permissions))return {ok:false,code:'POLICY_WIDENED'};
      if(String(prefix).trim().toLowerCase()!==d.slice(0,8))return {ok:false,code:'DIGEST_MISMATCH'};
      seal={digest:d,policyPermissions:reviewed.permissions,source:'LOCAL_INPUT_NOT_IDENTITY'};
      return {ok:true,digest:d,notice:'LOCAL_CONFIRMATION_ONLY_NOT_A_SIGNATURE'};
    },
    async apply(){
      if(!draft||!reviewed||!seal) return {ok:false,code:'NO_APPROVAL'};
      const d=await proposalDigest(draft),p=effective(currentPolicy);
      if(d!==seal.digest||d!==reviewed.digest)return {ok:false,code:'STALE_PROPOSAL'};
      if(!(p&4))return {ok:false,code:'OUT_OF_SCOPE'};
      if(!subset(p,seal.policyPermissions))return {ok:false,code:'POLICY_WIDENED'};
      const next=validateMod(draft.C.mod);
      const previous={...rules};
      try { await onApply({...next}); } catch(e) {return {ok:false,code:'APPLY_FAILED',reason:String(e)};}
      rules={...next};
      const body={protocol:'ALGEBRAE/GAMES-LOCAL-0.1',proposalHash:d,previousRules:previous,appliedRules:{...next},effectivePermissions:permissionNames(p),action:'write',target:draft.X,result:{mode:'LOCAL_SIMULATION',applied:true},signature:null};
      receipt={...body,hash:await sha256(canonical(body))};
      draft=null;invalidate();
      return {ok:true,receipt:structuredClone(receipt)};
    },
    async verify(candidate=receipt){
      if(!candidate || typeof candidate!=='object'||!candidate.hash)return {ok:false,code:'NO_RECEIPT'};
      const b={...candidate};delete b.hash;
      const expected=await sha256(canonical(b));
      return {ok:expected===candidate.hash,code:expected===candidate.hash?'HASH_OK_LOCAL_ONLY':'HASH_MISMATCH'};
    }
  };
}