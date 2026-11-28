export const districts=[
{id:'engine',name:'ENGINE',x:-24,z:-18,color:0x39bfff,repo:'WarLike-Engine'},
{id:'modeliser',name:'MODELISER',x:-24,z:0,color:0x658cff,repo:'WarLike-Modeliser'},
{id:'library',name:'LIBRARY',x:-24,z:18,color:0xffb55c,repo:'WarLike-Library'},
{id:'heart',name:'HEART NEXUS',x:0,z:-28,color:0xff44da,repo:'WarLike-Heart'},
{id:'studio',name:'STUDIO',x:24,z:-18,color:0xee44bb,repo:'WarLike-Studio'},
{id:'business',name:'BUSINESS',x:24,z:18,color:0x45d8ce,repo:'WarLike-Business'}];
export const entrance=d=>({x:d.x+(d.x===0?0:-Math.sign(d.x)*6),z:d.z+(d.x===0?6:0)});
export function nearby(p,r=4){return districts.map(d=>({d,dist:Math.hypot(p.x-entrance(d).x,p.z-entrance(d).z)})).filter(x=>x.dist<=r).sort((a,b)=>a.dist-b.dist)[0]?.d??null}
// Place centrale et végétation : positions fixes, partagées par le rendu et les collisions.
export const plaza={x:0,z:0,r:9,fountain:3.2};
export const trees=[...[-30,-24,-18,-12,-6,6,12,18,24,30].map(x=>({x,z:33})),...[45,135,225,315].map(a=>({x:Math.round(Math.cos(a*Math.PI/180)*12*10)/10,z:Math.round(Math.sin(a*Math.PI/180)*12*10)/10})),{x:-8,z:-31},{x:8,z:-31},{x:-34,z:9},{x:34,z:0},{x:34,z:-6},{x:34,z:6}];
// Grands modèles posés dans la ville (collision circulaire).
export const landmarks=[{id:'mars-habitat',x:-33,z:-33,r:3.2},{id:'industrial-warehouse',x:33,z:-33,r:3.6}];
// Collisions issues de la scène WarLike Engine (boîtes au sol) ; sinon disposition par défaut ci-dessus.
let sceneObstacles=null;
export function useSceneLayout(lay){
  for(const d of districts){const o=lay.districts.find(x=>x.name===d.name);if(o){d.x=o.x;d.z=o.z}}
  sceneObstacles=lay.obstacles.hub.map(o=>({x:o.x,z:o.z,hw:o.w/2+.3,hd:o.d/2+.3,round:o.shape==='cylinder'}));
}
export function resetSceneLayout(){sceneObstacles=null}
const blocked=(x,z,o)=>o.round?Math.hypot((x-o.x)/o.hw,(z-o.z)/o.hd)<1:Math.abs(x-o.x)<o.hw&&Math.abs(z-o.z)<o.hd;
// Obstacles mobiles (voitures en circulation) mis à jour à chaque image.
export const movingObstacles=[];
export function walkable(x,z){if(Math.abs(x)>39||Math.abs(z)>39)return false;
  if(movingObstacles.some(o=>blocked(x,z,o)))return false;
  if(sceneObstacles)return !sceneObstacles.some(o=>blocked(x,z,o));
  return !districts.some(d=>Math.abs(x-d.x)<5.5&&Math.abs(z-d.z)<5.5)&&Math.hypot(x-plaza.x,z-plaza.z)>plaza.fountain&&!trees.some(t=>Math.hypot(x-t.x,z-t.z)<.7)&&!landmarks.some(l=>Math.hypot(x-l.x,z-l.z)<l.r)}
