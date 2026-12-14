import * as T from 'three';

// Parisian streets are built from repeated bays. Each completed building is
// baked into just two meshes: the stonework and the independently lit panes.
const limestone = 0xffdab6, marble = 0xfff1db, shade = 0xb88e87, plinth = 0x8c6c73;
const slate = 0x3749b6, ridge = 0x202872, metal = 0x35315a, brass = 0xf4b352;
const lights = [0xffc01f, 0xffe78c, 0xffa720, 0xffd145];
const stonework = new T.MeshStandardMaterial({vertexColors:true, roughness:.89});
const lamplight = new T.MeshBasicMaterial({vertexColors:true});

// One additive glow layer per façade keeps the night lights soft without
// requiring a full-resolution blur on every frame.
function makeHalo(){
  const data=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    data.set([255,255,255,Math.round(255*Math.exp(-5*r*r))],i*4);
  }
  const tex=new T.DataTexture(data,64,64);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return new T.MeshBasicMaterial({map:tex,color:0xff7817,opacity:.55,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
}
const haloMaterial=makeHalo();
const catalog = new Map(), swatches = new Map();
const pi = Math.PI;

class Mason {
  halos = {xyz:[],uv:[],index:[]};
  stone = {xyz:[], rgb:[], index:[]};
  glass = {xyz:[], rgb:[], index:[]};

  constructor(seed) {
    this.seed = seed;
    this.frame();
  }

  pane() {
    this.seed = (Math.imul(1664525,this.seed) + 1013904223) >>> 0;
    return lights[this.seed % 5] ?? 0x363862;
  }

  // Set the origin and quarter-turn of the next façade. Its outside is +Z.
  frame(x=0, z=0, side=0) {
    this.x=x; this.z=z;
    this.c=[1,0,-1,0][side];
    this.s=[0,1,0,-1][side];
  }

  face(color, ...points) {
    const target=lights.includes(color) ? this.glass : this.stone;
    if (!swatches.has(color)) swatches.set(color,new T.Color(color));
    const {r,g,b}=swatches.get(color);
    const i=target.xyz.length/3;
    for (const [x,y,z] of points) {
      target.xyz.push(this.x+x*this.c+z*this.s, y, this.z+z*this.c-x*this.s);
      target.rgb.push(r,g,b);
    }
    target.index.push(i,i+1,i+2);
    if (points.length===4) target.index.push(i,i+2,i+3);
  }

  panel(color,x,y,z,w,h) {
    this.face(color,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]);
  }

  // X and Z are centers, Y is the bottom. Unequal upper spans form hip roofs.
  block(color,x,y,z,w,h,d,topW=w,topD=d) {
    const corners=(a,b,t)=>[
      [x-a/2,t,z+b/2],[x+a/2,t,z+b/2],[x+a/2,t,z-b/2],[x-a/2,t,z-b/2]
    ];
    const lower=corners(w,d,y), upper=corners(topW,topD,y+h);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.face(color,lower[i],lower[j],upper[j],upper[i]);
    }
    this.face(color,...upper);
    this.face(color,...lower.reverse());
  }

  shaft(color,x,y,z,r,h,top=r) {
    const point=(i,t,l)=>[x+l*Math.sin(i*pi/5),t,z+l*Math.cos(i*pi/5)];
    for (let i=0;i<10;i++) {
      this.face(color,point(i,y,r),point(i+1,y,r),point(i+1,y+h,top),point(i,y+h,top));
      this.face(color,point(i,y+h,top),point(i+1,y+h,top),[x,y+h,z]);
    }
  }

  halo(x,y,z,w,h) {
    const {xyz,uv,index}=this.halos;
    const start=xyz.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const a=x+(u-.5)*w;
      xyz.push(this.x+a*this.c+z*this.s,y+(v-.5)*h,this.z+z*this.c-a*this.s);
      uv.push(u,v);
    }
    index.push(start,start+1,start+2,start,start+2,start+3);
  }

  finish() {
    const group = new T.Group();
    for (const [data,material] of [[this.stone,stonework],[this.glass,lamplight]]) {
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(data.xyz,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(data.rgb,3));
      geometry.setIndex(data.index);
      if (data===this.stone) geometry.computeVertexNormals();
      const mesh=new T.Mesh(geometry,material);
      mesh.castShadow=mesh.receiveShadow=data===this.stone;
      group.add(mesh);
    }
    const {xyz,uv,index}=this.halos;
    const halos=new T.BufferGeometry();
    halos.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    halos.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    halos.setIndex(index);
    group.add(new T.Mesh(halos,haloMaterial));
    return group;
  }
}

