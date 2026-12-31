"""Sends hair to the HairCards page and puts the new UVs and textures back on it.

The page reads the mesh from a small server that only this computer can reach. Every time hair is
sent the server gets a new secret, and it answers only to that page.
"""
import hmac
import json
import os
import queue
import re
import secrets
import struct
import tempfile
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

import bpy
import numpy as np

PAGE = "https://fr4ncisco.github.io/HairCards/"
MAGIC = b"HCRD"
UV_NAME = "HairCards"
LIMIT = 300 * 1024 * 1024
# Custom properties that remember what a mesh looked like before
OLD_UV = "haircards_uv"
OLD_COUNT = "haircards_slots"
OLD_SLOT = "haircards_slot_"
TAG = "haircards"
OBJECT_TAG = "haircards_object"
SHINE = "HairCards Shine"
# Goes up when the nodes the add-on makes change, to bring older materials up to date once
LOOK = 2


# --- Messages: header, JSON and binary parts, each one starting at a multiple of 4

def pack(info, parts):
    text = json.dumps({**info, "parts": [len(p) for p in parts]}).encode()
    pad = lambda b: b + b"\0" * (-len(b) % 4)
    return b"".join([MAGIC, struct.pack("<I", len(text)), pad(text), *(pad(p) for p in parts)])


def unpack(data):
    if data[:4] != MAGIC:
        raise ValueError("Unexpected data")
    size = struct.unpack_from("<I", data, 4)[0]
    info = json.loads(data[8:8 + size])
    at = 8 + size + (-size % 4)
    parts = []
    for n in info["parts"]:
        if n < 0 or at + n > len(data):
            raise ValueError("Incomplete data")
        parts.append(data[at:at + n])
        at += n + (-n % 4)
    return info, parts


# --- Reading the hair

def read_mesh(obj):
    """Arrays of one object in metres, Y up, as glTF uses."""
    mesh = obj.data
    n, loops = len(mesh.vertices), len(mesh.loops)
    pos = np.empty(n * 3, np.float32)
    mesh.vertices.foreach_get("co", pos)
    nor = np.empty(loops * 3, np.float32)
    mesh.corner_normals.foreach_get("vector", nor)
    corners = np.empty(loops, np.int32)
    mesh.loops.foreach_get("vertex_index", corners)
    sizes = np.empty(len(mesh.polygons), np.int32)
    mesh.polygons.foreach_get("loop_total", sizes)
    # after a first visit the original UVs still say where the cards are
    layer = mesh.uv_layers.get(mesh.get(OLD_UV, "")) or mesh.uv_layers.active
    uv = None
    if layer and layer.name != UV_NAME:
        uv = np.empty(loops * 2, np.float32)
        layer.uv.foreach_get("vector", uv)
        uv[1::2] = 1 - uv[1::2]
    m = np.array(obj.matrix_world)
    pos = pos.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
    turn = np.linalg.inv(m[:3, :3]) if abs(np.linalg.det(m[:3, :3])) > 1e-12 else np.eye(3)
    nor = nor.reshape(-1, 3) @ turn
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-12)
    y_up = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float32)
    return y_up(pos), sizes, corners, uv, y_up(nor)


def hair_objects(context):
    """Selected meshes, each mesh once."""
    seen = {}
    for obj in context.selected_objects:
        if obj.type == "MESH" and len(obj.data.polygons):
            seen.setdefault(obj.data.name, obj)
    return list(seen.values())


def build_message(objects):
    parts = [read_mesh(o) for o in objects]
    base, corners = 0, []
    for pos, _, c, _, _ in parts:
        corners.append(c + base)
        base += len(pos)
    has_uv = any(p[3] is not None for p in parts)
    uvs = [p[3] if p[3] is not None else np.zeros(len(p[2]) * 2, np.float32) for p in parts]
    arrays = [
        np.concatenate([p[0] for p in parts]).astype("<f4"), np.concatenate([p[1] for p in parts]).astype("<u4"),
        np.concatenate(corners).astype("<u4"), np.concatenate(uvs).astype("<f4") if has_uv else np.empty(0, "<f4"),
        np.concatenate([p[4] for p in parts]).astype("<f4"),
    ]
    return pack({"name": objects[0].name}, [a.tobytes() for a in arrays])


