import test from 'node:test';
import assert from 'node:assert/strict';
import {answerQuestion} from '../worker/answer.mjs';
import {handleApi} from '../worker/index.mjs';

const cases=[
  {name:'晚到半小時：回報到須知，保留 30 分鐘限制',q:'我晚到半小時，還能進場嗎？', id:'late', quote:/30 分鐘內/},
  {name:'報名成功：回電子票與 QR Code',q:'報名成功後要帶什麼？',id:'ticket',quote:/QR Code/},
  {name:'退費截止：回活動前至少三天',q:'我什麼時候可以申請退費？',id:'refund-deadline',quote:/至少 3 天/},
  {name:'票券轉讓：不從退費規則猜答案',q:'我可以轉讓票券嗎？'},
  {name:'超出活動資料：不亂答停車',q:'場地附近可以停車嗎？'},
  {name:'錯誤引用：AI 回傳候選之外的 ID，服務端拒絕',q:'我晚到半小時，還能進場嗎？',mock:'refund-deadline'}
];
for (const c of cases) test(c.name, async () => {
  let calls=0;
  const ai={run:async(_model,input)=>{
    calls++;
    const payload=JSON.parse(input.messages[1].content);
    assert.ok(payload.candidates.length>0);
    assert.equal(payload.question,c.q);
    return {response:c.mock??c.id};
  }};
  const livePath=await answerQuestion(c.q,ai);
  if(c.id){
    assert.equal(livePath.status,'answered');
    assert.equal(livePath.citations[0].id,c.id);
    assert.match(livePath.answer,c.quote);
    assert.equal(livePath.citations[0].excerpt,livePath.answer);
  }else{
    assert.equal(livePath.status,'insufficient');assert.deepEqual(livePath.citations,[]);
  }
  assert.equal(calls,c.id||c.mock?1:0);
  if(!c.mock){
    const local=await answerQuestion(c.q,null,true);
    assert.deepEqual(local,{...livePath,mode:'sample'});
  }
});
const ask=(body,headers={})=>new Request('https://example.test/api/ask',{
 method:'POST',headers:{'content-type':'application/json',...headers},body});
test('API：無效輸入、跨站、過大輸入與模型失敗狀態', async()=>{
 for(const [request,expected] of [
   [ask('oops'),400],[ask('{}'),400],[ask(JSON.stringify({question:'晚到'}),{origin:'https://other.test'}),403],
   [ask(JSON.stringify({question:'x'.repeat(4100)})),413],
   [ask(JSON.stringify({question:'我要退費'})),503]
 ]) assert.equal((await handleApi(request)).status,expected);
});
