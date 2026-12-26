'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../app');
const calls=[],context={drawProp(ctx,p,x,y,s,a){calls.push({p,x,y,s,a,m:ctx.m.slice()});}};
const api=vm.runInNewContext(fs.readFileSync(path.join(root,'pastimes.js'),'utf8')+'\n({drawFishBucket,drawCatch,toBucket,bucketSpot})',context);
function multiply(a,b){return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
const ctx={m:[1,0,0,1,0,0],stack:[],save(){this.stack.push(this.m.slice());},restore(){this.m=this.stack.pop();},translate(x,y){this.m=multiply(this.m,[1,0,0,1,x,y]);},rotate(a){this.m=multiply(this.m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);},scale(x,y){this.m=multiply(this.m,[x,0,0,y,0,0]);}};
let cases=0;
for(const count of [0,1,4,9,12])for(const scale of [-1.15,1.15])for(const angle of [-.6,0,.6]){
 calls.length=0;api.drawFishBucket(ctx,200,350,scale,angle,count);
 const bucket=calls.at(-1),fish=calls.filter(c=>c.p==='fish');assert.equal(bucket.p,'bucket');assert.equal(fish.length,Math.min(count,9));
 for(const f of fish){assert.deepEqual(f.m,bucket.m,'fish must share the bucket transform');assert(Math.abs(f.x)<7 && f.y>=-6 && f.s===.5,'fish must sit down inside the rim');}
 if(count===1)assert.equal(fish[0].x,0,'a single fish should be centered');
 assert.deepEqual(ctx.m,[1,0,0,1,0,0]);assert.equal(ctx.stack.length,0);cases++;
}
let deposited,removed=false;
const scene={x:500,y:390,held:[],bucket:{count:0},*act(){},hold(){},strike(){},play(){},run(){},add(p,x,y,options){return deposited={p,x,y,...options};},to(fish,target){Object.assign(fish,target);return .45;},remove(fish){assert.equal(fish,deposited);removed=true;}};
const deposit=api.toBucket(scene);deposit.next();deposit.next();
assert.equal(scene.bucket.count,0);assert.equal(deposited.clip,api.bucketSpot[1]-18);
assert(deposited.s<0 && deposited.a<-1 && deposited.a>-2,'fish should enter head down');
while(!deposit.next().done){}assert(removed);assert.equal(scene.bucket.count,1);
console.log(cases+' filled-bucket cases and head-first deposit passed.');