# --- Putting the design on the mesh. Runs in the main thread

def load_image(name, data, is_color):
    path = os.path.join(tempfile.gettempdir(), f"haircards_{secrets.token_hex(8)}.png")
    try:
        with open(path, "wb") as f:
            f.write(data)
        image = bpy.data.images.load(path)
        image.pack()
    finally:
        if os.path.exists(path):
            os.remove(path)
    image.colorspace_settings.name = "sRGB" if is_color else "Non-Color"
    image.alpha_mode = "CHANNEL_PACKED"
    image.filepath_raw = f"//{name}.png"
    old = next((i for i in bpy.data.images if i != image and i.get(TAG) == name), None)
    if old:
        old.user_remap(image)
        bpy.data.images.remove(old)
    image.name = name
    image[TAG] = name
    return image


def shine_group():
    """A band of light across the strands that moves with the viewer, as real hair has. Only for looking at it in
    Blender: it adds no textures, and Shine at 0 turns it off."""
    group = bpy.data.node_groups.get(SHINE)
    if group:
        return group
    group = bpy.data.node_groups.new(SHINE, "ShaderNodeTree")
    for name, kind, value in (("Color", "Color", (0.2, 0.12, 0.08, 1)), ("Shine", "Float", 0.35), ("Width", "Float", 14.0), ("Height", "Float", 0.45)):
        group.interface.new_socket(name, in_out="INPUT", socket_type="NodeSocket" + kind).default_value = value
    group.interface.new_socket("Color", in_out="OUTPUT", socket_type="NodeSocketColor")
    nodes, links = group.nodes, group.links
    enter, leave = nodes.new("NodeGroupInput"), nodes.new("NodeGroupOutput")
    enter.location, leave.location = (-1300, 0), (900, 0)
    at = [-1100]

    def node(kind, operation, *values, out=0):
        n = nodes.new(kind)
        n.operation = operation
        n.location = (at[0], -250)
        at[0] += 160
        for i, v in enumerate(values):
            if isinstance(v, bpy.types.NodeSocket):
                links.new(v, n.inputs[i])
            elif v is not None:
                n.inputs[i].default_value = v
        return n.outputs[out]

    def vector(operation, *values, out=0):
        return node("ShaderNodeVectorMath", operation, *values, out=out)

    def number(operation, *values):
        return node("ShaderNodeMath", operation, *values)

    side = nodes.new("ShaderNodeTangent")
    side.direction_type, side.uv_map, side.location = "UV_MAP", UV_NAME, (-1300, -250)
    view = nodes.new("ShaderNodeNewGeometry")
    view.location = (-1300, -450)
    tone = nodes.new("ShaderNodeRGBToBW")
    tone.location = (-1300, -700)
    links.new(enter.outputs["Color"], tone.inputs[0])

    strand = vector("NORMALIZE", vector("CROSS_PRODUCT", view.outputs["Normal"], side.outputs[0]))
    up = nodes.new("ShaderNodeCombineXYZ")
    up.location = (-1100, 150)
    links.new(enter.outputs["Height"], up.inputs[2])
    light = vector("NORMALIZE", vector("ADD", view.outputs["Incoming"], up.outputs[0]))
    # lighter strands catch the light a little higher, which breaks the band into strands
    shift = number("MULTIPLY", number("SUBTRACT", number("DIVIDE", tone.outputs[0], number("ADD", tone.outputs[0], 0.12)), 0.4), 0.35)
    off = number("ADD", number("ABSOLUTE", vector("DOT_PRODUCT", strand, light, out=1)), shift)
    band = number("POWER", number("SUBTRACT", 1.0, number("MINIMUM", number("MULTIPLY", off, off), 1.0)), enter.outputs["Width"])
    gain = nodes.new("ShaderNodeVectorMath")
    gain.operation, gain.location = "SCALE", (500, 100)
    links.new(vector("ADD", vector("MULTIPLY", enter.outputs["Color"], (2.0, 2.0, 2.0)), (0.02, 0.02, 0.02)), gain.inputs[0])
    # the inside of the hair gets no light, and a band there would show where each card starts
    outside = number("SUBTRACT", 1.0, view.outputs["Backfacing"])
    links.new(number("MULTIPLY", number("MULTIPLY", band, outside), enter.outputs["Shine"]), gain.inputs["Scale"])
    links.new(vector("ADD", enter.outputs["Color"], gain.outputs[0]), leave.inputs["Color"])
    return group


