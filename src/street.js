import * as T from 'three';
import { group, mesh, box, cyl, ball, rod, path, batch, random, pi, tau } from './shapes.js';

const iron = '#302e46', bronze = '#93623d', brass = '#ffbf55', gilt = '#ffe59c';
const additive = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };

// White falloff masks shared by the glass halos, light on the pavement and fireflies.
function radial(falloff) {
  const n = 64, data = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot(i % n + .5 - n/2, Math.floor(i/n) + .5 - n/2) / (n/2);
    data[4*i+3] = Math.round(255 * falloff(Math.min(1, r)));
  }
  const map = new T.DataTexture(data, n, n);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const warmLight = radial(r => (1-r)**2.3);
const halo = new T.SpriteMaterial({ ...additive, map: warmLight, color: '#ffb432', opacity: .87 });
const spill = new T.MeshBasicMaterial({ ...additive, map: warmLight, color: '#ffad55', opacity: .48 });
const glass = new T.MeshBasicMaterial({ vertexColors: true });
let lampModel, benchModel;

export function streetLamp() {
  if (lampModel) return lampModel.clone();
  const model = group(), frame = group(model), bulbs = group(model);
  // Tapered cast iron column, turned brass collars and a spear finial.
  cyl(frame, iron, 0,.038,0, .148,.076,.14,8);
  cyl(frame, bronze, 0,.092,0, .128,.037,.111,8);
  cyl(frame, iron, 0,.296,0, .104,.377,.059,8);
  cyl(frame, iron, 0,1.226,0, .05,1.5,.032,10);
  for (const [y,r] of [[.476,.076],[1.435,.063],[1.615,.065],[1.862,.067],[2,.061]]) {
    cyl(frame, bronze, 0,y,0, r,.058,r*.78,8);
    cyl(frame, brass, 0,y+.023,0, r,.025,r,8);
  }
  ball(frame, brass, 0,2.063,0, .059,.068,.059,8);
  cyl(frame, gilt, 0,2.151,0, .046,.098,.002,8);
  for (const side of [-1,1]) {
    const x = side*.345;
    path(frame, brass, [[0,1.618,0],[x*.34,1.678,0],[x*.46,1.873,0],
      [x*.74,1.978,0],[x*1.09,1.981,0],[x*1.3,2.039,0]], .021, 10);
    path(frame, bronze, [[0,1.86,0],[x*.39,1.86,0],[x*.59,1.784,0],
      [x*.51,1.72,0],[x*.36,1.747,0]], .014, 8);
    ball(frame, gilt, x*1.3,2.039,0, .03,.03,.03,6);
    cyl(frame, bronze, x,1.923,0, .023,.156,.019,6);
    cyl(frame, bronze, x,1.82,0, .15,.109,.042,8);
    cyl(frame, brass, x,1.763,0, .154,.041,.142,8);
    cyl(frame, gilt, x,1.739,0, .151,.017,.151,8);
    cyl(bulbs, '#fff9c6', x,1.673,0, .104,.138,.123,8);
    cyl(bulbs, '#ffe887', x,1.586,0, .054,.04,.104,8);
    for (const d of [-1,1]) {
      rod(frame, bronze, [x+d*.1,1.604,0], [x+d*.123,1.734,0], .012,.012,5);
    }
    cyl(frame, bronze, x,1.565,0, .045,.029,.067,8);
    const glow = new T.Sprite(halo);
    glow.position.set(x,1.657,0);
    glow.scale.setScalar(1.13);
    model.add(glow);
  }
  batch(frame);
  batch(bulbs, false).material = glass;
  const pool = mesh(model, new T.PlaneGeometry(3.6,3.3), spill, 0,.018,0);
  pool.rotation.x = -pi/2;
  pool.castShadow = pool.receiveShadow = false;
  lampModel = model;
  return model.clone();
}

export function bench() {
  if (benchModel) return benchModel.clone();
  const p = group();
  for (const x of [-.61,.61]) {
    for (const s of [-1,1]) {
      rod(p, iron, [x,.055,s*.227], [x,.386,s*.158], .032,.043,6);
      cyl(p, bronze, x,.029,s*.227, .063,.058,.051,6);
    }
    rod(p, iron, [x,.35,-.221], [x,.89,-.334], .036,.029,6);
    box(p, iron, x,.365,0, .09,.072,.51,.015);
    path(p, iron, [[x,.39,.138],[x,.527,.214],[x,.605,.162],[x,.62,-.11],[x,.665,-.23]], .028, 10);
    ball(p, brass, x,.592,.19, .036,.036,.036,6);
  }
  for (let i=0; i<4; i++) {
    box(p, i%2 ? '#eb9450' : '#c9744a', 0,.42,i*.13-.195, 1.55,.061,.117,.012);
  }
  for (let i=0; i<3; i++) {
    const z = -.191-i*.028, y = .551+i*.134;
    box(p, i%2 ? '#c56c41' : '#ec9a56', 0,y,z, 1.55,.119,.065,.015).rotation.x = -.207;
    for (const x of [-.61,.61]) ball(p, brass, x,y,z+.034, .018,.018,.011,6);
  }
  batch(p);
  benchModel = p;
  return p.clone();
}

