#!/bin/sh
# 1) blender -b -P build_character.py      -> Student_raw.glb  (all 5 animations, textures restored)
# 2) this script                           -> Student.glb      (Meshopt + WebP, max 2048px)
# --simplify false keeps the geometry exactly as authored (294,093 triangles)
gltf-transform optimize Student_raw.glb Student.glb \
  --compress meshopt --texture-compress webp --texture-size 2048 --simplify false