def hair_material(name, alpha, cutoff, color, normal, extras):
    """The material of the design. Nodes added by hand stay when it is sent again."""
    mat = next((m for m in bpy.data.materials if m.get(TAG) == name), None)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat[TAG] = name
        if mat.node_tree is None:
            mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links

    def node(kind, key, x, y):
        found = next((n for n in nodes if n.get(TAG) == key), None)
        if found is None:
            found = nodes.new(kind)
            found[TAG] = key
            found.location = (x, y)
        return found

    shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    fresh = shader is None or shader.get(TAG) is None
    shader = shader or nodes.new("ShaderNodeBsdfPrincipled")
    shader[TAG] = "shader"
    out = next((n for n in nodes if n.type == "OUTPUT_MATERIAL"), None) or nodes.new("ShaderNodeOutputMaterial")
    uv = node("ShaderNodeUVMap", "uv", -900, 0)
    base = node("ShaderNodeTexImage", "color", -650, 200)
    bump = node("ShaderNodeTexImage", "normal", -650, -200)
    turn = node("ShaderNodeNormalMap", "turn", -300, -250)
    cut = node("ShaderNodeMath", "cut", -300, 0)
    uv.uv_map = turn.uv_map = UV_NAME
    base.image, bump.image = color, normal
    cut.operation = "GREATER_THAN"
    cut.inputs[1].default_value = cutoff
    if fresh:
        links.new(shader.outputs["BSDF"], out.inputs["Surface"])
        links.new(uv.outputs["UV"], base.inputs["Vector"])
        links.new(uv.outputs["UV"], bump.inputs["Vector"])
        links.new(base.outputs["Alpha"], cut.inputs[0])
        links.new(bump.outputs["Color"], turn.inputs["Color"])
        links.new(turn.outputs["Normal"], shader.inputs["Normal"])
    if mat.get("haircards_look", 1 if not fresh else 0) < LOOK:
        shader.inputs["Roughness"].default_value = 0.5
        shader.inputs["Specular IOR Level"].default_value = 0.15
        color_in = shader.inputs["Base Color"]
        if not color_in.is_linked or color_in.links[0].from_node == base:
            shine = node("ShaderNodeGroup", "shine", -300, 250)
            shine.node_tree, shine.label = shine_group(), "Hair shine"
            links.new(base.outputs["Color"], shine.inputs["Color"])
            links.new(shine.outputs[0], color_in)
        mat["haircards_look"] = LOOK
    for i, (key, image) in enumerate(extras):
        extra = node("ShaderNodeTexImage", "map_" + key, -1300, 300 - i * 300)
        extra.image, extra.label, extra.hide = image, key, True
    links.new(cut.outputs[0] if alpha != "blend" else base.outputs["Alpha"], shader.inputs["Alpha"])
    # Blended does not sort the layers of the hair, so far strands show over near ones. Dithered also keeps soft edges.
    if hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "DITHERED"
    mat.use_backface_culling = False
    return mat


def topology(mesh):
    corners = np.empty(len(mesh.loops), np.int32)
    mesh.loops.foreach_get("vertex_index", corners)
    return corners.tobytes()


def new_look(info, parts):
    """Material of the design with its images, from the parts after the first one."""
    name = str(info.get("material") or "M_Hair")[:50]
    maps = [re.sub(r"\W", "", str(m))[:20] for m in info.get("maps", [])]
    if len(maps) != len(parts) - 3:
        raise ValueError("Incomplete data")
    color, normal = load_image(f"{name}_BaseColor", parts[1], True), load_image(f"{name}_Normal", parts[2], False)
    extras = [(m, load_image(f"{name}_{m}", data, False)) for m, data in zip(maps, parts[3:])]
    return hair_material(name, info.get("alpha"), float(info.get("cutoff", 0.35)), color, normal, extras)


