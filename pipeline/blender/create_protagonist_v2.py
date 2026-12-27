# Blender Python — protagonista 3D versão 2
# Execute no Blender 5.x+ (Scripting > Run Script); export GLB requer NumPy disponível no Python do Blender.
# Cria uma personagem estilizada segmentada, com roupa, armature e caminhada simples.
import bpy
import math
import os
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "pipeline_output")
os.makedirs(OUT_DIR, exist_ok=True)

# Limpar cena
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

def material(name, color, roughness=0.82, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1.0)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return m

hoodie = material("Tecido | grafite", (0.075, 0.085, 0.095))
hoodie_dark = material("Tecido | sombras e capuz", (0.035, 0.042, 0.05))
pants = material("Sarja | cargo preta", (0.025, 0.03, 0.035))
shoes = material("Borracha | tênis", (0.012, 0.016, 0.02), 0.65)
stitch = material("Costura | cinza", (0.22, 0.24, 0.26))
skin = material("Personagem | preto fosco", (0.009, 0.012, 0.016), 0.92)
ground_mat = material("Piso | concreto", (0.09, 0.10, 0.115))

# Ossos em coordenadas locais da personagem
bones = {
    "root": ((0,0,0.95),(0,0,1.05)),
    "spine": ((0,0,1.05),(0,0,1.72)),
    "head": ((0,0,1.72),(0,0,2.05)),
    "upper_arm.L": ((0.22,0,1.62),(0.48,0,1.34)),
    "forearm.L": ((0.48,0,1.34),(0.53,0,1.05)),
    "upper_arm.R": ((-0.22,0,1.62),(-0.48,0,1.34)),
    "forearm.R": ((-0.48,0,1.34),(-0.53,0,1.05)),
    "thigh.L": ((0.13,0,0.98),(0.15,0,0.56)),
    "shin.L": ((0.15,0,0.56),(0.15,0,0.12)),
    "thigh.R": ((-0.13,0,0.98),(-0.15,0,0.56)),
    "shin.R": ((-0.15,0,0.56),(-0.15,0,0.12)),
}
arm = bpy.data.armatures.new("Rig_Protagonista_V2")
rig = bpy.data.objects.new("Armature_Protagonista_V2", arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
edit = {}
for name, (head, tail) in bones.items():
    b = arm.edit_bones.new(name)
    b.head, b.tail = head, tail
    edit[name] = b
for child, parent in [
    ("spine","root"),("head","spine"),
    ("upper_arm.L","spine"),("forearm.L","upper_arm.L"),
    ("upper_arm.R","spine"),("forearm.R","upper_arm.R"),
    ("thigh.L","root"),("shin.L","thigh.L"),
    ("thigh.R","root"),("shin.R","thigh.R")
]:
    edit[child].parent = edit[parent]
bpy.ops.object.mode_set(mode="OBJECT")
rig.show_in_front = True

def bind_to_bone(obj, bone_name):
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = bone_name
    obj.matrix_parent_inverse = (rig.matrix_world @ rig.pose.bones[bone_name].matrix).inverted()

def uv_part(name, loc, scale, mat, bone, segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=16, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for p in obj.data.polygons: p.use_smooth = True
    bind_to_bone(obj, bone)
    return obj

def cube_part(name, loc, scale, mat, bone, bevel=0.08):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    mod = obj.modifiers.new("Bordas suaves", "BEVEL")
    mod.width, mod.segments = bevel, 3
    obj.modifiers.new("Normais", "WEIGHTED_NORMAL")
    bind_to_bone(obj, bone)
    return obj

def rod(name, a, b, radius, mat, bone):
    a, b = Vector(a), Vector(b)
    direction = b-a
    mid = (a+b)/2
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=radius, depth=direction.length, location=mid)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z","Y")
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Bordas de tecido", "BEVEL")
    bevel.width, bevel.segments = 0.035, 3
    obj.modifiers.new("Normais", "WEIGHTED_NORMAL")
    bind_to_bone(obj, bone)
    return obj

# Cabeça e corpo
uv_part("Cabeça | máscara lisa", (0,0,1.91), (0.19,0.18,0.22), skin, "head")
cube_part("Moletom | tronco", (0,0,1.40), (0.58,0.34,0.67), hoodie, "spine", 0.13)
uv_part("Capuz | volume traseiro", (0,0.13,1.73), (0.24,0.18,0.22), hoodie_dark, "spine")
uv_part("Gola", (0,0,0+1.73), (0.19,0.17,0.07), hoodie_dark, "spine")

# Cordões do capuz / costuras frontais
for x in (-0.065,0.065):
    rod("Cordão do capuz", (x,-0.177,1.63), (x,-0.18,1.48), 0.009, stitch, "spine")
cube_part("Bolso canguru", (0,-0.185,1.25), (0.34,0.025,0.15), hoodie_dark, "spine", 0.035)

# Braços com mangas e mãos
for side, sign, upper, fore in [
    ("L",1,"upper_arm.L","forearm.L"),("R",-1,"upper_arm.R","forearm.R")
]:
    rod("Manga "+side, (sign*0.25,0,1.61), (sign*0.47,0,1.34), 0.105, hoodie, upper)
    uv_part("Punho "+side, (sign*0.49,0,1.30), (0.085,0.09,0.07), hoodie_dark, fore)
    rod("Antebraço "+side, (sign*0.48,0,1.32), (sign*0.53,0,1.06), 0.065, skin, fore)
    uv_part("Mão "+side, (sign*0.53,-0.005,1.00), (0.075,0.055,0.09), skin, fore)

# Calça cargo e pernas
for side, sign, thigh, shin in [
    ("L",1,"thigh.L","shin.L"),("R",-1,"thigh.R","shin.R")
]:
    rod("Calça cargo | perna "+side, (sign*0.13,0,0.98), (sign*0.15,0,0.56), 0.105, pants, thigh)
    cube_part("Bolso cargo "+side, (sign*0.205,-0.105,0.73), (0.11,0.035,0.16), pants, thigh, 0.025)
    rod("Canela "+side, (sign*0.15,0,0.56), (sign*0.15,0,0.14), 0.075, pants, shin)
    uv_part("Tênis | cabedal "+side, (sign*0.15,-0.07,0.105), (0.105,0.19,0.075), shoes, shin)
    cube_part("Sola "+side, (sign*0.15,-0.075,0.045), (0.22,0.34,0.055), stitch, shin, 0.025)

# Animação cíclica simples de caminhada; refinamento posterior via IK/curvas.
for name in bones:
    pb = rig.pose.bones[name]
    pb.rotation_mode = "XYZ"
for frame, phase in [(1,0),(9,math.pi/2),(17,math.pi),(25,3*math.pi/2),(33,2*math.pi)]:
    for name, amplitude in [
        ("upper_arm.L",0.42),("upper_arm.R",0.42),
        ("thigh.L",0.48),("thigh.R",0.48),
        ("shin.L",0.22),("shin.R",0.22)
    ]:
        pb = rig.pose.bones[name]
        sign = 1 if name.endswith(".L") else -1
        offset = 0 if "shin" not in name else -0.18
        pb.rotation_euler.x = math.sin(phase + (0 if sign==1 else math.pi))*amplitude + offset
        pb.keyframe_insert(data_path="rotation_euler", frame=frame, group=name)
rig.animation_data.action.name = "Walk_Loop_Base"
# Blender 5.x usa Actions com slots/canais; não acessar action.fcurves (API antiga).
# Os keyframes são criados acima e mantêm a interpolação padrão BEZIER.

# Piso, câmera e iluminação cinematográfica
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,0))
floor = bpy.context.object
floor.name = "Piso de estúdio"
floor.data.materials.append(ground_mat)