// Chaque district ouvre le site en ligne de son application WarLike.
export const destination=d=>'https://'+d.repo.toLowerCase()+'.pages.dev/';
// Personnages jouables : tous viennent de l'univers WarLike. Chacun appartient à un district
// de l'écosystème, qui décide de son point d'apparition, de son accessoire et de sa balise.
export const gearOf={engine:'helmet',modeliser:'cube',library:'book',heart:'halo',studio:'headset',business:'case'};
export const personas=[
{id:'elias',model:'soldier-male',name:'Elias Mavoko',from:'La Dernière Ligne',role:'Capitaine au siège de Sarne',district:'library',skin:'#5e3b2c',hair:'#17141a',outfit:'#2a2d33',portrait:'library-elias.svg'},
{id:'malik',model:'casual2-male',name:'Malik',from:'Jusqu’à Toi',role:'Père à la recherche de Lina',district:'library',skin:'#5e3b2c',hair:'#17141a',outfit:'#4a4a3a',portrait:'library-malik.svg'},
{id:'kain',model:'ninja-male-hair',name:'Kaïn',from:'Le Dieu Oublié',role:'Héritier d’une histoire effacée',district:'library',skin:'#b98462',hair:'#17141a',outfit:'#4a1a2a',portrait:'library-kain.svg'},
{id:'eline',model:'casual-female',name:'Éline Varo',from:'Les Veilleurs de Brume',role:'Enquêtrice',district:'library',skin:'#edc9ad',hair:'#7a3a22',outfit:'#2c3e4a',portrait:'library-eline.svg'},
{id:'arodan',model:'viking-male',name:'Arodan',from:'Le Sang des Libres',role:'Gladiateur captif',district:'library',skin:'#a5714f',hair:'#17141a',outfit:'#3a2a1c',portrait:'library-arodan.svg'},
{id:'sanaa',model:'casual3-female',name:'Sanaa',from:'EXTINCTION 2091',role:'Archiviste du Fleuve',district:'library',skin:'#704d38',hair:'#17141a',outfit:'#3a4a2a',portrait:'library-sanaa.svg'},
{id:'aeryn',model:'casual2-female',name:'AERYN',from:'WarLike SEVEN',role:'Leader · R&B',district:'studio',skin:'#4a2f24',hair:'#14121b',outfit:'#7636c7',portrait:'studio-aeryn.svg'},
{id:'seo-yun',model:'kimono-female',name:'SEO-YUN',from:'WarLike SEVEN',role:'Chant · Dream-pop',district:'studio',skin:'#e2b898',hair:'#161624',outfit:'#a78be9',portrait:'studio-seo-yun.svg'},
{id:'zahra',model:'suit-female',name:'ZAHRA',from:'WarLike SEVEN',role:'Rap · Hip-hop',district:'studio',skin:'#a5714f',hair:'#19243f',outfit:'#3251a0',portrait:'studio-zahra.svg'},
{id:'isabella',model:'casual-female',name:'ISABELLA',from:'WarLike SEVEN',role:'Danse · Latin-pop',district:'studio',skin:'#a5714f',hair:'#331c24',outfit:'#df5a8e',portrait:'studio-isabella.svg'},
{id:'noa',model:'casual3-female',name:'NOA',from:'WarLike SEVEN',role:'Production · Electro',district:'studio',skin:'#edc9ad',hair:'#c59a55',outfit:'#169f9c',portrait:'studio-noa.svg'},
{id:'jasleen',model:'ninja-female',name:'JASLEEN',from:'WarLike SEVEN',role:'Voix · Pop-rock',district:'studio',skin:'#8a5d42',hair:'#1a1524',outfit:'#4b54bc',portrait:'studio-jasleen.svg'},
{id:'hikari',model:'casual2-female',name:'HIKARI',from:'WarLike SEVEN',role:'Danse · Synthwave',district:'studio',skin:'#edc9ad',hair:'#121a2b',outfit:'#41adc8',portrait:'studio-hikari.svg'},
{id:'batisseuse',model:'worker-female',name:'Bâtisseuse',from:'WarLike Engine',role:'Construit les mondes et les moteurs',district:'engine',skin:'#a5714f',hair:'#2a1f1c',outfit:'#1f5f86',portrait:'engine-batisseuse.svg'},
{id:'modeleur',model:'casual-male',name:'Modeleur',from:'WarLike Modeliser',role:'Sculpte objets et personnages 3D',district:'modeliser',skin:'#e2b898',hair:'#4b3022',outfit:'#3a4f9a',portrait:'modeliser-modeleur.svg'},
{id:'gardien',model:'wizard',name:'Gardien du Nexus',from:'WarLike Heart',role:'Relie toutes les applications',district:'heart',skin:'#8a5d42',hair:'#17141a',outfit:'#7a2a6a',portrait:'heart-gardien.svg'},
{id:'negociant',model:'suit-male',name:'Négociant',from:'WarLike Business',role:'Gère projets, contrats et boutiques',district:'business',skin:'#d1a080',hair:'#2a1f1c',outfit:'#1f6f6a',portrait:'business-negociant.svg'}];
export const homeOf=p=>districts.find(d=>d.id===p.district);
export const personaById=id=>personas.find(p=>p.id===id)??null;
// Apparition à sept pas de l’entrée du district, tourné vers la porte.
export function spawnFor(p){const d=homeOf(p),e=entrance(d);const x=e.x===d.x?e.x:e.x-Math.sign(d.x-e.x)*7,z=e.x===d.x?e.z+7:e.z;return {x,z,yaw:Math.atan2(x-d.x,z-d.z)}}
export function cleanName(s){return String(s??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,16)}

