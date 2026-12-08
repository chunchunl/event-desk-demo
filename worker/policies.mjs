export const policies = [
  { id:'registration', title:'報名規則', entries:[
    {id:'signup', terms:/報名|名額|額滿|候補|register|sign\s?up/i, excerpt:'本場採線上報名，滿額即關閉表單，不開放現場報名或候補。'},
    {id:'ticket', terms:/報名成功|電子票|憑證|QR|ticket/i, excerpt:'報名成功後，電子票會寄到報名時填寫的電子郵件。請在報到時出示電子票上的 QR Code。'}
  ]},
  { id:'checkin', title:'報到須知', entries:[
    {id:'late', terms:/晚到|遲到|來不及|晚.*進場|晚.*入場|late/i, excerpt:'活動開始後 30 分鐘內（含）仍可入場，請走人工報到櫃檯；超過 30 分鐘不再開放入場。'},
    {id:'arrival', terms:/幾點|何時.*報到|報到.*時間|甚麼時候.*報到|什么时候.*报到|check.in time/i, excerpt:'示範活動於 14:00 開始；13:30 開放報到。'}
  ]},
  { id:'refund', title:'退費辦法', entries:[
    {id:'refund-deadline', terms:/退費|退款|退票|取消|refund|cancel/i, excerpt:'活動前至少 3 天可透過原報名頁申請退費；少於 3 天不受理。'},
    {id:'refund-time', terms:/多久.*(?:退|入帳|到帳)|退.*(?:多久|入帳|到帳)|工作天|退款時間/i, excerpt:'退款核准後，預計 7 個工作天內依原付款方式退回。'}
  ]}
];
export const sources = policies.flatMap(p => p.entries.map(e=>({...e, document:p.id, title:p.title})));
