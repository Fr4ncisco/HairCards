import * as THREE from 'three';
import type { V3 } from '../core/mesh';

/** What the gizmo shows. `all` shows everything at once. */
export const GIZMO_MODES = ['all', 'move', 'roll', 'width'] as const;
export type GizmoMode = (typeof GIZMO_MODES)[number];
/** Place of the gizmo in centimetres. `axis` runs along the strip and `side` across it; `half` is half its width. */
export interface GizmoState { point: number; centre: V3; axis: V3; side: V3; half: number; mode: GizmoMode }
export type GizmoPart = { kind: 'move'; axis: V3 } | { kind: 'roll' } | { kind: 'width'; sign: 1 | -1 };
type Screen = { x: number; y: number };

// Sizes in pixels. The parts keep their size on screen at any distance.
export const RING = 38;
const ARROW = [48, 84] as const;
/** Gap between the edge of the strip and its square. */
const GAP = 30;
const AXES: [V3, number][] = [[[1, 0, 0], 0xff5a5a], [[0, 1, 0], 0x7ddc5a], [[0, 0, 1], 0x5a9cff]];

const toSegment = (p: Screen, a: Screen, b: Screen) => {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a.x + dx * k - p.x, a.y + dy * k - p.y);
};
const flat = (color: number) => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

/** Arrows to move, a ring to turn and two squares to widen a point of a strip. */
export class Gizmo {
  readonly group = new THREE.Group();
  state: GizmoState | null = null;
  private arrows: { axis: V3; el: THREE.Group; material: THREE.MeshBasicMaterial }[] = [];
  private ring = new THREE.Mesh(new THREE.TorusGeometry(RING, 1.4, 8, 72), flat(0xffd24a));
  private squares: THREE.Mesh[] = [];
  private bar = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, 1.4), flat(0xffffff));
  private squareMaterial = flat(0xffffff);
  private hovered = '';

  constructor() {
    for (const [axis, color] of AXES) {
      const material = flat(color);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, ARROW[1] - 12 - ARROW[0], 8), material);
      shaft.position.y = (ARROW[0] + ARROW[1] - 12) / 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(5, 13, 14), material);
      tip.position.y = ARROW[1] - 6;
      const el = new THREE.Group().add(shaft, tip);
      el.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...axis));
      this.arrows.push({ axis, el, material });
      this.group.add(el);
    }
    for (let i = 0; i < 2; i++) this.squares.push(new THREE.Mesh(new THREE.BoxGeometry(9, 9, 9), this.squareMaterial));
    this.group.add(this.ring, this.bar, ...this.squares);
    this.group.traverse((o) => { o.renderOrder = 12; });
    this.group.visible = false;
  }

  set(state: GizmoState | null): void {
    this.state = state;
    this.group.visible = !!state;
    if (!state) return;
    this.group.position.set(...state.centre).multiplyScalar(0.01);
    const [axis, side] = [new THREE.Vector3(...state.axis), new THREE.Vector3(...state.side)];
    this.ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
    this.bar.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, axis.clone().cross(side), axis));
    for (const s of this.squares) s.quaternion.copy(this.bar.quaternion);
  }

  /** Adapts the size to the camera. `pixel` is the size of a pixel, in metres, one metre away from it. */
  update(camera: THREE.PerspectiveCamera, pixel: number): void {
    const { state } = this;
    if (!state) return;
    const away = this.group.position.clone().sub(camera.position);
    const size = pixel * away.length();
    this.group.scale.setScalar(size);
    const view = away.normalize();
    const shows = (m: GizmoMode) => state.mode === 'all' || state.mode === m;
    // a part seen from its end cannot be dragged in a predictable way
    const seen = (v: V3) => Math.abs(view.dot(new THREE.Vector3(...v))) < 0.96;
    for (const a of this.arrows) a.el.visible = shows('move') && seen(a.axis);
    this.ring.visible = shows('roll');
    const wide = shows('width') && seen(state.side);
    const reach = state.half / 100 / size + GAP;
    this.bar.visible = wide;
    this.bar.scale.x = reach * 2;
    this.squares.forEach((s, i) => { s.visible = wide; s.position.set(...state.side).multiplyScalar(i ? -reach : reach); });
    this.group.updateMatrixWorld();
  }

  /** Part under the pointer. `project` turns a world position into pixels. */
  hit(p: Screen, project: (v: THREE.Vector3) => Screen): GizmoPart | null {
    if (!this.state) return null;
    const at = (v: THREE.Vector3) => project(this.group.localToWorld(v));
    for (const [i, s] of this.squares.entries()) {
      const c = at(s.position.clone());
      if (s.visible && Math.hypot(c.x - p.x, c.y - p.y) < 11) return { kind: 'width', sign: i ? -1 : 1 };
    }
    for (const { axis, el } of this.arrows) {
      const [a, b] = ARROW.map((d) => at(new THREE.Vector3(...axis).multiplyScalar(d)));
      if (el.visible && toSegment(p, a, b) < 8) return { kind: 'move', axis };
    }
    if (this.ring.visible) {
      const points = Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return at(new THREE.Vector3(Math.cos(a) * RING, Math.sin(a) * RING, 0).applyQuaternion(this.ring.quaternion));
      });
      if (points.some((q, i) => i && toSegment(p, points[i - 1], q) < 7)) return { kind: 'roll' };
    }
    return null;
  }

  /** Brightens the part under the pointer. True when that changed. */
  hover(part: GizmoPart | null): boolean {
    const key = part ? part.kind + (part.kind === 'move' ? part.axis.join() : '') : '';
    if (key === this.hovered) return false;
    this.hovered = key;
    for (const a of this.arrows) a.material.color.set(key === `move${a.axis.join()}` ? 0xffffff : AXES.find(([v]) => v === a.axis)![1]);
    (this.ring.material as THREE.MeshBasicMaterial).color.set(key === 'roll' ? 0xffffff : 0xffd24a);
    this.squareMaterial.color.set(key === 'width' ? 0xffb27a : 0xffffff);
    return true;
  }
}