// Découvertes : fragments à ramasser et secrets à activer (E), dans le hub et dans l'entraînement.
export const SECRETS=[
 {id:'frag-heart',where:'hub',kind:'fragment',x:0,z:-36,title:'Fragment du Nexus',hint:'Derrière la plus haute tour.'},
 {id:'frag-engine',where:'hub',kind:'fragment',x:-33,z:-24,title:'Fragment du moteur',hint:'Dans l’ombre d’ENGINE, côté mur.'},
 {id:'frag-garden',where:'hub',kind:'fragment',x:27,z:36,title:'Fragment du jardin',hint:'Parmi les arbres du sud.'},
 {id:'frag-habitat',where:'hub',kind:'fragment',x:-36,z:-27,title:'Fragment martien',hint:'Près de l’habitat de Mars.'},
 {id:'frag-warehouse',where:'hub',kind:'fragment',x:36,z:-27,title:'Fragment de l’entrepôt',hint:'Derrière l’entrepôt industriel.'},
 {id:'crate-business',where:'hub',kind:'interact',x:18.8,z:25.2,r:2.2,title:'Caisse de ravitaillement',hint:'Les caisses de BUSINESS ne sont pas toutes vides.',label:'E · Ouvrir la caisse'},
 {id:'concert-studio',where:'hub',kind:'interact',x:17,z:-25.6,r:2.2,title:'Concert de SEVEN',hint:'Une scène attend à côté de STUDIO.',label:'E · Lancer le concert'},
 {id:'fountain-lore',where:'hub',kind:'interact',x:0,z:0,r:4.8,title:'Hologramme des sagas',hint:'La fontaine centrale raconte des histoires.',label:'E · Écouter l’hologramme'},
 {id:'pug',where:'hub',kind:'interact',x:-6,z:10,r:2,title:'Monsieur Carlin',hint:'Quelqu’un se promène sur la place.',label:'E · Saluer Monsieur Carlin'},
 {id:'tuto-crate',where:'tuto',kind:'interact',x:6.6,z:-3,r:2,title:'Caisse d’atterrissage',hint:'Une caisse oubliée sur la piste d’arrivée.',label:'E · Ouvrir la caisse'},
 {id:'tuto-note',where:'tuto',kind:'interact',x:-7.4,z:-21,r:2,title:'Note de Nalia',hint:'Un papier traîne près des cibles.',label:'E · Lire la note'},
 {id:'tuto-board',where:'tuto',kind:'fragment',x:6.6,z:-54,title:'Plan de WARLIKE ONE',hint:'Caché près de la trousse de soin.'}];
export const LORE=['« Ne pas confondre guérison et certitude. » — note de Nalia, EXTINCTION 2091','« Ton ombre dépasse. » — La Promesse des Ombres','À l’aube du quarante-troisième jour, le pont de Sarne tenait encore. — La Dernière Ligne','« Iris, tu m’entends ? » — Les Heures Creuses','« Ne livre pas ce que tu n’as pas encore compris. » — Les Fantômes de Néon'];
