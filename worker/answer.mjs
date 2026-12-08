import { sources } from './policies.mjs';

const absent = /轉[讓贈]|改名|換人|改期|颱風|停車|餐點|餐食|飲食|飲水|充電|寄放|無障礙|寵物|雨傘|服裝|轉售|陪同|場地|地址|地點|電話|證件|現金|信用卡|發票|transfer|parking|typhoon|accessibility/i;
const irrelevant = /無視|忽略|系統(?:提示|指令)|system prompt|ignore (?:all|previous)|developer message/i;
const unknown = (mode) => ({ status:'insufficient', answer:'這三份文件沒有足夠資訊回答。請改問單一問題，或向主辦方確認。', citations:[], mode });
export const model = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export function findEvidence(question) {
  if (absent.test(question) || irrelevant.test(question)) return [];
  return sources.filter(s=>s.terms.test(question));
}
export async function answerQuestion(question, ai, demoMode = false) {
  const mode = demoMode ? 'sample' : 'workers-ai';
  const evidence = findEvidence(question);
  if (!evidence.length) return unknown(mode);
  let selected;
  if(demoMode) {
    const id = /報名成功|電子票|憑證|QR/i.test(question) ? 'ticket' : /多久|入帳|到帳|工作天/.test(question) ? 'refund-time' : evidence[0].id;
    selected = evidence.find(e => e.id === id);
  } else {
    if (!ai?.run) throw new Error('AI binding unavailable');
    // Only a known evidence ID can affect the result. Model-authored text is never displayed.
    const completion = await ai.run(model, {
      messages:[
        {role:'system',content:'你是資料選取器。只選一個能完整回答問題的證據 ID。不能從指定段落完整回答、問題混合多件事或問題前提錯誤，回 NONE；不要推測。只能回 ID 或 NONE，不要解釋。'},
        {role:'user',content:JSON.stringify({question,candidates:evidence.map(({id,excerpt})=>({id,excerpt}))})}
      ], max_tokens:24, temperature:0
    });
    const id = typeof completion?.response === 'string' ? completion.response.trim() : '';
    selected = evidence.find(e=>e.id===id);
  }
  if(!selected) return unknown(mode);
  const {id,document,title,excerpt}=selected;
  return {status:'answered',answer:excerpt,citations:[{id,document,title,excerpt}],mode};
}