// The fanlight is split into a shallow arch, a keystone and a transom.
function windowBay(m,x,y,w,h,color,arched=true,z=0) {
  if(lights.includes(color))m.halo(x,y+h/2,z+.079,w*3.72,h*2.75);
  const rise=arched ? Math.min(.32*w,h*.29) : 0;
  const rail=y+h-(rise || h*.3);
  m.panel(plinth,x,y-.014,z+.009,w+.083,h-rise+.037);
  m.panel(color,x,y,z+.017,w,h-rise);
  if (arched) {
    const arc=(i,trim)=>[x+(w*.5+trim)*Math.cos(i*pi/8),
      rail+(rise+trim)*Math.sin(i*pi/8),z+.021];
    for (let i=0;i<8;i++) {
      m.face(color,[x,rail,z+.021],arc(i,0),arc(i+1,0));
      m.face(i===3 || i===4 ? marble : shade,arc(i,0),arc(i,.047),arc(i+1,.047),arc(i+1,0));
    }
  } else m.block(marble,x,y+h+.018,z+.022,w+.12,.045,.08);
  m.panel(shade,x,y,z+.027,.043,h+.006);
  m.panel(shade,x,rail-.02,z+.029,w+.015,.045);
  m.block(marble,x,y-.048,z+.034,w+.117,.051,.107);
}

function balcony(m,x,y,w) {
  m.block(marble,x,y,0.094,w,.068,.23);
  m.block(metal,x,y+.267,.188,w,.033,.036);
  const n=Math.ceil(w/.129);
  for(let i=0;i<=n;i++) {
    m.panel(metal,x-w/2+i*w/n,y+.06,.187,.024,.21);
  }
  for (const s of [-1,1]) m.block(metal,x+s*w/2,y+.26,.11,.03,.036,.182);
}

function awning(m,x,w,color) {
  for (let i=0;i<9;i++) {
    const a=x-w/2+i*w/9,b=a+w/9,c=i%2?marble:color;
    m.face(c,[a,.891,.347],[b,.891,.347],[b,1.078,0],[a,1.078,0]);
    m.panel(c,(a+b)/2,.806,.347,b-a,.086);
    m.face(c,[a,.807,.347],[(a+b)/2,.76,.347],[b,.807,.347]);
  }
}

// Three levels of façade articulation, with a recessed arcade at street level.
function bays(m,width,levels,kind,accent=0xcd3047) {
  const count=Math.max(1,Math.round((width-.18)/.754)), spacing=(width-.19)/count;
  const w=Math.min(.405,spacing*.58);
  for(let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*spacing;
    const store=kind==='shop', dark=kind==='gallery';
    if(store) {
      m.panel(metal,x,.088,.011,spacing-.045,.85);
      m.halo(x,.45,.084,1.71,1.44);
      m.panel(lights[i%4],x,.18,.021,spacing-.135,.608);
      m.panel(shade,x,.185,.026,.036,.62);
      m.panel(shade,x,.63,.027,spacing-.125,.037);
    } else {
      windowBay(m,x,.116,w*1.17,.784,dark ? 0x583849 : m.pane());
    }
    windowBay(m,x,1.217,w,.63,m.pane());
    if (levels===3) windowBay(m,x,2.123,w*.92,.545,m.pane(),false);
    if(kind==='hotel' && i%2===0) balcony(m,x,1.12,Math.min(spacing-.018,w+.23));
  }
  if(kind==='shop') {
    awning(m,0,width-.066,accent);
    balcony(m,0,1.119,width-.235);
  }
  for (const s of [-1,1]) {
    const x=s*(width*.5-.066);
    m.block(limestone,x,.104,.022,.125,levels===3?2.69:1.88,.061);
    for(let j=0;j<4;j++) m.block(marble,x,.15+j*.216,.044,.16,.189,.082);
  }
}

