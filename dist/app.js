const $=id=>document.getElementById(id),money=v=>'$'+(v/100).toFixed(2),colors=['#989898','#be3746','#3168af','#168558','#141414'],names=['You','Alex','Sam','Jordan','Taylor','Casey','Jamie','Chris','Morgan'],esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let g=JSON.parse((typeof window!=='undefined'&&typeof window.riverState==='string'?window.riverState:localStorage.river)||'null')||{full:false,num:1,n:6,c:['A♠','K♠','Q♠','7♥','2♠','',''],chips:[10,25,50,100,500],players:names.map(name=>({name,stack:2000,bet:0,total:0})),demo:true},undo=[],worker,key,stats,stream
const players=()=>g.players.slice(0,g.n),active=()=>players().filter(p=>!p.fold),pot=()=>players().reduce((a,p)=>a+p.total,0),high=()=>Math.max(...players().map(p=>p.bet)),btn=(label,fn,cls='')=>'<button class="'+cls+'" onclick="'+fn+'">'+label+'</button>',cam='<i class=cam></i>'
g.hero??=0;g.dealer??=3%g.n;g.sb??=25;g.bb??=50
if(g.blueAnte===undefined){
  g.blueAnte=true
  g.blindsEnabled=false
  if(g.chips.join() === '10,25,50,100,500')g.chips[1]=50
  g.chips[2]=25
  // Keep contributions already posted in a saved hand until settlement.
  if(pot())g.onlyBlinds=false
}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null}
modal.onclose=stop
function show(title,html){stop();modal.innerHTML='<button style="float:right;padding:4px 10px" onclick="modal.close()">✕</button><h2>'+title+'</h2>'+html;modal.showModal()}
function change(fn){undo.push(JSON.stringify(g));fn();modal.close();render()}
function card(x,i){return btn(x?(x[0]==='T'?'10':x[0])+'<b>'+x[1]+'</b>':'+','pick('+i+')','card '+(!x?'empty':/[♥♦]/.test(x)?'red':''))}
function render(){
 if(typeof window!=='undefined'&&window.webkit?.messageHandlers?.saveRiver){
   window.webkit.messageHandlers.saveRiver.postMessage(JSON.stringify(g))
 }else localStorage.river=JSON.stringify(g)
 modes.innerHTML=['Quick','Full'].map((x,i)=>btn(x,'toggleMode('+!!i+')',g.full===!!i?'on':'')).join('')
 let b=g.c.slice(2).filter(Boolean).length
 app.innerHTML='<nav><h1>Texas Hold’em</h1><small>· &nbsp;'+(g.demo?'Sample hand':'Hand #'+g.num)+'</small><div class=push></div><button onclick="back()" '+(undo.length?'':'disabled')+'>↶ Undo</button>'+btn('New hand','next()','gold')+'</nav><div class=layout><article><div class=arena><div class=felt></div><div class=center><div class=label>'+(['Pre-flop','Board','Board','Flop','Turn','River'][b])+'</div><div class=cards>'+g.c.slice(2).map((x,i)=>card(x,i+2)).join('')+'</div>'+(g.full?'Pot &nbsp; <b>'+money(pot())+'</b>'+(g.full&&players().some(p=>p.ante)?'<div style="font-size:13px;margin-top:4px">🔵 Antes '+money(players().reduce((sum,p)=>sum+(p.ante||0),0))+'</div>':''):active().length+' of '+g.n+' active')+'</div>'+players().map((p,i)=>{
 let offset=(i-g.hero+g.n)%g.n, mine=i===g.hero; let a=2*Math.PI*offset/g.n,x=50-39*Math.sin(a),y=51+41*Math.cos(a)
 if(g.n===6&&offset%3)y=offset===1||offset===5?75:25
 return '<button class="seat '+(mine?'hero ':'')+(p.fold?'out':'')+'" style="left:'+x+'%;top:'+y+'%" onclick="seat('+i+')">'+(!mine&&!p.fold?'<div class=backs><i></i><i></i></div>':'')+(i===g.dealer?'<span class=dealer>D</span>':'')+'<span class=nickname>'+esc(p.name)+'</span><small><em>'+position(i)+'</em>'+(g.full||p.fold?' · ':'')+(p.fold?'Folded':g.full?money(p.stack):'')+'</small>'+(g.full&&p.bet?'<em>'+money(p.bet)+'</em>':'')+'</button>'
 }).join('')+'<div class=hand>'+g.c.slice(0,2).map(card).join('')+'</div></div><footer>'+btn(cam+'Scan my cards','scan(0)')+btn(cam+'Scan board','scan(2)')+btn('Edit cards','pick(0)')+'</footer></article><aside id=panel></aside></div>'
 let k=[g.c.join(),active().length,!!g.players[g.hero].fold].join("|")
 if(k!==key){key=k;worker?.terminate();stats=null
 if(g.c[0]&&g.c[1]&&!g.players[g.hero].fold){const current=key
 const fallback=()=>setTimeout(()=>{if(current===key){stats=simulate(g.c,active().length);analysisPanel()}},10)
 try{
   worker=new Worker(typeof window!=='undefined'&&window.riverWorkerURL||'odds.js')
   worker.onerror=fallback
   worker.onmessage=e=>{if(current===key){stats=e.data;analysisPanel()}}
   worker.postMessage([g.c,active().length])
 }catch{fallback()}}}
 analysisPanel()
}
function analysisPanel(){
 let s=stats,fmt=i=>s?s[i].toFixed(1)+'%':'—',hand=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'][Math.floor(score(g.c.filter(Boolean))/15**5)]
 $('panel').innerHTML='<div class="coach"><em>✦ &nbsp;River coach</em>'+coach(s)+'<small>5,000 random deals · Advice assumes it’s your turn.</small></div><hr><h2>Hand odds</h2><div class=ring style="background:conic-gradient(#57d6ac '+(s?s[0]:0)+'%,#edc885 0 '+(s?s[0]+s[1]:0)+'%,#354047 0)"><div><b>'+fmt(0)+'</b><small>Win chance</small></div></div>'+['Win','Tie','Loss'].map((x,i)=>'<div class=line><i style="background:'+['#57d6ac','#edc885','#53616a'][i]+'"></i>'+x+'<b class=push>'+fmt(i)+'</b></div>').join('')+'<hr><small>Current hand</small><h2>'+(g.c[0]&&g.c[1]?hand:'—')+'</h2>'+(g.full?'<hr>'+btn('End betting round','roundEnd()')+' '+btn('Award pot','award()'):'')
}
function back(){if(undo.length){g=JSON.parse(undo.pop());render()}}
function toggleMode(full){
 if(!full&&pot()&&!g.onlyBlinds)return alert('Settle the pot before switching to Quick.')
 change(()=>{refundBlinds();g.full=full;if(full)postBlinds()})
}
function clearActions(){
 g.actions=[];g.closed=false
 players().forEach(p=>{p.bet=0;delete p.actedAt})
}
function roundEnd(){
 if(active().some(p=>p.stack&&p.bet<high()))return alert('Record the outstanding call or fold first.')
 change(()=>{g.onlyBlinds=false;clearActions();g.closed=true})
}
function next(){
 if(pot())return award()
 change(startHand)
}
function award(){show('Settle '+money(pot()),'<p>Enter each payout, including split pots or side pots. Then start a new hand.</p>'+players().map((p,i)=>'<label>'+esc(p.name)+'<input id=a'+i+' type=number step=.01 min=0 value="'+(active().length===1&&!p.fold?pot()/100:0)+'"></label>').join('')+btn('Settle and reset','settle()','gold'))}
function settle(){let v=players().map((p,i)=>Math.round($('a'+i).value*100));if(v.some(x=>x<0)||v.reduce((a,b)=>a+b)!==pot())return alert('Payouts must equal the pot.');change(()=>{players().forEach((p,i)=>{p.stack+=v[i];p.total=p.bet=0});startHand()})}
let amount=0
function seat(i){
 let p=g.players[i],due=Math.min(p.stack,high()-p.bet);amount=0
 show(esc(p.name)+' · '+position(i),'<div class=row>'+(i!==g.hero?btn('This is me','chooseSeat('+i+')'):'')+(i!==g.dealer&&!p.out?btn('Set dealer','moveDealer('+i+')'):'')+'</div><p>'+(g.full?money(p.stack)+' left'+(p.ante?' · '+money(p.ante)+' ante':'')+' · '+money(p.bet)+' this round':'Seat '+(i+1))+'</p><div class=row>'+(!p.out&&(p.fold||active().length>1)?btn(p.fold?'Return to hand':'Fold','change(()=>g.players['+i+'].fold='+!p.fold+')','gold'):'')+(g.full&&!p.fold&&p.stack?btn(due?'Call '+money(due):'Check','pay('+i+','+due+')')+btn('All in','pay('+i+','+p.stack+')')+'</div><p>Tap chips to add to this bet</p><div class=row>'+g.chips.map((x,j)=>'<button class=chip style="background:'+colors[j]+'" onclick="amount+='+x+';sum.textContent=money(amount)">'+money(x).replace('.00','')+'</button>').join('')+'</div><h2 id=sum>$0.00</h2><div class=row>'+btn('Clear','seat('+i+')')+btn('Add to pot','pay('+i+',amount)','gold'):'')+'</div>')
}
function pay(i,v){let p=g.players[i];if(v>p.stack||p.bet+v<high()&&v<p.stack)return alert('Check the stack and amount to call.');change(()=>{const old=high(),increase=Math.max(0,p.bet+v-old)
 g.actions??=[]
 g.actions.push({i,increase,kind:increase?(old?'raise':'bet'):v?'call':'check'})
 g.closed=false;p.actedAt=p.bet+v
 g.onlyBlinds=false;p.stack-=v;p.bet+=v;p.total+=v})}
