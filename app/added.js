'use strict';

// Everything new on the island is declared here, with the functions in additions.js.

// Painted private thoughts, used sparingly during his quiet time. These are
// pictures in his imagination, so they have no weight, grip or cast shadow.
for(const [cell,name] of ['shore','supper','self','crab-king','sailing-boot','question','winged-fish','sky-whale','bottle-planet'].entries())
  addObject('thought-'+name,{art:{sheet:'assets/added/thoughts.png',columns:3,rows:3,cell,width:82,anchor:1},light:true});
