const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx={assert,document:{getElementById:()=>({})},modal:{close(){},showModal(){}},localStorage:{},modes:{},app:{},Worker:class{postMessage(){} terminate(){}}}
vm.runInNewContext(['odds','positions','app'].map(x=>fs.readFileSync('dist/'+x+'.js','utf8')).join('\n')+`
const home=JSON.stringify(g)
g.full=true;startHand()
const inputs={sbInput:{value:.25},bbInput:{value:.50},anteOn:{checked:true},blindOn:{checked:false}}
g.chips.forEach((v,i)=>inputs['v'+i]={value:v/100})
g.players.forEach((p,i)=>{inputs['n'+i]={value:p.name};inputs['b'+i]={value:20}})
const count={value:6}
document.getElementById=id=>inputs[id]||{}
for(const size of [9,2,6]){
 count.value=size;saveSettings()
 assert.equal(players().length,size);assert.equal(pot(),size*25)
 assert.ok(players().every(p=>p.stack===1975))
}
g=JSON.parse(home)
for(let n=2;n<=9;n++){
  g=JSON.parse(home);g.n=n;g.full=true;g.dealer=0;startHand()
  assert.equal(pot(),n*25);assert.equal(high(),0)
  assert.ok(players().every(p=>p.stack===1975&&p.ante===25))
  moveDealer(1);assert.equal(pot(),n*25)
  put(2,'2♠');put(3,'3♠');put(4,'4♠');assert.equal(pot(),n*25)
  pay(0,50);assert.equal(high(),50);assert.equal(pot(),n*25+50)
  back();assert.equal(pot(),n*25)
}
g=JSON.parse(home);g.full=true;g.players[1].stack=0;startHand();assert.equal(pot(),125)
g=JSON.parse(home);g.full=true;g.blindsEnabled=true;startHand();assert.equal(pot(),225)
g=JSON.parse(home);g.blueAnte=false;g.blindsEnabled=true
const base=JSON.stringify(g)
for(let n=2;n<=9;n++){
 for(let d=0;d<n;d++){
  g=JSON.parse(base);g.n=n;g.dealer=d;g.full=true
  startHand()
  assert.equal(g.dealer,d)
  assert.equal(pot(),75)
  assert.equal(g.players[(d+(n===2?0:1))%n].bet,25)
  assert.equal(g.players[(d+(n===2?1:2))%n].bet,50)
  assert.equal(new Set(seats().map(position)).size,n)
  for(let i=0;i<n;i++){
   chooseSeat(i);assert.equal(g.hero,i);assert.equal(g.dealer,d)
   assert.match(app.innerHTML,/seat hero [^>]*left:50%;top:92%/)
   assert.equal(pot(),75)
  }
  moveDealer((d+1)%n)
  assert.equal(pot(),75)
  assert.equal(players().reduce((a,p)=>a+p.stack,0)+pot(),n*2000)
  back();assert.equal(g.dealer,d)
  refundBlinds();startHand();assert.equal(g.dealer,(d+1)%n)
 }
}
g=JSON.parse(base);g.n=2;g.dealer=0;g.full=true;g.players[1].stack=12;startHand()
assert.equal(pot(),37);assert.equal(position(0),'BTN / SB');assert.equal(g.players[1].stack,0)
g=JSON.parse(base);g.dealer=0;startHand();assert.equal(pot(),0);assert.match(positionTip(),/2 players behind/);g.c[2]="Q♣";assert.match(positionTip(),/last/);g.c[2]=""
toggleMode(true);assert.equal(pot(),75);toggleMode(false);assert.equal(pot(),0)
g.full=true;g.players[1].stack=0;startHand();assert.equal(g.dealer,2);assert.equal(position(1),'Out')
g=JSON.parse(home);g.full=true;startHand()
g.c=['A♠','K♠','Q♠','7♥','2♠','','']
players().slice(3).forEach(p=>p.fold=true)
const sample=simulate(g.c,3)
assert.match(sample[4].draw,/9 cards.*19.1%.*35.0%/)
assert.equal(sample[4].losses.reduce((a,b)=>a+b),Math.round(sample[2]*50))
const advice=x=>coach([x,0,100-x,x,{losses:[0,50,0],draw:'',tight:null}])
assert.match(advice(40),/3 folded · 2 opponents/)
assert.match(advice(40),/>Check</)
pay(1,0);pay(2,0);assert.match(advice(40),/Check back/)
pay(1,50);assert.match(advice(40),/Call .0.50/)
assert.match(advice(5),/>Fold</)
g.c=['A♠','K♠','Q♠','J♠','T♠','','']
assert.match(advice(100),/Raise to .1.00/)
pay(0,50);assert.match(advice(100),/Wait for action/)
clearActions();assert.match(advice(100),/Bet .1.25/)
g.c=['2♥','3♦','A♠','K♠','Q♠','J♠','T♠']
const split=simulate(g.c,3)
assert.equal(split[1],100);assert.doesNotMatch(coach(split),/>Bet /)
g.full=false;assert.match(coach(split),/Check if free/)
`,ctx)
console.log('Passed seat, rotation, position, blind and balance checks')
