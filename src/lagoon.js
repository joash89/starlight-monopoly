import * as T from 'three';
import {ocean,palm,buoy} from './coast.js';
import {createBoat} from './landmarks.js';
import {METRO} from './network.js';
import {group,box,ball,cyl,ring,mesh,batch,random,pi,tau} from './shapes.js';

function beacon(p){
  for(let j=0;j<5;j++)cyl(p,j%2?'#ff5040':'#fff6de',0,.32+j*.55,0,.75-j*.07,.56,.68-j*.07);
  cyl(p,'#22567b',0,2.87,0,.72,.18);
  cyl(p,'#ffdf64',0,3.29,0,.4,.74);
  for(let j=0;j<8;j++){
    const side=group(p,0,0,0,j*pi/4);
    cyl(side,'#29496d',0,3.3,.4,.038,.78);
    cyl(side,'#22496e',0,3.09,.67,.022,.33);
  }
  ring(p,'#22567b',0,3.25,0,.67,.035);
  cyl(p,'#ed4036',0,3.9,0,.67,.53,.04);
  ball(p,'#ffcf36',0,4.2,0,.11);
  box(p,'#235071',0,.41,.69,.45,.8,.12);
  for(let i=0;i<4;i++)ball(group(p,0,0,0,i*pi/2),'#23405e',0,1.45,.56,.14,.2,.065);
}
function parasol(p,color){
  cyl(p,'#bd7041',0,.69,0,.039,1.38);
  for(let j=0;j<10;j++){
    const hue=j%2?color:'#fff8de';
    mesh(p,new T.ConeGeometry(.86,.4,1,1,true,j*tau/10,tau/10),hue,0,1.31,0);
    const a=(j+.5)*tau/10;
    ball(group(p,0,0,0,a),hue,0,1.11,.81,.254,.095,.057,8);
  }
  ball(p,'#ffac32',0,1.53,0,.073);
  for(let i=0;i<9;i++)box(p,i%2?color:'#fff7ef',.68,.028,(i-4)*.142,.56,.045,.144,.01);
}
export function lagoonBlocks(scene){
  const water=ocean(scene,true),rng=random(387),islets=[],boats=[];
  const piers=group(scene);
  for(const t of METRO){
    const x=(t.x-7.5)*1.9,z=(t.z-7.5)*1.9;
    for(const step of t.dx||t.dz?[0,1]:[0]){
      const a=x+t.dx*step*1.9,b=z+t.dz*step*1.9;
      box(piers,'#87452a',a,-.44,b,1.84,.18,1.84,0);
      for(const k of [-1,1])cyl(piers,'#a66036',a+.71*k,-.7,b+.71*k,.119,.68,.119,8);
    }
  }
  box(piers,'#db934f',-15.62,-.39,-15.42,3.06,.43,2.9,.16);
  batch(piers,false);
  const lamp=new T.MeshBasicMaterial({color:0xffec85});
  function island(x,z,size,kind){
    const p=group(scene,x,-.25,z),base=group(p),decor=group(p);
    ball(base,'#e5a85c',0,-.48,0,size,.4,size*.96,24);
    ball(base,'#ffe3a1',0,-.33,0,size*.97,.35,size*.91,24);
    if(kind===0){
      beacon(decor);
      mesh(decor,new T.SphereGeometry(.405,12,8),lamp,0,3.3,0);
    }else if(kind===1)parasol(decor,'#ff6053');
    else if(kind===2)parasol(decor,'#12c6c2');
    else {
      ball(base,'#91d355',0,-.09,0,size*.72,.31,size*.68);
      for(let j=0;j<3;j++)cyl(decor,'#688c86',j*.55-.55,.49,0,.8,1.4+j*.43,.3,7);
    }
    palm(decor,-size*.54,-.05,.32,1.14+rng()*.36,rng()*tau);
    palm(decor,.49,-.08,-size*.53,.84+rng()*.35,rng()*tau);
    for(let i=0;i<18;i++){
      const a=rng()*tau,r=size*(.62+rng()*.29);
      ball(base,['#fff3c9','#fec17d','#ff8869'][i%3],Math.sin(a)*r,-.085,Math.cos(a)*r,.095,.057,.081,7);
    }
    batch(base,false);batch(decor).material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
    islets.push({p,decor,height:kind===0?4.3:2.25});
  }
  for(let i=0;i<9;i++)island((i%3-1)*9.5,(Math.floor(i/3)-1)*9.5,2.23,[1,2,3,3,0,1,2,1,3][i]);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    island(23*Math.cos(a),23*Math.sin(a),3,i%2?0:2);
    const b=createBoat();scene.add(b);boats.push({b,a:a+.33});
    buoy(scene,18.6*Math.cos(a+.22),18.6*Math.sin(a+.22),1.25);
  }
  return {
    wash(){},collectLights(){},
    light(glow){water.brightness.value=1-.55*glow;},
    animate(t,camera,near,obstructs){
      water.t.value=t;
      for(const {p,decor,height} of islets){
        p.visible=near(p,6);decor.visible=!obstructs(p.position,height,.87);
      }
      for(const {b,a} of boats){
        const angle=a+t*.041;
        const x=Math.cos(angle),z=Math.sin(angle);
        const radius=27.5/Math.pow(x**8+z**8,.125);
        b.position.set(radius*x,-.77+.056*Math.sin(t*2+a),radius*z);
        b.rotation.set(.061*Math.cos(t+a),Math.atan2(-(x**7),-(z**7)),.025*Math.sin(t*2+a));
      }
    }
  };
}