// Shaped foliage with light on the tips and a darker, scalloped lower edge.
function foliage(profile, segments, shade, light) {
  const g = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), segments);
  const xyz = g.attributes.position;
  const colors = [], c = new T.Color(), base = new T.Color(shade), tip = new T.Color(light);
  for (let i=0; i<xyz.count; i++) {
    const h = xyz.getY(i);
    const scallop = Math.floor(i / profile.length) % 2;
    if (h > 0 && h < 1 && scallop) xyz.setY(i,h+.052);
    c.copy(base).lerp(tip, h*h);
    colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

const crown = [[0,0],[.72,.08],[1,.26],[.79,.43],[.92,.44],[.65,.64],[.71,.65],[.42,.846],[0,1]];
const trees = [foliage(crown,10,'#205e40','#bad751'), foliage(crown,10,'#2e6436','#ffca4e')];
const petal = [[0,0],[1,.28],[.91,.6],[.32,1],[.14,.79],[0,.75]];
const tulips = [['#db2460','#ff9885'],['#ff741a','#fff376'],['#e93943','#ff7065']]
  .map(([bottom,top]) => foliage(petal,6,bottom,top));
const leaf = foliage([[0,0],[1,.4],[0,1]], 4, '#407334', '#b2d93e');

function cypress(p,x,z,s,rnd) {
  const tree = group(p,x,.175,z,rnd()*tau,s);
  cyl(tree, '#824729', 0,.451,0, .113,.917,.059,7);
  for (const d of [-1,1]) {
    rod(tree,'#a56235',[0,.355,0],[d*.313,1,.08], .069,.038,6);
    const b = mesh(tree, trees[0], '#fff', d*.32,.653,.08);
    b.scale.set(.239,1.17+rnd()*.38,.237);
    b.rotation.z = -d*.105;
  }
  mesh(tree, trees[rnd()>.46 ? 1 : 0], '#fff', 0,.531,0).scale.set(.45,1.983,.434);
}

function tulip(p,x,z,flower,rnd) {
  const stem = group(p,x,.188,z,rnd()*tau,.84+rnd()*.42);
  stem.rotation.z = (rnd()-.5)*.33;
  cyl(stem,'#8ab844',0,.209,0, .02,.418,.014,5);
  mesh(stem,flower,'#fff',0,.403,0).scale.set(.11,.301,.107);
  for (const d of [-1,1]) {
    const a = mesh(stem,leaf,'#fff');
    a.scale.set(.072,.463,.044);
    a.rotation.z = .49*d;
  }
}

function slab(p,color,w,d,y,h) {
  const x=w/2, z=d/2, r=Math.min(x*.42,z*.42,.34);
  const s = new T.Shape();
  s.moveTo(-x+r,-z);
  s.lineTo(x-r,-z); s.quadraticCurveTo(x,-z,x,-z+r);
  s.lineTo(x,z-r); s.quadraticCurveTo(x,z,x-r,z);
  s.lineTo(-x+r,z); s.quadraticCurveTo(-x,z,-x,z-r);
  s.lineTo(-x,-z+r); s.quadraticCurveTo(-x,-z,-x+r,-z);
  const geo = new T.ExtrudeGeometry(s,{depth:h,curveSegments:4,bevelEnabled:false});
  mesh(p,geo,color,0,y,0).rotation.x = -pi/2;
}

const sparks = new T.PointsMaterial({
  ...additive, color: '#f5ff65',
  map: radial(r => r<.14 ? 1 : .48*(1-r)**2.6),
});
function fireflies(p,w,d,rnd) {
  const home = Array.from({length:4}, () => [(rnd()-.5)*w, .64+rnd()*.94, (rnd()-.5)*d, rnd()*tau]);
  const geom = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(home.flatMap(a => a.slice(0,3)),3);
  geom.setAttribute('position',pos);
  const flies = new T.Points(geom,sparks);
  flies.onBeforeRender = (_,scene,camera) => {
    const t = performance.now()*.001;
    sparks.size = camera.isPerspectiveCamera ? .44*camera.projectionMatrix.elements[5] : 18;
    home.forEach(([x,y,z,a],i) => {
      pos.setXYZ(i, x+.175*Math.sin(t+a), y+.154*Math.cos(t*1.34+a), z+.17*Math.cos(t*.74+a));
    });
    pos.needsUpdate = true;
  };
  p.add(flies);
}

const gardenSeed = random(3719);
export function garden(width=4,depth=2) {
  const p = group(), rnd = random(gardenSeed()*4294967296);
  slab(p,'#907989',width,depth,0,.086);
  slab(p,'#f4dbb9',width-.035,depth-.035,.086,.061);
  slab(p,'#639641',width-.223,depth-.223,.147,.038);
  const beds = group(p,0,0,0,width>=depth ? 0 : pi/2);
  const w=Math.max(width,depth), d=Math.min(width,depth);
  const count = Math.max(1,Math.floor(w/1.72));
  for (let i=0; i<count; i++) {
    cypress(beds, w*((i+.5)/count-.5), -.103*d, .846+rnd()*.258,rnd);
  }
  for (const side of [-1,1]) {
    const n = Math.ceil((w-.51)/.42);
    for (let i=0; i<n; i++) {
      const x = (w-.46)*((i+.5)/n-.5);
      const z = side*(d*.5-.47)+.11*(rnd()-.5);
      ball(beds, i%2?'#3d9143':'#73a737', x,.237,z-side*.105,.311,.115+rnd()*.115,.25,7);
      tulip(beds,x+.185*(rnd()-.5),z+side*(.058+rnd()*.071),tulips[(i+1+side)%3],rnd);
    }
  }
  batch(p);
  fireflies(p,width,depth,rnd);
  return p;
}
