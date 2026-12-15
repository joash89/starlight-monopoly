import * as T from 'three';
import {group,ball,box,cyl,mesh,batch,pi,tau,random} from './shapes.js';
import {balloon} from './coast.js';
import {METRO} from './network.js';

function castle(root){
  const p=group(root);
  cyl(p,'#7563b9',0,-.84,0,.26,1.6,1.65,9);
  cyl(p,'#f9bb52',0,.02,0,1.7,.19,1.7,24);
  cyl(p,'#91dfae',0,.16,0,1.64,.18,1.58,24);
  for(const [x,z,h] of [[0,-.35,2.4],[-.85,.15,1.35],[.85,.15,1.55],[0,.68,.88]]){
    const tower=group(p,x,.24,z);
    cyl(tower,'#fff4df',0,h/2,0,.44,h,.41);
    for(let i=0;i<6;i++)box(group(tower,0,0,0,i*pi/3),'#50589c',0,h-.36,.419,.15,.36,.05,.024);
    cyl(tower,'#ffc852',0,h,0,.52,.13);
    cyl(tower,x?'#ff729b':'#735ce7',0,h+.53,0,.56,1.03,.024);
    ball(tower,'#ffcd43',0,h+1.09,0,.105);
  }
  batch(p);return p;
}

export function skyBlocks(scene){
  const rnd=random(41),clouds=[],airships=[],towers=[];
  const mist=new T.MeshLambertMaterial({color:0xffffff,emissive:0x333355});
  const puff=group();
  for(const [x,y,z,r] of [[0,0,0,1],[-.88,-.16,.07,.74],[.84,-.22,.06,.72],[.31,-.23,.56,.59],[-.48,-.27,.59,.55],[.47,-.21,-.49,.62]]){
    ball(puff,'#ffffff',x,y,z,r,r*.84,r,12);
  }
  batch(puff,false).material=mist;
  function cloud(x,y,z,s,moving=false){
    const p=puff.clone();scene.add(p);p.position.set(x,y,z);p.scale.setScalar(s);p.rotation.y=rnd()*tau;
    if(moving)clouds.push({p,x,y,phase:rnd()*tau});
  }
  // Multiple depths leave blue gaps between the clouds below the board.
  for(let i=0;i<126;i++)cloud(rnd()*92-46,-10-rnd()*8,rnd()*92-46,2+rnd()*4,true);
  for(let i=0;i<44;i++){
    const a=i*tau/44,r=24+rnd()*9;
    cloud(r*Math.sin(a),-4-rnd()*3,r*Math.cos(a),2+rnd()*2,true);
  }
  for(const t of METRO){
    const x=(t.x-7.5)*1.9,z=(t.z-7.5)*1.9;
    cloud(x,-.98,z,.96);
    if(t.dx||t.dz)cloud(x+t.dx*1.9,-1.08,z+t.dz*1.9,1.13);
  }
  cloud(-15.65,-1.29,-15.48,1.54);
  const deck=group(scene);
  box(deck,'#fff0c2',-15.62,-.37,-15.42,3.06,.39,2.9,.18);
  for(let i=0;i<9;i++){
    const x=(i%3-1)*9.5,z=(Math.floor(i/3)-1)*9.5;
    cloud(x,-3,z,1.87,true);
    if(i%2===0){
      const p=castle(scene);p.position.set(x,-1.31,z);p.scale.setScalar(i===4?1.13:.73);towers.push(p);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4+.31,r=22.5;
    const p=balloon(scene,r*Math.sin(a),0,r*Math.cos(a),1.11,['#f96083','#ffb322','#46c7e8','#9964ff'][i%4]);
    airships.push(p);
  }
  for(const [x,z] of [[-21,-21],[21,21],[-21,21],[21,-21]]){
    const arc=group(deck,x,-1.65,z,Math.atan2(-x,-z));
    ['#ff6888','#ffa353','#ffe968','#5de6b4','#60caff','#a285f8'].forEach((color,i)=>{
      mesh(arc,new T.TorusGeometry(5.23-i*.31,.17,8,48,pi),color);
    });
    for(const k of [-1,1])cloud(x+3.1*k,-1.56,z-3.1*k*Math.sign(x*z),1.69);
  }
  batch(deck,false);
  return {
    wash(){},collectLights(){},
    light(glow){
      mist.color.setHex(0xffffff).lerp(new T.Color(0x9386dd),glow);
      scene.background.lerp(new T.Color(0x3ba9f9),.75*(1-glow));
    },
    animate(t,camera,near,obstructs,wide){
      for(const {p,x,y,phase} of clouds){
        p.visible=near(p,11);
        p.position.x=x+Math.sin(t*.12+phase)*1.42;
        p.position.y=y+.24*Math.sin(t*.45+phase);
      }
      airships.forEach((p,i)=>{
        p.position.y=-.15+Math.sin(t*.68+i)*.64;
        p.rotation.z=.062*Math.sin(t*.77+i);
        p.visible=near(p,5)&&!obstructs(p.position,3.6,1.2);
      });
      towers.forEach((p,i)=>{
        p.position.y=-1.31+.13*Math.sin(t+i);
        p.visible=near(p,6)&&!obstructs(p.position,3,1.3);
      });
    }
  };
}
