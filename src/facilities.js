import * as T from 'three';
import {group,mesh,box,cyl,ball,batch,pi,tau} from './shapes.js';

// Local +Z points to the street. Keep all lamps in one unshadowed layer,
// separate from the architecture, so the signs stay legible at night.
const library=new Map(), lampMaterial=new T.MeshBasicMaterial({vertexColors:true});
const ivory=0xfff5e2, cream=0xffdeb6, navy=0x223461, blue=0x386897, glass=0x2084ad;
const gold=0xffb328, bronze=0xb96328, red=0xef304d, teal=0x00b5a8;
const amber=0xffc14c, light=0xffe397, mint=0x87f4ff, white=0xfffbeb;
const signs=[-1,1];
const slab=(p,c,x,y,z,w,h,d,r=0)=>box(p,c,x,y,z,w,h,d,r);
const post=(p,c,x,y,z,r,h,t=r,n=10)=>cyl(p,c,x,y,z,r,h,t,n);
const orb=(p,c,x,y,z,r)=>ball(p,c,x,y,z,r,r,r,8);
function pane(p,c,x,y,z,w,h) {
  const m=mesh(p,plane,c,x,y,z);
  m.scale.set(w,h,1);
  return m;
}
const plane=new T.PlaneGeometry(1,1);
const circle=Array.from({length:20},(_,i)=>[Math.cos(i*tau/20),Math.sin(i*tau/20)]);
const star=Array.from({length:10},(_,i)=>{
  const r=i%2?.49:1;
  return [r*Math.sin(i*pi/5),r*Math.cos(i*pi/5)];
});
function emblem(p,c,x,y,z,points,size,depth=.056) {
  const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a*size,b*size)));
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1});
  return mesh(p,geo,c,x,y,z-depth/2);
}
function sides(b,l,fn) {
  for(let k=0;k<4;k++) fn(group(b,0,0,0,k*pi/2),group(l,0,0,0,k*pi/2),k);
}
function build(key,draw,muted=false) {
  if(!library.has(key)) {
    const root=group(null),lights=group(null);
    draw(root,lights);
    const solid=batch(root),lamps=batch(lights,false);
    lamps.material=lampMaterial;
    lamps.receiveShadow=false;
    lamps.geometry.deleteAttribute('normal');
    root.add(lamps);
    if(muted) {
      const color=new T.Color(),gray=new T.Color();
      for(const part of [solid,lamps]){
        const attr=part.geometry.attributes.color;
        for(let i=0;i<attr.count;i++) {
          color.fromBufferAttribute(attr,i);
          const v=.25*color.r+.6*color.g+.15*color.b;
          gray.setRGB(v*.71,v*.79,v);
          color.lerp(gray,.89).multiplyScalar(part===lamps?.23:.85);
          attr.setXYZ(i,color.r,color.g,color.b);
        }
      }
    }
    root.name=key;
    library.set(key,root);
  }
  return library.get(key).clone();
}

// Window strips are flat cutouts; the lintels, balconies and mullions add relief.
function row(b,l,x,y,z,w,h,n,lit=light) {
  pane(b,navy,x,y,z,w,h);
  const d=w/n;
  for(let i=0;i<n;i++) {
    const tint=(i%3===1 && lit===light)?amber:lit;
    pane(l,tint,x+(i-(n-1)*.5)*d,y,z+.009,d*.77,h*.77);
  }
}
function doors(b,l,x,y,z,w,h) {
  slab(b,navy,x,y,z,w,h,.065);
  for(const s of signs) {
    pane(l,s===1?light:amber,x+s*w*.219,y+.026,z+.04,w*.38,h*.77);
    pane(b,ivory,x+s*w*.083,y-.024,z+.052,.022,h*.235);
  }
  pane(b,bronze,x,y+h*.171,z+.053,w*.87,.032);
}
function beacon(b,l,x,y,z,c) {
  post(b,navy,x,y+.039,z,.159,.078,.162,12);
  post(l,c,x,y+.14,z,.134,.139,.114,12);
  ball(l,c,x,y+.21,z,.114,.081,.114,10);
  post(l,white,x,y+.157,z,.128,.032,.128,12);
}
function base(b,l,c) {
  slab(b,navy,0,.062,0,1.937,.124,1.847,.056);
  slab(b,ivory,0,.132,0,1.88,.071,1.789,.031);
  slab(l,c,0,.086,.926,1.46,.028,.009);
}