def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()

bpy.ops.object.camera_add(location=(3.4,-6.5,2.4))
camera = bpy.context.object
camera.name = "Camera_Hero"
aim(camera, (0,0,1.05))
camera.data.lens = 52
bpy.context.scene.camera = camera

for name, loc, power, size, color in [
    ("Key", (2,-4,4), 850, 4.0, (0.78,0.86,1.0)),
    ("Rim", (-3,1,3), 1100, 3.0, (0.28,0.48,1.0)),
    ("Fill", (-2,-3,1.8), 350, 3.0, (1.0,0.68,0.42))
]:
    bpy.ops.object.light_add(type="AREA", location=loc)
    light = bpy.context.object
    light.name = name
    light.data.energy = power
    light.data.shape = "DISK"
    light.data.size = size
    light.data.color = color
    aim(light, (0,0,1.2))

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1080
scene.render.resolution_y = 1920
scene.render.resolution_percentage = 50
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, 33
scene.world.color = (0.025,0.025,0.035)
scene.view_settings.view_transform = "AgX"

# Salvar .blend e exportar GLB com armature e animação.
blend_path = os.path.join(OUT_DIR, "protagonista_v2.blend")
glb_path = os.path.join(OUT_DIR, "protagonista_v2.glb")
bpy.ops.wm.save_as_mainfile(filepath=blend_path)
try:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH","ARMATURE"}:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", export_animations=True)
    print("GLB exportado:", glb_path)
except Exception as exc:
    raise RuntimeError("Falha ao exportar o personagem para GLB") from exc
print("Projeto salvo em:", blend_path)
