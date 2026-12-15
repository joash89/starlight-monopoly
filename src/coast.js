import * as T from 'three';
import {group,mesh,box,cyl,ball,pi,tau,random,ring,rod,batch,shade} from './shapes.js';
import {createBoat} from './landmarks.js';

const sea=-.73;
const height=-.43;
const rand=random(9653);
export function ocean(scene,archipelago=false) {
  const mat=new T.ShaderMaterial({
    uniforms:{t:{value:0},brightness:{value:1}},
    vertexShader:`varying vec2 pt;
    void main(){pt=(modelMatrix*vec4(position,1.)).xz;
      gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.);}`,
    fragmentShader:`varying vec2 pt;
    uniform float t,brightness;
    vec2 hash(vec2 p){
      p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));
      return fract(sin(p)*43758.5453);
    }
    float vor(vec2 p){
      vec2 i=floor(p),f=fract(p);
      vec2 dm=vec2(9.);
      for(int a=-1;a<=1;++a)for(int b=-1;b<=1;++b){
        vec2 g=vec2(float(a),float(b));
        vec2 point=g+.5+.39*sin(t*.6+6.2831*hash(g+i))-f;
        float d=dot(point,point);
        dm=vec2(min(d,dm.x),min(max(d,dm.x),dm.y));
      }
      return sqrt(dm.y)-sqrt(dm.x);
    }
    void main(){
      vec2 p=pt;
      vec2 b=abs(p)-vec2(6.93,5.18);
      float d=${archipelago?'min(length(p-9.5*clamp(floor(p/9.5+.5),-1.,1.))-2.25,length(p-23.*vec2(cos(floor(atan(p.y,p.x)/.785398+.5)*.785398),sin(floor(atan(p.y,p.x)/.785398+.5)*.785398)))-3.)':'length(max(b,vec2(0.)))+min(max(b.x,b.y),0.)-1.52'};
      d+=.083*sin(pt.x*3.3+pt.y*3.83)+.04*sin(pt.x*6.-pt.y*5.);
      p+=.10*sin(p.yx*3.7+t*.7)+.06*sin(p.xy*7.-t*.4);
      float v=vor(p*vec2(1.03,1.28)+t*.08);
      float w=vor(p*vec2(.57,.76)-t*.07);
      vec3 water=mix(vec3(.18,.89,.88),vec3(.006,.63,.872),smoothstep(.1,5.,d+.5*w+.12*p.y));
      water=mix(water,vec3(.035,.5,.83),smoothstep(4.,11.,d));
      water+=vec3(.15,.075,.045)*(.65*v+.55*w-.3);
      water+=vec3(.16,.09,.069)*(1.-smoothstep(.0,.082,v))*(.7+.3*sin(1.35*p.x+p.y+t));
      water=mix(water,vec3(.57,.965,.94),1.-smoothstep(-.1,.73,d+v*.16));
      float ripple=abs(d+.07*sin(t*1.8-1.)-.22);
      water+=vec3(.34,.18,.1)*(1.-smoothstep(.03,.09,ripple));
      water+=vec3(.28,.12,.07)*(1.-smoothstep(.01,.044,abs(d-.59+.12*sin(t*1.8))))*smoothstep(.02,.14,v);
      gl_FragColor=vec4(water*brightness,1.);
    }`
  });
  const water=mesh(scene,new T.PlaneGeometry(120,120),mat,0,sea,0);
  water.rotation.x=-pi/2;water.castShadow=false;water.receiveShadow=false;
  return archipelago?mat.uniforms:mat.uniforms.t;
}

