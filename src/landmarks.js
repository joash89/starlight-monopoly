import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI
const cream = 0xfff8e6
const red = 0xf53434
const gold = 0xffae13
const lemon = 0xffec6b
const navy = 0x203963
const glass = 0x256694
const turquoise = 0x00b8c7
const lacquer = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 })

// Bake each rigid assembly into one indexed mesh, with paint on the vertices.
class Parts {
  geometries = []

  add(color, geometry, x = 0, y = 0, z = 0) {
    geometry.translate(x, y, z)
    geometry.deleteAttribute('uv')
    const count = geometry.attributes.position.count
    if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i))
    const rgb = new THREE.Color(color)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) rgb.toArray(colors, 3 * i)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.geometries.push(geometry)
  }

  mesh() {
    const result = new THREE.Mesh(mergeGeometries(this.geometries), lacquer)
    result.castShadow = result.receiveShadow = true
    return result
  }

  box(color, x, y, z, width, height, depth, radius) {
    this.add(color, new RoundedBoxGeometry(width, height, depth, 1, radius), x, y, z)
  }

  ball(color, x, y, z, radius) {
    this.add(color, new THREE.SphereGeometry(radius, 8, 5), x, y, z)
  }

  rod(color, start, end, radius, sides = 8) {
    const a = new THREE.Vector3(...start)
    const b = new THREE.Vector3(...end)
    const direction = b.clone().sub(a)
    const g = new THREE.CylinderGeometry(radius, radius, direction.length(), sides)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), direction.normalize()
    ))
    a.lerp(b, 0.5)
    this.add(color, g, a.x, a.y, a.z)
  }

  // The profile runs from the bottom up, as [radius, elevation] pairs.
  lathe(color, profile, segments = 32, x = 0, z = 0) {
    const points = profile.map(([r, y]) => new THREE.Vector2(r, y))
    this.add(color, new THREE.LatheGeometry(points, segments), x, 0, z)
  }
}

const centerY = 2.69
const radius = 1.87
const gondolaColors = [
  0xff4340, 0xffaf0e, 0x24c694, 0x1e9fff, 0xff63a3,
  0xf73d38, 0xffbb15, 0x1bcbba, 0x457bff, 0xc660ee
]

function gondola(paint) {
  const p = new Parts()
  p.rod(navy, [0, 0, 0], [0, -0.13, 0], 0.047)
  p.lathe(paint, [[0, -0.61], [0.14, -0.61], [0.24, -0.55], [0.28, -0.41]], 16)
  p.lathe(cream, [[0.28, -0.42], [0.278, -0.37], [0.245, -0.36]], 16)
  p.lathe(glass, [[0.249, -0.37], [0.235, -0.2]], 16)
  for (let i = 0; i < 6; i++) {
    const x = 0.24 * Math.sin(i * TAU / 6)
    const z = 0.24 * Math.cos(i * TAU / 6)
    p.rod(cream, [x, -0.38, z], [x, -0.19, z], 0.018, 5)
  }
  p.lathe(cream, [[0.228, -0.22], [0.29, -0.22], [0.292, -0.187]], 16)
  p.lathe(paint, [[0.295, -0.19], [0.26, -0.134], [0.15, -0.09], [0, -0.08]], 16)
  return p.mesh()
}

function wheelStand() {
  const p = new Parts()
  p.box(turquoise, 0, 0.085, 0, 2.91, 0.17, 1.94, 0.08)
  p.box(cream, 0, 0.177, 0, 2.76, 0.065, 1.84, 0.03)
  for (const side of [-1, 1]) {
    for (const x of [-1.05, 1.05]) {
      const z = side * 0.71
      p.box(red, x, 0.28, z, 0.49, 0.16, 0.36, 0.06)
      p.rod(cream, [x, 0.32, z], [0, centerY, side * 0.44], 0.109)
      p.rod(turquoise, [x, 0.32, z + side * 0.09], [0, centerY, side * 0.53], 0.05)
    }
    p.rod(cream, [-0.87, 0.81, side * 0.65], [0.87, 0.81, side * 0.65], 0.063)
  }
  p.rod(navy, [0, centerY, -0.56], [0, centerY, 0.6], 0.21, 24)
  p.rod(red, [0, centerY, 0.53], [0, centerY, 0.68], 0.404, 32)
  p.add(cream, new THREE.TorusGeometry(0.379, 0.055, 8, 32), 0, centerY, 0.675)
  const star = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.165 : 0.316
    const x = Math.sin(i * TAU / 10) * r
    const y = Math.cos(i * TAU / 10) * r
    if (!i) star.moveTo(x, y)
    else star.lineTo(x, y)
  }
  star.closePath()
  p.add(0xffdd20, new THREE.ExtrudeGeometry(star, {
    depth: 0.05, bevelSize: 0.019, bevelThickness: 0.022, bevelSegments: 2
  }), 0, centerY, 0.693)
  return p.mesh()
}

