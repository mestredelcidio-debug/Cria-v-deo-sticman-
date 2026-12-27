import bpy, json, os, sys
from mathutils import Vector

ROOT=os.getcwd()
ASSETS=os.path.join(ROOT,"external_assets")
OUT=os.path.join(ROOT,"pipeline_output","mesh2motion_validation")
os.makedirs(OUT,exist_ok=True)
report={"blender_version":bpy.app.version_string,"files":{}}

def append_file(path,label):
    info={"path":path,"objects":[],"actions":[],"collections":[]}
    if not os.path.exists(path):
        info["error"]="file_missing"; report["files"][label]=info; return
    with bpy.data.libraries.load(path,link=False) as (src,dst):
        dst.objects=list(src.objects)
        dst.collections=list(src.collections)
        dst.actions=list(src.actions)
    for obj in dst.objects:
        if obj is not None:
            info["objects"].append({"name":obj.name,"type":obj.type,"dimensions":[round(float(v),4) for v in obj.dimensions]})
    info["actions"]=[a.name for a in dst.actions if a]
    info["collections"]=[c.name for c in dst.collections if c]
    report["files"][label]=info
    return [o for o in dst.objects if o is not None]

# Inspect the character mesh and the human rig independently; don't assume compatibility.
model_objects=append_file(os.path.join(ASSETS,"model-human.blend"),"model")
rig_objects=append_file(os.path.join(ASSETS,"rig-human.blend"),"rig")
for label,path in [
 ("walk","animation-human-walk.blend"),
 ("idle","animation-human-idle-subtle.blend"),
 ("pickup","animation-human-pick-up.blend"),
 ("door","animation-human-open-door.blend")]:
    append_file(os.path.join(ASSETS,path),label)

# Build a non-destructive inspection scene from the model asset only.
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
model_path=os.path.join(ASSETS,"model-human.blend")
with bpy.data.libraries.load(model_path,link=False) as (src,dst):
    dst.objects=list(src.objects)
for obj in dst.objects:
    if obj is not None:
        bpy.context.collection.objects.link(obj)
# Fit all visible mesh objects into a simple studio camera.
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
if meshes:
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active=meshes[0]
    bpy.context.view_layer.update()
    corners=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo=Vector((min(v.x for v in corners),min(v.y for v in corners),min(v.z for v in corners)))
    hi=Vector((max(v.x for v in corners),max(v.y for v in corners),max(v.z for v in corners)))
    center=(lo+hi)*0.5
    span=max((hi-lo).length,1.0)
    bpy.ops.object.camera_add(location=center+Vector((span*1.8,-span*2.4,span*1.25)))
    cam=bpy.context.object
    cam.rotation_euler=(center-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.lens=48
    bpy.context.scene.camera=cam
    bpy.ops.object.light_add(type="AREA",location=center+Vector((span,-span,span*1.7)))
    key=bpy.context.object; key.data.energy=1200; key.data.shape="DISK"; key.data.size=span
    key.rotation_euler=(center-key.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.light_add(type="AREA",location=center+Vector((-span,span,span)))
    rim=bpy.context.object; rim.data.energy=900; rim.data.shape="DISK"; rim.data.size=span*0.8
    rim.rotation_euler=(center-rim.location).to_track_quat("-Z","Y").to_euler()
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_x=540; scene.render.resolution_y=720; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.filepath=os.path.join(OUT,"mesh2motion_model_preview.png")
    scene.world.color=(0.035,0.035,0.045)
    scene.view_settings.view_transform="AgX"
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,"mesh2motion_model_inspection.blend"))
else:
    report["preview_error"]="No mesh objects found in model-human.blend"

with open(os.path.join(OUT,"asset_inspection.json"),"w") as f:
    json.dump(report,f,indent=2)
print("MESH2MOTION_ASSET_REPORT",json.dumps(report))
