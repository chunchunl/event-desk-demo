import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {policies} from '../worker/policies.mjs';
import {answerQuestion} from '../worker/answer.mjs';
import './style.css';

const offline = import.meta.env.MODE==='standalone';
const examples=['我晚到半小時，還能進場嗎？','報名成功後要帶什麼？','我可以轉讓票券嗎？'];

function App() {
  const [q,setQ]=useState('');
  const [mode,setMode]=useState(offline?'sample':null);
  const [result,setResult]=useState(null);
  const [asked,setAsked]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [expanded,setExpanded]=useState('');
  const lock=useRef(false);
  useEffect(()=>{
    if(!offline) fetch('/api/config').then(r=>r.ok?r.json():null).then(x=>setMode(x?.mode??null)).catch(()=>{});
  },[]);
  async function ask(question){
    if(!question.trim() || lock.current) return;
    lock.current=true;setQ(question);setAsked(question.trim());setBusy(true);setError('');setResult(null);setExpanded('');
    try {
      let response;
      if(offline) response=await answerQuestion(question.trim(),null,true);
      else {
        const r=await fetch('/api/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question:question.trim()}),signal:AbortSignal.timeout(22000)});
        response=await r.json();
        if(!r.ok) throw new Error(response.error || '目前無法查詢。');
      }
      setMode(response.mode);setResult(response);
    } catch(e) {setError(e.name==='TimeoutError'?'查詢逾時了，請再試一次。':e.message==='Failed to fetch'?'連不到問答服務，請稍後再試。':e.message);}
    finally {lock.current=false;setBusy(false);}
  }
  function jump(id){
    setExpanded(id);
    requestAnimationFrame(()=>document.getElementById('doc-'+id)?.scrollIntoView({block:'nearest'}));
  }
  return <>
    <header className="mast">
      <div className="wrap nav"><a href="#" className="brand"><span className="brand-mark" aria-hidden="true">✳</span> Event Desk</a><span className="tag">PORTFOLIO DEMO</span></div>
    </header>
    <main className="wrap">
      <section className="intro">
        <p className="eyebrow">FIELD NOTES <span>／</span> 01</p>
        <h1>活動報名小幫手</h1>
        <p>少翻三份公告。問一個問題，就能看到答案和它的出處。</p>
        <span className="mode"><span aria-hidden="true"/> {mode==='sample'?'示範模式・不呼叫模型':mode==='workers-ai'?'模型模式・Cloudflare Workers AI':'使用虛構資料'}</span>
      </section>
      <div className="desk">
        <section className="card qa" aria-labelledby="ask-heading">
          <p className="small-label">01 <span>／</span> 問答</p>
          <h2 id="ask-heading">想查什麼？</h2>
          <form onSubmit={e=>{e.preventDefault();ask(q);}}>
            <label className="sr-only" htmlFor="question">輸入活動問題</label>
            <textarea id="question" maxLength={240} placeholder="例如：我晚到半小時，還能進場嗎？" value={q} onChange={e=>setQ(e.target.value)} rows={3}/>
            <div className="form-row"><span>{q.length}/240</span><button type="submit" className="primary" disabled={busy||!q.trim()}>{busy?'查找中…':'查詢'} <span aria-hidden="true">↗</span></button></div>
          </form>
          <p className="examples-title">試試看</p>
          <div className="examples">{examples.map(item=><button type="button" disabled={busy} key={item} onClick={()=>ask(item)}>{item}</button>)}</div>
          <div className="result-zone" aria-live="polite" aria-busy={busy}>
            {busy ? <div className="sample"><p>正在比對活動文件…</p></div> : error ?
              <div className="sample soft"><p>{error}</p></div> : result ?
              <div className={'sample '+(result.status==='answered'?'answer':'soft')}>
                <span className="answer-label">{result.status==='answered'?'找到原文':'資料不足'}</span>
                <p className="asked">{asked}</p><p>{result.answer}</p>
              </div> :
              <div className="sample waiting"><span aria-hidden="true">↳</span><p>答案會顯示在這裡，原文會放在「資料來源」。</p></div>}
          </div>
        </section>
        <aside className="card evidence" aria-labelledby="source-heading">
          <p className="small-label">02 <span>／</span> 原文</p>
          <h2 id="source-heading">資料來源</h2>
          <div aria-live="polite">{result?.citations?.length ?
            result.citations.map(c=><div key={c.id} className="citation">
              <button onClick={()=>jump(c.document)}>{c.title} <span aria-hidden="true">↘</span></button><blockquote>{c.excerpt}</blockquote>
            </div>) :
            <p className="hint">{result?'找不到足夠證據時，不附無關的來源。':'查到答案後，這裡會標出引用的段落。'}</p>}</div>
          <div className="documents"><h3>示範文件</h3>{policies.map((p,i)=><div id={'doc-'+p.id} className="doc" key={p.id}>
            <button type="button" aria-expanded={expanded===p.id} aria-controls={'body-'+p.id} onClick={()=>setExpanded(expanded===p.id?'':p.id)}><span><small>0{i+1}</small>{p.title}</span><span aria-hidden="true">{expanded===p.id?'−':'+'}</span></button>
            <div hidden={expanded!==p.id} id={'body-'+p.id}>{p.entries.map(e=><p key={e.id}>{e.excerpt}</p>)}</div>
          </div>)}</div>
        </aside>
      </div>
      <footer>EVENT DESK <span>／</span> 虛構活動，非真實的報名或客服系統。請勿輸入個人資料。</footer>
    </main>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