function settings(){
 show('Table settings','<label>Players<select id=count onchange="fields()">'+names.map((_,i)=>i?'<option '+(i+1===g.n?'selected':'')+'>'+(i+1)+'</option>':'').join('')+'</select></label><p>Full mode · Automatic contributions</p><label><input type=checkbox style="width:auto" id=anteOn '+(g.blueAnte?'checked':'')+'> One blue chip per player each hand</label><p>Set the ante using the blue chip value below. It stays in the pot through the flop.</p><label><input type=checkbox style="width:auto" id=blindOn '+(g.blindsEnabled?'checked':'')+'> Also post small and big blinds</label><div class=row><label>Small blind ($)<input id=sbInput type=number min=0 step=.01 value='+g.sb/100+'></label><label>Big blind ($)<input id=bbInput type=number min=0 step=.01 value='+g.bb/100+'></label></div><p>Chip values in dollars</p><div class=row>'+g.chips.map((v,i)=>'<label>'+['White','Red','Blue','Green','Black'][i]+'<input type=number min=.01 step=.01 id=v'+i+' value='+v/100+'></label>').join('')+'</div><p>Player names and balances ($)</p><div id=fieldsBox></div>'+btn('Save settings','saveSettings()','gold'));fields()
}
function fields(){fieldsBox.innerHTML=g.players.slice(0,+count.value).map((p,i)=>'<div class=row><label>'+(i!==g.hero?'Seat '+(i+1):'Your seat')+'<input maxlength=10 id=n'+i+' value="'+esc(p.name)+'"></label><label>Balance<input type=number min=0 step=.01 id=b'+i+' value='+(p.stack+(g.onlyBlinds?p.total:0))/100+'></label></div>').join('')}
function saveSettings(){let n=+count.value;let sb=Math.round($('sbInput').value*100),bb=Math.round($('bbInput').value*100)
 if(!(sb>=0&&bb>=sb))return alert('Big blind must be at least the small blind.')
 if(n!==g.n&&pot()&&!g.onlyBlinds)return alert('Settle the pot before changing seats.');let chips=g.chips.map((_,i)=>Math.round($('v'+i).value*100)),balances=g.players.slice(0,n).map((_,i)=>Math.round($('b'+i).value*100));if(chips.some(x=>!(x>0))||balances.some(x=>!(x>=0)))return alert('Check chip values and balances.');change(()=>{refundBlinds();g.n=n;g.hero%=n;g.dealer%=n;g.sb=sb;g.bb=bb;g.blueAnte=$('anteOn').checked;g.blindsEnabled=$('blindOn').checked;g.chips=chips;players().forEach((p,i)=>{p.name=$('n'+i).value.trim()||names[i];p.stack=balances[i]});if(!pot())postBlinds()})}
