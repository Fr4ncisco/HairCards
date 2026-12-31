import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { HeadMesh, Piece } from '../core/hair';
import type { HeadFit } from '../core/headfit';
import type { V3 } from '../core/mesh';
import { onHead, type Project } from '../core/project';
import type { Sight } from '../core/strips';
import { ALPHA_CUTOFF } from '../export/glb';
import { h } from './dom';
import { Gizmo, RING, type GizmoPart, type GizmoState } from './gizmo';

export type Shading = 'material' | 'wire' | 'uv';
/** Editing in a hairstyle. `handles` are the points of the selected strip or surface and `lines` finer lines through them, in centimetres. Every `row` handles there is a root. */
export interface StripView { strip: number | null; handles: V3[]; row: number; lines: V3[][]; gizmo: GizmoState | null; /** Dragging over the head draws. */ drawing: boolean }
/** Change of a point since its drag started. Movement in centimetres, with the position of the camera. */
export type PointChange = { kind: 'move'; move: V3; eye: V3 } | { kind: 'roll'; degrees: number } | { kind: 'width'; factor: number };
/** Imported hair: where its middle is and how large it is, in metres, where the head goes in it, and its selected pieces. */
export interface ImportView { centre: V3; size: number; fit: HeadFit | null; picked: Set<number> }
export interface StripEvents {
  onPiece(id: number | null, toggle: boolean): void;
  onStrip(id: number | null): void;
  /** A line can start under the pointer. */
  canDraw(sight: Sight): boolean;
  /** A line is being drawn. The first `start` may refuse it by giving false. */
  onDraw(step: 'start' | 'move' | 'end', sight: Sight): boolean;
  /** A point was clicked. */
  onPoint(point: number): void;
  /** `done` is true once, when the drag ends. */
  onDrag(point: number, change: PointChange, done: boolean): void;
}
/** How close to a handle, in pixels, a click has to be. */
const GRAB = 14;
/** The same with the gizmo on screen, whose parts are close. */
const GRAB_NEAR = 9;

