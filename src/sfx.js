// Petits sons synthétisés (Web Audio) : aucun fichier audio à charger.
let ctx=null,muted=false;
try{muted=localStorage.getItem('warlike-one:muted')==='1'}catch{}
const ac=()=>{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=new A()}if(ctx.state==='suspended')ctx.resume();return ctx};
function tone(freq,dur,{type='square',vol=.06,slide=0,delay=0}={}){if(muted)return;const a=ac();if(!a)return;const t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.02)}
export const sfx={
 shoot(){tone(880,.09,{slide:-600,vol:.05})},
 hit(){tone(220,.08,{type:'sawtooth',vol:.05})},
 hurt(){tone(140,.22,{type:'sawtooth',slide:-80,vol:.07})},
 pickup(){[660,880,1320].forEach((f,i)=>tone(f,.12,{type:'triangle',vol:.06,delay:i*.07}))},
 secret(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.18,{type:'triangle',vol:.06,delay:i*.09}))},
 open(){tone(300,.15,{type:'triangle',slide:400,vol:.06})},
 gate(){tone(200,.5,{type:'sine',slide:600,vol:.05})},
 dash(){tone(520,.14,{type:'sine',slide:900,vol:.05})},
 heal(){[523,784,1047].forEach((f,i)=>tone(f,.25,{type:'sine',vol:.06,delay:i*.1}))},
 horn(){tone(392,.16,{type:'square',vol:.045});tone(494,.16,{type:'square',vol:.035,delay:.2})},
 // Jingle de scène pour WarLike SEVEN : petite boucle synthwave
 concert(){const bass=[110,110,147,131],lead=[440,523,659,587,523,659,784,880];bass.forEach((f,i)=>tone(f,.42,{type:'sawtooth',vol:.04,delay:i*.45}));lead.forEach((f,i)=>tone(f,.2,{type:'square',vol:.035,delay:i*.225}))},
 get muted(){return muted},
 toggle(){muted=!muted;try{localStorage.setItem('warlike-one:muted',muted?'1':'0')}catch{}return muted}};
