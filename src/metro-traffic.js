import * as T from 'three';
import {group,box,ball,cyl,batch,pi,random,shade,canvasTexture,mesh} from './shapes.js';

const glass='#243858', chrome='#ffeacd';
const lights=new T.MeshBasicMaterial({vertexColors:true});
const bodyPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.58});

// The two lanes follow concentric rounded rectangles. Parameterizing by arc
// length keeps the distance between cars constant, including around corners.
function promenade(object, distance, width, forward) {
  const half=16.75, radius=width-half, length=half*2+radius*pi/2;
  const section=distance/length;
  const edge=Math.floor(section), v=(section-edge)*length;
  const angle=edge*pi/2, turn=Math.max(0,(v-2*half)/radius);
  const x=Math.min(half,v-half)+radius*Math.sin(turn);
  const z=-half-radius*Math.cos(turn);
  object.position.x=x*Math.cos(angle)-z*Math.sin(angle);
  object.position.z=x*Math.sin(angle)+z*Math.cos(angle);
  object.rotation.y=(forward?pi/2:-pi/2)-angle-turn;
}

function motor(color,style,beam) {
  const car=group(), shell=group(car), lamp=group(car);
  const van=style==='van', cab=style==='cab';
  const length=van?1.94:1.61, roof=van?.916:.742;
  box(shell,color,0,.31,0,.841,.36,length,.125);
  box(shell,glass,0,(roof+.385)/2,-.054,.747,roof-.355,length-.53,.12);
  box(shell,van||cab?chrome:color,0,roof,-.055,.754,.094,length-.593,.046);
  if(cab){
    box(shell,glass,0,roof+.061,-.117,.34,.09,.175,.024);
    box(lamp,'#ffe651',0,roof+.099,-.117,.301,.078,.154,.019);
  }
  for(const sign of [-1,1]) {
    box(shell,chrome,0,.224,sign*length/2,.727,.084,.068,.025);
    box(shell,color,.366*sign,.557,-.163,.041,roof-.423,.056,.015);
    box(shell,color,.418*sign,.51,.363,.122,.091,.108,.028);
    box(lamp,'#fffbad',.242*sign,.366,length/2-.003,.185,.102,.056,.022);
    box(lamp,'#ff442a',.28*sign,.36,-length/2,.135,.091,.048,.017);
    for(const axle of [-1,1]){
      const z=axle*(length/2-.313);
      const tire=cyl(shell,'#262636',.389*sign,.169,z,.169,.105,.169,12);
      const hub=cyl(shell,'#b9d0ec',.444*sign,.169,z,.091,.017,.09,10);
      tire.rotation.z=hub.rotation.z=pi/2;
    }
  }
  batch(shell).material=bodyPaint;
  batch(lamp,false).material=lights;
  const pool=mesh(car,new T.PlaneGeometry(1.71,1.94),beam,0,.029,length/2+.558);
  pool.rotation.x=-pi/2;pool.castShadow=pool.receiveShadow=false;
  shade(car,0,.02,0,.756,length*.672,.48);
  return car;
}

function resident(coat,hair,skin,hat) {
  const model=group(), torso=group(model);
  cyl(torso,coat,0,.376,0,.161,.256,.124,10);
  ball(torso,skin,0,.655,0,.223,.211,.215,12);
  ball(torso,hair,0,.741,-.033,.234,.172,.222,12);
  for(const s of [-1,1]){
    ball(torso,'#282235',s*.083,.647,.201,.024,.033,.016,8);
    ball(torso,'#f27374',s*.139,.583,.155,.035,.017,.012,6);
    ball(torso,coat,s*.151,.397,0,.054,.113,.06,8).rotation.z=s*.27;
    ball(torso,skin,s*.172,.313,.033,.047,.055,.05,8);
  }
  if(hat) {
    cyl(torso,hat,0,.787,.034,.251,.053,.235,12);
    ball(torso,hat,0,.829,-.012,.211,.131,.217,12);
    ball(torso,chrome,0,.961,0,.046,.037,.046,8);
  } else {
    ball(torso,hair,0,.737,-.222,.12,.139,.12,8);
    ball(torso,hair,-.079,.774,.164,.122,.053,.066,8).rotation.z=.43;
  }
  box(torso,'#9c5032',0,.397,-.132,.245,.211,.144,.052);
  box(torso,'#ffb054',0,.433,-.201,.209,.091,.046,.017);
  batch(torso);
  const leg=group();
  cyl(leg,'#364277',0,-.13,0,.06,.184,.063,8);
  ball(leg,chrome,0,-.213,.021,.071,.054,.109,8);
  batch(leg,false);
  for(const s of [-1,1]){
    const foot=leg.clone();foot.position.set(s*.074,.268,0);model.add(foot);
  }
  shade(model,0,.018,0,.259,.217,.54);
  return model;
}

export function addTraffic(scene) {
  const rnd=random(7352), cars=[], walkers=[];
  const beam=new T.MeshBasicMaterial({
    depthWrite:false,blending:T.AdditiveBlending,transparent:true,color:'#fff39b',
    map:canvasTexture(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,'#fff');g.addColorStop(.68,'#ffffff5d');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(0,0,64,64);
    }),
  });
  const fleet=[['#ffbe17','cab'],['#f84159','car'],['#34cda1','van'],
    ['#c4d8fa','car'],['#4096fc','car'],['#f77845','van']].map(([paint,type])=>motor(paint,type,beam));
  const crowd=[
    ['#fa6f5d','#573344','#ffcc9c','#ffb71b'],['#19c19a','#a25339','#f5b67c'],
    ['#657ce9','#442443','#fbb489','#ddf2ff'],['#ffd649','#493044','#eb9963'],
    ['#ff687e','#482941','#ffcca5'],['#0798b8','#622f28','#f7a175','#e34762'],
  ].map(args=>resident(...args));
  for(let lane=0;lane<2;lane++){
    const speed=lane?-2.86:2.35;
    for(let i=0;i<9;i++){
      const car=fleet[(i*5+lane*2)%fleet.length].clone();
      car.position.y=-.47;scene.add(car);
      cars.push({car,speed,width:19.2+lane*1.62,phase:i*17.31+lane*8+rnd()*3.49});
    }
    for(let i=0;i<15;i++){
      const person=crowd[(i*5+lane)%crowd.length].clone();
      person.position.y=lane?-.43:-.374;
      person.scale.setScalar(.771+rnd()*.197);scene.add(person);
      walkers.push({person,speed:lane?.65:-.69,width:lane?21.958:17.496,phase:i*(lane?11.08:9.07)+rnd()*4.71});
    }
  }
  return (time,dark,near)=>{
    beam.opacity=dark*.58;
    for(const {car,phase,speed,width} of cars){
      promenade(car,phase+speed*time,width,speed>0);
      car.visible=near(car,2.24);
    }
    for(const {person,phase,speed,width} of walkers){
      promenade(person,phase+speed*time,width,speed>0);
      person.visible=near(person,1.08);
      if(!person.visible)continue;
      const stride=Math.sin(phase+time*8.14);
      person.children[0].position.y=Math.abs(stride)*.027;
      person.children[0].rotation.z=stride*.059;
      person.children[1].rotation.x=.604*stride;
      person.children[2].rotation.x=-.604*stride;
    }
  };
}
