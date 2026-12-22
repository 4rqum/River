// Seat numbers stay fixed. Only the rendering rotates around the selected player.
function orderFrom(first, include) {
  return Array.from({length:g.n}, (_,j)=>(first+j)%g.n).filter(i=>include(g.players[i]))
}
function seats() {
  return orderFrom(g.dealer, p=>!p.out)
}
function position(i) {
  const ids=seats(), k=ids.indexOf(i)
  if(k<0)return 'Out'
  if(ids.length===2)return g.blindsEnabled?(k?'BB':'BTN / SB'):(k?'First':'BTN')
  if(k<3&&!g.blindsEnabled)return ['BTN','First','Second'][k]
  if(k<3)return ['BTN','SB','BB'][k]
  if(ids.length-k===1)return 'CO'
  if(ids.length-k===2)return 'HJ'
  return k===3?'UTG':'UTG+'+(k-3)
}
function chooseSeat(i) {
  change(()=>{
    const old=g.players[g.hero]
    if(old.name==='You')old.name='Seat '+(g.hero+1)
    g.hero=i
  })
}
function postBlinds() {
  const ids=seats()
  if(!g.full||ids.length<2||g.demo||pot()||g.c.slice(2).some(Boolean))return
  for(const i of ids){
    const p=g.players[i], pos=position(i)
    const amount=!g.blindsEnabled?0:pos.endsWith('SB')?g.sb:pos==='BB'?g.bb:0
    p.ante=g.blueAnte?Math.min(g.chips[2],p.stack):0
    p.stack-=p.ante
    p.bet=Math.min(amount,p.stack)
    p.total=p.ante+p.bet
    p.stack-=p.bet
  }
  g.onlyBlinds=true
}
function refundBlinds(){
  if(!g.onlyBlinds)return
  players().forEach(p=>{p.stack+=p.total;p.ante=p.bet=p.total=0})
  g.onlyBlinds=false
}
function moveDealer(i){
  if(pot()&&!g.onlyBlinds)return alert('Settle the current bets before moving the dealer.')
  change(()=>{refundBlinds();g.dealer=i;g.fixed=g.demo;postBlinds()})
}
function startHand(){
  g.actions=[];g.closed=false;g.line=[];g.handID=null
  const ids=orderFrom(g.dealer+(g.demo||g.fixed?0:1),p=>!g.full||p.stack>0)
  g.dealer=ids[0]??g.dealer
  g.fixed=false
  g.num=g.demo?1:g.num+1
  g.demo=false
  g.c=Array(7).fill('')
  players().forEach(p=>{p.out=g.full&&!p.stack;p.fold=p.out;p.ante=p.bet=0})
  g.onlyBlinds=false
  postBlinds()
}
function positionTip(){
  const me=g.players[g.hero]
  if(me.fold||active().length<2||g.full&&!me.stack)return ''
  const pre=!g.c.slice(2).some(Boolean),ids=seats()
  const start=pre&&g.blindsEnabled?(ids.length===2?0:3):1
  const order=ids.slice(start).concat(ids.slice(0,start)).filter(i=>{
    const p=g.players[i]
    return !p.fold&&(!g.full||p.stack)
  })
  const after=order.length-1-order.indexOf(g.hero)
  const note=order.length<2?'No other player can bet.':!after?
    'You act last in the initial order. Use the earlier actions to judge whether to bet.':
    pre&&g.blindsEnabled&&ids.length===2?'You act first now and last after the flop.':
    after>=3?'Several players can raise behind you. Be selective with marginal hands.':
    'You have '+after+' player'+(after===1?'':'s')+' behind you in the initial order. Leave room for a raise.'
  return '<p><em>'+position(g.hero)+' · '+(pre?'Pre-flop':'Post-flop')+'</em><br>'+note+'</p>'
}
