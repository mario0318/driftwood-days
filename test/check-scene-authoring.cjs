'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = name => fs.readFileSync(path.join(__dirname,`../app/${name}.js`),'utf8');
const switchCases = name => new Set([...source(name).matchAll(/case '([^']+)':/g)].map(match=>match[1]));
const sounds=switchCases('soundscape');
const sprites=switchCases('props');
// props.js draws these too: what keepsake-art.js and quiet-time.js add to keepsakeArt under a name of its own.
for(const file of ['keepsake-art','quiet-time']) for(const [,quoted,plain] of source(file).matchAll(/^keepsakeArt(?:\['([^']+)'\]|\.(\w+))=/gm)) sprites.add(quoted ?? plain);
for(const [,plain] of source('keepsake-art').matchAll(/^  (\w+)\(ctx\b[^)]*\) \{$/gm)) sprites.add(plain);
const context=vm.createContext({});
const {episodes,stories,storyPoses,storySounds,keyframedBeats,addedSceneAction,catalogEffectTime,catalogPolish}=vm.runInContext(
  ['episodes','acting','stories','story-beats','interactions','scene-polish'].map(source).join('\n')+
  '\n({episodes,stories,storyPoses,storySounds,keyframedBeats,addedSceneAction,catalogEffectTime,catalogPolish})',context,
);
const allTitles=new Set(episodes.map(([title])=>title));
const ordered=keys=>keys.every(([at],i)=>Number.isFinite(at) && (i===0 || keys[i-1][0]<at));
assert.equal(episodes.length,111);
assert.equal(episodes.filter(event=>event[6]==='long').length,9);
assert.equal(allTitles.size,episodes.length);
// These say everything themselves, so nothing is put in between.
const whole=['antenna','bucket_gull','crooked_mast','pumpkin_watch','sail_tug','stubborn_kite','kite_retrieve','tiny_catch','courier_turtle',
  'sand_castle_work','crab_antenna','radio_percussion','coconut_pillow','midnight_tea','shark_chess',
  'gambit','tangled_line','coconut_roll','bucket_spill','no_wind','raft_repairs','crab_king','fourth_july','thanksgiving','piano_drop',
  'spirit_level','flag_repair','coconut_delivery','coconut_toss','dear_mainland','return_sender','whistling_shell','drying_day','sand_reign','crab_mimic',
  'first_contact','coconut_liftoff','belt_orion','holiday_lantern','midnight_sandbar','crab_toll','wish_coconut','shell_count','hermit_house','coconut_post'];
assert.equal(catalogPolish.size,95-whole.length);
assert(whole.every(kind=>!catalogPolish.has(kind)));
for(const [title,[kind,poses]] of stories) {
  assert(allTitles.has(title),`Unknown authored scene ${title}`);
  assert(poses.length>1 && poses[0][0]===0 && ordered(poses),`Invalid pose order in ${title}`);
  assert(poses.every(([,pose])=>storyPoses[pose]),`Unknown pose in ${title}`);
  const cues=storySounds[kind];
  assert(cues && ordered(cues),`Missing or unordered sounds for ${title}`);
  for(const [,cue] of cues) assert(sounds.has(cue),`Unknown sound ${cue} in ${title}`);
  const expansion=catalogPolish.get(kind);
  if(expansion) {
    assert(expansion.added>=22,`Too little added action in ${title}`);
    for(const [time,cue] of expansion.cues) {
      assert(Number.isFinite(time) && sounds.has(cue),`Unknown expanded cue ${cue} in ${title}`);
    }
    for(const [time,cue] of cues) {
      assert(expansion.cues.some(([when,name])=>when===time+expansion.offsetAt(time) && name===cue),
        `Missing original cue ${cue} in ${title}`);
    }
    for(const span of expansion.spans) {
      for(let at=span.start+.05;at<span.start+span.duration;at+=.25) {
        const extra=addedSceneAction(kind,at);
        assert(storyPoses[extra.pose] && extra.storyTime===span.at,`Invalid inserted pose or story time in ${title}`);
      }
    }
  } else assert(whole.includes(kind),`Missing expansion for ${title}`);
  for(const sprite of keyframedBeats.get(kind) ?? []) {
    if(sprite.line) continue;
    assert(sprites.has(sprite.p),`Unknown sprite ${sprite.p} in ${title}`);
    if(sprite.k) {
      assert(ordered(sprite.k),`Unordered ${sprite.p} keyframes in ${title}`);
      assert(sprite.k.every(key=>key.slice(0,5).every(Number.isFinite)),`Unresolved anchor for ${sprite.p} in ${title}`);
      if(expansion && Number.isFinite(sprite.until)) {
        const birth=sprite.k[0][0];
        const before={kind,time:birth-.01,elapsed:birth-.01+expansion.offsetAt(birth-.01)};
        assert.equal(catalogEffectTime(sprite,before),before.time,`Early ${sprite.p} in ${title}`);
      }
    }
  }
}
// A splash that has begun goes on by its own clock while he does something in between, whichever scene that is.
let running=0;
for(const [kind,{spans}] of catalogPolish) for(const span of spans) for(const sprite of keyframedBeats.get(kind) ?? []) {
  if(!['burst','splash','puff','drop'].includes(sprite.p) || !(sprite.k?.[0][0]<=span.at) || !(sprite.until>span.at) || !Number.isFinite(sprite.until) || sprite.until-span.at>span.duration) continue;
  running++;
  assert(catalogEffectTime(sprite,{kind,time:span.at,elapsed:span.start+span.duration})>=sprite.until,`The ${sprite.p} in ${kind} should finish during the inserted action`);
}
assert(running>0,'No scene has an effect that runs on through an inserted action');
console.log(`${episodes.length} episodes, ${catalogPolish.size} expanded timelines, and all authored poses, cues and props validated.`);
