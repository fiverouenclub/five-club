const assert=require('node:assert/strict'),studio=require('./club-card-studio.js');
const s=[85,88,75,82,40,78];assert.equal(studio.gen('BU',s,null,0),82);assert.equal(studio.gen('DC',s,null,0),64);
const details=[99,90,80,40,50,60,10,20,30,40,50,60,70,80,90,1,2,3];
assert.deepEqual(studio.ratings(s,details,0),[91,49,19,49,79,2]);assert.deepEqual(studio.ratings([99,98,97,96,95,94],null,10),[99,99,99,99,99,99]);
for(const [p,w] of Object.entries(studio.WEIGHTS)){assert.equal(w.reduce((a,b)=>a+b),100);assert.equal(studio.gen(p,[99,99,99,99,99,99],null,0),99);assert.equal(studio.gen(p,[0,0,0,0,0,0],null,0),0)}
assert.equal(studio.legacyPosition('ATT'),'BU');assert.equal(studio.legacyPosition('GK'),'GB');assert.equal(studio.groups('GB')[0][1],'PLG');assert.equal(Object.keys(studio.PRESETS).length,17);
assert.equal(studio.published({status:'published',published_at:new Date(Date.now()+3600000).toISOString()}),false);assert.equal(studio.published({status:'published',published_at:new Date(Date.now()-1000).toISOString()}),true);
console.log('PASS client formula, all 10 positions, detail, clamp, 17 presets, date visibility');
