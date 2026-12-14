import * as THREE from 'three';

// Small, interchangeable figures. The feet are at the origin and +Z is forward.
const suits = [
  { color: 0xff4c37, trim: 0xbc292b, lining: 0xffe5c4, skin: 0xffc198, hair: 0x492231, scarf: 0xffbe19 },
  { color: 0x2899ff, trim: 0x1456bf, lining: 0xf4faff, skin: 0xffd9bd, hair: 0x362947, scarf: 0xff6249 },
  { color: 0x60d743, trim: 0x1a9c5c, lining: 0xebffab, skin: 0xe99b69, hair: 0x442331, scarf: 0xffc51d },
  { color: 0xffce21, trim: 0xf78614, lining: 0xfff7cd, skin: 0xffcca2, hair: 0x98421f, scarf: 0xf45983 },
];
const cream = 0xfff9ec, ink = 0x271425, peach = 0xff7376;
const sides = [-1, 1];
const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });

// One indexed mesh per articulated part, including all of its decoration.
class Part {
  positions = [];
  colors = [];
  indices = [];

  surface(color, columns, rows, point, poleAtStart = true) {
    const rgb = new THREE.Color(color);
    let previous;
    for (let j = 0; j <= rows; j++) {
      const ring = [];
      const pole = (j === 0 && poleAtStart) || j === rows;
      for (let i = 0; i < columns; i++) {
        if (pole && i > 0) {
          ring.push(ring[0]);
          continue;
        }
        const [x, y, z, light = 1] = point((2 * Math.PI * i) / columns, j / rows);
        ring.push(this.positions.length / 3);
        this.positions.push(x, y, z);
        this.colors.push(rgb.r * light, rgb.g * light, rgb.b * light);
      }
      if (previous) {
        for (let i = 0; i < columns; i++) {
          const k = (i + 1) % columns;
          if (previous[i] !== previous[k]) this.indices.push(previous[i], previous[k], ring[i]);
          if (!pole) this.indices.push(ring[i], previous[k], ring[k]);
        }
      }
      previous = ring;
    }
  }

  // A negative taper narrows the bottom, a positive one narrows the top.
  ball(color, x, y, z, w, h, d, roll = 0, taper = 0, detail = 16, pitch = 0) {
    const c = Math.cos(roll), s = Math.sin(roll);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.surface(color, detail, detail / 2, (angle, t) => {
      const v = -Math.cos(t * Math.PI);
      const radius = Math.sin(t * Math.PI) * (1 - taper * v);
      const dx = w * radius * Math.cos(angle);
      const dz = -d * radius * Math.sin(angle);
      const dy = v * h * cp - dz * sp;
      return [x + c * dx - s * dy, y + s * dx + c * dy, z + dz * cp + v * h * sp, 0.94 + v * 0.06];
    });
  }

  // Raised fabric and face details follow the curved front of the hood.
  patch(color, height, x, y, w, h, d, roll = 0, detail = 16, bend = 0) {
    const c = Math.cos(roll), s = Math.sin(roll);
    this.surface(color, detail, Math.max(4, detail / 4), (angle, t) => {
      const radius = Math.cos(t * Math.PI / 2);
      const u = radius * Math.cos(angle);
      const dx = u * w, dy = h * radius * Math.sin(angle) + bend * u * u;
      const px = x + c * dx - s * dy, py = y + s * dx + c * dy;
      const rise = Math.sin(t * Math.PI / 2);
      return [px, py, height(px, py) + d * rise, 0.78 + 0.22 * rise];
    }, false);
  }

