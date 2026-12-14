import * as T from 'three';
import {group,box,cyl,ball,pi,tau,random,ring,rod,batch,shade,path} from './shapes.js';
import {createFerrisWheel,animateWheel,createLighthouse} from './landmarks.js';
import {palm} from './coast.js';

const rnd=random(762);
const greens=['#44b85c','#81cf36','#55c659','#2ab574','#91d83b'];
const red='#fd5139',gold='#ffba26',mint='#21c6b0',blue='#3aa6fc',pink='#ff6d95',cream='#fff7df',dark='#285b7b', wood='#aa633c';
const flowers=[red,cream,gold,pink,'#a973eb'];
export function cottage(root,x,z,s,rot,color,wall,shop=false){
  const p=group(root,x,0,z,rot,s);
  box(p,'#b66d44',0,.11,0,1.54,.21,1.25);
  box(p,wall,0,.64,0,1.48,1.08,1.22);
  for(let side of [-1,1]){
    const wallSide=group(p,.74*side,0,0,side*pi/2);
    box(wallSide,cream,0,1.09,0,.79,.79,.03,.022).rotation.z=pi/4;
    box(wallSide,cream,0,.65,.03,.63,.58,.065);
    box(wallSide,dark,0,.67,.06,.53,.43,.065);
    box(wallSide,cream,0,.69,.1,.042,.46,.03,.01);
    box(wallSide,color,0,.37,.07,.7,.097,.14,.025);
    box(p,cream,.68*side,.65,.61,.086,.92,.075);
    const h=group(p,0,1.378,side*.385);
    h.rotation.x=side*.62;
    box(h,color,0,0,0,1.795,.144,1.039);
    box(h,cream,0,-.085,0,1.826,.065,1.046,.02);
    for(let i=-4;i<=4;i++)box(h,color,.19*i,.069,0,.173,.065,1.032,.032);
    box(h,color,0,.015,side*.504,1.85,.19,.091);
  }
  box(p,color,0,1.7,0,1.87,.147,.178);
  box(p,wall,.41,1.58,-.32,.24,.68,.28);
  box(p,'#c06550',.41,1.91,-.32,.32,.129,.36);
  box(p,cream,-.38,.52,.66,.43,.89,.08);
  box(p,dark,-.38,.49,.706,.324,.8,.046);
  box(p,'#90e5f5',-.38,.681,.736,.21,.26,.03);
  ball(p,gold,-.283,.393,.75,.035);
  box(p,cream,-.38,.092,.81,.59,.14,.309);
  box(p,cream,.265,.608,.663,.648,.55,.055);
  box(p,dark,.265,.608,.69,.556,.446,.048);
  box(p,'#7ddbfe',.265,.685,.718,.526,.235,.012,.005);
  box(p,cream,.265,.631,.727,.043,.461,.03);
  box(p,wood,.265,.305,.72,.7,.117,.186);
  if(shop) {
    for(let j=-4;j<=4;j++){
      const a=j%2?cream:color;
      box(p,a,j*.162,1.026,.825,.163,.117,.481).rotation.x=.35;
      ball(p,a,j*.162,.928,1.036,.083,.103,.073,8);
    }
    const sign=cyl(p,cream,0,1.379,.482,.288,.097);
    sign.rotation.x=pi/2;
    ring(p,gold,0,1.379,.543,.267,.034,false);
    for(let i=-1;i<2;i++)ball(p,pink,.119*i,1.38+.068*(1-Math.abs(i)),.557,.082,.091,.041,9);
  } else for(let j=-1;j<=1;j++)ball(p,pink,.26+j*.18,.4,.759,.11,.102,.11,8);
  return p;
}
function bridge(p,x,z,rot,len) {
  const b=group(p,x,0,z,rot);
  const arch=t=>.06+.29*(1-t*t);
  for(let i=-6;i<=6;i++) {
    const t=i/6;
    const xx=t*len/2;
    box(b,i%2?'#f0b677':'#ffd198',xx,arch(t),0,len/12+.013,.12,.98,.027).rotation.z=-1.13/len*t;
    for(let side of [-.473,.473]){
      if(i%2===0){
        box(b,red,xx,arch(t)+.15,side,.085,.55,.095);
        ball(b,gold,xx,arch(t)+.455,side,.069);
      }
      if(i<6)rod(b,red,[xx,arch(t)+.383,side],[xx+len/12,arch(t+1/6)+.383,side],.049);
    }
  }
}
function tree(p,x,z,s,kind=0){
  const a=group(p,x,0,z,rnd()*tau,s);
  cyl(a,wood,0,.43,0,.11,.83,.07,9);
  if(!kind){
    const color=greens[Math.floor(rnd()*5)];
    ball(a,color,0,1.075,0,.476,.571,.481);
    ball(a,color,-.23,.856,.11,.32,.333,.33);
    ball(a,color,.26,.88,-.08,.32,.391,.31);
    if(rnd()>.47)for(let i=0;i<6;i++)ball(a,i%2?red:gold,.44*Math.cos(i*1.2),.91+rnd()*.35,.44*Math.sin(i*1.2),.082,.083,.083,7);
  } else {
    for(let i=0;i<3;i++)cyl(a,['#169e66','#27b566','#65c946'][i],0,.68+.355*i,0,.535-i*.094,.752,.048,10);
  }
}
function fence(p,x,z,rot,n){
  const f=group(p,x,0,z,rot);
  for(let i=0;i<n;i++){
    box(f,cream,i*.28,.24,0,.175,.5,.09);
    cyl(f,cream,i*.28,.528,0,.11,.1,.037,4);
  }
  for(let y of [.155,.344])box(f,'#ffd9aa',(n-1)*.14,y,-.069,n*.28,.078,.077);
}
function picnic(p,x,z,color){
  const g=group(p,x,0,z);
  cyl(g,wood,0,.66,0,.033,1.21);
  for(let i=0;i<12;i++) {
    const v=group(g,0,0,0,tau*i/12);
    const slat=ball(v,i%2?cream:color,0,1.13,.24,.156,.067,.364,10);
    slat.rotation.x=.4;
  }
  ball(g,gold,0,1.29,0,.067);
  cyl(g,cream,0,.4,0,.37,.062);
  for(let r=0;r<3;r++){
    const b=group(g,0,0,0,r*tau/3);
    cyl(b,wood,0,.15,.47,.05,.28);cyl(b,color,0,.288,.47,.165,.098);
  }
}
function bunting(root,x,z,w) {
  const p=group(root,x,0,z,-.083);
  for(let side of [-1,1]){
    cyl(p,wood,w*side/2,.687,0,.048,1.39);
    ball(p,gold,w*side/2,1.39,0,.086);
  }
  path(p,cream,[[-w/2,1.31,0],[0,1.051,0],[w/2,1.31,0]],.019);
  for(let j=-4;j<=4;j++){
    const t=j/5;
    const fl=cyl(p,[red,gold,mint,blue,pink][(j+4)%5],t*w/2,.921+.26*t*t,0,.001,.27,.151,4);
    fl.rotation.z=t*.29;
  }
}
function lamp(root,x,z){
  const color='#356683';
  cyl(root,color,x,.52,z,.04,1,.034,7);
  cyl(root,color,x,.16,z,.095,.31,.065,8);
  cyl(root,color,x,.963,z,.14,.081);
  ball(root,'#fff9c1',x,1.11,z,.153,.181,.155,10);
  cyl(root,color,x,1.281,z,.185,.126,.038,8);
}
export function town(scene) {
  const base=group(scene,0,-.135,0);
  const turf=group(base), house=group(base);
  box(turf,'#83d647',0,-.094,0,12.23,.18,8.63,.089);
  // The lagoon is built up in three contours so it stays crisp at any zoom.
  const pools=[[2.61,-1.68,1.26,1.63],[2.08,-.57,1.32,1.09],[1.526,.38,.912,1.141],
    [1.09,1.24,1.03,1.1],[.388,2.326,1.69,1.26],[-.39,2.42,1.25,1.13]];
  for(const [x,z,w,d] of pools) {
    for(let j=0;j<3;j++){
      const b=[.215,.114,0][j];
      ball(turf,['#ffe599','#64f1f4','#14caeb'][j],x,.012+j*.029,z,w+b,.024,d+b,32);
    }
  }
  for(let j=0;j<43;j++){
    const [x,z,w,d]=pools[j%pools.length];
    ball(turf,j%2?'#94fefd':'#6aeeff',x+(rnd()-.5)*1.46*w,.105,z+(rnd()-.5)*1.38*d,.059+rnd()*.159,.009,.026,7);
  }
  for(const [x,z,r] of [[-1.116,2.313,.224],[-.79,2.527,.169],[2.352,-2.68,.166],[1.058,2.59,.214],[1.693,.052,.124],[2.83,-.611,.218]]) {
    cyl(turf,'#61c85b',x,.118,z,r,.038);
    for(let i=0;i<5;i++)ball(turf,'#ff9fc6',x+.05*Math.cos(i*tau/5),.17,z+.05*Math.sin(i*tau/5),.051,.048,.052,7);
    ball(turf,gold,x,.198,z,.035);
  }
  // Curved walking paths through the amusement park.
  for(const [x,z,w,d,ang] of [[-2.44,-.38,3.87,2.56,.16],[-3.276,.91,4.65,1.33,-.072],[-2.022,2.272,.928,3.298,-.197],
    [-.4,-1.048,1.2,3.04,-.2],[3.02,.9,1.42,5.25,.018],[4.766,1.14,3.09,.792,.16]]) {
    box(turf,'#ffda8c',x,.006,z,w,.032,d,.016).rotation.y=ang;
  }
  for(let i=0;i<140;i++){
    const x=(rnd()-.5)*11.6,z=(rnd()-.5)*8.07;
    if(pools.some(([a,b,w,d])=>((x-a)/(w+.3))**2+((z-b)/(d+.31))**2<1))continue;
    const color=greens[i%5],s=.052+rnd()*.087;
    ball(turf,color,x,.026,z,s,.03,s*.7,7);
    if(i%3===0)ball(turf,flowers[i%5],x,.062,z,.062,.074,.061,7);
  }
  const sh=(x,z,w,d,a=.33,y=.034)=>shade(base,x,y,z,w,d,a);
  const homes=[[-4.8,2.293,1.04,.35,red,'#ffe58c',true],[-3.16,2.573,.763,-.166,mint,cream,false],
    [-.235,-2.02,1.18,.14,blue,'#fff2bc',true],[4.47,2.32,1.125,-.37,'#fb7140','#fff4b5',true],[5.05,.032,.764,-.544,'#41a7ff',cream,false],
    [4.934,-2.414,.773,-.53,mint,'#ffdb75',false]];
  for(const [x,z,s,...rest] of homes){
    cottage(house,x,z,s,...rest);sh(x,z,1.38*s,1.27*s);
  }
  bridge(house,1.334,.932,-.084,2.72);
  sh(1.28,.93,1.72,.68,.26,.128);
  for(const [x,z,s,type] of [[-5.1,-2.94,.9],[-4.264,-3.15,.67,1],[-5.11,-1.62,1.21,2],[-4.995,-.49,.72],
    [-3.05,-2.46,1.02,1],[-1.29,-3.01,1.11],[-.766,-3.375,.87,1],[.852,-3.159,.871],[1.057,-2.32,.61],
    [4.056,-3.052,.798,1],[5.368,-1.439,.596],[3.206,2.226,.721],[5.424,1.273,.776,2],[5.495,3.317,.703],
    [-5.42,3.375,.604],[-4.091,3.285,.53],[-2.736,3.61,.495],[-1.62,3.62,.529],[2.363,3.103,.767,2],[1.786,3.641,.493]]) {
    if(type===2)palm(house,x,0,z,s,-.49);else tree(house,x,z,s,type);
    sh(x,z,.76*s,.52*s);
  }
  for(const [x,z,n,dx,dz] of [[-5.59,-3.69,18,.368,.008],[1,-3.68,12,.384,.003],[-5.67,-2.52,9,.016,.36],
    [5.61,-3.513,12,-.013,.317],[4.322,-.517,5,-.19,.139],[-5.319,3.8,9,.271,.009],[3.33,3.72,7,.324,.022],[-4.287,.212,6,.243,.016],[-.965,-.17,7,.221,.037]]){
    for(let j=0;j<n;j++){
      const w=.206+rnd()*.196,xx=x+j*dx,zz=z+j*dz;
      ball(house,greens[j%5],xx,.168,zz,w,w+.01,w,8);
      if(j%2===0)for(let k=0;k<3;k++)ball(house,flowers[(j+k)%5],xx+(rnd()-.5)*w,.154+w*rnd(),zz+w*.881,.06,.057,.061,7);
    }
  }
  fence(house,-5.574,-2.916,-pi/2,11);
  fence(house,-5.51,3.653,0,7);fence(house,3.49,3.576,0,8);
  fence(house,5.586,-3.526,-pi/2,9);
  for(const [x,z] of [[-3.72,.42],[-1.29,.357],[2.967,1.43],[3.574,.566],[.49,-.472]])lamp(house,x,z);
  picnic(house,-.303,.423,pink);
  picnic(house,3.832,.179,gold);
  bunting(house,-3.055,1.303,3.15);
  for(let i=0;i<13;i++){
    const a=tau*i/13;
    ball(house,i%2?'#94b4a5':'#92a6a1',3.774+Math.cos(a)*.925,.139,-1.23+.874*Math.sin(a),.247,.184+rnd()*.291,.313,8);
  }
  cyl(house,'#89cb49',3.789,.285,-1.245,.99,.32,.901,20);
  batch(turf,false);batch(house);
  const tower=createLighthouse();base.add(tower);
  tower.position.set(3.805,.443,-1.245);tower.rotation.y=-.45;
  sh(3.805,-1.245,1.4,1.2);
  const wheel=createFerrisWheel();base.add(wheel);
  wheel.scale.setScalar(.82);wheel.position.set(-2.756,.04,-.367);wheel.rotation.y=.27;
  sh(-2.652,-.83,2.29,1.76);
  return t=>animateWheel(wheel,t);
}
