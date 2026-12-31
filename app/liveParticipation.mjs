// Small room-only polls and moderated Q&A. No gift, payment, or profile records
// are written. LiveKit authenticates a sender's identity via its server-issued room token.
export const LIVE_PARTICIPATION_TOPIC = 'rivyza-live-participation-v1';
export const MAX_PACKET_BYTES = 8192;
export const MAX_PARTICIPANTS = 10000;
export const MAX_QUESTIONS = 50;
export const MAX_FEATURED = 5;
export const MAX_QUESTIONS_PER_USER = 3;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validIdentity = x => typeof x === 'string' && UUID.test(x);
export const validId = x => typeof x === 'string' && x.length > 0 && x.length <= 80 && /^[a-z0-9-]+$/i.test(x);
export function cleanText(value,max){
  if(typeof value!=='string')return '';
  // Remove control/bidi/zero-width characters; React renders remaining text as text.
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,' ').trim().replace(/\s+/g,' ').slice(0,max);
}
export function cleanPoll(question,options){
  const title=cleanText(question,100);
  if(!title||!Array.isArray(options)||options.length<2||options.length>4)return null;
  const choices=options.map(x=>cleanText(x,45));
  if(choices.some(x=>!x)||new Set(choices.map(x=>x.toLocaleLowerCase())).size!==choices.length)return null;
  return {question:title,options:choices};
}
export function createState(sessionId){
  return {sessionId,revision:0,poll:null,qa:null};
}
export function startPoll(state,id,question,options){
  const poll=cleanPoll(question,options);
  if(!validId(id)||!poll)return false;
  state.poll={id,...poll,open:true,votes:new Map()};
  state.revision++;
  return true;
}
export function closePoll(state){
  if(!state.poll?.open)return false;
  state.poll.open=false;state.revision++;return true;
}
export function clearPoll(state){
  if(!state.poll)return false;
  state.poll=null;state.revision++;return true;
}
export function vote(state,sender,id,index){
  const p=state.poll;
  if(!validIdentity(sender)||!p?.open||p.id!==id||!Number.isInteger(index)||index<0||index>=p.options.length)return false;
  if(p.votes.has(sender)||p.votes.size>=MAX_PARTICIPANTS)return false;
  p.votes.set(sender,index);state.revision++;return true;
}
export function startQA(state,id){
  if(!validId(id))return false;
  state.qa={id,open:true,pending:[],featured:[],counts:new Map(),lastBySender:new Map()};
  state.revision++;return true;
}
export function closeQA(state){
  if(!state.qa?.open)return false;
  state.qa.open=false;state.revision++;return true;
}
export function clearQA(state){
  if(!state.qa)return false;
  state.qa=null;state.revision++;return true;
}
export function ask(state,sender,id,question,now=Date.now(),qid){
  const q=state.qa,text=cleanText(question,160);
  if(!q?.open||q.id!==id||!validIdentity(sender)||!text||!validId(qid))return false;
  const count=q.counts.get(sender)||0;
  const last=q.lastBySender.get(sender)||0;
  if(count>=MAX_QUESTIONS_PER_USER||now-last<5000||q.pending.length>=MAX_QUESTIONS||q.counts.size>=MAX_PARTICIPANTS&&!q.counts.has(sender))return false;
  q.counts.set(sender,count+1);q.lastBySender.set(sender,now);
  q.pending.push({id:qid,text,sender});state.revision++;return true;
}
export function moderateQuestion(state,id,publish){
  const q=state.qa;
  if(!q||!validId(id))return false;
  const index=q.pending.findIndex(x=>x.id===id);
  if(index===-1)return false;
  const item=q.pending.splice(index,1)[0];
  if(publish)q.featured=[{id:item.id,text:item.text},...q.featured].slice(0,MAX_FEATURED);
  state.revision++;return true;
}
export function unfeatureQuestion(state,id){
  const q=state.qa;if(!q)return false;
  const list=q.featured.filter(x=>x.id!==id);if(list.length===q.featured.length)return false;
  q.featured=list;state.revision++;return true;
}
export function publicSnapshot(state){
  let poll=null,qa=null;
  if(state.poll){
    const p=state.poll,counts=p.options.map(()=>0);
    for(const n of p.votes.values())counts[n]++;
    poll={id:p.id,question:p.question,options:p.options,open:p.open,counts};
  }
  if(state.qa){
    const q=state.qa;
    qa={id:q.id,open:q.open,featured:q.featured};
  }
  return {sessionId:state.sessionId,revision:state.revision,poll,qa};
}
// Never send individual votes, sender ids or unapproved Q&A publicly.
export function privateSnapshot(state,identity){
  return {pollId:state.poll?.id||null,voted:state.poll?.votes.get(identity)??null,qaId:state.qa?.id||null,asked:state.qa?.counts.get(identity)||0};
}
export function hostSnapshot(state){
  return {...publicSnapshot(state),pending:state.qa?.pending.map(({id,text})=>({id,text}))||[]};
}
export function safeSnapshot(raw){
  if(!raw||!validId(raw.sessionId)||!Number.isInteger(raw.revision)||raw.revision<0||raw.revision>1000000)return null;
  let poll=null,qa=null;
  if(raw.poll!==null){
    const p=raw.poll;if(!p||!validId(p.id)||typeof p.open!=='boolean')return null;
    const clean=cleanPoll(p.question,p.options);
    if(!clean||!Array.isArray(p.counts)||p.counts.length!==clean.options.length||p.counts.some(n=>!Number.isInteger(n)||n<0||n>MAX_PARTICIPANTS)||p.counts.reduce((a,n)=>a+n,0)>MAX_PARTICIPANTS)return null;
    poll={id:p.id,...clean,open:p.open,counts:p.counts};
  }
  if(raw.qa!==null){
    const q=raw.qa;if(!q||!validId(q.id)||typeof q.open!=='boolean'||!Array.isArray(q.featured)||q.featured.length>MAX_FEATURED)return null;
    const featured=q.featured.map(item=>({id:item?.id,text:cleanText(item?.text,160)}));
    if(featured.some(x=>!validId(x.id)||!x.text))return null;
    qa={id:q.id,open:q.open,featured};
  }
  return {sessionId:raw.sessionId,revision:raw.revision,poll,qa};
}
export function safePrivate(raw){
  if(!raw||!(raw.pollId===null||validId(raw.pollId))||!(raw.qaId===null||validId(raw.qaId))||!(raw.voted===null||Number.isInteger(raw.voted)&&raw.voted>=0&&raw.voted<4)||!Number.isInteger(raw.asked)||raw.asked<0||raw.asked>MAX_QUESTIONS_PER_USER)return null;
  return {pollId:raw.pollId,voted:raw.voted,qaId:raw.qaId,asked:raw.asked};
}
export function decodePacket(bytes,roomId){
  if(!bytes||!Number.isInteger(bytes.byteLength)||bytes.byteLength>MAX_PACKET_BYTES)return null;
  try{
    const o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(!o||typeof o!=='object'||Array.isArray(o)||o.roomId!==roomId||!['sync','vote','ask','snapshot'].includes(o.type))return null;
    return o;
  }catch{return null;}
}
