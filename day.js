/* THE DAY SCREEN, one copy for every staff page (29.12 Rachel; 30.12 Orna, Arik, Liz). The page sets DAYCFG before this file:
   code (its localStorage key) · asks (the buttons at the bottom) · m:true when the person is a man · talk (a large speech button on top). */
/* ── HER DAY (David, 29.12 — "שהיא תנהל את הפיתוח") ──────────────────────
   The board comes from the server under HER code; nothing of it is in this file. A tap is shown as saved only when the
   server answered that it is. No board → no day → the page stays the chat it was. */
const DC=Object.assign({code:'lab_code',asks:[]},window.DAYCFG||{}),G=(f,m)=>DC.m?m:f,SEEN=DC.code.replace('_code','')+'_day_seen';
let DAY=null,DAYMSG={},DAYBUSY=false,DAYPICK=false,DAYNOTE='',DAYPAINT=false,SHEETOPEN=false;
const MINERALS=['#8a2f27','#2f5560','#6b5a2c','#4b4f63','#5c3b4a'];
function dayTab(v){const h=document.documentElement;h.classList.toggle('v-day',v==='day');h.classList.toggle('v-chat',v!=='day');
 if(v!=='day'){const th=document.getElementById('thread');th.scrollTop=th.scrollHeight;}}