export function createFerrisWheel() {
  const wheel = new THREE.Group()
  wheel.name = 'Star Wheel'
  const p = new Parts()
  for (const side of [-1, 1]) {
    const z = 0.276 * side
    p.add(red, new THREE.TorusGeometry(radius, 0.083, 8, 64), 0, 0, z)
    p.add(cream, new THREE.TorusGeometry(radius - 0.21, 0.048, 8, 64), 0, 0, z)
    for (let i = 0; i < gondolaColors.length; i++) {
      const a = i * TAU / gondolaColors.length
      const x = Math.cos(a) * radius
      const y = Math.sin(a) * radius
      p.rod(cream, [0, 0, z], [x, y, z], 0.04)
      p.rod(gold, [x, y, 0], [x, y, z], 0.06)
      // A fine diagonal brace between the rims.
      const b = a + Math.PI / gondolaColors.length
      p.rod(cream, [x * 0.89, y * 0.89, z],
        [radius * Math.cos(b), radius * Math.sin(b), z], 0.024, 5)
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = i * TAU / 40
    p.ball(i % 4 ? lemon : cream, Math.cos(a) * radius, Math.sin(a) * radius,
      0.348, i % 4 ? 0.051 : 0.083)
  }
  const rim = p.mesh()
  rim.position.y = centerY
  wheel.add(wheelStand(), rim)
  gondolaColors.forEach((color, i) => {
    const a = i * TAU / gondolaColors.length
    const car = gondola(color)
    car.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0)
    rim.add(car)
  })
  return wheel
}

export function animateWheel(wheel, timeSeconds) {
  const rim = wheel.children[1]
  rim.rotation.z = timeSeconds * 0.128
  for (const car of rim.children) car.rotation.z = -rim.rotation.z
}

export function createLighthouse() {
  const tower = new THREE.Group()
  tower.name = 'Beacon'
  const p = new Parts()
  p.lathe(navy, [[0, 0], [0.61, 0], [0.61, 0.095], [0.56, 0.13], [0, 0.13]])
  p.lathe(cream, [[0.56, 0.126], [0.56, 0.2], [0.52, 0.236], [0, 0.236]])
  for (let i = 0; i < 5; i++) {
    const y = 0.23 + 0.34 * i
    const r = 0.51 - 0.041 * i
    p.lathe(i % 2 ? red : cream, [[r, y], [r - 0.041, y + 0.34]])
  }
  // Arched entrance and the brass-framed portholes on each landing.
  p.box(navy, 0, 0.38, 0.487, 0.218, 0.305, 0.063, 0.024)
  p.rod(navy, [0, 0.51, 0.452], [0, 0.51, 0.516], 0.109, 16)
  p.ball(gold, 0.058, 0.394, 0.52, 0.022)
  for (const [r, y] of [[0.408, 1.08], [0.326, 1.756]]) {
    for (const a of [0, Math.PI / 2, -Math.PI / 2]) {
      const point = d => [Math.sin(a) * d, y, Math.cos(a) * d]
      p.rod(navy, point(r - 0.027), point(r + 0.03), 0.102, 16)
      p.add(gold, new THREE.TorusGeometry(0.096, 0.018, 6, 16).rotateY(a), ...point(r + 0.023))
    }
  }
  p.lathe(navy, [[0.3, 1.9], [0.47, 1.984], [0.523, 1.984], [0.523, 2.047], [0, 2.047]])
  p.lathe(cream, [[0.346, 2.04], [0.346, 2.144], [0, 2.144]])
  for (let i = 0; i < 12; i++) {
    const x = Math.sin(i * TAU / 12)
    const z = Math.cos(i * TAU / 12)
    p.rod(navy, [0.49 * x, 2.04, 0.49 * z], [0.49 * x, 2.26, 0.49 * z], 0.015, 5)
    if (i % 2 === 1) {
      p.rod(navy, [0.29 * x, 2.14, 0.29 * z], [0.29 * x, 2.543, 0.29 * z], 0.027)
    }
  }
  p.add(navy, new THREE.TorusGeometry(0.49, 0.023, 6, 36).rotateX(Math.PI / 2), 0, 2.26, 0)
  p.lathe(gold, [[0.285, 2.135], [0.285, 2.53]])
  p.lathe(0xfff7a3, [[0.29, 2.216], [0.29, 2.475]])
  p.lathe(navy, [[0.28, 2.49], [0.405, 2.49], [0.405, 2.54]])
  p.lathe(red, [[0.416, 2.539], [0.389, 2.595], [0.3, 2.69], [0.175, 2.755], [0, 2.8]])
  p.rod(navy, [0, 2.77, 0], [0, 3.104, 0], 0.022)
  p.ball(gold, 0, 2.804, 0, 0.065)
  const flag = new THREE.Shape()
  flag.moveTo(0, 0)
  flag.lineTo(0.415, 0.138)
  flag.lineTo(0, 0.21)
  flag.closePath()
  p.add(red, new THREE.ExtrudeGeometry(flag, { depth: 0.027, bevelEnabled: false }), 0, 2.88, -0.013)
  tower.add(p.mesh())
  return tower
}

