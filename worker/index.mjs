import { answerQuestion } from './answer.mjs';
const headers = {'cache-control':'no-store','x-content-type-options':'nosniff'};
const json = (data,status=200,extra={}) => Response.json(data,{status,headers:{...headers,...extra}});
export async function handleApi(request,env={}) {
  const path=new URL(request.url).pathname;
  if(path==='/api/config' && request.method==='GET') return json({mode:env.DEMO_MODE==='1'?'sample':'workers-ai'});
  if(path!=='/api/ask') return json({error:'找不到這個功能。'},404);
  if(request.method!=='POST') return json({error:'請用 POST 送出問題。'},405,{allow:'POST'});
  if(request.headers.get('origin') && request.headers.get('origin')!==new URL(request.url).origin)
    return json({error:'不接受跨網站請求。'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'請用 JSON 送出。'},415);
  let body;
  try {
    const reader=request.body?.getReader();
    if(!reader) return json({error:'請輸入問題。'},400);
    const decoder=new TextDecoder();
    let bytes=0, raw='';
    for(;;) {
      const {value,done}=await reader.read();
      if(done) break;
      bytes+=value.byteLength;
      if(bytes>4096){await reader.cancel();return json({error:'問題太長了。'},413);}
      raw+=decoder.decode(value,{stream:true});
    }
    body=JSON.parse(raw+decoder.decode());
  } catch { return json({error:'無法閱讀問題。'},400); }
  const q=body?.question;
  if(typeof q!=='string' || !q.trim() || Array.from(q.trim()).length>240) return json({error:'請輸入 1–240 字的問題。'},400);
  try {return json(await answerQuestion(q.trim(),env.AI,env.DEMO_MODE==='1'));}
  catch {return json({error:'問答服務暫時無法使用，請稍後再試。'},503);}
}
export default { fetch(request,env) {
  return new URL(request.url).pathname.startsWith('/api/') ? handleApi(request,env) : env.ASSETS.fetch(request);
}};