async function dayInit(){
 try{const {status,json}=await post(CC,{action:'chat_sync',device_id:DEVICE,day:{op:'get'}});
  if(status!==200||!json||!json.ok||!Array.isArray(json.topics)||!(json.topics.length||json.question||json.sheet))return;
  DAY=json;DAYNOTE=(json.today&&json.today.note)||'';document.documentElement.classList.add('day');
  document.querySelector('meta[name=theme-color]').content='#ffffff';dayTab('day');dayDraw();
 }catch(e){/* the chat still works without the day */}
}
async function dayAct(act,where){
 if(DAYBUSY)return false;DAYBUSY=true;DAYMSG={};DAYMSG[where]=[G('שומרת…','שומר…')];dayDraw();
 let ok=false;
 try{const {status,json}=await post(CC,{action:'chat_sync',device_id:DEVICE,day:act});
  if(status===401){localStorage.removeItem(DC.code);location.reload();return false;}
  if(status===200&&json&&json.ok&&json.topics){DAY=json;ok=true;DAYMSG[where]=[where==='q'?'נשמר. דוד יראה את התשובה.':'נשמר.'];}
  else DAYMSG[where]=[(json&&json.reason)||'לא נשמר. '+G('נסי','נסה')+' שוב.',1];
 }catch(e){DAYMSG[where]=['אין חיבור, ולכן לא נשמר. '+G('נסי','נסה')+' שוב.',1];}
 DAYBUSY=false;dayDraw();return ok;
}
function daySay(k){const m=DAYMSG[k];return '<p class="say'+(m&&m[1]?' bad':'')+'" role="status">'+esc(m?m[0]:'')+'</p>';}
function dayAsk(t){const ta=document.getElementById('note');ta.value=t;ta.focus();ta.setSelectionRange(t.length,t.length);}
function daySheet(s,open){
 const max=Math.max(1,...s.bars.map(b=>b.value));
 return '<h2>'+esc(s.title)+'</h2>'+(s.lead?'<p>'+esc(s.lead)+'</p>':'')+'<details class="sheet"'+(open||SHEETOPEN?' open':'')+'><summary><b>איפה עומדים ומה הלאה</b><span class="dimt">'+esc(s.asof)+'</span></summary>'
  +(s.bars_title&&s.bars.length?'<h3>'+esc(s.bars_title)+'</h3>':'')+s.bars.map(b=>'<div class="bar"><span>'+esc(b.label)+'</span><i style="width:'+Math.round(b.value/max*100)+'%"></i><b>'+b.value.toLocaleString('en-US')+'</b></div>').join('')
  +(s.items.length?'<h3>'+esc(s.items_title||'הגוונים שמובילים את הדרך')+'</h3>'+s.items.map(i=>'<div class="it"><div><span>'+esc(i.name)+'</span><bdi>'+esc(i.value)+'</bdi></div>'+(i.note?'<p>'+esc(i.note)+'</p>':'')+'</div>').join(''):'')
  +(s.next.length?'<h3>'+esc(s.next_title||'הצעדים הבאים, לפי הסדר')+'</h3><ol>'+s.next.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol>':'')+'</details>';}
function dayDraw(){
 const box=document.getElementById('dayBox'),d=DAY,td=d.today||{},top=box.scrollTop;
 const cur=d.topics.find(t=>t.id===td.topic),q=d.question,a=d.answer;
 let h=DC.talk?'<button type="button" class="go talk" data-d="talk">'+esc(DC.talk)+'</button>':'';
 let seen='1';try{seen=localStorage.getItem(SEEN)||'';}catch(e){}
 if(!seen)h+='<div class="tod" style="margin:0 0 14px"><p>המסך החדש שלך. '+(q&&d.topics.length?'למעלה שאלה אחת מדוד, ועונים בלחיצה. מתחתיה '+G('את בוחרת','אתה בוחר')+' נושא אחד ליום, ובסוף היום '+G('מסמנת','מסמן')+' מה יצא. ':'')+(d.sheet?'כאן רואים את '+esc(d.sheet.title)+'. ':'')+'למטה אפשר לדבר עם העוזרת או לכתוב לה.</p><button type="button" class="lnk" data-d="seen">הבנתי</button></div>';
 if(q){h+='<div class="q"><h2>דוד שואל</h2><p class="qt">'+esc(q.text)+'</p>'+(q.why?'<p class="dimt">'+esc(q.why)+'</p>':'')+'<div class="op">'
  +q.options.map((o,i)=>'<button type="button" data-d="ans" data-i="'+i+'" aria-pressed="'+!!(a&&a.text===o)+'">'+esc(o)+'</button>').join('')
  +'<button type="button" data-d="own" aria-pressed="'+!!(a&&!a.option)+'">תשובה במילים שלי</button></div>'
  +(DAYMSG.own?'<textarea id="ownTxt" aria-label="התשובה שלך" maxlength="600"></textarea><button type="button" class="go" data-d="ownsend">שליחה לדוד</button>':'')
  +(a&&!a.option?'<p style="margin-top:10px">ענית: '+esc(a.text)+'</p>':'')+daySay('q')+'</div>';}
 if(cur&&!DAYPICK){
  h+='<div class="tod wall'+(DAYPAINT?' paint':'')+'" style="--mineral:'+MINERALS[Math.max(0,d.topics.indexOf(cur))%MINERALS.length]+'"><p>הנושא של היום</p><b>'+esc(cur.name)+'</b>'+(cur.step?'<p style="margin-top:8px">'+esc(cur.step)+'</p>':'')+'<button type="button" class="lnk" data-d="change">להחליף נושא</button></div>'
   +'<h2>מה יצא היום?</h2><div class="op">'+[['moved','התקדם'],['failed','לא עבד'],['stuck','נתקעתי']].map(r=>'<button type="button" data-d="res" data-i="'+r[0]+'" aria-pressed="'+(td.result===r[0])+'">'+r[1]+'</button>').join('')+'</div>'
   +(td.result?'<textarea id="dayNote" aria-label="מה קרה" maxlength="600" placeholder="'+(td.result==='stuck'?'מה חסר כדי להמשיך?':'במשפט אחד, מה קרה?')+'">'+esc(DAYNOTE)+'</textarea><button type="button" class="go" data-d="note">שמירה</button>':'')+daySay('day');
 }else if(d.topics.length){
  h+='<h2>על מה עובדים היום?</h2><p class="dimt">נושא אחד ליום. הסדר הוא הצעה, '+G('ואת מחליטה','ואתה מחליט')+'.</p>'
   +d.topics.map((t,i)=>'<details name="tp"'+((cur?t.id===cur.id:i===0)?' open':'')+'><summary><b>'+esc(t.name)+'</b><span class="dimt">'+esc(t.state)+'</span></summary><dl>'
    +[['למה עכשיו',t.why],['מה תקוע',t.stuck],['הצעד להיום',t.step]].filter(x=>x[1]).map(x=>'<dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd>').join('')
    +'</dl><button type="button" class="go" data-d="pick" data-i="'+esc(t.id)+'">זה הנושא שלי היום</button></details>').join('')+daySay('pick');}
 if(d.sheet)h+=daySheet(d.sheet,!d.topics.length);
 const on=cur?' ל'+cur.name:'';
 h+='<h2>לבקש מהעוזרת</h2><div class="op">'+(d.asks||DC.asks.map(x=>({text:x.replace('{on}',on).replace(/( ל|: )$/,''),fill:x}))).map(x=>x.url?'<a class="opa" href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.text)+'</a>':'<button type="button" data-d="ask" data-i="'+esc(x.fill.replace('{on}',on))+'">'+esc(x.text)+'</button>').join('')+'</div><button type="button" class="lnk" data-d="chat">לשיחות הקודמות עם העוזרת</button>';
 box.innerHTML=h;box.scrollTop=top;DAYPAINT=false;
}
document.getElementById('dayBox').addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('.sheet'))SHEETOPEN=e.target.open;},true);
document.getElementById('dayBox').addEventListener('input',e=>{if(e.target.id==='dayNote')DAYNOTE=e.target.value;});
document.getElementById('dayBox').addEventListener('click',async e=>{
 const b=e.target.closest('button[data-d]');if(!b||DAYBUSY)return;const k=b.dataset.d,i=b.dataset.i;
 if(k==='seen'){try{localStorage.setItem(SEEN,'1');}catch(x){}b.closest('.tod').remove();}
 else if(k==='ans')dayAct({op:'answer',question_id:DAY.question.id,text:DAY.question.options[+i]},'q');
 else if(k==='own'){DAYMSG={own:['']};dayDraw();document.getElementById('ownTxt').focus();}
 else if(k==='ownsend'){const v=document.getElementById('ownTxt').value.trim();if(!v)return;
  if(!await dayAct({op:'answer',question_id:DAY.question.id,text:v},'q')){DAYMSG.own=[''];dayDraw();document.getElementById('ownTxt').value=v;}}
 else if(k==='pick'){DAYPICK=false;if(await dayAct({op:'pick',topic:i},'pick')){DAYNOTE=DAY.today.note||'';DAYPAINT=true;dayDraw();const w=document.querySelector('#dayBox .wall');if(w)w.scrollIntoView({block:'nearest'});}}
 else if(k==='change'){DAYPICK=true;DAYMSG={};dayDraw();}
 else if(k==='res')dayAct({op:'result',result:i},'day');
 else if(k==='note')dayAct({op:'result',result:DAY.today.result,note:DAYNOTE},'day');
 else if(k==='chat')dayTab('chat');
 else if(k==='talk'){dayTab('chat');toggleMic();}
 else if(k==='ask'){if(/\s$/.test(i)||i.startsWith('תכיני'))dayAsk(i+(i.startsWith('תכיני')?' ':''));else send(i);}
});