/** 3D preview of the card meshes, using the textures of the atlas renderer. */
export class View3D {
  readonly el: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.005, 50);
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight(0xffffff, 3);
  private group = new THREE.Group();
  private bars = new THREE.Group();
  private head = new THREE.Group();
  private scalpMaterial = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  private map: THREE.DataTexture | null = null;
  private normal: THREE.DataTexture | null = null;
  private material = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0, specularIntensity: 0.4 });
  private uvMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: uvGrid() });
  private wire = new THREE.MeshBasicMaterial({ color: 0xf3c9a8, wireframe: true });
  private barMaterial = new THREE.MeshBasicMaterial({ color: 0xd58a55 });
  private shading: Shading = 'material';
  private edit: StripView | null = null;
  private own: ImportView | null = null;
  private handles = new THREE.Group();
  private gizmo = new Gizmo();
  private dot = new THREE.SphereGeometry(1, 16, 12);
  private dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffb27a, depthTest: false, transparent: true });
  private rootMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  private lineMaterial = new THREE.LineBasicMaterial({ color: 0xffb27a, depthTest: false, transparent: true });
  private pickedMaterial = new THREE.MeshBasicMaterial({ color: 0xd58a55, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  /** Shows the selected strip faintly through the hair that covers it. */
  private ghostMaterial = new THREE.MeshBasicMaterial({ color: 0xffb27a, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthTest: false });
  /** Steps of the line drawn since the last frame. */
  private pending: Sight[] = [];
  private frame = 0;
  private framed = false;

  constructor(private onPick: (i: number, toggle: boolean) => void, private events: StripEvents) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    // Thin strands fade in the mipmaps and would drop below the cutoff from afar. Raising alpha with
    // the mip level keeps their coverage, like "scale mips for alpha coverage" does in Unreal.
    this.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `
        #ifdef USE_ALPHATEST
          vec2 texel = vMapUv * vec2(textureSize(map, 0));
          float lod = max(0.0, 0.5 * log2(max(dot(dFdx(texel), dFdx(texel)), dot(dFdy(texel), dFdy(texel)))));
          diffuseColor.a *= 1.0 + lod * 0.5;
        #endif
        #include <alphatest_fragment>`);
    };
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const canvas = this.renderer.domElement;
    this.el = h('div', { className: 'viewport' }, canvas);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.0012;
    this.scene.add(this.group, this.bars, this.handles, this.gizmo.group, this.head, this.sun, new THREE.HemisphereLight(0xffffff, 0x6a5a50, 1.4));
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.addEventListener('change', () => this.schedule());
    this.setLight(-40);
    this.setBackground('checker');
    new ResizeObserver(() => this.resize()).observe(this.el);
    canvas.addEventListener('dblclick', () => this.fit());
    this.addDragging(canvas);
    let down = [0, 0];
    canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
      const ray = this.rayAt(e);
      const hit = ray.intersectObjects([...this.group.children, ...(this.head.visible ? this.head.children : [])], false)[0];
      if (this.edit?.drawing) return;
      if (this.own) this.events.onPiece((hit?.object.userData.strip as number | undefined) ?? null, e.ctrlKey || e.metaKey || e.shiftKey);
      else if (this.edit) this.events.onStrip((hit?.object.userData.strip as number | undefined) ?? null);
      else if (hit?.object.userData.index !== undefined) this.onPick(hit.object.userData.index as number, e.ctrlKey || e.metaKey || e.shiftKey);
    });
  }

  private rayAt(e: PointerEvent): THREE.Raycaster {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    return ray;
  }

  private eye(): V3 {
    const { x, y, z } = this.camera.position;
    return [x * 100, y * 100, z * 100];
  }

  private sight(e: PointerEvent): Sight {
    const d = this.rayAt(e).ray.direction;
    const look = this.camera.getWorldDirection(new THREE.Vector3());
    return { eye: this.eye(), way: [d.x, d.y, d.z], look: [look.x, look.y, look.z] };
  }

  /** Index of the handle under the pointer, or -1. */
  private handleAt(e: PointerEvent): number {
    let best = -1;
    let near = this.gizmo.state ? GRAB_NEAR : GRAB;
    this.edit?.handles.forEach((p, i) => {
      const s = this.toScreen(new THREE.Vector3(...p).multiplyScalar(0.01));
      const d = Math.hypot(s.x - e.clientX, s.y - e.clientY);
      if (d < near) { near = d; best = i; }
    });
    return best;
  }

  /** Position on the page, in pixels, of a point in metres. */
  private toScreen(v: THREE.Vector3): { x: number; y: number } {
    const r = this.renderer.domElement.getBoundingClientRect();
    const s = v.clone().project(this.camera);
    return { x: r.left + ((s.x + 1) / 2) * r.width, y: r.top + ((1 - s.y) / 2) * r.height };
  }

  private gizmoAt(e: PointerEvent): GizmoPart | null {
    return this.gizmo.hit({ x: e.clientX, y: e.clientY }, (v) => this.toScreen(v));
  }

  /** Starts a drag. The result reads the change since then from a pointer event, or null when the pointer gives none. */
  private startDrag(e: PointerEvent, point: number, part: GizmoPart | null): ((e: PointerEvent) => PointChange | null) | null {
    const plane = new THREE.Plane();
    const onPlane = (ev: PointerEvent) => this.rayAt(ev).ray.intersectPlane(plane, new THREE.Vector3());
    const look = this.camera.getWorldDirection(new THREE.Vector3());
    if (!part) {
      // points move on a plane that faces the camera
      plane.setFromNormalAndCoplanarPoint(look, new THREE.Vector3(...this.edit!.handles[point]).multiplyScalar(0.01));
      const from = onPlane(e);
      return from && ((ev) => {
        const d = onPlane(ev)?.sub(from).multiplyScalar(100);
        return d ? { kind: 'move', move: [d.x, d.y, d.z], eye: this.eye() } : null;
      });
    }
    const state = this.gizmo.state!;
    const centre = new THREE.Vector3(...state.centre).multiplyScalar(0.01);
    const middle = this.toScreen(centre);
    const view = centre.clone().sub(this.camera.position).normalize();
    if (part.kind === 'move') {
      // the plane holds the arrow and faces the camera as much as it can
      const axis = new THREE.Vector3(...part.axis);
      plane.setFromNormalAndCoplanarPoint(view.clone().addScaledVector(axis, -view.dot(axis)).normalize(), centre);
      const from = onPlane(e);
      return from && ((ev) => {
        const d = onPlane(ev)?.sub(from).dot(axis);
        return d === undefined ? null : { kind: 'move', move: part.axis.map((c) => c * d * 100) as V3, eye: this.eye() };
      });
    }
    if (part.kind === 'width') {
      const tip = this.toScreen(centre.clone().addScaledVector(new THREE.Vector3(...state.side), part.sign * 0.01));
      const length = Math.hypot(tip.x - middle.x, tip.y - middle.y) || 1;
      const along = (ev: PointerEvent) => ((ev.clientX - middle.x) * (tip.x - middle.x) + (ev.clientY - middle.y) * (tip.y - middle.y)) / length;
      const from = along(e);
      const half = Math.max(1, length * state.half); // the edge moves as much as the pointer
      return (ev) => ({ kind: 'width', factor: Math.max(0, 1 + (along(ev) - from) / half) });
    }
    const axis = new THREE.Vector3(...state.axis);
    const facing = view.dot(axis);
    let last = { x: e.clientX, y: e.clientY };
    let total = 0;
    if (Math.abs(facing) > 0.3) {
      // the ring is seen as a circle: follow the pointer around it
      plane.setFromNormalAndCoplanarPoint(axis, centre);
      let arm = onPlane(e)?.sub(centre) ?? null;
      return arm && ((ev) => {
        const now = onPlane(ev)?.sub(centre);
        if (!now || !arm) return null;
        total += Math.atan2(arm.clone().cross(now).dot(axis), arm.dot(now));
        arm = now;
        return { kind: 'roll', degrees: (total * 180) / Math.PI };
      });
    }
    // the ring is seen from its edge: its near side follows the pointer like a wheel
    const near = centre.clone().addScaledVector(axis.clone().cross(view).normalize(), -0.01);
    const tip = this.toScreen(near);
    const length = Math.hypot(tip.x - middle.x, tip.y - middle.y) || 1;
    return (ev) => {
      total += ((ev.clientX - last.x) * (tip.x - middle.x) + (ev.clientY - last.y) * (tip.y - middle.y)) / length;
      last = { x: ev.clientX, y: ev.clientY };
      return { kind: 'roll', degrees: ((total / RING) * 180) / Math.PI };
    };
  }

  /** Dragging of points and gizmo. Runs before the orbit controls and keeps the event from them. */
  private addDragging(canvas: HTMLCanvasElement): void {
    let line: number | null = null; // pointer that draws
    let drag: { point: number; read: (e: PointerEvent) => PointChange | null; pointer: number; last: PointChange | null } | null = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || drag || line !== null) return;
      if (this.edit?.drawing && e.altKey) return; // turns the view
      if (this.edit?.drawing) {
        if (!this.events.onDraw('start', this.sight(e))) return;
        e.stopImmediatePropagation();
        line = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      let point = this.handleAt(e);
      const part = point < 0 ? this.gizmoAt(e) : null;
      if (part) point = this.gizmo.state!.point;
      if (point < 0) return;
      e.stopImmediatePropagation();
      const read = this.startDrag(e, point, part);
      if (!read) return;
      drag = { point, read, pointer: e.pointerId, last: null };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }, { capture: true });
    canvas.addEventListener('pointermove', (e) => {
      if (line !== null) {
        // fast movements come grouped, and each step shapes the line
        if (e.pointerId === line) for (const step of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.pending.push(this.sight(step));
        if (e.pointerId === line) this.schedule();
        return;
      }
      if (!drag) {
        if (!this.edit) return;
        if (this.edit.drawing) { canvas.style.cursor = !e.buttons && this.events.canDraw(this.sight(e)) ? 'crosshair' : ''; return; }
        const point = this.handleAt(e);
        const part = point < 0 ? this.gizmoAt(e) : null;
        canvas.style.cursor = point < 0 && !part ? '' : 'grab';
        if (this.gizmo.hover(part)) this.schedule();
        return;
      }
      if (e.pointerId !== drag.pointer) return;
      const change = drag.read(e);
      if (!change) return;
      drag.last = change;
      this.events.onDrag(drag.point, change, false);
    });
    const end = (e: PointerEvent) => {
      if (line !== null && e.pointerId === line) {
        e.stopImmediatePropagation();
        line = null;
        this.drawPending();
        this.events.onDraw('end', this.sight(e));
        return;
      }
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation(); // letting go is not a click on the hair behind
      const { point, last } = drag;
      drag = null;
      canvas.style.cursor = '';
      if (last) this.events.onDrag(point, last, true);
      else this.events.onPoint(point);
    };
    canvas.addEventListener('pointerup', end, { capture: true });
    canvas.addEventListener('pointercancel', end, { capture: true });
  }

  private drawPending(): void {
    const steps = this.pending;
    this.pending = [];
    for (const s of steps) this.events.onDraw('move', s);
  }

  private setEdit(edit: StripView | null): void {
    this.edit = edit;
    for (const o of this.handles.children) if (o instanceof THREE.Line) o.geometry.dispose();
    this.handles.clear();
    this.gizmo.set(edit?.gizmo ?? null);
    if (!edit) return;
    for (const points of edit.lines) {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p).multiplyScalar(0.01))), this.lineMaterial);
      line.renderOrder = 10;
      this.handles.add(line);
    }
    edit.handles.forEach((p, i) => {
      const dot = new THREE.Mesh(this.dot, i % edit.row ? this.dotMaterial : this.rootMaterial);
      dot.position.set(...p).multiplyScalar(0.01);
      dot.renderOrder = 11;
      this.handles.add(dot);
    });
  }

  /** Pixels come with the first row at the top, which matches the UVs of the cards. */
  setTextures(w: number, hgt: number, color: Uint8Array<ArrayBuffer>, normal: Uint8Array<ArrayBuffer>): void {
    const make = (data: Uint8Array<ArrayBuffer>, srgb: boolean) => {
      const t = new THREE.DataTexture(data, w, hgt, THREE.RGBAFormat);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      t.needsUpdate = true;
      return t;
    };
    this.map?.dispose();
    this.normal?.dispose();
    this.map = this.material.map = make(color, true);
    this.normal = this.material.normalMap = make(normal, false);
    this.material.needsUpdate = true;
    this.schedule();
  }

  setPieces(project: Project, pieces: Piece[], selection: Set<number>, head: HeadMesh | null, edit: StripView | null = null, own: ImportView | null = null): void {
    const styled = project.hair.style !== 'cards';
    for (const o of this.group.children) (o as THREE.Mesh).geometry.dispose();
    for (const o of this.bars.children) (o as THREE.Mesh).geometry.dispose();
    this.group.clear();
    this.bars.clear();
    this.setEdit(edit);
    // imported hair may have any size and place, so it is brought to the head, or to the middle without one
    this.own = own;
    const scale = own ? (own.fit ? 1 / own.fit.scale : 0.3 / own.size) : 1;
    for (const g of [this.group, this.bars]) {
      g.scale.setScalar(scale);
      g.position.set(...(own?.fit?.offset ?? own?.centre ?? [0, 0, 0])).multiplyScalar(-scale);
    }
    const mask = project.mesh.alpha === 'mask';
    if (this.material.transparent === mask) {
      this.material.transparent = !mask;
      this.material.needsUpdate = true;
    }
    this.material.alphaTest = mask ? ALPHA_CUTOFF : 0.01;
    this.material.depthWrite = mask;

    if (head && !this.head.children.length) this.addHead(head);
    this.head.visible = project.hair.showHead && (onHead(project.hair.style) || !!own?.fit);
    const place = own && project.imported?.head;
    this.head.scale.setScalar(place ? place.size / 100 : 1);
    this.head.position.set(0, place ? place.up / 100 : 0, place ? place.forward / 100 : 0);
    this.head.rotation.y = place ? (place.turn * Math.PI) / 180 : 0;
    this.head.updateMatrixWorld(true);
    this.scalpMaterial.color.set(project.color.root);
    this.sun.castShadow = styled;
    pieces.forEach(({ index, strip, mesh: m, x }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
      g.setAttribute('tangent', new THREE.BufferAttribute(m.tangents, 4));
      g.setAttribute('uv', new THREE.BufferAttribute(m.uvs, 2));
      g.setIndex(new THREE.BufferAttribute(m.indices, 1));
      const mesh = new THREE.Mesh(g, this.shading === 'uv' ? this.uvMaterial : this.material);
      mesh.position.x = x;
      mesh.userData.index = index;
      mesh.userData.strip = strip;
      mesh.castShadow = mesh.receiveShadow = styled;
      this.group.add(mesh);
      if (this.shading === 'wire') {
        const wire = new THREE.Mesh(g, this.wire);
        wire.position.x = x;
        wire.userData.index = index;
        wire.userData.strip = strip;
        this.group.add(wire);
      }
      if (strip !== undefined && (own ? own.picked.has(strip) : edit?.strip === strip)) {
        const ghost = new THREE.Mesh(g, this.ghostMaterial);
        ghost.renderOrder = 9;
        this.bars.add(new THREE.Mesh(g, this.pickedMaterial), ghost);
      }
      if (!styled && selection.has(index)) {
        const t = Math.max(0.0006, m.width * 0.03);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(m.width, t, t), this.barMaterial);
        bar.position.set(x, t * 2, 0);
        this.bars.add(bar);
      }
    });
    this.group.updateMatrixWorld(true); // a click may come before the next frame
    if (!this.framed) this.fit();
    this.schedule();
  }

  private addHead(h3: HeadMesh): void {
    const skin = new THREE.MeshStandardMaterial({ color: 0xa8a09a, roughness: 0.75 });
    for (const [index, material] of [[h3.skin, skin], [h3.scalp, this.scalpMaterial]] as const) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(h3.positions, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(h3.normals, 3));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      const mesh = new THREE.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      this.head.add(mesh);
    }
  }

  setShading(s: Shading): void { this.shading = s; }

  setLight(degrees: number): void {
    const a = (degrees * Math.PI) / 180;
    this.sun.position.set(Math.sin(a), 0.7, Math.cos(a));
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -0.22;
    c.right = c.top = 0.22;
    c.near = 0.5;
    c.far = 2;
    c.updateProjectionMatrix();
    this.schedule();
  }

  setBackground(c: 'checker' | string): void {
    this.scene.background = new THREE.Color(c === 'checker' ? '#3a3a3c' : c);
    this.schedule();
  }

  fit(): void {
    const box = new THREE.Box3().setFromObject(this.group);
    if (this.head.visible) box.expandByObject(this.head);
    if (box.isEmpty() || !this.el.clientWidth) return;
    this.camera.aspect = this.el.clientWidth / this.el.clientHeight;
    this.camera.updateProjectionMatrix();
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const dist = Math.max(size.y / 2 / tan, size.x / 2 / tan / this.camera.aspect) * 1.12 + size.z / 2;
    this.controls.target.copy(centre);
    this.camera.position.set(centre.x + dist * 0.25, centre.y + dist * 0.08, centre.z + dist);
    this.controls.update();
    this.framed = true;
    this.schedule();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: hgt } = this.el;
    if (!w || !hgt) return;
    this.renderer.setSize(w, hgt, false);
    this.camera.aspect = w / hgt;
    this.camera.updateProjectionMatrix();
    if (!this.framed) this.fit();
    this.schedule();
  }

  private schedule(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.drawPending();
      // handles keep the same size on screen
      const pixel = (Math.tan((this.camera.fov * Math.PI) / 360) * 2) / (this.el.clientHeight || 1);
      this.gizmo.update(this.camera, pixel);
      for (const o of this.handles.children) if (o instanceof THREE.Mesh) o.scale.setScalar(pixel * 5.5 * o.position.distanceTo(this.camera.position));
      this.renderer.render(this.scene, this.camera);
    });
  }
}

/** Numbered grid that makes stretching and orientation visible. */
function uvGrid(): THREE.CanvasTexture {
  const n = 32;
  const c = h('canvas', { width: 1024, height: 1024 });
  const g = c.getContext('2d')!;
  const s = 1024 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    g.fillStyle = `hsl(${(y / n) * 300} 45% ${(x + y) % 2 ? 62 : 42}%)`;
    g.fillRect(x * s, y * s, s, s);
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
