const ranks='23456789TJQKA', suits='♠♥♦♣', deck=Array.from({length:52},(_,i)=>ranks[i%13]+suits[Math.floor(i/13)])
function straight(a){
 let n=0
 for(let i=14;i>=1;i--){
 n=a[i===1?14:i]?n+1:0
 if(n===5)return i+4
 }
 return 0
}
function score(cards){
 let a=Array(15).fill(0),s=[[],[],[],[]],r=[]
 for(let c of cards){let v=ranks.indexOf(c[0])+2;a[v]++;s[suits.indexOf(c[1])].push(v)}
 for(let i=14;i>=2;i--)if(a[i])r.push(i)
 let f=s.find(x=>x.length>=5),t=r.filter(i=>a[i]>=3),p=r.filter(i=>a[i]>=2),q=r.find(i=>a[i]===4)
 let val=(k,...v)=>v.slice(0,5).reduce((x,y,i)=>x+y*15**(4-i),k*15**5)
 if(f){let b=[];f.forEach(i=>b[i]=1);if(straight(b))return val(8,straight(b))}
 if(q)return val(7,q,r.find(i=>i!==q)||0)
 if(t.length&&p.length>1)return val(6,t[0],p.find(i=>i!==t[0]))
 if(f)return val(5,...f.sort((x,y)=>y-x))
 if(straight(a))return val(4,straight(a))
 if(t.length)return val(3,t[0],...r.filter(i=>i!==t[0]))
 if(p.length>1)return val(2,p[0],p[1],r.find(i=>!p.slice(0,2).includes(i))||0)
 if(p.length)return val(1,p[0],...r.filter(i=>i!==p[0]))
 return val(0,...r)
}
function simulate(c,n,N=5000){
 const losses=Array(9).fill(0)
 let tight=0,tightShare=0
 const boardClass=Math.floor(score(c.slice(2).filter(Boolean))/15**5)
 let d=deck.filter(x=>!c.includes(x)),w=0,t=0,e=0,b=c.slice(2).filter(Boolean)
 for(let i=0;i<N;i++){
 let j=0,draw=()=>{let k=j+Math.floor(Math.random()*(d.length-j));[d[j],d[k]]=[d[k],d[j]];return d[j++]}
 let board=b.slice();while(board.length<5)board.push(draw())
 let h=score([...board,c[0],c[1]]),share=1,best=h,hasMadeHand=false
 for(let k=1;k<n;k++){const a=draw(),z=draw()
 if(k===1&&b.length>=3)hasMadeHand=Math.floor(score([...b,a,z])/15**5)>boardClass
 const x=score([...board,a,z]);best=Math.max(best,x);if(x===h)share++}
 if(hasMadeHand){tight++;if(best===h)tightShare+=1/share}
 if(best>h)losses[Math.floor(best/15**5)]++
 else {e+=1/share;if(share===1)w++;else t++}
 }
 return [w,t,N-w-t,e].map(x=>100*x/N).concat([{losses,tight:tight>=150?100*tightShare/tight:null,draw:drawReport(c,d)}])
}
if(typeof document==='undefined')onmessage=m=>postMessage(simulate(...m.data))

// Count possible turn/river combinations exactly, separately from showdown equity.
function drawReport(c,remaining){
 const cards=c.filter(Boolean)
 if(cards.length!==5&&cards.length!==6)return ''
 const category=Math.floor(score(cards)/15**5)
 if(category>=6)return ''
 const suit=[...suits].find(s=>cards.filter(x=>x[1]===s).length===4)
 const patterns=[...'A23456789T'].map((_,i)=>'A23456789TJQKA'.slice(i,i+5))
 const missing=patterns.map(seq=>[...seq].filter(r=>!cards.some(x=>x[0]===r)))
 const ends=new Set(missing.filter(a=>a.length===1).flat())
 const tests=[]
 if(category<5&&suit)tests.push(['a '+suit+' flush',a=>a.some(x=>x[1]===suit)])
 if(category<4&&ends.size)tests.push(['a straight',a=>a.some(x=>ends.has(x[0]))])
 if(category===2||category===3)tests.push(['a full house or better',a=>score(cards.concat(a))>=6*15**5])
 if(!tests.length&&category<=1){
   const unpaired=c.slice(0,2).filter(x=>cards.filter(y=>y[0]===x[0]).length===1)
   if(unpaired.length)tests.push(['a match for '+unpaired.map(x=>x.replace('T','10')).join(' or '),a=>a.some(x=>unpaired.some(y=>x[0]===y[0]))])
 }
 return tests.map(([label,hit])=>{
   let total=0,hits=0
   const next=remaining.filter(x=>hit([x])).length
   if(cards.length===5){
     for(let i=0;i<remaining.length;i++)for(let j=0;j<i;j++){
       total++;if(hit([remaining[i],remaining[j]]))hits++
     }
   }
   return next+' cards give you '+label+' next ('+(100*next/remaining.length).toFixed(1)+'%)'+(total?' · '+(100*hits/total).toFixed(1)+'% by the river':'')+'.'
 }).join(' ')
}