function hospital(b,l) {
  base(b,l,red);
  slab(b,ivory,0,1.11,-.121,1.636,1.91,1.303,.068);
  slab(b,red,0,1.041,-.121,1.74,.129,1.373,.042);
  slab(b,red,0,2.055,-.121,1.803,.154,1.479,.051);
  slab(b,ivory,0,2.144,-.121,1.675,.075,1.366);
  const body=group(b,0,0,-.121), glow=group(l,0,0,-.121);
  sides(body,glow,(a,g,k)=>{
    const z=k%2?.823:.658;
    for(const y of [1.32,1.746]) row(a,g,0,y,z,k%2?1.053:1.424,.313,k%2?3:4,y>1.5?light:mint);
    if(k) row(a,g,0,.605,z,k%2?1.051:1.38,.496,3);
  });
  doors(b,l,0,.527,.549,.887,.712);
  for(const s of signs) {
    slab(b,red,s*.631,.565,.781,.095,.822,.114);
    slab(b,blue,s*.631,.298,.781,.134,.258,.141);
  }
  slab(b,red,0,.972,.707,1.536,.141,.45,.05);
  slab(l,white,0,.968,.936,1.193,.042,.007);
  const cross=[[-1,.31],[-.31,.31],[-.31,1],[.31,1],[.31,.31],[1,.31],
    [1,-.31],[.31,-.31],[.31,-1],[-.31,-1],[-.31,-.31],[-1,-.31]];
  emblem(b,ivory,0,2.613,-.085,cross,.542,.384);
  emblem(l,0xff2744,0,2.613,-.085,cross,.466,.404);
  for(const s of signs) beacon(b,l,s*.653,2.18,-.413,0xff3645);
}

function police(b,l) {
  base(b,l,0x479aff);
  slab(b,blue,0,1.11,0,1.678,1.942,1.396,.09);
  for(const y of [.244,1.038,1.721]) slab(b,ivory,0,y,0,1.752,.137,1.46);
  sides(b,l,(a,g,k)=>{
    const z=k%2?.844:.705;
    const w=k%2?1.208:1.471;
    row(a,g,0,1.38,z,w,.354,4,mint);
    if(k) row(a,g,0,.613,z,w,.498,3);
    pane(g,0x2b9dff,0,1.929,z,w,.085);
  });
  doors(b,l,0,.57,.738,.713,.789);
  for(const s of signs) {
    slab(b,ivory,s*.554,.57,.733,.145,.834,.182);
    row(b,l,s*.741,.601,.706,.139,.461,1);
  }
  slab(b,navy,0,2.088,0,1.886,.177,1.581,.073);
  slab(b,ivory,0,2.203,0,1.699,.078,1.445);
  const shield=[[-.84,.64],[0,1],[.84,.64],[.77,-.259],[.52,-.68],[0,-1.01],[-.52,-.68],[-.77,-.259]];
  emblem(b,gold,0,1.62,.777,shield,.582,.196);
  emblem(l,0x2257de,0,1.62,.777,shield,.486,.216);
  emblem(l,0xffdf4c,0,1.642,.777,star,.323,.23);
  const bar=group(b,0,2.246,-.047), bulbs=group(l,0,2.246,-.047);
  slab(bar,navy,0,.08,0,1.324,.166,.546,.064);
  for(const s of signs) {
    const x=.38*s, tint=s<0?0xff3c52:0x247bff;
    slab(bulbs,tint,x,.295,0,.524,.291,.457,.129);
    slab(bulbs,white,x,.326,0,.534,.048,.466,.023);
  }
  slab(bar,ivory,0,.257,0,.27,.205,.417);
  beacon(bar,bulbs,0,.355,0,0x33a5ff);
}

