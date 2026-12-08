// Layouts of the painted regions, kept out of the code and arranged with the in-game editor:
// - layouts/camp.json (3d.html?editor): structures, mounds, and the trees, rocks and bushes that shape the camp;
// - layouts/domain.json (3d.html?editor=domain): the mounds, the ring of trees round the Warden's arena, rocks and
//   shelf fungus. The arena itself (pillars, rune circle, floating stones) stays in the code.
// Grass, flowers and the forest beyond the edge are still scattered by the code.
import data from './layouts/camp.json';
import domainData from './layouts/domain.json';

export type Mound={x:number;z:number;rx:number;rz:number;th:number;h:number;ph:number};
// a prop: kind (p_tree, p_pine...), position, scale, turn and tilt
export type Prop={k:string;x:number;z:number;s:number;ry:number;t?:number};
export type Spot={x:number;z:number;ry:number};
// what every region's layout has
export interface RegionLayout{version:1;mounds:Mound[];props:Prop[]}
export interface CampLayout extends RegionLayout{
 shuttle:Spot;shelters:{medic:Spot;smith:Spot;expedition:Spot};fire:{x:number;z:number};pen:{x:number;z:number};decon:Spot;
 crates:[number,number,number][];barrels:[number,number][];floods:[number,number][];
}
export const LAYOUT=structuredClone(data) as unknown as CampLayout;
export const DOMAIN=structuredClone(domainData) as unknown as RegionLayout;
export type LayoutName='camp'|'domain';
export const LAYOUTS:Record<LayoutName,RegionLayout>={camp:LAYOUT,domain:DOMAIN};
// replace a whole layout in place (the editor's undo), keeping the same object for every module that holds it
export function setLayout(target:RegionLayout,l:RegionLayout){for(const k of Object.keys(target))delete (target as unknown as Record<string,unknown>)[k];Object.assign(target,structuredClone(l));}
// what the props block, by kind (trees by their trunk, rocks by size; bushes are walked through)
// (the Profundezas count rocks from 1.4, as when the code scattered them)
export function propCollider(p:Prop,rockMin=1){
 if(p.k==='p_tree'||p.k==='p_pine'||p.k==='p_twisted'||p.k==='p_twisted2'||p.k==='p_dead'||p.k==='p_dead2')return .6;
 if(p.k==='p_rock')return p.s>rockMin?p.s*.6:0;
 if(p.k==='p_boulder')return p.s*2.8;
 return 0;
}
