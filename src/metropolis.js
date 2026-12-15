import * as T from 'three';
import {skyBlocks} from './sky.js';
import {lagoonBlocks} from './lagoon.js';
import {cityBlocks} from './metro-blocks.js';
import {metroTrack} from './metro-tiles.js';

export {metroCenter} from './metro-tiles.js';

const lighting={
  night:  {sky:0x40447a,haze:0x3b3571,fill:0xb1baff,bounce:0xaa76b6,key:0xffdbbf,edge:0x6b70ff,power:[.93,.98,.89],glow:1},
  sunset: {sky:0xeb928e,haze:0xdc7b87,fill:0xf4c7df,bounce:0xab8bba,key:0xffab59,edge:0xd28ef5,power:[1.36,1.89,.86],glow:.69},
  day:    {sky:0x9fdbff,haze:0xb2def7,fill:0xe3f4ff,bounce:0xb9cced,key:0xfff0dc,edge:0x9bc9ff,power:[1.67,1.96,.57],glow:.13},
};

export function createMetropolis(theme){
  const scene=new T.Scene();
  scene.background=new T.Color();
  scene.fog=new T.FogExp2(0x3b3571,.012);
  const fill=new T.HemisphereLight(), sun=new T.DirectionalLight(), rim=new T.DirectionalLight();
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.bias=-.00024;sun.shadow.normalBias=.034;sun.shadow.radius=2.4;
  rim.position.set(4,8,-9);
  scene.add(fill,sun,sun.target,rim);
  const blocks=theme==='sky'?skyBlocks(scene):theme==='lagoon'?lagoonBlocks(scene):cityBlocks(scene);
  let lastLight='',density=.012,full=null;
  const cloud=new T.Color('#727da3');
  function weather(time='night',condition='clear'){
    const key=time+condition;
    if(lastLight===key)return;
    lastLight=key;
    const palette=lighting[time]||lighting.night;
    const cover=condition==='storm'?.62:condition==='rain'?.321:0;
    const rainbow=condition==='rainbow';
    density=.012+cover*.023;
    scene.background.setHex(palette.sky).lerp(cloud,cover);
    scene.fog.color.setHex(palette.haze).lerp(cloud,cover);
    fill.color.setHex(palette.fill).lerp(cloud,cover*.34);
    fill.groundColor.setHex(palette.bounce);
    sun.color.setHex(palette.key).lerp(cloud,cover);
    rim.color.setHex(rainbow?0xffc3fe:palette.edge);
    fill.intensity=palette.power[0]*(1-cover*.27)+(rainbow?.33:0);
    sun.intensity=palette.power[1]*(1-cover);
    rim.intensity=palette.power[2];
    blocks.light(palette.glow,cover>0);
  }
  const track=metroTrack(scene,blocks.wash,weather,theme);
  blocks.collectLights();weather();
  const radius=new T.Sphere(),clip=new T.Frustum(),vp=new T.Matrix4();
  const ground=new T.Vector3(),dir=new T.Vector3();
  let sin,cos,tangent;
  function near(model,r){
    radius.center.copy(model.position);radius.radius=r;
    return clip.intersectsSphere(radius);
  }
  // Intersect the sightline from the active pawn to the camera with the
  // bounds of tall scenery. Keep the pawn visible when orbiting a block.
  function obstructs(position,height,width){
    if(full)return false;
    const dx=position.x-ground.x,dz=position.z-ground.z;
    const depth=dx*sin+dz*cos;
    return depth>.16&&Math.abs(dx*cos-dz*sin)<width+.327&&
      (depth-width*.65)*tangent<height-.12;
  }
  function animate(t,camera,yaw){
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    camera.getWorldDirection(dir);
    sin=Math.sin(yaw);cos=Math.cos(yaw);
    tangent=-dir.y/Math.max(.01,Math.hypot(dir.x,dir.z));
    ground.copy(camera.position).addScaledVector(dir,-camera.position.y/dir.y);
    ground.x-=1.75*sin;ground.z-=1.75*cos;
    const wide=camera.position.y>30;
    if(full!==wide){
      const r=wide?26:13.5;
      Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:.1,far:79});
      sun.shadow.camera.updateProjectionMatrix();
      full=wide;
    }
    scene.fog.density=wide?.0021:density;
    const x=wide?0:Math.round(ground.x*.5)*2, z=wide?0:Math.round(ground.z*.5)*2;
    sun.target.position.set(x,0,z);
    sun.position.set(x-14,30,z+16);
    blocks.animate(t,camera,near,obstructs,wide);
    track.animate(t,yaw,near,obstructs,wide);
  }
  return {scene,track,animate};
}