function shop(b,l) {
  const pink=0xf53c86;
  base(b,l,pink);
  slab(b,0xffc799,0,.855,-.054,1.64,1.437,1.355,.069);
  slab(b,teal,0,.269,-.054,1.71,.175,1.423);
  slab(b,pink,0,1.607,-.054,1.864,.204,1.553,.088);
  const body=group(b,0,0,-.054), glow=group(l,0,0,-.054);
  sides(body,glow,(a,g,k)=>{
    const z=k%2?.827:.684;
    row(a,g,0,.738,z,k%2?1.141:1.516,.701,3);
    pane(g,light,0,1.613,z+.097,k%2?1.263:1.64,.053);
  });
  doors(b,l,0,.622,.664,.611,.867);
  for(let i=-4;i<=4;i++){
    const c=i%2?ivory:pink;
    slab(b,c,i*.195,1.268,.733,.196,.148,.343).rotation.x=.47;
    slab(b,c,i*.195,1.148,.87,.196,.146,.104,.049);
  }
  slab(b,teal,0,2.045,-.064,.998,.7,.998,.105);
  slab(b,pink,0,2.413,-.064,1.119,.214,1.119,.066);
  for(const r of [0,pi/2]) {
    const a=group(l,0,0,-.064,r);
    slab(a,gold,0,2.078,0,.192,.697,1.016);
    slab(a,light,0,2.424,0,.202,.216,1.133);
  }
  const bow=[[0,0],[.52,.75],[.867,.759],[1,.432],[.839,.085],[.269,-.1]];
  for(const s of signs) {
    emblem(b,gold,0,2.566,-.063,bow.map(([x,y])=>[x*s,y]),.527,.298);
    for(const t of signs) emblem(l,light,0,2.566,-.063+t*.153,bow.map(([x,y])=>[x*s,y]),.437,.012);
  }
  orb(l,amber,0,2.615,-.063,.166);
}

function bank(b,l) {
  base(b,l,gold);
  for(let i=0;i<3;i++) slab(b,i===1?cream:ivory,0,.191+i*.072,.038-i*.047,1.834-i*.084,.085,1.702-i*.065);
  slab(b,cream,0,1.041,-.145,1.541,1.42,1.204);
  doors(b,l,0,.874,.473,.641,1.049);
  for(const s of signs) {
    row(b,l,s*.539,1.124,.463,.301,.766,1);
    const a=group(b,0,0,-.145,s*pi/2),g=group(l,0,0,-.145,s*pi/2);
    row(a,g,0,1.079,.78,.996,.858,3);
  }
  row(group(b,0,0,0,pi),group(l,0,0,0,pi),0,1.036,.751,1.344,.841,4);
  for(const x of [-.757,-.348,.348,.757]) {
    slab(b,ivory,x,.443,.673,.229,.138,.275);
    post(b,ivory,x,1.01,.673,.089,1.016,.067);
    post(b,gold,x,1.532,.673,.079,.116,.134);
    slab(b,ivory,x,1.623,.673,.23,.113,.27);
  }
  slab(b,ivory,0,1.739,0,1.905,.187,1.722,.043);
  slab(l,gold,0,1.734,0,1.912,.041,1.73);
  const triangle=[[-1,0],[0,.417],[1,0]];
  emblem(b,ivory,0,1.829,0,triangle,.943,1.528);
  emblem(b,bronze,0,1.854,0,triangle,.794,1.55);
  emblem(l,amber,0,1.855,0,triangle,.627,1.564);
  emblem(b,gold,0,2.62,0,circle,.569,.199);
  emblem(l,light,0,2.62,0,circle,.506,.216);
  emblem(l,0xffab21,0,2.62,0,circle,.431,.228);
  emblem(l,white,0,2.624,0,star,.342,.246);
}

