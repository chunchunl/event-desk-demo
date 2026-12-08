# Event Desk｜活動報名小幫手

活動開始後才到，還進得去嗎？Event Desk 從三份虛構公告中找原文；有證據就引用，資料不夠就直說。這是可重用的開源活動 FAQ 範例，適合社團、工作坊和小型活動。它回答公告裡的問題，不處理報名、付款或驗票。

[Cloudflare Workers 線上試玩（不需登入）](https://event-desk-demo.erica51528.workers.dev/)。線上展示使用虛構資料和靜態示範模式，不會即時呼叫模型。

## 試這三題

| 問題 | 預期結果 |
| --- | --- |
| 我晚到半小時，還能進場嗎？ | 找到〈報到須知〉的 30 分鐘規則 |
| 報名成功後要帶什麼？ | 找到〈報名規則〉的電子票與 QR Code |
| 我可以轉讓票券嗎？ | 資料不足，不附來源，不從退費規則推測 |

## 本機執行

需要 Node.js 22.12+。建議使用 Node.js 24。

```sh
npm ci
npm test
npm run dev
```

本機開啟終端顯示的 Wrangler 網址（通常是 http://localhost:8787）。這會使用**示範模式**，不需要帳號或模型金鑰。只想開單一 HTML？執行 `npm run build:preview`，在瀏覽器打開 `preview-build/event-desk-preview.html`。這也不會呼叫模型。

## 改成自己的活動 FAQ

1. Fork 或下載這個 repo，照上面的方式先在本機跑起來。
2. 編輯 [`worker/policies.mjs`](worker/policies.mjs)：把 `excerpt` 換成可公開的公告原文，調整 `terms` 的比對詞，讓每個段落的 `id` 不重複。系統不會自動匯入 PDF 或網址。
3. 在 [`src/main.jsx`](src/main.jsx) 更換畫面上的範例問題，並調整 [`test/cases.test.mjs`](test/cases.test.mjs) 的資料、預期結果，再跑 `npm test`。至少試一題找得到原文、一題找不到依據的問題。

只想分享可點開的範例，可用 `npm run build:preview` 產出單檔 HTML，不需模型帳號。要試模型模式，再依下方的部署說明設定自己的 Workers AI。

## Cloudflare 部署

`npm run deploy` 會建置 React 資產，再用 Wrangler 建立或更新 `wrangler.jsonc` 中指定的 Worker。部署前請先登入自己的 Cloudflare 帳號、選對帳號與不會覆蓋既有服務的 Worker 名稱。Workers AI 可能計入該帳號用量；對外公開前先加存取限制或可持久的用量控制，不要把公開無限呼叫當預設。

正式模式透過 Worker 的 `AI` 繫結；不要把 token 放到前端。部署後先查已知題、未知題與引用，再確認 UI 顯示「模型模式」。獨立 HTML 不會偷偷切換到模型模式。

## 設計取捨

1. **取文**：針對小型固定資料集做詞組比對。先不引入資料庫／向量索引。固定詞組會漏掉同義改寫，不是通用語意搜尋。
2. **選證據**：Workers AI 只回傳一個段落 ID 或 `NONE`。伺服器會檢查 ID 是否屬於這一次取出的候選。
3. **顯示**：答案與引用都從程式內的原文產生，不直接顯示模型的自由文字。段落 ID 在候選內也不保證語意上一定選對，仍需針對真實模型驗收。
4. **可重現**：六個具體問答案例，另有 HTTP 邊界測試。測試以替身驗證模型介面，不等同於量到真實模型的準確率。詳見 `test/cases.test.mjs`。

範例規則、畫面與程式從零編寫；不包含雇主資料、真實報名紀錄、私人知識庫或其他專案原始碼。沒有任何資料會被寫入活動或對話記錄。本 repo 採 [MIT 授權](LICENSE)，只涵蓋本 repo 的 Demo。

## 2026-12-08 真實模型提示驗證（非部署驗收）

在 [Cloudflare 官方 AI Playground](https://playground.ai.cloudflare.com/models?model=%40cf%2Fmeta%2Fllama-3.3-70b-instruct-fp8-fast) 選用與 Worker 設定相同的 `@cf/meta/llama-3.3-70b-instruct-fp8-fast`，把四個虛構案例放進**同一批**測試提示。預期與實際回傳如下：

| 問題 | 預期 ID | 模型實際回傳 |
| --- | --- | --- |
| 晚到半小時還能進場嗎？ | `late` | `late` |
| 報名成功後要帶什麼？ | `ticket` | `ticket` |
| 何時能申請退費？ | `refund-deadline` | `refund-deadline` |
| 退費要出示身分證嗎？候選只有退費期限 | `NONE` | `NONE` |

這是 Playground 的提示測試，不是 Worker API 端到端或正式模型準確率測量。線上公開展示仍採不呼叫模型的示範模式；正式 Worker 的模型繫結要在完成帳號授權後另驗。
