// Art direction switches for the test pages (the default game is unchanged).
// ?estilo=pintado: the arrival camp in the stylized painted direction chosen on 03/12.
// ?acabamento: the same camp at the finishing quality aimed for (ambient occlusion, sharp shadows, dense grass, full resolution).
const QS=new URLSearchParams(location.search);
export const FINISH=QS.has('acabamento');
// ?acabamento=jogavel: the same finishing look, lowered one feature at a time when frames run long.
export const FINISH_PLAY=QS.get('acabamento')==='jogavel';
// ?editor: the layout editor of the painted camp (always painted)
export const EDITOR=QS.has('editor');
export const PAINTED=QS.get('estilo')==='pintado'||FINISH||EDITOR;
// phones (coarse pointer), or ?celular to see the phone version on a computer: the painted camp is lightened
export const PHONE=QS.has('celular')||(typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches);
