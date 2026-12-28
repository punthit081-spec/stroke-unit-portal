#!/bin/bash
# ปั้นใหม่ทั้งหมด: ./build.sh <โฟลเดอร์ชั่วคราว>   ต้องมี Python (numpy, scipy) และ Blender 5
set -e
cd "$(dirname "$0")"; W=$1; mkdir -p "$W/low"; BLENDER=${BLENDER:-blender}
# cortex.py ให้ผิวทั้งซีก (ใช้วางหลอดเลือด) ส่วน lobes.py ให้กลีบที่ถอดแยกได้
python cortex.py left "$W/left.npz" & python cortex.py right "$W/right.npz" & python parts.py "$W" & wait
python lobes.py left "$W" & python lobes.py right "$W" & wait
reduce() { "$BLENDER" -b -P reduce.py -- "$W/$1.npz" "$W/low/$1.npz" "$2" | grep reduced; }
while read -r name faces; do reduce "$name" "$faces"; done <<LIST
frontal_left 27000
parietal_left 17000
temporal_left 20000
occipital_left 11000
frontal_right 27000
parietal_right 17000
temporal_right 20000
occipital_right 11000
optic 2400
olfactory 1000
cranial_nerves 2600
cerebellum 42000
spine 16000
pons 6000
ventricles 5000
midbrain 4000
medulla 4000
corpus_callosum 3000
internal_capsule 2600
caudate 2200
thalamus 1600
putamen 1600
hippocampus 1400
globus_pallidus 900
amygdala 700
LIST
python arteries.py "$W"
python assemble.py "$W" ../public/models
# ไฟล์ Blender ที่แยกชิ้นได้ (ไม่ใช้ในเว็บ)
"$BLENDER" -b -P make_blend.py -- ../public/models "$W/stroke-brain.blend"