function pediment(m,w,y,h,z) {
  const a=[-w/2,y,z], b=[w/2,y,z], peak=[0,y+h,z];
  m.face(marble,a,b,peak);
  m.face(limestone,[w/2,y,z-.25],[-w/2,y,z-.25],[0,y+h,z-.25]);
  m.face(plinth,[-w*.394,y+.049,z+.008],[w*.394,y+.049,z+.008],[0,y+h-.073,z+.008]);
  m.face(limestone,a,peak,[0,y+h,z-.25],[-w/2,y,z-.25]);
  m.face(limestone,peak,b,[w/2,y,z-.25],[0,y+h,z-.25]);
  m.block(marble,0,y-.089,z-.092,w+.065,.099,.28);
}

function portico(m,w) {
  for(let i=0;i<4;i++) {
    m.block(i%2?limestone:marble,0,i*.059,.264-i*.04,w+.21-.051*i,.061,.68-i*.08);
  }
  m.block(plinth,0,.24,.028,w-.098,1.953,.086);
  for(const p of [-.32,0,.32]) {
    const x=p*w;
    windowBay(m,x,.268,w*.209,.922,p?0x48354d:lights[0],true,.081);
    windowBay(m,x,1.322,w*.172,.69,m.pane(),true,.081);
  }
  for(const p of [-.45,-.14,.14,.45]) {
    const x=p*w;
    m.block(limestone,x,.24,.295,.264,.152,.246);
    m.shaft(marble,x,.39,.295,.098,1.627,.076);
    m.shaft(limestone,x,2,.295,.083,.097,.139);
    m.block(marble,x,2.08,.295,.266,.114,.257);
  }
  m.block(limestone,0,2.185,.21,w+.07,.212,.518);
  m.block(shade,0,2.221,.475,w+.053,.032,.032);
  pediment(m,w+.191,2.448,.55,.536);
  // Gold clock centered in the tympanum.
  const z=.555,y=2.657;
  for (const [r,depth,c] of [[.165,z,brass],[.129,z+.008,lights[1]]]) {
    const point=i=>[r*Math.cos(i*pi/8),y+r*Math.sin(i*pi/8),depth];
    for(let i=0;i<16;i++) m.face(c,[0,y,depth],point(i),point(i+1));
  }
  m.panel(metal,0,y,z+.018,.018,.097);
  m.panel(metal,.034,y-.008,z+.018,.083,.017);
}

function cornices(m,w,d,levels) {
  m.block(plinth,0,0,0,w+.131,.109,d+.131);
  for(const y of levels===3 ? [1.015,1.952] : [1.015]) {
    m.block(shade,0,y-.024,0,w+.106,.064,d+.106);
    m.block(marble,0,y+.023,0,w+.182,.075,d+.182);
  }
  const top=levels===3 ? 2.804 : 1.969;
  m.block(shade,0,top,0,w+.075,.083,d+.075);
  m.block(limestone,0,top+.076,0,w+.214,.122,d+.214,w+.277,d+.277);
  m.block(marble,0,top+.188,0,w+.309,.073,d+.309);
  return top+.26;
}

// A bell-cast mansard on each pavilion, with an inset crown and a tricolour.
function pavilion(m,x,w) {
  const d=2.968;
  m.frame(x);
  m.block(0xffd6af,0,0,0,w,2.84,d);
  const y=cornices(m,w,d,3);
  const sections=[[0,0],[.183,.056],[.427,.25],[.616,.537],[.721,.896]];
  for(let i=1;i<sections.length;i++) {
    const [a,r]=sections[i-1], [b,s]=sections[i];
    m.block([0,ridge,0x3546ad,slate,0x4158d3][i],0,y+a,0,
      w+.078-r,b-a,d+.078-r,w+.078-s,d+.078-s);
  }
  m.block(ridge,0,y+.72,0,w-.772,.093,d-.783);
  m.block(marble,0,y+.803,0,w-.657,.091,d-.657);
  m.block(0x5760bf,0,y+.894,0,w-.834,.017,d-.834);
  m.shaft(brass,0,y+.90,0,.027,.734);
  m.shaft(brass,0,y+1.61,0,.053,.061,.02);
  for(let i=0;i<3;i++) {
    const c=[0x2345ae,marble,0xff465a][i];
    const flag=t=>[t*.165,y+1.556-.018*t,.061*Math.sin(1.74*t)];
    const a=flag(i), b=flag(i+1);
    const p=[a[0],a[1]-.282,a[2]],q=[b[0],b[1]-.282,b[2]];
    m.face(c,p,q,b,a);m.face(c,a,b,q,p);
  }
  for(let side=0;side<4;side++) {
    const front=!(side%2);
    m.frame(x+[0,w/2,0,-w/2][side],[d/2,0,-d/2,0][side],side);
    bays(m,front?w:d,3,'gallery');
    if(front) pediment(m,w+.201,y-.013,.391,.166);
  }
}

