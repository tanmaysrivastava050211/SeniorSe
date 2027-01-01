"""
Headless Blender pipeline  (run:  blender -b -P build_character.py)

1. Import Standing_Idle.fbx  -> base character (mesh + skeleton + idle action)
2. FBX materials have no textures -> copy the PBR material (with its packed
   images) from the original Tripo Student.glb
3. Import every other FBX, harvest its action, verify it fits the base
   skeleton, rename it, then throw the imported duplicate mesh/rig away
4. Put every action on its own NLA track (track name == animation name)
5. Export GLB with all animations
"""
import bpy, sys, os, math
from mathutils import Matrix

U = "/mnt/user-data/uploads/"
OUT = "/home/claude/work/Student_raw.glb"

# animation name -> source file.  "idle" comes from the base file itself.
ANIMS = {
    "walk":      "Walking.fbx",
    "wave":      "Waving.fbx",
    "scroll_up": "Standing_scroll_up.fbx",
    "thumbs_up": "Standing_Thumbs_Up.fbx",
}
ORDER = ["idle", "walk", "wave", "scroll_up", "thumbs_up"]


def log(*a):
    print("[build]", *a, flush=True)


def only(seq, what):
    seq = list(seq)
    assert len(seq) == 1, f"expected exactly one {what}, found {len(seq)}: {[s.name for s in seq]}"
    return seq[0]


# ---------------------------------------------------------------- 1. base
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=U + "Standing_Idle.fbx")
scene = bpy.context.scene
scene.render.fps = 30  # Mixamo is 30 fps; glTF time = frame / fps

arm = only([o for o in bpy.data.objects if o.type == "ARMATURE"], "armature")
mesh = only([o for o in bpy.data.objects if o.type == "MESH"], "mesh")
arm.name, arm.data.name = "Armature", "Armature"
mesh.name = "Student"
idle = arm.animation_data.action
idle.name = "idle"
idle.use_fake_user = True
log("base:", len(arm.data.bones), "bones,", len(mesh.data.polygons), "polys, idle frames", tuple(idle.frame_range))

# ---------------------------------------------------------------- 2. textures
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=U + "Student.glb")
glb_objs = set(bpy.data.objects) - before
glb_mesh = only([o for o in glb_objs if o.type == "MESH"], "glb mesh")
# the two meshes must be UV compatible, otherwise copying the material would scramble the texture
assert len(glb_mesh.data.polygons) == len(mesh.data.polygons), "poly count differs between GLB and FBX"
assert len(glb_mesh.data.loops) == len(mesh.data.loops), "loop count differs between GLB and FBX"
tex_mat = glb_mesh.data.materials[0]
tex_mat.name = "Student"
imgs = [n.image for n in tex_mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
assert imgs and all(i.packed_file for i in imgs), "GLB material images are not packed"
log("texture material:", tex_mat.name, [(i.name, i.size[:], i.colorspace_settings.name) for i in imgs])

old_mats = list(mesh.data.materials)
assert max((p.material_index for p in mesh.data.polygons), default=0) == 0, "FBX mesh uses more than one material slot"
mesh.data.materials.clear()
mesh.data.materials.append(tex_mat)
for o in glb_objs:
    bpy.data.objects.remove(o, do_unlink=True)
for m in old_mats:
    if m.users == 0:
        bpy.data.materials.remove(m)

# ---------------------------------------------------------------- 3. animations
base_bones = {b.name: b for b in arm.data.bones}
harvested = {"idle": idle}
for name, fname in ANIMS.items():
    objs_before, acts_before = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=U + fname)
    new_objs = set(bpy.data.objects) - objs_before
    act = only(set(bpy.data.actions) - acts_before, f"action in {fname}")
    arm2 = only([o for o in new_objs if o.type == "ARMATURE"], f"armature in {fname}")

    # same skeleton?  names + rest pose
    assert set(b.name for b in arm2.data.bones) == set(base_bones), f"{fname}: bone names differ from base"
    worst = 0.0
    for b in arm2.data.bones:
        d = max(abs(x - y) for r1, r2 in zip(b.matrix_local, base_bones[b.name].matrix_local) for x, y in zip(r1, r2))
        worst = max(worst, d)
    # every animated bone must exist on the base rig
    missing = {fc.data_path.split('"')[1] for fc in act.fcurves if fc.data_path.startswith("pose.bones[")} - set(base_bones)
    assert not missing, f"{fname}: animates bones the base rig lacks: {missing}"
    assert worst < 1e-4, f"{fname}: rest pose differs from base by {worst}"
    log(f"{name:10s} <- {fname}: frames {tuple(act.frame_range)}, {len(act.fcurves)} fcurves, rest-pose diff {worst:.2e}")

    act.name = name
    act.use_fake_user = True
    harvested[name] = act

    # drop the duplicate rig + mesh that came with the animation file
    arm2.animation_data.action = None
    for o in new_objs:
        data = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if data is not None and data.users == 0:
            (bpy.data.meshes if isinstance(data, bpy.types.Mesh) else bpy.data.armatures).remove(data)
    for m in list(bpy.data.materials):
        if m.users == 0:
            bpy.data.materials.remove(m)

# ---------------------------------------------------------------- 4. NLA tracks
ad = arm.animation_data
ad.action = None
for name in ORDER:
    act = harvested[name]
    start = int(round(act.frame_range[0]))
    track = ad.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, start, act)
    strip.name = name
    track.mute = False
log("NLA tracks:", [t.name for t in ad.nla_tracks])

# ---------------------------------------------------------------- normalise scale
# Mixamo stores the rig in centimetres (armature object scale 0.01) while this mesh is ~1 unit tall,
# so the character would export ~1 cm tall.  Reset the object scale: bone data & keyframes are
# unaffected (they live in armature space), the child mesh follows because its parent-inverse is identity.
log("armature object scale before:", tuple(arm.scale), "-> (1,1,1)")
arm.scale = (1, 1, 1)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- 5. export
kwargs = dict(
    filepath=OUT,
    export_format="GLB",
    use_selection=False,
    export_apply=False,            # keep the armature modifier (must stay False for skinned meshes)
    export_skins=True,
    export_def_bones=False,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_cameras=False,
    export_lights=False,
    export_yup=True,
    export_animations=True,
    export_animation_mode="NLA_TRACKS",
    export_force_sampling=True,
    export_frame_step=1,
    export_optimize_animation_size=True,
    export_current_frame=False,
    export_anim_slide_to_zero=True,
)
bpy.ops.export_scene.gltf(**kwargs)
log("exported", OUT, os.path.getsize(OUT) / 1e6, "MB")
