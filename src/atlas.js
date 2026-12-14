import {METRO} from './network.js';
import {COLORS,NAMES} from './board.js';

const pins={
  start:['GO','#ef5446'],chance:['?','#9c6af8'],gift:['礼','#0ebabe'],festival:['★','#e99c1a'],
  hospital:['医','#e95165'],police:['警','#3f70d3'],shop:['店','#e467a8'],bank:['银','#ce8c25'],
  bus:['巴','#1aaa98'],metro:['地','#3896d7'],airport:['✈','#7264ce'],park:['♣','#459451']
};
const spot=(x,z,mini)=>mini?[116+(x-z)*6.45,17+(x+z)*4.03]:[24+x*30,24+z*30];
const roads=[0,5,10,15].flatMap(n=>[[n,0,n,15],[0,n,15,n]]);

// Both map sizes are generated from the same graph as the 3D streets.
export function atlas(g,mini=false,targets=[]) {
  const line=roads.map(([x,z,X,Z])=>'M'+spot(x,z,mini)+' L'+spot(X,Z,mini)).join(' ');
  const blocks=mini?'':[0,1,2].flatMap(x=>[0,1,2].map(z=>{
    const [a,b]=spot(2.5+5*x,2.5+5*z,false);
    return `<rect x="${a-54}" y="${b-54}" width="108" height="108" rx="19" fill="#415b86" opacity=".32"/>`;
  })).join('');
  const tiles=METRO.map(t=>{
    const [x,y]=spot(t.x,t.z,mini), l=g.lands[t.id], trap=g.traps[t.id];
    const [symbol,color]=pins[t.type]||['',l.owner==null?'#91afce':COLORS[l.owner]];
    const active=targets.includes(t.id);
    const fill=trap?'#db4e95':color;
    const mark=trap?(trap.type==='bubble'?'泡':'挡'):symbol||l.level||'';
    const size=mini?(mark?4.2:2.1):12.2;
    const attrs=!mini?`data-do="atlasTile" data-id="${t.id}"`:'';
    return `<g transform="translate(${x} ${y})" ${attrs}>
      ${active?`<circle r="14" fill="#ffd432" stroke="white" stroke-width="2"/>`:''}
      <rect x="${-size}" y="${-size}" width="${size*2}" height="${size*2}" rx="${mini?size:7}" fill="${fill}" stroke="${active?'#ffdb4b':'#d9f3ff'}" stroke-width="${mini?.68:1}"/>
      ${!mini&&mark?`<text y="5" font-size="${t.type==='start'?12:15}" fill="white">${mark}</text>`:''}
      </g>`;
  }).join('');
  const people=g.players.filter(p=>!p.out).map(p=>{
    const tile=METRO[p.pos];
    let [x,y]=spot(tile.x,tile.z,mini);
    const peers=g.players.filter(q=>!q.out&&q.pos===p.pos);
    const index=peers.indexOf(p);
    x+=(index-(peers.length-1)/2)*(mini?8:15);
    y+=mini?0:-12;
    if(!mini)x=Math.max(12+index*16,Math.min(486-(peers.length-index-1)*16,x));
    const r=mini?5.4:9;
    return `<g transform="translate(${x} ${y})" pointer-events="none">
      ${g.turn===p.id?`<circle class="here" r="${r+3}" fill="none" stroke="#ffea7f" stroke-width="2.1"/>`:''}
      <circle r="${r}" fill="${COLORS[p.id]}" stroke="white" stroke-width="${mini?1.3:1.9}"/>
      ${mini?'':`<text y="4" font-size="11" fill="#fff">${p.id+1}</text>`}</g>`;
  }).join('');
  return `<svg class="cityplan" viewBox="${mini?'0 0 232 151':'0 0 498 498'}" text-anchor="middle">
    ${blocks}
    <path d="${line}" stroke="#85a6ca" stroke-linecap="round" stroke-width="${mini?5:16}" fill="none"/>
    <path d="${line}" stroke="#3d537c" stroke-width="${mini?3:10}" fill="none"/>
    ${tiles}${people}</svg>`;
}

export function atlasKey(g){
  return `<div class="plan-key">${g.players.map(p=>`<b style="--pc:${COLORS[p.id]}"><i>${p.id+1}</i>${NAMES[p.id]}</b>`).join('')}</div>
    <p>医 医院　警 警局　店 道具屋　银 银行<br>地 地铁　巴 巴士　✈ 机场　? 机会</p>`;
}
