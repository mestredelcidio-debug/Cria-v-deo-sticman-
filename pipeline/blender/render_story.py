# Render the complete "Não se entregue" storyboard using the V2 protagonist.
# Run after create_protagonist_v2.py:
# blender --background pipeline_output/protagonista_v2.blend --python pipeline/blender/render_story.py
import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "pipeline_output")
FRAMES = os.path.join(OUT, "story_frames")
os.makedirs(FRAMES, exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects.get("Armature_Protagonista_V2")
camera = bpy.data.objects.get("Camera_Hero")
if rig is None or camera is None:
    raise RuntimeError("Protagonist V2 rig or camera is missing")

FPS = 12
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 360
scene.render.resolution_y = 640
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.frame_start = 1
scene.frame_end = round(43.2 * FPS)
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(FRAMES, "frame_")
scene.render.film_transparent = False
scene.view_settings.view_transform = "AgX"

def mat(name, color, rough=0.85, metallic=0.0, emission=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*color, 1)
        bsdf.inputs["Emission Strength"].default_value = emission
    return m

def box(name, loc, dims, material, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if bevel:
        b = o.modifiers.new("Soft edges", "BEVEL")
        b.width = bevel
        b.segments = 3
        o.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return o

def sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def cylinder(name, loc, radius, depth, material, rotation=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=radius, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(material)
    if rotation:
        o.rotation_euler = rotation
    bevel = o.modifiers.new("Soft edges", "BEVEL")
    bevel.width = 0.025
    bevel.segments = 2
    return o

def visible_between(obj, start, end):
    obj.hide_render = True
    obj.keyframe_insert(data_path="hide_render", frame=1)
    obj.hide_render = False
    obj.keyframe_insert(data_path="hide_render", frame=start)
    obj.hide_render = True
    obj.keyframe_insert(data_path="hide_render", frame=end + 1)

def group_visible(objects, start, end):
    for obj in objects:
        visible_between(obj, start, end)

def make_wall(name, color, start, end):
    wall = box(name, (0, 2.2, 3.0), (12, 0.18, 7), mat(name + " material", color), 0)
    visible_between(wall, start, end)
    return wall

def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

def camera_key(frame, location, target, lens=48):
    camera.location = location
    aim(camera, target)
    camera.data.lens = lens
    camera.keyframe_insert(data_path="location", frame=frame)
    camera.keyframe_insert(data_path="rotation_euler", frame=frame)
    camera.data.keyframe_insert(data_path="lens", frame=frame)

def pose_key(frame, pose, x=0.0):
    rig.location = (x, 0, 0)
    rig.keyframe_insert(data_path="location", frame=frame)
    for bone_name in ("spine", "head", "upper_arm.L", "forearm.L",
                      "upper_arm.R", "forearm.R", "thigh.L", "shin.L",
                      "thigh.R", "shin.R"):
        pb = rig.pose.bones.get(bone_name)
        if pb is None:
            continue
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = pose.get(bone_name, (0, 0, 0))
        pb.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone_name)

# Remove the old one-pose walk action; the storyboard writes a new, explicit action.
if rig.animation_data:
    rig.animation_data_clear()
for pb in rig.pose.bones:
    pb.rotation_mode = "XYZ"

# Cinematic lighting and a continuous floor.
floor = bpy.data.objects.get("Piso de estúdio")
if floor:
    floor.data.materials.clear()
    floor.data.materials.append(mat("Concrete floor", (0.045, 0.052, 0.065)))
for light_name, location, power, color, size in [
    ("Story Key", (2, -4, 4.5), 950, (0.78, 0.84, 1.0), 4),
    ("Story Rim", (-3, 1, 3.5), 1200, (0.30, 0.48, 1.0), 3),
    ("Story Warm", (0, -2, 2.2), 420, (1.0, 0.62, 0.36), 3),
]:
    if bpy.data.objects.get(light_name) is None:
        bpy.ops.object.light_add(type="AREA", location=location)
        l = bpy.context.object
        l.name = light_name
        l.data.energy = power
        l.data.shape = "DISK"
        l.data.size = size
        l.data.color = color
        aim(l, (0, 0, 1.1))

# Each scene is keyed to the existing 43.2-second narration map.
shots = [
    (0.0, 3.0, "cold_room"),
    (3.0, 8.4, "mirror"),
    (8.4, 14.5, "study"),
    (14.5, 18.4, "work"),
    (18.4, 28.5, "family"),
    (28.5, 30.4, "rise"),
    (30.4, 34.8, "photo"),
    (34.8, 39.8, "window"),
    (39.8, 43.2, "walk_out"),
]

# Scene backdrops.
walls = [
    make_wall("Cold room wall", (0.025, 0.04, 0.075), 1, 36),
    make_wall("Mirror room wall", (0.055, 0.065, 0.085), 37, 100),
    make_wall("Study room wall", (0.075, 0.065, 0.055), 101, 174),
    make_wall("Workshop wall", (0.055, 0.06, 0.065), 175, 221),
    make_wall("Doorway wall", (0.035, 0.045, 0.06), 222, 342),
    make_wall("Dawn room wall", (0.10, 0.085, 0.075), 343, 418),
    make_wall("Window wall", (0.10, 0.13, 0.17), 419, 477),
    make_wall("Exit wall", (0.035, 0.05, 0.07), 478, 519),
]

# Props are grouped by shot and hidden outside their assigned frame interval.
# Shot 2: mirror and chest.
mirror = box("Tall mirror frame", (0, 1.95, 1.55), (1.0, 0.12, 2.35), mat("Mirror frame", (0.12, 0.13, 0.15), 0.35, 0.7))
mirror_glass = box("Mirror glass", (0, 1.87, 1.58), (0.84, 0.025, 2.18), mat("Mirror glass material", (0.12, 0.18, 0.23), 0.12, 0.8))
group_visible([mirror, mirror_glass], 37, 100)

# Shot 3: study desk, books and exam sheet.
study = []
study += [box("Study desk top", (0.1, -0.25, 0.88), (2.1, 0.85, 0.12), mat("Desk wood", (0.20, 0.12, 0.075)))]
for x in (-0.8, 0.8):
    study.append(box("Desk leg", (x, -0.15, 0.43), (0.12, 0.12, 0.82), mat("Desk legs", (0.08, 0.07, 0.065))))
study.append(box("Closed book", (-0.45, -0.28, 0.99), (0.52, 0.36, 0.10), mat("Book cover", (0.12, 0.19, 0.28))))
study.append(box("Open book", (0.36, -0.28, 1.00), (0.66, 0.40, 0.035), mat("Open pages", (0.72, 0.68, 0.56))))
study.append(box("Exam paper", (0.75, -0.20, 1.02), (0.30, 0.38, 0.012), mat("Paper", (0.82, 0.80, 0.72))))
group_visible(study, 101, 174)

# Shot 4: a small workshop, an empty cash box and tools.
work = []
work.append(box("Workshop bench", (0, -0.2, 0.92), (2.3, 0.8, 0.14), mat("Workshop timber", (0.16, 0.105, 0.065))))
for x in (-0.95, 0.95):
    work.append(box("Bench support", (x, -0.1, 0.48), (0.13, 0.16, 0.9), mat("Bench support material", (0.07, 0.075, 0.08))))
work.append(box("Empty cash box", (0.58, -0.2, 1.12), (0.46, 0.32, 0.28), mat("Cash box", (0.08, 0.09, 0.10), 0.5, 0.35)))
work.append(cylinder("Hammer handle", (-0.48, -0.25, 1.08), 0.035, 0.48, mat("Tool handle", (0.28, 0.14, 0.07)), (0, math.pi/2, 0)))
work.append(box("Tool metal head", (-0.48, -0.25, 1.30), (0.34, 0.10, 0.09), mat("Tool steel", (0.35, 0.38, 0.42), 0.35, 0.8)))
group_visible(work, 175, 221)

# Shot 5: distant family silhouettes at the doorway (symbolic, non-violent).
family = []
door = box("Door opening", (1.8, 1.95, 1.5), (1.35, 0.15, 3.0), mat("Door shadow", (0.008, 0.012, 0.02)), 0)
family.append(door)
for idx, (x, h) in enumerate([(1.55, 1.55), (2.05, 1.20), (2.48, 0.95)]):
    fm = mat("Family silhouette %d" % idx, (0.018, 0.023, 0.03))
    family.append(sphere("Distant family head", (x, 1.55, h + 0.22), (0.12, 0.10, 0.14), fm))
    family.append(box("Distant family body", (x, 1.55, h - 0.15), (0.25, 0.16, 0.58 if h > 1.3 else 0.42), fm, 0.06))
    family.append(cylinder("Distant family leg", (x - 0.06, 1.55, 0.20), 0.045, 0.38, fm))
    family.append(cylinder("Distant family leg", (x + 0.06, 1.55, 0.20), 0.045, 0.38, fm))
group_visible(family, 222, 342)

# Shot 6: low seat for the protagonist to begin rising.
seat = box("Low seat", (0.1, 0.05, 0.38), (0.8, 0.55, 0.18), mat("Seat fabric", (0.06, 0.07, 0.085)))
visible_between(seat, 343, 365)

# Shot 7: photo frame and table.
photo = []
photo.append(box("Memory table", (0, -0.05, 0.82), (1.5, 0.65, 0.12), mat("Memory table wood", (0.20, 0.14, 0.10))))
photo.append(box("Photo frame", (0.2, -0.15, 1.15), (0.48, 0.08, 0.58), mat("Photo frame wood", (0.25, 0.16, 0.08), 0.45, 0.2)))
photo.append(box("Photo image", (0.2, -0.198, 1.15), (0.37, 0.015, 0.46), mat("Photo image neutral", (0.34, 0.37, 0.40))))
group_visible(photo, 366, 417)

# Shot 8: window, sill and curtains.
window = []
window.append(box("Window frame", (0.5, 1.92, 1.8), (1.65, 0.12, 1.55), mat("Window frame material", (0.12, 0.15, 0.18))))
window.append(box("Window dawn light", (0.5, 1.84, 1.8), (1.43, 0.025, 1.34), mat("Dawn glass", (0.42, 0.55, 0.68), 0.2, 0.1, 0.25)))
window.append(box("Left curtain", (-0.38, 1.72, 1.8), (0.28, 0.16, 1.75), mat("Curtain left", (0.12, 0.14, 0.18))))
window.append(box("Right curtain", (1.38, 1.72, 1.8), (0.28, 0.16, 1.75), mat("Curtain right", (0.12, 0.14, 0.18))))
group_visible(window, 418, 477)

# Shot 9: bright doorway and a simple floor path.
exit_set = []
exit_set.append(box("Open exit doorway", (0, 1.95, 1.6), (1.65, 0.14, 3.2), mat("Exit darkness", (0.008, 0.012, 0.018)), 0))
exit_set.append(box("Dawn beyond door", (0, 1.86, 1.6), (1.35, 0.02, 2.9), mat("Dawn beyond", (0.65, 0.52, 0.34), 0.5, 0, 0.7), 0))
group_visible(exit_set, 478, 519)

# Frame-accurate shot boundaries and poses.
def f(sec):
    return max(1, round(sec * FPS))

poses = [
    (1, 36, {
        "spine": (0.28,0,0), "head": (0.20,0,0),
        "upper_arm.L": (0.55,0,0.12), "forearm.L": (-0.85,0,0),
        "upper_arm.R": (0.20,0,-0.12), "forearm.R": (-0.25,0,0),
        "thigh.L": (0.92,0,0), "shin.L": (-1.15,0,0),
        "thigh.R": (0.92,0,0), "shin.R": (-1.15,0,0)}, 0.0),
    (37, 100, {
        "spine": (0,0,0), "head": (0,0,0),
        "upper_arm.L": (0.05,0,0.12), "forearm.L": (-0.10,0,0),
        "upper_arm.R": (0.10,0,-0.12), "forearm.R": (-0.15,0,0)}, 0.0),
    (101, 174, {
        "spine": (0.20,0,0), "head": (-0.12,0,0),
        "upper_arm.L": (-0.35,0,0.22), "forearm.L": (-0.45,0,0),
        "upper_arm.R": (-0.28,0,-0.22), "forearm.R": (-0.45,0,0)}, -0.15),
    (175, 221, {
        "spine": (0.18,0,0), "head": (-0.10,0,0),
        "upper_arm.L": (-0.42,0,0.25), "forearm.L": (-0.50,0,0),
        "upper_arm.R": (-0.30,0,-0.22), "forearm.R": (-0.45,0,0)}, 0.0),
    (222, 342, {
        "spine": (0.02,0,0), "head": (-0.06,0,0),
        "upper_arm.L": (0.10,0,0.10), "forearm.L": (-0.12,0,0),
        "upper_arm.R": (0.08,0,-0.10), "forearm.R": (-0.12,0,0)}, -0.35),
    (343, 365, {
        "spine": (0.38,0,0), "head": (0.18,0,0),
        "upper_arm.L": (0.65,0,0.20), "forearm.L": (-0.75,0,0),
        "upper_arm.R": (0.35,0,-0.15), "forearm.R": (-0.50,0,0),
        "thigh.L": (0.90,0,0), "shin.L": (-1.10,0,0),
        "thigh.R": (0.90,0,0), "shin.R": (-1.10,0,0)}, 0.0),
    (366, 417, {
        "spine": (0.12,0,0), "head": (0.25,0,0),
        "upper_arm.L": (-0.42,0,0.28), "forearm.L": (-0.38,0,0),
        "upper_arm.R": (-0.42,0,-0.28), "forearm.R": (-0.38,0,0)}, 0.0),
    (418, 477, {
        "spine": (-0.08,0,0), "head": (0,0,0),
        "upper_arm.L": (-0.35,0,0.24), "forearm.L": (-0.30,0,0),
        "upper_arm.R": (0.08,0,-0.12), "forearm.R": (-0.15,0,0)}, 0.15),
    (478, 519, {
        "spine": (0,0,0), "head": (0,0,0),
        "upper_arm.L": (0.25,0,0.20), "forearm.L": (-0.20,0,0),
        "upper_arm.R": (-0.20,0,-0.20), "forearm.R": (0.10,0,0),
        "thigh.L": (0.42,0,0), "shin.L": (-0.20,0,0),
        "thigh.R": (-0.42,0,0), "shin.R": (0.20,0,0)}, 0.0),
]
for start, end, pose, x in poses:
    pose_key(start, pose, x)
    pose_key(end, pose, x + (0.08 if start % 2 else -0.08))

# Camera compositions follow the scene progression.
camera_key(1, (3.0,-5.4,1.75), (0,0,1.05), 58)
camera_key(36, (2.7,-4.8,1.55), (0,0,1.0), 52)
camera_key(37, (2.8,-6.0,1.75), (0.0,0.9,1.45), 52)
camera_key(100, (2.2,-5.0,1.6), (0,0.9,1.4), 48)
camera_key(101, (3.2,-4.5,1.25), (0.1,-0.15,0.95), 54)
camera_key(174, (2.2,-3.9,1.3), (0.1,-0.2,0.9), 60)
camera_key(175, (3.0,-4.8,1.45), (0,-0.15,1.0), 50)
camera_key(221, (2.4,-4.0,1.4), (0,-0.1,1.0), 52)
camera_key(222, (4.0,-6.5,1.65), (0.8,1.0,1.15), 45)
camera_key(342, (3.5,-6.0,1.65), (0.8,1.0,1.15), 45)
camera_key(343, (3.0,-5.4,1.45), (0,0,0.9), 52)
camera_key(365, (2.5,-4.7,1.3), (0,0,0.9), 56)
camera_key(366, (2.4,-4.8,1.5), (0,-0.05,1.0), 58)
camera_key(417, (2.0,-4.2,1.3), (0,-0.05,1.0), 62)
camera_key(418, (3.2,-5.5,1.8), (0.5,1.5,1.7), 50)
camera_key(477, (2.4,-4.5,1.7), (0.5,1.5,1.7), 48)
camera_key(478, (2.6,-5.6,1.4), (0,1.0,1.25), 48)
camera_key(519, (1.7,-4.0,1.35), (0,1.0,1.25), 42)

# Smooth camera and body motion, with deterministic easing.
for obj in (camera, rig):
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
for frame in range(1, scene.frame_end + 1):
    scene.frame_set(frame)

scene.render.filepath = os.path.join(FRAMES, "frame_")
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "nao_se_entregue_story.blend"))
print("STORY_RENDER_START", scene.frame_end, "frames at", FPS, "fps")
bpy.ops.render.render(animation=True)
print("STORY_RENDER_COMPLETE", scene.render.filepath)
