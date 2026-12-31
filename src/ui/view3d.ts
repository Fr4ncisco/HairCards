import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { HeadMesh, Piece } from '../core/hair';
import type { V3 } from '../core/mesh';
import type { Project } from '../core/project';
import { ALPHA_CUTOFF } from '../export/glb';
import { h } from './dom';

export type Shading = 'material' | 'wire' | 'uv';
/** Editing in a hairstyle. `handles` are the points of the selected strip and `curve` a finer line through them, in centimetres. */
export interface StripView { strip: number | null; handles: V3[]; curve: V3[] }
export interface StripEvents {
  onStrip(id: number | null): void;
  /** Movement in centimetres since the drag started, and the position of the camera. `done` is true once, when it ends. */
  onDrag(point: number, move: V3, eye: V3, done: boolean): void;
}
/** How close to a handle, in pixels, a click has to be. */
const GRAB = 14;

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
  private handles = new THREE.Group();
  private dot = new THREE.SphereGeometry(1, 16, 12);
  private dotMaterial = new THREE.MeshBasicMaterial({ color: 0xffb27a, depthTest: false, transparent: true });
  private rootMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true });
  private lineMaterial = new THREE.LineBasicMaterial({ color: 0xffb27a, depthTest: false, transparent: true });
  private pickedMaterial = new THREE.MeshBasicMaterial({ color: 0xd58a55, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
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
    this.scene.add(this.group, this.bars, this.handles, this.head, this.sun, new THREE.HemisphereLight(0xffffff, 0x6a5a50, 1.4));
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
      if (this.edit) this.events.onStrip((hit?.object.userData.strip as number | undefined) ?? null);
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

  /** Index of the handle under the pointer, or -1. */
  private handleAt(e: PointerEvent): number {
    const r = this.renderer.domElement.getBoundingClientRect();
    let best = -1;
    let near = GRAB;
    this.edit?.handles.forEach((p, i) => {
      const s = new THREE.Vector3(...p).multiplyScalar(0.01).project(this.camera);
      const d = Math.hypot(r.left + ((s.x + 1) / 2) * r.width - e.clientX, r.top + ((1 - s.y) / 2) * r.height - e.clientY);
      if (d < near) { near = d; best = i; }
    });
    return best;
  }

  /** Handles move on a plane that faces the camera. Runs before the orbit controls and keeps the event from them. */
  private addDragging(canvas: HTMLCanvasElement): void {
    let drag: { point: number; from: THREE.Vector3; plane: THREE.Plane; pointer: number; move: V3; moved: boolean } | null = null;
    canvas.addEventListener('pointerdown', (e) => {
      const point = e.button === 0 && !drag ? this.handleAt(e) : -1;
      if (point < 0) return;
      e.stopImmediatePropagation();
      const at = new THREE.Vector3(...this.edit!.handles[point]).multiplyScalar(0.01);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new THREE.Vector3()), at);
      const from = this.rayAt(e).ray.intersectPlane(plane, new THREE.Vector3());
      if (!from) return;
      drag = { point, from, plane, pointer: e.pointerId, move: [0, 0, 0], moved: false };
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }, { capture: true });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (this.edit) canvas.style.cursor = this.handleAt(e) < 0 ? '' : 'grab';
        return;
      }
      if (e.pointerId !== drag.pointer) return;
      const at = this.rayAt(e).ray.intersectPlane(drag.plane, new THREE.Vector3());
      if (!at) return;
      const d = at.sub(drag.from).multiplyScalar(100);
      drag.move = [d.x, d.y, d.z];
      drag.moved = true;
      this.events.onDrag(drag.point, drag.move, this.eye(), false);
    });
    const end = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation(); // letting go is not a click on the hair behind
      const { point, move, moved } = drag;
      drag = null;
      canvas.style.cursor = '';
      if (moved) this.events.onDrag(point, move, this.eye(), true);
    };
    canvas.addEventListener('pointerup', end, { capture: true });
    canvas.addEventListener('pointercancel', end, { capture: true });
  }

  private setEdit(edit: StripView | null): void {
    this.edit = edit;
    for (const o of this.handles.children) if (o instanceof THREE.Line) o.geometry.dispose();
    this.handles.clear();
    if (!edit?.handles.length) return;
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(edit.curve.map((p) => new THREE.Vector3(...p).multiplyScalar(0.01))), this.lineMaterial);
    line.renderOrder = 10;
    this.handles.add(line);
    edit.handles.forEach((p, i) => {
      const dot = new THREE.Mesh(this.dot, i ? this.dotMaterial : this.rootMaterial);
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

  setPieces(project: Project, pieces: Piece[], selection: Set<number>, head: HeadMesh | null, edit: StripView | null = null): void {
    const styled = project.hair.style !== 'cards';
    for (const o of this.group.children) (o as THREE.Mesh).geometry.dispose();
    for (const o of this.bars.children) (o as THREE.Mesh).geometry.dispose();
    this.group.clear();
    this.bars.clear();
    this.setEdit(edit);
    const mask = project.mesh.alpha === 'mask';
    if (this.material.transparent === mask) {
      this.material.transparent = !mask;
      this.material.needsUpdate = true;
    }
    this.material.alphaTest = mask ? ALPHA_CUTOFF : 0.01;
    this.material.depthWrite = mask;

    if (head && !this.head.children.length) this.addHead(head);
    this.head.visible = styled && project.hair.showHead;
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
      if (edit && edit.strip === strip) this.bars.add(new THREE.Mesh(g, this.pickedMaterial));
      if (!styled && selection.has(index)) {
        const t = Math.max(0.0006, m.width * 0.03);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(m.width, t, t), this.barMaterial);
        bar.position.set(x, t * 2, 0);
        this.bars.add(bar);
      }
    });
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
      // handles keep the same size on screen
      const size = (Math.tan((this.camera.fov * Math.PI) / 360) * 2 * 5.5) / (this.el.clientHeight || 1);
      for (const o of this.handles.children) if (o instanceof THREE.Mesh) o.scale.setScalar(size * o.position.distanceTo(this.camera.position));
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