function pick(i){
 show(i<2?'Your cards':'Community cards','<div class=cards>'+g.c.map((c,j)=>'<div style="'+(j===i?'outline:2px solid gold;border-radius:7px':'')+'">'+card(c,j)+'</div>').join('')+[...suits].map(s=>'<div class=pick>'+[...ranks].reverse().map(r=>'<button class="'+('♥♦'.includes(s)?'red':'')+'" '+(g.c.includes(r+s)?'disabled':'')+' onclick="put('+i+',\''+r+s+'\')">'+(r==='T'?'10':r)+s+'</button>').join('')+'</div>').join('')+btn('Clear slot','put('+i+',null)')+' '+btn('Done','modal.close()','gold'))
}
function put(i,c){let before=g.c.slice(2).filter(Boolean).length;change(()=>{g.c[i]=c||'';if(c&&i>=2)g.onlyBlinds=false;if(c&&i>=2&&before>=2&&g.c.slice(2).filter(Boolean).length>before){g.onlyBlinds=false;clearActions()}});if(c&&i<6&&!g.c[i+1]&&i!==1)pick(i+1)}
render()
function scan(start){
 let i=g.c.findIndex((x,j)=>!x&&j>=start&&j<(start?7:2))
 if(i<0)i=start
 show('Scan '+(start?'board':'private cards'),'<p>Experimental · Center one upright card corner in the frame. Fill the upper half with the rank and the lower half with the suit.</p><select id=slot>'+g.c.map((x,j)=>j>=start&&j<(start?7:2)?'<option value='+j+' '+(i===j?'selected':'')+'>'+(start?'Board '+(j-1):'Private '+(j+1))+' · '+(x||'Empty')+'</option>':'').join('')+'</select><div style="position:relative;overflow:hidden"><video muted autoplay playsinline id=feed style="width:100%;height:290px;object-fit:cover"></video><div style="position:absolute;top:45px;left:50%;transform:translateX(-50%);width:120px;height:200px;border:2px solid gold;box-shadow:0 0 0 500px #0007"><div style="height:50%;border-bottom:1px dashed gold"></div></div></div><p id=result>Allow camera access to scan locally.</p>'+btn('Read corner','readCard()','gold')+' '+btn('Choose manually','pick(+document.getElementById(&quot;slot&quot;).value)'))
 let video=$('feed')
 function photoMode(){
   if(!video.isConnected)return
   video.outerHTML='<img id=feed alt="Card photo" style="display:block;width:100%;height:290px;object-fit:cover">'
   $('result').innerHTML='Take a photo with the card corner centered, then tap Read corner.<input id=photo type=file accept="image/*" capture=environment>'
   $('photo').onchange=e=>{
     const file=e.target.files[0], image=$('feed')
     if(!file)return
     const url=URL.createObjectURL(file)
     image.onload=image.onerror=()=>URL.revokeObjectURL(url)
     image.src=url
   }
 }
 if(!navigator.mediaDevices?.getUserMedia)return photoMode()
 navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}}).then(s=>{if(!modal.open||!video.isConnected)return s.getTracks().forEach(t=>t.stop());stream=s;video.srcObject=s}).catch(photoMode)
}
function mask(ctx,y){
 let pixels=ctx.getImageData(0,y,120,100).data,points=[],l=120,r=0,t=100,b=0
 for(let i=0;i<12000;i++){
 let x=i%120,h=Math.floor(i/120)
 if(pixels[i*4+1]<120&&x>3&&x<116&&h>2&&h<97){points.push([x,h]);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,h);b=Math.max(b,h)}
 }
 if(points.length<65||points.length>8500)return null
 let a=new Uint8Array(400)
 for(let [x,h] of points)a[Math.floor((h-t)*20/(b-t+1))*20+Math.floor((x-l)*20/(r-l+1))]=1
 return a
}
function readCard(){
 let v=$('feed'),c=document.createElement('canvas');const w=v.videoWidth||v.naturalWidth,h=v.videoHeight||v.naturalHeight;if(!w)return
 c.width=120;c.height=200;let ctx=c.getContext('2d'),z=Math.max(v.clientWidth/w,290/h)
 ctx.drawImage(v,(w-120/z)/2,(h-200/z)/2,120/z,200/z,0,0,120,200)
 function match(a,chars){if(!a)return '';let best=200,res=''
 for(let x of chars)for(let font of ['Georgia','Arial','Times New Roman'])for(let w of ['bold','normal']){
 ctx.fillStyle='white';ctx.fillRect(0,0,120,100);ctx.fillStyle='black';ctx.font=w+' 80px '+font;ctx.textAlign='center';ctx.fillText(x==='T'?'10':x,60,78,108)
 let b=mask(ctx,0);if(!b)continue
 let d=a.reduce((s,v,i)=>s+(v!==b[i]),0);if(d<best){best=d;res=x}
 }return res}
 let a=mask(ctx,0),b=mask(ctx,100),x=match(a,ranks)+match(b,suits)
 $('result').innerHTML=x.length!==2?'Try again with better lighting.':g.c.includes(x)?x+' already selected.':btn('Confirm '+x,"put(+document.getElementById(&quot;slot&quot;).value,'"+x+"')",'gold')+' or retry'
}

