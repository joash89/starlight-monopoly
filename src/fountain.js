import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const tau = 2 * Math.PI;
const bottom = 0.35, middle = 1.035, top = 1.62;
const animations = new WeakMap();

// A single turned profile runs up the steps, over each lip and into the next bowl.
function masonry() {
  const base = 0x393965, indigo = 0x585b91, marble = 0xb8b8df, rim = 0xe5e6ff;
  const gold = 0xffb85b, brass = 0xbb743b, blue = 0x6acfff;
  const profile = [
    [2.25,0,base],[2.30,.045,base],[2.30,.095,indigo],[2.24,.14,marble],
    [2.14,.14,indigo],[2.13,.174,brass],[2.13,.198,gold],[2.10,.207,base],
    [2.09,.29,indigo],[2.15,.313,base],[2.17,.36,marble],[2.13,.407,rim],
    [1.99,.407,rim],[1.95,.371,blue],[1.95,.29,indigo],[.72,.29,base],
    [.72,.393,blue],[.66,.43,marble],[.55,.44,indigo],[.52,.49,gold],
    [.43,.513,brass],[.411,.63,indigo],[.49,.69,blue],[.78,.74,indigo],
    [.99,.84,base],[1.04,.90,indigo],[1.04,.92,gold],[1.116,.94,brass],
    [1.14,.985,marble],[1.135,1.032,rim],[1.09,1.066,rim],[1,1.066,rim],
    [.97,1.032,blue],[.97,.982,indigo],[.38,.982,indigo],[.38,1.085,blue],
    [.34,1.117,marble],[.249,1.13,indigo],[.226,1.17,gold],[.205,1.31,brass],
    [.245,1.349,blue],[.462,1.412,indigo],[.555,1.51,base],[.586,1.525,gold],
    [.594,1.559,brass],[.623,1.574,marble],[.607,1.636,rim],[.575,1.654,rim],
    [.505,1.654,rim],[.474,1.61,blue],[.474,1.578,indigo],[.15,1.578,base],
    [.15,1.682,gold],[.104,1.712,brass],[.113,1.776,gold],[0,1.776,gold],
  ];
  const geometry = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 48);
  const colors = profile.map(([, , c]) => new T.Color(c));
  const count = geometry.attributes.position.count;
  const rgb = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors[i % colors.length].toArray(rgb, i * 3);
  geometry.setAttribute('color', new T.BufferAttribute(rgb,3));
  const stone = new T.Mesh(geometry, new T.MeshPhongMaterial({
    vertexColors:true, emissive:0x111634, specular:0x676487, shininess:26,
  }));
  stone.castShadow = stone.receiveShadow = true;
  return stone;
}

// Pool UVs encode radial distance. The other surfaces carry width and travel time.
function pool(radius, y, streams, offset) {
  const g = new T.RingGeometry(0, radius, 48, 3);
  const {position, uv} = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    // Negative U packs the number of impacts and their rotation as a turn fraction.
    uv.setXY(i, -streams - offset / tau, Math.hypot(position.getX(i),position.getY(i)) / radius);
  }
  return g.rotateX(-Math.PI/2).translate(0,y,0);
}

function cascade(angle, lip, width, landing, start, end) {
  const g = new T.PlaneGeometry(1,1,6,16);
  const {position, uv} = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), t = uv.getY(i), x = u * 2 - 1;
    const fall = Math.max(0, (t - .32) / .68);
    const rise = .09 * Math.sin(Math.min(1,t/.32) * Math.PI/2);
    const y = start - .012 + rise - (start - end + .09) * fall * fall;
    const r = T.MathUtils.lerp(lip - .16, landing, t + .24*t*(1-t)) - .036*x*x;
    position.setXYZ(i, width*x*(.93 + .23*t), y, r);
  }
  return g.rotateY(angle);
}

function jet(angle) {
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    points.push(new T.Vector3(0,1.755 - .15*t + 1.71*t*(1-t), .046 + .329*t));
  }
  const g = new T.TubeGeometry(new T.CatmullRomCurve3(points), 20, .024, 6, false);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i,uv.getY(i),uv.getX(i));
  return g.rotateY(angle);
}