function museum(m,w) {
  const t=Math.min(2.44,w*.272), span=w-2*t-.314;
  const entrance=Math.min(2.882,span-.156);
  m.block(0xe8bca4,0,0,0,span+.164,2.035,2.16);
  const y=cornices(m,span+.11,2.16,2);
  m.block(slate,0,y,0,span+.128,.405,2.271,span-.062,1.56);
  m.block(ridge,0,y+.404,0,span+.06,.058,1.567);
  for(const side of [0,2]) {
    const z=side?-1.08:1.08;
    m.frame(0,z,side);
    portico(m,entrance);
    const room=(span-entrance)/2;
    if(room>.52) for(const s of [-1,1]) {
      m.frame(s*(entrance+room)/2,z,side);
      bays(m,room,2,'gallery');
    }
  }
  for(const s of [-1,1]) pavilion(m,s*(span+t)/2,t);
}

function terrace(m,w,variant) {
  const shops=variant===2;
  const sections=shops ? Math.round(w/3.22) : 1;
  const d=shops ? 2.686 : 2.919;
  if (sections>1) m.block(plinth,0,0,0,w-.6,2.142,d-.093);
  for(let i=0;i<sections;i++) {
    const width=w/sections-.418, x=(i-(sections-1)/2)*w/sections;
    const levels=shops && i%3===0 ? 3 : 2;
    const stone=shops ? [0xf9a082,0xffd9a4,0xa6bace,0xffbd9a][i%4] : 0xffdfbc;
    const blue=shops ? [0x603674,0x37489b,0x485ea8,0x434576][i%4] : slate;
    m.frame(x);
    m.block(stone,0,0,0,width,levels===3?2.83:2.041,d);
    const top=cornices(m,width,d,levels);
    m.block(blue,0,top,0,width+.129,.568,d+.108,width-.484,d-.52);
    m.block(ridge,0,top+.565,0,width-.486,.18,d-.518,width-.855,d-1.201);
    m.block(blue,0,top+.742,0,width-.828,.05,d-1.166);
    for(const s of [-1,1]) {
      const cx=s*(width/2-.655);
      m.block(shade,cx,top+.613,-.303,.304,.446,.3);
      m.block(limestone,cx,top+1.017,-.303,.366,.083,.35);
      m.block(metal,cx,top+1.099,-.303,.188,.018,.181);
    }
    for(let side=0;side<4;side++) {
      if((side===1 && i<sections-1)||(side===3 && i>0)) continue;
      const front=!(side%2);
      m.frame(x+[0,width/2,0,-width/2][side],[d/2,0,-d/2,0][side],side);
      const length=front?width:d;
      bays(m,length,levels,shops && front?'shop':'hotel',[0xda3648,0x1b928a,0xdc7456,0x514cae][i%4]);
      const dormers=Math.max(1,Math.floor(length/1.541));
      for(let j=0;j<dormers;j++) {
        const a=length*((j+.5)/dormers-.5);
        m.block(limestone,a,top,-.164,.508,.36,.362);
        windowBay(m,a,top+.055,.297,.264,m.pane(),true,.019);
        m.block(ridge,a,top+.345,-.162,.572,.139,.406,.091,.356);
      }
    }
  }
}

export function palace(width,variant=0) {
  const key=width+':'+variant;
  if(!catalog.has(key)) {
    const m=new Mason(Math.round(width*129)+variant*3991);
    if(variant===0) museum(m,width);
    else terrace(m,width,variant);
    const model=m.finish();
    model.name=['Musée du Parc','Hôtel du Square','Rue des Cafés'][variant];
    catalog.set(key,model);
  }
  return catalog.get(key).clone();
}
