# Video 3 — tracking-shot cinematic render.
# Uses the existing V2 adult faceless 3D Stickman and preserves the source narration.
import bpy, math, os
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "pipeline_output_video3")
FRAMES = os.path.join(OUT, "frames")
os.makedirs(FRAMES, exist_ok=True)

scene = bpy.context.scene
rig = bpy.data.objects.get("Armature_Protagonista_V2")
if rig is None:
    raise RuntimeError("Armature_Protagonista_V2 not found. Build V2 protagonist first.")

# Keep the existing protagonist and its attached meshes; remove the old set/camera.
for obj in list(bpy.data.objects):
    if obj == rig or obj.parent == rig:
        continue
    bpy.data.objects.remove(obj, do_unlink=True)

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 480
scene.render.resolution_y = 854
scene.render.resolution_percentage = 100
scene.render.fps = 12
scene.frame_start, scene.frame_end = 1, 519
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = os.path.join(FRAMES, "frame_")
scene.render.film_transparent = False
scene.view_settings.view_transform = "AgX"
scene.world.color = (0.018, 0.022, 0.032)

def mat(name, color, rough=0.8, metallic=0.0, emission=0.0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metallic
    if emission:
        bs.inputs["Emission Color"].default_value = (*color, 1)
        bs.inputs["Emission Strength"].default_value = emission
    return m

concrete = mat("Tracking | concrete", (0.055,0.065,0.078))
wall_dark = mat("Tracking | midnight walls", (0.025,0.035,0.052))
wood = mat("Tracking | aged wood", (0.19,0.12,0.075))
metal = mat("Tracking | brushed metal", (0.22,0.25,0.29), 0.35, 0.72)
warm = mat("Tracking | warm practical", (0.8,0.42,0.18), 0.45, 0.0, 0.35)
glass = mat("Tracking | dawn glass", (0.25,0.42,0.58), 0.22, 0.1, 0.4)
paper = mat("Tracking | paper", (0.72,0.69,0.60))

def cube(name, loc, dims, material, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if bevel:
        b=o.modifiers.new("Soft worn edges","BEVEL"); b.width=bevel; b.segments=3
        o.modifiers.new("Weighted normals","WEIGHTED_NORMAL")
    return o

def sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth=True
    return o

def cylinder(name, loc, radius, depth, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=radius, depth=depth, location=loc, rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(material)
    b=o.modifiers.new("Rounded edges","BEVEL"); b.width=0.025; b.segments=2
    return o

# A continuous architectural corridor: each bay becomes a different emotional environment.
cube("Continuous ground", (0,-15, -0.10), (9,38,0.2), concrete, 0.02)
for x in (-4.3,4.3):
    cube("Long corridor wall", (x,-15,2.0), (0.18,38,4.2), wall_dark, 0.02)
for y in (-3,-8,-13,-18,-23,-28,-33):
    cube("Overhead beam", (0,y,4.0), (8.5,0.12,0.12), metal, 0.02)

# Bay 1 — isolated room / cold beginning.
cube("Bedroom platform", (-1.5,-1.5,0.22), (2.2,2.4,0.35), wood)
cube("Bed mattress", (-1.5,-1.5,0.52), (2.0,2.2,0.28), mat("Bed fabric",(0.16,0.19,0.24)))
cube("Bed pillow", (-1.5,-2.25,0.72), (0.8,0.45,0.16), paper)
# Bay 2 — mirror.
cube("Mirror frame", (2.2,-5.0,1.55), (0.12,1.0,2.5), metal)
cube("Mirror dark reflective face", (2.12,-5.0,1.58), (0.035,0.82,2.28), mat("Mirror reflection",(0.09,0.14,0.19),0.16,0.7))
# Bay 3 — study.
cube("Study table", (-2.0,-9.0,0.92), (2.1,1.0,0.14), wood)
for x in (-2.8,-1.2): cube("Study table leg",(x,-9.0,0.45),(0.12,0.12,0.9),metal)
cube("Open book",(-2.1,-9.0,1.02),(0.9,0.58,0.035),paper)
cube("Exam sheet",(-1.55,-8.8,1.04),(0.34,0.48,0.02),paper)
# Bay 4 — work / tools.
cube("Workshop bench",(2.0,-13.2,0.92),(2.0,0.85,0.14),wood)
cube("Toolbox",(2.1,-13.0,1.18),(0.55,0.38,0.35),metal)
cylinder("Hammer handle",(1.4,-13.1,1.1),0.04,0.52,wood,(0,math.pi/2,0))
cube("Hammer head",(1.4,-13.1,1.38),(0.36,0.12,0.10),metal)
# Bay 5 — family doorway, silhouettes in warm light.
cube("Family doorway",(0,-18.0,1.6),(2.3,0.16,3.2),mat("Doorway shadow",(0.008,0.012,0.018)),0)
cube("Warm light beyond doorway",(0,-18.12,1.6),(1.95,0.035,2.85),warm,0)
for i,(x,h) in enumerate([(-0.52,1.55),(0.0,1.25),(0.55,0.98)]):
    silhouette=mat("Family silhouette "+str(i),(0.025,0.032,0.04))
    sphere("Family head",(x,-18.28,h+0.18),(0.13,0.10,0.15),silhouette)
    cube("Family body",(x,-18.28,h-0.18),(0.28,0.16,0.55 if h>1.3 else 0.42),silhouette,0.05)
# Bay 6 — seat / decision to rise.
cube("Low bench",(-2,-21.5,0.38),(1.2,0.65,0.18),mat("Bench upholstery",(0.08,0.10,0.13)))
# Bay 7 — photograph / memory.
cube("Memory table",(2,-25.0,0.88),(1.5,0.72,0.14),wood)
cube("Photo frame",(2,-25.1,1.28),(0.58,0.10,0.72),metal)
cube("Photo image",(2,-25.16,1.28),(0.45,0.025,0.56),mat("Photo monochrome",(0.28,0.31,0.34)))
# Bay 8 — dawn window.
cube("Window surround",(-2,-29.0,1.8),(2.0,0.14,1.8),metal)
cube("Window dawn",(-2,-29.09,1.8),(1.72,0.025,1.52),glass)
cube("Window sill",(-2,-29.0,0.88),(2.15,0.28,0.12),wood)
# Bay 9 — exit.
cube("Exit doorway",(0,-33.0,1.7),(2.4,0.16,3.4),mat("Exit shadow",(0.006,0.009,0.014)),0)
cube("Dawn outside",(0,-33.12,1.7),(2.0,0.03,3.05),mat("Dawn outside",(0.72,0.48,0.26),0.5,0,0.9),0)

# Cinematic practicals and broad soft lighting.
for name, loc, power, color, size in [
    ("Key softbox",(1,-4,4.2),1250,(0.72,0.82,1.0),5),
    ("Warm rim",(-2,-18,3.5),900,(1.0,0.48,0.22),4),
    ("Dawn fill",(0,-31,4.0),1500,(0.55,0.70,1.0),5),
]:
    bpy.ops.object.light_add(type="AREA", location=loc)
    l=bpy.context.object; l.name=name; l.data.energy=power; l.data.shape="DISK"; l.data.size=size
    l.data.color=color
    l.rotation_euler=(Vector((0,loc[1],1.2))-l.location).to_track_quat("-Z","Y").to_euler()

# New camera, following the same protagonist continuously through all bays.
bpy.ops.object.camera_add()
cam=bpy.context.object; cam.name="Video3_Tracking_Camera"; scene.camera=cam
cam.data.lens=42
def look_at(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

# 43.2 seconds: preserve original narration length and create a single flowing camera move.
FPS=12
def frame(sec): return max(1,round(sec*FPS))
for sec in range(0,44,1):
    t=min(sec,43.2)
    y=-0.72*t
    # camera gently arcs from front three-quarter to side/rear and back to the exit.
    if t < 14: x=2.8
    elif t < 28: x=2.8 + (t-14)*0.045
    else: x=3.43 - (t-28)*0.07
    cam.location=(x, y-3.2, 2.45 + 0.12*math.sin(t*0.22))
    look_at(cam,(0,y-0.15,1.35))
    cam.keyframe_insert(data_path="location",frame=frame(t))
    cam.keyframe_insert(data_path="rotation_euler",frame=frame(t))
# Make camera curves smooth for a stable tracking feel.
for fc in cam.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation="BEZIER"

# Move the character through the set and add readable acting beats.
rig.animation_data_clear()
for pb in rig.pose.bones: pb.rotation_mode="XYZ"
def pose(sec, values):
    fr=frame(sec)
    for name, rot in values.items():
        pb=rig.pose.bones.get(name)
        if pb:
            pb.rotation_euler=rot
            pb.keyframe_insert(data_path="rotation_euler",frame=fr,group=name)
for sec in range(0,44):
    rig.location=(0,-0.72*sec,0)
    rig.keyframe_insert(data_path="location",frame=frame(sec))
# Walk cycle; opposite arms and legs swing naturally.
for fr in range(1,520,4):
    phase=(fr-1)*2*math.pi/24
    for name, amp in [("upper_arm.L",0.32),("upper_arm.R",0.32),("thigh.L",0.34),("thigh.R",0.34),("shin.L",0.16),("shin.R",0.16)]:
        pb=rig.pose.bones.get(name)
        if pb:
            side=0 if name.endswith(".L") else math.pi
            offset=-0.12 if "shin" in name else 0
            pb.rotation_euler.x=math.sin(phase+side)*amp+offset
            pb.keyframe_insert(data_path="rotation_euler",frame=fr,group=name)
# Acting beats layered onto the walk.
pose(3.0,{"spine":(0.22,0,0),"head":(0.18,0,0)})
pose(6.2,{"upper_arm.L":(-0.75,0,0.35),"forearm.L":(-0.35,0,0)})
pose(10.5,{"spine":(0.20,0,0),"head":(-0.16,0,0),"upper_arm.R":(-0.45,0,-0.2)})
pose(15.8,{"upper_arm.R":(0.9,0,-0.35),"forearm.R":(-0.8,0,0)})
pose(20.0,{"spine":(-0.08,0,0),"head":(-0.08,0,0),"upper_arm.L":(0.15,0,0.4)})
pose(28.8,{"spine":(-0.24,0,0),"head":(-0.12,0,0),"upper_arm.L":(0.75,0,0.25),"upper_arm.R":(0.55,0,-0.25)})
pose(32.0,{"upper_arm.R":(-0.9,0,-0.2),"forearm.R":(-0.6,0,0)})
pose(36.5,{"spine":(-0.12,0,0),"head":(-0.1,0,0)})
pose(41.0,{"spine":(0.02,0,0),"head":(0,0,0)})

# Smooth the character motion; keep the single continuous take.
for obj in (rig,):
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves:
            for kp in fc.keyframe_points: kp.interpolation="BEZIER"

scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,"video3_tracking.blend"))
bpy.context.scene.render.filepath=os.path.join(FRAMES,"frame_")
bpy.ops.render.render(animation=True)
