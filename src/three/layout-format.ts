// layouts/*.json written one item per line, so a change in the editor reads as a short diff in Git
export function formatLayout(L:Record<string,unknown>){
 const one=(v:unknown)=>JSON.stringify(v);
 const out=['{'],keys=Object.keys(L);
 keys.forEach((k,i)=>{const v=L[k],end=i<keys.length-1?',':'';
  if(Array.isArray(v))out.push(v.length?` "${k}": [\n${v.map(x=>'  '+one(x)).join(',\n')}\n ]${end}`:` "${k}": []${end}`);
  else if(v&&typeof v==='object'&&k==='shelters')out.push(` "${k}": {\n${Object.entries(v).map(([n,x])=>`  "${n}": ${one(x)}`).join(',\n')}\n }${end}`);
  else out.push(` "${k}": ${one(v)}${end}`);});
 out.push('}');return out.join('\n')+'\n';
}