// Nested, slightly uneven contours form the island's rolled sand and turf edges.
function island(root,sand) {
  const r=sand?1.56:1.01, n=160, rnd=random(775);
  const contour=[];
  for(let j=0;j<4;j++)for(let i=0;i<n/4;i++){
    const a=i/(n/4-1)*pi/2 + j*pi/2;
    contour.push([j===1||j===2?-6.98:6.98,j<2?5.28:-5.28,a]);
  }
  // Interpolate long sides too.
  const edge=[];
  for(let i=0;i<n;i++) {
    const [x,z,a]=contour[i], [nx,nz]=contour[(i+1)%n];
    const m=Math.ceil(Math.hypot(nx-x,nz-z)*3)||1;
    for(let k=0;k<m;k++)edge.push([x+(nx-x)*k/m,z+(nz-z)*k/m,a]);
  }
  const profiles=sand?[[r+.12,sea-.07,'#e2974c'],[r+.05,-.59,'#ffd47f'],[r,-.52,'#ffe49b'],[r-.17,height,'#ffeaab']]
    :[[r,-.48,'#86c245'],[r,-.33,'#86cc4d'],[r-.08,-.26,'#99dd54'],[r-.15,-.235,'#a4de54']];
  const geo=new T.BufferGeometry(), positions=[],colors=[],idx=[];
  const count=edge.length;
  for(let i=0;i<count;i++){
    const [x,z,a]=edge[i], variation=(sand?.07:.02)*(Math.sin(i*.51)+Math.cos(i*.23)+rnd()*.94);
    for(let j=0;j<4;j++){
      const [radius,h,c]=profiles[j];
      positions.push(x+Math.cos(a)*(radius+variation),h,z+Math.sin(a)*(radius+variation));
      colors.push(...new T.Color(c).toArray());
      const v=i*4+j,f=((i+1)%count)*4+j;
      if(j<3)idx.push(v,v+1,f,f,v+1,f+1);
      else idx.push(v,count*4,f);
    }
  }
  positions.push(0,profiles[3][1],0);colors.push(...new T.Color(profiles[3][2]).toArray());
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  mesh(root,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
}

export function palm(root,x,y,z,s=1,angle=0){
  const p=group(root,x,y,z,angle,s);
  for(let i=0;i<6;i++){
    const k=i/6;
    cyl(p,i%2?'#b36c36':'#d9904d',.21*k*k,.125+i*.225,0,.14-k*.05,.26,.107-k*.05,9).rotation.z=-k*.24;
  }
  const c=group(p,.21,1.33,0);
  for(let i=0;i<9;i++){
    const b=group(c,0,0,0,i*tau/9,i%2?.86:1.03), color=['#27ad65','#66cd3d','#1db164','#8ada40'][i%4];
    b.rotation.z=(i%2?.25:0)+rand()*.3;
    const pts=[],tri=[];
    for(let j=0;j<=8;j++) {
      const f=j/8,w=.215*Math.pow(Math.sin(f*pi),.75)*(j===5?.76:1);
      const h=.31*Math.sin(f*pi)-.36*f*f;
      pts.push(f,h-w*.47,-w,f,h,0,f,h-w*.47,w);
      if(j<8)for(let a=0;a<2;a++){
        const m=j*3+a;
        tri.push(m,m+1,m+3,m+1,m+4,m+3);
      }
    }
    let geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(tri);geo.computeVertexNormals();
    mesh(b,geo,color);
  }
  for(let i=0;i<3;i++)ball(c,'#9a582d',.115*Math.sin(i*2.1),-.075,.115*Math.cos(i*2.1),.12,.127,.12,8);
  return p;
}
export function buoy(g,x,z,s){
  const b=group(g,x,sea,z,0,s);
  cyl(b,'#e34332',0,.082,0,.24,.21,.16);
  cyl(b,'#fffdeb',0,.22,0,.16,.105,.13);
  cyl(b,'#fd5031',0,.35,0,.135,.18,.092);
  ball(b,'#ffe239',0,.48,0,.08);
  ring(b,'#bdffff',0,.02,0,.3,.018);
}
function deck(root){
  const p=group(root,-6.14,0,6.81);
  for(let i=-5;i<=5;i++)box(p,i%2?'#d49151':'#e9aa5b',i*.39,-.33,0,.38,.18,1.86,.025);
  for(let i of [-2,2])for(let k of [-.70,.74]){
    cyl(p,'#ac683c',i,-.39,k,.125,.97);
    cyl(p,'#ffdc91',i,.11,k,.123,.04);
    ring(p,'#ffeacf',i,-.06,k,.12,.023);
  }
  for(let k of [-.75,.72])box(p,'#955831',0,-.495,k,4.18,.17,.18);
}

export function balloon(scene,x,y,z,s,color) {
  const p=group(scene,x,y,z,.35,s);
  for(let i=0;i<10;i++){
    const a=group(p,0,0,0,tau*i/10);
    ball(a,i%2?'#fff6d4':color,0,1.87,.61,.333,.94,.43);
    rod(a,i%2?'#fff6d4':color,[0,.86,.18],[0,1.63,.585],.078,.339,10);
    if(i%2)rod(a,'#8c5529',[0,.86,.23],[0,.14,.195],.02);
  }
  cyl(p,'#fbc856',0,.82,0,.29,.13);
  ball(p,color,0,2.1,0,.895,.735,.895,20);
  cyl(p,'#b27742',0,.01,0,.22,.34,.29,8);
  cyl(p,'#ffbe4f',0,.154,0,.306,.097,.318,8);
  ball(p,'#ffec87',0,.42,0,.088,.177,.088);
  batch(p);return p;
}
export function coast(scene) {
  const time=ocean(scene), ground=group(scene);
  island(scene,true);island(scene,false);
  deck(ground);
  const anchors=[[-8,4.9,1.12,3.4],[-8.04,3.63,.74,2.35],[8.15,5.12,.95,.26],[8.02,4.3,.78,-1],
    [7.99,-1.94,.95,-.53],[7.91,-3,.7,.2],[-8.06,-3.53,.94,3.5],[7.43,6.01,.55,.24],
    [-8.05,.29,.87,3.2],[-6.88,-5.99,.89,2.98],[4.81,-6.12,.94,1.82]];
  anchors.forEach(([x,z,s,r])=>{palm(ground,x,height,z,s,r);shade(scene,x,height+.02,z,.53,.32);});
  for(let i=0;i<115;i++) {
    const x=i%2?(rand()-.5)*14.8:(i%4?1:-1)*(8+rand()*.34);
    const z=i%2?(i%4===1?1:-1)*(6.31+rand()*.25):(rand()-.5)*10.7;
    const r=.033+rand()*.066;
    ball(ground,['#ffba67','#fff9de','#fff0ba'][i%3],x,height,z,r*1.5,r*.62,r,7);
  }
  // A few rock pools with their own palms and foam.
  for(const [x,z,s] of [[-10.32,-5.55,.97],[10.65,-4.75,1.14],[11.88,-4.34,.48],[-10.7,3.28,.74],[11,5.62,.84],[-4.4,-9.83,.87],[5.8,-9.1,.74],[1.42,10,.6]]) {
    const r=group(ground,x,sea,z,rand(),s);
    ball(r,'#b6ffef',0,-.04,0,1.4,.065,1.05,24);
    ball(r,'#77eadf',0,-.04,0,1.29,.079,.96,24);
    ball(r,'#ffdd8f',0,-.247,0,1.21,.48,.9,20);
    if(s>.73)palm(r,.25,.1,0,1.28,-.42);
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      ball(r,['#88aaac','#73cd59','#50b96b'][j%3],.73*Math.cos(a)-.16,.114,.51*Math.sin(a),.33,.26+rand()*.2,.35,8);
    }
  }
  for(const [x,z] of [[-8.98,-2.09],[9.39,-2.4],[9.71,4.15],[-10.14,6.7],[-2.1,-7.84],[2.49,7.74],[-6.82,-8.1]])buoy(ground,x,z,.76);
  for(let i=0;i<325;i++) {
    const x=(rand()-.5)*35,z=(rand()-.5)*22;if(Math.abs(x)<8.67&&Math.abs(z)<6.8)continue;
    const s=.046+rand()*.195;
    ball(ground,i%3?'#9afafe':'#ecffff',x,sea+.018,z,s,.013,s*.13,7);
    if(i%5===0)ball(ground,'#efffff',x,sea+.018,z,s*.13,.014,s*.75,7);
  }
  batch(ground);
  const boat=createBoat();scene.add(boat);boat.scale.setScalar(.97);
  const balloons=[balloon(scene,9.28,1.5,-2.49,.8,'#ff6840'),balloon(scene,-9.43,1,-4.32,.61,'#ff9829')];
  return t=>{
    time.value=t;
    boat.position.set(9.14+Math.sin(t*.31)*.28,sea+.04+.032*Math.sin(t*2.7),1.08-Math.sin(t*.31)*.5);
    boat.rotation.set(.044*Math.sin(t*2.6),.97+.1*Math.sin(.28*t),.034*Math.cos(2*t));
    balloons.forEach((b,i)=>{b.position.y=1.44+.18*Math.sin(t*.88+i);b.rotation.z=.05*Math.cos(t*.54+i);});
  };
}
