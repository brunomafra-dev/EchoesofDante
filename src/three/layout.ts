// Layout of the painted arrival camp, kept out of the code in layouts/camp.json and arranged with the in-game editor
// (3d.html?editor). Structures, mounds, and the trees, rocks and bushes that shape the place; grass, flowers and the
// forest beyond the edge are still scattered by the code.
import data from './layouts/camp.json';

export type Mound={x:number;z:number;rx:number;rz:number;th:number;h:number;ph:number};
// a prop: kind (p_tree, p_pine...), position, scale, turn and tilt
export type Prop={k:string;x:number;z:number;s:number;ry:number;t?:number};
export type Spot={x:number;z:number;ry:number};
export interface CampLayout{
 version:1;
 shuttle:Spot;shelters:{medic:Spot;smith:Spot;expedition:Spot};fire:{x:number;z:number};pen:{x:number;z:number};decon:Spot;
 crates:[number,number,number][];barrels:[number,number][];floods:[number,number][];
 mounds:Mound[];props:Prop[];
}
export const LAYOUT=structuredClone(data) as unknown as CampLayout;
// replace the whole layout in place (the editor's undo), keeping the same object for every module that holds it
export function setLayout(l:CampLayout){for(const k of Object.keys(LAYOUT))delete (LAYOUT as unknown as Record<string,unknown>)[k];Object.assign(LAYOUT,structuredClone(l));}
// what the props block, by kind (trees by their trunk, rocks by size; bushes are walked through)
export function propCollider(p:Prop){
 if(p.k==='p_tree'||p.k==='p_pine'||p.k==='p_twisted'||p.k==='p_dead')return .6;
 if(p.k==='p_rock')return p.s>1?p.s*.6:0;
 if(p.k==='p_boulder')return p.s*2.8;
 return 0;
}
