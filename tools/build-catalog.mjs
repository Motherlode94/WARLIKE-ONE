// Régénère src/catalog.js depuis une copie de WarLike Engine : node tools/build-catalog.mjs ../WarLike-Engine
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
const engine=process.argv[2];if(!engine)throw Error('Chemin de WarLike Engine requis');
const m={};for(const f of readdirSync(join(engine,'js/assets'))){const s=readFileSync(join(engine,'js/assets',f),'utf8');for(const r of s.matchAll(/"id":"([^"]+)","name":"[^"]*","category":"[^"]*","shape":"glb","url":"\.\/assets\/free\/([^"]+)\.glb"/g))m[r[1]]=r[2]}
const g={};for(const [id,u] of Object.entries(m)){const i=u.lastIndexOf('/');(g[u.slice(0,i)]??=[]).push([id,u.slice(i+1)])}
const out={};for(const [d,l] of Object.entries(g)){const cand={};for(const [id,f] of l)if(id.endsWith(f)){const p=id.slice(0,id.length-f.length);cand[p]=(cand[p]||0)+1}
 const prefix=Object.entries(cand).sort((a,b)=>b[1]-a[1])[0]?.[0]??'',files=[],ex={};for(const [id,f] of l){if(prefix&&id===prefix+f)files.push(f);else ex[id]=f}out[d]=[prefix,files,ex]}
writeFileSync(new URL('../src/catalog.js',import.meta.url),'// Généré depuis le catalogue de WarLike Engine (js/assets/*.js) : identifiant de modèle → chemin dans assets/free.\nexport const CATALOG='+JSON.stringify(out)+';\n');
console.log(Object.keys(m).length+' modèles');