  mesh() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

const hoodZ = (x, y) => 0.426 * Math.sqrt(Math.max(0, 1 - (x / 0.478) ** 2 - (y / 0.416) ** 2));
const faceY = -0.044, eyeY = -0.074;
const faceZ = (x, y) => hoodZ(x, y) + 0.018
  + 0.024 * Math.sqrt(Math.max(0, 1 - (x / 0.365) ** 2 - ((y - faceY) / 0.264) ** 2));

function animalHood(part, id, suit) {
  const { color, trim, lining } = suit;
  part.ball(color, 0, 0, 0, 0.478, 0.416, 0.426, 0, 0, 40);
  if (id === 0) {
    for (const side of sides) {
      part.ball(color, side * 0.31, 0.307, 0, 0.132, 0.226, 0.127, -side * 0.42, 0.55, 24);
      part.ball(trim, side * 0.331, 0.349, 0.071, 0.088, 0.154, 0.051, -side * 0.42, 0.5);
      part.ball(0xffce96, side * 0.331, 0.352, 0.084, 0.067, 0.134, 0.052, -side * 0.42, 0.48);
      part.patch(lining, hoodZ, side * 0.048, 0.238, 0.095, 0.053, 0.018, -side * 0.14);
    }
    part.ball(ink, 0, 0.26, 0.352, 0.047, 0.033, 0.035, 0, -0.44);
  } else if (id === 1) {
    for (const side of sides) {
      part.patch(cream, hoodZ, side * 0.126, 0.243, 0.157, 0.109, 0.017, -side * 0.35, 28);
    }
    part.ball(0xffad0e, 0, 0.261, 0.354, 0.087, 0.037, 0.067, 0, 0.2);
  } else if (id === 2) {
    for (const side of sides) {
      const x = side * 0.247;
      part.ball(color, x, 0.346, 0.044, 0.145, 0.148, 0.135, 0, 0, 24);
      part.ball(cream, x, 0.361, 0.121, 0.103, 0.105, 0.084);
      part.ball(ink, x - side * 0.008, 0.365, 0.192, 0.06, 0.067, 0.034);
      part.ball(0xffffff, x - 0.024, 0.392, 0.221, 0.017, 0.017, 0.009, 0, 0, 12);
      part.patch(trim, hoodZ, side * 0.046, 0.305, 0.012, 0.015, 0.01);
    }
    part.patch(ink, hoodZ, 0, 0.256, 0.098, 0.009, 0.009, 0, 24, 0.023);
  } else {
    for (const side of sides) {
      part.ball(trim, side * 0.074, 0.415, -0.018, 0.052, 0.098, 0.053, -side * 0.78);
    }
    part.ball(0xff7228, 0, 0.451, -0.008, 0.054, 0.107, 0.059, 0.12);
    part.ball(0xfc7b0e, 0, 0.262, 0.353, 0.066, 0.043, 0.055, 0, -0.34);
  }
  if (id !== 2) {
    for (const side of sides) {
      const x = side * 0.147, y = 0.274, z = hoodZ(x, y) + (id === 1 ? 0.018 : 0.003);
      part.ball(ink, x, y, z, 0.026, 0.033, 0.027);
      part.ball(cream, x - 0.008, y + 0.011, z + 0.022, 0.008, 0.008, 0.006, 0, 0, 8);
    }
  }
}

function face(part, eyes, id, suit) {
  const { hair, trim, lining, skin } = suit;
  part.patch(trim, hoodZ, 0, faceY, 0.394, 0.293, 0.016, 0, 48);
  part.patch(lining, (x, y) => hoodZ(x, y) + 0.008, 0, faceY, 0.386, 0.286, 0.019, 0, 48);
  part.patch(skin, (x, y) => hoodZ(x, y) + 0.018, 0, faceY, 0.365, 0.264, 0.024, 0, 48);

  const fringes = [
    [[-0.166, 0.116, 0.128, 0.065, 0.5], [-0.034, 0.15, 0.124, 0.070, -0.39], [0.14, 0.128, 0.134, 0.061, -0.42]],
    [[-0.158, 0.114, 0.12, 0.063, 0.48], [-0.06, 0.135, 0.138, 0.074, 0.51], [0.127, 0.124, 0.15, 0.068, -0.42]],
    [[-0.194, 0.099, 0.09, 0.078, 0], [-0.075, 0.139, 0.087, 0.088, 0], [0.061, 0.14, 0.082, 0.078, 0], [0.193, 0.105, 0.092, 0.076, 0]],
    [[-0.147, 0.111, 0.138, 0.067, 0.54], [0.034, 0.144, 0.124, 0.072, -0.52], [0.167, 0.116, 0.125, 0.066, -0.54]],
  ];
  for (const side of sides) {
    part.patch(hair, faceZ, side * 0.292, 0.036, 0.052, 0.105, 0.039, side * 0.37, 20);
  }
  for (const [x, y, w, h, angle] of fringes[id]) part.patch(hair, faceZ, x, y, w, h, 0.05, angle, 24);

  for (const side of sides) {
    const x = side * 0.145, z = faceZ(x, eyeY);
    eyes.ball(ink, x, 0, z + 0.004, 0.048, 0.066, 0.032, -side * 0.042, -0.08, 20);
    eyes.ball(0xffffff, x - 0.013, 0.024, z + 0.032, 0.015, 0.016, 0.007, 0, 0, 12);
    eyes.ball(0xffebd2, x + 0.014, -0.029, z + 0.031, 0.007, 0.007, 0.005, 0, 0, 8);
    part.patch(id === 2 ? 0xff645d : peach, faceZ, side * 0.239, -0.137, 0.06, 0.03, 0.009, side * 0.06);
  }
  if (id % 2 === 0) {
    part.patch(0x582033, faceZ, 0, -0.169, 0.052, 0.041, 0.01, 0, 24, 0.02);
    part.patch(peach, (x, y) => faceZ(x, y) + 0.009, 0, -0.187, 0.031, 0.015, 0.004);
  } else {
    part.patch(ink, faceZ, 0, -0.179, 0.052, 0.009, 0.009, 0, 24, 0.027);
  }
}

function torso(part, id, suit) {
  const { color, trim, lining, scarf } = suit;
  part.ball(color, 0, 0.35, 0, 0.248, 0.288, 0.214, 0, 0.15, 24);
  part.ball(lining, 0, 0.346, 0.103, 0.185, 0.218, 0.124, 0, 0.2, 24);
  part.ball(scarf, 0, 0.541, 0.012, 0.263, 0.074, 0.232, 0, 0, 24);
  for (const side of sides) {
    part.ball(scarf, side * 0.076, 0.487, 0.212, 0.07, 0.06, 0.037, side * 0.31);
  }
  part.ball(trim, 0, 0.486, 0.237, 0.044, 0.041, 0.034);
  if (id === 0) {
    part.ball(color, 0.159, 0.323, -0.212, 0.12, 0.23, 0.114, -0.84, -0.24, 20, -0.35);
    part.ball(lining, 0.28, 0.437, -0.277, 0.113, 0.136, 0.109, -0.54, 0.35, 20);
  } else {
    part.ball(trim, 0, 0.369, -0.18, 0.207, 0.204, 0.107);
    part.ball(scarf, 0, 0.406, -0.222, 0.19, 0.138, 0.087);
    part.ball(cream, 0, 0.35, -0.304, 0.037, 0.038, 0.017);
  }
}

function makeGeometry(id) {
  const suit = suits[id];
  const body = new Part(), head = new Part(), eyes = new Part();
  const hand = new Part(), foot = new Part();
  animalHood(head, id, suit);
  face(head, eyes, id, suit);
  torso(body, id, suit);
  hand.ball(suit.color, 0, -0.077, 0, 0.091, 0.153, 0.096);
  hand.ball(suit.trim, 0, -0.145, 0, 0.09, 0.053, 0.092);
  hand.ball(suit.skin, 0, -0.191, 0.012, 0.083, 0.089, 0.088);
  foot.ball(suit.trim, 0, -0.06, 0, 0.089, 0.102, 0.088);
  foot.ball(cream, 0, -0.128, 0.036, 0.118, 0.059, 0.147);
  foot.ball(suit.color, 0, -0.102, 0.034, 0.114, 0.078, 0.143);
  return [body, head, eyes, hand, foot].map(part => part.mesh());
}

const mannequins = new Map();
const rigs = new WeakMap();
const tilt = -0.58;

export function createCharacter(id) {
  if (!mannequins.has(id)) mannequins.set(id, makeGeometry(id));
  const [body, head, eyes, hand, foot] = mannequins.get(id);
  const root = new THREE.Group();
  const chest = body.clone(), hood = head.clone(), gaze = eyes.clone();
  root.add(chest);
  chest.add(hood);
  hood.add(gaze);
  hood.position.set(0, 0.951, -0.038);
  hood.rotation.x = tilt;
  gaze.position.y = eyeY;
  const limbs = sides.map(side => {
    const arm = hand.clone(), shoe = foot.clone();
    chest.add(arm);
    root.add(shoe);
    arm.position.set(side * 0.215, 0.48, 0.015);
    arm.rotation.set(-0.18, 0, side * 0.48);
    shoe.position.set(side * 0.123, 0.187, 0.023);
    shoe.rotation.y = side * 0.14;
    return { side, arm, shoe };
  });
  rigs.set(root, { id, chest, hood, gaze, limbs });
  return root;
}

export function animateCharacter(group, time, moving, active) {
  const rig = rigs.get(group);
  if (!rig) return;
  const { id, chest, hood, gaze, limbs } = rig;
  const t = time + 0.76 * id;
  const breath = Math.sin(t * 3.4), step = moving ? Math.sin(t * 17) : 0;
  const bob = Math.abs(step);
  chest.position.y = moving ? 0.058 * bob : (active ? 0.016 : 0.008) * breath;
  hood.rotation.x = tilt + (moving ? 0.038 * bob : 0.014 * breath);
  hood.rotation.z = moving ? -0.068 * step : Math.sin(t * 2.1) * (active ? 0.052 : 0.022);
  const blink = Math.abs((t % (3.17 + id * 0.23)) - 0.96);
  gaze.scale.y = THREE.MathUtils.clamp(blink * 14, 0.08, 1);
  for (const { side, arm, shoe } of limbs) {
    const stride = side * step;
    shoe.rotation.x = -0.64 * stride;
    shoe.position.y = 0.187 + Math.max(0, stride) * 0.074 + bob * 0.026;
    arm.rotation.x = -0.18 + 0.78 * stride;
    arm.rotation.z = side * (0.48 + (active && !moving ? 0.16 + 0.12 * breath : 0));
  }
}
