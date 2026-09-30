// Convert BrainFacts Three.js JSON models to GLB using THREE.js ObjectLoader
// Run: node scripts/convert-brainfacts.mjs
import * as THREE from 'three';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const SRC = 'public/models/brainfacts';
const DST = 'public/models/brainfacts_glb';

if (!existsSync(DST)) mkdirSync(DST, { recursive: true });

const files = [
  'Brain-cerebral_hemisphere-left', 'Brain-cerebral_hemisphere-right',
  'Brain-cerebellum', 'Brain-brain_stem-midbrain', 'Brain-brain_stem-pons',
  'Brain-brain_stem-medulla_oblongata', 'Brain-thalamus', 'Brain-corpus_callosum',
  'Brain-ventricles', 'Brain-basal_ganglia-caudate_nucleus',
  'Brain-basal_ganglia-putamen', 'Brain-basal_ganglia-globus_pallidus',
  'Brain-basal_ganglia-substantia_nigra'
];

async function convertFile(name) {
  const jsonPath = `${SRC}/${name}.js`;
  const glbPath = `${DST}/${name}.glb`;
  
  // Read JSON (the files are just JSON, the .js extension is irrelevant)
  const raw = readFileSync(jsonPath, 'utf-8');
  const data = JSON.parse(raw);
  
  // Use ObjectLoader to properly parse the legacy format
  const loader = new THREE.ObjectLoader();
  const obj = loader.parse(data);
  
  // Set up a dummy scene for export
  const scene = new THREE.Scene();
  scene.add(obj);
  
  // Export to GLB
  const exporter = new GLTFExporter();
  const glb = await new Promise((resolve, reject) => {
    exporter.parse(scene, (result) => resolve(result), (err) => reject(err), { binary: true });
  });
  
  writeFileSync(glbPath, Buffer.from(glb));
  const size = Buffer.from(glb).length;
  console.log(`OK: ${name}.glb (${size} bytes)`);
  return size;
}

async function main() {
  for (const name of files) {
    const jsonPath = `${SRC}/${name}.js`;
    if (!existsSync(jsonPath)) {
      console.log(`SKIP: ${name}.js not found`);
      continue;
    }
    try {
      await convertFile(name);
    } catch (e) {
      console.log(`FAIL: ${name} - ${e.message}`);
    }
  }
  console.log('Done!');
}

main().catch(e => console.error('Fatal:', e));