def add_hair(info, parts):
    """Hair made in the page. Sent again, it takes the place of the same hair in the scene."""
    if bpy.context.mode != "OBJECT":
        raise ValueError("Leave Edit Mode in Blender and send it again.")
    path = os.path.join(tempfile.gettempdir(), f"haircards_{secrets.token_hex(8)}.glb")
    before = set(bpy.data.objects)
    old_materials = set(bpy.data.materials)
    try:
        with open(path, "wb") as f:
            f.write(parts[0])
        bpy.ops.import_scene.gltf(filepath=path)
    except AttributeError:
        raise ValueError("Turn on the glTF 2.0 add-on that comes with Blender.") from None
    finally:
        if os.path.exists(path):
            os.remove(path)
    added = [o for o in bpy.data.objects if o not in before]
    mat = new_look(info, parts)
    plain = str(info.get("material") or "M_Hair")
    scene = set(bpy.context.scene.objects)
    result = []
    for obj in added:
        if obj.type != "MESH":
            continue
        name = re.sub(r"\.\d{3}$", "", obj.name)
        for i, slot in enumerate(obj.data.materials):
            if slot and re.sub(r"\.\d{3}$", "", slot.name) == plain:
                obj.data.materials[i] = mat
                if obj.data.uv_layers:
                    obj.data.uv_layers[0].name = UV_NAME
        same = next((o for o in before if o in scene and o.type == "MESH" and o.get(OBJECT_TAG) == name), None)
        if same:
            # place, modifiers and collections of the object stay
            previous, same.data = same.data, obj.data
            bpy.data.objects.remove(obj)
            if not previous.users:
                bpy.data.meshes.remove(previous)
            obj = same
        obj[OBJECT_TAG] = name
        result.append(obj.name)
    known = {m[OBJECT_TAG]: m for m in old_materials if OBJECT_TAG in m}
    for m in set(bpy.data.materials) - old_materials - {mat}:
        name = re.sub(r"\.\d{3}$", "", m.name)
        if name == plain:
            bpy.data.materials.remove(m)
            continue
        old = known.get(name)
        if old:  # the head again, maybe with other colours
            old.user_remap(m)
            bpy.data.materials.remove(old)
            m.name = name
        m[OBJECT_TAG] = name
    if mat not in old_materials:
        mat.name = plain  # the imported one had the name until now
    return ", ".join(result)


def apply_design(targets, info, parts):
    if info.get("kind") == "glb":
        return add_hair(info, parts)
    uvs = np.frombuffer(parts[0], "<f4").copy()
    if not np.isfinite(uvs).all():
        raise ValueError("The new UVs are not valid.")
    uvs[1::2] = 1 - uvs[1::2]
    objects = []
    for t in targets:
        obj = bpy.data.objects.get(t["name"])
        if obj is None or obj.type != "MESH":
            raise ValueError(f"\"{t['name']}\" is no longer in Blender. Send it again.")
        if obj.mode != "OBJECT":
            raise ValueError("Leave Edit Mode in Blender and send it again.")
        if topology(obj.data) != t["corners"]:
            raise ValueError(f"The mesh of \"{t['name']}\" has changed. Send it to HairCards again.")
        if UV_NAME not in obj.data.uv_layers and len(obj.data.uv_layers) >= 8:
            raise ValueError("The mesh already has 8 UV maps. Delete one.")
        objects.append(obj)
    if sum(len(o.data.loops) for o in objects) * 2 != len(uvs):
        raise ValueError("The hair in the page is not the one that was sent. Send it again.")

    mat = new_look(info, parts)
    at = 0
    for obj in objects:
        mesh = obj.data
        if OLD_UV not in mesh:
            active = mesh.uv_layers.active
            mesh[OLD_UV] = active.name if active and active.name != UV_NAME else ""
        layer = mesh.uv_layers.get(UV_NAME) or mesh.uv_layers.new(name=UV_NAME, do_init=False)
        n = len(mesh.loops) * 2
        layer.uv.foreach_set("vector", uvs[at:at + n])
        at += n
        layer.active = layer.active_render = True
        if OLD_COUNT not in obj:
            for i, slot in enumerate(obj.material_slots):
                if slot.material:
                    obj[f"{OLD_SLOT}{i}"] = slot.material
            obj[OLD_COUNT] = len(obj.material_slots)
        if not obj.material_slots:
            mesh.materials.append(mat)
        for slot in obj.material_slots:
            slot.material = mat
        mesh.update()
    return ", ".join(o.name for o in objects)


