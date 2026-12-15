import * as T from 'three';
import {group,box,cyl,ball,batch,ring,shade,random,pi,tau} from './shapes.js';
import {METRO} from './network.js';

// Dispatches use actual road segments, including turns through a junction.
export function streetPath(from,to) {
  const prev=new Map([[from,null]]), queue=[from];
  for(const pos of queue){
    if(pos===to)break;
    for(const next of METRO[pos].links)if(!prev.has(next)){
      prev.set(next,pos);queue.push(next);
    }
  }
  const road=[];
  for(let i=to;i!=null;i=prev.get(i))road.unshift(i);
  return road;
}

function vehicle(scene,kind) {
  const bus=kind==='bus',med=kind==='hospital',cop=kind==='police';
  const paint=med?'#f54c46':cop?'#235ecb':'#00a9af',white='#fff9ed',glass='#224b72';
  const root=group(scene),body=group(root);
  box(body,paint,0,.378,0,1.03,.45,1.62,.1);
  box(body,white,0,.59,0,1.076,.299,1.652,.091);
  box(body,white,0,.934,-.253,1.05,bus||med?.87:.576,1.165,.104);
  box(body,glass,0,.883,.415,.916,.39,.465,.068);
  box(body,white,0,1.094,.382,1.003,.09,.544);
  box(body,paint,0,.576,0,1.091,.131,1.684);
  for(const k of [-1,1]){
    for(const i of [-1,1]){
      const wheel=cyl(body,'#222a44',.525*k,.245,i*.526,.222,.135);
      wheel.rotation.z=pi/2;
      cyl(body,'#c1d8f1',.594*k,.245,i*.526,.12,.016).rotation.z=pi/2;
    }
    ball(body,'#fff896',.364*k,.667,.825,.105,.069,.035);
    box(body,glass,.527*k,.89,.324,.026,.257,.428);
    if(med){
      box(body,paint,.539*k,.953,-.272,.03,.476,.144);
      box(body,paint,.539*k,.953,-.272,.03,.144,.476);
    }else for(const z of [-.14,-.57])box(body,glass,.53*k,.923,z,.027,.324,.353);
  }
  if(med){
    box(body,paint,0,1.376,-.241,.581,.053,.172);
    box(body,paint,0,1.376,-.241,.172,.053,.581);
  }
  const m=batch(body);
  m.material=new T.MeshStandardMaterial({vertexColors:true,emissive:0x251e2f});
  const lights=[];
  if(!bus)for(const k of [-1,1]){
    const mat=new T.MeshBasicMaterial({color:k===1?'#ff3746':'#51afff'});
    const lamp=box(root,mat,.155*k,1.201,.389,.292,.153,.193);
    lamp.castShadow=false;lights.push(mat);
  }
  shade(root,0,.045,0,.94,1.245,.46);
  root.visible=false;
  return {root,lights};
}

export function createJourney(scene) {
  const cars=new Map();
  const stars=group(scene);
  const shine=new T.MeshBasicMaterial({color:'#ffe338'});
  const spark=new T.Shape();
  for(let j=0;j<10;j++){
    const a=tau*j/10,r=j%2?.073:.167;
    spark[j?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
  }
  const shape=new T.ExtrudeGeometry(spark,{depth:.035,bevelSize:.018,bevelThickness:.018,bevelSegments:1});
  for(let j=0;j<4;j++){
    const star=new T.Mesh(shape,shine);
    star.position.set(.69*Math.cos(j*pi/2),.067*(j%2),.69*Math.sin(j*pi/2));
    stars.add(star);
  }
  stars.visible=false;
  const portal=group(scene);
  for(let j=0;j<3;j++)ring(portal,new T.MeshBasicMaterial({color:['#fff0a3','#80fff4','#ffffff'][j]}),0,.42*j,0,.65+.07*j,.031);
  portal.visible=false;
  let car;
  return {
    travel(kind,points,f,piece,yaw) {
      const ride=['hospital','police','bus','metro'].includes(kind);
      const hurt=kind==='hospital', dispatch=hurt||kind==='police';
      const prep=dispatch?.215:.06, t=T.MathUtils.clamp((f-prep)/(.91-prep),0,1);
      const progress=t*t*(3-2*t)*(points.length-1);
      const k=Math.min(Math.floor(progress),points.length-2);
      const a=points[k], b=points[k+1];
      piece.position.lerpVectors(a,b,progress-k);piece.position.y=.035;
      if(ride){
        const model=dispatch?kind:'bus';
        if(!cars.has(model))cars.set(model,vehicle(scene,model));
        car=cars.get(model);
        const ratio=Math.min(1,f/prep,(1-f)/.09);
        car.root.visible=true;
        car.root.scale.setScalar(Math.max(.001,ratio));
        car.root.position.copy(piece.position);
        car.root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
        car.lights.forEach((m,i)=>m.color.setHex((Math.floor(f*9)+i)%2?0xffffff:i?0xff354d:0x27cfff));
        piece.visible=f<prep*.79||f>.926;
        if(hurt&&f<prep){
          piece.position.y+=Math.abs(Math.sin(f*pi/prep))*.46;
          piece.rotation.z=Math.sin(f*tau/prep)*.256;
          stars.visible=true;stars.position.copy(piece.position);stars.position.y+=1.68;
          stars.rotation.y=f*20;stars.children.forEach(o=>o.rotation.y=yaw-stars.rotation.y);
        }else {stars.visible=false;piece.rotation.z=0;}
      }else{
        piece.position.y+=3.3*Math.sin(pi*t);
        piece.rotation.y=yaw+tau*t;
        portal.visible=true;portal.position.copy(piece.position);
        portal.scale.setScalar(.01+Math.sin(pi*f));
      }
    },
    reset(){
      if(car)car.root.visible=false;
      stars.visible=portal.visible=false;
    }
  };
}

export function createWeather(scene){
  const rnd=random(930);
  const drops=new Float32Array(540*6);
  for(let j=0;j<drops.length;j+=6){
    drops[j]=rnd()*31-15;drops[j+1]=rnd()*18;drops[j+2]=rnd()*31-15;
    drops[j+3]=drops[j]-.11;drops[j+4]=drops[j+1]+.48;drops[j+5]=drops[j+2];
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(drops,3));
  const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xbce1ff,opacity:.49,transparent:true,depthWrite:false}));
  rain.frustumCulled=false;scene.add(rain);
  const layer=document.querySelector('#sky')||document.createElement('div');
  layer.id='sky';document.querySelector('#island').after(layer);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  return (g,focus,dt,wide)=>{
    if(layer.dataset.sky!==g.weather)layer.dataset.sky=g.weather;
    rain.visible=!wide&&!reduced.matches&&(g.weather==='rain'||g.weather==='storm');
    if(!rain.visible)return;
    rain.position.set(focus.x,0,focus.z);
    const delta=dt*(g.weather==='storm'?15.9:10.5);
    for(let j=0;j<drops.length;j+=6){
      drops[j+1]=(drops[j+1]+18-delta)%18;drops[j+4]=drops[j+1]+.48;
      drops[j]=(drops[j]+15+delta*.218)%31-15;drops[j+3]=drops[j]-.11;
    }
    geo.attributes.position.needsUpdate=true;
  };
}
