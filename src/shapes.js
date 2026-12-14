// Small modelling primitives shared by the town, the coast, and the board.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const materials = new Map(), geometries = new Map();
export const pi = Math.PI, tau = 2*pi;
export function random(seed=2026) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296);
}
function geometry(key,fn) {
  if (!geometries.has(key)) geometries.set(key,fn());
  return geometries.get(key);
}
function material(c) {
  if (typeof c !== 'string' && typeof c !== 'number') return c;
  if (!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
  return materials.get(c);
}
export function group(p,x=0,y=0,z=0,rotY=0,s=1) {
  const a = new T.Group();
  p?.add(a); a.position.set(x,y,z); a.rotation.y=rotY; a.scale.setScalar(s); return a;
}
export function mesh(p,geo,c,x=0,y=0,z=0) {
  const a = new T.Mesh(geo,material(c));
  a.position.set(x,y,z); a.receiveShadow=true; a.castShadow=true; p.add(a); return a;
}
export function box(p,c,x,y,z,w,h,d,r=.045) {
  const b = mesh(p,geometry([w,h,d,r].join(','),()=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)),c,x,y,z);
  return b;
}
export function ball(p,c,x,y,z,w,h=w,d=w,n=12) {
  const a=mesh(p,geometry('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.72))),c,x,y,z);
  a.scale.set(w,h,d); return a;
}
export function cyl(p,c,x,y,z,r,h,rt=r,n=18) {
  const a=mesh(p,geometry('c'+n+','+rt/r,()=>new T.CylinderGeometry(rt/r,1,1,n)),c,x,y,z);
  a.scale.set(r,h,r); return a;
}
export function rod(p,c,start,end,r,rt=r,n=8) {
  const a=new T.Vector3(...start), b=new T.Vector3(...end), v=b.clone().sub(a);
  const o=cyl(p,c,...a.addScaledVector(v,.5).toArray(),r,v.length(),rt,n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
}
export function ring(p,c,x,y,z,r,w,flat=true,n=32) {
  const a=mesh(p,geometry('r'+[r,w,n],()=>new T.TorusGeometry(r,w,6,n)),c,x,y,z);
  if(flat) a.rotation.x=-pi/2; return a;
}
export function path(p,c,points,w,segments=20) {
  const spline = new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  return mesh(p,new T.TubeGeometry(spline,segments,w,6,false),c);
}
const singleMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
export function batch(root,cast=true) {
  const gs=[];root.updateWorldMatrix(true,true);
  const m=new T.Matrix4().copy(root.matrixWorld).invert();
  root.traverse(o=>{
    if(!o.isMesh) return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    g.applyMatrix4(m.clone().multiply(o.matrixWorld));
    if(!g.attributes.color) {
      const col=new Float32Array(g.attributes.position.count*3);
      const {r,g:green,b}=o.material.color;
      for(let k=0;k<col.length;k+=3){col[k]=r;col[k+1]=green;col[k+2]=b;}
      g.setAttribute('color',new T.BufferAttribute(col,3));
    }
    g.deleteAttribute('uv');gs.push(g);
  });
  root.clear();
  const geo=mergeGeometries(gs);
  const a=mesh(root,geo,singleMaterial); a.castShadow=cast;
  gs.forEach(g=>g.dispose());return a;
}
export function canvasTexture(w,h,draw) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4; return tex;
}
let smudge;
export function shade(p,x,y,z,rx,rz,a=.32) {
  if(!smudge) smudge=canvasTexture(64,64,ctx=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff');g.addColorStop(.44,'#ffffffba');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  const s=mesh(p,geometry('plane',()=>new T.PlaneGeometry(2,2)),new T.MeshBasicMaterial({map:smudge,transparent:true,opacity:a,color:'#3f322f',depthWrite:false}),x,y,z);
  s.rotation.x=-pi/2;s.scale.set(rx,rz,1); s.castShadow=s.receiveShadow=false;return s;
}