// The deck narrows towards the bow. Reuse this curve for the gunwales and rail.
function hullPoint(a, scale, y) {
  const c = Math.cos(a)
  return [1.2 * scale * c, y, 0.556 * scale * Math.sin(a) * (1 - 0.24 * c)]
}

function hullBand(profile) {
  const positions = []
  const indices = []
  const sides = 40
  for (const [s, y] of profile) {
    for (let i = 0; i < sides; i++) {
      const j = positions.length / 3
      positions.push(...hullPoint(i * TAU / sides, s, y))
      if (j < sides) continue
      const k = i + 1 === sides ? j + 1 - sides : j + 1
      indices.push(j - sides, j, k, j - sides, k, k - sides)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function createBoat() {
  const boat = new THREE.Group()
  boat.name = 'Cherry Tug'
  const p = new Parts()
  p.add(navy, hullBand([[0.78, -0.055], [0.84, 0.048], [0.87, 0.073]]))
  p.add(red, hullBand([[0.87, 0.073], [0.946, 0.19], [0.972, 0.322]]))
  p.add(navy, hullBand([[0.97, 0.262], [1, 0.28], [1, 0.339], [0.97, 0.361]]))
  p.add(cream, hullBand([[0.97, 0.36], [0.969, 0.397], [0.866, 0.397], [0.852, 0.347]]))
  p.add(0xeba85e, hullBand([[0.91, 0.354], [0, 0.354]]))
  for (const side of [-1, 1]) {
    for (const x of [-0.67, 0.5]) {
      const z = x < 0 ? 0.52 : 0.437
      p.rod(cream, [x, 0.39, side * (z - 0.044)], [x, 0.29, side * (z + 0.038)], 0.016)
      const tire = new THREE.TorusGeometry(0.117, 0.044, 7, 18)
      p.add(navy, tire.rotateY(side * x * 0.419), x, 0.205, side * (z + 0.028))
    }
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.218
    const b = hullPoint(a, 0.923, 0.615)
    if (i % 2 === 0) p.rod(cream, hullPoint(a, 0.923, 0.39), b, 0.018)
    if (i < 4) p.rod(cream, b, hullPoint(a + 0.218, 0.923, 0.615), 0.022)
  }
  p.box(cream, 0.115, 0.528, 0, 0.88, 0.365, 0.786, 0.071)
  p.box(glass, 0.115, 0.823, 0, 0.835, 0.255, 0.734, 0.069)
  p.box(cream, 0.5, 0.809, 0, 0.085, 0.24, 0.045, 0.01)
  for (const z of [-0.338, 0.338]) {
    for (const x of [-0.27, 0.115, 0.5]) {
      p.box(cream, x, 0.809, z, 0.062, 0.25, 0.075, 0.014)
    }
    p.add(cream, new THREE.TorusGeometry(0.132, 0.041, 8, 24), 0.1, 0.547, z * 1.222)
    for (let i = 0; i < 4; i++) {
      const stripe = new THREE.TorusGeometry(0.132, 0.045, 8, 4, 0.68)
      p.add(red, stripe.rotateZ(i * TAU / 4 + 0.43), 0.1, 0.547, z * 1.222)
    }
  }
  p.box(cream, 0.115, 0.94, 0, 1.024, 0.073, 0.85, 0.034)
  p.box(red, 0.115, 0.993, 0, 1.053, 0.089, 0.882, 0.043)
  p.rod(navy, [0.13, 1, 0], [0.13, 1.365, 0], 0.03)
  p.rod(gold, [0.13, 1.22, 0], [0.321, 1.22, 0], 0.045)
  p.ball(gold, 0.13, 1.37, 0, 0.066)
  p.lathe(navy, [[0.205, 0.35], [0.205, 0.521], [0.176, 0.57]], 20, -0.582)
  p.lathe(red, [[0.18, 0.55], [0.168, 1.146]], 20, -0.582)
  p.lathe(cream, [[0.179, 0.82], [0.178, 0.967]], 20, -0.582)
  p.lathe(navy, [[0.183, 1.103], [0.195, 1.178], [0.115, 1.178], [0.11, 1], [0, 1]], 20, -0.582)
  boat.add(p.mesh())
  return boat
}
