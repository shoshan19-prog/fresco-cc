/* LIZ'S PHOTO FEEDER (David, 31.12: "אתה מכניס את התמונות, היא כותבת מה הכתובת ואתה עושה את המחקר"). Photos in, a post out.
   All data comes from the server under her code; nothing of it is in this file. A thing is shown as saved only when the server said so. */
let FEED=null,FSEL='',FSTAGE='work',FBUSY='',FSAY=null,FADDR=null,FPRIV=null;const FED={};/* the text she is writing, per building */
const fEl=id=>document.getElementById(id),fIs=()=>FEED&&document.documentElement.classList.contains('v-day');
async function feedCall(act){
 const {status,json}=await post(CC,{action:'chat_sync',device_id:DEVICE,feed:act});
 if(status===401){localStorage.removeItem('liz_code');location.reload();}
 if(status===200&&json&&json.ok)return json;
 throw new Error((json&&json.reason)||'לא נשמר. נסי שוב.');
}
async function feedInit(){
 try{const j=await feedCall({op:'list'});if(!Array.isArray(j.items))return;
  FEED=j;FSEL=(j.items.find(x=>x.state!=='NO')||{}).id||'';
  const box=document.createElement('section');box.id='feedBox';box.setAttribute('aria-label','תמונות ופוסטים');
  const day=fEl('dayBox'),in_=document.createElement('div');in_.id='feedIn';day.before(box);box.append(in_,day);
  document.documentElement.classList.add('feed','day');document.querySelector('meta[name=theme-color]').content='#ffffff';
  feedWire(box);dayTab('day');feedDraw();
 }catch(e){/* the day and the chat still work without the feeder */}
}
const fItem=()=>FEED.items.find(x=>x.id===FSEL)||null;
function feedPut(it){const i=FEED.items.findIndex(x=>x.id===it.id);if(i<0)FEED.items.unshift(it);else FEED.items[i]=it;FSEL=it.id;}
async function feedDo(act,busy,done){
 if(FBUSY)return false;FBUSY=busy;FSAY=null;feedDraw();let ok=false;
 try{const j=await feedCall(act);if(j.joined){FEED.items=FEED.items.filter(x=>x.id!==j.joined);done='הבניין הזה כבר היה כאן, והתמונות נוספו לציר הזמן שלו.';}feedPut(j.item);FSAY=done?[done]:null;ok=true;}
 catch(e){FSAY=[/fetch|load|network/i.test(e.message)?'אין חיבור, ולכן לא נשמר. נסי שוב.':e.message,1];}
 FBUSY='';feedDraw();return ok;
}
/* photos: shrunk on her device, two at a time; a batch with no building yet opens a new group */
async function feedAdd(files,gid){
 files=Array.from(files||[]).filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic)$/i.test(f.name));
 if(!files.length||FBUSY)return;
 const id=gid||(Date.now().toString(36)+Math.random().toString(36).slice(2,8)),total=files.length;let sent=0,lost=0,why='';
 if(!gid){FADDR=null;FPRIV=null;}
 FSAY=null;
 for(let i=0;i<total;i+=2){
  FBUSY='מעלה '+(i+1)+' מתוך '+total+'…';feedDraw();const photos=[];
  for(const f of files.slice(i,i+2)){try{photos.push({data_b64:(await shrinkImage(f)).b64});}catch(e){lost++;why='הדפדפן לא קרא את הקובץ';}}
  if(!photos.length)continue;
  try{feedPut((await feedCall({op:'add',id,stage:FSTAGE,photos})).item);sent+=photos.length;}catch(e){lost+=photos.length;why=e.message;}
 }
 FBUSY='';FSAY=lost?[sent+' תמונות נשמרו, '+lost+' לא. '+why,1]:[sent===1?'התמונה נשמרה.':sent+' תמונות נשמרו.'];feedDraw();
 const a=fEl('fAddr');if(a&&!a.value)a.focus();
}
async function feedAddress(extra){
 const it=fItem(),v=(fEl('fAddr')||{}).value||it.address,priv=FPRIV!==null?FPRIV:it.private;if(!v.trim())return;
 if(!await feedDo({op:'address',id:it.id,text:v,private:priv,...(extra||{})},'מחפשת בפריוריטי ובקובץ שלך…'))return;
 FADDR=null;FPRIV=null;feedDraw();const n=fItem();
 if(!n.options.length&&!n.post&&FED[n.id]===undefined&&n.facts.some(f=>f.label==='החומרים'&&f.source)&&n.may.ok)await feedDo({op:'write',id:n.id},'כותבת פוסט. זה לוקח בערך חצי דקה…');
}
const FSTATE={NEW:['איזה בניין זה?','need'],ADDRESSED:['יש כתובת',''],DRAFT:['יש פוסט לקריאה','ok'],FOR_DAVID:['ממתין לאישור דוד',''],APPROVED:['דוד אישר. אפשר לפרסם','ok'],NO:['לא לפרסום','']};
function fState(it){if(it.back)return ['דוד ביקש לתקן','need'];if(it.options.length)return ['לבחור פרויקט','need'];if(it.state==='ADDRESSED'&&it.sent.length)return ['פורסם. מחכים לשלב הבא',''];return FSTATE[it.state]||['',''];}
const fD=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?(+m[3])+'.'+(+m[2]):'';};
function fName(it){return it.address||(it.photos.length===1?'תמונה חדשה':it.photos.length+' תמונות חדשות');}
function fStages(sel,d){return Object.entries(FEED.stages).map(([k,v])=>'<button type="button" data-f="'+d+'" data-i="'+k+'" aria-pressed="'+(k===sel)+'">'+esc(v)+'</button>').join('');}
function fMain(it){
 let h='<h2>איזה בניין זה?</h2><div class="faddr"><input type="text" id="fAddr" aria-label="כתובת הבניין" placeholder="רחוב, מספר, עיר" value="'+esc(FADDR!==null?FADDR:it.address)+'" maxlength="160"><button type="button" class="red" data-f="addr">זהו</button></div>'
  +'<label class="fpriv"><input type="checkbox" id="fPriv"'+((FPRIV!==null?FPRIV:it.private)?' checked':'')+'> בית פרטי. בלי כתובת ובלי שמות בפוסט</label>'
  +'<p class="say'+(FSAY&&FSAY[1]?' bad':'')+'" role="status">'+esc(FBUSY||(FSAY?FSAY[0]:''))+'</p>';
 if(it.options.length)h+='<h3>'+(it.options.length>1?'מצאתי יותר מפרויקט אחד. איזה מהם?':'זה הפרויקט?')+'</h3><div class="fopt">'+it.options.map(o=>'<button type="button" data-f="opt" data-i="'+esc(o.key)+'"><b>'+esc(o.name)+'</b><br>'+esc([o.contractor,o.key].filter(Boolean).join(', '))+'</button>').join('')+'<button type="button" data-f="none">'+(it.options.length>1?'אף אחד מהם':'לא, זה בניין אחר')+'</button></div>';
 h+='<h3>ציר הזמן של הבניין</h3><p class="dimt">לחיצה על תמונה מגדילה אותה ומאפשרת להעביר שלב.</p><div class="fline">'+Object.entries(FEED.stages).map(([k,v])=>{const ps=it.photos.filter(p=>p.stage===k);
   return '<div class="fstage'+(ps.length?' has':'')+'"><b>'+esc(v)+'</b><span class="dimt">'+(ps.length?fD(ps[0].at):'חסר')+'</span><div class="fpics">'+ps.map(p=>'<button type="button" data-f="big" data-i="'+esc(p.path)+'"><img src="'+esc(p.url)+'" alt="'+esc(v+', '+fD(p.at))+'" loading="lazy"></button>').join('')+'</div></div>';}).join('')+'</div>'
  +'<label class="lnk" style="cursor:pointer">להוסיף תמונות לבניין הזה, שלב '+esc(FEED.stages[FSTAGE])+'<input type="file" id="fMore" accept="image/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label>';
 if(it.address&&!it.options.length){
  h+='<h3>מה מצאנו</h3>'+(it.project?'':'<p>אין פרויקט בכתובת הזאת בפריוריטי, ולכן לא יודעים איזה חומר שלנו שם. כדאי לבדוק את המספר, או איך הכתובת רשומה בתעודת המשלוח.</p>')
   +it.facts.map(f=>'<div class="ffact"><b>'+esc(f.label)+'</b><span>'+esc(f.value)+'</span>'+(f.source?'<small>'+esc(f.source)+'</small>':'')+'</div>').join('');
  if(!it.private)h+='<h3>מי עבד שם, ואת מי לתייג</h3><p class="dimt">מתייגים רק מי שהסכים. אפשר לדלג. נשמר מעצמו.</p><p class="say" id="fPerSay" role="status" style="margin:0"></p>'+it.people.map(p=>'<div class="fper"><b>'+esc(p.role)+'</b><input type="text" data-p="name" data-r="'+esc(p.role)+'" aria-label="שם, '+esc(p.role)+'" placeholder="שם" value="'+esc(p.name)+'"><input type="text" dir="ltr" data-p="tag" data-r="'+esc(p.role)+'" aria-label="קישור לעמוד, '+esc(p.role)+'" placeholder="קישור ללינקדאין או לאינסטגרם" value="'+esc(p.tag)+'"></div>').join('');
 }
 const p=it.post,ed=FED[it.id],mat=it.facts.some(f=>f.label==='החומרים'&&f.source),held=it.state==='FOR_DAVID'||it.state==='APPROVED';
 if(it.back)h+='<div class="fpost"><h2>דוד ביקש לתקן</h2><p>'+esc(it.back)+'</p></div>';
 if(ed!==undefined)h+='<div class="fpost"><h2>במילים שלך</h2><textarea id="fText" aria-label="הפוסט במילים שלך" maxlength="2500">'+esc(ed)+'</textarea><div class="fbt"><button type="button" class="red" data-f="own">לשלוח לאישור דוד</button><button type="button" data-f="cancel">ביטול</button></div></div>';
 else if(p)h+='<div class="fpost"><h2>'+({FOR_DAVID:'הפוסט אצל דוד',APPROVED:'דוד אישר את הפוסט'}[it.state]||'הפוסט שנכתב')+'</h2><div class="tx">'+esc(p.text)+'</div>'
   +(p.sources.length?'<p class="dimt" style="margin-top:10px">דפים שנקראו על הבניין:</p>'+p.sources.map(s=>'<div><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title||s.url)+'</a></div>').join(''):'')
   +(held?(it.state==='APPROVED'?'':'<p style="margin-top:10px">כשדוד יאשר, זה יופיע כאן.</p>')+'<div class="fbt">'+(it.state==='APPROVED'?'<button type="button" class="red" data-f="copy">להעתיק את הטקסט</button><button type="button" data-f="pub">פורסם</button>':'')+'<button type="button" data-f="recall">להחזיר אליי</button></div>'
    :'<div class="fbt"><button type="button" class="red" data-f="ok">מתאים, לשלוח לאישור דוד</button><button type="button" data-f="edit">לתקן במילים שלי</button><button type="button" data-f="no">לא לפרסם</button></div>')+'</div>';
 else if(it.address&&!it.options.length)h+='<div class="fpost">'+(!it.may.ok?'<p>'+esc(it.may.why)+'</p>':(mat?'':'<p>אין עדיין חומר של פרסקו שרשום לבניין הזה, ולכן אני לא כותבת פוסט בעצמי.</p>')
   +'<div class="fbt">'+(mat?'<button type="button" class="red" data-f="write">לכתוב פוסט</button>':'')+'<button type="button" data-f="edit">לכתוב במילים שלי</button></div>')+'</div>';
 return h;
}
function feedDraw(){
 const it=fItem(),box=fEl('feedBox'),top=box.scrollTop,miss=FEED.missing;
 const act=document.activeElement&&document.activeElement.id;
 fEl('feedIn').innerHTML='<div class="fcols"><div class="fside"><div class="fnew"><h2>תמונות חדשות</h2><p class="dimt">מה רואים בהן?</p><div class="fst">'+fStages(FSTAGE,'stage')+'</div>'
  +'<label class="fdrop" id="fDrop">לבחור תמונות, או לגרור לכאן<small>בניין אחד בכל פעם. גם מה שאריק, אושר, קוסטה ואברהם שולחים לך</small><input type="file" id="fPick" accept="image/*" multiple></label>'
  +(it?'':'<p class="say'+(FSAY&&FSAY[1]?' bad':'')+'" role="status">'+esc(FBUSY||(FSAY?FSAY[0]:''))+'</p>')+'</div>'
  +(FEED.items.length?'<div class="flist"><h2>הבניינים</h2>'+FEED.items.map(x=>{const s=fState(x);return '<button type="button" class="fg" data-f="sel" data-i="'+esc(x.id)+'" aria-current="'+(x.id===FSEL)+'"><b>'+esc(fName(x))+'</b><em class="'+s[1]+'">'+esc(s[0])+'</em><span class="fth">'+x.photos.slice(-(innerWidth<900?4:6)).map(p=>'<img src="'+esc(p.url)+'" alt="" loading="lazy">').join('')+'</span></button>';}).join('')+'</div>':'')
  +'<div class="fmissing"><h2>אספקות בלי תמונות</h2>'+(miss===null?'<p>פריוריטי לא נקרא עכשיו, ולכן אין רשימה.</p>':miss.length?'<p class="dimt">הנהג היה שם בשבוע האחרון, ועוד אין תמונה מהבניין.</p><ul class="fmiss">'+miss.map(m=>'<li><b>'+esc(m.name)+'</b><span class="dimt">'+esc([m.contractor,fD(m.date)].filter(Boolean).join(', '))+'</span></li>').join('')+'</ul>':'<p>לכל אספקה מהשבוע יש תמונה.</p>')
  +'<a class="lnk" href="photos.html" target="_blank" rel="noopener">דף ההנחיות לקוסטה ולאברהם, להדפסה</a></div></div>'
  +'<div class="fmain" aria-busy="'+!!FBUSY+'">'+(it?fMain(it):'')+'</div></div>';
 if(FBUSY)fEl('feedIn').querySelectorAll('button,input,textarea').forEach(b=>b.disabled=true);
 box.scrollTop=top;if(act&&fEl(act)&&/^f[A-Z]/.test(act))fEl(act).focus({preventScroll:true});
}
function feedBig(path){const it=fItem(),p=it&&it.photos.find(x=>x.path===path);if(!p)return;
 let d=fEl('fbig');if(!d){d=document.createElement('dialog');d.id='fbig';document.body.append(d);d.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===d||b&&b.dataset.f==='close')d.close();
   else if(b&&b.dataset.f==='out'){d.close();feedOut(d.dataset.path);}else if(b){d.close();if(b.dataset.i!==d.dataset.stage)feedDo({op:'stage',id:FSEL,path:d.dataset.path,stage:b.dataset.i},'מעביר…','התמונה עברה שלב.');}});}
 d.dataset.path=path;d.dataset.stage=p.stage;d.innerHTML='<img src="'+esc(p.url)+'" alt=""><div>'+fStages(p.stage,'mv')+(it.photos.length>1&&it.address?'<button type="button" data-f="out">לא מהבניין הזה</button>':'')+'<button type="button" data-f="close">סגירה</button></div>';d.showModal();}
