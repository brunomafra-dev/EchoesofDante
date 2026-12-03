// Tools (outside the game deps): npm i --prefix .local/tools-nature @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 sharp meshoptimizer
// Run from .local/tools-nature. Pack: node build-kit.mjs <MegaKit glTF folder> kit.glb ; compress: node squeeze.mjs kit.glb public/assets/3d-new/nature/nature-kit.glb
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {meshopt,reorder,quantize} from '@gltf-transform/functions';import {MeshoptEncoder} from 'meshoptimizer';
const [a,b]=process.argv.slice(2);await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc=await io.read(a);let tex=0;for(const t of doc.getRoot().listTextures())tex+=t.getImage()?.byteLength??0;console.log('texturas KB',Math.round(tex/1024));
await doc.transform(reorder({encoder:MeshoptEncoder}),quantize(),meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(b,doc);
