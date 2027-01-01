const fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/index.html','utf8').split('<script>')[1].split('// Display')[0];
const rng=Object.create(Math);
let seed=123;
rng.random=()=> (seed=seed*16807%2147483647)/2147483647;
new Function('Math',code+`
function evaluate(mode){
  let sum=0,max=0,moves=0,wins=0;
  seed=321;
  for(let i=0;i<100;i++){
    reset();
    let s=observe();
    while(!done){
      const head=body[0],oldFood=food,len=body.length;
      s=step(s,mode,false,mode===0);
      moves++;
      if(mode===0){
        if(distance(head,body[0])!==1||body.indexOf(body[0],1)!==-1||
          body.length!==len+Number(body[0]===oldFood)||
          (food!==oldFood&&body.includes(food)))throw Error('Invalid board');
      }
    }
    if(body.length===N*N) wins++;
    sum+=body.length-5;max=Math.max(max,body.length-5);
  }
  return {mean:sum/100,max,wins,meanMoves:moves/100};
}
console.time('First batch');train(100);console.timeEnd('First batch');
console.time('Remaining training');train(2900);console.timeEnd('Remaining training');
const random=evaluate(1),trained=evaluate(-1),live=evaluate(0);
console.log({random,trained,live});
if(trained.mean<=random.mean+3||live.wins!==100)throw Error('Regression');
`)(rng);