function metro(b,l) {
  base(b,l,teal);
  const pine=0x097a76;
  slab(b,navy,0,.587,-.631,1.476,.852,.325);
  for(let i=0;i<7;i++){
    const y=.226+.082*i,z=.636-.19*i;
    slab(b,blue,0,y,z,1.136,.129,.209);
    slab(l,i%2?mint:ivory,0,y+.066,z+.079,1.116,.01,.039);
  }
  for(const s of signs) {
    slab(b,pine,s*.703,.567,0,.244,.802,1.67,.076);
    slab(b,teal,s*.703,.964,0,.269,.092,1.684,.043);
    for(const z of [-.612,.652]) {
      post(b,pine,s*.701,1.44,z,.064,.968,.051);
      post(b,gold,s*.701,1.815,z,.05,.141,.117);
      post(b,gold,s*.701,1.059,z,.103,.117,.066);
    }
  }
  for(let i=-2;i<=2;i++) {
    const rate=.281*i;
    const x=1.278*Math.sin(rate),y=.722+1.278*Math.cos(rate);
    slab(b,i%2?teal:glass,x,y,0,.376,.117,1.682).rotation.z=-rate;
    for(const s of signs) slab(b,gold,x,y,s*.822,.384,.159,.069).rotation.z=-rate;
  }
  for(const s of signs) {
    const frame=group(b,0,0,0,s>0?0:pi),bulbs=group(l,0,0,0,s>0?0:pi);
    emblem(frame,gold,0,2.208,.84,circle,.497,.124);
    emblem(bulbs,0x00866c,0,2.208,.855,circle,.438,.116);
    const letter=[[-1,-.87],[-1,.86],[-.55,.86],[0,.133],[.55,.86],[1,.86],[1,-.87],[.56,-.87],
      [.56,.171],[0,-.553],[-.56,.171],[-.56,-.87]];
    emblem(bulbs,white,0,2.208,.924,letter,.313,.027);
  }
}

function bus(b,l) {
  const orange=0xff8027;
  base(b,l,orange);
  slab(b,blue,0,.924,-.677,1.626,1.567,.134,.06);
  for(let i=-1;i<=1;i++) {
    slab(b,glass,i*.503,1.006,-.595,.452,1.316,.043);
    pane(l,mint,i*.503,1.493,-.567,.418,.048);
  }
  for(const x of [-.753,.753]){
    post(b,orange,x,.938,.322,.055,1.582);
    slab(b,orange,x,.941,-.21,.08,1.576,.098);
    slab(b,glass,x,1.152,-.397,.046,.804,.481);
  }
  for(const x of [-.377,.377]) slab(b,navy,x,.302,-.282,.073,.363,.27);
  slab(b,ivory,0,.513,-.269,1.271,.118,.425,.056);
  slab(b,orange,0,.699,-.447,1.271,.335,.11,.044);
  slab(b,orange,0,1.692,-.079,1.896,.237,1.532,.103);
  slab(l,light,0,1.624,-.079,1.918,.068,1.494,.031);
  slab(b,navy,-.002,1.894,-.072,.095,.321,.145);
  slab(b,orange,0,2.312,-.062,1.014,.877,.225,.109);
  for(const s of signs) {
    const a=group(b,0,0,0,s<0?pi:0),g=group(l,0,0,0,s<0?pi:0);
    const z=.129-s*.062;
    pane(g,white,0,2.33,z,.645,.553);
    pane(a,navy,0,2.397,z+.01,.542,.223);
    for(const dx of [-1,1]) {
      pane(a,navy,dx*.201,2.032,z+.014,.106,.082);
      pane(g,amber,dx*.205,2.167,z+.018,.111,.088);
    }
  }
  slab(b,navy,-.619,.842,.59,.052,1.341,.093);
  slab(b,orange,-.619,1.294,.59,.419,.626,.102,.047);
  pane(l,white,-.619,1.297,.644,.342,.549);
  for(let i=0;i<4;i++) pane(b,i===0?red:blue,-.62,1.467-.113*i,.65,.251,.046);
}

