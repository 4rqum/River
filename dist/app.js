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
 modes.innerHTML=['Quick','Full'].map((x,i)=>btn(x,'toggleMode('+!!i+')',g.full===!!i?'on':'')).join('')+btn('Practice','enterPractice()')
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
 if(!$('panel'))return
 let s=stats,fmt=i=>s?s[i].toFixed(1)+'%':'—',hand=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'][Math.floor(score(g.c.filter(Boolean))/15**5)]
 $('panel').innerHTML='<div class="coach"><em>✦ &nbsp;River coach</em>'+coach(s)+'<small>5,000 simulated deals · Opponent cards unknown.</small></div><hr><h2>Hand odds</h2><div class=ring style="background:conic-gradient(#57d6ac '+(s?s[0]:0)+'%,#edc885 0 '+(s?s[0]+s[1]:0)+'%,#354047 0)"><div><b>'+fmt(0)+'</b><small>Win chance</small></div></div>'+['Win','Tie','Loss'].map((x,i)=>'<div class=line><i style="background:'+['#57d6ac','#edc885','#53616a'][i]+'"></i>'+x+'<b class=push>'+fmt(i)+'</b></div>').join('')+'<hr><small>Current hand</small><h2>'+(g.c[0]&&g.c[1]?hand:'—')+'</h2>'+(g.full?'<hr>'+btn('End betting round','roundEnd()')+' '+btn('Award pot','award()'):'')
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
 show(esc(p.name)+' · '+position(i),'<div class=row>'+(i!==g.hero?btn('This is me','chooseSeat('+i+')'):'')+(i!==g.dealer&&!p.out?btn('Set dealer','moveDealer('+i+')'):'')+'</div><p>'+(g.full?money(p.stack)+' left'+(p.ante?' · '+money(p.ante)+' ante':'')+' · '+money(p.bet)+' this round':'Seat '+(i+1))+'</p><div class=row>'+(!p.out&&(p.fold||active().length>1)?btn(p.fold?'Return to hand':'Fold','change(()=>g.players['+i+'].fold='+!p.fold+')','gold'):'')+(g.full&&!p.fold&&p.stack?btn(due?'Call '+money(due):'Check','pay('+i+','+due+')')+btn('All in','pay('+i+','+p.stack+')')+'</div><p>Tap chips to add to this bet</p><div class=row>'+g.chips.map((x,j)=>'<button class=chip style="background:'+colors[j]+'" onclick="amount+='+x+';sum.textContent=money(amount)">'+money(x).replace('.00','')+'</button>').join('')+'</div><h2 id=sum>$0.00</h2><div class=row>'+btn('Clear','seat('+i+')')+btn('Add to pot','pay('+i+',amount)','gold'):'')+'</div>'+readMenu(i))
}
function pay(i,v){let p=g.players[i];if(v>p.stack||p.bet+v<high()&&v<p.stack)return alert('Check the stack and amount to call.');change(()=>{const old=high(),increase=Math.max(0,p.bet+v-old)
 g.actions??=[]
 g.handID??=Date.now()+'-'+Math.random()
 g.line??=[]
 const previous=i===g.hero&&stats?coach(stats):''
 const prior=previous.match(/<h2>([^<]+)<\/h2>/)?.[1]
 const reason=previous.match(/<\/strong>([^<]*)<\/p>/)?.[1]||''
 const entry={reason,advice:prior?myPlay(prior):null,cards:g.c.join(),i,increase,player:profileKey(i),street:g.c.slice(2).filter(Boolean).length,potBefore:pot(),to:p.bet+v,kind:increase?(old?'raise':'bet'):v?'call':'check'}
 g.actions.push(entry);g.line.push(entry)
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

// Practice is deliberately separate from g, the saved live table.
let lesson=null, queue=[], attempts=0, correct=0, streak=0
// Pot includes the current bet. Prices and bet targets are in cents.
// Each row describes one plausible holding, its weight and response to aggression.
const exercises=[
 ['A♠ K♠','Q♠ 7♥ 2♠ 8♠ K♥',600,0,300,
  'Casey checks the river. Assume a lower flush 40% of the time, two pair 30% and a missed draw otherwise. Only the flush and two pair call $3.',
  'You have the nuts. Casey’s check doesn’t prove a bluff. Betting gives a smaller flush or two pair a chance to pay you.',
  [['J♠ T♠',4,true],['K♦ Q♦',3,true],['J♥ T♥',3,false]]],
 ['Q♥ J♣','Q♠ 7♠ 2♥ 4♣ 9♦',675,225,0,
  'Four players folded. Alex fired three times, ending with $2.25 all in. In this exercise, half of these river bets are missed spade draws and half are sets.',
  'Your queens beat the missed draws. You don’t need to be right every time to call profitably.',
  [['A♠ K♠',3],['K♠ T♠',2],['7♦ 7♣',5]]],
 ['K♦ 9♥','K♠ 8♣ 5♠ 3♦ 2♣',900,450,0,
  'Sam shoves the river for the size of the pot. Assume 85% of these bets are two pair or better and 15% are missed draws.',
  'Top pair looks attractive, but very few worse hands take this line. Count the bluffs before paying off a large bet.',
  [['8♥ 8♦',45],['K♣ 8♦',40],['Q♠ J♠',15]]],
 ['A♥ 4♥','K♥ 9♣ 2♥ 7♠',700,100,0,
  'Taylor is all in on the turn. You put them on a pair of kings or a set of nines, equally likely. One card remains.',
  'Your heart draw gets a low price. An ace can also win against one pair, while a paired board can give a set a full house.',
  [['K♣ Q♦',1],['9♦ 9♠',1]]],
 ['8♣ 7♣','6♦ 9♥ K♠ 2♣',1200,600,0,
  'Jordan moves all in on the turn. Assume an overpair or three kings with equal likelihood. You have an open-ended straight draw.',
  'A five or ten makes your straight. With just one card left, chasing eight outs at this price costs chips over time.',
  [['A♣ A♦',1],['K♦ K♥',1]]],
 ['A♠ 5♠','Q♠ 8♦ 2♠',800,200,0,
  'Casey shoves the flop. Assume top pair three quarters of the time and a set the rest. Both turn and river will be dealt.',
  'Two cards to come give your ace-high flush draw room to improve. Against a set, a flush can still lose to a full house.',
  [['Q♥ J♦',3],['8♣ 8♥',1]]],
 ['J♦ T♦','A♠ K♥ 4♣',1200,600,0,
  'Alex shoves the flop. Assume aces and kings or a set of fours, equally often. No more betting is possible.',
  'A queen makes the best straight, but you are paying a high price for a narrow draw. A strong-looking finish is only useful if it arrives often enough.',
  [['A♥ K♠',1],['4♦ 4♥',1]]],
 ['A♣ K♣','Q♣ 8♣ 2♥ 4♦ 6♣',600,0,300,
  'Sam checks the river. They have a lower flush 60% of the time and a pair otherwise. The flush calls a half-pot bet. The pair folds.',
  'You have the best possible flush on an unpaired board. Checking misses chips from weaker flushes that will call.',
  [['J♣ T♣',6,true],['Q♥ J♠',4,false]]],
 ['9♥ 9♦','Q♠ 7♣ 3♥ 2♦ K♣',500,0,250,
  'Taylor checks. Half their hands are missed draws that fold to a bet. The other half are pairs of queens or kings that always call.',
  'Your nines already beat the hands that fold. A bet only puts more chips in against hands that beat you.',
  [['6♠ 5♠',5,false],['Q♥ J♥',3,true],['K♦ J♠',2,true]]],
 ['J♠ T♠','A♦ 9♣ 5♣ 3♥ 2♦',600,0,300,
  'Jordan checks the river. Assume they fold a pair of nines 60% of the time and call with an ace the other 40%. You cannot win by checking.',
  'A half-pot bluff needs folds more than one time in three. This works because of the assumed folds, not because jack high is strong.',
  [['9♥ 8♠',6,false],['A♠ Q♣',4,true]]],
 ['K♣ K♥','K♦ 8♥ 8♠ 3♣ 2♦',800,200,600,
  'Casey bets $2. You put them on three eights 70% of the time and a bluff otherwise. Trips calls a raise to $6. Bluffs fold. No re-raises.',
  'Kings full beats both hands. Raising gets paid by trips and wins the existing pot against bluffs.',
  [['A♣ 8♦',7,true],['Q♥ J♥',3,false]]],
 ['A♦ Q♣','Q♥ 8♠ 4♠ 2♣ 7♦',800,200,600,
  'Alex bets $2. Assume 45% missed spades and 55% sets. Missed draws fold to $6 and sets call. No re-raises.',
  'Your pair catches the bluffs. Raising drives out the hands you beat and risks extra chips against the sets.',
  [['A♠ J♠',45,false],['8♦ 8♣',55,true]]]
]
function shuffled(items){
 const a=items.slice()
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function dealLesson(index,original=false){
 if(index===undefined){
   if(!queue.length){
     queue=shuffled(exercises.map((_,i)=>i))
     if(queue.at(-1)===lesson?.index)queue.unshift(queue.pop())
   }
   index=queue.pop()
 }
 const [hole,board,pot,call,target,story,reason,range]=exercises[index]
 const suitMap=original?[...suits]:shuffled([...suits])
 const remap=cards=>cards.split(' ').map(c=>c[0]+suitMap[suits.indexOf(c[1])])
 const suitNames=['spade','heart','diamond','club']
 const description=story.replace(/spade|heart|diamond|club/g,x=>suitNames[suits.indexOf(suitMap[suitNames.indexOf(x)])])
 const total=range.reduce((sum,r)=>sum+r[1],0)
 let roll=Math.random()*total
 const rows=range.map(([cards,weight,calls])=>({cards:remap(cards),weight:weight/total,calls}))
 const actual=rows.find(r=>(roll-=r.weight*total)<0)||rows.at(-1)
 const hero=remap(hole),community=remap(board)
 const runout=shuffled(deck.filter(c=>![...hero,...community,...actual.cards].includes(c))).slice(0,5-community.length)
 return {index,original,hero,community,pot,call,target,story:description,reason:reason.replace(/spade|heart|diamond|club/g,x=>suitNames[suits.indexOf(suitMap[suitNames.indexOf(x)])]),rows,actual,runout,name:story.startsWith('Four')?'Alex':story.split(' ')[0]}
}
function shareAt(q,row,board){
 const a=score([...q.hero,...board]),b=score([...row.cards,...board])
 return a===b?0.5:a>b?1:0
}
// Grade before revealing the deal. Enumerate all runouts per candidate hand.
function reviewLesson(q){
 const values=q.call?{Fold:0,Call:0}:{Check:0}
 const aggressive=q.call?'Raise':'Bet'
 if(q.target)values[aggressive]=0
 let equity=0
 for(const row of q.rows){
   const left=deck.filter(c=>![...q.hero,...q.community,...row.cards].includes(c))
   let sum=0,n=0
   function visit(board,start){
     if(board.length===5){sum+=shareAt(q,row,board);n++;return}
     for(let i=start;i<left.length;i++)visit([...board,left[i]],i+1)
   }
   visit(q.community,0)
   const share=sum/n
   equity+=share*row.weight
   if(q.target)values[aggressive]+=row.weight*(row.calls?share*(q.pot+2*q.target-q.call)-q.target:q.pot)
 }
 if(q.call)values.Call=equity*(q.pot+q.call)-q.call
 else values.Check=equity*q.pot
 const best=Object.keys(values).sort((a,b)=>values[b]-values[a])[0]
 return {best,values,equity}
}
function practiceLabel(q,x){
 if(x==='Call')return 'Call '+money(q.call)
 if(x==='Raise')return 'Raise to '+money(q.target)
 if(x==='Bet')return 'Bet '+money(q.target)
 return x
}
function practiceAction(choice){
 if(!lesson||lesson.review)return
 const review=reviewLesson(lesson)
 if(!Object.hasOwn(review.values,choice))return
 lesson.review=review;lesson.choice=choice;attempts++
 if(review.best===choice){correct++;streak++}else streak=0
 showPractice()
}
function enterPractice(){
 worker?.terminate();key=null;stats=null
 if(!lesson)lesson=dealLesson()
 showPractice()
}
function leavePractice(){
 document.body.classList.remove('training')
 render()
}
function nextPractice(){lesson=dealLesson();showPractice()}
function showPractice(){
 document.body.classList.add('training')
 modes.innerHTML=btn('Live table','leavePractice()')+btn('Practice','enterPractice()','on')
 const q=lesson,r=q.review,street=['','','','Flop','Turn','River'][q.community.length]
 const display=x=>card(x,0).replace('onclick="pick(0)"','tabindex="-1" aria-disabled="true"')
 const row=a=>'<div class=cards>'+a.map(display).join('')+'</div>'
 const board=q.community.concat(r?q.runout:[]);while(board.length<5)board.push('')
 const choices=q.call?['Fold','Call']:['Check']
 if(q.target)choices.push(q.call?'Raise':'Bet')
 const practiceFacts=boardFacts(q.hero,q.community)
 const hint=()=>{const best=reviewLesson(q).best;return '<b>'+myPlay(practiceLabel(q,best))+'.</b> '+q.reason+' You have '+practiceFacts.hand+'. '+practiceFacts.texture}
 let panel='<span class=label>Your decision</span><h2>'+street+' · Heads up</h2><p>'+q.story+'</p><div class=options>'+choices.map(x=>btn(practiceLabel(q,x),"practiceAction('"+x+"')")).join('')+'</div><p><small>Choose the highest average return. All chips are simulated.</small></p><details '+(q.original?'open':'')+'><summary>What would you do?</summary><p>'+hint()+'</p></details>'
 if(r){
   const hit=r.best===q.choice,share=shareAt(q,q.actual,board)
   const folded=q.choice==='Fold',wonByFold=['Bet','Raise'].includes(q.choice)&&!q.actual.calls
   const outcome=folded?'You folded. At showdown you would have '+(share===1?'won':share?'split':'lost')+'.':wonByFold?q.name+' folded to your '+q.choice.toLowerCase()+'.':share===1?'You won this deal.':share?'You split the pot.':'You lost this deal.'
   const ev=v=>(v<0?'−':v>0?'+':'')+money(Math.abs(v))
   panel='<span class=label>River coach</span><h2>'+myPlay(practiceLabel(q,r.best))+'</h2><p>'+(hit?'Good decision. ':'You chose '+practiceLabel(q,q.choice)+'. ')+q.reason+' You had '+practiceFacts.hand+'. '+practiceFacts.texture+'</p><p>'+ (q.call?'You need '+(100*q.call/(q.pot+q.call)).toFixed(1)+'% equity to call. ':'')+'Your equity against the assumed hands was '+(100*r.equity).toFixed(1)+'%.</p><small>Average return from this decision</small>'+choices.map(x=>'<div class=line>'+practiceLabel(q,x)+'<b class=push style="color:'+(x===r.best?'#70dfb4':'inherit')+'">'+ev(r.values[x])+'</b></div>').join('')+'<hr><p>'+q.name+' held '+q.actual.cards.join(' ')+'. '+outcome+'</p>'+btn('Next hand','nextPractice()','gold')+'<details><summary>Review the scenario</summary><p>'+q.story+'</p>'+q.rows.map(a=>'<p>'+a.cards.join(' ')+' · '+Math.round(100*a.weight)+'%</p>').join('')+'</details>'
 }
 app.innerHTML='<nav><h1>Practice</h1><small>Session · '+correct+'/'+attempts+' correct · '+streak+' streak</small><div class=push></div>'+btn('Exit','leavePractice()')+'</nav><div class=layout><article><div class=arena><div class=felt></div><div class=rival><b>'+q.name+'</b>'+(r?row(q.actual.cards):'<div class=backs><i></i><i></i></div>')+'</div><div class=center><span class=label>'+(r?'Runout':street)+'</span>'+row(board)+'<b>Pot before decision · '+money(q.pot)+'</b></div><div class=me>'+row(q.hero)+'<small>You · Button</small></div></div></article><aside aria-live=polite>'+panel+'</aside></div>'
}

render()
if(typeof location!=='undefined'&&location.hash==='#practice')enterPractice()
if(typeof location!=='undefined'&&location.search==='?casey'){
 lesson=dealLesson(0,true);enterPractice()
}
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
// Board facts use every legal opponent holding, independently of the simulated odds.
function boardFacts(hole,board){
 const cards=hole.concat(board),left=deck.filter(c=>!cards.includes(c))
 const my=score(cards),unit=15**5,k=Math.floor(my/unit)
 const rank=['','','two','three','four','five','six','seven','eight','nine','ten','jack','queen','king','ace']
 const plural=x=>rank[x]+(x===6?'es':'s')
 const top=Math.floor(my/15**4)%15,second=Math.floor(my/15**3)%15
 const hand=[rank[top]+' high','a pair of '+plural(top),'two pair, '+plural(top)+' and '+plural(second),'three '+plural(top),'a '+rank[top]+'-high straight','a '+rank[top]+'-high flush','a full house, '+plural(top)+' over '+plural(second),'four '+plural(top),'a '+rank[top]+'-high straight flush'][k].replace(/^a ace/,'an ace').replace(/^a eight/,'an eight')
 const winners=new Map()
 let beat=0,tie=0,total=0
 for(let i=0;i<left.length;i++)for(let j=0;j<i;j++){
   const other=score(board.concat(left[i],left[j]))
   total++
   if(other===my)tie++
   if(other>my){
     beat++
     const cat=Math.floor(other/unit)
     if(!winners.has(cat))winners.set(cat,left[i]+' '+left[j])
   }
 }
 const flush=[...suits].find(s=>board.filter(c=>c[1]===s).length>=3)
 const seq='A23456789TJQKA'
 const runs=[]
 for(let i=0;i<10;i++){
   const need=[...seq.slice(i,i+5)].filter(r=>!board.some(c=>c[0]===r))
   if(need.length<=2&&need.every(r=>left.some(c=>c[0]===r)))runs.push(need)
 }
 const paired=new Set(board.map(c=>c[0])).size<board.length
 const now=board.length<5?' yet':''
 let texture=!flush&&!runs.length?'No opponent can make a straight or flush'+now+'.':
   (flush?'A '+flush+' flush is possible. ':'No flush is possible'+now+'. ')+
   (!runs.length?'No straight is possible'+now+'.':runs[0].length?'A straight is possible with '+runs[0].join(' and ')+'.':'The board makes a straight.')
 if(!paired&&board.length===5)texture+=' The unpaired board rules out full houses and quads.'
 const locked=!beat&&!tie&&board.length===5
 if(locked&&k===5&&board.filter(c=>c[1]===flush).length===3)texture='A lower flush is possible. '+texture.slice(texture.indexOf('. ')+2)
 const examples=[...winners.entries()].slice(0,2).map(([cat,c])=>c+' ('+['high card','pair','two pair','trips','straight','flush','full house','quads','straight flush'][cat]+')')
 const detail=locked?'You beat all '+total+' possible opposing hands.':tie===total?'Everyone plays the board.':!beat?'Nobody is ahead, but a tie is possible.':'Hands ahead of you'+(now?' right now':'')+' include '+examples.join(' and ')+'.'
 return {hand,locked,shared:tie===total,k,beat,tie,total,texture,detail}
}
function myPlay(play){
 return 'I’d '+play.charAt(0).toLowerCase()+play.slice(1)
}
function reviewText(f,history,hero,opponents,street){
 const action=history.filter(a=>a.i===g.hero).at(-1)
 const villain=opponents.length===1?esc(opponents[0].name):'An opponent'
 const prefix=street===5?'Betting is over. Show your cards. ':'This round is over. '
 if(f.shared&&street===5)return prefix+'The board plays for everyone. Split the pot among the remaining players.'
 if(f.locked){
   if(action?.kind==='check'||!action&&!history.some(a=>a.increase)){
     const unit=g.chips[2],size=Math.min(hero.stack,Math.max(...opponents.map(p=>p.stack)),Math.max(unit,Math.round(pot()/2/unit)*unit))
     if(size&&pot())return prefix+'You have the nuts. '+(history.some(a=>a.kind==='check'&&a.i!==g.hero)?villain+' checked. That alone tells us little about their hand. ':'')+'I’d have bet '+money(size)+' into '+money(pot())+' for value when action was open. '+villain+' could call with '+(f.k===5?'a lower flush or two pair.':'a weaker hand.')
   }
   return prefix+'You have the nuts. No one can beat or tie you.'+(action?.kind==='call'?' If a raise was still legal, I’d have raised for value.':action?.kind==='bet'||action?.kind==='raise'?' I like your '+action.kind+' to '+money(action.to)+'. You gave a weaker hand a chance to pay you.':'')
 }
 if(action?.advice&&action.cards===g.c.join())return prefix+'My recommendation before your '+action.kind+' was to '+esc(action.advice.replace(/^I’d /,''))+'. '+esc(action.reason||'')
 return prefix+'You hold '+f.hand+'. '+(action?.kind==='check'?'I’d take the free showdown with a marginal hand when worse hands are unlikely to call.':'Compare your hand with the hands below before awarding the pot.')
}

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
 const history=g.closed?(g.line||[]).filter(a=>a.street===street):g.actions||[]
 const facts=street>=3?boardFacts(g.c.slice(0,2),board):null
 const rivals=field.filter(p=>p!==hero)
 const lastCheck=history.filter(a=>a.kind==='check'&&a.i!==g.hero&&!g.players[a.i]?.fold).at(-1)
 const checkedBy=lastCheck?esc(g.players[lastCheck.i].name):''
 const factsHTML=facts?'<p><em>Your hand</em><br>'+g.c.slice(0,2).join(' ')+' gives you '+facts.hand+'. '+facts.texture+' '+facts.detail+'</p>':''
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
 const note=factsHTML+(facts?.locked||facts?.shared||street===5&&!facts?.beat?'':'<p><em>Showdown risk</em><br>'+risk+'</p>')
 const base=100/field.length
 const value=facts?.locked||equity>Math.max(62,base+15)+(late?0:4)&&win>50&&(!street||strength>=1)
 const big=facts?.locked||equity>Math.max(79,base+30)+Math.min(12,pressure*4)&&win>67&&(!street||strength>=2)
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
   why=play==='Wait for action'?'Wait for the remaining players. '+(facts?.locked?'If someone bets, I’d raise for value if allowed.':'Revisit the price if someone bets.') :facts?reviewText(facts,history,hero,rivals,street):'Move to the next street.'
 }else if(facts?.shared&&street===5){
   play=due?'Call '+money(Math.min(due,hero.stack)):'Check'
   why='Everyone plays the same five cards. I’d stay in for my share. A raise cannot get called by worse.'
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
   why=money(due)+' to call into '+money(pot())+' needs '+price.toFixed(1)+'% equity if betting ends here. Against random hands you have '+equity.toFixed(1)+'%.'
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
   if(facts?.locked)why='You have the nuts. '+(play.startsWith('Raise')?'I’d raise for value because weaker hands can call.':'Call to take the pot if raising is unavailable.')
   else if(stress!==null)why+=' If one bettor already has a stronger hand category than the board alone, your equity is '+stress.toFixed(1)+'%.'+(stress<price&&play.startsWith('Call')?' Fold instead if they rarely bluff.':'')
   else if(pressure)why+=caution
 }else if(value&&canBet&&!high()&&pot()){
   const unit=g.chips[2],amount=Math.max(g.blindsEnabled?g.bb:0,unit,Math.round(pot()/2/unit)*unit)
   if(facts?.locked){
     const size=Math.min(amount,hero.stack,Math.max(...rivals.map(p=>p.stack)))
     play='Bet '+money(size)
     why='You have the nuts. '+(checkedBy?checkedBy+' checked. A check alone doesn’t show a bluff. ':'')+'I’d bet for value into '+money(pot())+' to get called by '+(strength===5?'a lower flush or two pair':'a weaker hand')+'. Checking back ends the hand without giving them a chance to pay you.'
   }else if(amount<hero.stack&&field.some(p=>p!==hero&&p.stack>=amount)){
     play='Bet '+money(amount)
     why=equityText+'. A roughly half-pot value bet gives weaker hands a reason to call.'
   }else{play='Check';why=equityText+'. Stacks are short. Avoid committing the rest automatically.'}
 }else{
   play=allChecks&&!high()?'Check back':'Check'
   why=equityText+'. '+(street===5?'See the showdown for free if nobody bets.':report.draw?'Take the free card if you can. You still have ways to improve.':'Keep the pot small while you can continue for free.')
 }

 const bettor=raises.at(-1)
 let read=''
 if(g.full&&due&&!facts?.locked&&!facts?.shared&&bettor?.player&&bettor.i!==g.hero&&!g.players[bettor.i].fold&&bettor.player===profileKey(bettor.i)&&players().filter((_,j)=>profileKey(j)===bettor.player).length===1&&/^(Call|Fold|Raise)/.test(play)){
   const result=opponentRead(bettor,board,price,strength,due,play)
   if(result.decision&&!facts?.locked&&!facts?.shared){
     play=result.decision
     why='I’d '+(play==='Fold'?'save the call':'call without raising')+' if this player bets like the hands you’ve tagged. Against random hands your equity is '+equity.toFixed(1)+'%.'
   }
   read='<p><em>My read</em><br>'+result.text+'</p>'
 }
 const actionable=/^(Check$|Check back|Check if free|Call|Bet |Raise|Fold)/.test(play)
 const lead=actionable?'<small>My play</small>':''
 const personal=actionable?'<strong style="font:inherit;font-weight:650;color:#fff">'+myPlay(play)+'. </strong>':''
 const checkRead=checkedBy&&!due&&!pressure&&actionable&&!facts?.locked?checkedBy+' checked. That can mean weakness or a trap. A check alone isn’t a bluff. ':''
 const recap=play==='Wait for action'&&history.findLast(a=>a.i===g.hero)?.advice
 const earlier=recap?' My recommendation was to '+esc(recap.replace(/^I’d /,''))+'. '+esc(history.findLast(a=>a.i===g.hero)?.reason||''):''
 return context+lead+'<h2>'+play+'</h2><p>'+personal+checkRead+why+earlier+'</p>'+read+draw+note
}

// Only user-labelled shown bets enter the player's history. Uncalled bets stay unknown.
function profileKey(i){return 'player:'+g.players[i].name.trim().toLowerCase()}
function comparable(a){
 return a.street+'-'+a.kind+'-'+(a.potBefore?(a.increase/a.potBefore<=0.5?'small':a.increase/a.potBefore<=1?'medium':'large'):'open')
}
function lastWager(i){
 return (g.line||[]).filter(a=>a.i===i&&a.increase&&a.player===profileKey(i)).at(-1)
}
function samples(a){
 return (g.reads?.[a.player]||[]).filter(r=>r.hand!==g.handID&&r.group===comparable(a))
}
function tagWager(i,tag){
 const a=lastWager(i)
 if(!a||!g.handID)return
 change(()=>{
   g.reads??={}
   const past=(g.reads[a.player]||[]).filter(r=>r.hand!==g.handID)
   if(tag)past.push({hand:g.handID,group:comparable(a),tag:tag===1?'bluff':'value'})
   g.reads[a.player]=past.slice(-250)
 })
}
function readMenu(i){
 if(!g.full||i===g.hero)return ''
 if(players().filter((_,j)=>profileKey(j)===profileKey(i)).length>1)return '<p>Use unique player names in Settings to track reads.</p>'
 const a=lastWager(i),known=g.reads?.[profileKey(i)]||[]
 const seen=known.filter(r=>r.tag==='bluff').length
 let html='<hr><small>Shown bets for '+esc(g.players[i].name)+' · '+seen+' bluffs in '+known.length+' tagged hands</small>'
 if(!a||!g.handID)return html
 const current=known.find(r=>r.hand===g.handID)
 const street=['Pre-flop','','','Flop','Turn','River'][a.street]
 return html+'<p>'+street+' '+a.kind+' to '+money(a.to)+'. '+(current?'Marked as '+current.tag+'. ':'')+'Only tag a hand you saw. Leave uncertain hands unmarked.</p><div class=row>'+
 btn('Shown bluff','tagWager('+i+',1)')+btn('Shown value','tagWager('+i+',2)')+(current?btn('Clear tag','tagWager('+i+',0)'):'')+'</div>'
}
function describeBoard(board){
 const hole=g.c.slice(0,2)
 const count=(cards,s)=>cards.filter(x=>x[1]===s).length
 const facts=[]
 for(const s of suits){
   const n=count(board,s),held=count(hole,s)
   if(board.length===5&&n===2&&count(board.slice(0,4),s)===2){
     facts.push('The '+s+' flush draw missed. '+(held?'You hold '+hole.filter(x=>x[1]===s).join(' and ')+', which removes some missed draws they could bluff with.':'Neither of your cards blocks those missed draws.'))
   }
   if(n>=3&&n<5){
     const top=[...ranks].reverse().find(r=>!board.includes(r+s))
     if(n+held>=5)facts.push('You made a '+s+' flush. '+(hole.includes(top+s)?'You hold the highest available '+s+'.':'A higher flush may still be possible.'))
     else facts.push('A flush is possible. '+(hole.includes(top+s)?'You hold '+top+s+', blocking the highest flush.':'You need to account for '+s+' hands.'))
   }
 }
 if(board.length===5){
   const ranksOnBoard=board.map(x=>x[0])
   if(new Set(ranksOnBoard).size<5)facts.push('The paired board makes full houses possible.')
   if(!facts.length)facts.push('No flush is possible. A bet could still be for value with a pair or better.')
 }
 return facts.slice(0,2).join(' ')
}
function opponentRead(a,board,price,heroClass,due,play){
 const p=g.players[a.i],name=esc(p.name),past=samples(a)
 const bluffs=past.filter(r=>r.tag==='bluff').length
 const earlier=(g.line||[]).filter(b=>b.player===a.player&&b.street<a.street&&b.increase)
 const checked=g.actions.slice(0,g.actions.lastIndexOf(a)).some(b=>b.i===a.i&&b.kind==='check')
 const verb=a.kind==='raise'?(checked?'check-raised':'raised'):'bet'
 let text=name+' '+verb+(a.kind==='raise'?' to ':' ')+money(a.to)+'. '
 if(earlier.length)text+='They also bet or raised earlier ('+[...new Set(earlier.map(b=>['pre-flop','','','flop','turn','river'][b.street]))].join(' and ')+'). '
 text+=describeBoard(board)+' '
 const n=past.length
 if(n)text+='You marked '+bluffs+' of '+n+' similar shown bets as bluffs. '
 if(n<5)text+='Too few shown hands to call this a bluff. After showdown, tap their seat to tag a revealed bet.'
 else if(bluffs*2>n)text+='They’ve shown more bluffs than value in this sample. Shown hands can be biased.'
 else text+='At least half of those shown bets were for value.'
 let decision=''
 // A bluff-catcher must beat the bluffs but lose to the value hands.
 if(board.length===5&&active().length===2&&heroClass===1&&Math.floor(score(board)/15**5)===0&&!play.startsWith('Raise')){
   text+=' If your pair beats only bluffs, you need them to bluff more than '+price.toFixed(1)+'% of the time to profit.'
   if(n>=10){
     const rate=bluffs/n,threshold=price/100
     // Require the 95% Wilson interval to clear the price before changing the play.
     const z=1.96,den=1+z*z/n,mid=(rate+z*z/(2*n))/den
     const spread=z*Math.sqrt(rate*(1-rate)/n+z*z/(4*n*n))/den
     if(mid-spread>threshold)decision='Call '+money(due)
     if(mid+spread<threshold)decision='Fold'
   }
 }
 return {text,decision}
}