async function feedOut(path){const to=Date.now().toString(36)+Math.random().toString(36).slice(2,8);if(FBUSY)return;FBUSY='מוציאה את התמונה…';FSAY=null;feedDraw();
 try{const j=await feedCall({op:'out',id:FSEL,path,to});if(j.was)feedPut(j.was);feedPut(j.item);FADDR=null;FPRIV=null;FSAY=['התמונה יצאה. מאיזה בניין היא?'];}catch(e){FSAY=[/fetch|load|network/i.test(e.message)?'אין חיבור, ולכן לא נשמר. נסי שוב.':e.message,1];}
 FBUSY='';feedDraw();}
/* a name or a link saves itself, without redrawing the screen under her fingers */
async function feedPerson(act){const say=(t,b)=>{const e=fEl('fPerSay');if(e){e.textContent=t;e.classList.toggle('bad',!!b);}};const p0=(FEED.items.find(x=>x.id===act.id)||{people:[]}).people.find(p=>p.role===act.role);if(p0){p0.name=act.name;p0.tag=act.tag;}say('שומרת…');
 try{const j=await feedCall(act),it=FEED.items.find(x=>x.id===act.id);if(it)it.facts=j.item.facts;say('נשמר.');}
 catch(e){say(/fetch|load|network/i.test(e.message)?'אין חיבור, ולכן לא נשמר.':e.message,1);}}