function airport(b,l) {
  const azure=0x327cec;
  base(b,l,azure);
  slab(b,ivory,0,.703,.063,1.698,1.123,1.365,.111);
  slab(b,azure,0,1.296,.06,1.887,.173,1.557,.079);
  slab(b,ivory,0,1.393,.063,1.722,.064,1.341);
  sides(group(b,0,0,.063),group(l,0,0,.063),(a,g,k)=>{
    row(a,g,0,.77,k%2?.855:.689,k%2?1.132:1.485,.671,k%2?4:5,mint);
  });
  doors(b,l,0,.521,.793,.716,.71);
  post(b,blue,.329,1.832,-.25,.247,.826,.174,12);
  post(b,ivory,.329,2.22,-.25,.207,.284,.543,12);
  post(b,navy,.329,2.389,-.25,.578,.117,.561,12);
  post(l,mint,.329,2.58,-.25,.448,.312,.533,12);
  for(let i=0;i<12;i++){
    const q=group(b,.329,0,-.25,i*tau/12);
    slab(q,navy,0,2.584,.472,.045,.321,.078).rotation.x=.215;
  }
  post(b,azure,.329,2.79,-.25,.621,.165,.457,12);
  post(b,ivory,.329,2.891,-.25,.38,.057,.31,12);
  beacon(b,l,.329,2.917,-.25,0xff414f);
  const jet=[[0,1.106],[.12,.907],[.139,.352],[.953,-.135],[.952,-.342],[.128,-.155],[.1,-.687],
    [.383,-.878],[.372,-1],[0,-.937],[-.372,-1],[-.383,-.878],[-.1,-.687],[-.128,-.155],[-.952,-.342],
    [-.953,-.135],[-.139,.352],[-.12,.907]];
  emblem(b,azure,-.233,1.959,.597,circle,.603,.13);
  emblem(l,white,-.233,1.959,.597,jet,.47,.164).rotation.z=-.659;
}

const facilities={hospital,police,shop,bank,metro,bus,airport};
export function facility(type) {
  return build(type,facilities[type]);
}

// Property tiers have different skylines, from a timber gable to a stepped spire.
function cabin(b,l,c) {
  slab(b,cream,0,.422,0,1.162,.665,1.027);
  const gable=[[-1,0],[0,.681],[1,0]];
  emblem(b,ivory,0,.742,0,gable,.581,1.028);
  for(const s of signs) {
    const roof=slab(b,c,s*.342,.975,0,.904,.15,1.343);
    roof.rotation.z=-s*.585;
    for(const z of [-.671,.671]) {
      slab(l,c,s*.342,.98,z,.905,.073,.015).rotation.z=-s*.585;
    }
    const a=group(b,0,0,0,s*pi/2),g=group(l,0,0,0,s*pi/2);
    row(a,g,0,.488,.585,.715,.311,2);
    row(b,l,s*.395,.471,.521,.223,.272,1);
  }
  row(group(b,0,0,0,pi),group(l,0,0,0,pi),0,.472,.522,.858,.306,3);
  doors(b,l,0,.364,.526,.364,.533);
  slab(b,c,0,.645,.601,.487,.091,.232);
  slab(b,bronze,.36,1.067,-.379,.14,.365,.213);
  slab(b,cream,.36,1.244,-.379,.207,.061,.248);
  return 1.272;
}

function villa(b,l,c) {
  slab(b,ivory,0,.662,-.059,1.233,1.17,1.064);
  slab(b,c,0,.706,-.059,1.363,.095,1.188);
  sides(group(b,0,0,-.059),group(l,0,0,-.059),(a,g,k)=>{
    const z=k%2?.621:.539, w=k%2?.888:1.043;
    row(a,g,0,1.001,z,w,.329,3);
    if(k) row(a,g,0,.386,z,w,.33,3);
  });
  doors(b,l,0,.391,.478,.515,.531);
  for(const s of signs) {
    post(b,cream,s*.517,.39,.598,.049,.596);
    slab(b,cream,s*.517,.807,.636,.067,.218,.103);
  }
  slab(b,cream,0,.703,.593,1.189,.083,.272);
  slab(b,c,0,.916,.704,1.166,.057,.048);
  slab(b,c,0,1.274,-.059,1.433,.106,1.299);
  post(b,c,0,1.488,-.059,.974,.369,.477,4).rotation.y=pi/4;
  slab(l,c,0,1.302,-.059,1.438,.033,1.305);
  slab(b,ivory,0,1.688,-.059,.709,.065,.698);
  return 1.714;
}

