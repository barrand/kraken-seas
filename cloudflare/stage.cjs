'use strict';
// Copies only the public browser game files into cloudflare/public for Cloudflare Workers Static Assets.
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'public');
const PUBLIC=['index.html','tome.html','supers.html','sim.js','net.js','room.js','rtc.js','coop.js','render.js','portraits.js','game.js'];
fs.rmSync(OUT,{recursive:true,force:true});
fs.mkdirSync(OUT,{recursive:true});
for(const file of PUBLIC)fs.copyFileSync(path.join(ROOT,file),path.join(OUT,file));
console.log('Staged '+PUBLIC.length+' files into cloudflare/public');