function waterMaterial(clock) {
  return new T.ShaderMaterial({
    uniforms: {clock}, side: T.DoubleSide, toneMapped:false,
    vertexShader: `
      varying vec2 coord;
      varying vec2 point;
      void main() {
        coord = uv;
        point = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform float clock;
      varying vec2 coord;
      varying vec2 point;
      void main() {
        float v = coord.y;
        vec3 color;
        if (coord.x < 0.) {
          vec2 p = point * 16.;
          float waves = sin(p.x + cos(p.y - clock * 1.4) + clock * 1.8)
                      + cos(p.y + sin(p.x + clock) - clock * 1.5);
          float d = abs(v - .78);
          float ripple = .5 + .5 * sin(d * 73. - clock * 5. + waves);
          float glow = 1. - smoothstep(.01,.34,d);
          float light = .55 * glow + .15 * ripple + .15 * waves;
          color = mix(vec3(.012,.153,.77), vec3(.08,.87,1.),clamp(light,0.,1.));
          color += vec3(.36,.44,.48) * smoothstep(1.13,1.85,waves);
          color += vec3(.11,.36,.4) * smoothstep(.90,.99,v);
          if (d < .17) {
            float count = floor(.01 - coord.x);
            float angle = atan(point.x,point.y) - (-coord.x - count) * 6.2831853;
            float splash = length(vec2(d, .158*sin(.5*angle*count))) + .007*waves;
            float foam = 1. - smoothstep(.025,.091,splash);
            float ring = smoothstep(.7,.995,sin(96.*splash - 8.*clock));
            color += vec3(.56,.64,.56) * (foam + .42*ring*(1.-smoothstep(.04,.155,splash)));
          }
        } else {
          float x = coord.x;
          float edge = pow(abs(2.*x - 1.),5.);
          float crest = pow(abs(2.*v - 1.),3.);
          float flow = sin(23.*x + sin(8.*v - clock*5.))*.07
                     + sin(26.*v - clock*12. + 4.*x)*.08;
          color = mix(vec3(.025,.42,1.), vec3(.52,1.,1.), .19 + crest + flow);
          color += vec3(.51,.74,.79) * edge;
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  });
}

// Keep the halo just in front of the streams so its plane cannot cut the water.
function glow() {
  const halo = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    vertexShader: `
      varying vec2 offset;
      void main() {
        offset = position.xy;
        vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
        center.xyz += vec3(offset * vec2(1.95,1.31),1.72) * length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * center;
      }
    `,
    fragmentShader: `
      varying vec2 offset;
      void main() {
        float light = max(0.,1. - dot(offset,offset));
        gl_FragColor = vec4(.055,.62,1.,.23 * light * light * light);
        #include <colorspace_fragment>
      }
    `,
  }));
  halo.position.y = 1.24;
  return halo;
}

export function createFountain() {
  const root = new T.Group(), clock = {value:0}, drops = [];
  const water = [];
  function streams(count, offset, basin, radius, y, height, build) {
    water.push(pool(basin,y,count,offset));
    for (let i = 0; i < count; i++) {
      const a = i * tau / count + offset;
      water.push(build(a));
      for (let k = 0; k < 5; k++) {
        const phase = (k * .37 + i * .619) % 1;
        const dir = a + (k-2)*.83;
        const splash = a + .047 * (k-2);
        drops.push({x:Math.sin(splash)*radius, z:Math.cos(splash)*radius, y, phase,
          dx:Math.sin(dir)*height, dz:Math.cos(dir)*height, height:height*(.35 + .48*phase)});
      }
    }
  }
  streams(8,tau/16,1.972,1.546,bottom,.23,a => cascade(a,1.14,.189,1.546,middle,bottom));
  streams(6,tau/24,.987,.77,middle,.146,a => cascade(a,.623,.129,.77,top,middle));
  streams(6,0,.49,.375,top,.089,jet);
  const spray = new T.InstancedMesh(new T.SphereGeometry(1,6,4), new T.MeshBasicMaterial({color:0xddffff}), drops.length);
  spray.boundingSphere = new T.Sphere(new T.Vector3(0,1,0),2.25);
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const flow = new T.Mesh(mergeGeometries(water), waterMaterial(clock));
  root.add(masonry(),flow,glow(),spray);
  animations.set(root,{spray,clock,drops,matrix:new T.Matrix4()});
  updateFountain(root,0);
  return root;
}

export function updateFountain(group, timeSeconds) {
  const {clock,spray,drops,matrix} = animations.get(group);
  clock.value = timeSeconds;
  for (let i = 0; i < drops.length; i++) {
    const p = drops[i];
    const t = (timeSeconds * (2.12 + .72*p.phase) + p.phase) % 1;
    const r = .008 + .018*Math.sin(t*Math.PI);
    matrix.makeScale(r, r * (1 + Math.abs(t-.5)), r);
    matrix.setPosition(p.x+p.dx*t, p.y + 4*p.height*t*(1-t), p.z+p.dz*t);
    spray.setMatrixAt(i,matrix);
  }
  spray.instanceMatrix.needsUpdate = true;
}
