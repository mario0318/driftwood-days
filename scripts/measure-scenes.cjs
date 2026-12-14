'use strict';

// Lists how long each scene's action runs, which props vanish instead of leaving,
// and which props are drawn in code instead of painted. Run from the project root:
//   node work/measure-scenes.cjs            every scene, shortest first
//   node work/measure-scenes.cjs "Title"    one scene
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'../app',name+'.js'),'utf8');
const {episodes,stories,beatEnd,keyframedBeats,beatOptions,catalogPolish,exitMode}=vm.runInContext(
  ['episodes','acting','stories','story-beats','interactions','scene-polish'].map(source).join('\n')+
  '\n({episodes,stories,beatEnd,keyframedBeats,beatOptions,catalogPolish,exitMode})',vm.createContext({}));
const shore=source('shore'), from=shore.indexOf('const palmRoutes');
const routes=new Map([...shore.slice(from,shore.indexOf(']);',from)).matchAll(/\['([^']+)',\{prop:'[^']+',packAt:([\d.]+)/g)]
  .map(([,title,at])=>[title,Number(at)]));
const atlas=source('atlas');
const painted=new Set([...atlas.slice(atlas.indexOf('worldArtwork')).matchAll(/\['([^']+)',/g)].map(([,name])=>name));
const effects=new Set(['splash','spray','drop','dust','puff','burst','spark','flame','shine','beam','zzz','bang','heart','notes','star']);
const unique=list=>[...new Set(list)].join(', ') || '-';

const rows=episodes.map(([title],index)=>{
  const kind=stories.get(title)?.[0], sprites=keyframedBeats.get(kind), options=beatOptions.get(kind);
  const end=beatEnd(title), pack=options?.palm ? options.pack : routes.get(title);
  const props=(sprites ?? []).filter(({p})=>p && !effects.has(p));
  const expansion=catalogPolish.get(kind);
  const left=props.filter(({k,until,hold,wear})=>k ? (until ?? Infinity)>end : (hold ?? wear)?.[1]>end);
  return {index,title,end:end+(expansion?.added ?? 0),added:expansion?.added,pack,authored:Boolean(sprites),
    faded:unique(props.filter(sprite=>sprite.fade && (!expansion || !exitMode(sprite,end))).map(({p})=>p)),
    left:unique(left.filter(sprite=>!expansion || !exitMode(sprite,end)).map(({p})=>p)),
    exits:unique(props.filter(sprite=>expansion && exitMode(sprite,end)).map(sprite=>sprite.p)),
    drawn:unique((sprites ?? []).filter(({p})=>p && !painted.has(p)).map(({p})=>p))};
});
const wanted=process.argv[2] ? rows.filter(({title})=>title===process.argv[2]) : rows.toSorted((a,b)=>a.end-b.end);
if(!wanted.length) throw Error('No scene called '+process.argv[2]);
for(const row of wanted) {
  console.log(`${row.index} ${row.title}: ${row.end.toFixed(1)} s of action, ${
    row.added ? 'includes '+row.added.toFixed(1)+' s of new action' :
      Number.isFinite(row.pack) ? 'walks back to the palm at '+row.pack+' s' : 'ends on the beach'}`);
  if(!row.authored) {console.log('   drawn by hand in stories.js, so check its props by eye');continue;}
  console.log('   fade out mid-scene: '+row.faded);
  console.log('   explicit exit animation: '+row.exits);
  console.log('   held or worn at the last original beat: '+row.left);
  console.log('   drawn in code: '+row.drawn);
}
if(!process.argv[2]) {
  const ends=wanted.map(({end})=>end);
  console.log(`\n${rows.length} scenes. Action: shortest ${ends[0].toFixed(1)} s, median ${
    ends[ends.length>>1].toFixed(1)} s, longest ${ends.at(-1).toFixed(1)} s.`);
}