def restore(obj):
    """Puts back the material and the active UVs from before. The new UVs stay in the mesh."""
    count = obj[OLD_COUNT]
    if not count:
        obj.data.materials.clear()
    for i, slot in enumerate(obj.material_slots):
        slot.material = obj.get(f"{OLD_SLOT}{i}")
        obj.pop(f"{OLD_SLOT}{i}", None)
    del obj[OLD_COUNT]
    layer = obj.data.uv_layers.get(obj.data.get(OLD_UV, ""))
    if layer:
        layer.active = layer.active_render = True


# --- Server

class Bridge:
    def __init__(self, origin):
        self.origin = origin
        self.token = ""
        self.message = b""
        self.targets = []
        self.jobs = queue.Queue()
        self.last = ""
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(self))
        self.server.daemon_threads = True
        self.port = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def stop(self):
        self.server.shutdown()
        self.server.server_close()


def make_handler(bridge):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def answer(self, code, body, kind="text/plain; charset=utf-8"):
            body = body if isinstance(body, bytes) else body.encode()
            self.send_response(code)
            self.send_header("Access-Control-Allow-Origin", bridge.origin)
            self.send_header("Access-Control-Allow-Headers", "X-HairCards, Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, POST")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.send_header("Vary", "Origin")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def allowed(self, secret=True):
            # the host check stops other sites that point a name to this computer
            ok = self.headers.get("Host") == f"127.0.0.1:{bridge.port}" and self.headers.get("Origin") == bridge.origin
            if ok and secret:
                ok = bool(bridge.token) and hmac.compare_digest(self.headers.get("X-HairCards", "").encode(), bridge.token.encode())
            if not ok:
                self.close_connection = True
                self.answer(403, "This hair is no longer waiting. Send it from Blender again.")
            return ok

        def do_OPTIONS(self):
            if self.allowed(False):
                self.answer(204, b"")

        def do_GET(self):
            if self.allowed():
                if self.path == "/mesh":
                    self.answer(200, bridge.message, "application/octet-stream")
                else:
                    self.answer(404, "Not found")

        def do_POST(self):
            if not self.allowed():
                return
            size = self.headers.get("Content-Length", "")
            if self.path != "/apply" or not size.isdigit() or int(size) > LIMIT:
                self.close_connection = True
                self.answer(400, "Unexpected data")
                return
            try:
                info, parts = unpack(self.rfile.read(int(size)))
                if not 3 <= len(parts) <= 16:
                    raise ValueError("Unexpected data")
            except (ValueError, KeyError, TypeError, struct.error):
                self.answer(400, "Unexpected data")
                return
            job = {"info": info, "parts": parts, "targets": bridge.targets, "done": threading.Event(), "error": "", "text": ""}
            bridge.jobs.put(job)
            if not job["done"].wait(60):
                job["cancelled"] = True
                self.answer(503, "Blender is busy. Try again.")
            elif job["error"]:
                self.answer(409, job["error"])
            else:
                self.answer(200, job["text"])

    return Handler


_bridge = None


def run_jobs():
    """Blender data may only change in the main thread, so the server leaves the work here."""
    if _bridge is None:
        return None
    while not _bridge.jobs.empty():
        job = _bridge.jobs.get()
        if job.get("cancelled"):
            continue
        try:
            windows = bpy.context.window_manager.windows
            with bpy.context.temp_override(**({"window": windows[0]} if windows else {})):
                job["text"] = apply_design(job["targets"], job["info"], job["parts"])
                if windows:
                    bpy.ops.ed.undo_push(message="HairCards")
            _bridge.last = "Updated: " + job["text"]
            if windows:
                for area in (a for w in windows for a in w.screen.areas):
                    area.tag_redraw()
        except Exception as e:  # one bad request must not stop the timer
            if not isinstance(e, ValueError):
                traceback.print_exc()
            job["error"] = _bridge.last = str(e) or "Blender could not use the design."
        job["done"].set()
    return 0.2


def get_bridge(page):
    global _bridge
    parts = urlsplit(page)
    if parts.scheme not in {"http", "https"} or not parts.netloc:
        raise ValueError("The address of the page in the preferences is not valid.")
    origin = f"{parts.scheme}://{parts.netloc}"
    if _bridge and _bridge.origin != origin:
        _bridge.stop()
        _bridge = None
    if _bridge is None:
        _bridge = Bridge(origin)
    if not bpy.app.timers.is_registered(run_jobs):
        bpy.app.timers.register(run_jobs, persistent=True)
    return _bridge


