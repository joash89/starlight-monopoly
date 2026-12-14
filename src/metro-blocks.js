import * as T from 'three';
import {group,box,cyl,mesh,batch,pi,random,canvasTexture} from './shapes.js';
import {streetLamp,garden,bench} from './street.js';
import {palace} from './palace.js';
import {plazas} from './metro-plazas.js';
import {addTraffic} from './metro-traffic.js';

export function paving(light,dark,seam,n=12){
  const rng=random(126);
  const map=canvasTexture(512,512,c=>{
    c.fillStyle=seam;c.fillRect(0,0,512,512);
    const step=512/n;
    for(let x=0;x<n;x++)for(let z=0;z<n;z++){
      c.fillStyle=rng()<.52?light:dark;
      c.fillRect(x*step+.65,z*step+.65,step-1.3,step-1.3);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

const quad=new T.PlaneGeometry(1,1);
export function surface(p,mat,x,y,z,w,d) {
  const top=mesh(p,quad,mat,x,y,z);
  top.scale.set(w,d,1);top.rotation.order='YXZ';top.rotation.x=-pi/2;
  top.castShadow=false;
  return top;
}

function lightPools(scene) {
  const spot=canvasTexture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(.49,'#ffffff75');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const positions=[],uv=[],indices=[],colors=[],point=new T.Vector3();
  function wash(parent,x,y,z,color,w,d,opacity) {
    const tint=new T.Color(color), start=positions.length/3;
    parent.updateWorldMatrix(true,false);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      point.set(x+(u-.5)*w,y,z-(v-.5)*d).applyMatrix4(parent.matrixWorld);
      positions.push(point.x,point.y,point.z);
      uv.push(u,v);colors.push(tint.r,tint.g,tint.b,opacity);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geometry.setIndex(indices);
    scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({
      map:spot,transparent:true,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,
    })));
  }
  return {wash,finish};
}

function ground(scene,wash){
  const stone=paving('#c4bec4','#bdb6c1','#9d92a4');
  const square=stone.clone();square.repeat.set(7.17,7.17);
  stone.repeat.set(1,1);
  const grass=paving('#438358','#417956','#42805b',6);
  grass.repeat.set(14,14);
  const avenue=paving('#586385','#586385','#545e80',4);
  avenue.repeat.set(11,11);
  const pavement=new T.MeshStandardMaterial({map:stone});
  const pavingEdge=new T.MeshStandardMaterial({color:'#b6a9b1'});
  const street=new T.MeshStandardMaterial({map:avenue,roughness:.72});
  surface(scene,new T.MeshStandardMaterial({map:grass}),0,-.50,0,130,130);
  surface(scene,street,0,-.47,0,43.31,43.31);
  surface(scene,new T.MeshStandardMaterial({map:square}),0,-.374,0,36.8,36.8);
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    surface(scene,pavement,x*9.5,-.358,z*9.5,7.6,7.6);
  }
  const streets=group(scene), scenery=[];
  const put=(object,x,z,angle=0,y=-.37,range=2.3)=>{
    object.position.set(x,y,z);object.rotation.y=angle;scene.add(object);
    scenery.push({object,range});
    return object;
  };
  const xy=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)];
  for(let side=0;side<4;side++){
    const a=-side*pi/2,edge=group(streets,0,0,0,a);
    const [sx,sz]=xy(0,-22.64,a);
    surface(scene,pavingEdge,sx,-.438,sz,45.1,2.1).rotation.y=a;
    for(let j=-39;j<=39;j++)box(edge,'#e4dad4',j*.464,-.428,-18.376,.446,.143,.098,0);
    for(let j=-19;j<=19;j++){
      if(Math.abs(j)%9===0||Math.abs(j)===16)continue;
      box(edge,'#fff5dc',j,-.456,-20.016,.553,.016,.079,0);
    }
    for(const x of [-16,0,16])for(let j=0;j<8;j++){
      box(edge,'#fff9de',x,-.452,-18.72-j*.365,1.149,.014,.181,0);
    }
    for(const x of [-14.25,-9.5,-4.75,0,4.75,9.5,14.25]){
      const along=x===-14.25&&side===0?-14.677:x;
      put(streetLamp(),...xy(along,-18.022,a),a);
    }
    for(let j=0;j<4;j++){
      const x=(j-1.5)*11.084, w=10.745;
      const kind=j===0&&side===0||j===3&&side===3?0:(side+j)%3;
      const palaceBlock=put(palace(w,kind),...xy(x,-24.075,a),a,-.436,6.91);
      palaceBlock.scale.y=kind===0?.879:.929;
      const glow=group(scene,0,0,0,a);
      wash(glow,x,-.411,-22.44,'#ffa151',w*1.39,5,.59);
      wash(glow,x,-.396,-20.77,'#cc7868',w*1.22,6.4,.439);
    }
    for(let j=-2;j<=2;j++){
      const model=put(palace(10.334,(side+Math.abs(j))%3),...xy(j*10.616,-31.93,a),a,-.476,7.14);
      model.scale.y=1.17+.18*((j+side+4)%4);
      model.traverse(o=>{o.castShadow=false;});
    }
    put(garden(3.83,2.66),...xy(23.955,-23.136,a),a,-.477,3.79);
    put(garden(2.356,2.296),...xy(-16.283,-16.384,a),a);
    for(const x of [-4.75,4.75]){
      put(bench(),...xy(x,-16.285,a),a);
    }
  }
  for(const [x,z] of [[-1.168,.45],[-2.46,.013],[.776,-1.33]]){
    cyl(streets,'#c4bacc',x-14.25,-.278,z-14.25,.48,.199,.529,24);
    cyl(streets,'#81708a',x-14.25,-.327,z-14.25,.52,.078,.53,24);
  }
  batch(streets,false);
  return {scenery,street};
}

export function cityBlocks(scene) {
  const {wash,finish}=lightPools(scene);
  const {scenery,street}=ground(scene,wash);
  const squares=plazas(scene,wash);
  const traffic=addTraffic(scene);
  let dark=1;
  const lights=new Map();
  // Local material copies let daylight fade the halos without changing the
  // original night board when the player switches between saved games.
  function collectLights() {
    finish();
    scene.traverse(obj=>{
      const m=obj.material;
      if(!m||m.blending!==T.AdditiveBlending||m.isShaderMaterial||m.name==='headlights')return;
      if(!lights.has(m))lights.set(m,m.clone());
      obj.material=lights.get(m);
    });
  }
  return {
    wash,collectLights,
    light(amount,wet){
      dark=amount;
      street.roughness=wet?.32:.79;
      for(const [m,local] of lights)local.opacity=m.opacity*dark;
    },
    animate(t,camera,near,obstructs,wide){
      for(const {object,range} of scenery){
        object.visible=near(object,range);
        if(!object.visible)continue;
        if(range>6){
          const p=object.position;
          // Keep the facades opposite the camera; hide those immediately
          // under the lens when the user rotates across the ring road.
          const xSide=Math.abs(p.x)>Math.abs(p.z);
          const cameraSide=xSide?camera.position.x:camera.position.z;
          if(!wide&&cameraSide*Math.sign(xSide?p.x:p.z)>18.1)object.visible=false;
          if(wide&&range>7)object.visible=false;
        }
      }
      traffic(t,dark,near);
      squares(t,near,obstructs);
    },
  };
}