// Advice is conditional on the recorded action. It never submits a bet.
function coach(s){
 const hero=g.players[g.hero], field=active(), opponents=field.length-1
 const board=g.c.slice(2).filter(Boolean), street=board.length
 const folds=players().filter(p=>p.fold&&!p.out).length
 const line=(action,reason)=>'<h2>'+action+'</h2><p>'+reason+'</p>'
 if(hero.out||hero.fold)return line(hero.out?'Sitting out':'You folded','No more chips at risk this hand.')
 if(!opponents)return line('Hand won','Everyone else folded. No call is needed.')
 if(!g.c[0]||!g.c[1])return line('Enter your cards','Select both private cards to get a read on this hand.')
 if(street===1||street===2)return line('Complete the flop','Enter all three community cards before deciding.')
 if(!s)return line('Calculating…','Comparing your hand with the remaining field.')
 const [win,tie,loss,equity,report]=s
 const history=g.actions||[]
 const due=Math.max(0,high()-hero.bet), price=pot()+due?100*due/(pot()+due):0
 const canBet=field.some(p=>p!==hero&&p.stack>0)
 const raises=history.filter(a=>a.increase>0)
 const checks=new Set(history.filter(a=>a.kind==='check'&&!g.players[a.i]?.fold&&a.i!==g.hero).map(a=>a.i)).size
 const pressure=raises.length
 const strength=Math.floor(score(g.c.filter(Boolean))/15**5)
 const late=position(g.hero).startsWith('BTN')||position(g.hero)==='CO'
 const summary=(folds?folds+' folded · ':'')+opponents+' opponent'+(opponents===1?'':'s')+' · '+position(g.hero)
 const context='<small>'+summary+'</small>'
 const equityText=equity.toFixed(1)+'% estimated equity'
 const categories=['high card','one pair','two pair','three of a kind','a straight','a flush','a full house','four of a kind','a straight flush']
 const threats=report.losses.map((count,k)=>({count,k})).filter(a=>a.count).sort((a,b)=>b.count-a.count)
 const risk=threats.length?'In losing simulations, the winning hand was most often '+threats.slice(0,2).map(a=>categories[a.k]+' ('+Math.round(100*a.count/report.losses.reduce((a,b)=>a+b))+ '%)').join(' or ')+'.':'No losses in this sample.'
 const draw=report.draw?'<p><em>What helps</em><br>'+report.draw+' Improving doesn’t guarantee a win.</p>':''
 const note='<p><em>What beats you</em><br>'+risk+'</p>'
 const base=100/field.length
 const value=equity>Math.max(62,base+15)+(late?0:4)&&win>50&&(!street||strength>=1)
 const big=equity>Math.max(79,base+30)+Math.min(12,pressure*4)&&win>67&&(!street||strength>=2)
 let play,why
 const streetDone=hero.actedAt===high()&&history.some(a=>a.i===g.hero)
 const allChecks=checks===field.filter(p=>p!==hero&&p.stack).length
 if(g.full&&!hero.stack){play='You’re all in';why=equityText+'. No more chips to commit.'}
 else if(!street&&g.blueAnte&&!g.blindsEnabled&&!high()&&!history.length){
   play='Reveal the flop'
   why='The blue chip covers the flop under your house rule. Enter all three cards before deciding whether to bet.'
 }else if(!g.full){
   play=value?'Bet if checked to':'Check if free'
   why=equityText+'. '+(value?'You’re ahead of much of the random field. A smaller bet can keep weaker hands in.':'Keep the pot small and avoid paying for an uncertain result.')+' Use Full for a call or raise decision.'
 }else if(!hero.stack||(!canBet&&!due)){
   play=hero.stack?'Run out the board':'You’re all in'
   why=equityText+'. No further betting decision is needed.'
 }else if(g.closed||streetDone){
   play=g.closed||field.every(p=>!p.stack||p.actedAt===high())?(street===5?'Showdown':'Deal the next street'):'Wait for action'
   why='You’ve acted. Reassess if someone raises.'
 }else if(due>hero.stack||field.some(p=>!p.stack&&p.total<Math.max(...field.map(q=>q.total)))){
   play='Check side pots'
   why='Different all-in amounts can change which chips you can win. The overall equity alone cannot price this call.'
 }else if(due){
   const minimum=Math.max(g.blindsEnabled?g.bb:1,...raises.map(a=>a.increase),pressure?1:high())
   const target=high()+minimum
   const lastHero=history.findLastIndex(a=>a.i===g.hero)
   const reopened=lastHero<0||history.slice(lastHero+1).some(a=>a.increase>=minimum)
   const canRaise=(pressure||g.blindsEnabled&&high()===g.bb)&&reopened&&field.some(p=>p!==hero&&p.stack+p.bet>=target)&&hero.stack+hero.bet>=target
   const stress=pressure&&report.tight!=null?report.tight:null
   const edge=equity-price
   const caution=pressure>=2?' Multiple raises suggest stronger hands than the simulation assumes.':' A bettor may hold a stronger hand than a random opponent.'
   why=money(due)+' to call into '+money(pot())+' needs '+price.toFixed(1)+'% equity if betting ends here. You have '+equity.toFixed(1)+'%.' 
   if(big&&canRaise&&edge>10&&(stress===null||stress>60)){
     play='Raise to '+money(target)
     why+=' Your hand is strong enough to seek value from weaker calls. This is the minimum full raise.'
    }else if(stress!==null&&stress<price&&edge>=0&&(pressure>=2||edge<6)){
     play='Fold'
     why+=' This call relies on enough bluffs. Against a value bettor, the price looks too high.'
   }else if(edge<0||edge<(pressure>=2?8:3)&&pressure&&street!==5){
     play='Fold'
     why+=edge<0?' The price is too high. Saving the call is a good result here.':' The thin edge could disappear with another bet. Keep those chips.' 
   }else{
     play='Call '+money(due)
     why+=edge<3?' This is close. A tight bettor could make folding better.':' The price gives you room to continue without risking a larger raise.'
   }
   if(stress!==null)why+=' If one bettor already has a stronger hand category than the board alone, your equity is '+stress.toFixed(1)+'%.'+(stress<price&&play.startsWith('Call')?' Fold instead if they rarely bluff.':'')
   else if(pressure)why+=caution
 }else if(value&&canBet&&!high()&&pot()){
   const unit=g.chips[2],amount=Math.max(g.blindsEnabled?g.bb:0,unit,Math.round(pot()/2/unit)*unit)
   if(amount<hero.stack&&field.some(p=>p!==hero&&p.stack>=amount)){
     play='Bet '+money(amount)
     why=equityText+'. A roughly half-pot value bet gives weaker hands a reason to call.'
   }else{play='Check';why=equityText+'. Stacks are short. Avoid committing the rest automatically.'}
 }else{
   play=allChecks&&!high()?'Check back':'Check'
   why=equityText+'. '+(street===5?'See the showdown for free if nobody bets.':report.draw?'Take the free card if you can. You still have ways to improve.':'Keep the pot small while you can continue for free.')
 }
 const actionText=pressure?pressure===1?'One bet recorded. ':pressure+' bets or raises recorded. ':checks?checks+(checks===1?' player checked. ':' players checked. '):''
 return context+line(play,actionText+why)+draw+note
}