def offer(objects, page):
    """Leaves the hair ready for the page. Gives the address to open. Without hair, the page can still send its own."""
    bridge = get_bridge(page)
    message = build_message(objects) if objects else pack({"name": ""}, [])
    bridge.token = ""
    bridge.message = message
    bridge.targets = [{"name": o.name, "corners": topology(o.data)} for o in objects]
    bridge.token = secrets.token_urlsafe(24)
    bridge.last = "Waiting for the page"
    return f"{page.split('#')[0]}#blender={bridge.port}.{bridge.token}"


# --- Interface

class HAIRCARDS_Preferences(bpy.types.AddonPreferences):
    bl_idname = __package__ or __name__
    page: bpy.props.StringProperty(name="Page", description="Address of HairCards", default=PAGE)

    def draw(self, _context):
        self.layout.prop(self, "page")


def page_address(context):
    addon = context.preferences.addons.get(__package__ or __name__)
    return addon.preferences.page if addon and addon.preferences else PAGE


class HAIRCARDS_OT_send(bpy.types.Operator):
    bl_idname = "haircards.send"
    bl_label = "Send to HairCards"
    bl_description = "Open the selected hair in the HairCards page, to give it other cards"

    @classmethod
    def poll(cls, context):
        if context.mode != "OBJECT":
            cls.poll_message_set("Leave Edit Mode first")
            return False
        if not any(o.type == "MESH" for o in context.selected_objects):
            cls.poll_message_set("Select the mesh of the hair")
            return False
        return True

    def execute(self, context):
        objects = hair_objects(context)
        if not objects:
            self.report({"ERROR"}, "The selected mesh has no faces")
            return {"CANCELLED"}
        try:
            url = offer(objects, page_address(context))
        except (ValueError, OSError) as e:
            self.report({"ERROR"}, str(e))
            return {"CANCELLED"}
        bpy.ops.wm.url_open(url=url)
        self.report({"INFO"}, "Hair ready in the HairCards page")
        return {"FINISHED"}


class HAIRCARDS_OT_open(bpy.types.Operator):
    bl_idname = "haircards.open"
    bl_label = "Open HairCards"
    bl_description = "Open the page connected to this Blender, to make hair there and send it here"

    def execute(self, context):
        try:
            url = offer([], page_address(context))
        except (ValueError, OSError) as e:
            self.report({"ERROR"}, str(e))
            return {"CANCELLED"}
        bpy.ops.wm.url_open(url=url)
        return {"FINISHED"}


class HAIRCARDS_OT_restore(bpy.types.Operator):
    bl_idname = "haircards.restore"
    bl_label = "Restore Original"
    bl_description = "Put back the material and UVs the selected hair had before HairCards"
    bl_options = {"REGISTER", "UNDO"}

    @classmethod
    def poll(cls, context):
        return context.mode == "OBJECT" and any(OLD_COUNT in o for o in context.selected_objects)

    def execute(self, context):
        for obj in context.selected_objects:
            if obj.type == "MESH" and OLD_COUNT in obj:
                restore(obj)
        return {"FINISHED"}


class HAIRCARDS_PT_panel(bpy.types.Panel):
    bl_label = "HairCards"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "HairCards"

    def draw(self, _context):
        col = self.layout.column()
        col.operator(HAIRCARDS_OT_send.bl_idname, icon="EXPORT")
        col.operator(HAIRCARDS_OT_open.bl_idname, icon="URL")
        col.operator(HAIRCARDS_OT_restore.bl_idname, icon="LOOP_BACK")
        if _bridge and _bridge.last:
            col.label(text=_bridge.last)


classes = (HAIRCARDS_Preferences, HAIRCARDS_OT_send, HAIRCARDS_OT_open, HAIRCARDS_OT_restore, HAIRCARDS_PT_panel)


def register():
    for c in classes:
        bpy.utils.register_class(c)


def unregister():
    global _bridge
    if bpy.app.timers.is_registered(run_jobs):
        bpy.app.timers.unregister(run_jobs)
    if _bridge:
        _bridge.stop()
        _bridge = None
    for c in reversed(classes):
        bpy.utils.unregister_class(c)