function apartment(b,l,c) {
  slab(b,c,0,.967,0,1.222,1.751,1.184,.074);
  for(let i=0;i<4;i++){
    const y=.347+i*.415;
    sides(b,l,(a,g,k)=>{
      if(i===0&&!k) {
        doors(a,g,0,.336,.619,.478,.455);
        for(const s of signs) row(a,g,s*.419,.363,.618,.208,.266,1);
      } else row(a,g,0,y,k%2?.618:.597,1.036,.263,3,i===2?mint:light);
    });
    slab(b,ivory,0,y+.196,0,1.351,.066,1.305);
  }
  slab(b,c,0,1.881,0,1.495,.124,1.424,.047);
  slab(l,c,0,1.922,0,1.473,.034,1.432);
  slab(b,ivory,0,1.963,0,1.32,.056,1.23);
  slab(b,c,0,2.051,0,.849,.161,.682);
  return 2.123;
}

function mall(b,l,c) {
  slab(b,c,0,.931,0,1.324,1.684,1.315,.119);
  for(let i=0;i<3;i++){
    const y=.417+i*.531;
    sides(b,l,(a,g,k)=>{
      row(a,g,0,y,.667,1.145,.418,4,i===1?mint:light);
      if(!k && !i) doors(a,g,0,.377,.693,.481,.53);
    });
    slab(b,ivory,0,y+.234,0,1.478,.112,1.434,.051);
    slab(l,c,0,y+.239,0,1.483,.038,1.438);
  }
  slab(b,c,0,1.901,0,1.511,.269,1.456,.106);
  slab(b,cream,0,2.048,0,1.338,.091,1.314);
  post(b,glass,0,2.169,0,.61,.172,.493,12);
  post(b,c,0,2.299,0,.5,.135,.302,12);
  for(const s of signs) {
    emblem(b,c,0,2.267,s*.588,circle,.389,.148);
    emblem(l,white,0,2.267,s*.588,star,.276,.171);
  }
  return 2.362;
}

function skyscraper(b,l,c) {
  for(let i=0;i<3;i++) {
    const w=1.297-i*.212, base=.117+i*.793;
    slab(b,navy,0,base+.398,0,w,.807,w,.062);
    sides(b,l,(a,g,k)=>{
      const z=w/2+.006;
      for(let j=0;j<3;j++) {
        const y=base+.167+.215*j;
        row(a,g,0,y,z,w-.226,.14,5,(i+j+k)%3?mint:light);
      }
      for(const s of signs) {
        slab(a,c,s*(w/2-.101),base+.388,z,.153,.795,.091);
        pane(g,c,s*(w/2-.101),base+.388,z+.051,.055,.744);
      }
    });
    slab(b,c,0,base+.765,0,w+.117,.139,w+.117);
    slab(l,c,0,base+.763,0,w+.123,.034,w+.123);
  }
  doors(b,l,0,.372,.669,.487,.505);
  slab(b,ivory,0,2.585,0,.824,.101,.821);
  post(b,c,0,2.772,0,.564,.334,.287,4).rotation.y=pi/4;
  post(b,cream,0,2.96,0,.266,.073,.24,8);
  return 2.982;
}

function crown(b,l,y) {
  post(b,bronze,0,y+.046,0,.316,.103,.339,12);
  post(l,amber,0,y+.114,0,.352,.076,.359,12);
  for(let i=0;i<6;i++) {
    const a=group(b,0,y,0,i*tau/6),g=group(l,0,y,0,i*tau/6);
    const point=[[-.185,.106],[-.192,.247],[-.134,.181],[0,.401],[.134,.181],[.192,.247],[.185,.106]];
    emblem(a,gold,0,0,.286,point,1,.096);
    orb(g,light,0,.407,.286,.051);
    emblem(g,i%2?mint:0xff3462,0,.185,.345,[[0,1],[-.699,0],[0,-1],[.699,0]],.073,.023);
  }
}

const estates=[null,cabin,villa,apartment,mall,skyscraper];
export function estate(level,color,landmark=false,mortgaged=false) {
  const paint=new T.Color(color).getHex();
  return build([level,paint,landmark,mortgaged].join(':'),(b,l)=>{
    slab(b,navy,0,.046,0,1.523,.092,1.47,.045);
    slab(l,paint,0,.111,0,1.514,.038,1.467);
    const height=estates[level](b,l,paint);
    if(landmark) crown(b,l,height);
    else if(level===5){
      post(b,ivory,0,height+.185,0,.052,.391,.024);
      orb(l,paint,0,height+.393,0,.065);
    }
  },mortgaged);
}
