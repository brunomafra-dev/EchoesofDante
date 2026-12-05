// Tools (outside the game deps): npm i --prefix .local/tools-nature @gltf-transform/core@4 @gltf-transform/functions@4 @gltf-transform/extensions@4 sharp meshoptimizer
// Run from .local/tools-nature. Pack: node build-kit.mjs <MegaKit glTF folder> kit.glb ; compress: node squeeze.mjs kit.glb public/assets/3d-new/nature/nature-kit.glb
// Packs the chosen models of Quaternius' Stylized Nature MegaKit (CC0) into one GLB for the game:
// one node per model (named after the file), shared textures stored once and shrunk for phones.
// Usage: node build-kit.mjs <megakit glTF folder> <out.glb>
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {mergeDocuments,dedup,prune,weld,textureCompress,unpartition} from '@gltf-transform/functions';
import sharp from 'sharp';
import path from 'node:path';

const [src,out]=process.argv.slice(2);
const MODELS=[
 'CommonTree_1','CommonTree_2','CommonTree_3','CommonTree_4','CommonTree_5',
 'Pine_1','Pine_2','Pine_3','Pine_4','Pine_5',
 'TwistedTree_1','TwistedTree_2','TwistedTree_3','DeadTree_1','DeadTree_2',
 // deep forest (Profundezas do Guardiao, 05/12)
 'TwistedTree_4','TwistedTree_5','DeadTree_3','DeadTree_4','DeadTree_5','Mushroom_Laetiporus',
 'Bush_Common','Bush_Common_Flowers','Fern_1','Plant_1','Plant_7','Plant_1_Big','Plant_7_Big','Clover_1','Clover_2',
 'Grass_Common_Short','Grass_Common_Tall','Grass_Wispy_Short','Grass_Wispy_Tall','Flower_3_Group','Flower_4_Group','Mushroom_Common',
 'Rock_Medium_1','Rock_Medium_2','Rock_Medium_3','Pebble_Round_1','Pebble_Round_2','Pebble_Round_3','Pebble_Round_4','Pebble_Round_5',
 'RockPath_Round_Small_1','RockPath_Round_Small_2','RockPath_Round_Small_3','RockPath_Round_Wide','RockPath_Round_Thin',
];
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
let doc=null;
for(const m of MODELS){
 const d=await io.read(path.join(src,m+'.gltf'));
 // the model's own top nodes go under one parent named after the file
 const sc=d.getRoot().getDefaultScene()??d.getRoot().listScenes()[0];
 const top=d.createNode(m);for(const n of sc.listChildren()){sc.removeChild(n);top.addChild(n);}sc.addChild(top);
 if(!doc)doc=d;else{mergeDocuments(doc,d);}
}
// every model in the first scene
const root=doc.getRoot(),[first,...rest]=root.listScenes();
for(const s of rest){for(const n of s.listChildren())first.addChild(n);s.dispose();}
root.setDefaultScene(first);
await doc.transform(dedup(),weld(),prune(),unpartition());
// textures: normal maps 512, the rest 1024; opaque ones as JPEG would lose the cut-out leaves, so PNG for alpha, WebP otherwise
const normals=new Set();for(const m of root.listMaterials()){const t=m.getNormalTexture();if(t)normals.add(t);}
for(const t of root.listTextures()){
 const size=normals.has(t)?512:1024;const img=t.getImage();if(!img)continue;
 const meta=await sharp(Buffer.from(img)).metadata();
 const buf=await sharp(Buffer.from(img)).resize({width:Math.min(size,meta.width),height:Math.min(size,meta.height),fit:'fill'}).toBuffer();
 t.setImage(new Uint8Array(buf));
}
await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',quality:82}));
await io.write(out,doc);
console.log('modelos',MODELS.length,'texturas',root.listTextures().length,'materiais',root.listMaterials().length);
