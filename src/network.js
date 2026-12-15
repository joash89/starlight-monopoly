// A linked grid, not a loop. The outer promenade keeps IDs 0–59 in clockwise order.
const districts = [
  ['滨海','#12bdbd','贝壳滩 椰子湾 珊瑚礁 灯塔街'],['花园','#f6698b','玫瑰巷 花田 蜜桃园 香榭路'],
  ['云端','#5487f4','飞行馆 蓝天路 云海阁 观星台'],['乐园','#fa9e19','气球镇 水乐园 彩虹桥 摩天轮'],
  ['艺术','#a078ea','歌剧院 画廊街 陶艺坊 星剧场'],['远帆','#0ca3d8','船坞 风帆街 海鸥港 海洋馆'],
  ['林间','#4cbf72','绿荫街 竹林 雨林谷 风车丘'],['金湾','#db9330','金沙湾 丽景园 湖心岛 月牙湾'],
  ['学园','#9374df','萤火村 学院街 图书馆 文具巷'],['甜点','#e66189','蜜糖路 松饼屋 布丁巷 冰淇淋街'],
  ['商业','#339ae6','蓝宝石 百货街 新天地 星光城'],['金融','#d8a436','金钟楼 璀璨塔 水晶宫 银星街'],
  ['温泉','#18b695','温泉街 雾山阁 白桦林 云松路'],['文创','#f57c48','彩绘巷 琉璃街 音乐厅 电影城'],
  ['住宅','#7cb536','梧桐里 橡树湾 红枫路 月桂巷'],['星耀','#795add','星河苑 明珠台 云顶阁 银河城'],
];
const facilities = {
  '3':['shop','海湾道具屋'], '8':['hospital','花园医院'], '13':['airport','北湾机场'],
  '17':['metro','乐园地铁站'], '22':['bank','星光银行'], '28':['police','东港警局'],
  '32':['bus','码头巴士站'], '37':['shop','森林道具屋'], '43':['hospital','金湾医院'],
  '48':['airport','南山机场'], '52':['bank','学院银行'], '57':['metro','海岸地铁站'],
  '66':['police','中央警局'], '76':['metro','中央地铁站'], '94':['shop','温泉道具屋'], '106':['bus','剧院巴士站'],
};
const signs={chance:'机会',festival:'星光节',park:'城市公园',gift:'礼物站',start:'起点'};
const spaces=[];
function push(x,z,dx,dz,lot=true) {
  spaces.push({id:spaces.length,x,z,dx:lot?dx:0,dz:lot?dz:0,links:[]});
}
for(let i=0;i<15;i++)push(i,0,0,-1,i%5!==0);
for(let i=0;i<15;i++)push(15,i,1,0,i%5!==0);
for(let i=0;i<15;i++)push(15-i,15,0,1,i%5!==0);
for(let i=0;i<15;i++)push(0,15-i,-1,0,i%5!==0);
// The perpendicular streets share their four crossings. Reserve an open
// plaza beside the first intersection for the fountain and waiting pawns.
for(const z of [5,10])for(let x=1;x<15;x++)
  push(x,z,0,1,z===5 ? [1,2,3].includes(x%5) : [2,3,4].includes(x%5));
for(const x of [5,10])for(let z=1;z<15;z++)if(z%5)
  push(x,z,z===6?-1:1,0,[2,3].includes(z%5)||z===6);

let plots=0,bonus=0;
const gifts=['chance','gift','chance','park','chance','festival','gift','chance'];
for(const t of spaces) {
  if(facilities[t.id]) {
    [t.type,t.name]=facilities[t.id];
  } else if(t.dx||t.dz) {
    const k=Math.floor(plots/4);
    const [district,color,names]=districts[k];
    Object.assign(t,{district,color,type:'property',name:names.split(' ')[plots%4],price:400+50*((k*3+plots%4)%10)});
    plots++;
  } else {
    t.type=t.id===0?'start':gifts[bonus++%gifts.length];
    t.name=signs[t.type];
  }
  t.links=spaces.filter(b=>Math.abs(t.x-b.x)+Math.abs(t.z-b.z)===1).map(b=>b.id);
}
const names={hospital:'医院',shop:'道具屋',bus:'巴士站',metro:'地铁站',bank:'银行',airport:'机场',police:'警局'};
function themedBoard(regions,suffixes,offset){
  const board=spaces.map(t=>({...t}));
  let lot=0;
  for(const t of board)if(t.price){
    t.district=regions[Math.floor(lot/4)];
    t.name=t.district+suffixes[lot++%4];
  }
  for(const group of [board.filter(t=>(t.dx||t.dz)&&!t.price),board.filter(t=>t.id&&!t.dx&&!t.dz)]){
    group.forEach((t,i)=>{
      t.type=spaces[group[(i+offset)%group.length].id].type;
      t.name=names[t.type]?regions[i]+names[t.type]:signs[t.type];
    });
  }
  return board;
}
const lagoon=themedBoard('椰林湾 海星滩 珍珠港 蓝鲸湾 灯塔岬 珊瑚礁 海螺湾 白沙岛 月牙港 薄荷湾 飞鱼岛 夕阳湾 海豚岬 风帆岛 贝壳湾 星砂岛'.split(' '),['码头','小径','集市','别院'],3);
const sky=themedBoard('晨曦 彩虹 逐风 星羽 晴空 云鲸 流霞 月桂 飞絮 天琴 极光 雾隐 银穹 风铃 月影 星河'.split(' '),['云街','花园','天台','宫殿'],7);
// The active scene, route planner and rule engine share a single board.
export let METRO=spaces;
export function selectBoard(theme){METRO=theme==='sky'?sky:theme==='lagoon'?lagoon:spaces;}