function feedWire(box){
 box.addEventListener('input',e=>{if(e.target.id==='fAddr')FADDR=e.target.value;if(e.target.id==='fText')FED[FSEL]=e.target.value;});
 box.addEventListener('keydown',e=>{if(e.target.id==='fAddr'&&e.key==='Enter'){e.preventDefault();feedAddress();}});
 box.addEventListener('change',e=>{const t=e.target;
  if(t.id==='fPick')feedAdd(t.files);else if(t.id==='fMore')feedAdd(t.files,FSEL);
  else if(t.id==='fPriv'){FPRIV=t.checked;const it=fItem();if(!it.address)feedDo({op:'private',id:FSEL,value:t.checked},'שומרת…',t.checked?'סומן כבית פרטי.':'הסימון ירד.');else feedDo({op:'private',id:FSEL,value:t.checked},'שומרת…',t.checked?'סומן כבית פרטי. הפוסט הקודם נמחק.':'הסימון ירד.');}
  else if(t.dataset.p){const r=t.dataset.r,g=k=>box.querySelector('input[data-p='+k+'][data-r="'+r+'"]').value;feedPerson({op:'person',id:FSEL,role:r,name:g('name'),tag:g('tag')});}});
 box.addEventListener('click',e=>{const b=e.target.closest('button[data-f]');if(!b||FBUSY)return;const k=b.dataset.f,i=b.dataset.i,it=fItem();
  if(k==='stage'){FSTAGE=i;feedDraw();}
  else if(k==='sel'){FSEL=i;FSAY=null;FADDR=null;FPRIV=null;feedDraw();if(innerWidth<900)box.querySelector('.fmain').scrollIntoView({block:'start'});}
  else if(k==='addr')feedAddress();else if(k==='opt')feedAddress({key:i});else if(k==='none')feedAddress({none:true});else if(k==='big')feedBig(i);
  else if(k==='write')feedDo({op:'write',id:it.id},'כותבת פוסט. זה לוקח בערך חצי דקה…');
  else if(k==='ok')feedDo({op:'verdict',id:it.id,value:'ok'},'שולחת לדוד…','נשלח לאישור דוד.');
  else if(k==='no')feedDo({op:'verdict',id:it.id,value:'no'},'שומרת…','סומן. לא יפורסם.');
  else if(k==='edit'){FED[it.id]=it.post?it.post.text:'';feedDraw();fEl('fText').focus();}else if(k==='cancel'){delete FED[it.id];feedDraw();}
  else if(k==='recall')feedDo({op:'recall',id:it.id},'מחזירה…','הפוסט חזר אלייך.');
  else if(k==='own'){const v=FED[it.id];feedDo({op:'verdict',id:it.id,value:'ok',text:v},'שולחת לדוד…','נשלח לאישור דוד.').then(ok=>{if(ok){delete FED[it.id];feedDraw();}});}
  else if(k==='copy')navigator.clipboard.writeText(it.post.text).then(()=>{FSAY=['הטקסט הועתק.'];feedDraw();},()=>{FSAY=['ההעתקה לא הצליחה. אפשר לסמן את הטקסט ולהעתיק.',1];feedDraw();});
  else if(k==='pub')feedDo({op:'published',id:it.id},'שומרת…','סומן כפורסם.');});
 /* on this screen a dropped or pasted picture is a photo of a building, not an attachment to the chat */
 const over=on=>{const d=fEl('fDrop');if(d)d.classList.toggle('on',on);};
 for(const ev of ['dragover','dragenter'])document.addEventListener(ev,e=>{if(!fIs())return;e.preventDefault();e.stopImmediatePropagation();over(true);},true);
 document.addEventListener('dragleave',e=>{if(fIs()&&!e.relatedTarget)over(false);},true);
 document.addEventListener('drop',e=>{if(!fIs())return;e.preventDefault();e.stopImmediatePropagation();over(false);feedAdd(e.dataTransfer&&e.dataTransfer.files);},true);
 document.addEventListener('paste',e=>{const f=e.clipboardData&&e.clipboardData.files;if(!fIs()||!f||!f.length||e.target.id==='note')return;e.preventDefault();e.stopImmediatePropagation();feedAdd(f);},true);
}
