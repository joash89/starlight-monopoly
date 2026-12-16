import * as T from 'three';
import {box,group,mesh,canvasTexture,pi,tau,cyl,batch} from './shapes.js';
import {TILES} from './rules.js';
import {cottage} from './town.js';

export const COLORS=['#ff523e','#268bff','#23ba78','#ffac16'];
export const NAMES=['JOASH','ZHUIE','BLENG','AUN'];
export const TILE_SIZE=1.7;
export function center(i) {
  const a=i<8?[i-4,3]:i<14?[4,11-i]:i<22?[18-i,-3]:[-4,i-25];
  return new T.Vector3(a[0]*TILE_SIZE,0,a[1]*TILE_SIZE);
}
const tileColors={gift:'#fe5985',festival:'#ffb21b',airship:'#36bafe',start:'#fa503b',chance:'#9662f9'};
function label(tile,land) {
  return canvasTexture(256,256,c=>{
    function rect(x,y,w,h,r,color) {
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    }
    function gradient(c1,c2,y=0,h=256) {
      const g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;
    }
    function circle(x,y,r,color) {
      c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
    }
    function poly(points,color) {
      c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=color;c.fill();
    }
    function text(v,x,y,size,col,edge,width=9) {
      c.font='1000 '+size+'px "Arial Rounded MT Bold", "Arial Black", Arial, sans-serif';
      c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle=edge||col;c.lineWidth=width;c.strokeText(v,x,y);c.fillStyle=col;c.fillText(v,x,y);
    }
    function star(x,y,r,points,color,inner=.54) {
      const v=[];for(let i=0;i<points*2;i++){
        const a=i*pi/points,r2=i%2?r*inner:r;
        v.push([x+Math.sin(a)*r2,y-Math.cos(a)*r2]);
      }
      poly(v,color);
    }
    const white='#fffdf2';
    const color=tile.color||tileColors[tile.type];
    if(tile.type==='property') {
      const owner=land.owner;
      rect(0,0,256,256,22,white);
      rect(0,-18,256,96,18,color);
      rect(0,0,256,14,2,'#ffffff43');
      rect(0,70,256,10,2,'#00000011');
      if(owner===null){
        poly([[95,39],[128,12],[161,39],[154,46],[128,25],[102,46]],white);
        poly([[106,45],[128,29],[150,45],[150,63],[134,63],[134,48],[122,48],[122,63],[106,63]],white);
        for(let x of [56,200])circle(x,39,6,'#ffffff85');
        circle(47,166,32,'#d77e0f');circle(47,162,32,'#ffce16');circle(47,162,26,'#ed9210');circle(47,165,23,'#ffba00');
        star(47,163,22,5,'#fff49b');
        text(tile.price,157,169,77,'#224264',null,3);
      }else{
        rect(0,64,256,192,14,COLORS[owner]+'43');
        rect(0,183,256,78,14,COLORS[owner]);
        for(let i=0;i<land.level;i++)star(128+(i-(land.level-1)*.5)*55,218,27,5,white);
      }
    } else {
      rect(0,0,256,256,21,color);
      rect(0,0,256,252,23,gradient('#ffffff4c','#ffffff00'));
      rect(12,8,232,9,5,'#ffffff39');
      for(const [x,y,r] of [[43,56,19],[208,204,20],[206,67,11],[38,189,12]]) star(x,y,r,4,'#ffffffa8',.32);
      switch(tile.type){
        case 'chance':
          text('?',127,145,194,'#5822b8','#6932b5',19);
          text('?',127,135,194,white,white,7);
          break;
        case 'gift':
          for(const x of [97,159]){
            c.lineWidth=17;c.strokeStyle='#ffd62a';c.beginPath();c.ellipse(x,78,31,20,x===97?.49:-.49,0,tau);c.stroke();
          }
          rect(63,110,132,106,12,'#d82c56');
          rect(63,103,132,103,12,white);rect(63,103,132,43,1,'#ffb9ae');
          rect(52,94,154,39,9,white);
          rect(114,88,30,119,2,'#ffbd10');rect(111,89,37,44,2,'#ffdf2d');
          break;
        case 'festival':
          star(128,135,105,5,'#ec7110');star(128,126,105,5,white);
          star(128,128,82,5,'#ffce0e');star(113,102,22,4,white,.34);
          break;
        case 'airship':
          c.translate(128,128);c.rotate(-.29);
          rect(-26,32,56,43,11,'#1a65bd');rect(-19,40,41,19,6,white);
          poly([[-96,-54],[-47,-38],[-48,13],[-96,33],[-85,-15]],'#ff5e45');
          c.beginPath();c.ellipse(12,-13,88,58,0,0,tau);c.fillStyle=white;c.fill();c.clip();
          rect(-85,-31,212,34,0,'#f9533f');star(16,-13,17,5,white);
          break;
        case 'start':
          text('GO',116,101,105,white,white,4);
          poly([[43,165],[174,165],[174,136],[231,183],[174,225],[174,198],[43,198]],white);
      }
    }
  });
}

export function board(scene) {
  const bases=group(scene), clickable=[], houses=[],states=[];
  const face=new T.PlaneGeometry(1.499,1.499);
  const blank={owner:null,level:0};
  TILES.forEach((tile,i)=>{
    const {x,z}=center(i);
    const c=tile.color||tileColors[tile.type];
    box(bases,'#9a8159',x,-.207,z,1.681,.21,1.681,.104);
    box(bases,tile.price?'#ffefcc':c,x,-.116,z,1.648,.272,1.648,.108);
    const mat=new T.MeshLambertMaterial({map:label(tile,blank),alphaTest:.5,color:0xf9f9fd});
    const top=mesh(scene,face,mat,x,.022,z);
    top.castShadow=false;top.rotation.x=-pi/2;
    top.userData.index=i;clickable.push(top);
    states.push('null:0');
  });
  batch(bases);
  const hover=group(scene);
  for(let side of [-1,1]){
    box(hover,'#ffde48',side*.797,0,0,.072,.061,1.612);
    box(hover,'#ffde48',0,0,side*.797,1.612,.061,.072);
  }
  batch(hover,false);hover.visible=false;
  return {
    clickable,houses,
    highlight(i){
      hover.visible=i>=0;
      if(i>=0)hover.position.copy(center(i)).y=.055;
    },
    update(g) {
      g.lands.forEach((l,i)=>{
        const key=l.owner+':'+l.level;
        if(key===states[i])return;
        states[i]=key;
        const m=clickable[i].material;
        m.map.dispose();m.map=label(TILES[i],l);
        if(houses[i]){
          houses[i].traverse(o=>o.geometry?.dispose());scene.remove(houses[i]);houses[i]=null;
        }
        if(l.owner!==null){
          const h=group(scene);
          const color=COLORS[l.owner];
          const {x,z}=center(i);
          h.position.set(x,.031,z-.097);
          cottage(h,0,0,.53,-.11,color,'#fff0b9',l.level>1);
          if(l.level>1)cottage(h,.4,-.085,.334,.19,color,'#ffeecc');
          if(l.level===3){
            cyl(h,'#744236',0,1.1,0,.025,.6);
            box(h,color,.15,1.317,0,.296,.162,.035);
          }
          batch(h);h.userData.index=i;houses[i]=h;
        }
      });
    },
  };
}
