(()=>{
"use strict";
const files=window.MOYU_MEDIA;delete window.MOYU_MEDIA;
'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const pics={},root=document.documentElement;
// CSS uses small in-memory URLs so opening a menu never reparses megabytes of base64.
function prepareImage(k){
 const uri=files[k];
 let url=uri;
 try{
   const binary=atob(uri.slice(uri.indexOf(',')+1)),bytes=new Uint8Array(binary.length);
   for(let j=0;j<bytes.length;j++)bytes[j]=binary.charCodeAt(j);
   url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
 }catch{}
 root.style.setProperty('--'+k,'url("'+url+'")');
 return url
}
const lazySheets={};
for(const [k,uri] of Object.entries(files))if(uri.endsWith('.webp'))root.style.setProperty('--'+k,'url("'+uri+'")');
function needSheets(...keys){
 return Promise.all(keys.map(k=>{
   if(pics[k]?.naturalWidth)return pics[k];
   if(!lazySheets[k])lazySheets[k]=new Promise((resolve,reject)=>{
     const pic=new Image();
     pic.onload=()=>{pics[k]=pic;resolve(pic)};
     pic.onerror=()=>{delete lazySheets[k];reject(new Error('图片加载失败'))};
     pic.src=files[k]
   });
   return lazySheets[k]
 }))
}
const ready=Promise.all(Object.keys(files).filter(key=>key!=='music'&&!files[key].endsWith('.webp')).map(key=>new Promise((ok,no)=>{
 const im=new Image();pics[key]=im;im.onload=ok;im.onerror=()=>{im.onerror=no;root.style.setProperty('--'+key,'url("'+files[key]+'")');im.src=files[key]};im.src=prepareImage(key);
})));
const setText=(sel,txt)=>{const el=typeof sel==='string'?$(sel):sel;if(el&&el.textContent!==String(txt))el.textContent=txt};
const html=(sel,txt)=>{const el=typeof sel==='string'?$(sel):sel;if(el)el.innerHTML=txt};
const art=(id,cls='')=>'<i class="art '+id+' '+cls+'" aria-hidden="true"></i>';
const coin=(n=0)=>'<span class="price"><i class="coin"></i>'+money(n)+'</span>';
function btn(str,k,n='',cls='',disabled=false,h=''){return '<button class="act '+cls+'" data-act="'+k+'" data-n="'+n+'" '+(disabled?'disabled ':'')+h+'>'+str+'</button>'}
const track=(value,max=100,c='')=>'<span class="gauge '+c+'"><i style="width:'+cap(value/max*100,0,100)+'%"></i></span>';
const percent=(v,m)=>Math.min(100,Math.floor(v/m*100));
let game=null,openPage='',pageTab='',lastSlot=1,dirty=false,pendingRepaint=false;
const office=$('#office'),home=$('#home'),layer=$('#layer'),win=$('#deskapp'),gameRoot=$('#game');
let playLast=0,request=0,displayKey='',cached='',lastBackup=0,autoHint=0,clockPrev=0,noticeTimer=0;
function showToast(text,tone='ok'){
 const el=$('#toast');el.hidden=false;el.dataset.tone=tone;el.textContent=text;
 clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,2350)
}
function messageAge(timestamp){
 if(!timestamp)return '未保存';
 const t=new Date(timestamp);
 return (t.getMonth()+1)+'月'+t.getDate()+'日 '+two(t.getHours())+':'+two(t.getMinutes())+':'+two(t.getSeconds())
}
function save(where='auto',force=false){
 if(!game)return false;
 if(rehearsal){dirty=false;lastBackup=performance.now();return true}
 const ok=vault.commit(game,where,force);
 dirty=!ok;lastBackup=performance.now();
 if(where!=='auto'||ok)autoHint=performance.now()+1500;
 storageMessage();return ok
}
function storageMessage(){
 let issue=vault.issue;$('#warning').hidden=!issue;
 if(issue)setText('#warning',issue)
}
function homeUI(){
 const slot=currentSlot(vault.last()),file=slot?.current?.data;
 setText('#start span',file?'继续摸鱼':'开始生涯');
 $('#homeNew').hidden=!file;
 setText('#profileName',file?getRole(file)+' · 第 '+file.day+' 天':'存档管理');
 $('#start').disabled=false;storageMessage()
}

/* Pixel sprites used throughout the game and the result postcard. */
const ink='#142048';
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
const PALETTE={
  k:'#151e43',n:'#253568',b:'#4678bc',c:'#56ccfa',l:'#b6f6ff',w:'#fffdf0',x:'#fff',
  p:'#ff88a4',r:'#ff4949',d:'#be2c4b',g:'#36e5a9',t:'#148d95',o:'#ff9625',a:'#e06520',
  y:'#ffdb35',i:'#fff580',m:'#8e9fc3',e:'#edc183',u:'#ffcf8a',z:'#694379',f:'#287fbc'
};
const patterns={
 fish:[
 '.......kkkkk......',
 '......kyyyook.....',
 '.....kkkkyokkk....',
 '.kk.kkyyyyyiwwk...',
 '.kykoyyyiywiwwkk..',
 '.kiyyoooyywwkwkk..',
 '..kyyoyooywwwwyk..',
 '.kykoyyoyywwwwk...',
 '.kk.kkyooyyyok....',
 '.....kookkkkk.....',
 '....kkkk..........'],
 cup:[
 '...kkkkkkkkkk...',
 '...kiyyyyyyok...',
 '.kkkiwwyyyookkk.',
 'koykiwyyyyyokyok',
 'kyokiyyiyyyokoyk',
 'ko kkyyyyyokk ok',
 '.kokkyyyyyokkak.',
 '..kkkoyyyokkkk..',
 '....kkoyyokk....',
 '.....kkkkkk.....',
 '.......kyk......',
 '......kyok......',
 '.....koyyok.....',
 '...kkkkkkkkkk...',
 '...knbooooank...',
 '...kkkkkkkkkk...'],
 heart:[
 '..kkkk..kkkk..',
 '.kppprkkrpppk.',
 'kpwwprrrrppprk',
 'krwprrrrrrrrdk',
 'krrrrrrrrrrrdk',
 'krrrrrrrrrrrdk',
 '.krrrrrrrrrdk.',
 '..krrrrrrrdk..',
 '...krrrrrdk...',
 '....krrrdk....',
 '.....krdk.....',
 '......kk......'],
 book:[
 '.................',
 '..kkkkk...kkkkk..',
 '.kwxxwwk.kwwxxwk.',
 'kklwwwwwkwwwwwlkk',
 'kblkknwwkwwnkklbk',
 'kblwwwwwkwwwwwlbk',
 'kblknnwwkwwnnklbk',
 'kblwwwwwkwwwwwlbk',
 'kblnnnwwkwwnnnlbk',
 'kblwwwwwkwwwwwlbk',
 'kbkkkkwwkwwkkkkbk',
 'kbccbbkkkbbccbbbk',
 'kkkkkkbbbbbkkkkkk',
 '......kkkkk......'],
 play:[
 'kk..........',
 'kykk........',
 'kyyykk......',
 'kyyyyykk....',
 'kyyyyyyykk..',
 'kyyyyyyyyykk',
 'kyyyyyyyyykk',
 'kyyyyyyykk..',
 'kyyyyykk....',
 'kyyykk......',
 'kykk........',
 'kk..........'],
 clock:[
 '....kkkkkkkk....',
 '..kkccllllcckk..',
 '.kccwwwwwwwwcck.',
 '.kcwwwwkwwwwwck.',
 'kcwwwwwkwwwwwwck',
 'klwwwwwkwwwwwwck',
 'klwwwwwkwwwwwwck',
 'klwwwwwkkkkkwwck',
 'klwwwwwwwwwwwwck',
 'kcwwwwwwwwwwwwbk',
 'kbwwwwwwwwwwwwbk',
 '.kbwwwwwwwwwwbk.',
 '.kkbbwwwwwwbbkk.',
 '..kkbbbbbbbbkk..',
 '....kkkkkkkk....'],
 sound:[
 '.......kk.......',
 '......kkk...k...',
 '.....kkkk....kk.',
 '....kkkkk.kk..k.',
 'kkkkkkkkk..kk..k',
 'kkkkkkkkk...k..k',
 'kkkkkkkkk...k..k',
 'kkkkkkkkk...k..k',
 'kkkkkkkkk..kk..k',
 '....kkkkk.kk..k.',
 '.....kkkk....kk.',
 '......kkk...k...',
 '.......kk.......'],
 mute:[
 '.......kk.......',
 '......kkk.......',
 '.....kkkk.......',
 '....kkkkk.k....k',
 'kkkkkkkkk.kk..kk',
 'kkkkkkkkk..kkkk.',
 'kkkkkkkkk...kk..',
 'kkkkkkkkk..kkkk.',
 'kkkkkkkkk.kk..kk',
 '....kkkkk.k....k',
 '.....kkkk.......',
 '......kkk.......',
 '.......kk.......'],
 pause:['kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk','kkkk..kkkk'],
 star:['....k....','...kyk...','...kyk...','.kkiyokk.','kyiwwyyok','.kkwyokk.','...kyk...','...kok...','....k....'],
 blink:['...w...','...w...','..www..','wwwwwww','..www..','...w...','...w...'],
 alert:['.....kk.....','....kyyk....','....kyyk....','...kyyyyk...','...kykkyk...','..kyykkyyk..','..kyykkyyk..','.kyyyyyyyyk.','.kyyykkyyyk.','kyyyyyyyyyyk','kooooooooook','kkkkkkkkkkkk'],
 check:['..........kk..','.........kgkk.','........kgggkk','.......kgggtkk','.kk...kgggtkk.','kggk.kgggtkk..','kgggkgggtkk...','.ktggggtkk....','..ktggtkk.....','...kttkk......','....kkk.......'],
 x:['kk......kk','kkk....kkk','.kkk..kkk.','..kkkkkk..','...kkkk...','...kkkk...','..kkkkkk..','.kkk..kkk.','kkk....kkk','kk......kk'],
 file:['kkkkkkkkkk...','kxwwwwwwkkk..','kwwwwwwwkwkk.','kwwwwwwwkkkkk','kwwwwwwwwwwwk','kwbbbbbbbbwwk','kwwwwwwwwwwwk','kwbbbbbbwwwwk','kwwwwwwwwwwwk','kwbbbbbbbbwwk','kwwwwwwwwwwwk','kwwwwwwwwwwwk','klllllllllllk','kkkkkkkkkkkkk'],
 gamepad:['...kkkkk....kkkkk...','..kllccckkkkcccllk..','.klcccccccccccccclk.','.kcccbbccccccrrccck.','klccckkccccccrrcccck','klckkkkkkcccccccyyck','kcccckkccnnccccc yyck','kbbccbbccnncccccccbk','kbcccckkkkkkkkccccbk','kbcckk........kkccbk','.kkk............kkk.'],
 sun:['......yy......','...y..yy..y...','....y....y....','.y...kkkk...y.','..y.kiyyyk.y..','...kiyyyyyk...','yy.kyyyyyyk.yy','yy.kyyyyyok.yy','...kyyyyook...','..y.kooook.y..','.y...kkkk...y.','....y....y....','...y..yy..y...','......yy......'],
 moon:['.....kkkk....','...kkwwk.....','..kiwwk......','.kiwwk.......','.kiwwk.......','kiywwk.......','kiyywwk.....k','koyyywwkkkkwk','.koyyyywwwyok','.kooyyyyyyok.','..kkooyyyok..','....kkkkkk...'],
 pin:['..kkkkkk..','.kllllllk.','.kcccccck.','.kbccccbk.','..kbbbbk..','..kbccbk..','.kbbbbbbk.','kkkkkkkkkk','....kk....','....kk....','....kk....','....k.....'],
 bolt:['......kkkk.','.....kiyyk.','....kiyyk..','...kiyyk...','..kiyykkkkk','.kiyyyyyyok','koyyyyyyok.','kkkkkyyok..','...kyyok...','..kyyok....','..kyok.....','.kok.......','.kk........']
};
function sprite(name,colors={}){
 let pat=patterns[name],c=surface(Math.max(...pat.map(r=>r.length)),pat.length),g=c.getContext('2d');
 for(let y=0;y<pat.length;y++)for(let x=0;x<pat[y].length;x++){
   const key=pat[y][x],color=colors[key]||PALETTE[key];if(!color)continue;
   g.fillStyle=color;g.fillRect(x,y,1,1);
 }
 return c
}
const sprites=Object.fromEntries(Object.keys(patterns).map(n=>[n,sprite(n)]));
sprites.play=sprite('play',{y:'#182346'});
sprites.empty=sprite('heart',{p:'#7794b4',w:'#a9c1da',r:'#60789c',d:'#364574'});
function icon(el,name){let a=sprites[name];if(!a||!el||el._spriteName===name)return;el._spriteName=name;el.width=a.width;el.height=a.height;el.getContext('2d').drawImage(a,0,0)}

function instituteLogo(){
 const W=184,H=49,c=surface(W*3,H*3),g=c.getContext('2d');g.scale(3,3);
 let x0=0,y0=0,col=0;const data=new Int8Array(W*H);
 function at(x,y,t){x0=x;y0=y;col=t}
 function b(x,y,w,h){
   for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)data[(v+y0)*W+u+x0]=col
 }
 function l(x,y,u,v,w,h){let n=Math.max(Math.abs(y-v),Math.abs(x-u));for(let i=0;i<=n;i++)b(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,h)}
 at(6,6,1); // 摸
 b(3,0,5,31);b(0,6,10,4);l(0,18,7,15,3,4);b(0,27,7,5);
 b(11,2,21,4);b(14,0,4,8);b(25,0,4,8);
 b(12,9,19,3);b(12,11,4,8);b(27,11,4,8);b(12,14,19,2);b(12,18,19,3);
 b(11,23,21,3);b(19,20,5,6);l(19,25,11,29,5,3);l(20,25,27,29,5,3);
 at(42,5,1); // 鱼
 l(8,0,1,7,6,3);b(8,2,18,4);l(20,5,16,9,5,3);
 b(3,10,26,4);b(3,12,5,13);b(24,12,5,13);b(14,11,5,14);b(3,16,26,3);b(3,21,26,4);b(0,28,32,4);
 at(78,7,2); // 研
 b(0,1,13,4);l(5,4,0,15,4,4);b(2,13,4,17);b(5,12,8,4);b(9,15,4,13);b(4,25,9,4);
 b(14,1,18,4);b(14,13,18,4);b(17,4,4,17);l(17,21,14,29,4,3);b(25,3,5,29);
 at(114,5,2); // 究
 b(13,0,6,4);b(1,4,30,4);b(1,6,5,6);b(26,6,5,6);l(10,9,3,14,5,3);l(18,9,25,14,5,3);
 b(3,18,22,4);b(12,14,5,7);l(11,21,2,29,6,3);b(21,20,5,11);b(22,28,10,4);b(28,25,4,6);
 at(149,6,2); // 所
 l(2,3,11,0,4,4);b(2,5,4,17);l(2,21,0,29,4,3);b(4,9,11,4);b(11,12,4,9);b(5,18,10,4);
 l(17,3,27,0,5,4);b(17,5,4,17);l(17,21,14,29,5,3);b(20,12,12,4);b(25,14,5,18);
 const each=cb=>{for(let i=0;i<data.length;i++)if(data[i])cb(i%W,Math.floor(i/W),data[i],i)};
 const rim=(d,r,k)=>{g.fillStyle=k;each((x,y)=>g.fillRect(x-r,y-r+d,1+2*r,1+2*r))};
 rim(4.7,2.3,'#1e69ab');rim(3.5,2.4,'#111630');rim(1.6,2.4,'#111630');rim(0,2.4,'#111630');
 rim(2.4,1.15,'#394674');rim(0,1.7,'#162049');
 const palette=[null,['#fffffc','#fffadf','#ffe8b3','#ffbb75','#f5955a'],['#fffcc2','#ffe54a','#ffcc2b','#ff9c21','#f77219']];
 each((x,y,t)=>{g.fillStyle=palette[t][4];g.fillRect(x,y+1.25,1,1.5)});
 each((x,y,t,i)=>{
   let p=palette[t];g.fillStyle=p[!data[i+W]?3:y>24?2:1];g.fillRect(x,y,1,1);
   if(!data[i-W]){g.fillStyle=p[0];g.fillRect(x,y,1,1)}
   if(!data[i-1]){g.fillStyle=p[0];g.fillRect(x,y,.44,1)}
   if(!data[i+1]){g.fillStyle=p[3];g.fillRect(x+.68,y,.35,1)}
 });
 return c
}
const titleArt=instituteLogo();
function paint(el,img){el.width=img.width;el.height=img.height;el.getContext('2d').drawImage(img,0,0)}
function extract(source,k,n){
 const c=surface(Math.floor(source.naturalWidth/n),Math.floor(source.naturalHeight/n)),g=c.getContext('2d');
 g.drawImage(source,k%n*c.width,Math.floor(k/n)*c.height,c.width,c.height,0,0,c.width,c.height);
 return c
}
function fillArt(){
 // The remaining icons use CSS sprite cells, so avoid holding 60 spare canvases.
 for(let [prefix,key,n,ids] of [['a','icons',4,[4]],['f','fishes',4,[12,15]],['l','lunch',4,[14]],['prof','teachers',2,[0,1,2,3]]]){
  for(let i of ids)sprites[prefix+i]=extract(pics[key],i,n);
 }
 paint($('#logo'),titleArt);paint($('#hero'),sprites.prof3);
 all('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
 const fav=surface(36,36),fg=fav.getContext('2d');fg.imageSmoothingEnabled=false;fg.drawImage(sprites.fish,0,6,36,22);
 $('link[rel=icon]').href=fav.toDataURL();
 for(let i=0;i<23;i++){
   const e=document.createElement('i');
   e.style.cssText='left:'+((i*23+2)%93)+'%;top:'+((i*17+39)%78+13)+'%;animation-delay:-'+(i*8.78%8)+'s;animation-duration:'+(5+i%4)+'s';
   $('.motes').append(e)
 }
}

/* 摸鱼研究所 · 所有数值以游戏内活动计时。1 秒 = 4 游戏分钟。 */
const HOUR=15, MAX=270, TARGET=180, SAVE_VERSION=2;
const APPS=['论文工坊','跑数据','湖畔钓鱼','橘猫快跑','合成奶茶','实验室群','拼单外卖','喵股行情','电子宠物','午睡舱','电子木鱼','猫片放映'];
const DESK=-1, RESEARCH=0;
const ROLES=[
 ['研一新生',0,0,'第一次独立摸鱼，试试钓鱼和合成奶茶。'],
 ['研二老手',1500,3,'开放后山水库、宠物远行和出租小屋。'],
 ['研三高手',4750,10,'城郊溪流开放，可招募第一位同门。'],
 ['博士生',8100,20,'课题合作、江边码头和运算中心开放。'],
 ['博士后',12900,36,'解锁海滨度假村、独立基金和私人办公室。'],
 ['青年导师',17800,52,'带学生、组团队，解锁反向查岗。'],
 ['教授',22600,70,'开放海洋研究基地，解锁第四位同门。'],
 ['院士',27500,100,'可建设校级研究院。三线达成，独立建所、带学生、访学和办开放日。']
];

const TASKS=[
 ['钓上 2 条鱼','fish',2],['整理 1 段论文','edit',1],['完成 3 次合成','mix',3],
 ['跑过 150 米','meters',150],['在群里回 2 条消息','chat',2],['跑完 1 组数据','data',1],
 ['完成 1 份拼单','food',1],['敲木鱼 15 次','tap',15],['午睡 20 分钟','sleep',5],
 ['给猫片点 3 次赞','like',3],['成功躲过 2 次查岗','evade',2],['完成 1 笔模拟交易','trade',1],
 ['和小猫互动 3 次','pet',3],['收获 1 次远行礼物','gift',1],['完成 1 场巡查','inspect',1],
 ['打 1 局跑酷','laps',1],['摸鱼 6 小时','slack',90],['累计科研半小时','work',7.5]
];
// [key, name, price, stage, daily income, sprite, description, group]
const SHOP=[
 ['bowl','桌面鱼缸',100,0,12,'g0','展示鱼获，每天赚观赏费。升级可养多条鱼。',0],
 ['plant','窗台绿萝',120,0,0,'g9','每天可以浇水一次，恢复 15 点精力。',0],
 ['coffee','咖啡机',200,0,24,'g1','每天一杯免费咖啡，额外延长 0.5 秒预警。',0],
 ['mouse','静音鼠标',220,0,0,'g2','摸鱼引起的怀疑减少一半。',0],
 ['filter','防窥膜',300,0,0,'g4','每天抵挡一次查岗，不扣心。',0],
 ['mirror','桌面后视镜',360,0,0,'g3','预警多 0.7 秒，背后查岗也能看见。',0],
 ['headset','降噪耳机',420,0,0,'g10','可切换沉浸模式。隐藏预警声，小游戏收益加 25%。',0],
 ['pet','小猫窝',500,0,10,'a8','领养一只三花猫，陪玩、喂食、解锁远行。',0],
 ['page','自动翻页器',600,0,0,'g5','自动消减怀疑，每天积累额外科研进度。',0],
 ['chair','云朵电竞椅',800,0,0,'g6','工作时精力消耗降低 40%，单次午睡恢复更多精力。',0],
 ['fridge','迷你冰箱',880,0,42,'g11','外卖每日加一次，工位多一份小卖部收入。',0],
 ['dual','双显示器',1200,0,0,'g7','娱乐时副屏也积累科研进度。',0],
 ['pc','高性能主机',1800,0,0,'g8','主动科研效率提高 50%，跑数据加快。',0],
 ['rod','星光鱼竿',1800,1,0,'a2','收竿区域变宽，所有钓场稀有鱼概率提高。',0],
 ['home','温馨出租屋',3800,1,125,'g12','经营空房，解锁湖畔壁纸。',1],
 ['bike','通勤小跑车',7200,1,110,'g13','每天获得出行补贴，跑酷多一次容错。',1],
 ['studio','私人游戏房',16800,2,330,'a3','开放黄昏壁纸。娱乐奖励上限提高 100 币。',1],
 ['cluster','运算中心',42000,3,600,'g8','计算服务带来收入，产出额外科研进度。',1],
 ['office','独立办公室',65000,4,980,'g14','延长巡查间隔，开放独立课题。',1],
 ['villa','海景别墅',126000,4,1550,'g12','经营海边民宿，准备一笔长期收入。',1],
 ['lab','接管实验室',10000,5,1050,'g14','启用共享实验室并招生。在研究所地图逐级扩建。',1],
 ['base','联合研究基地',180000,6,2850,'g15','含缺少的前两级扩建。开启联合课题、第四同门。',1],
 ['dome','校级研究院',300000,7,4900,'g15','接下校内合作课题，和学生筹办开放日。',1],
 ['cup','冰美式',10,0,0,'g1','今天预警延长 0.5 秒，恢复精力 20。每日限一杯。',2],
 ['trip','导师出差券',80,0,0,'a14','在工位使用，未来 2 游戏小时免查岗。每日限一张。',2],
 ['foodbag','猫咪小鱼干',15,0,0,'a2','立即获得 5 份宠物口粮。',2]
];
const GOODS=Object.fromEntries(SHOP.map(row=>[row[0],row]));
const CREW=[
 ['小林','图表整理',2,1800,0,'协助整理文稿，每天稳定增加科研进度。'],
 ['阿柚','协作助理',3,6000,0,'每天一次同门掩护，增加科研进度。'],
 ['米粒','数据分析',5,16000,0,'每天帮忙完成分析，增加被动收入。'],
 ['大橘','联合课题',6,36000,0,'管理合作组，增加被动收入并加快科研。']
];
const FISH=['柑橘金鱼','蓝背银鱼','薄荷青鲤','小丑鱼','胖刺河豚','锦鲤','月牙蝶鱼','蜜桃乌贼','紫绸斗鱼','小灰鲨','晚霞狮子鱼','霜花鱼','喷水蓝鲸','斑点蝠鲼','翡翠龙鱼','皇冠鱼王'];
const TEAS=['黑糖珍珠','鲜牛乳','琥珀奶茶','芋泥啵啵','抹茶雪顶','蜜桃乌龙','蓝莓特调','院士限定'];
const MENUS=['豚骨拉面','烤鱼饭','章鱼小丸子','草莓冰沙','三色便当','鸡腿套餐','黑椒意面','椰子奶冻','咖喱饭','麻辣烫','牛肉粉','抹茶蛋糕'];
const STOCKS=['橘子汽水','猫猫快递','柠檬云算'];
const STUDIES=[
 ['工位行为学',0,154,45,'工位午睡与科研效率的关系','咖啡因对键盘敲击速度的影响','周五下午时间膨胀的实证研究'],
 ['鱼类经济学',0,168,65,'基于脚步频率的垂钓策略','实验室锦鲤的命名与生长','咸鱼翻身的最小能耗'],
 ['自动化研究',2,188,95,'论文自动翻页的最佳间隔','基于双屏的注意力分配','猫爪输入法的长期稳定性'],
 ['跨校合作',3,208,140,'异地同门间的消息延迟','校车末班车与下班路径规划','研究者群体的协同觅食'],
 ['独立课题',4,223,230,'办公室绿萝的记忆效应','实验室咖啡消费的年际差异','纸箱大小对猫咪决策的影响'],
 ['联合研究',6,245,360,'夜间研究所的空调噪声','基于多校区样本的摸鱼经济','从工位到校门的最短路线']
];
const ACH=[
 ['开张大吉','第一个完整的摸鱼日',s=>s.stats.wins>=1,100],
 ['第一次入网','收获第一条鱼',s=>s.stats.fish>0,40],
 ['我的小天地','购入第一个工位物件',s=>gearN(s)>0,50],
 ['猫咪最爱','领养三花猫，亲密度达到 30',s=>s.pet.bond>=30,180],
 ['全程潜伏','达标且未扣过心',s=>s.stats.clean>=1,100],
 ['时间管理大师','单日得到 1000 分',s=>s.stats.best===1000,400],
 ['说切就切','累计 50 次极限切屏',s=>s.stats.close>=50,300],
 ['研一小作者','发表第一篇研究论文',s=>s.papers>0,120],
 ['摸鱼学学士','累计摸鱼 100 小时',s=>s.stats.slack>=1500,180],
 ['摸鱼学硕士','连续五个摸鱼日正常下班',s=>s.stats.streak>=5,300],
 ['摸鱼学博士','体验主桌面的 12 款软件',s=>s.seen.slice(0,12).every(Boolean),500],
 ['物种大图鉴','发现任意 16 种鱼',s=>s.catches.filter(Boolean).length>=16,2600],
 ['手摇大师','研究出院士限定奶茶',s=>s.tea.max>=7,380],
 ['屋顶飞猫','跑酷单局超过 700 米',s=>s.stats.runBest>=700,280],
 ['食堂观察员','集齐 12 种外卖',s=>s.menus.every(Boolean),600],
 ['国家杰出摸鱼青年','累计获得 10000 币',s=>s.stats.earned>=10000,500],
 ['科研圣体','做满一个工作日，摸鱼少于 1 分钟',s=>s.stats.saint>0,600],
 ['导师也想来','累计躲过 100 次查岗',s=>s.stats.evade>=100,370],
 ['金牌铲屎官','亲密度达到 300',s=>s.pet.bond>=300,1300],
 ['一稿过','完成 10 次组会',s=>s.stats.weeks>=10,2000],
 ['反客为主','通过导师查岗挑战',s=>s.stats.inspect>0,6000],
 ['研究帝国','建好校级研究院并招满团队',s=>s.own.dome&&s.team.every(Boolean),10000],
 ['满墙奖状','累计发表 100 篇论文',s=>s.papers>=100,12000],
 ['自由的猫','三条路线全部达成',s=>s.final,20000]
];
const SPECIAL=[
 ['论实验室钓鱼的时空分布',s=>s.stats.fish>=100,'收获 100 条鱼'],
 ['毫秒级窗口切换技术',s=>s.stats.close>=50,'极限切屏 50 次'],
 ['工位深度睡眠的正外部性',s=>s.stats.sleep>=750,'午睡共 50 小时'],
 ['研究生奖学金的快速消失机制',s=>s.stats.loss>=1000,'模拟市场累计亏损 1000 币'],
 ['复杂环境下导师行踪预测',s=>s.stats.evade>=100,'躲过 100 次查岗'],
 ['学术奇迹：从早读到晚',s=>s.stats.saint>0,'整天专心科研'],
 ['从一粒珍珠到八级奶茶',s=>s.tea.max===7,'合出限定奶茶'],
 ['实验室反向管理的可行性',s=>s.stats.inspect>=3,'反向查岗成功 3 次']
];
const two=n=>String(n).padStart(2,'0');
const minOf=t=>Math.floor(t*4+.00001);
const hm=n=>two(Math.floor(n/60))+':'+two(n%60);

const timeText=t=>Math.floor(minOf(t)/60)+' 时 '+two(minOf(t)%60)+' 分';
const money=n=>Math.floor(n).toLocaleString('zh-CN');
const tiny=n=>n>=1e5?(n/10000).toFixed(1)+'万':money(n);
const cap=(n,min,max)=>Math.min(max,Math.max(min,n));
const arr=(n,value=0)=>Array.from({length:n},()=>value);
const sum=a=>a.reduce((a,b)=>a+b,0);
const pick=(s,n)=>Math.floor(random(s)*n);
function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const earnedAssets=s=>SHOP.filter(([key,,,,,,,group])=>group<2&&s.own[key]);
const gearN=s=>earnedAssets(s).filter(a=>a[7]===0).length;
const teamN=s=>s.team.filter(Boolean).length;
const clubAssets=s=>sum(s.extra.mods.map((x,i)=>x*CLUB_GEAR[i][1]))+sum(s.extra.show.built.map((x,i)=>x*VENUES[i][3]));
function wealth(s){return s.cash+fieldAssets(s)+clubAssets(s)+lifestyleValue(s)+sum(earnedAssets(s).map(a=>a[2]))+sum(s.stocks.map(x=>x.qty*x.price))}
function nominalIncome(s){
 let base=sum(earnedAssets(s).map(a=>a[4]))+(s.team[2]?320:0)+(s.team[3]?880:0);
 const perk=tankIncome(s);
 return Math.round((base+perk)*(1+.04*skill(s,12))*(s.level===0?.4:s.level===1?.65:1))
}
function passive(s){
 const n=nominalIncome(s);
 return Math.round(Math.min(n,1000)+Math.min(Math.max(0,n-1000),3000)*.9+Math.max(0,n-4000)*.82)
}
function goals(s){return [wealth(s)>=1000000&&passive(s)>=500,s.level===7&&s.papers>=100,s.own.lab&&s.own.dome&&teamN(s)===4&&gearN(s)>=12&&s.xp>=32000]}
function getRole(s){return ROLES[s.level][0]}
function hasStudy(s,i){return s.level>=STUDIES[i][1]&&(i!==4||s.own.office)&&(i!==5||s.own.base)}
function stName(s){let r=STUDIES[s.study];return r[4+s.papers%3]}
function makeGrid(){return [1,0,-1,-1,0,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]}
function newRun(){return {distance:0,running:false,y:0,vy:0,hit:0,shields:0,obstacles:[],next:1.3,last:0,coins:0,phase:0,lane:0}}
function createGame(seed=Date.now(),mode=0){
 const s={
  ver:SAVE_VERSION,seed:seed>>>0,mode,day:1,level:0,xp:0,cash:150,energy:95,trust:50,suspicion:0,favor:10,
  elapsed:0,study:0,rp:0,papers:0,archive:[],autoSubmit:true,team:arr(4),teamMode:0,grants:0,
  own:Object.fromEntries(SHOP.map(i=>[i[0],false])),pins:[-1,-1,-1,-1],wall:0,screen:0,headset:false,extra:makeExpansion(),life:lifeState(),field:fieldData(),
  booklet:{stamps:arr(12),values:arr(12),visited:arr(APPS.length),finished:0},seen:arr(APPS.length),catches:arr(FISH.length),creel:arr(FISH.length),aquarium:-1,menus:arr(12),merit:0,
  pet:{bond:0,food:6,travel:0,visits:0,pose:0},badges:arr(ACH.length),final:false,finalSeen:false,stories:[],answers:arr(STORIES.length,-1),repeatChoice:false,quickFinish:false,
  stocks:STOCKS.map((_,i)=>({price:25+i*14,qty:0,cost:0,hist:[25+i*14]})),focus:0,
  fishing:{phase:0,lake:0,wait:0,move:0,which:0,result:-1,streak:0},
  run:newRun(),tea:{grid:makeGrid(),sel:-1,max:1,moves:0},chat:0,chatLog:[],
  stats:{slack:0,sleep:0,fish:0,wins:0,streak:0,clean:0,close:0,evade:0,saint:0,inspect:0,earned:0,loss:0,runBest:0,best:0,weeks:0,fold:0,data:0,mix:0,meet:0,grant:0},
  week:{wins:0,slack:0,fish:0,papers:0,income:0,meet:0},history:[],story:null,summary:null,d:null
 };
 startDay(s);return s
}

/* A campus year is 12 in-game weeks. No real-world streaks or expiration. */
const SEASONS=['樱花小径','夏夜花火','银杏时节','雪后钟楼'];
const WEEKS=[
 ['开学体验周','a13','试用 6 种不同的桌面软件','visitApps',6,-1,'第一次见面就开了十二个窗口，桌面管理很有天赋。'],
 ['钓鱼社招新','a2','累计钓到 8 条鱼','fish',8,2,'把小鱼放回校园湖，它们开始排练下届迎新节目。'],
 ['春季运动会','a3','跑酷累计前进 800 米','travelled',800,3,'决赛起跑口令是“食堂开饭了”。橘猫刷新了校纪录。'],
 ['夏日奶茶节','a4','累计合成 22 次','mix',22,4,'同门把点单表改成了实验登记表，终于没人漏填。'],
 ['露天电影周','l12','给 12 段猫片点赞','like',12,11,'这次的最佳男主角在台上睡着了。观众决定给它加餐。'],
 ['午后小憩周','a9','午睡累计 4 个游戏小时','siesta',240,9,'天台多了几张躺椅，午间会议自动消失了。'],
 ['开源数据节','a1','跑完并归档 5 组数据','data',5,1,'模型通过了最后一次检查，尤其擅长预测饭点。'],
 ['校门美食节','a6','成功拼单 5 次','food',5,6,'师傅把最受欢迎的套餐命名为“终稿第四版”。'],
 ['同门茶话会','a5','回复 10 条群消息','chat',10,5,'这次没人只回收到，大家约好了周末去湖边。'],
 ['冬季祈愿会','a10','敲木鱼 80 次','tap',80,10,'同学把这段声音设成闹钟，从此起床也有功德。'],
 ['图书馆暖冬','a0','整理 10 段论文','edit',10,0,'图书馆新收录一本《一眼看懂导师的省略号》。'],
 ['校园年末展','a11','累计完成 6 项日常任务','tasksDone',6,-1,'展示柜里有论文、鱼竿、奶茶杯，还有一张你趴着睡觉的合影。']
];
const weekId=s=>Math.floor((s.day-1)/7)%12;
const seasonId=s=>Math.floor(weekId(s)/3);
const hasSeason=(s,i)=>s.booklet.stamps.slice(i*3,i*3+3).some(Boolean);
const weekNum=s=>Math.ceil(s.day/7);
const weekEarn=s=>Math.round((120+50*s.level)*tierPay(s));
function weekProgress(s){
 const b=s.booklet,index=weekId(s),row=WEEKS[index],d=s.d,key=row[3];
 if(b.finished===weekNum(s))return row[4];
 if(d.done&&s.summary)return b.values[index];
 let count=key==='visitApps'?sum(b.visited):key==='siesta'?4*(d.m.sleep||0):key==='tasksDone'?taskN(d):d.m[key]||0;
 return Math.min(row[4],b.values[index]+count)
}
function weekSettle(s){
 const b=s.booklet,i=weekId(s),r=WEEKS[i];
 if(b.finished===weekNum(s))return null;
 const n=weekProgress(s);
 if(n+1e-5<r[4]){
   if(r[3]!=='visitApps')b.values[i]=n;
   return null
 }
 const free=!hasSeason(s,seasonId(s));
 b.values[i]=0;b.stamps[i]++;b.finished=weekNum(s);
 if(i===0)b.visited=arr(APPS.length);
 let pay=inc(s,weekEarn(s));return {index:i,first:free,cash:pay}
}
const LETTERS=[
 ['给刚领到钥匙的你','门禁卡放好。饿了就去食堂，别等到键盘上只剩饼干屑。实验室那盆绿萝，你要是想养就搬到窗边。'],
 ['一张水库地图','听说你开始去后山了。我读研时也去过。傍晚风吹过木桥时，小鱼最爱咬钩。下次记得带帽子。'],
 ['空出来的工位','小林问我你是不是很忙。我说你最近学会了把事情分给别人。这是做研究很重要的一课，别一个人熬夜。'],
 ['一张车票','当年我也以为读博就会做所有实验。后来才知道，会问问题更要紧。新车票夹在笔记本里，去看看别人的实验室吧。'],
 ['一本空白的本子','办公室是你的了。把想法写在第一页，再把真正想做的事写在第二页。希望有一天它们能变成同一页。'],
 ['带学生这件事','第一次当导师，总想时时去看学生的进度。别忘了从前听到脚步声的心情。给大家留一点自由时间。'],
 ['两把钥匙','联合研究基地已经挂好牌子。多余那把钥匙给你的学生吧。至于我，有空就来看看鱼。'],
 ['最后一张便签','没想到你真建起了自己的研究院。前些天我路过门口，看到你们都在笑。我就没有敲门。']
];
/* The simulation never reads the system clock. Saved PRNG state, visit queue
   and minigame clocks resume exactly where the last checkpoint stopped. */
let signal=()=>{};
function toast(message,kind='ok'){signal('toast',{message,kind})}
function inc(s,n){n=Math.round(n);s.cash+=n;if(n>0){s.stats.earned+=n;if(s.d)s.d.earned+=n}return n}
function spend(s,n){if(s.cash<n){toast('还差 '+money(n-s.cash)+' 币','warn');return false}s.cash-=n;return true}
function stat(s,k,n=1){s.d.m[k]=(s.d.m[k]||0)+n;taskLetters(s,k,n);friendTasks(s,k,n)}
function taskDone(d,id){const [,k,target]=TASKS[id];return (k==='slack'?d.slack:k==='work'?d.work:d.m[k]||0)+1e-6>=target}
function taskN(d){return d.tasks.filter(id=>taskDone(d,id)).length}
function score(d){
 const success=canLeave(d)&&d.hits<3;
 return Math.min(720,minOf(d.slack))+50*taskN(d)+Math.min(50,(d.m.close||0)*10)+(success&&d.hits===0?80:0);
}
const liveApp=s=>s.d.app>=2;
const modeNames=['轻松','悠闲','挑战'];
function drawEvent(s,n){
 if(n===1&&s.day%7===0)return 12;
 if(s.day===1)return [0,2][n];
 if(s.day%4===0&&n===1)return 13;
 if(s.level>=5&&n===0&&s.day%3===0)return 14;
 const special=campStory(s,n);if(special>=0)return special;
 const max=s.final?33:s.day>=5?27:21;
 const pool=arr(max).map((_,i)=>i).filter(i=>(i<12||i>=15)&&!s.stories.slice(0,6).some(id=>(id>>1)===i));
 const fresh=pool.filter(i=>s.answers[i]===-1);
 const from=fresh.length&&random(s)<.8?fresh:pool;
 return from[pick(s,from.length)]
}
function startDay(s){
 const old=s.d;s.summary=null;s.story=null;
 const pool=TASKS.map((_,i)=>i).filter(i=>(i!==12||s.own.pet)&&(i!==13||s.pet.travel>0)&&(i!==14||s.own.lab));
 const tasks=s.day===1?[0,1,2]:[pool.splice(pick(s,pool.length),1)[0],pool.splice(pick(s,pool.length),1)[0],pool[pick(s,pool.length)]];
 s.d={
  t:0,slack:0,work:0,workChain:0,workPeak:0,tutorial:-1,recess:0,breaks:0,lowWarn:false,started:false,done:false,app:DESK,back:2,prev:2,hits:0,evades:0,shields:(s.day<=3?1:0)+Number(s.own.filter)+s.team[1],
  lastCut:-100,face:-1,phase:'safe',vis:null,vCount:0,next:18+random(s)*6,check:0,follow:false,
  m:{},tasks,completed:0,earned:0,games:0,gameRewards:0,loan:0,paperCount:0,editTime:0,paragraph:pick(s,5),lastRead:0,
  job:0,jobLen:0,jobReady:false,coffee:false,water:false,book:false,trip:0,tripUsed:false,tip:0,shieldAt:0,
  grant:false,chatLimit:0,petTimer:0,sleep:0,napGift:0,tapWait:0,order:[],target:0,menu:[],tradeT:0,ask:0,
  market:0,quotes:[],social:[drawEvent(s,0),drawEvent(s,1)],storyAt:[56+pick(s,16),155+pick(s,13)],storyN:0,skipDay:false,
  appTime:arr(APPS.length),video:pick(s,8),seenLikes:[],lastClip:0,alert:'',msg:'',reaction:0,energyGift:0,notice:'',bonusTime:0,
  inspector:{index:0,good:0,pick:pick(s,3),done:false,layout:pick(s,3)},grantType:0,grantStep:0
 };
 if(old){s.energy=cap(s.energy+48+(s.extra.show.built[0]?15:0),35,100);s.suspicion=cap(s.suspicion-24,0,100)}
 morning(s);resetOrder(s);
 if(s.run.running)s.run.running=false;
 return s
}
function appointment(s){
 const d=s.d,extra=Math.min(3,s.suspicion/38),ease=s.mode===2?0:1;
 const follow=d.follow,face=follow?2:(d.vCount+3+s.day)%4;
 const fake=!follow&&d.vCount>0&&random(s)<.15;
 const mate=fake||random(s)<.15;
 const pre=(ease?(s.day<=3?3.5:2.8):1.65)+(s.own.mirror?.7:0)+(d.coffee?.5:0)+(d.tip>0?.9:0)
      +skill(s,0)*.32+(friendPerk(s,1)?.35:0)+(s.favor>60?.25:0)+(s.extra.show.built[1]?.4:0)-(follow?.3:0)-extra*.085;
 const line=follow?'对了，等一下！':mate?'群里说导师来了':['收到导师消息','门口有脚步声','好像有人靠近','背后有动静'][face];
 const level=Math.floor(random(s)*4);
 const silent=d.trip>d.t;
 const sit=!fake&&!follow&&s.day>=4&&d.vCount===1&&s.day%4===1;
 const duration=sit?4.2:1.6+random(s)*1.4;
 d.vis={sit,warn:Math.max(1.2,pre),duration,elapsed:0,hit:false,skipped:false,real:!fake&&!silent,face,follow,close:false,mate,line:sit?'导师搬了把椅子过来':line,level,exposure:0};
 d.phase='warn';d.face=face;d.vCount++;d.follow=false;
 if(d.tip>0)d.tip--;
 if(silent){d.vis=null;d.phase='safe';d.next=d.t+14;return}
 signal('warn',d.vis)
}
function visitTick(s,dt){
 const d=s.d,v=d.vis;
 if(!v){
   if(d.t>=d.next&&d.t<shift(d).end-2)appointment(s);
   return
 }
 v.elapsed+=dt;
 if(d.phase==='warn'&&v.elapsed>=v.warn){
   if(!v.real){clearVisit(s);return}
   d.phase='check';d.check++;signal('check',v)
 }
 if(d.phase!=='check')return;
 if(liveApp(s)&&!v.hit&&!v.skipped){
   v.exposure+=dt;
   if(s.mode===1||v.exposure>=(s.mode===2?.17:.5)){
     const app=d.app;
     if(s.mode===1){v.skipped=true;toast('悠闲模式帮你切回了论文')}
     else if(!d.perkShield&&skill(s,4)){d.perkShield=true;v.skillSaved=true;v.skipped=true;toast('搭档掩护 · 已自动切回论文')}
     else if(d.shields>0){d.shields--;v.skipped=true;toast('保护生效，本次不扣心','reward')}
     else if(s.merit>=50){s.merit-=50;v.skipped=true;toast('木鱼功德抵消了这次查岗')}
     else{
       v.hit=true;d.hits++;s.trust=Math.max(0,s.trust-6);s.suspicion=Math.min(100,s.suspicion+14);
       d.caughtApp=app;signal('hit',app);
       if(d.hits>=3){finishDay(s,'caught');return}
     }
     changeApp(s,0,true)
   }
 }
 if(v.elapsed>=v.warn+v.duration)clearVisit(s)
}
function clearVisit(s){
 const d=s.d,v=d.vis;
 if(v.real&&v.sit&&!v.hit){stat(s,'guided');research(s,12);s.trust=Math.min(100,s.trust+2)}
 if(v.real&&!v.hit&&!v.skipped){
   d.evades++;stat(s,'evade');s.stats.evade++;
   if(v.close){stat(s,'close');s.stats.close++;toast('极限切屏！'+((d.m.close||0)<=5?'  +10 分':''),'reward')}
   else toast('查岗通过 · 继续摸鱼');
   if(d.work>8)s.trust=Math.min(100,s.trust+.6)
 }else if(!v.real)toast('虚惊一场，走廊安全');
 if(v.real&&!v.follow&&d.vCount>1&&(v.face===2||random(s)<.12))d.follow=true;
 let cycle=(s.mode===2?11:18)+random(s)*7+(s.own.office?3:0)+(s.trust-40)/25-s.suspicion/26;
 d.next=d.t+(d.follow?(s.mode===2?2:5):Math.max(9,cycle));
 d.phase='safe';d.vis=null;d.face=-1;
 if((s.mode===1||v.skillSaved)&&v.skipped&&d.app===0)changeApp(s,d.back,true);
 signal('clear');
}
function changeApp(s,a,automatic=false){
 const d=s.d;
 if(d.done||s.story||a===d.app)return;
 if(!Number.isInteger(a)||a<DESK||a>=APPS.length)return;
 const before=d.app;
 if(before>=2){d.back=before;d.lastCut=d.t;
   if(!automatic&&a<2&&d.vis&&d.phase==='warn'&&d.vis.real&&d.vis.warn-d.vis.elapsed<=.25)d.vis.close=true;
   if(!automatic&&d.vis&&s.own.mouse===false)s.suspicion=Math.min(100,s.suspicion+(d.vis.close?3:.6))
 }
 if(a>=0){d.started=true;s.seen[a]=1;if(weekId(s)===0&&s.booklet.finished!==weekNum(s))s.booklet.visited[a]=1}
 d.prev=before;d.app=a;extraEnter(s,a);
 if(a===0)d.lastRead=d.t;
 if(a===3&&s.run.running&&!s.field.puzzle.on)s.run.grace=1.2;
 signal('switch',a);
}
function research(s,n){
 s.rp=Math.min(1000,s.rp+n);
 if(s.autoSubmit&&s.rp>=STUDIES[s.study][2])publish(s);
}
function teamRate(s){
 let own=s.own,people=teamN(s),rate=.043*people+(s.team[1]?.016:0);
 if(s.teamMode===1)rate*=1.55;
 if(s.teamMode===2)rate*=.6;
 return (rate*(s.extra.show.built[6]?1.2:1)*(1+.1*skill(s,13))+(own.page?.016:0)+(own.cluster?.046:0)+(own.dual?.047:0)+(s.grants?.034:0)+officeRate(s)+.022*builtRoom(s,1))*(1+.09*skill(s,5))
}
// Short safety switches use very little energy. A sustained stretch at either
// work app is more tiring, and a real break clears the accumulated strain.
const efficiency=s=>s.energy<25?.75:1;
const effort=s=>(s.d.workChain>=4*HOUR?.92:s.d.workChain>=2*HOUR?.68:.38)*(s.own.chair?.6:1)*(1-.08*s.life.decor[0]);
function workTick(s,dt){
 const d=s.d,before=d.workChain;
 d.recess=0;d.workChain+=dt;d.workPeak=Math.max(d.workPeak,d.workChain);
 s.energy=cap(s.energy-dt*effort(s),0,100);
 if(before<2*HOUR&&d.workChain>=2*HOUR)toast('已连续工作 2 小时，摸鱼 20 分钟能缓解疲劳','warn');
 if(s.energy<25&&!d.lowWarn){
  d.lowWarn=true;toast('精力有点低，点顶部闪电可以午睡','warn')
 }
}
function restTick(s,dt){
 const d=s.d;
 if(d.phase==='check')return;
 d.recess+=dt;
 if(d.workChain>0&&d.recess>=5-1e-6){
   if(d.workChain>=2*HOUR){d.breaks++;toast('休息够了，连续工作的疲劳已解除')}
   d.workChain=0
 }
 if(d.app!==9)s.energy=cap(s.energy+dt*(d.app===8||d.app===11?.43:.235)*(s.extra.show.built[4]?1.4:1)*(1+.25*skill(s,2)+.15*s.life.decor[1]),0,100);
 if(s.energy>=35)d.lowWarn=false
}
function dayTick(s,seconds){
 if(s.d.done||s.story||!s.d.started||!Number.isFinite(seconds)||seconds<=0)return;
 let d=s.d,left=seconds;
 while(left>1e-7&&!s.story&&!d.done){
   const dt=Math.min(.05,left,shift(d).end-d.t);left-=dt;
   d.t=Math.min(shift(d).end,d.t+dt);s.elapsed+=dt;afternoon(s,dt);
   for(const k of ['chatLimit','petTimer','tapWait','editTime'])if(d[k]>0)d[k]=Math.max(0,d[k]-dt);
   if(d.app>=0)d.appTime[d.app]+=dt;
   if(liveApp(s)){
     let gaining=dt;
     if(gaining>0&&d.phase!=='check'){
       d.slack+=gaining;s.stats.slack+=gaining;
       if(fullSlack(d)&&!d.notice){d.notice='goal';toast('带薪摸鱼 12 小时！拿下 SSS','reward');signal('important')}
     }
     s.suspicion=cap(s.suspicion+dt*(s.own.mouse?.037:.074)*(1-.16*skill(s,1)),0,100);
     restTick(s,dt);
   }else if(d.app!==DESK){
     d.work+=dt;workTick(s,dt);
     research(s,dt*(s.own.pc?.65:.43)*efficiency(s)*(1+.09*skill(s,5)+(friendPerk(s,0)?.12:0)));
     s.suspicion=cap(s.suspicion-dt*(s.own.page?1.2:.62),0,100);
     if(d.app===0&&d.t-d.lastRead>15&&(!s.own.page||s.life.pageRest))s.suspicion=Math.min(100,s.suspicion+dt*.7);
     if(d.app===0&&s.own.page&&!s.life.pageRest&&d.t-d.lastRead>=10){d.paragraph=(d.paragraph+1)%5;d.lastRead=d.t}
   }
   research(s,dt*teamRate(s));
   if(d.job>0){d.job=Math.max(0,d.job-dt);if(!d.job){d.jobReady=true;toast('数据跑完了，可以收取结果')}}
   activitiesTick(s,dt);extraTick(s,dt);
   visitTick(s,dt);
   if(d.done)break;
   if(canLeave(d)&&(s.life.clockOut||s.quickFinish&&fullSlack(d))){finishDay(s);break}
   if(d.t>=shift(d).end-1e-6){d.t=shift(d).end;finishDay(s,'late');break}
   if(d.storyN<2&&d.t>=d.storyAt[d.storyN]&&!d.vis&&d.next-d.t>3){
     let id=d.social[d.storyN++];
     if(s.mode===1&&id!==12&&s.day>1&&d.storyN===1&&(id<33||s.answers[id]>=0)){continue}
     s.story={id,choice:-1};
     if(s.repeatChoice&&s.answers[id]>=0){
       const answer=s.answers[id];resolveStory(s,answer);s.story=null;
       toast(STORIES[id][0]+' · 已代选「'+STORIES[id][3+answer][0]+'」');signal('important');continue
     }
     signal('story',id);break;
   }
 }
 if(!s.d.done){
   const done=taskN(d);
   if(done>d.completed){d.completed=done;toast('日常任务 '+done+' / 3 · 结算领币','reward');signal('important')}
 }
}
function promote(s){
 let old=s.level;
 while(s.level<7&&s.xp>=ROLES[s.level+1][1]&&s.papers>=ROLES[s.level+1][2])s.level++;
 return s.level>old
}
function badges(s){
 const fresh=[];
 ACH.forEach(([n,,rule,reward],i)=>{
  if(!s.badges[i]&&rule(s)){s.badges[i]=1;inc(s,awardPay(s,i));fresh.push(i)}
 });
 return fresh
}
function endingCheck(s){
 if(!s.final&&goals(s).every(Boolean)){s.final=true;s.finalSeen=false;return true}
 return false
}
function finishDay(s,reason='leave'){
 const d=s.d;if(d.done||s.summary)return;
 if(reason==='leave'&&!canLeave(d))return;
 d.done=true;
 const win=canLeave(d)&&reason!=='caught';
 if(win){s.stats.wins++;if(d.slack>=.25)s.stats.streak++;else s.stats.streak=0;if(!d.hits)s.stats.clean++}else s.stats.streak=0;
 if(win&&d.slack<.25&&d.work>=shift(d).min-1)s.stats.saint++;
 const points=score(d),tasks=taskN(d),prev=s.level;
 const term=semesterEnd(s,win);
 const {base,perf,quest,interest,honors}=payslip(s,win,points,tasks);
 inc(s,base+perf+quest+interest);s.xp+=honors;
 const festival=weekSettle(s);
 if(s.grants>0)s.grants--;
 promote(s);
 s.stats.best=Math.max(s.stats.best,points);
 s.week.wins+=Number(win);s.week.slack+=d.slack;s.week.fish+=d.m.fish||0;s.week.papers+=d.paperCount;
 const weekly=s.day%7===0;
 if(weekly){s.stats.weeks++;s.trust=cap(s.trust+(s.week.papers>0?4:0),0,100)}
 const letters=deliverLetters(s),campus=campusSettle(s,win);
 endingCheck(s);
 writeDiary(s);
 const fresh=badges(s),prize=sum(fresh.map(i=>awardPay(s,i)));if(fresh.includes(s.life.pinned))s.life.pinned=-1;s.week.income+=d.earned;
 const rank=dayGrade(d);
 let comment=win?(d.hits?'下次切屏，记得把鱼竿也藏好。':d.paperCount?'还能发论文？你到底有几个分身？':'这么专注，文献一定看了不少。'):reason==='caught'?'办公室见。先把你的存档带来。':'明天再试，今天的收获都留着。';
 if(win&&!d.hits&&!d.paperCount){
    if(d.m.fish>=4)comment='你这篇论文，怎么还有鱼腥味？';
    else if(d.m.close)comment='科研能力暂且不论，反应速度值得肯定。';
    else if(d.evades>=4&&d.work<22)comment='我刚进来你就开始工作，真巧。';
    else if(d.slack>=TARGET)comment='当年我也是这么过来的。';
    else if(d.work<10&&s.day%3===0)comment='今天的论文进度和昨天惊人地一致。';
    else if(d.m.mix>=5)comment='今天合成了什么新材料？闻起来像奶茶。'
 }
 if(s.day%7===0&&s.week.fish>=7)comment='我让你做周报，你给我报鱼价？';
 const result={day:s.day,win,term,prize,campus,letters,reason,festival,level:s.level,promoted:prev!==s.level,points,rank,comment,base,perf,quest,interest,earned:d.earned,slack:d.slack,t:d.t,evades:d.evades,hits:d.hits,clutch:d.m.close||0,papers:d.paperCount,fish:d.m.fish||0,games:d.games,honors,weekly,tasks,fresh,wealth:wealth(s)};
 s.summary=result;
 s.history.unshift([s.day,points,d.earned,minOf(d.slack),d.paperCount,d.hits]);s.history.length=Math.min(42,s.history.length);
 signal('finish',result)
}
function tomorrow(s){
 if(!s.summary)return;
 if(s.day%7===0)s.week={wins:0,slack:0,fish:0,papers:0,income:0,meet:0};
 s.day++;startDay(s);
}

const THREADS=[
 ['小林','门口那串脚步声像不像导师？',['帮我盯一会儿',1,4,'放心吧，下一次我提前喊你。'],['我在做足音分析',0,3,'正好交给你写摘要。']],
 ['师妹','能帮我把报告的图对齐吗？',['发给我吧',2,6,'周五我替你值日！'],['一起学快捷键',0,4,'搞定，给你留了笔记。']],
 ['同门','冰箱里有块没有名字的蛋糕。',['先问问失主',0,4,'是我的！分你一块。'],['上面写我的名字',3,1,'你还真是不客气。']],
 ['阿柚','午后实验室要来人参观。',['我来讲解',2,4,'老师让你挑个好看的图。'],['通知我时间',1,3,'可以，手机别静音。']],
 ['办公室','明天早会提前五分钟。',['收到',2,1,'排在第二个，别慌。'],['申请线上开会',1,2,'顺便发你一份会议安排。']],
 ['小林','食堂门口来了只猫。',['去给它喂点鱼',3,4,'它跟你回来了。'],['顺便带杯咖啡',1,3,'没问题，门口有人我会提醒。']],
 ['师兄','我的文档名字里有十二个终稿。',['帮你排版',0,5,'有了目录，终于看懂了。'],['先另存第十三版',2,2,'这次就叫最终的最终。']],
 ['工位邻居','要拼一份夜宵吗？',['烤鱼走起',3,2,'记得来拿。'],['我去接外卖',1,5,'顺便看看走廊有没有人。']],
 ['阿柚','下一篇要不要合作？',['我来做插图',0,5,'插画老师，辛苦了。'],['我来找场地',2,4,'预约好了，周四见。']],
 ['师妹','今天谁最后离开？',['我关灯',2,4,'辛苦啦！'],['楼下等你',1,4,'好的，我帮你留意。']],
 ['同门','一杯奶茶最多能放几种料？',['开个课题',0,5,'标题已经想好了。'],['亲自试试',3,3,'这杯奶茶全是料！']],
 ['小林','你又在研究鱼？',['是生态经济学',2,3,'课题组里就数你会说话。'],['帮我看下门',1,4,'今天走廊比湖面平静。']]
];
const STORIES=[
 ['手机震了','导师','“在吗？把最近做的图发我看看。”',['发一份进度简报',0,12,'导师回了一个大拇指。'],['约明天当面讲',1,5,'导师发来了明天的日程。']],
 ['咖啡时间','隔壁同门','“咖啡机今天多出了一杯。”',['加满冰块',2,24,'终于清醒了。'],['分给旁边的师弟',3,7,'以后他会记得你的好。']],
 ['走廊情报','值班同门','“老师可能要来。需要我放哨吗？”',['拜托你了',4,2,'接下来两次查岗有提前提醒。'],['我先整理文献',0,14,'顺手找到了一篇好文章。']],
 ['会议室偶遇','导师','“为什么每次走到你身边，都刚好是这页？”',['给他讲解图表',1,8,'“下次组会你也这样讲。”'],['承认在找灵感',5,12,'坦诚相待，气氛轻松多了。']],
 ['吃饭拼单','课题组','“比预算少了三十，剩下的怎么处理？”',['退回零钱',6,30,'钱包里又多了点余额。'],['请大家加菜',3,8,'群里的表情包刷屏了。']],
 ['小猫来信','楼下宿管','“小橘要在附近睡午觉，谁帮忙照看？”',['轻轻盖毯子',5,18,'连导师都放轻了脚步。'],['拍张观察照片',0,13,'新论文的封面有了。']],
 ['审稿意见','编辑部','“麻烦解释一下图例里的鱼形符号。”',['补充研究方法',0,18,'审稿人接受了这次修改。'],['发起联合讨论',3,8,'课题组展开热烈讨论。']],
 ['临时调休','课题组','“下午放个短假，也可以换福利。”',['补个小觉',2,28,'趴了一会儿，精神回来了。'],['换校园消费券',6,40,'换到四十枚摸鱼币。']],
 ['突击巡查','同门','“导师忘了拿杯子，还会回来。”',['我来送过去',7,25,'走廊暂时清静了。'],['帮我看着点',4,3,'同门答应帮忙。']],
 ['外审来电','学院秘书','“明天的海报展需要志愿者。”',['带人参观',1,7,'导师听说后很高兴。'],['我来做海报',0,15,'文档里的图正好能用。']],
 ['窗台上的绿叶','课题组','“绿萝长到显示器上了。”',['移栽小花盆',2,22,'工位亮堂了不少。'],['分给邻桌',3,8,'收获一个拼单搭子。']],
 ['出差安排','导师','“今天去隔壁校区，帮我看一下门。”',['好，放心去吧',7,30,'获得两个游戏小时的安全时间。'],['请教选题',0,22,'得到了很有用的建议。']],
 ['周五组会','导师','“又到组会了，这一周有何收获？”',['展示科研进度',0,24,'大家给你的图表提了几个建议。'],['汇报团队协作',1,10,'每位同门都被你点名表扬。']],
 ['限时奖学金','学院','“优秀学生补助和合作邀请，只能选一份。”',['申请补助',6,95,'补助到账。'],['参加合作',0,32,'成果记到了你的论文中。']],
 ['身份反转','新来的学生','“老师，能不能把今天组会改成线上？”',['同意，早点下班',3,10,'同学们开心地离开了。'],['先听一个小报告',0,30,'顺便发现一个研究方向。']]
];
const outcomes=['科研','信任','精力','好感','预警','降疑','摸鱼币','免查岗'];
function resolveStory(s,n){
 const x=s.story;if(!x||n<0||n>1||x.choice!==-1)return false;
 const [,type,val]=STORIES[x.id][3+n];x.choice=n;s.answers[x.id]=n;
 if(type===0)research(s,val);
 if(type===1)s.trust=cap(s.trust+val,0,100);
 if(type===2)s.energy=cap(s.energy+val,0,100);
 if(type===3)s.favor=cap(s.favor+val,0,100);
 if(type===4)s.d.tip+=val;
 if(type===5)s.suspicion=Math.max(0,s.suspicion-val);
 if(type===6)inc(s,val);
 if(type===7)s.d.trip=Math.max(s.d.trip,s.d.t)+val;
 if(x.id===12){s.stats.meet++;s.week.meet++;if(s.d.m.slides)research(s,16)}
 applyStoryEffect(s,x.id,n);
 s.stories.unshift(x.id*2+n);s.stories.length=Math.min(s.stories.length,36);
 return true
}
function resetOrder(s){
 const d=s.d;
 const i=pick(s,12);
 d.menu=[i,(i+1)%12,(i+5)%12,(i+8)%12].map((x,j)=>[x,[8,13,17,22][j]+pick(s,3)]);
 d.order=[];let a=pick(s,3),b=pick(s,3);if(b>=a)b++;
 d.target=d.menu[a][1]+d.menu[b][1]
}
function activitiesTick(s,dt){
 const d=s.d,f=s.fishing,r=s.run,a=d.app;
 if(a===2){
    if(f.phase===1){
      f.wait-=dt;
      if(f.wait<=0){f.phase=2;f.move=0;signal('refresh');signal('chime')}
    }else if(f.phase===2)f.move=(f.move+dt*(s.mode===2?.78:.53))%2
 }
 if(a===3&&!s.field.puzzle.on&&r.running)runTick(s,dt);
 if(a===9){
  d.sleep+=dt;s.stats.sleep+=dt;stat(s,'sleep',dt);
  s.energy=cap(s.energy+dt*(s.own.chair?3.65:2.8)*(ownsGift(s,8)?1.5:1),0,100);
  if(d.sleep>=(d.napGift+1)*12&&d.napGift<3){
   d.napGift++;let n=addLoot(s,18);toast('做了个好梦 · 拾到 '+n+' 币');signal('refresh')
  }
 }
 if(a===11){
   const clip=Math.floor(d.appTime[11]/6);
   if(d.lastClip!==clip){d.lastClip=clip;d.video=(d.video+1)%8;signal('refresh')}
 }
 if(s.pet.travel>0){
   s.pet.travel=Math.max(0,s.pet.travel-dt);
   if(!s.pet.travel){s.pet.visits++;stat(s,'gift');const n=inc(s,30+pick(s,41));s.pet.bond+=4;toast('小猫旅行归来，带回 '+n+' 币','reward');signal('refresh')}
 }
 d.tradeT+=dt;
 if(d.tradeT>=5){
   d.tradeT-=5;d.market++;
   s.stocks.forEach((t,i)=>{
    const price=Math.round(t.price*(.88+random(s)*.24))+Math.sign(36+i*11-t.price);
    t.price=cap(price,8,125);
    t.hist.push(t.price);if(t.hist.length>26)t.hist.shift()
   });
   if(a===7)signal('refresh')
 }
}
function addLoot(s,n){
 const d=s.d,limit=PASSIVE_MAX(s);
 const value=Math.max(0,Math.min(limit-d.gameRewards,Math.round(n*(s.headset?1.25:1))));
 d.gameRewards+=value;if(value)inc(s,value);return value
}
const reelPos=f=>Math.abs(1-f.move);
const reelWidth=s=>Math.min(.84,(s.mode===2?.31:s.mode===1?.74:.57)+(s.own.rod?.14:0));
function fish(s){
 const f=s.fishing;
 if(f.phase===1){toast('再等一下，浮标快动了');return false}
 if(f.phase!==2){
   return castLine(s)
 }
 if(Math.abs(reelPos(f)-.5)<=reelWidth(s)/2){
    landFish(s);
 }else{f.streak=0;f.phase=3;f.result=-2;toast('鱼溜了，再来一次吧')}
 return true
}
function runTick(s,dt){
 let r=s.run;
 if(r.grace>0){r.grace=Math.max(0,r.grace-dt);return}
 const speed=(s.mode===2?285:220)+Math.min(100,r.distance/9)+r.lane*28;
 r.phase+=dt;r.hit=Math.max(0,r.hit-dt);
 r.distance+=speed*dt/11;stat(s,'travelled',speed*dt/11);
 let delta=dt;
 while(delta>.00001){
  const sub=Math.min(.016,delta);delta-=sub;
  r.vy-=1260*sub;r.y+=r.vy*sub;
  if(r.y<0){r.y=0;r.vy=0}
 }
 r.next-=dt;
 if(r.next<=0){r.next=1.5+random(s)*1.17;r.obstacles.push({x:757,h:32+pick(s,19),k:pick(s,3),passed:false})}
 for(const b of r.obstacles){
   b.x-=speed*dt;
   if(!b.passed&&b.x<167&&b.x+34>112&&r.y+6<b.h){
     b.passed=true;
     if(r.shields>0){r.shields--;r.hit=.6}
     else{endRun(s);return}
   }else if(!b.passed&&b.x<81){
     b.passed=true;r.coins+=addLoot(s,3);signal('chime')
   }
 }
 r.obstacles=r.obstacles.filter(b=>b.x>-70);
 s.d.m.meters=Math.max(s.d.m.meters||0,Math.floor(r.distance));
 s.stats.runBest=Math.max(s.stats.runBest,Math.floor(r.distance))
}
function endRun(s){
 const r=s.run;
 r.running=false;r.last=Math.floor(r.distance);s.d.games++;stat(s,'laps');
 toast('这一趟跑了 '+r.last+' 米 · 再点就能重来');signal('refresh')
}
function jump(s){
 let r=s.run;
 if(!r.running){
  const lane=r.lane;s.run=newRun();r=s.run;r.lane=lane;r.running=true;
  r.shields=(s.mode===2?0:2)+(s.own.bike?1:0);r.next=.15;
  return true
 }
 if(r.grace>0)r.grace=0;
 if(r.y<1){r.vy=527;signal('chime');return true}return false
}
function recipe(s,i){
 const t=s.tea,k=t.grid[i];if(k==null)return false;
 if(t.sel===i){t.sel=-1;return true}
 if(t.sel<0){if(k<0)return false;t.sel=i;return true}
 const a=t.sel,from=t.grid[a];
 if(k!==from&&k!==-1){t.sel=i;return true}
 t.grid[a]=-1;t.sel=-1;
 if(k===-1){t.grid[i]=from;return true}
 stat(s,'mix');s.stats.mix++;
 if(k>=6){t.max=7;t.grid[i]=-1;const n=addLoot(s,55);toast('院士限定出杯！  +'+n+' 币','reward')}
 else{t.grid[i]=k+1;t.max=Math.max(k+1,t.max);addLoot(s,2+k*2);signal('chime')}
 refill(s,1);return true
}
function refill(s,n){
 const t=s.tea;
 for(let j=0;j<n;j++){
   let spaces=t.grid.map((v,i)=>v===-1?i:-1).filter(x=>x>=0);
   if(!spaces.length)break;
   t.grid[spaces[pick(s,spaces.length)]]=pick(s,5)===0?1:0;t.moves++
 }
 return true
}
function chat(s,n){
 const d=s.d;if(d.chatLimit>0)return false;
 const thread=THREADS[s.chat%THREADS.length],answer=thread[2+n];
 if(!answer)return false;
 const [,kind,value]=answer;
 s.favor=cap(s.favor+value,0,100);
 if(kind===0)research(s,5);
 if(kind===1)d.tip=Math.min(5,d.tip+1);
 if(kind===2)s.trust=cap(s.trust+3,0,100);
 if(kind===3)s.energy=cap(s.energy+10,0,100);
 friendChat(s,s.chat%THREADS.length);s.chatLog=[s.chat%THREADS.length,n];s.chat++;d.chatLimit=5;stat(s,'chat');return true
}
function trade(s,amount){
 const m=s.stocks[s.focus],d=s.d;
 if(amount>0){
  if(m.qty+amount>30){toast('单支持仓上限 30 份');return false}
  if(!spend(s,m.price*amount))return false;
  m.cost+=m.price*amount;m.qty+=amount
 }else{
  if(!m.qty){toast('还没有持仓');return false}
  let qty=Math.min(-amount,m.qty),cost=Math.round(m.cost*qty/m.qty);
  const income=qty*m.price,pnl=income-cost;
  s.cash+=income;m.qty-=qty;m.cost-=cost;
  if(pnl<0)s.stats.loss-=pnl;else{s.stats.earned+=pnl;d.earned+=pnl;s.life.records.profit+=pnl}
  toast('本次模拟盈亏 '+(pnl>=0?'+':'')+pnl+' 币')
 }
 stat(s,'trade');return true
}
function orderFood(s,n){
 const d=s.d;
 if((d.m.food||0)>=(s.own.fridge?4:3)){toast('今天已经吃饱啦');return false}
 if(n>=0){
   if(d.order.includes(n))d.order=d.order.filter(x=>x!==n);
   else{if(d.order.length===2)d.order.shift();d.order.push(n)}
   return true
 }
 if(d.order.length!==2||sum(d.order.map(i=>d.menu[i][1]))!==d.target){toast('选两样，刚好凑够目标金额','warn');return false}
 d.order.forEach(i=>s.menus[d.menu[i][0]]++);s.energy=cap(s.energy+24,0,100);stat(s,'food');
 const x=addLoot(s,friendPerk(s,2)?32:24);toast('拼单成功，精力 +24 · 返 '+x+' 币','reward');resetOrder(s);return true
}
function petCare(s,i){
 if(!s.own.pet){toast('先到商店领养一只三花猫吧');return false}
 const p=s.pet,d=s.d;
 if(p.travel>0||d.petTimer>0)return false;
 if(i===0){if(!p.food){toast('小鱼干吃完了，商店可以补充');return false}p.food--;p.bond+=5}
 if(i===1){p.bond+=2+builtRoom(s,7);s.energy=cap(s.energy+5,0,100)}
 if(i===2){
   if(p.bond<10||s.level<1){toast('研二、亲密度 10 时可远行');return false}
   p.travel=90
 }
 if(s.field.endowment[2])p.bond+=2;
 p.pose=i;d.petTimer=2.5;stat(s,'pet');return true
}
function byApp(s,op,n=0){
 const d=s.d;
 switch(op){
  case 'edit':
   if(d.editTime>0)return false;
   d.paragraph=(d.paragraph+1)%5;d.samePage=0;d.lastRead=d.t;d.editTime=6;stat(s,'edit');research(s,6);
   s.suspicion=cap(s.suspicion-4,0,100);toast('段落已整理 · 科研 +6');return true;
  case 'job':
   if(d.jobReady){d.jobReady=false;s.stats.data++;s.life.journal.samples=Math.min(99,s.life.journal.samples+1);stat(s,'data');research(s,18);toast('数据归档 · 科研 +18','reward');return true}
   if(d.job>0)return false;
   d.jobLen=d.job=(s.own.pc?15:24)*(1-.1*skill(s,6)-(friendPerk(s,4)?.12:0));toast('已在后台运行，切到其他软件也会继续');return true;
  case 'cast':return fish(s);
  case 'pond':if(lakeAllowed(s,n)){s.fishing.lake=n;s.fishing.phase=0;return true}return false;
  case 'sell':{
   let count=sum(s.creel);if(!count){toast('鱼篓还是空的');return false}
   const remaining=(PASSIVE_MAX(s))-d.gameRewards,mult=s.headset?1.25:1;
   if(remaining<=0){toast('今天的娱乐收益已满，鱼获可以留到明天卖');return false}
   let value=0;
   for(let i=0;i<FISH.length;i++){
    const unit=[4,6,12,24][typeOf[i]]+pondOf[i]*2;
    while(s.creel[i]>0&&Math.round((value+unit)*mult)<=remaining){value+=unit;s.creel[i]--}
   }
   if(!value){toast('今天剩余额度不够，明天再卖吧');return false}
   const paid=addLoot(s,value);
   toast('卖鱼赚了 '+paid+' 币，图鉴保留','reward');return true
  }
  case 'jump':return jump(s);
  case 'lane':if(!s.run.running){s.run.lane=n;return true}return false;
  case 'mix':return recipe(s,n);
  case 'more':if(!s.tea.grid.includes(-1)){toast('杯架已满，选两个同款合成');return false}return refill(s,3);
  case 'chat':return chat(s,n);
  case 'food':return orderFood(s,n);
  case 'ticker':s.focus=n;return true;
  case 'trade':return trade(s,n);
  case 'pet':return petCare(s,n);
  case 'nap':if(d.sleep<3){toast('稍等片刻就能入梦');return false}d.sleep=0;s.energy=cap(s.energy+6,0,100);d.napGift=0;toast('换了个睡姿，精力 +6');return true;
  case 'tap':
   if(d.tapWait>0)return false;
   d.tapWait=.14;stat(s,'tap');s.merit=Math.min(150,s.merit+1);
   if(d.m.tap%8===0)addLoot(s,3);
   if(s.merit%50===0&&s.merit<150)toast('已积攒一次功德保护');signal('tap');return true;
  case 'like':
   if(d.seenLikes.includes(d.lastClip))return false;
   d.seenLikes.push(d.lastClip);stat(s,'like');addLoot(s,4);s.energy=cap(s.energy+2,0,100);signal('chime');return true;
  case 'clip':d.appTime[11]=(Math.floor(d.appTime[11]/6)+1)*6;d.lastClip=Math.floor(d.appTime[11]/6);d.video=(d.video+1)%8;return true;
 }return false
}

function buy(s,i){
 const item=SHOP[i],d=s.d;
 if(!item)return false;
 let [k,name,price,level,,,,group]=item;
 if(s.level<level){toast(ROLES[level][0]+'阶段开放');return false}
 if(group<2&&s.own[k])return false;
 if((k==='cup'&&d.coffee)||(k==='trip'&&(d.book||d.tripUsed))){toast('今天已经领过了');return false}
 if(k==='foodbag'&&s.pet.food>=100){toast('储粮已经很充足了');return false}
 if(k==='dome'&&!s.own.base&&!s.own.dome){toast('先建好联合研究基地');return false}
 if(k==='base'&&!s.own.lab){toast('先接管实验室');return false}
 if(!spend(s,shopCost(s,item)))return false;
 if(k==='base'){
   s.field.capital+=pendingFees(s);
   s.field.solo=s.field.grand=true
 }
 if(k==='pet')s.field.cats[0]=s.day;
 if(group<2)s.own[k]=true;
 if(k==='cup'){d.coffee=true;s.energy=cap(s.energy+20,0,100)}
 if(k==='filter')d.shields++;
 if(k==='trip')d.book=true;
 if(k==='foodbag')s.pet.food+=5;
 if(k==='bowl')s.aquarium=s.catches.findIndex(n=>n>0);
 if(group===0){
  const idx=s.pins.indexOf(-1);if(idx>=0)s.pins[idx]=i;else{s.pins.shift();s.pins.push(i)}
 }
 toast(name+' 已入手','reward');signal('chime');return true
}
function useItem(s,k){
 const d=s.d;
 if(k==='cup'||k==='coffee'){
   if(d.coffee){toast('今天的咖啡已经喝完了');return false}
   if(!s.own.coffee)return buy(s,SHOP.findIndex(a=>a[0]==='cup'));
   d.coffee=true;s.energy=cap(s.energy+20,0,100);toast('咖啡提神，今天预警延长 0.5 秒');return true
 }
 if(k==='trip'){
   if(!d.book)return false;
   d.book=false;d.trip=Math.max(d.t,d.trip)+30;d.tripUsed=true;toast('导师出差，未来 2 个游戏小时免查岗');return true
 }
 if(k==='plant'){
   if(!s.own.plant||d.water)return false;
   d.water=true;s.energy=cap(s.energy+15,0,100);toast('绿萝长出新叶 · 精力 +15');return true
 }
 if(k==='headset'&&s.own.headset){s.headset=!s.headset;toast(s.headset?'沉浸模式 · 预警仅看颜色':'已摘下耳机');return true}
 if(k==='repeatChoice'||k==='quickFinish'){s[k]=!s[k];if(k==='quickFinish'&&s[k])s.life.clockOut=false;return true}
 if(k==='auto'){s.autoSubmit=!s.autoSubmit;if(s.autoSubmit)autoReview(s);toast(s.autoSubmit?'自动投稿已开启':'可以手动选择投稿时间');return true}
 return false
}
function recruit(s,n){
 const row=CREW[n];
 if(!row||s.team[n]||s.level<row[2]||(n===3&&!s.own.base))return false;
 if(!spend(s,row[3]))return false;
 s.team[n]=1;if(n===1)s.d.shields++;
 toast(row[0]+' 加入研究所','reward');return true
}
function acceptGrant(s,type){
 if(s.level<3||s.d.grant||(type===1&&s.level<4)||s.grants>0)return false;
 const req=type?65:40;if(s.trust<req){toast('信任需要达到 '+req+'，发文和组会能增加信任');return false}
 s.grants=type?6:3;s.life.camp.budget+=type?120:60;s.d.grant=true;s.stats.grant++;let n=inc(s,type?800:300);
 toast('基金获批！  +'+n+' 币','reward');return true
}
const TRUTH=[['查资料','看猫片','整理报告'],['核对图表','钓鱼','读论文'],['撰写摘要','喝奶茶','分析数据'],['运行模型','午睡','准备组会'],['编写代码','玩摸鱼研究所','排版论文']];
function supervisorCases(d){
 const c=d.inspector,id=c.pick;
 return arr(3).map((_,i)=>TRUTH[(c.index+c.layout)%TRUTH.length][id===i?1:(i+id+c.index)%2?0:2])
}
function supervise(s,n){
 const d=s.d,c=d.inspector;if(!s.own.lab||c.done||n<0||n>2)return false;
 const right=c.pick===n;
 if(right){c.good++;if(supervisorCases(d)[n]==='玩摸鱼研究所')stat(s,'self')}
 c.index++;c.pick=pick(s,3);
 if(c.index>=3){
  c.done=true;
  if(c.good>=2){stat(s,'inspect');s.stats.inspect++;inc(s,150);s.favor=cap(s.favor+3,0,100);toast('巡查完成，管理奖励 +150','reward')}
  else toast('同学们伪装得很成功，明天再来')
 }else toast(right?'找到了！下一间工位。':'这位同学很认真。换一组看看。');
 return true
}
function business(s,key,n){
 if(s.summary||s.story)return false;
 switch(key){
 case 'buy':return buy(s,n);
 case 'pin':{
  const row=SHOP[n];if(!row||!s.own[row[0]]||row[7]!==0)return false;
  const idx=s.pins.indexOf(n);
  if(idx>-1)s.pins[idx]=-1;else{let empty=s.pins.indexOf(-1);if(empty<0){s.pins.shift();s.pins.push(n)}else s.pins[empty]=n}
  toast(idx>-1?'已收回，功能依然生效':'已摆上工位');return true
 }
 case 'aquarium':return showFish(s,n);
 case 'wall':if(n===0||(n===1&&s.own.home)||(n===2&&s.own.studio)||(n>=3&&n<7&&hasSeason(s,n-3))||(n>=7&&n<19&&s.extra.mail.days[n-7])){s.wall=n;s.life.theme=0;s.field.abroad.wall=-1;return true}return false;
 case 'hire':return recruit(s,n);
 case 'mode':if(n>=0&&n<=2){s.mode=n;toast('已切换到'+modeNames[n]+'模式');return true}return false;
 case 'grant':return acceptGrant(s,n);
 case 'study':if(!hasStudy(s,n))return false;
   if(n!==s.study){
    s.rp=s.rp/STUDIES[s.study][2]*STUDIES[n][2];s.study=n;
    toast('已保留当前进度比例')
   }return true;
 case 'teamMode':if(!teamN(s))return false;s.teamMode=n;return true;
 case 'inspect':return supervise(s,n);
 case 'submit':return publish(s);
 case 'use':return useItem(s,n);
 }
 return false
}

/* The recreation desk and the post-academy campaign. No wall-clock timers. */
const CROPS=[
 ['草莓',0,32,7],['胡萝卜',0,46,9],['甜玉米',3,64,12],['小番茄',6,78,14],
 ['南瓜',12,105,18],['蓝莓',20,130,21],['生菜',30,166,25],['杨桃',48,225,35]
];
const FOODS=[
 ['草莓牛乳',[0,0]],['田园浓汤',[1,2]],['番茄沙拉',[3,6]],['南瓜玉米羹',[4,2]],
 ['双莓蛋糕',[5,0]],['杨桃果茶',[7,5]],['彩虹三明治',[6,3,1]],['奶油焗南瓜',[4,1,2]],
 ['猫爪果冻',[5,0,7]],['花园披萨',[3,2,6]],['星星布丁',[7,4,7]],['莓果拼盘',[0,5,0]]
];
const CLUB_GEAR=[
 ['自动喷灌',1200,0,'x6','天台作物生长快 40%，还可以手动浇水。'],
 ['透明牌套',1850,1,'x1','记忆翻牌每次偷看可多看 2 秒。'],
 ['寻宝磁铁',4200,1,'x2','潜水时自动吸引附近的宝物，不会吸来水母。'],
 ['智能灶台',6600,2,'x4','出餐火候的绿色区域变宽。'],
 ['自动对焦镜头',22000,3,'x5','举起相机时自动对准小橘。拍到清晰照片还会收获科研灵感。'],
 ['校园活动室',55000,4,'p2','每日小游戏现金奖励上限增加 150 币。'],
 ['展览印务室',180000,7,'p3','三线达成后，海报不用再排队打印。每天筹备进度加快 6%。'],
 ['校友合作中心',285000,7,'p11','三线达成后，每个摸鱼达标日额外增加 6 点筹备进度。']
];
// The first four photo locations open as your academic career progresses.
// Eight later venues are shared projects for the institute open day.
const SPOTS=[
 ['钟楼草坪','第一次上组会，你紧张得把发言稿折成了纸飞机。小林跟着它跑过了半个草坪。',.82,.60],
 ['校园湖畔','傍晚，图书馆的倒影被鱼线分成两半。师兄说，这是他最喜欢的下班路线。',.82,.61],
 ['图书馆','三楼最里面的窗台上，一本《如何写论文》里夹着你两年前留下的奶茶小票。',.86,.54],
 ['公共机房','你把常用的命令贴在机箱侧面。最后一行写着，关机之前记得保存。',.76,.54],
 ['奶茶小铺','学生们把做奶茶当成实验课。你尝了十七杯，终于同意了他们的结论，半糖最好。',.81,.61],
 ['校园电台','第一档节目采访了值班保安。他说凌晨两点看到实验室还有灯，最想上去劝你们睡觉。',.76,.61],
 ['面包房','食堂借出一台烤箱做公益义卖。头一炉面包还没出炉，走廊就排起了队。',.81,.53],
 ['天台温室','你把最好的那株番茄留给了新生。第三天，花盆前多了一张手绘浇水表。',.81,.52],
 ['运动场','课题组报了接力赛。最后一棒冲线时，导师在终点举着一大袋冰棍。',.78,.58],
 ['社团夜市','社团决定把跑了三天的数据印在帆布包上。意外地，第一晚就卖光了。',.78,.58],
 ['创客工坊','小车绕着展厅走了一圈，稳稳停在零食架前。学生说这是它自己学会的。',.78,.58],
 ['研究所展厅','开放日的第一批观众是从前的同门。你们在门口合了影，还给出差的那位留了个位置。',.78,.58]
];
const SHOW_TARGET=16800,PROJECT_SIZE=SHOW_TARGET/8;
const PLANS=[
 ['均衡安排','每个完整工作日稳定多 4 点筹备进度。'],
 ['社团共建','每次参与休闲活动多 4 点筹备进度，最多 12 点。'],
 ['学术交流','每篇论文多 6 点筹备进度，最多 12 点。']
];
const VENUES=[
 ['茶歇角','添一台制冰机','每天上班多恢复 15 点精力',28500],
 ['校园广播','添置录音台','查岗预警延长 0.4 秒',39000],
 ['烘焙义卖','更新烤箱','出餐再多回 4 点精力',48500],
 ['共享温室','加装补光灯','作物生长再快 25%',57000],
 ['趣味运动会','铺设新跑道','娱乐恢复精力加快 40%',68000],
 ['社团夜市','增设摊位','小游戏每日奖励额度再加 100 币',82000],
 ['创客工坊','添置工作台','团队科研效率提高 20%',94000],
 ['研究所成果展','增设常设展厅','展厅每天额外创收 1,500 币',118000]
];
const STUDENTS=[
 ['阿禾','屋顶菜园的四季','harvest','收获作物',12,'x7','师弟师妹把浇水表接过去了。我给你留了第一盆草莓苗，放在你窗边啦。'],
 ['小川','校园餐厅排队观察','serve','食堂出餐',16,'x4','毕业前最后一顿饭，我还是选了二楼。阿姨认得我，悄悄多打了一勺。'],
 ['小满','节能灯串设计','circuit','接通灯串',15,'x3','我把毕业展那串灯挂在工位上了。想起头一次做模型，您也陪我坐到了天黑。'],
 ['小纪','校园影像档案','photo','校园摄影',17,'x5','翻相册才发现您总在镜头外。今天换我来拍，全组一起，一张也不能少。']
];
const CREDIT_MAX=240;
const isEnrolled=(s,i)=>s.own.lab&&(i===3?s.final:s.level>=5+i);
const grads=s=>s.extra.group.credit.filter(n=>n>=CREDIT_MAX).length;
const gardenRate=s=>(1+.2*builtRoom(s,6))*(s.extra.mods[0]?1.4:1)*(s.extra.show.built[3]?1.25:1);
const PASSIVE_MAX=s=>walletCap(s)+(s.own.studio?100:0)+120*builtRoom(s,4)+(s.extra.mods[5]?150:0)+(s.extra.show.built[5]?100:0);
const cardSets=[
 ['f0','f2','f3','f4','f6','f7','f12','f15'],
 ['l0','l1','l2','l3','l4','l5','l7','l11'],
 ['x8','x9','x10','x11','x12','x13','x14','x15'],
 ['p0','p1','p4','p5','p6','p7','p8','p10']
];
const CLUB_TASKS=[
 ['收获 2 株作物','harvest',2],['翻出 3 对牌','match',3],['打捞 4 件宝物','treasure',4],
 ['接通 1 组灯串','circuit',1],['给猫咪做 2 份餐','serve',2],['抓拍 1 张照片','photo',1]
];
const EXTRA_APP_NAMES=['天台花园','猫爪翻牌','深海寻宝','灯串解谜','猫咪食堂','校园摄影'];
const appArt=n=>n>=12?'x'+(n-12):n===11?'l12':'a'+n;
const CARD_NAMES=['湖中朋友','食堂菜单','花园收成','校园印象'];
APPS.push(...EXTRA_APP_NAMES);TASKS.push(...CLUB_TASKS);
const BONUS_MEDALS=[
 ['劳逸结合','连续工作两小时后，摸鱼休息 20 分钟',s=>s.extra.breaks>0,120,'a9'],
 ['社团新星','体验种植、翻牌、寻宝、灯串、食堂和摄影',s=>s.seen.slice(12).every(Boolean),300,'p12'],
 ['天台园丁','收获 8 种作物',s=>s.extra.farm.found.every(Boolean),1800,'x0'],
 ['过目不忘','完成 6 局翻牌',s=>s.extra.memory.wins>=6,650,'x1'],
 ['打捞达人','累计打捞 100 件宝物',s=>s.extra.dive.total>=100,800,'x2'],
 ['布展能手','接通 20 组灯串',s=>s.extra.net.wins>=20,1000,'x3'],
 ['猫咪主厨','集齐 12 道料理',s=>s.extra.diner.found.every(Boolean),1800,'x4'],
 ['自给自足','用天台食材加料 20 次',s=>s.extra.diner.local>=20,1500,'x6'],
 ['课题组的第一届','把第一名学生带到毕业',s=>grads(s)>0,4800,'p12'],
 ['茶歇开张','筹备好开放日的茶歇角',s=>s.extra.show.points>=PROJECT_SIZE,12000,'p4'],
 ['一座温室','完成共享温室的筹备',s=>s.extra.show.points>=4*PROJECT_SIZE,25000,'p7'],
 ['校园摄影师','在 12 个校园地点拍照',s=>s.extra.photo.taken.every(Boolean),60000,'x5'],
 ['毕业不散场','办好研究所开放日，完成主线',s=>s.extra.show.complete,100000,'p11']
];
ACH.push(...BONUS_MEDALS);
function makeExpansion(){
 return {
  version:1,breaks:0,mods:arr(CLUB_GEAR.length),
  mail:{days:arr(SPOTS.length),progress:arr(SPOTS.length).map(()=>[0,0])},
  farm:{seed:0,plots:arr(6).map(()=>({crop:-1,left:0,water:false})),stock:arr(8),found:arr(8),count:0},
  memory:{wins:0,theme:0,size:6,ids:[],up:[],a:-1,b:-1,flip:0,peek:0,cool:0,turns:0,best:0,helpers:0,done:false},
  dive:{active:false,elapsed:0,y:.5,to:.5,spawn:0,objects:[],inv:0,chain:0,points:0,picked:0,total:0,best:0,rounds:0,rare:0,grace:0,paid:0},
  net:{size:3,goal:[],cells:[],moves:0,hints:0,done:false,wins:0,perfect:0},
  diner:{dish:0,recipe:[],heat:0,stage:0,served:0,local:0,perfect:0,found:arr(FOODS.length),farm:false,kind:0},
  photo:{spot:0,x:.5,y:.5,wait:0,good:false,shots:0,taken:arr(SPOTS.length),clear:arr(SPOTS.length)},
  group:{focus:0,credit:arr(4),finished:arr(4),tutorials:0},
  show:{points:0,complete:false,seen:false,plan:0,built:arr(8),opened:arr(8)}
 }
}
// Planting, progress and harvested ingredients are shared across work days.
const canSow=(s,k)=>!!CROPS[k]&&s.extra.farm.count>=CROPS[k][1];
function growTick(s,dt){
 const f=s.extra.farm;
 for(let p of f.plots)if(p.crop>=0&&p.left>0){
  p.left=Math.max(0,p.left-dt*gardenRate(s));
  if(!p.left){
    if(s.d.app===12)signal('refresh');
    if(!s.d.m.ripe&&s.d.phase==='safe'){toast('天台有作物成熟了，随时可以收获');stat(s,'ripe')}
  }
 }
}
function grow(s,k){
 const f=s.extra.farm,bulk=k===-1;
 let planted=0,watered=0,gathered=0,earned=0;
 let act=bulk?(f.plots.some(p=>p.crop>=0&&!p.left)?2:f.plots.some(p=>p.crop<0)?0:1):-1;
 f.plots.forEach((p,i)=>{
  if(!bulk&&k!==i)return;
  if(p.crop<0&&(act===0||!bulk)){
   p.crop=f.seed;p.left=CROPS[p.crop][2];p.water=false;planted++
  }else if(p.crop>=0&&p.left<=0&&(act===2||!bulk)){
   const n=p.crop;
   gathered++;f.found[n]++;f.count++;stat(s,'harvest');
   f.stock[n]+=2;earned+=addLoot(s,CROPS[n][3]);p.crop=-1;p.water=false;p.left=0;
   if(CROPS.some(v=>v[1]===f.count))s.d.newSeed=f.count
  }else if(p.crop>=0&&!p.water&&p.left>0&&(act===1||!bulk)){
   p.water=true;p.left=Math.max(0,p.left-CROPS[p.crop][2]*.3);watered++
  }
 });
 if(gathered){
   const unlocked=CROPS.find(v=>v[1]===s.d.newSeed);
   toast('食材 +'+(2*gathered)+(earned?'　+'+earned+' 币':'')+(unlocked?'　解锁'+unlocked[0]:''),'reward');
   s.d.newSeed=-1;stat(s,'club');signal('chime')
 }else if(planted)toast('已播种 '+planted+' 株，离开花园也会生长');
 else if(watered)toast('浇水完成，生长期缩短 30%');
 else{toast('已经浇过水，先去玩别的吧');return false}
 return true
}
function shuffleDeck(s,items){
 for(let i=items.length-1;i>0;i--){const j=pick(s,i+1);[items[i],items[j]]=[items[j],items[i]]}return items
}
function dealPairs(s,size){
 const m=s.extra.memory;m.size=size||m.size;m.theme=m.wins%cardSets.length;
 let selected=shuffleDeck(s,arr(8).map((_,i)=>i)).slice(0,m.size);
 m.ids=shuffleDeck(s,[...selected,...selected]);m.up=arr(m.size*2);
 Object.assign(m,{a:-1,b:-1,flip:0,peek:0,cool:0,turns:0,helpers:0,done:false});return true
}
function flipPair(s,n){
 const m=s.extra.memory;
 if(m.done||m.peek>0||m.flip>0||m.up[n]||m.a===n||m.ids[n]===undefined)return false;
 if(m.a<0){m.a=n;return true}
 m.b=n;m.turns++;
 if(m.ids[m.a]===m.ids[n]){
    m.up[m.a]=m.up[n]=1;m.a=m.b=-1;stat(s,'match');addLoot(s,3);signal('chime');
    if(m.up.every(Boolean)){
     m.done=true;m.wins++;stat(s,'club');const prize=addLoot(s,m.size*3);
     if(!m.best||m.turns<m.best)m.best=m.turns;
     toast('全部配对！'+(prize?'  +'+prize+' 币':''),'reward')
    }
 }else m.flip=.88;
 return true
}
function pairTick(s,dt){
 const m=s.extra.memory;
 if(m.flip>0){m.flip=Math.max(0,m.flip-dt);if(m.flip===0){m.a=m.b=-1;signal('refresh')}}
 if(m.peek>0){m.peek=Math.max(0,m.peek-dt);if(m.peek===0)signal('refresh')}
 if(m.cool>0)m.cool=Math.max(0,m.cool-dt)
}
function peekPairs(s){
 const m=s.extra.memory;if(m.done||m.cool>0)return false;
 m.helpers++;m.peek=s.extra.mods[1]?4.5:2.5;m.cool=8;return true
}
/* Flip a tile by 90 degrees. Edges are N,E,S,W bits. The hidden solution
   is a spanning tree, so all generated stages are solvable with hints. */
const twist=n=>((n<<1)&15)|(n>>3);
function neighbors(cell,size){
 const x=cell%size,y=Math.floor(cell/size);
 return [y>0?cell-size:-1,x<size-1?cell+1:-1,y<size-1?cell+size:-1,x>0?cell-1:-1]
}
function litNodes(m){
 const queue=[0],on=arr(m.cells.length);on[0]=1;
 for(let j=0;j<queue.length;j++){
  const id=queue[j];neighbors(id,m.size).forEach((next,k)=>{
   if(next>=0&&!on[next]&&(m.cells[id]&(1<<k))&&(m.cells[next]&(1<<((k+2)%4)))){
    on[next]=1;queue.push(next)
   }
  })
 }
 return on
}
function layNet(s,size=3){
 const m=s.extra.net;m.size=size;
 const total=size*size,seen=arr(total),stack=[0],tiles=arr(total);seen[0]=1;
 while(stack.length){
    const i=stack[stack.length-1],edges=neighbors(i,size).map((v,k)=>[v,k]).filter(([v])=>v>=0&&!seen[v]);
    if(!edges.length){stack.pop();continue}
    const [id,k]=edges[pick(s,edges.length)];tiles[i]|=1<<k;tiles[id]|=1<<((k+2)%4);seen[id]=1;stack.push(id)
 }
 m.goal=tiles;m.cells=tiles.map((v,i)=>{let n=pick(s,4);if(!(i%3)&&s.mode!==2)n=0;while(n--)v=twist(v);return v});
 if(litNodes(m).every(Boolean))m.cells[1]=twist(m.cells[1]);
 m.done=false;m.moves=0;m.hints=0;return true
}
function turnNet(s,i){
 const m=s.extra.net;if(m.done)return false;
 if(i===-1){
    i=m.cells.findIndex((x,n)=>x!==m.goal[n]);if(i<0)return false;
    m.cells[i]=m.goal[i];m.hints++;toast('这一格接好了')
 }else{
    if(m.cells[i]===undefined)return false;
    m.cells[i]=twist(m.cells[i]);m.moves++
 }
 if(litNodes(m).every(Boolean)){
    m.done=true;m.wins++;if(!m.hints)m.perfect++;
    stat(s,'club');stat(s,'circuit');research(s,m.size+3);
    const pay=addLoot(s,m.size===3?32:54);toast('灯串接通！科研 +'+(m.size+3)+(pay?'　+'+pay+' 币':''),'reward');signal('chime')
 }
 return true
}

const DIVE_SECONDS=35;
function swimStart(s){
 const b=s.extra.dive;
 if(b.active)return false;
 Object.assign(b,{active:true,elapsed:0,y:.5,to:.5,spawn:.1,objects:[],inv:0,chain:0,points:0,picked:0,grace:0,paid:0});
 return true
}
function swimSet(s,y){
 const b=s.extra.dive;
 if(!b.active||!Number.isFinite(y))return false;
 b.to=cap(y,.16,.85);return true
}
function swimTick(s,dt){
 const b=s.extra.dive;
 if(!b.active)return;
 if(b.grace>0){b.grace=Math.max(0,b.grace-dt);return}
 b.elapsed+=dt;b.inv=Math.max(0,b.inv-dt);
 b.y+=cap(b.to-b.y,-dt*1.18,dt*1.18);b.spawn-=dt;
 if(b.spawn<=0&&b.elapsed<DIVE_SECONDS-3.7){
   const next=pick(s,10);
   let kind=b.elapsed<5?0:next<2?3:next<4?2:next<6?1:0;
   const base=.21+pick(s,3)*.285;
   b.objects.push({x:1.06,y:base,k:kind,phase:random(s)*6.28});
   b.spawn=1.02+random(s)*.55
 }
 for(let o of b.objects){
  o.x-=dt*(s.mode===2?.28:.221);o.phase+=dt*3;
  const y=o.y+Math.sin(o.phase)*.034,dx=Math.abs(o.x-.18),dy=Math.abs(y-b.y);
  if(o.k===3){
   if(dx<.05&&dy<.095&&!b.inv){b.chain=0;b.inv=1.3;o.x=-1;toast('水母轻轻碰了一下，连击重置')}
  }else if(dx<.067&&dy<(s.extra.mods[2]?.265:s.mode===1?.23:.17)){
   b.chain++;b.picked++;b.total++;stat(s,'treasure');
   b.points+=[10,20,40][o.k]+Math.min(b.chain-1,5)*2;
   if(o.k===2)b.rare++;
   if(b.picked%4===0)stat(s,'club');
   b.paid+=addLoot(s,[2,3,6][o.k]);o.x=-1;signal('chime')
  }
 }
 b.objects=b.objects.filter(o=>o.x>-.15);
 if(b.elapsed>=DIVE_SECONDS-1e-7){
  b.elapsed=DIVE_SECONDS;b.active=false;b.rounds++;
  b.best=Math.max(b.best,b.points);b.objects=[];toast('带回 '+b.picked+' 件宝物，得分 '+b.points,'reward');
  signal('refresh');signal('important')
 }
}
const stovePos=q=>Math.abs(q.heat-1);
const stoveWidth=s=>Math.min(.94,(s.mode===1?.78:s.mode===2?.42:.62)+(s.extra.mods[3]?.18:0));
function prepFood(s,k){
 const q=s.extra.diner;
 if(q.stage||q.recipe.length>=FOODS[q.dish][1].length)return false;
 if(k!==FOODS[q.dish][1][q.recipe.length]){toast('再看看上面的配方，按顺序放入食材');return false}
 q.recipe.push(k);
 if(q.recipe.length===FOODS[q.dish][1].length){q.heat=.45;q.stage=1;signal('chime')}
 return true
}
function dishDone(s){
 const q=s.extra.diner,f=s.extra.farm;
 if(q.stage===2){
   q.stage=0;q.recipe=[];q.heat=0;q.dish=(q.dish+1)%FOODS.length;return true
 }
 if(q.stage!==1)return false;
 const wow=Math.abs(stovePos(q)-.5)<=stoveWidth(s)/2;
 const home=q.farm?q.recipe.find(i=>f.stock[i]>0):undefined;
 if(home!==undefined){f.stock[home]--;q.local++}
 q.kind=Number(wow)+Number(home!==undefined)*2;q.stage=2;q.served++;q.perfect+=Number(wow);
 q.found[q.dish]++;stat(s,'serve');stat(s,'club');
 const boost=s.extra.show.built[2]?10:6;s.energy=Math.min(100,s.energy+boost);s.favor=Math.min(100,s.favor+1);
 const paid=addLoot(s,7+6*builtRoom(s,11)+(wow?8:0)+(home!==undefined?14:0));
 toast((wow?'火候正好！':'出餐成功！')+'精力 +'+boost+(paid?'　+'+paid+' 币':''),'reward');signal('chime');
 return true
}
function spotCount(s){
 if(s.final)return 4+Math.min(8,Math.floor(s.extra.show.points/PROJECT_SIZE));
 return 1+Number(s.level>=1)+Number(s.level>=3)+Number(s.level>=5)
}
function spotLock(s,i){
 if(i<spotCount(s))return '已开放';
 if(i<4)return ROLES[[0,1,3,5][i]][0]+'开放';
 return '完成「'+VENUES[i-4][0]+'」开放';
}
function focusCamera(s,x,y){
 const f=s.extra.photo,i=f.spot;
 f.x=cap(x??SPOTS[i][2],.10,.9);f.y=cap(y??SPOTS[i][3],.14,.86);
 return true
}
function centered(s){
 const f=s.extra.photo,[,,x,y]=SPOTS[f.spot];
 return Math.abs(x-f.x)<.135&&Math.abs(y-f.y)<.225
}
function pickSpot(s,n){
 if(!Number.isInteger(n)||n<0||n>=spotCount(s))return false;
 s.extra.photo.spot=n;
 return s.extra.mods[4]?focusCamera(s):focusCamera(s,.5,.5)
}
function shoot(s){
 const f=s.extra.photo,i=f.spot;if(f.wait>0)return false;
 const good=centered(s),first=!f.taken[i];
 f.taken[i]++;f.clear[i]+=Number(good);f.shots++;f.good=good;f.wait=3-.6*builtRoom(s,10);
 const pay=addLoot(s,(first?18:0)+(good?12:5));
 stat(s,'photo');if(f.shots%2===0)stat(s,'club');
 if(good&&s.extra.mods[4])research(s,2);
 toast((first?'新照片！':'')+(good?'抓拍到小橘':'收下一张风景照')+(pay?'　+'+pay+' 币':''),'reward');signal('chime');return true
}
function showPoints(s,win){
 const d=s.d,b=s.extra.show;
 if(!s.final||b.complete)return 0;
 const effort=.30*d.t+.056*d.slack+.036*Math.min(70,d.work);
 const tactic=b.plan===1?Math.min(12,(d.m.club||0)*4):b.plan===2?Math.min(12,d.paperCount*6):4;
 const bonus=(win?9:0)+taskN(d)*1.5+Math.min(1,d.t/180)*(tactic+grads(s));
 const n=Math.floor((effort+bonus)*(s.extra.mods[6]?1.06:1))+(win&&s.extra.mods[7]?6:0);
 const play=Number(d.m.mentor||0)+Number(d.m.field||0)+Number(d.m.box||0);
 return capJourney(s,b,n+Math.min(5,play*2))
}
function guideStudents(s){
 const g=s.extra.group,graduates=[],d=s.d;
 if(s.own.lab)STUDENTS.forEach(([name,,kind],i)=>{
   if(!isEnrolled(s,i)||g.finished[i])return;
   const credit=(d.t>=90?2:1)+(d.paperCount?1:0)+Number(g.focus===i)+(d.m[kind]?3:0)+(d.tutorial===i?8:0)+studentBenefit(s,i);
   g.credit[i]=Math.min(CREDIT_MAX,g.credit[i]+credit);
   if(g.credit[i]===CREDIT_MAX){
    g.finished[i]=s.day;graduates.push(i);inc(s,5000)
   }
 });
 if(g.finished[g.focus]){
    const id=STUDENTS.findIndex((v,i)=>isEnrolled(s,i)&&!g.finished[i]);if(id>=0)g.focus=id
 }
 return graduates
}
function campusSettle(s,win){
 const b=s.extra.show;
 s.extra.breaks+=s.d.breaks;
 if(s.final&&!b.complete)inspectChapters(s);
 const graduates=guideStudents(s),before=spotCount(s),gain=showPoints(s,win);
 const stipend=inc(s,Math.floor(venueIncome(s)*(canLeave(s.d)?1:Math.min(1,s.d.t/shift(s.d).min))));
 b.points+=gain;
 directorEnd(s,win);
 const venue=spotCount(s)>before?spotCount(s)-5:-1;
 if(venue>=0){b.opened[venue]=s.day;inc(s,3000+venue*500)}
 if(b.points>=SHOW_TARGET&&!b.complete){b.complete=true;b.seen=false}
 return {gain,venue,stipend,graduates}
}
function refit(s,op,n){
 const b=s.extra.show,g=s.extra.group;
 if(op==='mod'){
  const row=CLUB_GEAR[n];if(!row||s.extra.mods[n]||s.level<row[2]||(n>=6&&!s.final))return false;
  if(!spend(s,row[1]))return false;
  s.extra.mods[n]=1;if(n===4)focusCamera(s);toast(row[0]+' 已安装','reward');return true
 }
 if(op==='upgrade'){
  if(n<0||n>=8||n+4>=spotCount(s)||b.built[n]||!spend(s,VENUES[n][3]))return false;
  b.built[n]=1;toast(VENUES[n][0]+'升级完成，'+VENUES[n][2],'reward');return true
 }
 if(op==='plan'&&n>=0&&n<3){b.plan=n;toast('已采用「'+PLANS[n][0]+'」方案');return true}
 if((op==='tutor'||op==='focusStudent')&&STUDENTS[n]&&isEnrolled(s,n)&&!g.finished[n]){
   if(op==='focusStudent'){g.focus=n;toast('接下来重点关注'+STUDENTS[n][0]+'的课题');return true}
   if(s.d.tutorial>=0)return false;
   s.d.tutorial=n;g.tutorials++;toast('已给'+STUDENTS[n][0]+'答疑，下班时培养进度 +'+(friendPerk(s,5)?10:8),'reward');return true
 }
 return false
}
const venueIncome=s=>sum(s.extra.show.built)*320+(s.extra.show.built[7]?1500:0);
function extraTick(s,dt){
 const a=s.d.app;
 growTick(s,dt);
 if(s.extra.photo.wait>0)s.extra.photo.wait=Math.max(0,s.extra.photo.wait-dt);
 if(a===13)pairTick(s,dt);
 if(a===14)swimTick(s,dt);
 if(a===16&&s.extra.diner.stage===1){
  let q=s.extra.diner;q.heat=(q.heat+dt*(s.mode===2?.83:.5))%2
 }
}
function extraEnter(s,a){
 if(a>=12)s.screen=1;else if(a>=2)s.screen=0;
 if(a===13&&!s.extra.memory.ids.length)dealPairs(s,6);
 if(a===15&&!s.extra.net.cells.length)layNet(s,3);
 if(a===17&&s.extra.mods[4])focusCamera(s);
 if(a===14&&s.extra.dive.active)s.extra.dive.grace=1.2
}
function extraAction(s,op,n){
 const z=s.extra;
 switch(op){
  case 'sow':return grow(s,n);
  case 'seed':if(canSow(s,n)){z.farm.seed=n;return true}return false;
  case 'pair':return flipPair(s,n);
  case 'deal':return dealPairs(s,n);
  case 'peek':return peekPairs(s);
  case 'dive':return swimStart(s);
  case 'swim':return swimSet(s,z.dive.to+n*.275);
  case 'turn':return turnNet(s,n);
  case 'newNet':return layNet(s,n);
  case 'ingredient':return prepFood(s,n);
  case 'serve':return dishDone(s);
  case 'local':z.diner.farm=!z.diner.farm;return true;
  case 'shoot':return shoot(s);
  case 'focusCat':return focusCamera(s);
  case 'spot':return pickSpot(s,n);
 }
 return false
}

// Positions 0–14 stay fixed so imported choices retain their meaning.
STORIES.push(
 ['门口的纸箱','门卫大叔','“你们实验室订了六个花盆，打算种点啥？”',['借来种草莓',2,22,'光是想到草莓牛乳，你就精神了。'],['给大家分一分',3,9,'大家决定一起开辟天台花园。']],
 ['电脑睡着了','工位邻居','“你写了半小时的字，显示器好像一直没开。”',['趴下歇一会儿',2,30,'醒来发现手臂上压出了一行回车键。'],['先整理思路',0,18,'在纸背画出了一个新点子。']],
 ['失物招领','小林','“捡到一副印着猫爪的牌，谁来认领？”',['算算翻牌概率',0,16,'验算用掉半本草稿纸，只差临床验证了。'],['叫大家来一局',5,15,'导师也参加了，战绩不便透露。']],
 ['湖底的闪光','钓鱼社','“今天水底亮晶晶的，像一盒星星。”',['捞一个看看',6,65,'你捡到了社长上周掉的零钱包，领了酬金。'],['做个观测记录',0,16,'原来是小鱼们一起翻了个身。']],
 ['一块留白','导师','“今天的汇报很不错。最后一页怎么空着？”',['留给提问',1,8,'导师翻出三页准备好的问题。'],['留给明天',7,24,'导师笑了，让你先去吃饭。']],
 ['晚霞预告','师妹','“窗外的云像一条橘色大鱼，快看！”',['放下键盘',2,24,'天空换了三种颜色，你慢慢伸了个懒腰。'],['喊导师一起看',4,3,'他顺口交代了接下来的巡查安排。']],
 ['猫咪试吃会','食堂阿姨','“小橘点了一份猫爪果冻，吃一口就跑了。”',['跟过去看看',3,10,'它把剩下的半份叼给了三花。'],['请它填问卷',0,21,'问卷上留下了五枚爪印，按满分计。']],
 ['天台夜谈','师兄','“听说你会接灯串。能不能帮忙修一下宿舍的灯串？”',['我搭把手',6,105,'灯串亮了，师兄请你吃了顿好的。'],['画一张电路图',0,22,'灯串在窗户上拼成了一只猫。']],
 ['风吹实验记录','同门','“天台上有张纸被吹走了，上面画满了萝卜。”',['沿着走廊找',5,19,'一路被当成认真巡楼的值班员。'],['翻出云端副本',1,9,'备份做得好，导师看了也点头。']],
 ['晨间加餐','实验室群','“花园里收了一篮子番茄，想怎么吃？”',['做一份沙拉',2,30,'清晨的第一口番茄带着阳光味。'],['送去隔壁组',3,10,'回礼是一把坐得特别舒服的椅垫。']],
 ['迎新摄影展','摄影社','“展厅还缺一张能代表校园生活的照片。”',['投稿工位全景',6,120,'评委最喜欢你那一摞用来垫屏幕的书。'],['拍下机房清晨',0,26,'一排开机画面给了你研究灵感。']],
 ['神秘快递','学院前台','“有个包裹寄给窗边认真装忙的同学。”',['当面签收',4,3,'是一面能看清走廊的镜子。'],['让小林代收',7,28,'导师正好去前台问这件包裹的来历。']],
 ['展板的第一行','学生代表','“研究所简介最后一个字总是换行，怎么办？”',['删掉形容词',0,30,'读完一遍，你顺手给自己的摘要也减了半页。'],['画只小猫补空位',3,15,'小猫成了开放日最受欢迎的贴纸。']],
 ['午睡公约','小林','“午饭后能不能把组会推迟半小时？”',['全组休息一会儿',2,38,'醒来再开会，大家比平时早散了二十分钟。'],['换到楼下小教室',6,260,'小教室不用租音箱，省下了一笔场地费。']],
 ['办公室来访','导师','“现在你自己带学生，还会切论文吗？”',['给学生教快捷键',1,12,'导师悄悄记下了两条。'],['一起去校园湖',7,35,'导师正在专心研究新浮漂。']],
 ['迟到的毕业照','往届学生','“我回来了，去年没赶上拍合照，能补一张吗？”',['喊大家来钟楼',3,15,'每张照片里都有人闭眼，只有三花全程盯着镜头。'],['去看看老工位',5,28,'抽屉里还放着当年的便签。']],
 ['烘焙试吃','食堂阿姨','“第一批面包刚出炉，给开放日选个口味吧。”',['尝尝全麦的',2,34,'比上一次试吃的松软多了。'],['替大家统计预订',6,380,'预售单排了好几页，烤箱有得忙了。']],
 ['给新生的留言','导师','“展览最后放一面留言墙，你想写什么？”',['记得给自己放假',3,16,'下面多了几百个画得歪歪扭扭的赞。'],['欢迎来我工位坐坐',7,40,'导师带着一群小朋友去参观其他展厅了。']]
);
const LETTER_TASKS=[
 ['给钟楼的下午茶','小林','天台的第一批果子熟了，带点下午茶去分给社团的伙伴吧。',['harvest',6,12,'收获作物'],['serve',2,16,'食堂出餐'],'那架纸飞机飞过了钟楼。你还记得吗，第一次开组会，我们俩都走错了门。'],
 ['湖畔的集合照','钓鱼社','社团要做一本湖畔观察日记，能帮忙存点鱼获和照片吗？',['fish',5,2,'钓到小鱼'],['photo',3,17,'拍摄照片'],'我们约好了，每年春天回来看一次湖边的柳树，也顺便看看彼此。'],
 ['窗边的旧书','图书馆老师','有一批笔记需要归档，先配对书签，再按顺序整理段落吧。',['match',16,13,'配成一对'],['edit',6,0,'整理论文段落'],'你常坐的那排窗台上，已经有新生摊开了本子。第一行也是今天的日期。'],
 ['机房开放周','值班助教','要给新同学演示数据处理和连线游戏，来试一试吧。',['data',3,1,'归档数据'],['circuit',2,15,'接通灯串'],'你留下的演示程序还在用。每次接通，大家都会跟着灯闪一下眼睛。'],
 ['草莓实验课','阿柚','试试用收获的果子给奶茶店换一份春季菜单。',['harvest',18,12,'收获作物'],['mix',25,4,'合成奶茶'],'新品在校园里很受欢迎。杯套上印着你写的那句，半糖，少冰，早点下班。'],
 ['午后点歌台','广播站','电台想收集听众来信和小猫短片，给大家做一期午休专题。',['chat',9,5,'回复消息'],['like',8,11,'点赞猫片'],'你说的那句“今天过得不错”，在下课铃声之后，传到了校园每个角落。'],
 ['义卖第一炉','猫咪主厨','面包房的慈善周快到了，请帮厨也来试试我们的募捐小游戏。',['treasure',28,14,'打捞宝物'],['serve',9,16,'食堂出餐'],'第一只面包外皮烤得脆脆的。我给你留了一块，记得趁热吃。'],
 ['给新生的菜园','温室管理员','收下天台的新作物，再把栽培记录整理好。',['harvest',30,12,'收获作物'],['edit',12,0,'整理论文段落'],'你种的番茄已经比我高了。等下一批熟了，一起吃顿番茄炒蛋吧。'],
 ['课题组接力赛','体育委员','来操场参加趣味接力赛，跑完一圈还有翻牌挑战。',['travelled',850,3,'跑酷米数'],['match',24,13,'配成一对'],'最后一棒是导师跑的。那张大家挤在终点给他加油的照片，我洗了两份。'],
 ['夜市灯火','学生会','为社团夜市接好灯串，再布置两台深海寻宝游戏机。',['circuit',4,15,'接通灯串'],['treasure',40,14,'打捞宝物'],'夜市收摊了，灯串还亮着。第一年摆摊的同学，已经是今年的组织者了。'],
 ['工坊小车赛','实践课助教','帮学生校对线路图，跑几组数据，看看模型小车的转弯半径。',['circuit',6,15,'接通灯串'],['data',6,1,'归档数据'],'大家为小车绕开椅子鼓了掌。下次再试着绕过趴在地上的三花。'],
 ['留给明天的工位','导师','展厅开门了，记得请大家吃顿饭，再把合影带给老同门。',['serve',12,16,'食堂出餐'],['photo',4,17,'拍摄照片'],'那架纸飞机落到了展厅门口。写着你名字的那一面，刚好朝上。']
];
const letterIndex={};
LETTER_TASKS.forEach((row,i)=>row.slice(3,5).forEach(([key,max],j)=>{
 (letterIndex[key]??=[]).push([i,j,max])
}));
const letterDone=(s,i)=>LETTER_TASKS[i].slice(3,5).every((v,j)=>s.extra.mail.progress[i][j]>=v[1]-1e-6);
const cardPay=i=>[95,310,1600,3600,4800,6000,7200,8500,10000,12000,16000,30000][i];
function taskLetters(s,key,n){
 const options=letterIndex[key];if(!options)return;
 const m=s.extra.mail,count=spotCount(s);
 for(let [i,j,max] of options){
   if(i>=count||m.days[i]||m.progress[i][j]>=max)continue;
   m.progress[i][j]=Math.min(max,m.progress[i][j]+n);
   if(m.progress[i][j]>max-1e-6)m.progress[i][j]=max
 }
}
function deliverLetters(s){
 const m=s.extra.mail,closed=[];
 for(let i=0;i<spotCount(s);i++){
  if(!m.days[i]&&letterDone(s,i)){
   m.days[i]=s.day;inc(s,cardPay(i));closed.push(i)
  }
 }
 return closed
}

/* The work day belongs to a role at clock-in. Promotion during settlement
   never changes that day's clock. Shift 2 is the original preview in progress. */
const SHIFTS=[
 {start:540,min:120,end:180}, // 09–17 · optional until 21
 {start:540,min:180,end:210}, // 09–21 · optional until 23
 {start:360,min:180,end:270}
];
const shift=d=>SHIFTS[d.shift??2];
const clockAt=(t,d)=>hm(shift(d).start+minOf(Math.min(t,shift(d).end)));
const canLeave=d=>d.t>=shift(d).min-1e-6;
const fullSlack=d=>d.slack>=TARGET-1e-6;
const percentSlacking=d=>d.t>0?Math.min(100,Math.round(d.slack/d.t*100)):0;
const shiftLabel=d=>clockAt(0,d)+'–'+clockAt(shift(d).end,d);
const leaveAt=d=>clockAt(shift(d).min,d);
const dayGrade=d=>['C','C','B','A','S','SS','SSS'][Math.min(6,Math.floor(minOf(d.slack)/120))];
const tierPay=s=>[.45,.72,1,1,1,1,1,1][s.level];
const payPerQuest=s=>Math.round(50*tierPay(s));
const salary=s=>[54,88,140,175,202,230,265,300][s.level];
const walletCap=s=>[80,150,250,400,600,800,1000,1500][s.level];
const scholarScore=d=>Math.min(1,(Math.min(d.work,25)+Math.min(1,d.m.data||0)*12+Math.min(1,d.m.edit||0)*6+d.paperCount*20)/25);
function payslip(s,win,points,tasks){
 const d=s.d,completion=canLeave(d)?1:cap(d.t/shift(d).min,.1,1),rate=tierPay(s);
 const overtime=Math.max(0,d.t-shift(d).min)/HOUR;
 const ratio=percentSlacking(d)/100,work=scholarScore(d);
 const base=Math.floor(salary(s)*(1+skill(s,10)*.07)*(completion+overtime*.055));
 const perf=Math.floor(rate*(points/14+ratio*22+work*20));
 const quest=tasks*payPerQuest(s);
 const interest=Math.floor((passive(s)+(s.teamMode===2?teamN(s)*125:0))*(completion+overtime*.05));
 // XP scales primarily with time spent at the desk. A balanced day earns
 // a small bonus, with no requirement to finish optional achievements.
 const honors=Math.max(1,Math.floor(d.t*((win?.373:.288)+.042*ratio+.023*work)+
    tasks*1.5+Math.min(2,d.evades)+(d.m.conference||0)*2));
 return {base,perf,quest,interest,honors}
}
function lifeState(){
 return {
  v:1,pinned:-1,pageRest:false,clockOut:false,perks:arr(15),skin:0,title:0,look:0,decor:arr(12),route:0,ride:0,theme:0,
  waters:waterState(),journal:journalState(),camp:campState(),records:recordState()
 }
}
function morning(s){
 const d=s.d;
 d.shift=Number(s.level>0);d.canGo=false;d.workedOut=false;d.perkShield=false;
 d.researchPeak=0;d.samePage=0;d.lowWork=0;d.lastRevision=0;
 d.storyAt=d.shift?[40+pick(s,14),113+pick(s,16)]:[39+pick(s,10),79+pick(s,12)];
 if(s.life.camp.tour>0)d.trip=24;
 d.tip+=s.life.decor[3];if(s.life.decor[8])s.life.journal.samples=Math.min(99,s.life.journal.samples+1);
 if(s.life.ride===1)s.energy=Math.min(100,s.energy+8);
 if(s.life.ride===2)d.tip+=2;
 if(s.life.ride===3)d.trip+=18;
 directorStart(s);
}
function afternoon(s,dt){
 const d=s.d;
 if(d.app===0){
   if(d.t-d.lastRead<dt+.0001)d.samePage=0;
   d.samePage+=dt;d.researchPeak=Math.max(d.researchPeak,d.samePage)
 }else d.samePage=0;
 if((d.app===0||d.app===1)&&s.energy<25)d.lowWork+=dt;
 if(d.m.schedule&&shift(d).end-d.t<=.25&&!d.m.slides)academicAction(s,'slides',0);
 if(canLeave(d)&&!d.canGo){
   d.canGo=true;toast('到点啦！可以下班，也能继续到 '+clockAt(shift(d).end,d),'reward');signal('important')
 }
}
function semesterEnd(s,win){
 const d=s.d,r=s.life.records;
 tallyRecords(s,win);
 const review=reviewDay(s),news=campDay(s,win),trophy=anglingDay(s);
 return {review,news,trophy}
}
function extrasAction(s,k,n){
 if(s.summary||s.story)return false;
 switch(k){
 case 'followGoal':if(ACH[n]&&!s.badges[n]){
    s.life.pinned=s.life.pinned===n?-1:n;
    toast(s.life.pinned===-1?'已取消追踪':'已放进「任务」，可跨天追踪');return true
   }return false;
 case 'wallStyle':if(n>=0&&n<=18&&styleUnlocked(s,n)){s.life.theme=n;s.field.abroad.wall=-1;toast('已换上桌面壁纸');return true}return false;
 case 'pageRest':s.life.pageRest=!s.life.pageRest;return true;
 case 'schedule':if(s.day%7||s.d.m.slides)return false;s.d.m.schedule=s.d.m.schedule?0:1;return true;
 case 'clockOut':
   s.life.clockOut=!s.life.clockOut;if(s.life.clockOut)s.quickFinish=false;return true;
 case 'learn':return learn(s,n);
 case 'respec':if(!sum(s.life.perks))return false;
   s.life.perks.fill(0);toast('技能点已全部返还，可重新分配');return true;
 case 'setSkin':case 'setTitle':case 'setLook':return wear(s,k,n);
 }
 return waterOrder(s,k,n)||academicAction(s,k,n)||campAction(s,k,n)
}


/* Indices 0..15 always refer to their original species, even in the new
   six-water atlas. Habitat order is separate from the storage index. */
FISH.push(
 '银鳞鲫','红尾青鳉','桃花琉金','墨龙睛','丹顶珍珠','霞光蝶鲤','黄颡鱼','铜鳊',
 '草鱼','胖头鲢','赤鳍鲈','乌鳢','云纹鳜','紫金鲟','彩虹鳟','白玉龙鲤',
 '小河虾','溪泥鳅','蓝纹白条','岩斑虾虎','金须鲶','樱桃鳟','焰尾红点鲑','蓝条太阳鱼',
 '红斑鲑','青梭鱼','黑带射水鱼','河口红蟹','奶油比目鱼','流光鳗','碧斑鲈','宝石鲟',
 '蓝倒吊','珊瑚海马','绿海龟','橙鳍鹦嘴鱼','薄荷神仙鱼','蜜橙海星','丁香水母','金枪鱼',
 '蓝旗鱼','银带皇带鱼','灯笼鮟鱇','珍珠鹦鹉螺'
);
const LAKES=[
 ['校园人工湖',0,[0,1,2,16,17,18,19,20,5,21],'校园湖','图书馆的倒影下，一群金鱼在等晚课的铃声。'],
 ['后山水库',1,[22,23,24,25,26,27,28,29,30,31],'水库','风掠过老栈桥，大鱼喜欢躲在堤坝的阴影里。'],
 ['城郊溪流',2,[32,33,34,35,36,37,38,39,40,14],'溪流','水很清，鹅卵石缝里藏着脾气不小的小家伙。'],
 ['江边码头',3,[41,42,43,44,45,46,4,8,11,47],'江边','等渡轮驶过，缆绳下面会闪起银光。'],
 ['海滨度假村',4,[3,6,7,48,49,50,51,10,52,15],'海滨','退潮时的珊瑚礁像翻开的彩色画册。'],
 ['海洋研究基地',6,[53,54,55,56,57,58,59,9,13,12],'基地','登上观测船，记录海里的大朋友。遇到它们时只拍照。']
];
const kindsIn=(s,i)=>LAKES[i][2].filter(k=>s.catches[k]>0).length;
const fishIcon=i=>i>=60?extraFishIcon(i):['f','w','y','z'][Math.floor(i/16)]+(i%16);
const TIERS=['普通','优良','稀有','鱼王'];
const WEATHER=['晴天','多云','小雨','微风'];
const TIMES=['上午','午后','傍晚','夜间'];
const TOURNAMENTS=['春水杯','夏荷杯','秋风杯','冬阳杯'];
const BAIT=[['素饵','a2',0,-1],['蚯蚓','z12',10,1],['玉米','z13',12,2],['面包','z14',14,4],['虾仁','z15',18,6]];
const TANKS=[['桌面鱼缸',1,0],['水草缸',3,780],['全景缸',5,8800],['生态展缸',8,82000]];
const AQUA=[['细沙',0],['睡莲',380],['珊瑚',2600],['沉木',6800]];
const pondOf=[],sizeOf=[],typeOf=[],appetite=[],timePref=[],weatherPref=[];
LAKES.forEach((row,j)=>row[2].forEach((id,k)=>{
 pondOf[id]=j;typeOf[id]=k<4?0:k<7?1:k<9?2:3;
 sizeOf[id]=[225,380,580,250,110,450,900,1400,2250,3100][k]*(1+j*.7);
 appetite[id]=1+(k+3*j)%4;timePref[id]=(k+j*2)%4;weatherPref[id]=(3*k+j)%4
}));
Object.assign(sizeOf,{
 0:95,1:45,2:660,3:145,4:900,6:230,7:340,8:45,9:13500,10:710,12:88000000,13:21900,17:13,19:145,20:160,
 24:4800,25:6200,32:26,33:28,34:46,35:19,39:385,42:220,43:285,48:360,49:65,50:15500,52:185,53:143,
 55:5400,56:8200,57:13000,59:1350
});
function waterState(){
 return {pity:arr(LAKES.length),dry:arr(LAKES.length),best:arr(FISH.length),shine:arr(FISH.length),baits:[0,6,4,2,2],lure:0,last:0,gloss:false,pb:false,novel:false,used:0,
  miss:0,tried:arr(5),tank:0,others:[],decor:0,ornaments:[1,0,0,0],
  contest:{last:0,weights:[0,0,0],medals:arr(3),cups:arr(4),record:0}}
}
const water=s=>s.life.waters;
const tagWeight=g=>g>=1000000?(g/1000000).toFixed(2)+' t':g>=1000?(g/1000).toFixed(2)+' kg':g+' g';
const localHour=d=>Math.floor((shift(d).start+minOf(d.t))/60);
const fishTime=d=>localHour(d)<12?0:localHour(d)<16?1:localHour(d)<19?2:3;
const weather=s=>(Math.floor(s.day*1.7)+seasonId(s)*2+Math.floor(s.day/5))%4;
const challengeWeek=s=>weekId(s)%3===1;
const teamSeason=s=>TOURNAMENTS[seasonId(s)];
const bonusPity=s=>friendPerk(s,3)?12:15;
const royalty=s=>LAKES.slice(0,6).filter(([,,ids])=>s.catches[ids[9]]).length;
const allRoyals=s=>LAKES.filter(([,,ids])=>s.catches[ids.at(-1)]).length;
const isShiny=(s,n)=>!!water(s).shine[n];
const rareCount=s=>s.catches.reduce((a,n,id)=>a+(typeOf[id]===2?n:0),0);
function fishChances(s,lake,lure){
 const king=LAKES[lake][2].at(-1),match=appetite[king]===lure;
 const luck=.004*builtRoom(s,5)+.008*Number(ownsGift(s,10))+.01*Number(s.field.pond===lake)+Number(s.own.rod)*.006+skill(s,3)*.002+(match?.009:0);
 const royal=.02+luck+(weather(s)===weatherPref[king]?.006:0)+(fishTime(s.d)===timePref[king]?.006:0);
 const rare=.13+.033*Number(ownsGift(s,10))+Number(s.own.rod)*.035+skill(s,3)*.008+(lure?.018:0);
 return [.70-rare-royal,.30,rare,royal]
}
function chooseCatch(s,lake,lure){
 const w=water(s),ids=LAKES[lake][2],fresh=ids.slice(0,-1).filter(id=>!s.catches[id]);
 // Bad luck protection counts successful landings only. Failed casts never
 // spend the guarantee. Matching the weather or the hour is optional.
 if(w.dry[lake]>=54)return ids.at(-1);
 if(s.field.glow[lake]>=119&&ids.every(id=>s.catches[id])){
   const missing=ids.filter(id=>!w.shine[id]);if(missing.length)return missing[pick(s,missing.length)]
 }
 if(s.field.classroom.tandem&&fresh.length&&random(s)<.28)return fresh[pick(s,fresh.length)];
 if(royalty(s)>=6&&w.miss>=89&&ids.some(i=>!w.shine[i]&&typeOf[i]<3)&&!fresh.length){
   const pool=ids.filter(i=>!w.shine[i]&&typeOf[i]<3);return pool[pick(s,pool.length)]
 }
 if(w.pity[lake]>=bonusPity(s)-1&&fresh.length)return fresh[pick(s,fresh.length)];
 let tier=0,r=random(s),p=fishChances(s,lake,lure);
 while(tier<3&&r>=p[tier])r-=p[tier++];
 const group=ids.filter(id=>typeOf[id]===tier);
 const weights=group.map(id=>(1+(appetite[id]===lure?1.75:0)+(fishTime(s.d)===timePref[id]?.6:0)+(weather(s)===weatherPref[id]?.6:0))*
        (!s.catches[id]&&w.pity[lake]>6?1.55:1));
 let x=sum(weights)*random(s);
 return group.find((id,j)=>(x-=weights[j])<=0)??group[0]
}
function castLine(s){
 const f=s.fishing,w=water(s);
 let lure=w.baits[w.lure]?w.lure:0;
 if(lure)w.baits[lure]--;
 w.used=lure;w.tried[lure]++;if(lure&&!w.baits[lure])w.lure=0;
 f.phase=1;f.wait=1.7+random(s)*2.5;f.result=-1;
 f.which=chooseCatch(s,f.lake,lure);return true
}
function landFish(s){
 const w=water(s),f=s.fishing,i=f.which,l=pondOf[i],tier=typeOf[i];
 f.result=i;f.phase=3;f.streak++;
 w.novel=!s.catches[i];w.pity[l]=w.novel?0:w.pity[l]+1;w.dry[l]=tier===3?0:w.dry[l]+1;
 const fullLake=LAKES[l][2].every(id=>s.catches[id]);
 const forced=fullLake&&s.field.glow[l]===119&&!w.shine[i];
 if(fullLake)s.field.glow[l]=forced?0:Math.min(119,s.field.glow[l]+1);
 const weight=Math.round(sizeOf[i]*(.35+.82*random(s)+.44*random(s)));
 w.last=weight;w.pb=!!w.best[i]&&weight>w.best[i];w.best[i]=Math.max(w.best[i],weight);
 w.gloss=random(s)<.012+skill(s,3)*.002+.012*Number(ownsGift(s,10))+.006*Number(s.field.pond===l)||w.miss>=89||forced;
 if(s.field.classroom.tandem>0){
    const u=s.field.classroom;u.tandem--;u.paired++;water(s).baits[1+u.paired%4]++;research(s,3)
 }
 if(w.gloss){w.shine[i]++;w.miss=0}else w.miss++;
 s.catches[i]++;s.creel[i]++;s.stats.fish++;stat(s,'fish');
 if(challengeWeek(s)){
   const c=w.contest;
   // The cup uses relative size, so the first lake can win it as well.
   const pts=Math.round(weight/sizeOf[i]*60+tier*5);
   c.weights=[...c.weights,pts].sort((a,b)=>b-a).slice(0,3)
 }
 const n=addLoot(s,3+l*2+tier*2);
 w.lastPay=n;
 signal('fishCard',(w.gloss?'闪光！':w.novel?'新图鉴！':w.pb?'新纪录！':'')+FISH[i]+' · '+tagWeight(weight)+(n?'  +'+n+' 币':''));
 if(s.own.bowl&&s.aquarium===-1)s.aquarium=i
}
function anglingDay(s){
 if(!challengeWeek(s)||s.day%7!==0)return null;
 const c=water(s).contest,score=sum(c.weights);
 c.weights=[0,0,0];c.last=score;c.record=Math.max(c.record,score);
 if(!score)return null;
 const rank=score>=240?2:score>=175?1:0,season=seasonId(s);
 c.medals[rank]++;c.cups[season]=Math.max(c.cups[season],rank+1);
 const pay=inc(s,Math.round((80+65*s.level)*(1+rank)*tierPay(s)));
 water(s).baits[1+season]+=6;
 return {score,rank,season,pay}
}
const tankFish=s=>s.aquarium<0?[]:[s.aquarium,...water(s).others];
const tankIncome=s=>!s.own.bowl?0:Math.min(90,4*s.catches.filter(Boolean).length)+[0,24,85,430][water(s).tank]+sum(water(s).ornaments)*5-5;
function showFish(s,n){
 if(!s.own.bowl||!s.catches[n])return false;
 let list=tankFish(s);
 if(list.includes(n)){
  list=list.filter(i=>i!==n);toast('已放回图鉴，随时可再展示')
 }else{
  list.unshift(n);list.length=Math.min(list.length,TANKS[water(s).tank][1]);toast('鱼缸里住进了'+FISH[n])
 }
 s.aquarium=list[0]??-1;water(s).others=list.slice(1);return true
}
function waterOrder(s,k,n){
 const w=water(s);
 if(k==='lure'&&BAIT[n]&&(!n||w.baits[n])){w.lure=n;toast('下次抛竿使用'+BAIT[n][0]);return true}
 if(k==='baitBuy'||k==='baitGrow'){
   const row=BAIT[n];if(n===0||!row)return false;
   if(k==='baitGrow'){
     const f=s.extra.farm;if(!f.stock[row[3]])return false;
     f.stock[row[3]]--
   }else if(!spend(s,row[2]))return false;
   w.baits[n]+=8;w.lure=n;toast(row[0]+' +8，下次抛竿自动使用');return true
 }
 if(k==='tankSize'&&s.own.bowl&&n===w.tank+1&&TANKS[n]&&spend(s,TANKS[n][2])){w.tank=n;toast('可以展示 '+TANKS[n][1]+' 条鱼啦');return true}
 if(k==='ornament'&&s.own.bowl&&AQUA[n]){
  if(!w.ornaments[n]&&!spend(s,AQUA[n][1]))return false;
  w.ornaments[n]=1;w.decor=n;return true
 }
 return false
}

/* One click on a regular journal keeps the relaxed loop. Optional journals
   have actual queues and revisions. A returned manuscript is never discarded. */
// name, minimum role, review days, first-pass %, fee multiplier, citations
const JOURNALS=[
 ['普通刊',0,0,100,1,1],['四区',0,1,76,1.5,3],['三区',1,2,65,2,6],
 ['二区',2,2,53,2.6,11],['一区',3,3,40,3.6,18],['顶刊',4,4,25,5,32]
];
const REPLIES=[
 ['图一的误差线好像猫胡须，请补一个图例。','给图补上图例','附上原始表格'],
 ['这个模型能判断今晚有没有夜宵吗？','说明适用范围','展示一次预测'],
 ['请解释为何试验组的咖啡比对照组多一杯。','补充随机分组','加上咖啡记录'],
 ['第三段有四个“最后”，到底哪段最重要？','精简段落','改画流程图'],
 ['建议引用本刊刚发表的《周五下午的引力》。','整理参考文献','讨论相关工作'],
 ['请增加晴天和雨天的对照，猫在雨天更困。','做一次补充分析','解释样本分布'],
 ['附录第九页的坐标轴是猫爪印吗？','重导矢量图','检查图注'],
 ['有读者指出，午睡 20 分钟和 2 小时差别很大。','细分午睡时长','补充分组表']
];
const VERDICTS=['审稿中','小修','大修','退稿'];
function journalState(){
 return {target:0,samples:0,addData:true,queue:[],next:1,history:[],accepted:arr(6),cites:0,sent:0,
    edits:0,rejected:0,rescued:0,minor:0,major:0,perfect:0,impact:0,bonus:0}
}
const manuscriptPay=(s,study,j)=>Math.round((STUDIES[study][3]+(s.grants?35:0))*JOURNALS[j][4]*(s.level===0?.58:s.level===1?.82:1)*(1+skill(s,9)*.15));
const currentFee=s=>manuscriptPay(s,s.study,s.life.journal.target);
const verdictChance=(s,j,sample)=>j===0?100:Math.min(96,JOURNALS[j][3]+skill(s,7)*6+(sample?12:0)+(s.grants>0?4:0)+(s.life.camp.tour?6:0));
const reviewLength=(s,j)=>j?Math.max(1,JOURNALS[j][2]-(s.life.decor[6]?1:0)):0;
function publish(s){
 const field=STUDIES[s.study],q=s.life.journal,grade=q.target;
 if(s.rp+1e-6<field[2]||grade&&q.queue.length>=12)return false;
 const extra=!!(grade&&q.addData&&q.samples);
 const article={id:q.next++,title:field[4+(s.papers+q.queue.length)%3],study:s.study,grade,fee:currentFee(s),
     chance:verdictChance(s,grade,extra),sample:extra,due:s.day+reviewLength(s,grade),
     state:0,critic:0,revision:0,wasRejected:false};
 if(extra)q.samples--;
 q.sent++;s.rp=Math.max(0,s.rp-field[2]);
 if(grade===0)acceptPaper(s,article);
 else{
    q.queue.push(article);
    toast(JOURNALS[grade][0]+'已送审 · 第 '+article.due+' 天回信','reward')
 }
 signal('important');return true
}
function acceptPaper(s,m){
 const q=s.life.journal,bonus=inc(s,m.fee),old=s.papers;
 s.papers++;s.d.paperCount++;s.trust=cap(s.trust+5,0,100);
 q.accepted[m.grade]++;if(m.grade&&!m.revision)q.perfect++;
 if(m.wasRejected)q.rescued++;
 const cites=JOURNALS[m.grade][5];
 q.cites+=cites;q.impact+=cites;
 s.archive.unshift({day:s.day,title:m.title,study:m.study,number:old+1,grade:m.grade,edits:m.revision});
 s.archive.length=Math.min(120,s.archive.length);
 if(!s.d.done)toast('发表在'+JOURNALS[m.grade][0]+'！  +'+bonus+' 币','reward')
}
function respondPaper(s,m,fast=false){
 const q=s.life.journal;
 if(!m||!m.state||fast&&!q.samples)return false;
 if(fast)q.samples--;
 q.edits++;
 m.revision++;m.chance=100;m.due=s.day+(m.state===2&&!fast?2:1);
 if(m.state===3)m.wasRejected=true;
 m.state=0;
 if(!s.d.done)toast('修订已送达 · 第 '+m.due+' 天下班录用','reward');
 return true
}
function autoReview(s){
 const q=s.life.journal;
 for(let m of q.queue)if(m.state)respondPaper(s,m);
 if(s.rp>=STUDIES[s.study][2])publish(s)
}
function reviewDay(s){
 const q=s.life.journal,out={accept:0,revise:0,return:0,cites:0,auto:s.autoSubmit};
 for(let i=q.queue.length-1;i>=0;i--){
  const m=q.queue[i];if(m.due>s.day||m.state)continue;
  const r=random(s)*100;
  if(r<m.chance||m.revision){
    acceptPaper(s,m);out.accept++;q.queue.splice(i,1);
    q.history.unshift([s.day,m.grade,0,m.study,m.revision]);continue
  }
  m.critic=pick(s,REPLIES.length);
  const x=(r-m.chance)/(100-m.chance);
  m.state=x<.52?1:x<.86?2:3;
  if(m.state===3){out.return++;q.rejected++;m.wasRejected=true}
  else{out.revise++;if(m.state===1)q.minor++;else q.major++}
  q.history.unshift([s.day,m.grade,m.state,m.study,m.critic]);
  if(s.autoSubmit)respondPaper(s,m)
 }
 q.history.length=Math.min(q.history.length,20);
 if(s.day%7===0&&q.impact>0){
   const n=Math.ceil(Math.sqrt(q.impact)*(1+.17*skill(s,8))*(s.life.camp.tour?1.3:1));
   q.cites+=n;out.cites=n
 }
 return out
}
function academicAction(s,k,n){
 const q=s.life.journal;
 if(k==='journal'&&JOURNALS[n]&&s.level>=JOURNALS[n][1]){
  q.target=n;toast('下一篇投向'+JOURNALS[n][0]);return true
 }
 if(k==='sample'){q.addData=!q.addData;return true}
 if(k==='revise'||k==='attach')return respondPaper(s,q.queue.find(m=>m.id===n),k==='attach');
 if(k==='slides'&&s.day%7===0&&!s.d.m.slides){
  const d=s.d;
  stat(s,'slides');if((shift(d).end-d.t)*4<=1.0001)stat(s,'clutchSlides');
  research(s,12);s.trust=Math.min(100,s.trust+4);toast('幻灯片已交 · 科研 +12，信任 +4');return true
 }
 return false
}

/* Optional skills. The three final perks only require points in their own
   branch. Resetting does not restore a spent daily shield or a daily action. */
const SKILLS=[
 ['听声辨位','g3','每级延长 0.32 秒查岗预警。'],['悄悄切屏','g2','每级减慢 16% 摸鱼时的怀疑增长。'],
 ['会休息','a9','每级提高 25% 日常娱乐回精速度。'],['读懂鱼漂','a2','每级提高稀有鱼、鱼王、闪光机会。'],
 ['神秘搭档','g4','每天有一次自动掩护，查岗后帮你切回来。'],
 ['文献速读','a0','每级增加 9% 阅读和团队科研效率。'],['批量运算','g8','每级缩短 10% 跑数据用时。'],
 ['写好摘要','a1','每级增加 6 个百分点的一次录用率，最高 96%。'],['学术传播','p1','每级提高 17% 每周引用增长。'],
 ['优秀作者','a14','新投论文的稿费提高 15%。'],
 ['谈薪高手','g12','每级基本工资增加 7%。'],['集体采购','a12','每级减少 3% 工位和房产购置费。'],
 ['精打细算','g15','每级增加 4% 固定收入。'],['分工协作','p10','每级提高 10% 同门科研效率。'],
 ['长期眼光','a7','校内合作到期时，分红增加一半。']
];
const skill=(s,i)=>s.life.perks[i];
const pointsEarned=s=>Math.min(39,1+s.level*2+Math.floor(sum(s.badges)/5));
const freePoints=s=>pointsEarned(s)-sum(s.life.perks);
const skillLimit=i=>i%5===4?1:3;
const prerequisite=(s,i)=>sum(s.life.perks.slice(i-i%5,i))>=[0,1,2,3,6][i%5];
function learn(s,i){
 if(!SKILLS[i]||freePoints(s)<1||!prerequisite(s,i)||skill(s,i)>=skillLimit(i))return false;
 s.life.perks[i]++;toast(SKILLS[i][0]+'升到 '+s.life.perks[i]+' 级','reward');return true
}
const pendingFees=s=>campusRank(s)>=4?0:(s.field.solo?0:50000)+(s.field.grand?0:100000);
const shopCost=(s,row)=>Math.round(row[2]*(row[7]<2?1-.03*skill(s,11):1))+(row[0]==='base'?pendingFees(s):0);
const FRIENDS=[
 ['小林','卷王师兄','edit',0,'整理 5 段论文',5,'主动科研 +12%','帮我看看这几段是不是有点绕？','来，拆成短句','先画个思维导图','你删掉三句“众所周知”，这下终于看懂了。','原来我一直在绕圈，好在咱们画出来了。','读研第一年，我每次离开工位都不敢关屏幕。你来以后我才知道，大家愿意一起出去吃饭，也愿意等我。'],
 ['阿柚','摸鱼师姐','mix',4,'合成 12 次奶茶',12,'查岗预警 +0.35 秒','楼下第二杯半价，下午茶约吗？','芋泥，多加珍珠','点两杯去湖边','店员问我们，是不是想要两杯珍珠加一点茶。','周五的湖边比周二热闹多了，导师也在。','那天我说要请你喝奶茶，其实是看你闷闷不乐。谢谢你后来也常常喊我出去透气。'],
 ['米粒','干饭搭子','food',6,'成功拼单 4 次',4,'每份拼单额外 +8 币','今天一楼加了新窗口，冲不冲？','我来占位置','打包带给大家','你怎么每次都能找到靠窗的桌子？','师兄终于在饭凉之前把电脑关了。','我把熟悉的菜写成菜单，贴在你桌边。要是忙到不知道吃什么，就从第一行往下点。一天一行。'],
 ['大橘','钓鱼社长','fish',2,'钓到 10 条鱼',10,'非鱼王补缺保底减至 12 条','我能在你旁边钓一会儿吗？','来，用我的玉米','你教我看鱼漂吧','今天鱼没吃饱，倒是小鸭子吃得很开心。','水面一晃就提竿，别把树影当成鱼。','以前我只想钓到湖里最大的鱼。后来我发现，最想记住的是我们并排坐在长椅上、什么话也不用说的下午。'],
 ['小齐','电脑大神','data',1,'归档 4 组数据',4,'运算时间缩短 12%','这个任务能不能帮我跑一遍？','放后台慢慢算','试试并行计算','下次记得勾上自动存档，谁也说不准什么时候停电。','一杯咖啡的工夫，图已经画好了。','还记得一起在机房找了两个小时的那个逗号吗？我把它印在钥匙圈上了。以后毕业也不怕忘。'],
 ['小周','新生师弟','photo',17,'拍 5 张校园照',5,'学生答疑再加 2 点','迎新册缺张照片，哪儿好看？','去钟楼等夕阳','蹲在草丛拍猫','拍了三十张，只有一张每个人都睁眼了。','小橘在照片上比教学楼还大。','我带着新同学绕校园一圈，才发现自己已经会给人指路了。以后你忙的时候，迎新交给我吧。']
];
// Dialogues are unlocked by friendship. Keep today's exchange in the save
// even if a gift or a group chat moves the friendship to the next stage.
const LETTER_TALKS=[
 [
  ['我把组会稿子试讲给绿萝听了，它没什么意见。','我来当听众','带上我的仙人掌','你一举手，我才发现第一张图忘了写单位。','两个评委全票通过。仙人掌看起来有点尖锐。'],
  ['还记得你帮我拆短的那篇吗？收到录用信了！','把通知印出来','请大家吃夜宵','我把它贴在那张画满箭头的草稿旁边。','我们在烧烤摊给每个人都写了一段致谢。']
 ],
 [
  ['雨停了，咱们去找彩虹？','上天台','去操场','彩虹没找到，倒发现了一整排偷偷发芽的薄荷。','跑道的水洼里藏着半道彩虹，别踩！'],
  ['上回去湖边的照片洗出来了，背面写点什么？','记一次成功外出调研','下次还去','“调研成果：珍珠沉底，鸭子浮水。”导师给了个赞。','我留了一半空白，下次咱们把日期补上。']
 ],
 [
  ['食堂新出了番茄炒蛋味的包子。','我先试一口','咱俩对半分','你刚咬到番茄，鸡蛋从另一头掉了出来。','包子中间有道完美的分界线。咱俩换着吃吧。'],
  ['窗口阿姨问，毕业前最想再吃哪道菜？','入学那碗牛肉面','她的隐藏菜单','她记得你第一天来的时候没敢多要葱花。','原来隐藏菜单就是把咱们常点的菜拼在一起。']
 ],
 [
  ['老地方的长椅没了！','咱们去问问','坐在岸边等一会儿','后勤把它拉去刷漆啦，这回能坐三个人。','长椅坐着小推车回来了，还带了把遮阳伞。'],
  ['社团想给湖里那条老鲤鱼取个名。','叫它审稿人二号','就叫保安吧','难怪每次只咬一小口就退回来。','每天七点沿岸巡逻，周末也不休息。']
 ],
 [
  ['机房门口新贴了个纸条，猜写的什么？','记得保存','禁止泡面','“改完请保存。保存完请确认改的是哪个文件。”','差不多，是“禁止用服务器保温午饭”。'],
  ['咱们那个脚本被新生拿去用了。','补一页使用手册','看看他们改了什么','我把你写的“先别慌”放在了第一页。','多了个大大的下班按钮，点一下自动存好所有图。']
 ],
 [
  ['社团招新要挂一条横幅，帮我选选。','欢迎人类和猫咪','进来坐坐','今天第一位报名的是食堂门口的三花。','有个新生真的只想坐坐，后来成了我们的大摄影师。'],
  ['轮到我拍大家的毕业照了。你站哪儿？','给你留个位置','咱们一起按倒计时','我放好了三脚架。这回，我也在照片里。','那张全员跑向镜头的照片最好看，我拿它做封面了。']
 ]
];
function talkStage(s,i){
 const c=s.life.camp,stage=Number(c.bonds[i]>=16)+Number(c.bonds[i]>=36);
 if(c.last[i]===s.day&&c.talks[i]>=0)return c.talks[i]>>1;
 if(!stage||c.talks[i]<0||c.bonds[i]>=36&&c.bonds[i]<40||c.bonds[i]>=16&&c.bonds[i]<20)return stage;
 return ((c.talks[i]>>1)+1)%(stage+1)
}
const friendPerk=(s,i)=>s.life.camp.bonds[i]>=30;
const friendFinish=(s,i)=>s.life.camp.bonds[i]>=60;
const friendsMade=s=>s.life.camp.bonds.filter(n=>n>=60).length;
const ACTS=[
 ['社团招新','chat',3,5,'回复群聊 3 次','教室钥匙串上多了一枚新徽章。'],
 ['开学测验','edit',4,0,'整理 4 段论文','翻到背面才发现，最后一道题是给老师打分。'],
 ['春季运动会','travelled',500,3,'跑酷累计 500 米','跳远第一名三花，连奖牌都是鱼干形状的。'],
 ['奖学金评选','data',2,1,'归档 2 组数据','评委很喜欢你给图表配的那段说明。'],
 ['毕业合影','photo',3,17,'拍 3 张照片','倒计时最后一秒，导师跑进了镜头。'],
 ['暑期实践','harvest',8,12,'收获 8 株作物','天台送给食堂的蔬菜装了满满一筐。'],
 ['秋季学术周','circuit',2,15,'接通 2 组灯串','海报上亮起第一颗灯，楼下的小朋友都鼓起了掌。'],
 ['校友返校','food',3,6,'完成 3 次拼单','十年没来的师兄还是最喜欢那碗面。'],
 ['期末互助','match',12,13,'翻出 12 对卡片','把知识点做成卡片，没想到连老师都来玩了。'],
 ['年末聚餐','serve',4,16,'给猫咪做 4 份餐','最后一人也落座了，大家终于开动。'],
 ['结课答辩','data',4,1,'归档 4 组数据','第一张图里有个猫爪，老师问能不能把它留着。'],
 ['寒假值班','pet',6,8,'和小猫互动 6 次','宿舍楼空下来，小猫带你巡视了十二间屋子。']
];
const PROJECTS=[
 ['共建数据库','data','归档数据','科研',1],['校园市集','serve','猫咪食堂','经费',16],['社团招新','photo','校园摄影','学生',17]
];
const TRIPS=[
 ['邻校读书会',3,60,3,'一块白板，半天争论。回校前终于把选题写成了一句话。'],
 ['江城学术年会',4,160,5,'最佳海报放在咖啡机旁边。你的报告从早茶一直讲到了晚饭。'],
 ['海滨联合调研',6,320,7,'考察船靠岸时，学生的笔记已经写了整本。给老朋友们寄了些明信片。']
];
const PARTNERS=[
 ['校园文印店',2,3000,5,240,'a0'],['湖畔咖啡馆',3,20000,10,1800,'g1'],['校友书屋',5,150000,21,18500,'p2']
];
const DECOR=[
 ['护眼台灯',380,0,'v0','连续工作精力消耗减少 8%'],['午休靠垫',640,0,'v1','娱乐回精提高 15%'],
 ['通勤单车',1500,1,'v2','骑车上班多回 8 点精力'],['咖啡手冲壶',3600,1,'v3','每天多一次同门提醒'],
 ['林荫骑行卡',6500,2,'v4','沿河骑行多两次预警提示'],['专业屏幕',15800,2,'v5','后台每分钟多 1.2 点科研'],
 ['文印工作站',38000,3,'v6','分区期刊初审缩短一天，最少一天'],['专属车位',65000,4,'v7','开车到校，开局免查岗 72 分钟'],
 ['落地书墙',95000,4,'v8','每天带来一份额外数据样本'],['讨论圆桌',195000,5,'v9','团队课题每天多 1 点进度'],
 ['共享中庭',465000,6,'v10','课题组每日经费 +12'],['校友荣誉厅',920000,7,'v11','每次接待校友多得 2000 币']
];
const RIDES=[-1,2,4,7];
const ROUTES=[
 ['宿舍书桌',null],['湖畔小家','home'],['独立办公室','office'],['研究所大厅','dome']
];
const studentBenefit=(s,i)=>Number(s.life.camp.jobs[i]===2)*2+Number(s.d.tutorial===i&&friendPerk(s,5))*2+Number(s.life.camp.assistant===2);
const officeRate=s=>.02*s.life.decor[5]+.015*Number(s.life.camp.assistant===1)+.008*s.life.camp.jobs.filter(x=>x===0).length;
function lifestyleValue(s){
 let c=s.life.camp,w=water(s);
 return sum(s.life.decor.map((x,i)=>x*DECOR[i][1]))+sum(TANKS.slice(0,w.tank+1).map(r=>r[2]))+
  sum(w.ornaments.map((x,i)=>x*AQUA[i][1]))+sum(c.invest.map((x,i)=>x>0?PARTNERS[i][2]:0))
}
function campState(){
 return {
  bonds:arr(6),jobs:arr(4,-1),last:arr(6),talks:arr(6,-1),requests:arr(6),quests:arr(6),progress:arr(12),stamps:arr(12),
  week:0,investment:0,invest:arr(3),partners:arr(3),budget:0,tour:0,travel:arr(3),tourType:0,lectures:0,
  assistant:0,meeting:0,allocation:arr(3),completed:arr(3),program:0,visitors:0,days:0,presented:0
 }
}

const CONTACTS=[0,5,2,1,4,0,4,2,1,5,3,0];
function growBond(s,i,amount){
 const c=s.life.camp,before=c.bonds[i];
 c.bonds[i]=Math.min(60,before+amount);
 if(before<30&&friendPerk(s,i))toast(FRIENDS[i][0]+'愿意帮忙啦 · '+FRIENDS[i][6],'reward');
 if(before<60&&friendFinish(s,i))toast('收到来自'+FRIENDS[i][0]+'的手写信','reward')
}
function friendChat(s,i){
 const who=CONTACTS[i];
 if(who!=null)growBond(s,who,2)
}
function friendTasks(s,key,n){
 const c=s.life.camp,i=weekId(s),r=ACTS[i];
 if(c.week!==weekNum(s)&&r[1]===key)c.progress[i]=Math.min(r[2],c.progress[i]+n);
 FRIENDS.forEach((f,k)=>{
   if(f[2]===key&&!c.quests[k]){
     c.requests[k]=Math.min(f[5],c.requests[k]+n);
     if(c.requests[k]>=f[5]){
       c.quests[k]=s.day;growBond(s,k,12);toast(f[0]+'的小事完成了 · 亲密度 +12','reward')
     }
   }
 })
}
const PROJECT_GOAL=32;
const projectPeople=(s,n)=>s.life.camp.jobs.filter(id=>id===n).length;
function campDay(s,win){
 const c=s.life.camp,d=s.d,i=weekId(s);
 const day={calendar:-1,paid:0,share:0,projects:[],trip:-1,alumni:0,budget:0};
 if(c.progress[i]>=ACTS[i][2]&&c.week!==weekNum(s)){
    c.stamps[i]++;c.week=weekNum(s);c.progress[i]=0;
    day.calendar=i;day.paid=inc(s,Math.round((i===3?160:60)*tierPay(s)+s.level*28));
    growBond(s,i%6,3)
 }
 c.invest.forEach((due,k)=>{
   if(due&&due<=s.day){
     const row=PARTNERS[k];s.cash+=row[2];c.invest[k]=0;c.partners[k]++;
     const pay=inc(s,Math.round(row[4]*(skill(s,14)?1.5:1)));
     day.share+=pay;c.investment+=pay
   }
 });
 if(c.tour>0){
   c.tour--;if(!c.tour){
    const k=c.tourType;c.travel[k]++;day.trip=k;c.lectures++;
    research(s,20+10*k);s.life.journal.cites+=6+8*k
   }
 }
 if(s.level>=3){
   day.budget=(win?12:5)+Math.min(2,d.paperCount)*6+12*s.life.decor[10]+(s.grants>0?10:0);
   c.budget+=day.budget
 }
 if(s.own.lab){
   c.days++;
   for(let j=0;j<3;j++){
     const people=projectPeople(s,j);if(!people)continue;
     c.allocation[j]+=people+(d.m[PROJECTS[j][1]]?3:0)+(c.meeting===j+1?2:0)+s.life.decor[9]+Number(c.assistant===3);
     if(c.allocation[j]>=PROJECT_GOAL){
       c.allocation[j]-=PROJECT_GOAL;c.completed[j]++;day.projects.push(j);
       if(j===0){research(s,48);s.life.journal.cites+=10}
       if(j===1){c.budget+=90;day.budget+=90}
       if(j===2){inc(s,1250);s.favor=Math.min(100,s.favor+6)}
     }
   }
   c.meeting=0;
   if(s.day%28===0&&grads(s)>0){
     day.alumni=inc(s,500*grads(s)+2000*s.life.decor[11]);c.visitors+=grads(s)
   }
 }
 return day
}
function spendGrant(s,n){
 const c=s.life.camp;if(c.budget<n){toast('还差 '+(n-c.budget)+' 点课题经费','warn');return false}
 c.budget-=n;return true
}
function campAction(s,k,n){
 const c=s.life.camp,d=s.d;
 if(k==='private'){
   const i=n>>1,a=n%2,r=FRIENDS[i];
   if(!r||c.last[i]===s.day)return false;
   c.talks[i]=talkStage(s,i)*2+a;c.last[i]=s.day;growBond(s,i,4);
   s.favor=Math.min(100,s.favor+1);
   if(a)d.tip=Math.min(d.tip+1,7);else s.energy=Math.min(100,s.energy+5);
   return true
 }
 if(k==='invest'){
    const p=PARTNERS[n];
    if(!p||s.level<p[1]||c.invest[n]||!spend(s,p[2]))return false;
    c.invest[n]=s.day+p[3]-1;toast('合作已开始 · 第 '+c.invest[n]+' 天返本分红');return true
 }
 if(k==='decor'){
    const row=DECOR[n];if(!row||s.level<row[2]||s.life.decor[n]||!spend(s,row[1]))return false;
    s.life.decor[n]=1;if(RIDES.includes(n))s.life.ride=RIDES.indexOf(n);
    toast(row[0]+'已购入','reward');return true
 }
 if(k==='route'&&ROUTES[n]&&(!n||s.own[ROUTES[n][1]])){s.life.route=n;return true}
 if(k==='ride'&&n>=0&&n<=3&&(!n||s.life.decor[RIDES[n]])){
   s.life.ride=n;toast('从下个工作日开始生效');return true
 }
 if(k==='tour'){
    const row=TRIPS[n];
    if(!row||s.level<row[1]||c.tour||!spendGrant(s,row[2]))return false;
    c.tour=row[3];c.tourType=n;d.trip=Math.max(d.trip,d.t+24);
    toast('已前往'+row[0]+'，交流期间获得特邀审稿加成');return true
 }
 if(!s.own.lab)return false;
 if(k==='assign'){
   const who=Math.floor(n/4),j=n%4-1;
   if(who<0||who>3||!isEnrolled(s,who))return false;
   c.jobs[who]=j;toast(STUDENTS[who][0]+(j<0?'回到个人课题':'加入'+PROJECTS[j][0]));return true
 }
 if(k==='assistant'&&n>=0&&n<=3&&c.assistant!==n){
   if(n&&!s.life.camp.program&&!spendGrant(s,120))return false;
   if(n)c.program=1;c.assistant=n;return true
 }
 if(k==='meeting'&&PROJECTS[n]&&projectPeople(s,n)>0&&!c.meeting&&spendGrant(s,10)){
   c.meeting=n+1;c.presented++;toast('小组会开完了，项目今天多得 2 点进度');return true
 }
 return false
}
// Original story indices stay stable for exported saves and remembered answers.
STORIES.push(
 ['导师的语音','导师','“刚才归档的数据，你觉得哪里最值得讲？”',['讲最奇怪的点',0,16,'老师让你把它写进讨论部分。'],['先把图发过去',1,6,'导师回复的猫猫表情，居然跟你用的是同一套。']],
 ['加一把椅子','导师','“我陪你看一会儿。你想从哪里讲起？”',['看看审稿意见',0,20,'两人找到了更清楚的写法，留了份补充数据。'],['讲一讲计划',7,22,'导师去楼下帮你借投影仪了。']],
 ['十分钟后组会','同门','“隔壁组刚好也在，要不要一起汇报？”',['分享屏幕',1,8,'你把图表讲得很清楚，没想到全场只问了一个问题。'],['先去摆椅子',3,8,'会议室不够坐，大家决定改成站会。']],
 ['今天的免打扰','导师','“去外地开会了，你们自己排进度。”',['一路顺风',7,48,'老师从列车上给你发来一张日出。'],['帮带一张海报',0,22,'有人愿意和你们合作。']],
 ['眼熟的浮标','导师','“嘘，等我先把这一竿收了。”',['替他望风',4,3,'原来老师也怕被院长发现。'],['交流钓法',5,18,'鱼没钓到，你得到了一小包虾仁饵。']],
 ['期末答疑','小周','“师兄师姐，能借我看一下你们的旧讲义吗？”',['标出要点',0,14,'重新梳理知识点，解决了自己的老问题。'],['陪他复习',3,8,'你们约好考完一起去吃火锅。']],
 ['毕业前的抽屉','阿柚','“当年的第一张校园卡，你还留着吗？”',['放回信封',5,15,'还找到了一张两个人的电影票。'],['合一张影',3,10,'那一张照片里，你俩都刚睡醒。']],
 ['假期留校','食堂阿姨','“今晚锅里还有热汤，路过来喝一碗。”',['带上同门',2,24,'回去的路上，你们说了很多和论文无关的话。'],['我来收碗',3,9,'阿姨塞了两只包子给你当明早的早餐。']],
 ['老同门串门','小林','“校友证刷不开楼门，下来帮我一把！”',['带他看学生',0,24,'他给一位师弟的项目提了个新思路。'],['楼下喝咖啡',4,2,'他告诉你，导师以前也常在这里钓鱼。']]
);
function campStory(s,n){
 if(n||s.day<3)return -1;
 const index=weekId(s);
 if(s.day%7===2&&[1,4,5,7,11].includes(index))return ({1:38,4:39,5:40,7:41,11:40})[index];
 if(s.day%5===3)return 33+Math.floor(s.day/5)%5;
 return -1
}
function applyStoryEffect(s,id,n){
 if(id===34&&!n)s.life.journal.samples=Math.min(99,s.life.journal.samples+1);
 if(id===37){stat(s,'together');if(n)water(s).baits[4]+=6}
 if(id>=38)growBond(s,[5,1,2,0][id-38],4)
}

/* The first 37 badges retain their historic IDs and claimed flags. Each new
   entry also supplies the live counter used in the trophy cabinet. */
function recordState(){
 return {sss:0,ss:0,ontime:0,bestSlack:0,steady:0,rush:0,allApps:0,same:0,low:0,slides:0,lateSlide:0,
   shadow:0,teacher:0,mentor:0,cups:0,drink:0,dinner:0,clips:0,taps:0,profit:0,cleanRun:0,runClean:0,
   journals:0,twelveRun:0,twelveBest:0,both:0,sunday:0,maxStreak:0,jump:0,returnTrips:0,focus:0}
}
function tallyRecords(s,win){
 const r=s.life.records,d=s.d;
 r.bestSlack=Math.max(r.bestSlack,minOf(d.slack));
 if(win){
   r.ss+=Number(d.slack>=150-1e-6);
   r.sss+=Number(fullSlack(d));r.ontime+=Number(d.t<=shift(d).min+2);
   r.steady+=Number(d.hits===0&&d.evades>=3);r.rush+=Number(d.hits===2);
   r.both+=Number(d.slack>=90&&d.paperCount>0);
 }
 r.cleanRun=win&&!d.hits?r.cleanRun+1:0;r.runClean=Math.max(r.cleanRun,r.runClean);
 r.twelveRun=win&&fullSlack(d)?r.twelveRun+1:0;r.twelveBest=Math.max(r.twelveBest,r.twelveRun);
 r.allApps+=Number(d.appTime.slice(2).every(t=>t>0));r.same=Math.max(r.same,minOf(d.researchPeak));
 r.low=Math.max(r.low,minOf(d.lowWork));r.slides+=d.m.slides||0;r.lateSlide+=d.m.clutchSlides||0;
 r.shadow+=d.m.self||0;r.teacher+=d.m.together||0;r.mentor+=d.m.guided||0;
 r.cups+=Number(d.coffee);r.drink+=Number(d.m.mix>=5&&d.coffee);
 r.dinner+=d.m.food||0;r.clips+=d.m.like||0;r.taps+=d.m.tap||0;
 r.sunday+=Number(win&&s.day%7===0);r.maxStreak=Math.max(r.maxStreak,s.stats.streak);
 r.focus+=Number(d.work>=30&&d.breaks);r.jump+=d.m.laps||0
}
const BOOKS=['摸鱼','垂钓','科研','经营','校园','彩蛋'];
const oldShelves=[0,1,3,4,0,0,0,2,0,0,4,1,4,4,4,3,5,0,4,2,3,3,2,3,0,4,4,4,4,4,4,4,3,3,3,4,3];
const oldIcons=['a11','a2','a13','a8','g4','a11','g2','a0','a9','g3','a3','f15','a4','l13','a6','g12','a0','t3','l14','a5','t2','g15','a0','a11'];
const awards=[];
function medal(category,icon,title,description,goal,read,value){
 const rule=s=>read(s)>=goal-1e-6;
 awards.push([title,description,rule,value,icon,category,goal,read])
}
const record=k=>s=>s.life.records[k];
const awardsStart=ACH.length;
ACH.forEach((row,i)=>{row[4]=oldIcons[i]||row[4];row[5]=oldShelves[i]});
// 16 shift goals
medal(0,'a9','准点打卡','可下班后 8 个游戏分钟内离开一次',1,record('ontime'),12);
medal(0,'g13','赶上末班车','准点下班 30 次',30,record('ontime'),460);
medal(0,'a2','薪水小偷','单日摸鱼 10 小时后正常下班',1,record('ss'),80);
medal(0,'h14','带薪摸鱼之神','单日带薪摸鱼 12 小时并正常下班',1,record('sss'),1200);
medal(0,'h11','十二点的约定','累计拿下 12 次 SSS 并正常下班',12,record('sss'),2800);
medal(0,'h14','不带一丝慌张','连续 5 天摸满 12 小时并正常下班',5,record('twelveBest'),5000);
medal(0,'a2','初尝鱼味','累计摸鱼 24 小时',24,s=>s.stats.slack/HOUR,40);
medal(0,'a2','钓系学者','累计摸鱼 500 小时',500,s=>s.stats.slack/HOUR,950);
medal(0,'h14','摸鱼祖师爷','累计摸鱼 1,000 小时',1000,s=>s.stats.slack/HOUR,3400);
medal(0,'g6','工位常驻居民','累计摸鱼 5,000 小时',5000,s=>s.stats.slack/HOUR,45000);
medal(0,'g4','稳如老猫','累计无伤下班 10 次',10,s=>s.stats.clean,180);
medal(0,'t1','导师的噩梦','连续无伤下班 30 天',30,record('runClean'),1500);
medal(0,'a0','左右开弓','摸鱼 6 小时又发论文的工作日达到 30 天',30,record('both'),900);
medal(0,'a9','午睡自由','累计午睡 50 小时',50,s=>s.stats.sleep/HOUR,680);
medal(0,'g3','听音辨位','成功躲过 500 次查岗',500,s=>s.stats.evade,2100);
medal(0,'g4','工龄奖','正常下班 365 天',365,s=>s.stats.wins,36500);
// 16 angling goals
LAKES.slice(0,6).forEach(([name,,ids],i)=>medal(1,fishIcon(ids[9]),['校园湖熟客','后山守望者','小溪探险家','码头老手','海风收藏家','观测船长'][i],'收齐'+name+'的 10 种图鉴',10,s=>kindsIn(s,i),[280,750,1500,3200,7200,16000][i]));
medal(1,'f2','一篓好心情','钓到 25 条鱼',25,s=>s.stats.fish,60);
medal(1,'w14','垂钓老友','钓到 250 条鱼',250,s=>s.stats.fish,950);
medal(1,'y15','千竿百味','钓到 1,000 条鱼',1000,s=>s.stats.fish,12000);
medal(1,'f15','大鱼上钩','钓到任一鱼王',1,allRoyals,190);
medal(1,'f12','六水之王','记录六位本地鱼王',6,royalty,36000);
medal(1,'f13','水中星光','钓到第一条闪光鱼',1,s=>sum(water(s).shine),280);
medal(1,'f11','异色珍藏','收录 20 种不同闪光鱼',20,s=>water(s).shine.filter(Boolean).length,55000);
medal(1,'z12','自备鱼饵','用过全部 4 种特殊饵',4,s=>water(s).tried.slice(1).filter(Boolean).length,180);
medal(1,'a11','四季捧杯','春夏秋冬的校园钓鱼赛各拿一次金牌',4,s=>water(s).contest.cups.filter(v=>v===3).length,4200);
medal(1,'h11','六水全图鉴','集齐 6 处本地水域的图鉴',60,s=>s.catches.slice(0,60).filter(Boolean).length,60000);
// 14 academic goals
for(let i=1;i<=5;i++)medal(2,['a0','a0','a1','p2','p10','h15'][i],['','从投稿开始','越投越顺','双区学者','一区见刊','封面文章'][i],'在'+JOURNALS[i][0]+'发表一篇论文',1,s=>s.life.journal.accepted[i],i*i*160);
medal(2,'a1','数据库建成','归档 50 组数据',50,s=>s.stats.data,660);
medal(2,'t2','审稿人点头','分区期刊或顶刊直接录用 5 篇',5,s=>s.life.journal.perfect,1200);
medal(2,'p3','修改说明见附件','累计修订 20 次稿件',20,s=>s.life.journal.edits,3000);
medal(2,'a0','从头再投','退稿后再次录用',1,s=>s.life.journal.rescued,600);
medal(2,'g15','被人记住的名字','引用累计 100 次',100,s=>s.life.journal.cites,800);
medal(2,'h12','高被引学者','引用累计 1,000 次',1000,s=>s.life.journal.cites,8800);
medal(2,'h15','学术常青树','引用累计 10,000 次',10000,s=>s.life.journal.cites,75000);
medal(2,'a14','申请达人','获批 5 次基金',5,s=>s.stats.grant,2200);
medal(2,'p11','跨校同行','去过全部 3 个学术交流地点',3,s=>s.life.camp.travel.filter(Boolean).length,12600);
// 12 business goals
medal(3,'g1','第一桶金','总资产达到 5,000 币',5000,wealth,200);
medal(3,'g12','安家落户','买下温馨出租屋',1,s=>+s.own.home,300);
medal(3,'g8','桌面升级','同时拥有主机与双屏',2,s=>+s.own.pc + +s.own.dual,290);
medal(3,'a7','校园合伙人','收回 5 笔校内合作分红',5,s=>sum(s.life.camp.partners),1800);
medal(3,'g13','通勤自由','解锁三种通勤方式',3,s=>RIDES.slice(1).filter(k=>s.life.decor[k]).length,2600);
medal(3,'g0','活的展览','在同一鱼缸展示 8 种鱼',8,s=>tankFish(s).length,7200);
medal(3,'g14','经费到账','课题经费余额达到 1,000 点',1000,s=>s.life.camp.budget,3000);
medal(3,'p10','各有所长','三类团队课题各完成一次',3,s=>s.life.camp.completed.filter(Boolean).length,6600);
medal(3,'p12','桃李满园','四名学生全部毕业',4,grads,14000);
medal(3,'p11','我爱我家','购入全部 12 件生活升级',12,s=>sum(s.life.decor),32000);
medal(3,'g15','滚滚而来','总资产达到 500 万币',5000000,wealth,50000);
medal(3,'a7','千万身家','总资产达到 1,000 万币',10000000,wealth,100000);
// 13 campus goals
medal(4,'h1','新朋友','一位同门亲密度达到 30',30,s=>Math.max(...s.life.camp.bonds),100);
medal(4,'h0','见字如晤','读到一封知心朋友的信',1,friendsMade,280);
medal(4,'h5','六人同行','六位同门的亲密度都达到 60',6,friendsMade,4900);
medal(4,'h2','有事找我','完成 6 位同门的小事',6,s=>s.life.camp.quests.filter(Boolean).length,1200);
medal(4,'p5','常来常往','回复 100 条实验室群消息',100,s=>s.chat,680);
medal(4,'p0','全勤社员','集齐 12 个校历纪念章',12,s=>s.booklet.stamps.filter(Boolean).length,7600);
medal(4,'p8','忙碌的一年','完成 12 项不同的学年活动',12,s=>s.life.camp.stamps.filter(Boolean).length,8800);
medal(4,'p4','服务生','猫咪食堂出餐 100 份',100,s=>s.extra.diner.served,3200);
medal(4,'x0','菜园丰收','累计收获 500 株作物',500,s=>s.extra.farm.count,4500);
medal(4,'x3','灯火通明','不使用提示完成 10 次灯串',10,s=>s.extra.net.perfect,2900);
medal(4,'l14','小猫看世界','小猫远行回来 20 次',20,s=>s.pet.visits,1300);
medal(4,'b15','寄给未来','收到全部 12 张校园明信片',12,s=>s.extra.mail.days.filter(Boolean).length,88000);
medal(4,'p12','老朋友回来了','迎接 10 人次的毕业生返校',10,s=>s.life.camp.visitors,10000);
// 12 gentle secrets. Each has a hint even before the reveal.
medal(5,'a0','文献鉴赏家','盯着同一页论文 8 小时，记得先暂停翻页器',480,record('same'),300);
medal(5,'g6','精神状态良好','精力低于 25 时，一天内再工作 30 分钟',30,record('low'),140);
medal(5,'a4','奶茶续命','同一天喝咖啡并合成 5 次奶茶',1,record('drink'),80);
medal(5,'a13','今天也很努力','一天内在 16 款娱乐软件中都停留过',1,record('allApps'),400);
medal(5,'t3','导师竟是我自己','反向巡查时发现同学在玩《摸鱼研究所》',1,record('shadow'),750);
medal(5,'p3','组会幻灯片大师','周组会当日，在关门前最后 1 分钟交幻灯片',1,record('lateSlide'),500);
medal(5,'t0','一起钓鱼吧','撞见导师也在摸鱼',1,record('teacher'),60);
medal(5,'t1','加把椅子','接受导师坐在身边指导 3 次',3,record('mentor'),230);
medal(5,'g4','还有一颗心','只剩最后一颗心也顺利下班',1,record('rush'),160);
medal(5,'a10','心如止水','累计敲木鱼 1,000 次',1000,record('taps'),680);
medal(5,'l14','研究猫片','为 100 段猫片点赞',100,record('clips'),500);
medal(5,'a7','不再追涨','模拟交易累计正收益达到 1,000 币',1000,record('profit'),680);
ACH.push(...awards);
const awardPay=(s,i)=>builtRoom(s,9)*100+Math.min([48,150,550,1600,4800,16000,45000,100000][s.level],Math.round(ACH[i][3]*[.20,.40,.75,1,1,1,1,1][s.level]));
const OUTFITS=[
 ['校园橘',0,'初来报到'],['渔夫帽',1,'达成「大鱼上钩」'],['学位帽',2,'发表 10 篇论文'],
 ['小厨师',3,'做出 12 种料理'],['小皇冠',4,'达成「带薪摸鱼之神」'],['白大褂',5,'晋升青年导师']
];
const TAGS=['初来乍到','摸鱼学士','校园钓手','研究新星','资深铲屎官','摸鱼之神','高被引学者','研究所所长','收藏家'];
const canWear=(s,k,i)=>{
 const got=name=>!!s.badges[ACH.findIndex(row=>row[0]===name)];
 if(k==='setTitle'&&i>=9)return titleOpen(s,i);
 if(k==='setLook'&&i>=6)return !!s.field.outfits[i-6];
 if(k==='setTitle')return [true,got('摸鱼学学士'),got('校园湖熟客'),s.papers>=3,s.pet.bond>=100,got('带薪摸鱼之神'),s.life.journal.cites>=1000,s.final,sum(s.badges)>=100][i];
 if(k==='setLook')return [true,got('大鱼上钩'),s.papers>=10,s.extra.diner.found.every(Boolean),got('带薪摸鱼之神'),s.level>=5][i];
 if(k==='setSkin')return [true,sum(s.badges)>=5,sum(s.badges)>=25,sum(s.badges)>=50,sum(s.badges)>=80][i]
};
function wear(s,k,i){
 if(!canWear(s,k,i))return false;
 s.life[({setSkin:'skin',setTitle:'title',setLook:'look'})[k]]=i;
 return true
}

/* Chapters share the original 16,800-point scale so all prior days and
   already opened exhibits have an exact representation. No wall clock. */
const CHAPTERS=[
 ['独立建所',0,5300,'为研究所取名，选址建房，完成三项校园委托。','i0'],
 ['桃李满天下',5300,10600,'挑选学生、指导课题，陪他们走到毕业答辩。','i2'],
 ['学术江湖',10600,15000,'访学、答辩和校际合作，带上相机去看海。','i8'],
 ['研究所开放日',15000,16800,'最后一场彩排，给导师和同门留个好位置。','i14']
];
const phaseOf=p=>p>=SHOW_TARGET?4:p>=15000?3:p>=10600?2:p>=5300?1:0;
const phaseNow=s=>s.final?phaseOf(s.extra.show.points):-1;
const chapterName=s=>!s.final?'三线成长':CHAPTERS[phaseNow(s)]?.[0]||'毕业不散场';
const director=s=>s.level>=5&&s.own.lab;
const FACILITIES=[
 ['综合办公室',10000,'正常下班多 8 点课题经费','办公'],
 ['先进实验室',18000,'团队每天持续积累科研','科研'],
 ['学生自习室',14000,'学生培养速度提高','培养'],
 ['咖啡休息室',11000,'清晨额外恢复 10 点精力','咖啡'],
 ['电竞娱乐室',17500,'小游戏奖励额度增加 120','娱乐'],
 ['水族展示厅',16500,'可展示新鱼缸，鱼王更常出现','钓鱼'],
 ['天台花园',12500,'作物生长加快 20%','种植'],
 ['猫咪活动室',12000,'陪玩多得亲密度，收养费打折','宠物'],
 ['学术报告厅',24500,'每周交流增加论文引用','学术'],
 ['荣誉陈列室',18500,'每项新成就多 100 币','成就'],
 ['校园影棚',15000,'拍校园照冷却减少 0.6 秒','摄影'],
 ['猫咪食堂',14000,'额外出餐奖励和新招牌菜','美食']
];
const INSTITUTE_LEVELS=[
 ['共享实验室',10000,5,'lab','可以招生、指导学生、建设房间'],
 ['独立实验室',50000,5,'solo','多一个招生位，研究所开放第二层'],
 ['豪华实验室',100000,5,'grand','可扩建全部房间，招生容量再加一'],
 ['联合研究中心',180000,6,'base','第四位同门和联合课题'],
 ['校级研究院',300000,7,'dome','可成立独立研究所，继续三线主线'],
 ['国家级研究平台',500000,7,'national','额外学生席位和学术交流奖励'],
 ['摸鱼研究所总部',1000000,7,'head','专属校徽和荣誉称号，六个学生席位']
];
// Ownership of a higher-level building from any older edition grants all
// lower facilities. It never entails a new bill for an existing building.
const campusRank=s=>s.field.head?7:s.field.national?6:s.own.dome?5:s.own.base?4:s.field.grand?3:s.field.solo?2:s.own.lab?1:0;
const builtRoom=(s,i)=>s.field.rooms[i];
const roomCount=s=>s.field.rooms.filter(Boolean).length;
const maxRooms=s=>campusRank(s)>=3?12:campusRank(s)===2?8:director(s)?4:0;
const instituteName=s=>s.field.name||'摸鱼研究所';
const SIGNS=['鱼尾','猫爪','学位帽','四叶草','海风','皇冠'];
const DECORS=['湖畔蓝','竹叶绿','落日橙','丁香紫'];
const LOGOS=['a2','x1','h12','a13','o14','h14'];
const OWNERSHIP=[
 ['游戏掌机',4800,1,'j12','解锁掌机「推箱猫」，从橘猫快跑切换。'],
 ['高端电竞工位',12000,2,'i4','新的桌面边框和电竞房壁纸。'],
 ['校外单身公寓',35000,3,'v2','入住日光公寓，开放阳台照片。'],
 ['第一辆汽车',68000,4,'g13','自驾去邻市，缩短出差行程。'],
 ['湖景住宅',180000,5,'v3','解锁湖景阳台和露台照片。'],
 ['独栋小院',380000,6,'i6','私人鱼塘可指定钓场，猫咪庭院可留影。'],
 ['梦想退休小屋',880000,7,'h11','解锁海边小屋、专属称号和海岸照片。'],
 ['导师同款保温杯',16800,2,'j13','桌上放着它，每天额外一次提醒。'],
 ['豪华午睡床',55000,4,'a9','午睡恢复速度提高一半。'],
 ['金色摸鱼奖杯',200000,6,'i9','纪念册上加盖金色印章。'],
 ['收藏级手竿',45000,3,'j14','稀有鱼和鱼王概率提升，专属浮漂。'],
 ['琉璃海景造景',135000,5,'z4','解锁鱼缸新背景。'],
 ['复古像素机箱',38000,3,'j15','解锁街机风桌面和掌机纪念照。']
];
const COLLECT_HOME=[1,2,4,5,6,12];
const HOLIDAY_NAMES=['电竞工位','日光公寓','湖景住宅','猫咪庭院','海边小屋','掌机午后'];
function fieldData(){
 return {v:1,name:'',logo:0,decor:0,solo:false,grand:false,national:false,head:false,offset:0,oldKeys:[],glow:arr(14),seabed:false,endowment:arr(3),capital:0,roomCost:0,
   rooms:arr(12),ribbons:arr(12),tokens:0,grants:0,auto:true,
   keeps:arr(13),home:-1,pond:-1,outfits:arr(4),wall:-1,focus:-1,
   date:0,companion:0,cats:arr(12),catCost:0,meals:arr(2),puzzle:pocketState(),
   abroad:travelState(),classroom:classState(),book:diaryState(),tales:arr(32),decisions:arr(32,-1),
   prize:arr(8),trails:arr(12),gift:0,latest:[],firstVisit:false,watched:false,course:0,
   fair:arr(5),camera:0,star:0,mentorDays:0,early:0};
}
const ownsGift=(s,i)=>!!s.field.keeps[i];
const fieldAssets=s=>s.field.capital+s.field.roomCost-s.field.offset+sum(OWNERSHIP.map((r,i)=>s.field.keeps[i]*r[1]))+s.field.catCost;
const labPrice=(s,i)=>[0,3,4].includes(i)?shopCost(s,GOODS[INSTITUTE_LEVELS[i][3]]):INSTITUTE_LEVELS[i][1];
function upgradeLab(s){
 const f=s.field,i=campusRank(s),row=INSTITUTE_LEVELS[i];
 if(!row||s.level<row[2]||i>=5&&!s.final)return false;
 if([0,3,4].includes(i))return buy(s,SHOP.findIndex(r=>r[0]===row[3]));
 if(!spend(s,row[1]))return false;
 f[row[3]]=true;f.capital+=row[1];if(i===6)f.logo=5;
 toast(row[0]+'正式启用！','reward');return true
}
function roomPurchase(s,i,permit=false){
 const f=s.field,l=f.rooms[i],r=FACILITIES[i];
 if(!r||!director(s)||l>=3||!l&&roomCount(s)>=maxRooms(s))return false;
 if(permit&&(!f.tokens||l))return false;
 const cost=r[1]*[1,2,4][l];
 if(permit)f.tokens--;
 else{if(!spend(s,cost))return false;f.roomCost+=cost}
 f.rooms[i]++;f.ribbons[i]=s.day;
 toast(r[0]+(l?'升至 '+(l+1)+' 级':'落成'),'reward');return true
}
function fundRoom(s){
 const f=s.field;f.tokens++;f.grants++;
 if(f.auto&&roomCount(s)<3){
    for(const i of [1,2,8,0,3,4,5,6,7,9,10,11])if(!f.rooms[i]&&roomPurchase(s,i,true))return i;
 }
 return -1
}
const isMilestone=(s,k)=>s.field.trails[k]>0;
const CHAPTER_JOBS=[
 ['校方交钥匙','选定第一间房','建设任意房间',s=>roomCount(s)>0],
 ['研究生来参观','让学生有自己的空间','建成两间房',s=>roomCount(s)>1],
 ['亮灯试运行','办一次校园体验课','建成三间房',s=>roomCount(s)>2],
 ['春季招生','迎接第一届新生','招一名新生',s=>s.field.classroom.total>0],
 ['中期答辩','陪学生走完一次开题','学生开题或带出毕业生',s=>s.field.classroom.done>0||s.field.classroom.pupils.some(p=>p.credit>=20)],
 ['毕业合影','学生从讲台上接过毕业证书','有一名新毕业生',s=>s.field.classroom.done>0],
 ['启程','跨校交流，看看同事们的研究','去过任意一座城市',s=>cityCount(s)>=1],
 ['交换讲义','把报告和交流笔记带回家','到过两座城市',s=>cityCount(s)>=2],
 ['圆桌交流','受邀完成第三站的报告','到过三座城市',s=>cityCount(s)>=3],
 ['布置展板','让展厅讲述自己的故事','选好第一站',s=>s.field.fair[0]],
 ['寄出邀请','请校友和导师回来看看','安排校友席位',s=>s.field.fair[1]],
 ['准备快门','给大家留下一张合影','设置毕业合照',s=>s.field.fair[2]]
];
const thresholds=[200,2000,3900,5450,7000,9100,10700,11900,13500,15010,15550,16100];
function inspectChapters(s,legacy=false){
 const f=s.field,p=s.extra.show.points,x=f.classroom;
 if(!s.final)return;
 for(let i=0;i<12;i++){
   if(p<thresholds[i]||isMilestone(s,i))continue;
   if(i<3&&f.grants<=i)fundRoom(s);
   if(i===3&&!x.total&&f.auto)enroll(s,0,true);
   if(i>=6&&i<=8&&f.auto&&cityCount(s)<i-5&&!f.abroad.left){
     const k=[7,0,5,1,2,3,4,6].find(j=>!f.abroad.visits[j]);
     if(k!=null)takeTrain(s,k,true)
   }
   if(i>=9&&!f.fair[i-9]&&(f.auto&&p>=thresholds[i]+400||legacy&&p===SHOW_TARGET))f.fair[i-9]=1;
   if(!isMilestone(s,i)&&CHAPTER_JOBS[i][3](s)){
     f.trails[i]=s.day;
     if(!legacy){f.latest.push(i);s.life.camp.budget+=20}
   }
 }
}
function hasChores(s,j){
 return s.field.trails.slice(j*3,j*3+3).filter(Boolean).length===3
}
function capJourney(s,b,n){
 const j=phaseNow(s);
 if(j<0||j>3)return 0;
 // In manual play, save all surplus effort. It is redeemed automatically
 // once the chosen three chapter objectives are met.
 const f=s.field;
 const available=Math.min(SHOW_TARGET-b.points,n+f.gift);
 const end=CHAPTERS[j][2];
 const used=hasChores(s,j)?Math.min(available,end-b.points,PROJECT_SIZE):Math.min(available,end-1-b.points,PROJECT_SIZE);
 f.gift=Math.max(0,available-used);return Math.max(0,used)
}
function campusOps(s,k,n){
 const f=s.field;
 if(k==='roomBuild'||k==='roomTicket')return roomPurchase(s,n,k==='roomTicket');
 if(k==='upgradeLab')return upgradeLab(s);
 if(k==='buyGift'){
   const r=OWNERSHIP[n];if(!r||s.level<r[2]||f.keeps[n]||!spend(s,r[1]))return false;
   f.keeps[n]=1;if(n===11)f.seabed=true;if(COLLECT_HOME.includes(n))f.home=COLLECT_HOME.indexOf(n);
   toast('已收藏 '+r[0],'reward');return true
 }
 if(k==='toggleSea'&&f.keeps[11]){f.seabed=!f.seabed;return true}
 if(k==='house'&&(!~n||ownsGift(s,COLLECT_HOME[n]))){f.home=n;return true}
 if(k==='symbol'&&SIGNS[n]&&(n!==5||f.head)){f.logo=n;return true}
 if(k==='colour'&&DECORS[n]){f.decor=n;return true}
 if(k==='delegate'){f.auto=!f.auto;inspectChapters(s);return true}
 if(k==='arrange'&&n>=0&&n<9&&phaseNow(s)>=3){f.fair[Math.floor(n/3)]=n%3+1;inspectChapters(s);return true}
 if(k==='fairVisit'&&n>=0&&n<2&&phaseNow(s)>=3){f.fair[3+n]=1;return true}
 if(k==='privatePond'&&f.keeps[5]&&(n===-1||lakeAllowed(s,n))){f.pond=n;return true}
 if(k==='extraMeal'&&n>=0&&n<2&&f.rooms[11]&&s.extra.diner.served>=5+5*n&&!f.meals[n]){f.meals[n]=1;s.energy=Math.min(100,s.energy+20);toast('尝到招牌菜 · 精力 +20','reward');return true}
 return false
}
function directorStart(s){
 const f=s.field;
 f.latest=[];checkTales(s);writeDiary(s);
 s.d.tip=Math.min(7,s.d.tip+f.keeps[7]+Number(f.classroom.reminder));f.classroom.reminder=false;
 s.energy=Math.min(100,s.energy+10*f.rooms[3]);
 if(f.abroad.left)s.d.trip=Math.max(24,s.d.trip);
 if(!f.cats[0]&&s.own.pet)f.cats[0]=s.day
}
function directorEnd(s,win){
 const f=s.field,d=s.d,c=s.life.camp;
 if(s.own.pet&&!f.cats[0])f.cats[0]=s.day;
 if(win)c.budget+=8*f.rooms[0];
 if(s.day%7===0)s.life.journal.cites+=10*f.rooms[8];
 if(d.t>=shift(d).min&&d.t<shift(d).min+2)f.early++;
 if(director(s))f.mentorDays++;
 tourEnd(s);classEnd(s);
 if(s.final)inspectChapters(s);
 if(f.grants&&f.auto&&!hasChores(s,0)&&roomCount(s)<Math.min(3,f.grants)&&f.tokens){
    const i=f.rooms.findIndex(n=>!n);if(i>=0)roomPurchase(s,i,true)
 }
 checkTales(s)
}


/* Local clockwise city routes, each with a permanent fishing access,
   four photo stops, a tasting card and a souvenir to bring home. */
const TOURS=[
 ['北京',3,'学术年会','护城河','宫墙徽章',['角楼倒影','长城日出','银杏胡同','红楼晚课'],['北京烤鸭','冰糖葫芦','炸酱面'],'报告厅最后一排的同学追出来，问你要第一张图里的猫。'],
 ['上海',3,'技术交流','黄浦江','东方明珠摆件',['外滩渡轮','梧桐街口','豫园曲桥','浦东夜色'],['小笼包','红烧肉','生煎包'],'下午三点，合作备忘录的最后一栏写着“下次一定带猫”。'],
 ['杭州',3,'湖畔研讨','西湖','龙井茶罐',['雷峰夕照','龙井茶山','运河雨巷','荷塘茶室'],['西湖醋鱼','龙井虾仁','龙井茶'],'湖边谈完第三个选题，大橘的鱼漂刚好动了一下。'],
 ['南京',3,'高校互访','秦淮河','梧桐胸针',['梧桐秋色','秦淮灯影','城墙花信','校园中庭'],['鸭血粉丝汤','盐水鸭','糖芋苗'],'门口的大树还在。半张课表掉在落叶间，周五下午空着。'],
 ['厦门',4,'海岸调研','鼓浪屿','粉色海螺',['鼓浪红瓦','凤凰花开','环岛路','夜市一角'],['沙茶面','海蛎煎','花生汤'],'导师寄来的快递里装着一袋猫粮，收件地址是海滩第三把伞。'],
 ['成都',4,'联合创新营','锦江','熊猫玩偶',['茶馆竹椅','竹林午觉','巷口灯笼','锦江火锅'],['双味火锅','担担面','红油水饺'],'分组讨论刚结束，热气腾腾的锅里多了一双给新朋友的筷子。'],
 ['青岛',4,'海洋论坛','栈桥','白帆模型',['栈桥海鸥','科研码头','八大关','海底隧道'],['鲅鱼饺子','辣炒蛤蜊','烤鱿鱼'],'白帆拐过码头，船头的同学拿起相机。海鸥替全组按下了快门。'],
 ['平潭',4,'海岛观测','长江澳','蓝眼泪水晶球',['蓝眼泪','长江澳风车','北港石厝','石牌洋日落'],['咸时','天长地久','鱼丸汤'],'蓝色的浪在脚下散开。突然所有人都关了手机，安静地看了好久。']
];
const TRAVEL_FISH=[
 '赤鳞鲤','银光鳊','墨金狮头','斑纹狗鱼','金霞锦鲤',
 '小银鲚','青花鲭','江鲶','大闸蟹','银鳞江鲟',
 '桃溪白条','赤尾鲌','翡翠鳜','鹤顶金鱼','莲花龙睛',
 '斑驳黑鲈','金丝鳝','红螯虾','银翅鲤','金须鲶王',
 '蓝燕雀鲷','斑点石斑','青甘鱼','蓑鲉','赤霞真鲷',
 '胭脂溪鱼','花斑鳅','长须黄辣丁','橙金鳟','紫玉江鲟',
 '银鳀','大黄鱼','银带鱼','斑点河豚','蓝鳍剑鱼',
 '粉墨乌贼','蓝花蟹','碧翅飞鱼','黄纹蝶鱼','蓝泪水母'
];
FISH.push(...TRAVEL_FISH);
TOURS.forEach(([name,level,,waterName],i)=>{
 const ids=Array.from({length:5},(_,k)=>60+5*i+k);
 LAKES.push([name+' · '+waterName,level,ids,name,'跟着出差路线来到'+name+'，'+waterName+'的新钓点会永久保留。']);
 ids.forEach((id,k)=>{
   pondOf[id]=i+6;typeOf[id]=[0,0,1,2,3][k];appetite[id]=1+(k+i)%4;
   sizeOf[id]=[350,125,850,630,2180][k]+57*i;timePref[id]=(k+i+1)%4;weatherPref[id]=(3*k+i)%4;
 })
});
const lakeAllowed=(s,i)=>!!LAKES[i]&&s.level>=LAKES[i][1]&&(i<6||s.field.abroad.visits[i-6]>0);
const PORTS=['k','m','o'];
const extraFishIcon=id=>PORTS[Math.floor((id-60)/16)]+(id-60)%16;
const souvenirIcon=j=>'o'+(j+8);
const tasteArt=i=>i<15?'q'+i:'j'+(i-15);
const planTitle=['作报告','合作走访','自由考察'];
const tourCost=(s,i)=>[60,65,55,50,100,90,105,110][i]-(ownsGift(s,3)?15:0);
const travelState=()=>({next:0,mode:0,left:0,days:0,split:0,latest:-1,visits:arr(8),dishes:arr(24),souvenir:arr(8),
  shots:arr(38),shot:-1,focus:4,attempts:0,entered:0,reports:0,links:0,pass:0,album:0,wall:-1,story:0,prep:0});
const cityCount=s=>s.field.abroad.visits.filter(Boolean).length;
const travelShots=s=>s.field.abroad.shots.filter(Boolean).length;
const foodCount=s=>s.menus.filter(Boolean).length+s.extra.diner.found.filter(Boolean).length+s.field.abroad.dishes.filter(Boolean).length+s.field.meals.filter(Boolean).length;
const photoCount=s=>travelShots(s)+s.extra.photo.taken.filter(Boolean).length;
const fieldSceneName=i=>i<32?TOURS[i>>2][5][i%4]:HOLIDAY_NAMES[i-32];
const sceneUnlocked=(s,i)=>i>=0&&i<38&&(i<32?s.field.abroad.visits[i>>2]>0:ownsGift(s,COLLECT_HOME[i-32]));
function takeTrain(s,n,invited=false){
 const x=s.field.abroad,c=s.life.camp,r=TOURS[n];
 if(!r||s.level<r[1]||x.left)return false;
 const fee=tourCost(s,n);
 if(!invited&&c.budget<fee){toast('还差 '+(fee-c.budget)+' 点课题经费，博士起每日下班有补贴。','warn');return false}
 if(!invited)c.budget-=fee;
 x.next=n;x.days=x.left=Math.max(2,(n<4?3:4)-Number(ownsGift(s,3)));x.entered=s.day;x.split=invited?0:x.mode;
 x.visits[n]++;s.d.trip=Math.max(s.d.trip,s.d.t+24);
 toast((invited?'收到邀请 · ':'抵达')+r[0]+'，永久开放当地钓场','reward');return true
}
function tourEnd(s){
 const x=s.field.abroad;
 x.latest=-1;
 if(!x.left)return;
 const i=x.next,a=3*i;
 // The host treats you to a new specialty each day, even if you
 // prefer to run the visit hands-free.
 for(let k=a;k<a+3;k++)if(!x.dishes[k]){x.dishes[k]=s.day;break}
 if(--x.left>0)return;
 x.latest=i;x.souvenir[i]=s.day;
 if(x.split===0){research(s,28);x.reports++;s.life.journal.cites+=18}
 if(x.split===1){s.life.camp.budget+=40;x.links++;s.favor=cap(s.favor+6,0,100)}
 if(x.split===2){water(s).baits[1+i%4]+=12;s.energy=100;x.pass++}
 if(s.field.national)s.life.journal.cites+=12;
 if(s.field.endowment[1])s.life.journal.cites+=20;
 for(const p of s.field.classroom.pupils)p.credit=Math.min(100,p.credit+4)
}
function tourAction(s,k,n){
 const a=s.field.abroad;
 if(k==='startTour')return takeTrain(s,n);
 if(k==='tourPlan'&&planTitle[n]){a.mode=n;return true}
 if(k==='taste'&&n>=0&&n<24&&a.visits[Math.floor(n/3)]&&!a.dishes[n]){
   if(!spend(s,25))return false;
   a.dishes[n]=s.day;s.energy=Math.min(100,s.energy+8);toast('收进味觉地图 · 精力 +8','reward');return true
 }
 if(k==='photoWall'&&(n===-1||a.shots[n])){a.wall=n;s.life.theme=0;return true}
 if(k==='lens'&&a.shot>=0&&n>=0&&n<=8){a.focus=n;return true}
 if(k==='autoLens'&&a.shot>=0){a.focus=fieldTarget(a.shot);return true}
 if(k==='expose'&&a.shot>=0){
   const id=a.shot;a.attempts++;
   if(!focusFits(id,a.focus)){toast('有点虚，再点一次小橘的位置吧。可以点自动对焦。');return false}
   if(!a.shots[id]){a.shots[id]=s.day;a.album++;stat(s,'field');if(id===28)water(s).baits[4]+=8}
   toast('已冲洗 · '+fieldSceneName(id),'reward');return true
 }
 return false
}
const fieldTarget=i=>i<32?8:[5,5,8,5,4,4][i-32];
const focusFits=(i,j)=>j===fieldTarget(i)||i<32&&j===5||[32,34,35].includes(i)&&j===8||i===33&&j===4||i===37&&j===1;


/* The original four colleagues keep their identities and progress. These
   seats host new, graduating cohorts, with bounded history for long saves. */
const TRAITS=[
 ['科研卷王','每天多积累 2 点科研和 1 点学分。','老师，我又发现了一个值得研究的问题。'],
 ['摸鱼天才','每天为老师恢复 4 点精力。','我在测量一杯奶茶能撑几个小时。'],
 ['钓鱼大师','每三个工作日送来一份新鱼饵。','老师，这是我的浮漂数据，不信您看。'],
 ['社交达人','每周多获 20 点课题经费。','我把隔壁组拉进群了，周五聚餐您来吗？'],
 ['电脑大神','每天多做一次数据分析，积累 3 点科研。','这个脚本能替咱们统计今天摸了几条鱼。'],
 ['佛系选手','下班时给全组带来好心情，怀疑度减 3。','窗外的云好像一张特别漂亮的散点图。'],
 ['隐藏天才','开题后每天多得 2 点学分、4 点科研。','老师，我把那道没解出的题写在了餐巾纸背面。']
];
const PATHS=['高校教师','企业研发','博士后','创业者','留所合作','摸鱼大师'];
const NOTES=[
 '新工牌刚到手，课表里空了一节，想留给您讲讲当年那篇论文。','第一块产品样机，背面偷偷刻了咱们实验室的猫。','那年没做完的实验，今天终于有了结果。','给团队立了第一条规矩，周五晚上不开会。','兜了一圈，我又搬回了窗边那张桌子。','今天带着同事们钓到了鱼王。下次还给您留位。'
];
const STAGES=['入学','开题','实验','投稿','答辩'];
const DEGREES=['硕士','博士'];
const COACH=[
 ['论文写完了吗？','学分 +8，科研 +10','发您邮箱了，附件叫「真的是终稿」。'],
 ['注意劳逸结合。','学分 +4，亲近 +10，忠诚 +5','那我先把这段程序跑完，今晚早点回。'],
 ['我帮你看门。','亲近 +7，忠诚 +10，明天多一次提醒','老师，明天换我来掩护您！'],
 ['用的什么鱼饵？','亲近 +8，随机鱼饵 +6','这包给您，晚点去试试手气。'],
 ['往边上挪挪，一起钓。','亲近 +12，开启 3 次双人钓鱼','两根竿都架好了，就等您来啦。']
];
const APPROACH=['自由探索','专攻科研','校企合作'];
const classState=()=>({total:0,done:0,pupils:[],alumni:[],jobs:arr(6),types:arr(7),round:0,degree:0,policy:0,
   paired:0,tandem:0,reminder:false,coached:arr(5),graduates:[],visits:0,liked:0,doctor:0,letters:0});
const seats=s=>director(s)?[0,2,3,4,4,4,5,6][campusRank(s)]:0;
const namesA=Array.from('顾章林姜余辛沈金曹苏苗柳何商陈阮');
const namesB=['禾','叶','小满','雨桐','乐','安安','夏','同学','舟','一然','子墨','清','远','青','桥','晓月','星河'];
const studentName=p=>namesA[p.id%namesA.length]+namesB[Math.floor(p.id/namesA.length)%namesB.length];
const studentPic=p=>'n'+(p.id%8);
const studentStage=p=>STAGES[Math.min(4,Math.floor(p.credit/20))];
function candidate(s,i){
 const c=s.field.classroom,r=c.round;
 return {id:(r*3+i+7)%272,type:(r*3+i)%7,degree:c.degree,joined:s.day,credit:0,heart:25,loyal:30,last:0,answer:-1}
}
function enroll(s,i,grant=false){
 const c=s.field.classroom;
 if(!Number.isInteger(i)||i<0||i>=3||c.pupils.length>=seats(s))return false;
 const p=candidate(s,i);
 if(c.pupils.some(q=>q.id===p.id)){toast('已经报名了，试试换一批。');return false}
 if(!grant&&c.total&&!spend(s,1800+1200*p.degree))return false;
 c.pupils.push(p);c.total++;c.types[p.type]++;c.round++;
 toast(studentName(p)+'来报到了！','reward');return true
}
function cohortAction(s,k,n){
 const c=s.field.classroom;
 if(!director(s))return false;
 if(k==='enroll')return enroll(s,n);
 if(k==='refreshClass'){c.round++;return true}
 if(k==='degree'&&DEGREES[n]){c.degree=n;return true}
 if(k==='classStyle'&&APPROACH[n]){c.policy=n;return true}
 if(k==='guideStudent'){
    const p=c.pupils[Math.floor(n/5)],i=n%5;
    if(!p||!COACH[i]||p.last===s.day)return false;
    p.answer=i;p.last=s.day;c.coached[i]++;stat(s,'mentor');
    p.heart=Math.min(100,p.heart+[1,10,7,8,12][i]);
    p.loyal=Math.min(100,p.loyal+[0,5,10,4,6][i]);
    p.credit=Math.min(100,p.credit+[8,4,2,2,2][i]);
    if(i===0)research(s,10);
    if(i===2)c.reminder=true;
    if(i===3)water(s).baits[1+pick(s,4)]+=6;
    if(i===4)c.tandem=Math.min(30,c.tandem+3);
    toast(COACH[i][1],'reward');return true
 }
 if(k==='writeBack'&&c.alumni[n]&&!c.alumni[n].reply){
    c.alumni[n].reply=s.day;c.letters++;s.life.camp.budget+=16;return true
 }
 return false
}
function classEnd(s){
 const c=s.field.classroom;c.graduates=[];
 if(!director(s))return;
 for(const p of c.pupils){
    const t=p.type,ace=t===6&&p.credit>=20,active=p.last===s.day;
    p.credit=Math.min(100,p.credit+5-p.degree+Number(t===0)+2*Number(ace)+builtRoom(s,2)+Number(active));
    p.heart=Math.min(100,p.heart+1);p.loyal=Math.min(100,p.loyal+1);
    research(s,1+2*Number(t===0)+3*Number(t===4)+4*Number(ace)+Number(c.policy===1));
    if(t===1)s.energy=Math.min(100,s.energy+4);
    if(t===2&&s.day%3===0)water(s).baits[1+p.id%4]++;
    if(t===3&&s.day%7===0)s.life.camp.budget+=20;
    if(t===5)s.suspicion=Math.max(0,s.suspicion-3);
    if(c.policy===2)s.life.camp.budget+=2;
    if(p.credit<100)continue;
    const job=p.loyal>=90?4:p.answer===4||p.type===1?5:c.policy===1?(p.degree?0:2):c.policy===2?(p.id%2?1:3):[2,5,1,3,1,4,0][t];
    const row={...p,day:s.day,job,reply:0};
    c.graduates.push(row);c.alumni.unshift(row);c.done++;c.jobs[job]++;c.doctor+=p.degree;
    if(p.heart>=80)c.liked++;
    s.life.journal.cites+=5+p.degree*5;s.life.camp.budget+=24+(s.field.endowment[0]?10:0)
 }
 c.alumni.length=Math.min(48,c.alumni.length);
 c.pupils=c.pupils.filter(p=>p.credit<100);
 if(c.done&&s.day%14===0){
   c.visits++;s.life.camp.budget+=Math.min(36,3*c.done);s.life.journal.cites+=Math.min(18,2*c.jobs[0])
 }
}

// One-screen box puzzle. Encode a position as [cat, ...crates] on a 7×5
// board. A breadth-first search supplies a real hint from the current state.
const CRATES=[
 ['#######','#     #','# @$ .#','#     #','#######'],
 ['#######','#    .#','# $   #','#@    #','#######'],
 ['#######','#  .  #','# $ # #','#  @  #','#######'],
 ['#######','#  . .#','#  $ $#','# @   #','#######'],
 ['#######','#  .  #','# $ $ #','#@ .  #','#######'],
 ['#######','#.    #','# $ $@#','#   . #','#######'],
 ['#######','# . # #','# $ $ #','#  @. #','#######'],
 ['#######','#.   .#','# $ $ #','#  @  #','#######']
].map(rows=>rows.join(''));
const findTiles=(level,t)=>Array.from(CRATES[level],(c,i)=>c===t?i:-1).filter(i=>i>=0);
const boxStart=i=>[...findTiles(i,'@'),...findTiles(i,'$')];
const pocketState=()=>({on:false,level:0,pos:boxStart(0),history:[],clears:arr(CRATES.length),steps:0,clue:-1});
const boxed=(l,pos)=>pos.slice(1).every(j=>CRATES[l][j]==='.');
const moves=[-7,1,7,-1];
function nextBox(l,pos,i){
 const n=moves[i],p=pos[0]+n,k=pos.indexOf(p);
 if(!n||CRATES[l][p]==='#')return;
 const a=[...pos];a[0]=p;
 if(k>0){const q=p+n;if(CRATES[l][q]==='#'||pos.includes(q))return;a[k]=q}
 return a
}
function solveBox(l,pos){
 const queue=[[pos,[]]],seen=new Set([pos.join()]);
 for(let j=0;j<queue.length;j++){
    const [cells,path]=queue[j];if(boxed(l,cells))return path;
    for(let i=0;i<4;i++){
       const next=nextBox(l,cells,i);if(!next||seen.has(next.join()))continue;
       queue.push([next,[...path,i]]);seen.add(next.join())
    }
 }
 return []
}
function pocketMove(s,k,i){
 if(!ownsGift(s,0))return false;
 const u=s.field.puzzle,l=u.level;
 if(k==='pocket'){u.on=!u.on;s.run.running=false;return true}
 if(!u.on)return false;
 if(k==='boxReset'||k==='boxNext'&&boxed(l,u.pos)){
   u.level=k==='boxReset'?l:(l+1)%CRATES.length;u.pos=boxStart(u.level);u.steps=0;u.history=[];u.clue=-1;return true
 }
 if(boxed(l,u.pos))return false;
 if(k==='boxUndo'&&u.history.length){u.pos=u.history.pop();u.steps--;u.clue=-1;return true}
 if(k==='boxHelp'){
   const hint=solveBox(l,u.pos);u.clue=hint[0]??-1;
   if(!hint.length)toast('箱子卡住了，撤回几步或重置本关。');return true
 }
 if(k!=='boxMove')return false;
 const pos=nextBox(l,u.pos,i);if(!pos)return false;
 u.history.push(u.pos);if(u.history.length>90)u.history.shift();
 u.pos=pos;u.steps++;u.clue=-1;
 if(boxed(l,pos)){
   u.clears[l]++;s.d.games++;stat(s,'box');stat(s,'club');
   const prize=addLoot(s,u.clears[l]===1?45:12);toast('顺利归位！'+(prize?'  +'+prize+' 币':''),'reward');signal('chime')
 }
 return true
}


/* Personal chronicle. Each date belongs to the save, not to real time.
   A blue bookmark marks achievements already present at import. */
const DIARY=[
 ['报到第一天','领到工位钥匙和一份颇有想象力的作息表。','a0',s=>true],
 ['第一次被抓','老师看着我，屏幕上的小鱼也看着我。','t1',s=>s.d.hits||s.history.some(row=>row[5])],
 ['小鱼上钩','鱼竿动的那一刻，好像真的闻到了湖水的味道。','f1',s=>s.stats.fish],
 ['第一篇论文','我把录用邮件一字不落地看了三遍。','a0',s=>s.papers],
 ['告别研一','隔壁桌的师弟问我，哪台电脑的切屏键最灵。','h1',s=>s.level>=1],
 ['下班有个家','搬家只带了两样东西，电脑和鱼缸。','v2',s=>s.own.home||s.field.keeps[2]],
 ['小猫报到','小家伙踩了四下键盘，提交了第一篇跨物种论文。','u1',s=>s.own.pet],
 ['有了搭档','终于有人听懂我说的“脚步声离我们还有几秒”。','h2',s=>teamN(s)],
 ['年级前辈','换到窗边后，能看见新生扛着被褥从楼下走过。','h3',s=>s.level>=2],
 ['博士生涯','以前我问别人要数据，现在轮到别人来问我了。','h12',s=>s.level>=3],
 ['第一次出差','站台上有风，相机里有空位。','o14',s=>cityCount(s)],
 ['看见蓝眼泪','夜色里伸出一只爪子，拨亮了一整片海。','o15',s=>s.field.abroad.shots[28]],
 ['博士后入站','把旧工牌放进抽屉，希望下次能早点下班。','h15',s=>s.level>=4],
 ['第一次鱼王','观众席上，围观的小猫比人还多。','w9',s=>allRoyals(s)],
 ['十二小时','我把一整天折成小纸船，放回了湖里。','j11',s=>s.life.records.sss],
 ['轮到我当导师','原来从门外能看见靠窗那排电脑的倒影。','t2',s=>s.level>=5],
 ['实验室开张','把第一把备用钥匙交到了学生手里。','i1',s=>s.own.lab],
 ['第一次招生','他问，老师，我们可以在实验室养猫吗？','n0',s=>s.field.classroom.total],
 ['桃李初成','讲台上的人也有点紧张。','n8',s=>grads(s)+s.field.classroom.done],
 ['教授聘书','第一节课，讲如何优雅地保存进度。','h12',s=>s.level>=6],
 ['百万身家','最舍不得扔的还是当年那根小鱼竿。','j14',s=>wealth(s)>=1e6],
 ['当选院士','当年的导师发来一条语音，第一句还是论文怎么样了。','t3',s=>s.level===7],
 ['独立建所','今天，这座楼有了自己的名字。','i0',s=>s.final],
 ['同学们回来了','讲台是新的，笑声和从前一样。','i2',s=>phaseNow(s)>=1],
 ['把窗户打开','开始整理下一站出发要带的行李。','o13',s=>phaseNow(s)>=2],
 ['开放日倒计时','给大家写邀请函，第一封寄给老师。','i8',s=>phaseNow(s)>=3],
 ['毕业不散场','站在教室门口，我也想起那年第一次推开门的样子。','i14',s=>s.extra.show.points===SHOW_TARGET],
 ['薪火相传','老师把鱼竿递回来，说这一次换他来学。','j11',s=>s.field.watched]
];
const diaryState=()=>({days:arr(DIARY.length),before:arr(DIARY.length)});
const HONOURS=[
 ['优秀研究生导师','累计送走 4 位毕业生',s=>s.field.classroom.done+grads(s)>=4],
 ['最佳论文奖','发表 1 篇顶刊或累计 120 篇论文',s=>s.life.journal.accepted[5]||s.papers>=120],
 ['高被引学者','论文引用达到 1,000 次',s=>s.life.journal.cites>=1000],
 ['优秀科研团队','招齐四位同门，完成任意长期课题',s=>teamN(s)===4&&sum(s.life.camp.completed)],
 ['国家级科研项目负责人','建成国家级研究平台',s=>s.field.national],
 ['杰出教育贡献奖','新生中有 20 名顺利毕业',s=>s.field.classroom.done>=20],
 ['终身学术成就奖','完成研究所开放日',s=>s.extra.show.points===SHOW_TARGET],
 ['全国最受学生欢迎导师','有 10 名亲近达到 80 的新生毕业',s=>s.field.classroom.liked>=10]
];
function writeDiary(s,legacy=false){
 const f=s.field,b=f.book;
 DIARY.forEach(([,,,test],i)=>{
    if(!b.days[i]&&test(s)){
      b.days[i]=i===0?1:s.day;b.before[i]=i===0?0:+legacy
    }
 });
 HONOURS.forEach(([,,test],i)=>{if(!f.prize[i]&&test(s))f.prize[i]=s.day})
}
const PETS=['三花','小橘','蓝猫','小白','奶牛','暹罗','银虎斑','布偶','金渐层','狸花','小黑','鸳鸯眼'];
const catIcon=i=>'u'+[1,0,2,3,4,5,6,7,8,9,10,11][i];
const catPrice=(s,i)=>Math.round([0,680,1200,2400,4800,6600,9500,12800,25000,36000,60000,86000][i]*(1-.1*builtRoom(s,7)));
const CUSTOM_LOOK=['校园摄影师','猫猫讲师','雨天青蛙','海岛草帽'];
const lookCost=i=>[5200,10800,18600,26500][i];
const lookIcon=i=>i<6?'h'+(10+i):'u'+(i+6);
OUTFITS.push(...CUSTOM_LOOK.map((name,i)=>[name,i+6,'生活馆 · '+lookCost(i)+' 币']));
const TALES=[
 ['迟到的早餐','入学报到','工位上有一杯温豆浆，纸条上写着“上次你帮我签到的事，一笔勾销”。','放一包饼干回去','偷偷加两颗糖','下午，饼干袋里留了一张小抄。','吸第一口就知道，师兄已经帮你加过了。',s=>s.day>=1],
 ['老师的头像','回过 3 次群消息','群里出现了两个顶着同一张风景照的人。有人问，哪位是真导师？','等他们自己说','查看上次发言','说“别熬夜”的那位凌晨两点还在改稿。','发了二十张晚霞照片的那位是师妹。',s=>s.chat>=3],
 ['冒泡的文件夹','第一次钓鱼成功','导师问，名叫鱼类动力学的文件夹为什么这么大？','展示鱼获','给导师让座','他说，缺一个对照组。','他顺势接过鱼竿，坐了半个下午。',s=>s.stats.fish],
 ['评审的批注','发表第一篇论文','致谢里多了一句“感谢窗台上那只猫提供的陪伴”。','保留原文','添上猫名','编辑在下面加了个爪印。','校样回来时，猫成了通讯作者。',s=>s.papers],
 ['猫咪考勤','拥有电子宠物','小猫每天准点踩下空格键，组里打算给它发出勤奖。','颁一张奖状','开一盒罐头','奖状第二天就被它撕成了纸屑。','十分钟后，全楼的猫都按时上班了。',s=>s.own.pet],
 ['失踪的珍珠','合成奶茶 20 次','最后一颗珍珠在杯底打转，隔壁同学坚持说这是涡流。','搅个反方向','借根粗吸管','围观的师弟开始认真地画箭头。','现象消失了，但实验员很满意。',s=>s.stats.mix>=20],
 ['跑酷选手','橘猫跑酷 100 米','师弟想把跑步机接到键盘上，猫每跑一步，文档就多一个字。','先试一圈','给它放点猫粮','论文多出一整页的“喵”。','小猫学会了走捷径。',s=>s.stats.runBest>=100],
 ['双份夜宵','在猫咪食堂出餐','小票上写着两份，取餐口只有一个人。','打包带走','留一份在门口','回头一看，另一份已经探出了胡须。','盘子洗得很亮，边上有几枚爪印。',s=>s.extra.diner.served],
 ['第一张车票','到访北京','闭幕式上有人拿错了你的报告袋。里面是一份写满批注的老地图。','顺着地图找','去问问讲者','终点是家小店，最里面坐着当年的班长。','他带你去看学校里最老的银杏树。',s=>s.field.abroad.visits[0]],
 ['末班渡轮','到访上海','晚风吹起了两张名片，偏偏一张落在对方口袋里。','交换名片','一起看夜景','后来你们在同一篇论文上签了名。','照片里的灯光比散点图还整齐。',s=>s.field.abroad.visits[1]],
 ['借伞','到访杭州','湖边落雨，伞架只剩一把印着实验室编号的蓝伞。','给同门打电话','撑开看看','毕业三年的师兄从茶室里探出头来。','伞里画着一张从西湖到食堂的手绘地图。',s=>s.field.abroad.visits[2]],
 ['一叶书签','到访南京','翻开讲义，一片梧桐叶正好遮住了最难的公式。','把叶子夹好','拓下叶脉','下次翻到这一页，已经是又一年的秋天。','报告的封面终于有图了。',s=>s.field.abroad.visits[3]],
 ['环岛骑行','到访厦门','学术海报的纸筒绑在后座，骑起车来有点像尾翼。','慢慢骑','停下看海','追上你的同事笑得差点错过会场。','海风吹干了昨天的雨。',s=>s.field.abroad.visits[4]],
 ['锅底分组','到访成都','老师说，按能吃的辣度分组，方便交流。','坐清汤那边','挑战红汤','对面的同学把最后一颗丸子夹给了你。','第一轮交流的关键词是冰豆奶。',s=>s.field.abroad.visits[5]],
 ['海鸥审稿','到访青岛','一只海鸥叼走了你演讲稿的最后一页。','临场发挥','请同事帮忙','最精彩的部分恰好没写进稿子里。','他举起牌子，上面写着“谢谢大家”。',s=>s.field.abroad.visits[6]],
 ['海浪也发光','到访平潭','为等蓝眼泪，全组在沙滩上安静了整整十分钟。','收起相机','留一张合照','回去后，你还记得第一道蓝光的样子。','所有人都虚了，只有猫的眼睛亮得出奇。',s=>s.field.abroad.visits[7]],
 ['留灯','成为青年导师','已经下班了，实验室的灯还亮着。','轻轻推门','敲两下门','桌上摊着给你的第一张生日卡。','里面传来一阵手忙脚乱的纸响。',s=>s.level>=5],
 ['第一节组会','招收新生','学生迟到一分钟，刚好看见你在跟投影仪较劲。','让他搭把手','换成白板','一抬头，桌面上的鱼王也上了大屏。','那张歪歪扭扭的图后来成了组徽。',s=>s.field.classroom.total],
 ['隔壁的键盘声','指导学生一次','你路过工位，键盘声突然停了。','夸一句反应快','问问在写什么','他发现当年的师门绝学还管用。','原来他在做一款导师查岗小游戏。',s=>sum(s.field.classroom.coached)],
 ['两支浮漂','与学生一起上鱼','两支浮漂同时沉了下去。','一起收线','先帮学生抄鱼','两只鱼钩钓到了同一根水草。','第一张师生合照里，鱼比人显眼。',s=>s.field.classroom.paired],
 ['答辩前夜','送走一名新生','文件名从“终版”一路改到了“真的不能再改了”。','让他去休息','再练一次','第二天他精神很好，结束得很早。','你坐在第一排，忽然想起了自己的答辩。',s=>s.field.classroom.done],
 ['留给后来的人','回复校友的信','学生寄回了一叠写满批注的笔记。','放进书架','传给新同学','扉页上有你当年画的那条小鱼。','最后一页空着，等下一个人接着写。',s=>s.field.classroom.letters],
 ['第一把钥匙','建成一个房间','走廊的尽头多出一扇还没有门牌的门。','挂上门牌','先摆盆绿萝','每一个从门口经过的人都忍不住念了一遍。','半年之后，藤蔓已经爬上了书架。',s=>roomCount(s)],
 ['猫的办公室','建成猫咪活动室','门上写着“室主任正在接见访客”。','排队等候','从门缝看','访客是一团慢慢滚远的毛线。','室主任翻了个身，开始午休。',s=>s.field.rooms[7]],
 ['冠军的烦恼','钓到一条鱼王','鱼比缸大了那么一点点。','送它回湖里','先给它拍照','它在桥下绕了半圈，像是认得路。','小猫坚持要和照片一起入镜。',s=>allRoyals(s)],
 ['握在手心','通关一次推箱猫','那台老掌机的电池盖里塞了一张小纸条。','把纸条展开','交给借过它的同学','歪歪扭扭的箭头指向最后一关。','他想起借掌机那天，还在为期末考试发愁。',s=>sum(s.field.puzzle.clears)],
 ['等风来','拥有自己的小院','院里多了一张躺椅，可惜已经被晒太阳的猫占了。','搬张小凳子','挂个吊床','隔着篱笆，邻居递来一碟切好的瓜。','吊床也被占了。',s=>s.field.keeps[5]],
 ['回执','三条成长线全部达成','老师寄来一张皱巴巴的打印纸，上面是你研一的第一份周报。','从头读一遍','裱在墙上','最后一栏写着，下周争取早一点下班。','新生们都觉得那时的你比现在还忙。',s=>s.final],
 ['老座位','进入桃李满天下','搬进新楼那天，学生悄悄给你留了一个靠窗的座位。','坐一会儿','让给新生','窗外的树和当年那棵很像。','他回头问你，老师，这里能看到门口吗？',s=>phaseNow(s)>=1],
 ['一张圆桌','进入学术江湖','八个城市的朋友争论下次会议该在哪里办。','提议去平潭','请他们回学校','群公告很快改成了“记得带拖鞋”。','大家对食堂的意见出奇地一致。',s=>phaseNow(s)>=2],
 ['门口那束花','进入开放日','讲台上有一束用草稿纸折的花。','找找署名','留作纪念','每朵花背后都有一个熟悉的名字。','后来它成了新生参观时最爱看的展品。',s=>phaseNow(s)>=3],
 ['明天也见','看完最后一次查岗','毕业照背面还有一行空白，留给你写最后一句话。','常回来看看','记得准点下班','窗外传来熟悉的脚步声，这次没人急着切屏。','走廊里有人大声回了一句，老师您也是！',s=>s.field.watched]
];
const attended=s=>s.field.decisions.filter(i=>i>=0).length;
const waitingTales=s=>s.field.tales.filter(Boolean).length-attended(s);
function checkTales(s){
 TALES.forEach((r,i)=>{if(!s.field.tales[i]&&r[7](s))s.field.tales[i]=s.day})
}
function mementoAction(s,k,n){
 const f=s.field;
 if(k==='petChoose'&&s.own.pet&&PETS[n]){
   if(!f.cats[n]){
     const price=catPrice(s,n);if(!spend(s,price))return false;
     f.catCost+=price;f.cats[n]=s.day
   }
   f.companion=n;toast(PETS[n]+'来工位陪你啦','reward');return true
 }
 if(k==='suit'&&CUSTOM_LOOK[n]){
   if(!f.outfits[n]&&!spend(s,lookCost(n)))return false;
   f.outfits[n]=1;s.life.look=n+6;return true
 }
 if(k==='replyTale'){
   const i=n>>1;
   if(!f.tales[i]||f.decisions[i]!==-1)return false;
   f.decisions[i]=n%2;
   if(n%2)water(s).baits[1+i%4]+=4;
   else{s.energy=Math.min(100,s.energy+15);s.favor=Math.min(100,s.favor+1)}
   toast(n%2?'收到鱼饵 ×4':'精力 +15，导师好感 +1','reward');return true
 }
 return false
}


/* Append-only. Do not renumber any of the original 120 awards. */
const directorAwards=awards.length;
const countMarked=a=>a.filter(Boolean).length;
const kindsTotal=s=>countMarked(s.catches);
const petsTotal=s=>countMarked(s.field.cats);
const honorTotal=s=>countMarked(s.field.prize);
const shinyTotal=s=>countMarked(water(s).shine);
const souvenirTotal=s=>countMarked(s.field.abroad.souvenir);
const careerCount=s=>countMarked(s.field.classroom.jobs);
const grade3=s=>s.field.rooms.filter(v=>v===3).length;
const extraAwards=(category,rows)=>rows.forEach(([icon,name,desc,goal,test,prize])=>medal(category,icon,name,desc,goal,test,prize));
// 8 everyday records
extraAwards(0,[
 ['j12','课间十分钟','完成一关推箱猫',1,s=>sum(s.field.puzzle.clears),400],
 ['j12','整整齐齐','通过掌机全部 8 关',8,s=>countMarked(s.field.puzzle.clears),2400],
 ['h11','晚霞收藏员','准时下班 100 次',100,record('ontime'),3000],
 ['a9','把梦做完','累计午睡 200 小时',200,s=>s.stats.sleep/HOUR,2200],
 ['g4','身轻如燕','连续 60 天无伤下班',60,record('runClean'),8400],
 ['a11','十二点俱乐部','累计 100 天获得 SSS',100,record('sss'),15600],
 ['i0','千日长假','正常下班 1,000 天',1000,s=>s.stats.wins,35000],
 ['a2','万时法则','累计带薪摸鱼 10,000 小时',1e4,s=>s.stats.slack/HOUR,60000]
]);
// 16 angling goals
TOURS.forEach(([name],i)=>medal(1,fishIcon(64+5*i),name+'钓游记','集齐'+name+'的 5 种鱼获',5,s=>kindsIn(s,6+i),4000+1000*i));
extraAwards(1,[
 ['o7','海上星河','在平潭钓到蓝泪水母',1,s=>s.catches[99],5700],
 ['j14','五湖四海','集齐 14 位鱼王',14,allRoyals,50000],
 ['o5','百鱼图','收录全部 100 种鱼获',100,kindsTotal,80000],
 ['o3','珠光满篓','收录 50 种不同闪光鱼',50,shinyTotal,88000],
 ['o7','满天星斗','收录 100 种不同闪光鱼',100,shinyTotal,100000],
 ['a2','双竿同行','与学生并肩钓鱼 3 次',3,s=>s.field.classroom.paired,3500],
 ['j14','一池春水','在私人鱼塘指定一个钓场',1,s=>Number(s.field.pond>=0),8500],
 ['k4','愿者上钩','累计钓到 5,000 条鱼',5000,s=>s.stats.fish,52000]
]);
// 12 academic goals
extraAwards(2,[
 ['n0','新生报到','招收第一名新生',1,s=>s.field.classroom.total,500],
 ['n1','因材施教','七种特长的学生都招过',7,s=>countMarked(s.field.classroom.types),5000],
 ['n2','传道授业','通过私下指导与学生交流 30 次',30,s=>sum(s.field.classroom.coached),6500],
 ['n8','毕业季','带出第一届新生',1,s=>s.field.classroom.done,2600],
 ['n9','答辩顺利','指导 10 名博士毕业',10,s=>s.field.classroom.doctor,16500],
 ['n10','桃李天下','送出 50 名新毕业生',50,s=>s.field.classroom.done,30000],
 ['n11','各奔前程','校友解锁全部 6 种去向',6,careerCount,16800],
 ['n12','邮箱又满了','给 12 位毕业生回信',12,s=>s.field.classroom.letters,5400],
 ['n13','我的学生最懂我','学生亲近度达 80 后毕业 10 次',10,s=>s.field.classroom.liked,12000],
 ['i8','巡回报告','跨城出差完成 8 场报告',8,s=>s.field.abroad.reports,12800],
 ['i9','荣誉等身','获得 8 项学术荣誉',8,honorTotal,68000],
 ['p2','图书馆专架','累计发表 500 篇论文',500,s=>s.papers,67000]
]);
// 16 construction, lifestyle and long-term goals
extraAwards(3,[
 ['i0','第一块门牌','建设第一个研究所房间',1,roomCount,1600],
 ['i1','初具规模','六间房亮灯',6,roomCount,8200],
 ['i2','满院灯火','十二间房全部建成',12,roomCount,16200],
 ['i8','精装交付','把一间房升到 3 级',1,grade3,4400],
 ['i9','理想实验楼','全部房间升到 3 级',12,grade3,38000],
 ['i12','国家级平台','研究所升到 6 级',6,campusRank,33000],
 ['i14','总部落成','研究所升到 7 级',7,campusRank,62000],
 ['j13','同款认证','买下导师同款保温杯',1,s=>s.field.keeps[7],1200],
 ['i6','庭院深深','买下独栋小院',1,s=>s.field.keeps[5],15000],
 ['o14','海风如约','买下梦想退休小屋',1,s=>s.field.keeps[6],48000],
 ['j11','金色纪念','收藏金色摸鱼奖杯',1,s=>s.field.keeps[9],16000],
 ['j15','心愿清单','集齐生活馆 13 件珍藏',13,s=>sum(s.field.keeps),50000],
 ['u10','喵星人集合','迎接 12 位猫咪伙伴',12,petsTotal,13000],
 ['u13','百变小橘','收集 4 件定制装扮',4,s=>sum(s.field.outfits),7500],
 ['i2','学有所依','累计资助 100 万币',1e6,s=>sum(s.field.endowment),37000],
 ['a7','亿万富翁','个人总资产达到一亿摸鱼币',1e8,wealth,100000]
]);
// 16 travel cards
extraAwards(4,[
 ['o8','下一站见','去一座新的城市出差',1,cityCount,220],
 ['o11','行程过半','去过 4 座城市',4,cityCount,3400],
 ['o14','八城足迹','去过全部 8 座城市',8,cityCount,10000],
 ['o15','行李超重','带回 8 种纪念品',8,souvenirTotal,14500],
 ['u12','随手一拍','拍下一张旅途或家园照片',1,travelShots,240],
 ['o15','蓝眼泪','拍到平潭的蓝眼泪',1,s=>+!!s.field.abroad.shots[28],2500],
 ['u15','海岛日记','拍齐平潭的 4 个机位',4,s=>countMarked(s.field.abroad.shots.slice(28,32)),8000],
 ['u12','带你看世界','拍齐 32 张城市照片',32,s=>countMarked(s.field.abroad.shots.slice(0,32)),18000],
 ['i6','家里蹲旅行家','拍齐 6 张家园照片',6,s=>countMarked(s.field.abroad.shots.slice(32)),26000],
 ['p10','五十种风景','集齐校园、城市与生活的 50 张照片',50,photoCount,48000],
 ['j6','山海小食','尝遍平潭三味',3,s=>countMarked(s.field.abroad.dishes.slice(21)),1600],
 ['q4','一路吃过去','品尝 24 道地方菜',24,s=>countMarked(s.field.abroad.dishes),8200],
 ['j9','食堂招牌','解锁两道研究所招牌菜',2,s=>countMarked(s.field.meals),4200],
 ['q0','人间烟火','收齐外卖、料理、地方菜和招牌菜共 50 道',50,foodCount,32000],
 ['o9','交流使者','完成 5 次跨城合作走访',5,s=>s.field.abroad.links,7200],
 ['o13','不赶时间','完成 5 次跨城自由考察',5,s=>s.field.abroad.pass,7200]
]);
// 12 secrets and end credits
extraAwards(5,[
 ['i0','独立建所','完成建所篇的三件事',3,s=>countMarked(s.field.trails.slice(0,3)),7200],
 ['i2','桃李满天下','完成培养篇的三件事',3,s=>countMarked(s.field.trails.slice(3,6)),9200],
 ['i8','学术江湖','完成访学篇的三件事',3,s=>countMarked(s.field.trails.slice(6,9)),11200],
 ['i14','宾客如云','安排好开放日三项准备',3,s=>countMarked(s.field.trails.slice(9)),12000],
 ['t3','薪火相传','在开放日的最后一幕回应导师',1,s=>+s.field.watched,36000],
 ['g3','收信愉快','读完并回应一段新往事',1,attended,120],
 ['p0','灯下慢读','回应 16 段新往事',16,attended,3300],
 ['p11','每封都有回音','回应 32 段新往事',32,attended,18000],
 ['t1','我的导师有点忙','尝试全部五种反向查岗的回答',5,s=>countMarked(s.field.classroom.coached),3000],
 ['i12','门口留名','为研究所起个自己的名字',1,s=>+!!s.field.name,700],
 ['n15','生涯珍藏','让纪念册的 28 个瞬间都亮起来',28,s=>countMarked(s.field.book.days),24000],
 ['j11','时光收藏家','解锁其他 199 枚成就',199,s=>sum(s.badges.slice(0,199)),100000]
]);
ACH.push(...awards.slice(directorAwards));
const EXTRA_TAGS=['掌机选手','推箱高手','准点下班派','枕上学者','切屏大师','时间管理师','千日同窗','万时玩家',
 '京城钓客','沪上钓友','西湖闲客','秦淮船长','鹭岛海钓人','锦江游侠','栈桥老友','海岛钓师',
 '追光者','水域霸主','钓鱼图鉴家','闪光猎手','星河收藏家','双人钓友','池塘主人','垂钓宗师',
 '新晋导师','伯乐','金牌导师','毕业班主任','博导','桃李满天下','校友会长','见字如面','人气导师','巡回讲者','学术泰斗','著作等身',
 '实验楼主人','研究所总管','荣誉所长','海边退休客','薪火相传'];
const TITLE_IDS=[...Array.from({length:36},(_,i)=>120+i),156,158,162,165,192];
TAGS.push(...EXTRA_TAGS);
const titleOpen=(s,i)=>!!s.badges[TITLE_IDS[i-9]];
const FUND_ROUTES=[
 ['启航奖学金','新生每次毕业多获 10 点经费','i2',10000],
 ['校际访问基金','每次出差结束多获 20 次引用','i8',50000],
 ['流浪猫救助站','与小猫互动多得 2 点亲密度','u0',100000]
];
function sponsor(s,i){
 if(!s.final||!FUND_ROUTES[i])return false;
 const amount=FUND_ROUTES[i][3];
 if(!spend(s,amount))return false;
 s.field.endowment[i]+=amount;toast('致谢墙已更新 · '+FUND_ROUTES[i][0],'reward');return true
}


/* Preserve all historical positions, original asset values and cash. Reading
   an older game never consumes tickets, advances a trip or claims a prize. */
const HISTORIC={rod:1400,home:2600,bike:5000,studio:8800,cluster:16000,office:25000,villa:52000,base:85000,dome:175000};
const legacyOffset=s=>sum(Object.entries(HISTORIC).map(([k,v])=>s.own[k]?GOODS[k][2]-v:0));
const fixedValue=(s,row)=>s.field.oldKeys.includes(row[0])?HISTORIC[row[0]]:row[2];
const safeInstituteName=n=>typeof n==='string'&&Array.from(n).length<=10&&/^[\p{L}\p{N}·. _-]*$/u.test(n);
function upgradeField(s,template,fail){
 if(!s||s.ver!==SAVE_VERSION)return;
 if(Object.hasOwn(s,'field')){
   // A local preview predates the per-lake tracker and selectable glass.
   // Only initialize missing keys. Invalid existing counters still fail validation.
   if(s.field?.v===1){
     if(!Object.hasOwn(s.field,'glow'))s.field.glow=arr(14);
     if(!Object.hasOwn(s.field,'seabed'))s.field.seabed=!!s.field.keeps?.[11];
     if(!Object.hasOwn(s.field,'oldKeys')&&s.field.offset===0)s.field.oldKeys=[]
   }
   return
 }
 if(!s.extra?.show||!s.life?.waters||!s.own||!s.d||!s.stats)fail();
 const w=s.life.waters;
 for(const [v,old,len] of [[s.catches,60,100],[s.creel,60,100],[s.badges,120,200],[w.shine,60,100],[w.best,60,100],[w.pity,6,14],[w.dry,6,14]]){
   if(!Array.isArray(v)||v.length!==old&&v.length!==len)fail();
   while(v.length<len)v.push(0)
 }
 const f=s.field=fieldData();
 f.offset=legacyOffset(s);f.oldKeys=Object.keys(HISTORIC).filter(k=>s.own[k]);f.solo=f.grand=!!(s.own.base||s.own.dome);
 if(s.own.pet)f.cats[0]=s.day;
 if(s.final){
    const p=s.extra.show.points;
    thresholds.forEach((t,i)=>{
      if(p<t)return;
      f.trails[i]=s.day;
      if(i<3){f.grants++;f.tokens++}
      if(i>=9)f.fair[i-9]=1
    })
 }
 writeDiary(s,true);checkTales(s)
}
function checkField(s,int,exact,bounded,fail){
 const f=s.field,a=f.abroad,c=f.classroom,t=f.puzzle;
 const dateArray=(v,n)=>exact(v,n,0,s.day);
 const natural=(o,keys,max=1e12)=>keys.split(' ').forEach(k=>int(o[k],0,max));
 int(f.v,1,1);
 if(!safeInstituteName(f.name))fail();
 exact(f.glow,14,0,119);int(f.logo,0,5);int(f.decor,0,3);int(f.home,-1,5);int(f.pond,-1,13);
 int(f.companion,0,11);int(f.gift,0,SHOW_TARGET);
 int(f.offset,0,legacyOffset(s));
 if(f.oldKeys.some(k=>!Object.hasOwn(HISTORIC,k)||!s.own[k])||new Set(f.oldKeys).size!==f.oldKeys.length||f.offset!==sum(f.oldKeys.map(k=>GOODS[k][2]-HISTORIC[k])))fail();int(f.catCost,0,1e8);
 natural(f,'capital roomCost grants tokens early mentorDays');
 if(f.tokens>f.grants||f.grants>3||f.watched&&!s.extra.show.complete)fail();
 exact(f.rooms,12,0,3);dateArray(f.ribbons,12);exact(f.keeps,13,0,1);
 exact(f.endowment,3,0,1e14);exact(f.outfits,4,0,1);dateArray(f.cats,12);
 exact(f.meals,2,0,1);dateArray(f.tales,32);exact(f.decisions,32,-1,1);
 if(f.decisions.some((x,i)=>x!==-1&&!f.tales[i]))fail();
 dateArray(f.trails,12);dateArray(f.prize,8);exact(f.fair,5,0,3);
 dateArray(f.book.days,DIARY.length);exact(f.book.before,DIARY.length,0,1);
 if(f.latest.length>12)fail();f.latest.forEach(i=>int(i,0,11));
 if(f.home>=0&&!f.keeps[COLLECT_HOME[f.home]]||f.pond>=0&&(!f.keeps[5]||!lakeAllowed(s,f.pond))||f.companion&&!f.cats[f.companion])fail();
 int(a.next,0,7);int(a.mode,0,2);int(a.days,0,4);int(a.left,0,a.days);int(a.split,0,2);
 int(a.latest,-1,7);int(a.shot,-1,37);int(a.wall,-1,37);int(a.focus,0,8);int(a.entered,0,s.day);
 natural(a,'attempts reports links pass album');
 exact(a.visits,8,0,1e11);dateArray(a.dishes,24);dateArray(a.souvenir,8);dateArray(a.shots,38);
 if(a.shots.some((n,i)=>n&&!sceneUnlocked(s,i))||a.wall>=0&&!a.shots[a.wall]||a.shot>=0&&!sceneUnlocked(s,a.shot)||a.left&&!a.visits[a.next])fail();
 if(s.fishing.lake>=6&&!a.visits[s.fishing.lake-6])fail();
 natural(c,'total done paired round visits liked doctor letters');
 int(c.degree,0,1);int(c.policy,0,2);int(c.tandem,0,30);
 exact(c.jobs,6,0,1e10);exact(c.types,7,0,1e10);exact(c.coached,5,0,1e10);
 if(c.pupils.length>6||c.alumni.length>48||c.graduates.length>6||c.done+c.pupils.length!==c.total||sum(c.jobs)!==c.done||sum(c.types)!==c.total)fail();
 function student(p,alum){
   int(p.id,0,271);int(p.type,0,6);int(p.degree,0,1);int(p.joined,1,s.day);int(p.last,0,s.day);
   int(p.credit,0,100);int(p.heart,0,100);int(p.loyal,0,100);int(p.answer,-1,4);
   if(alum){int(p.job,0,5);int(p.day,p.joined,s.day);int(p.reply,0,s.day)}
 }
 c.pupils.forEach(p=>student(p,false));c.alumni.forEach(p=>student(p,true));c.graduates.forEach(p=>student(p,true));
 int(t.level,0,CRATES.length-1);int(t.clue,-1,3);int(t.steps,0,1e12);exact(t.clears,CRATES.length,0,1e11);
 if(t.history.length>90||t.on&&!f.keeps[0])fail();
 const size=boxStart(t.level).length;
 for(const pos of [t.pos,...t.history]){
    exact(pos,size,0,34);
    if(new Set(pos).size!==size||pos.some(q=>CRATES[t.level][q]==='#'))fail()
 }
}


/* Upgrade only recognized preview layouts. Called on detached copies by the
   vault, never replays the old day, awards, visits, rolls or shopping list. */
function migrateSemester(s,template,fail){
 if(!s||s.ver!==SAVE_VERSION||Object.hasOwn(s,'life'))return;
 const d=s.d;
 if(!d||!s.fishing||!s.stats)fail();
 for(const [a,old,len,value] of [[s.catches,16,60,0],[s.creel,16,60,0],[s.badges,37,ACH.length,0],[s.answers,33,STORIES.length,-1]]){
   if(!Array.isArray(a)||a.length!==old&&a.length!==len)fail();
   while(a.length<len)a.push(value)
 }
 s.life=lifeState();
 // Older successes always required 12 hours. Carry them forward as records.
 const r=s.life.records;
 r.ss=r.sss=s.stats.wins;r.bestSlack=Math.max(s.stats.wins?720:0,...s.history.map(row=>row[3]));
 r.twelveRun=r.twelveBest=r.maxStreak=s.stats.streak;
 if(!Number.isInteger(s.fishing.lake)||s.fishing.lake<0||s.fishing.lake>3)fail();
 s.fishing.lake=[0,1,3,4][s.fishing.lake];
 const j=s.life.journal;
 j.sent=j.accepted[0]=s.papers;j.impact=j.cites=s.papers;
 // Legacy counts have no weight measurements. Best weights deliberately
 // remain blank until these species are next observed.
 for(const k of ['canGo','workedOut','perkShield','researchPeak','samePage','lowWork','lastRevision'])d[k]=template.d[k];
 d.shift=d.started||d.done||d.t>0?2:Number(s.level>0);
 if(d.shift!==2)d.storyAt=d.shift?[48,121]:[34,83];
 d.canGo=canLeave(d)
}
function checkSemester(s,int,exact,bounded,fail){
 const l=s.life,w=l.waters,q=l.journal,c=l.camp,d=s.d;
 int(l.v,1,1);int(l.pinned,-1,ACH.length-1);int(d.shift,0,2);
 if(d.t>shift(d).end+.0001||l.clockOut&&s.quickFinish)fail();
 int(l.title,0,TAGS.length-1);int(l.skin,0,4);int(l.look,0,9);int(l.route,0,3);int(l.ride,0,3);int(l.theme,0,18);
 exact(l.perks,15,0,3);exact(l.decor,12,0,1);
 if(freePoints(s)<0||l.perks.some((v,i)=>v>skillLimit(i)||v&&!prerequisite(s,i)))fail();
 if(l.ride&&!l.decor[RIDES[l.ride]]||l.route&&!s.own[ROUTES[l.route][1]])fail();
 if(!canWear(s,'setTitle',l.title)||!canWear(s,'setSkin',l.skin)||!canWear(s,'setLook',l.look))fail();
 for(const k of Object.keys(l.records))bounded(l.records[k],0,1e13);
 exact(w.pity,14,0,1e12);exact(w.dry,14,0,54);
 exact(w.best,100,0,1e9);exact(w.shine,100,0,1e11);exact(w.baits,5,0,1e11);exact(w.tried,5,0,1e12);
 int(w.miss,0,89);int(w.used,0,4);int(w.lure,0,4);int(w.last,0,1e9);int(w.tank,0,3);int(w.decor,0,3);
 exact(w.ornaments,4,0,1);if(!w.ornaments[w.decor]||!w.ornaments[0])fail();
 if(w.shine.some((n,i)=>n>s.catches[i])||w.best.some((n,i)=>n&&!s.catches[i]))fail();
 if(w.others.length>=TANKS[w.tank][1]||w.others.length&&s.aquarium<0)fail();
 const fish=tankFish(s);if(fish.some(i=>!Number.isInteger(i)||!s.catches[i])||new Set(fish).size!==fish.length)fail();
 exact(w.contest.weights,3,0,130);exact(w.contest.medals,3,0,1e8);exact(w.contest.cups,4,0,3);
 int(q.target,0,5);int(q.samples,0,99);exact(q.accepted,6,0,1e11);
 if(q.queue.length>12||q.history.length>20||new Set(q.queue.map(m=>m.id)).size!==q.queue.length)fail();
 int(q.next,1,1e12);
 for(const m of q.queue){
   int(m.id,1,q.next-1);int(m.study,0,5);int(m.grade,1,5);int(m.critic,0,REPLIES.length-1);
   int(m.fee,0,1e5);int(m.state,0,3);int(m.chance,1,100);int(m.revision,0,1);int(m.due,1,s.day+4);
   if(typeof m.title!=='string'||typeof m.sample!=='boolean'||typeof m.wasRejected!=='boolean')fail()
 }
 for(const row of q.history){
   exact(row,5,0,s.day+10);int(row[0],1,s.day);int(row[1],1,5);int(row[2],0,3);int(row[3],0,5);int(row[4],0,7)
 }
 s.archive.forEach(a=>{if(a.grade!=null)int(a.grade,0,5);if(a.edits!=null)int(a.edits,0,1)});
 exact(c.bonds,6,0,60);exact(c.jobs,4,-1,2);exact(c.last,6,0,s.day);exact(c.talks,6,-1,5);exact(c.quests,6,0,s.day);
 exact(c.requests,6,0,1000);exact(c.stamps,12,0,s.day);
 if(c.progress.length!==12)fail();c.progress.forEach((v,i)=>bounded(v,0,ACTS[i][2]+.00001));
 int(c.week,0,weekNum(s));int(c.assistant,0,3);int(c.tour,0,7);int(c.tourType,0,2);
 int(c.meeting,0,3);int(c.program,0,1);int(c.budget,0,1e12);
 exact(c.invest,3,0,s.day+21);exact(c.partners,3,0,s.day);exact(c.travel,3,0,s.day);
 exact(c.allocation,3,0,PROJECT_GOAL-1);exact(c.completed,3,0,s.day);
 if(s.summary?.term){
   const {review,news,trophy}=s.summary.term;
   int(s.summary.prize,0,1e12);
   int(news.calendar,-1,11);int(news.trip,-1,2);if(!Array.isArray(news.projects)||news.projects.length>3)fail();news.projects.forEach(id=>int(id,0,2));
   for(let n of ['paid','share','budget','alumni'])int(news[n],0,1e12);
   for(let n of ['accept','revise','return','cites'])int(review[n],0,1e12);
   if(trophy){int(trophy.season,0,3);int(trophy.rank,0,2);int(trophy.score,1,390);int(trophy.pay,0,1e6)}
 }
}

/* A slot and its rotation history live in one localStorage item. setItem
   commits the complete envelope, so quota failures keep the previous save. */
const vault=(()=>{
 const prefix='moyu-institute.2.',mem=new Map();
 let store=null,changedElsewhere=false;
 try{store=window.localStorage;store.setItem(prefix+'probe','ok');store.removeItem(prefix+'probe')}catch{store=null}
 let current=1,rev='',problem=store?'':'本浏览器无法本地保存，请导出备份',savedAt=0;
 const key=i=>prefix+'slot.'+i;
 function val(k){try{return store?.getItem(k)??mem.get(k)}catch{return mem.get(k)}}
 function set(k,v){
   if(store){try{store.setItem(k,v);problem='';return true}catch{problem='没有足够的存储空间，请导出备份';return false}}
   mem.set(k,v);return true
 }
 function read(i){
  const raw=val(key(i));if(!raw)return null;
  try{const obj=JSON.parse(raw);return obj&&typeof obj.rev==='string'&&Array.isArray(obj.past)&&obj.past.length<=4&&obj.current&&obj.current.data?.ver===SAVE_VERSION?obj:{bad:true}}
  catch{return {bad:true}}
 }
 function validate(data){
  const template=createGame(27);
  const fail=()=>{throw Error('这不是完整的《摸鱼研究所》存档，原来的进度已保留。')};
  const int=(v,lo,hi)=>{if(!Number.isInteger(v)||v<lo||v>hi)fail()};
  function inspect(x,depth=0){
   if(depth>11)fail();
   if(typeof x==='string'&&(x.length>350||/[<>\u0000-\u0008]/u.test(x)))fail();
   if(typeof x==='number'&&(!Number.isFinite(x)||Math.abs(x)>1e14))fail();
   if(x&&typeof x==='object'){
     if(Object.keys(x).length>512)fail();
     for(const [k,v] of Object.entries(x)){
       if(!/^[a-zA-Z0-9_]+$/.test(k)||['__proto__','prototype','constructor'].includes(k))fail();
       inspect(v,depth+1)
     }
   }
  }
  inspect(data);
  // Early local previews used this same save version, before calendar and
  // dialogue preferences were added. Only those optional fields get defaults.
  if(data?.ver===SAVE_VERSION){
   if(data.d&&typeof data.d==='object')for(const k of ['workChain','workPeak','recess','breaks','lowWarn','tutorial'])if(!Object.hasOwn(data.d,k))data.d[k]=template.d[k];
   if(!Object.hasOwn(data,'booklet'))data.booklet=template.booklet;
   for(let k of ['repeatChoice','quickFinish'])if(!Object.hasOwn(data,k))data[k]=false;
   if(!Object.hasOwn(data,'answers')){
    data.answers=template.answers;
    if(Array.isArray(data.stories))for(let id of data.stories.slice().reverse()){
      if(Number.isInteger(id)&&id>=0&&id<2*STORIES.length)data.answers[id>>1]=id%2
    }
   }
  }
  // Slots from the 20-hour edition use the same envelope. Keep the original
  // array positions intact, and only upgrade known historic lengths.
  if(data?.ver===SAVE_VERSION&&!Object.hasOwn(data,'extra')){
   data.extra=template.extra;
   for(let [values,old,len,fill] of [
    [data.seen,12,APPS.length,0],[data.d?.appTime,12,APPS.length,0],
    [data.booklet?.visited,12,APPS.length,0],[data.answers,15,STORIES.length,-1],
    [data.badges,24,ACH.length,0]
   ]){
    if(Array.isArray(values)&&values.length===old)while(values.length<len)values.push(fill)
   }
  }
  function ensure(x,t){
   if(t===null)return;
   if(x===null||typeof x!==typeof t||Array.isArray(x)!==Array.isArray(t))fail();
   if(Array.isArray(t)){if(t.length&&x.length<t.length)fail();t.forEach((v,i)=>ensure(x[i],v))}
   else if(typeof t==='object')for(let k in t){if(!Object.hasOwn(x,k))fail();ensure(x[k],t[k])}
  }
  migrateSemester(data,template,fail);
  upgradeField(data,template,fail);
  ensure(data,template);
  // Older editions have no desktop preferences. Never infer a new player
  // from a day number, even if a previous save never opened its first app.
  if(Object.hasOwn(data,'station')){
   const p=data.station;
   if(!p||typeof p!=='object'||Array.isArray(p)||p.v!==1)fail();
   const nums=(list,lo,maxLen,hi)=>{
    if(!Array.isArray(list)||list.length<lo||list.length>maxLen||new Set(list).size!==list.length)fail();
    list.forEach(v=>int(v,0,hi))
   };
   nums(p.pins,1,8,27);nums(p.order,28,28,27);nums(p.recent,0,6,27);nums(p.known,0,28,27);
   int(p.tab,0,5);int(p.intro,0,13);int(p.day,1,data.day);int(p.dismissed,0,data.day);
   int(p.unread,0,64);int(p.visit,0,7);int(p.mentor,0,3);
   if(typeof p.advice!=='boolean'||typeof p.compact!=='boolean'||typeof p.novice!=='boolean')fail();
   if(!Array.isArray(p.log)||p.log.length>64||p.unread>p.log.length)fail();
   for(const entry of p.log){
     if(!Array.isArray(entry)||entry.length!==4||typeof entry[2]!=='string'||entry[2].length>150)fail();
     int(entry[0],0,1440);int(entry[1],0,4);int(entry[3],1,1000000)
   }
   if(p.intro&&(data.day!==1||data.summary||data.story))fail()
  }
  const d=data.d;
  if(data.ver!==SAVE_VERSION||!['safe','warn','check'].includes(d.phase)||(d.phase==='safe')!==!d.vis)fail();
  const bounded=(x,min,max)=>{if(!Number.isFinite(x)||x<min||x>max)fail()};
  const exact=(a,n,min,max)=>{if(!Array.isArray(a)||a.length!==n)fail();a.forEach(v=>int(v,min,max))};
  int(data.day,1,1e7);int(data.mode,0,2);int(data.level,0,7);int(data.study,0,5);int(d.app,-1,APPS.length-1);int(d.back,2,APPS.length-1);int(data.screen,0,1);
  int(data.wall,0,18);int(data.fishing.lake,0,13);int(data.focus,0,2);int(data.aquarium,-1,99);int(data.fishing.which,0,99);
  if(d.t<0||d.t>MAX||d.slack<0||d.slack>MAX+.0001||data.cash<0||d.done!==!!data.summary||d.slack>d.t+.02)fail();
  if(d.vis){
   if(d.vis.face!==d.face)fail();
   int(d.vis.face,0,3);int(d.vis.level,0,3);bounded(d.vis.elapsed,0,50);bounded(d.vis.duration,.5,20);bounded(d.vis.warn,.5,20);bounded(d.vis.exposure,0,30);
   if(typeof d.vis.line!=='string'||typeof d.vis.real!=='boolean')fail()
  }
  exact(data.answers,STORIES.length,-1,1);exact(data.badges,ACH.length,0,1);exact(data.seen,APPS.length,0,1);
  exact(data.booklet.stamps,12,0,1e7);exact(data.booklet.visited,APPS.length,0,1);
  exact(data.team,4,0,1);exact(data.catches,100,0,1e10);exact(data.creel,100,0,1e10);exact(data.menus,12,0,1e10);
  if(data.booklet.values.length!==12||d.appTime.length!==APPS.length||d.order.length>2||d.storyAt.length!==2)fail();
  data.booklet.values.forEach((n,j)=>bounded(n,0,WEEKS[j][4]+.1));
  Object.values(d.m).forEach(n=>bounded(n,0,1e8));
  int(data.teamMode,0,2);int(data.tea.max,1,7);int(d.storyN,0,2);int(d.video,0,7);
  int(d.paragraph,0,4);int(data.chat,0,1e12);int(data.fishing.phase,0,3);int(data.fishing.result,-2,99);
  int(d.hits,0,3);int(d.shields,0,4);int(data.merit,0,150);int(data.run.lane,0,1);
  int(data.papers,0,1e11);int(data.cash,0,1e14);int(d.inspector.pick,0,2);int(d.inspector.layout,0,2);int(d.inspector.index,0,3);
  bounded(data.energy,0,100);bounded(data.trust,0,100);bounded(data.suspicion,0,100);bounded(data.favor,0,100);
  if(data.story&&data.summary||d.done&&!d.started)fail();
  for(let k of ['work','workChain','workPeak','recess'])bounded(d[k],0,MAX+.01);
  d.appTime.forEach(v=>bounded(v,0,MAX+.01));int(d.breaks,0,10);
  data.stories.forEach(id=>int(id,0,STORIES.length*2-1));
  const z=data.extra,{farm:f,memory:m,dive:v,net:j,diner:q,show:r,photo:h,group:g}=z;
  exact(z.mail.days,SPOTS.length,0,data.day);
  if(z.mail.progress.length!==SPOTS.length)fail();
  z.mail.progress.forEach((row,i)=>{
    if(row.length!==2)fail();
    row.forEach((v,k)=>bounded(v,0,LETTER_TASKS[i][3+k][1]));
    if(z.mail.days[i]&&!letterDone(data,i))fail()
  });
  if(data.wall>=7&&!z.mail.days[data.wall-7])fail();
  if(data.summary?.letters!=null){
   const l=data.summary.letters;if(!Array.isArray(l)||l.length>12)fail();
   l.forEach(id=>{int(id,0,11);if(z.mail.days[id]!==data.day)fail()})
  }
  int(z.version,1,1);exact(z.mods,CLUB_GEAR.length,0,1);
  int(f.seed,0,7);exact(f.stock,8,0,1e11);exact(f.found,8,0,1e11);
  if(f.plots.length!==6||!canSow(data,f.seed))fail();
  for(let p of f.plots){int(p.crop,-1,7);bounded(p.left,0,p.crop<0?0:CROPS[p.crop][2])}
  int(m.theme,0,3);
  if(![6,8].includes(m.size)||!m.ids.length&&(m.up.length||d.app===13))fail();
  if(m.ids.length){
   exact(m.ids,m.size*2,0,7);exact(m.up,m.ids.length,0,1);
   if(m.ids.some(i=>m.ids.filter(v=>v===i).length!==2))fail()
  }
  int(m.a,-1,m.ids.length-1);int(m.b,-1,m.ids.length-1);
  bounded(m.flip,0,1);bounded(m.peek,0,5);bounded(m.cool,0,8);
  bounded(v.elapsed,0,DIVE_SECONDS);bounded(v.y,.1,.9);bounded(v.to,.1,.9);
  if(v.objects.length>12)fail();
  for(let p of v.objects){int(p.k,0,3);bounded(p.y,.1,.9);bounded(p.x,-.16,1.07);bounded(p.phase,0,100)}
  if(![3,4].includes(j.size)||!j.cells.length&&(j.goal.length||d.app===15))fail();
  if(j.cells.length){
   exact(j.cells,j.size*j.size,1,15);exact(j.goal,j.cells.length,1,15);
   if(!litNodes({size:j.size,cells:j.goal}).every(Boolean))fail();
   if(j.cells.some((v,i)=>![v,twist(v),twist(twist(v)),twist(twist(twist(v)))].includes(j.goal[i])))fail()
  }
  int(q.dish,0,FOODS.length-1);int(q.stage,0,2);int(q.kind,0,3);exact(q.found,FOODS.length,0,1e11);
  const order=FOODS[q.dish][1];
  if(q.recipe.some((k,i)=>k!==order[i])||(q.stage===0)!==(q.recipe.length<order.length))fail();
  int(r.plan,0,2);int(r.points,0,SHOW_TARGET);exact(r.built,8,0,1);exact(r.opened,8,0,data.day);
  if(r.complete!==(r.points===SHOW_TARGET)||r.points&&!data.final||r.seen&&!r.complete)fail();
  int(d.tutorial,-1,3);int(g.focus,0,3);exact(g.credit,4,0,CREDIT_MAX);exact(g.finished,4,0,data.day);
  if(g.finished.some((day,i)=>!!day!==(g.credit[i]===CREDIT_MAX)))fail();
  int(h.spot,0,spotCount(data)-1);exact(h.taken,12,0,1e10);exact(h.clear,12,0,1e10);
  bounded(h.x,0,1);bounded(h.y,0,1);bounded(h.wait,0,3);int(h.shots,0,1e11);
  if(h.shots!==sum(h.taken)||h.clear.some((n,i)=>n>h.taken[i]))fail();
  if(data.summary?.campus){
   const a=data.summary.campus;int(a.gain,0,SHOW_TARGET);int(a.venue,-1,7);int(a.stipend,0,1e7);
   if(!Array.isArray(a.graduates)||a.graduates.length>4)fail();
   a.graduates.forEach(i=>int(i,0,3))
  }
  if(data.history.length>42||data.archive.length>120||data.stories.length>36||data.run.obstacles.length>12)fail();
  data.history.forEach(r=>exact(r,6,0,1e14));
  if(data.chatLog.length&&data.chatLog.length!==2)fail();
  if(data.tea.sel>=0&&data.tea.grid[data.tea.sel]===-1)fail();
  for(let [a,l] of [[data.tea.grid,16],[data.stocks,3],[data.catches,100],[data.creel,100],[data.pins,4],[d.menu,4],[d.tasks,3],[data.team,4],[d.social,2]])if(a.length!==l)fail();
  d.social.forEach(id=>int(id,0,STORIES.length-1));d.tasks.forEach(id=>int(id,0,TASKS.length-1));
  d.menu.forEach(row=>int(row[0],0,MENUS.length-1));d.order.forEach(id=>int(id,0,3));
  data.tea.grid.forEach(x=>int(x,-1,6));int(data.tea.sel,-1,15);
  data.pins.forEach(n=>{int(n,-1,SHOP.length-1);if(n!==-1&&(!data.own[SHOP[n][0]]||SHOP[n][7]!==0))fail()});
  data.stocks.forEach(t=>{int(t.qty,0,30);int(t.price,8,125);int(t.cost,0,3750);if(t.hist.length>30)fail();t.hist.forEach(n=>int(n,8,125))});
  data.archive.forEach(x=>{if(!x||typeof x.title!=='string')fail();int(x.study,0,STUDIES.length-1);int(x.day,1,data.day)});
  data.run.obstacles.forEach(x=>{if(!x)fail();bounded(x.x,-128,800);bounded(x.h,1,100);int(x.k,0,2)});
  data.chatLog.forEach((x,i)=>int(x,0,i===0?THREADS.length-1:1));
  if(data.story){int(data.story.id,0,STORIES.length-1);int(data.story.choice,-1,1)}
  if(data.summary){
    const r=data.summary;if(!r||!Array.isArray(r.fresh)||typeof r.points!=='number'||typeof r.comment!=='string'||typeof r.earned!=='number')fail();
    r.fresh.forEach(id=>int(id,0,ACH.length-1));
    if(r.day!==data.day||r.level!==data.level||!['SSS','SS','S+','S','A','B','C'].includes(r.rank)||!['leave','late','caught'].includes(r.reason))fail();
    for(const k of ['win','weekly','promoted'])if(typeof r[k]!=='boolean')fail();
    for(const k of ['points','fish','papers','hits','clutch','evades','base','perf','quest','interest','earned','honors'])int(r[k],0,1e14);
    if(r.t!==d.t||r.slack!==d.slack)fail();
    if(r.festival){int(r.festival.index,0,11);int(r.festival.cash,0,1e9)}
  }
  if(data.life?.waters?.lastPay!=null)int(data.life.waters.lastPay,0,1e8);
  checkField(data,int,exact,bounded,fail);
  checkSemester(data,int,exact,bounded,fail);
  return data
 }
 function choose(i){current=i;const old=read(i);rev=old?.rev||'';savedAt=old?.current?.at||0;changedElsewhere=false;set(prefix+'last',String(i))}
 function commit(s,kind='auto',forced=false){
  if(!s)return false;
  const now=Date.now(),previous=read(current);
  if(!forced&&(previous?.bad||previous&&previous.rev!==rev)){changedElsewhere=true;problem='另一个窗口有新进度，已暂停覆盖。请先导出本局';return false}
  let old=previous?.bad?null:previous;
  const archive=old?.past||[],snap={data:s,at:now,kind},id=now.toString(36)+'-'+Math.random().toString(36).slice(2);
  if(old&&(['import','rollback','new','dawn','settle'].includes(kind)||now-(old.past?.[0]?.at||old.current.at)>90000||(!archive.length&&now-old.born>90000)))archive.unshift(old.current);
  const result={rev:id,current:snap,past:archive.slice(0,4),manual:kind==='manual'?snap:old?.manual||null,born:old?.born||now};
  if(!set(key(current),JSON.stringify(result)))return false;
  savedAt=now;rev=id;return true
 }
 function dump(data){
   if(!data)return;
   const url=URL.createObjectURL(new Blob([JSON.stringify({game:'摸鱼研究所',format:SAVE_VERSION,savedAt:Date.now(),data})],{type:'application/json'}));
   const link=document.createElement('a');link.download='摸鱼研究所-第'+data.day+'天-'+Date.now()+'.json';link.href=url;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
 }
 async function loadFile(file){
   if(!file||file.size>750000)throw Error('仅支持本游戏导出的 JSON 存档文件。');
   let obj=null;try{obj=JSON.parse(await file.text())}catch{throw Error('存档无法读取，请选择导出的 JSON 文件。')}
   if(obj?.game!=='摸鱼研究所'||obj.format!==SAVE_VERSION)throw Error('存档游戏名称或版本不匹配。');
   return validate(obj.data)
 }
 function last(){
   const i=Number(val(prefix+'last'));return [1,2,3].includes(i)?i:1
 }
 function restore(i,which='current'){
  const slot=read(i);let snapshot=typeof which==='number'?slot?.past?.[which]:slot?.[which];
  const s=validate(snapshot?.data);choose(i);return s
 }
 function fresh(i,s,kind){
   const previousSlot=current,previousRev=rev,stamp=savedAt,warning=changedElsewhere;
   current=i;changedElsewhere=false;
   if(commit(s,kind,true)){set(prefix+'last',String(i));return true}
   current=previousSlot;rev=previousRev;savedAt=stamp;changedElsewhere=warning;return false
  }
 current=last();rev=read(current)?.rev||'';
 return {commit,restore,read,choose,last,dump,loadFile,fresh,validate,
     get stamp(){return savedAt},get slot(){return current},get issue(){return problem},get conflict(){return changedElsewhere},get persistent(){return !!store}}
})();

function readLocal(k,def){
 try{const v=localStorage.getItem('moyu:s:'+k);return v==null?def:JSON.parse(v)}
 catch{return def}
}
function saveLocal(k,v){try{localStorage.setItem('moyu:s:'+k,JSON.stringify(v))}catch{}}
const sound=(()=>{
 let ctx,buffer,bus,bgm,unlocked=false,playing=false,quiet=false,loop;
 let enabled=readLocal('sound',true),tunes=readLocal('music',true),pending=false;
 function connect(){
   if(!enabled)return;
   try{
     if(!ctx){
       const C=window.AudioContext||window.webkitAudioContext;
       if(!C)return;
       ctx=new C();bus=ctx.createGain();bgm=ctx.createGain();
       bus.connect(ctx.destination);bgm.connect(bus);bgm.gain.value=.19;
     }
     if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
     unlocked=true;
     bus.gain.value=enabled?1:0;
   }catch{}
 }
 function load(){
   if(buffer||pending||!ctx)return;
   pending=true;
   const success=data=>ctx.decodeAudioData(data,b=>{
      buffer=b;pending=false;sync()
    },()=>{pending=false});
   const raw=atob(files.music.split(',')[1]),data=new Uint8Array(raw.length);
   for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
   success(data.buffer);
 }
 function sync(){
   if(!ctx)return;
   const on=enabled&&tunes&&playing&&!document.hidden;
   bus.gain.value=enabled?1:0;
   bgm.gain.setTargetAtTime(quiet?.046:.18,ctx.currentTime,.03);
   if(on&&buffer&&!loop){
     loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;
     const shift=buffer.duration>32.02?.023:0;
     loop.loopStart=shift;loop.loopEnd=Math.min(buffer.duration,32+shift);
     loop.connect(bgm);loop.start(0,shift)
   }else if(on&&!buffer)load();
   if(!on&&loop){loop.stop();loop.disconnect();loop=null}
 }
 function paint(){
   for(const btn of all('.audio')){
    icon(btn.querySelector('.ico'),enabled?'sound':'mute');
    btn.setAttribute('aria-label',enabled?'关闭声音':'打开声音');
    if(btn.querySelector('span'))btn.querySelector('span').textContent=enabled?'声音已开启':'声音已关闭';
   }
 }
 function fx(type){
   if(!enabled||!unlocked||!ctx||document.hidden)return;
   const t=ctx.currentTime;
   // Short non-musical interface sounds, in addition to the recorded score.
   function chirp(f,end,len,vol,shape='sine',delay=0){
    const o=ctx.createOscillator(),g=ctx.createGain(),at=t+delay;
    o.type=shape;o.frequency.setValueAtTime(f,at);
    o.frequency.exponentialRampToValueAtTime(end,at+len);
    g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+.006);
    g.gain.exponentialRampToValueAtTime(.0001,at+len);
    o.connect(g);g.connect(bus);o.start(at);o.stop(at+len+.01);
    o.onended=()=>{o.disconnect();g.disconnect()}
   }
   if(type==='knock'){chirp(485,240,.108,.22,'sine');chirp(233,123,.12,.13,'triangle')}
   if(type==='click')chirp(640,310,.093,.1,'triangle');
   if(type==='on')chirp(330,890,.16,.087);
   if(type==='off')chirp(240,60,.09,.09,'triangle');
   if(type==='warn'){
    chirp(132,52,.18,.21,'triangle');
    chirp(159,77,.17,.19,'triangle',.21);
    chirp(770,690,.15,.056,'square');
    chirp(770,690,.15,.045,'square',.215)
   }
   if(type==='check')chirp(280,133,.12,.09,'triangle');
   if(type==='hit'){chirp(230,52,.38,.102,'sawtooth');chirp(100,48,.36,.18)}
   if(type==='escape')chirp(790,1060,.12,.063);
   if(type==='win'){
    for(let n=0;n<11;n++)chirp(280+n*82,1260+n*32,.19,.06,'sine',n*.05);
   }
   if(type==='lose')chirp(390,72,.62,.14,'triangle');
 }
 paint();
 return{paint,connect,fx,sync,
   get tunes(){return tunes},
   scoreToggle(){tunes=!tunes;saveLocal('music',tunes);connect();sync()},
   music(on){playing=on;sync()},
   duck(on){quiet=on;sync()},
   toggle(){enabled=!enabled;saveLocal('sound',enabled);connect();paint();sync();fx('click')}
 };
})();

/* Each program is a real, resumable part of the desktop. */
const ABSTRACTS=[
 '本研究观察一天内的注意力变化，并记录脚步声与切换窗口的相关性。',
 '我们将实验对象随机分成两组。一组喝咖啡，另一组去排队买咖啡。',
 '结果显示，导师越靠近工位，文献的打开速度越快，相关性显著。',
 '实验样本偶尔被猫带走，具体去向仍有待进一步追踪。',
 '后续计划扩大研究范围，并申请一台专门用于观察鱼类的显示器。'
];
const CLIPS=[
 ['今天也要准点下班','橘子同学','冲刺！别错过末班车。'],
 ['猫猫观察员','校园夜话','听说这条河里有鱼王。'],
 ['新来的助研会飞','研究所日报','第一天上班就学会起飞。'],
 ['我就睡五分钟','猫咪日记','等模型跑完再叫我……'],
 ['快接住那杯奶茶','糖分研究员','无糖的也能这么甜？'],
 ['一只猫的毕业照','橘子同学','先把帽子扶好。'],
 ['海边的摸鱼大师','咸鱼频道','钓到一条比自己还大的鱼！'],
 ['盯住这颗星星','天文台','你看，它又过来了。']
];
const teaPic=k=>'<i class="drink tea'+k+'">'+art('a4')+'<b>'+(k+1)+'</b></i>';
const columns=(main,side,klass='')=>'<section class="program split '+klass+'"><div class="mainPane">'+main+'</div><div class="sidePane">'+side+'</div></section>';
const miniTitle=(title,body)=>'<div class="miniTitle"><b>'+title+'</b><small>'+body+'</small></div>';
const readingProgress=()=>'<section class="readProg"><div>论文进度 <span id="researchN"></span></div><div class="gauge"><i id="researchBar"></i></div></section>';
const sideline=(a,b)=>'<div class="linePair"><span>'+a+'</span><b>'+b+'</b></div>';
function paperScreen(s){
 const d=s.d;
 let p='<article class="paper"><div class="journal">猫 科 学 报　 ·　第 '+(s.papers+1)+' 期</div><h3 id="paperTitle">'+stName(s)+'</h3>'+
   '<p class="authors">橘子　等　｜　摸鱼研究所</p><div class="abs"><b id="paragraphTitle"></b><p id="abstract"></p></div>'+
   '<div class="fakeData"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div></article>';
 return columns(p,miniTitle('论文工坊','阅读中 · 可以安心查岗')+readingProgress()+
   '<small id="readDesc">整理段落还能降低怀疑。</small><div class="appActions">'+btn('整理段落 +6','edit','','yellow')+btn('换课题','research')+'</div>','reading')
}
function dataScreen(s){
 return columns('<div class="analysisWin"><header><i></i><i></i><i></i> 实验终端　/　EXP-'+String(100+s.stats.data)+'</header><canvas id="simChart" width="600" height="226"></canvas><b id="jobResult"></b></div>',
  miniTitle('运行分析','切到别的软件也能继续')+'<div class="readProg"><div>数据处理 <span id="jobN"></span></div><div class="gauge"><i id="jobBar"></i></div></div>'+
  '<small>每次归档科研 +18　<br>已归档 '+s.stats.data+' 组数据</small><div class="appActions">'+btn('开始计算','job','','yellow')+btn('课题','research')+'</div>','runningLab')
}
function runScreen(s){
 if(s.field.puzzle.on)return puzzleScreen(s);
 const r=s.run;
 return '<section class="program runner speed'+r.lane+'"><button class="viewRun" data-act="jump" aria-label="点击跳跃"><canvas id="trackRun" width="720" height="270"></canvas>'+
   '<span class="runTop"><b id="distTag"></b><b id="runLives"></b></span><span id="runPause" hidden></span></button>'+
   '<div class="runBar">'+(r.running?'<small>点画面或按 ↑ 跳跃</small>':'<div class="groupBtns">'+['慢跑','冲刺'].map((v,n)=>btn(v,'lane',n,r.lane===n?'mint':'')).join('')+'</div>')+
   (s.field.keeps[0]&&!r.running?btn('推箱猫','pocket','','mint'):'')+btn(r.running?'跳  跃':r.last?'再跑一次':'开始跑酷','jump','','yellow')+'</div></section>'
}
function teaScreen(s){
 const t=s.tea;
 return columns('<div class="teaRack">'+t.grid.map((v,i)=>'<button class="cupSlot '+(t.sel===i?'from':t.sel>=0&&v===t.grid[t.sel]?'same':'')+'" data-act="mix" data-n="'+i+'" aria-label="'+(v<0?'空位':TEAS[v])+'">'+(v<0?'':teaPic(v))+'</button>').join('')+'</div>',
   miniTitle('手摇奶茶店','点两个同级杯子，合成新口味。')+
   '<div class="teaTop">'+teaPic(t.sel<0?t.max:t.grid[t.sel])+'<div><small>'+(t.sel<0?'最高解锁':'已选中')+'</small><b>'+TEAS[t.sel<0?t.max:t.grid[t.sel]]+'</b></div></div>'+
   '<small>今日合成 '+(s.d.m.mix||0)+' 次　·　最高 8 级</small><div class="appActions">'+btn('补充 3 杯','more','','yellow',!t.grid.includes(-1))+btn('配方','recipes')+'</div>','teaGame')
}
function chatScreen(s){
 const last=s.chatLog.length?THREADS[s.chatLog[0]]:null,q=THREADS[s.chat%THREADS.length];
 const msg=(a,b,i)=>'<div class="message">'+art(i)+'<span><b>'+a+'</b>'+b+'</span></div>';
 return '<section class="program chat"><div class="messages">'+(last?'<div class="myReply">'+last[2+s.chatLog[1]][0]+'</div>'+msg(last[0],last[2+s.chatLog[1]][3],'a8'):msg('群公告','群消息能提高好感，也可能收到查岗提醒。','a14'))+msg(q[0],q[1],'h'+CONTACTS[s.chat%THREADS.length])+
 '</div><div class="sendLine"><button class="privateBtn" data-act="friends"><span id="typing"></span><b>同门私信 ›</b></button><div class="appActions">'+[0,1].map(i=>btn(q[i+2][0],'chat',i,i===0?'mint':'')).join('')+'</div></div></section>'
}
function foodScreen(s){
 let d=s.d,sumOrder=sum(d.order.map(i=>d.menu[i][1])),remaining=(s.own.fridge?4:3)-(d.m.food||0);
 return columns('<div class="takeout">'+d.menu.map(([m,price],i)=>'<button data-act="food" data-n="'+i+'" class="dish '+(d.order.includes(i)?'selected':'')+'">'+art('l'+m)+'<div><b>'+MENUS[m]+'</b><span>¥ '+price+'</span></div></button>').join('')+'</div>',
  miniTitle('今天吃什么？','选两样，刚好凑到目标价。')+
  sideline('目标','¥ '+d.target)+sideline('已选','¥ '+sumOrder)+
  '<small>小组请客，不扣币。还可拼 '+remaining+' 单</small>'+btn(remaining?'提交拼单':'今日已吃饱','food',-1,'yellow',!remaining||d.order.length<2),'order')
}
function marketScreen(s){
 let m=s.stocks[s.focus],pnl=m.qty*m.price-m.cost;
 return '<section class="program market"><div class="tickerBar">'+STOCKS.map((n,i)=>btn(n+'　'+s.stocks[i].price,'ticker',i,i===s.focus?'mint':'navy')).join('')+'</div>'+
  '<div class="trend"><canvas id="trend" width="760" height="214"></canvas><b>'+m.price+' 币 / 份</b><span id="tradeWait"></span></div>'+
  '<div class="positions"><span>持仓 '+m.qty+' 份</span><b>浮盈 '+(pnl>0?'+':'')+pnl+'</b><small>模拟市场 · 最多 30 份</small></div>'+
  '<div class="appActions">'+[1,5,-1,-30].map((n,i)=>btn(['买 1 份','买 5 份','卖 1 份','全卖'][i],'trade',n,n>0?'yellow':'',n<0&&!m.qty)).join('')+'</div></section>'
}
function petScreen(s){
 const p=s.pet,own=s.own.pet;
 return columns('<div class="catNook '+(p.travel?'travelling':'')+'"><div class="petTalk" id="meow"></div>'+art(own?catIcon(s.field.companion):'u0','calico')+'</div>',
  own?miniTitle(PETS[s.field.companion]+'的日常','小鱼干 '+p.food+' 份　·　旅行 '+p.visits+' 次')+
  '<button class="linePair pickPet" data-act="cats">换伙伴 ›<b>亲密度 '+p.bond+'</b></button>'+track(p.bond%100,100,'rose')+'<small id="petTip"></small><div class="appActions">'+
   btn('摸摸','pet',1,'yellow')+(p.food?btn('喂食','pet',0,'mint'):btn('补粮','pack'))+btn('远行','pet',2)+'</div>':
   miniTitle('窗边的小客人','给它一个猫窝，它就能住下来啦。')+sideline('小猫窝',coin(shopCost(s,GOODS.pet)))+'<small>可以摸摸、喂食，亲密后还会带回旅行礼物。</small>'+btn('领养三花','adopt','','yellow'),'catGame')
}
function napScreen(s){
 return columns('<div class="napPic"><span class="napZ">z Z Z</span>'+art('a9')+'<small>梦里没有早八</small></div>',
 miniTitle('工位午睡','恢复精力，每睡 48 游戏分钟做一个梦。')+'<div class="readProg"><div>精力 <span id="restPower"></span></div><div class="gauge"><i id="restBar"></i></div></div>'+
  '<small id="napTime"></small>'+btn('翻身 +6 精力','nap','','yellow'),'snooze')
}
function tapScreen(s){
 return columns('<button class="blockBeat" data-act="tap" aria-label="敲木鱼">'+art('a10')+'<b id="meritFx"></b><small>点木鱼 · 咚</small></button>',
  miniTitle('今日宜放松','每 50 功德自动抵挡一次查岗。')+'<div class="readProg"><div>功德 <span id="meritNow"></span></div><div class="gauge"><i id="meritBar"></i></div></div>'+
  '<small id="tapInfo"></small>'+btn('敲一下','tap','','yellow'),'temple')
}
function clipScreen(s){
 const d=s.d,[a,b,c]=CLIPS[d.video],liked=d.seenLikes.includes(d.lastClip);
 return columns('<button data-act="like" aria-label="点赞" class="clipArea"><canvas id="video" width="520" height="320"></canvas><b>'+c+'</b><i id="clipTime"></i></button>',
  miniTitle(a,'@'+b)+'<p class="clipLabel">今日已赞 '+(d.m.like||0)+' 次　<br>点赞可恢复 2 点精力</p><div class="appActions">'+btn(liked?'♥ 已赞':'♡ 点赞','like','','pink',liked)+btn('下一个 ›','clip')+'</div>','cinema')
}
function application(s){
 if(s.d.app>=12)return extraScreen(s);
 return [paperScreen,dataScreen,fishScreen,runScreen,teaScreen,chatScreen,foodScreen,marketScreen,petScreen,napScreen,tapScreen,clipScreen][s.d.app](s)
}

/* Six apps share the desktop clock. Only moving parts change between inputs. */
const appRow=(...items)=>'<div class="appActions">'+items.join('')+'</div>';
const countKinds=a=>a.filter(Boolean).length;
const cropArt=i=>art('x'+(i+8));
const viewTime=v=>Math.floor(Math.ceil(v)/60)+':'+two(Math.ceil(v)%60);
function gardenScreen(s){
 const f=s.extra.farm,seed=f.seed,ready=f.plots.filter(p=>p.crop>=0&&p.left<=0).length;
 const empty=f.plots.filter(p=>p.crop<0).length;
 const dry=f.plots.filter(p=>p.crop>=0&&p.left>0&&!p.water).length;
 let pots=f.plots.map((p,i)=>{
   const ripe=p.crop>=0&&!p.left,free=p.crop<0;
   const name=free?'播种':CROPS[p.crop][0];
   const top=free?'b14':ripe?'x'+(p.crop+8):'x7';
   return '<button data-act="sow" data-n="'+i+'" class="pot '+(ripe?'ripe':free?'bare':'')+'" aria-label="'+(i+1)+' 号花盆 · '+(ripe?'收获':free?'':p.water?'生长中':'浇水')+name+'">'+art(top)+
    (free?'<i>+</i>':ripe?'<i>✓</i>':p.water?'':art('x6','waterCan'))+
    '<span>'+name+(free?'':ripe?' · 收获':' <em id="grow'+i+'"></em>')+'</span></button>'
 }).join('');
 const title=ready?'成熟了 '+ready+' 株！':empty?'今天种什么？':dry?'浇一浇水':'等一场丰收';
 return columns('<div class="potGrid">'+pots+'</div>',
  miniTitle(title,'已收获 '+f.count+' 株　·　图鉴 '+countKinds(f.found)+' / 8')+
  appRow(btn(cropArt(seed)+CROPS[seed][0]+' ›','seeds'),btn(ready?'一键收获':empty?'全部播种':dry?'全部浇水':'已浇水','sow',-1,'yellow',!ready&&!empty&&!dry))+
  '<small>浇水缩短 30% 生长期。切换软件也能生长，每株收获 2 份食材。</small>'+
  appRow(btn('种植图鉴','collections'),btn(art('x4')+'去做饭','app',16,'mint')),'club garden')
}
function memoryScreen(s){
 const m=s.extra.memory,done=m.done,matches=sum(m.up)/2;
 let faces=m.ids.map((item,i)=>{
   const open=m.up[i]||m.peek||i===m.a||i===m.b;
   return '<button class="pairFace '+(m.up[i]?'paired':open?'flipped':'')+'" data-n="'+i+'" data-act="pair" aria-label="第 '+(i+1)+' 张'+(m.up[i]?'，已配对':open?'，图案 '+(item+1):'，未翻开')+'" '+(m.up[i]?'disabled':'')+'>'+
    (open?art(cardSets[m.theme][item]):'<i class="paw"><b></b><b></b><b></b><b></b></i>')+'</button>'
 }).join('');
 return columns('<div class="pairGrid rows'+(m.size/2)+'">'+faces+'</div>',
  miniTitle(done?'全部配对成功！':CARD_NAMES[m.theme],matches+' / '+m.size+' 对　·　翻牌 '+m.turns+' 次')+
  track(matches,m.size,'sunny')+
  '<small>'+(done?'已完成 '+m.wins+' 局，下一套是「'+CARD_NAMES[(m.theme+1)%4]+'」。':'翻开两张相同图案就能配对。可以免费偷看，不限时。')+'</small>'+
  (done?appRow(btn('再来 6 对','deal',6,'yellow'),btn('挑战 8 对','deal',8,'mint')):appRow(btn('偷看一下','peek','','yellow',m.cool>0,'id="peekCards"'),btn('重新发牌','deal',m.size))),
  'club memory')
}
const SEA_ITEMS=['p13','p15','p14','b12'];
function diveScreen(s){
 const b=s.extra.dive;
 const water='<div id="diveZone" role="img" aria-label="潜水区，点按或拖动控制高度"><div id="treasures"></div>'+
 art('x2','submarine')+'<div class="seaTop"><span id="diveTimer"></span><span id="diveCombo"></span></div>'+
 (b.active?'':'<div class="treasureLine">'+SEA_ITEMS.map((icon,i)=>'<span>'+art(icon)+['10','20','40','避开'][i]+'</span>').join('')+'</div>')+
 '<b id="diveGrace" hidden>准备继续</b></div>';
 const title=b.active?'正在潜水':b.rounds?'带回 '+b.picked+' 件宝物':'珊瑚海域';
 return columns(water,
   miniTitle(title,'最高 '+b.best+' 分　·　共 '+b.rounds+' 局')+
   '<div class="seaScore"><b id="diveScore">'+b.points+' 分</b><span id="diveLoot">+'+b.paid+' 币</span></div>'+
   '<small>点按或拖动海面，或用 ↑ ↓ 控制高度。碰到水母只会重置连击。</small>'+
   (b.active?appRow(btn('↑ 上浮','swim',-1,'mint'),btn('↓ 下潜','swim',1,'yellow')):btn(b.rounds?'再潜一次 · 35 秒':'开始寻宝 · 35 秒','dive','','yellow')),
  'club dive')
}
function netScreen(s){
 const m=s.extra.net,on=litNodes(m),total=m.cells.length;
 const map=m.cells.map((mask,i)=>{
   let path=['M50 50V0','M50 50H100','M50 50V100','M50 50H0'].filter((_,k)=>mask&(1<<k)).join(' ');
   return '<button data-act="turn" data-n="'+i+'" class="starCell '+(on[i]?'lit ':'')+(i===0?'origin':'')+'" aria-label="'+(i===0?'电源':(i+1)+' 号灯，'+(on[i]?'已连通':'未连通'))+'，旋转一格" '+(m.done?'disabled':'')+'><svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="7" fill="none"/>'+
    (i===0?'<circle cx="50" cy="50" r="26" fill="#ffe55a"/><circle cx="50" cy="50" r="16" fill="#fffce0"/>':'<circle cx="50" cy="50" r="14" fill="currentColor"/><circle cx="46" cy="46" r="4" fill="#ffffffb0"/>')+'</svg></button>'
 }).join('');
 return columns('<div class="starGrid" style="--dim:'+m.size+'">'+map+'</div>',
   miniTitle(m.done?'全部亮啦！':'灯串解谜','已亮 '+sum(on)+' / '+total+'　·　旋转 '+m.moves+' 次')+
   track(sum(on),total,'sunny')+
   '<small>'+(m.done?'累计完成 '+m.wins+' 张，独立点亮 '+m.perfect+' 张。':'点格子顺时针旋转，让左上角的电源接通所有小灯。')+'</small>'+
   (m.done?appRow(btn('再来 3 × 3','newNet',3,'yellow'),btn('试试 4 × 4','newNet',4,'mint')):appRow(btn('帮接一格','turn',-1,'yellow'),btn('换组灯串','newNet',m.size))),
  'club stars')
}
function bistroScreen(s){
 const q=s.extra.diner,f=s.extra.farm,[name,needs]=FOODS[q.dish];
 let recipe=needs.map((n,i)=>'<div class="'+(i<q.recipe.length?'used':q.recipe.length===i?'needed':'')+'">'+cropArt(n)+'<span>'+CROPS[n][0]+'</span></div>').join('');
 const tray=CROPS.map(([title],i)=>'<button data-act="ingredient" data-n="'+i+'" aria-label="'+title+'">'+cropArt(i)+'<span>'+title+'</span></button>').join('');
 const served=q.stage===2,cooking=q.stage===1;
 const home=needs.some(i=>f.stock[i]>0);
 const benefit=q.farm?(home?'加料开 · 消耗 1 份库存':'加料开 · 本单无库存'):'加料关 · 免费食材';
 const main=served?'<div class="readyMeal">'+art('b'+q.dish)+'<b>'+name+'</b></div>':'<div class="recipeBox">'+art('x4')+'<div><b>'+name+'</b><div class="recipe">'+recipe+'</div></div></div>';
 let side='';
 if(served)side=miniTitle(q.kind%2?'火候完美！':'出餐成功','精力 +'+(s.extra.show.built[2]?10:6)+'　·　好感 +1'+(q.kind>1?'　·　天台加料':''))+
  '<small>累计出餐 '+q.served+' 份，解锁 '+countKinds(q.found)+' / 12 道料理。</small>'+
  appRow(btn('看菜谱','collections'),btn('下一位','serve','','yellow'));
 else if(cooking)side=miniTitle('看准火候出餐','指针在绿色区域内，奖励更多')+
   '<div class="stove"><i style="width:'+stoveWidth(s)*100+'%"></i><b id="fork"></b></div>'+
   appRow(btn(benefit,'local','',q.farm?'mint':''),btn('出餐','serve','','yellow'))+
   '<small>天台加料可多得 14 币，没加也能出餐。</small>';
 else side='<div class="linePair"><b>按配方顺序备菜</b><small>第 '+(q.recipe.length+1)+' / '+needs.length+' 份</small></div><div class="ingredientTray">'+tray+'</div>';
 return columns(main,side,'club bistro')
}
function photoScreen(s){
 const f=s.extra.photo,i=f.spot;
 const photo='<button type="button" id="photoArea" aria-label="点画面移动对焦框，按回车对准小橘">'+scenicWall(i)+
   '<span class="viewLines"></span><span id="focusBox"></span><span class="photoLabel">'+SPOTS[i][0]+'</span>'+
   (f.wait>0?'<span class="snapFx"></span>':'')+'</button>';
 return columns(photo,
  miniTitle('校园摄影','已拍 '+countKinds(f.taken)+' / 12 处　·　'+money(f.shots)+' 张')+
  appRow(btn('快门','shoot','','yellow',f.wait>0,'id="shutter"'),btn('换地点','atlas','','mint'))+
  '<small id="cameraHelp">点画面移动对焦框，拍到小橘有额外奖励。</small>'+
  appRow(btn('辅助对焦','focusCat'),btn('委托','mail'),btn('开放日','openDay')),'club camera')
}
function extraScreen(s){
 return [gardenScreen,memoryScreen,diveScreen,netScreen,bistroScreen,photoScreen][s.d.app-12](s)
}
function extraLive(s,force){
 const a=s.d.app,z=s.extra;
 if(a===12){
   z.farm.plots.forEach((p,i)=>{if(p.left>0)setText('#grow'+i,viewTime(p.left/gardenRate(s)))})
 }
 if(a===13){
  const target=$('#peekCards');
  if(target){const m=z.memory;target.disabled=m.cool>0;setText(target,m.peek?'偷看中 '+Math.ceil(m.peek):m.cool?'冷却 '+Math.ceil(m.cool)+' 秒':'偷看一下')}
 }
 if(a===14){
   const b=z.dive,sub=$('.submarine'),pile=$('#treasures');
   sub.style.top=(b.y*100)+'%';sub.classList.toggle('shocked',b.inv>0);
   setText('#diveTimer',b.active?'剩 '+Math.ceil(DIVE_SECONDS-b.elapsed)+' 秒':b.rounds?'本次得分 '+b.points:'深海寻宝');
   setText('#diveCombo',b.active?'连击 ×'+b.chain:'共 '+b.total+' 件');
   setText('#diveScore',b.points+' 分');setText('#diveLoot','+'+b.paid+' 币');$('#diveGrace').hidden=b.grace<=0;
   if(pile.children.length!==b.objects.length)pile.innerHTML=b.objects.map(()=>'<i></i>').join('');
   b.objects.forEach((o,i)=>{
     const icon=pile.children[i],cls='art '+SEA_ITEMS[o.k];
     if(icon.className!==cls)icon.className=cls;
     icon.style.left=o.x*100+'%';icon.style.top=(o.y+Math.sin(o.phase)*.034)*100+'%'
   })
 }
 if(a===16&&z.diner.stage===1)$('#fork').style.left=stovePos(z.diner)*100+'%';
 if(a===17){
    const f=z.photo,ring=$('#focusBox'),key=$('#shutter'),okay=centered(s);
    if(force){ring.style.left=f.x*100+'%';ring.style.top=f.y*100+'%';ring.classList.toggle('locked',okay)}
    if(key.disabled!==(f.wait>0))key.disabled=f.wait>0;
    setText(key,f.wait>0?'冲洗中 '+Math.ceil(f.wait)+' 秒':'按快门');
    setText('#cameraHelp',f.wait>0?(f.good?'小橘入镜啦！':'拍到一张风景照。')+' 这里已拍 '+f.taken[f.spot]+' 张。':okay?'焦点对准小橘了！按快门，收集照片和额外奖励。':'点画面移动对焦框，拍到小橘有额外奖励。')
 }
}

/* In-window animations derive from the saved program clocks. */
const stripes=['#182242','#fa8b22','#ffc048','#f7f3db','#5f9ede','#d16620','#ffe9aa','#ef7983','#fefeee'];
function drawCat(g,cx,foot,pixel,phase,air=false,sleep=false,mirror=false){
  g.save();g.translate(Math.round(cx),Math.round(foot));g.scale(mirror?-pixel:pixel,pixel);
  const b=(x,y,w,h,k)=>{g.fillStyle=stripes[k];g.fillRect(x,y,w,h)};
  const box=(x,y,w,h,k)=>{b(x,y,w,h,0);b(x+1,y+1,w-2,h-2,k)};
  const step=Math.floor(phase*9)%4;
  const wave=air?1:step%2;
  // Tail, two independently moving paws, and the hems of the coat.
  b(-13,-6,10,4,0);b(-15,-9,5,5,0);b(-16,-11-wave,4,5,0);
  b(-15,-10-wave,2,4,2);b(-14,-7,3,2,1);b(-12,-5,7,2,2);b(-9,-5,1,2,5);
  if(!sleep){
    let near=air?3:[-1,1,3,1][step],far=air?-5:[-3,-5,-7,-4][step];
    box(far,-5,6,5-(step===0?1:0),2);box(near,-5,6,5-(step===2?1:0),3);
  }else{box(-6,-4,15,4,3)}
  g.translate(0,sleep?3:air?0:-wave);
  box(-6,-11,12,8,8);b(-5,-5,10,1,4);b(-2,-9,2,3,4);b(2,-8,1,1,0);
  if(!sleep){box(4,-10+wave,6,5,2);b(5,-9+wave,2,3,8)}
  // Ears, face, muzzle and tabby markings.
  b(-8,-19,18,9,0);b(-6,-21,14,13,0);b(-7,-23,5,7,0);b(4,-23,5,7,0);
  b(-6,-22,3,6,1);b(5,-22,3,6,1);b(-5,-21,1,3,7);b(6,-21,1,3,7);
  b(-7,-18,16,7,2);b(-5,-20,12,11,2);b(0,-20,1,3,5);b(-2,-20,1,2,5);b(2,-20,1,2,5);
  b(-7,-16,3,1,1);b(-7,-13,3,1,1);b(-4,-12,12,2,3);b(-3,-10,9,1,3);
  if(sleep||phase%4>3.84){b(-3,-14,3,1,0);b(5,-14,3,1,0)}
  else{b(-2,-16,2,3,0);b(6,-16,2,3,0);b(-2,-16,1,1,8);b(6,-16,1,1,8)}
  b(-4,-13,2,1,7);b(7,-13,2,1,7);b(2,-13,2,1,0);b(1,-12,1,1,0);b(4,-12,1,1,0);g.restore()
}
function stamp(g,id,x,y,w,h=w){const src=sprites[id];if(src)g.drawImage(src,Math.round(x),Math.round(y),w,h)}
function drawRun(s){
 const r=s.run,canvas=$('#trackRun');if(!canvas)return;
 let g=canvas.getContext('2d'),ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
 const height=Math.round(cap(720/ratio,240,548));
 if(canvas.height!==height)canvas.height=height;
 g.imageSmoothingEnabled=false;
 const floor=height-43,anchor=r.distance*11;
 g.clearRect(0,0,720,height);
 const b=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
 // The rooftop fence and planks move at different speeds.
 for(let i=-2;i<13;i++){
   let x=i*76-(anchor*.42)%76;
   b(x,floor-40,7,40,'#392961');b(x+2,floor-40,3,39,'#bc6c85');
   if(i%3===0){b(x-3,floor-53,13,16,'#302759');b(x,floor-51,7,11,'#fff89e')}
 }
 b(0,floor-39,720,5,'#4a2a5f');b(0,floor-33,720,2,'#f19b91');
 b(0,floor,720,45,'#36245c');b(0,floor+3,720,13,'#fb9a6a');b(0,floor+5,720,4,'#ffe0a2');b(0,floor+19,720,12,'#70407c');
 for(let i=-2;i<15;i++){
  let x=i*60-anchor%60;
  b(x,floor+4,3,12,'#9e546e');b(x-23,floor+19,4,12,'#2e235d');b(x,floor+20,28,3,'#a55580')
 }
 for(const item of r.obstacles){
  const {x,h,k}=item;
  b(x-2,floor-5,47,6,'#27194298');
  if(k===2){
    b(x+3,floor-h,30,h,'#172348');b(x+7,floor-h+4,22,h-7,'#ff6839');b(x,floor-9,37,9,'#182139');b(x+3,floor-7,31,5,'#ffbb32');b(x+7,floor-h+13,22,7,'#fffaee')
  }else{
    for(let y=0;y<h;y+=13){let m=Math.min(13,h-y);if(m<4)continue;
      b(x-(y%2)*4,floor-y-m,39,m,'#182048');b(x+2-(y%2)*4,floor-y-m+2,33,m-4,y%2?'#f15063':k===1?'#296bc1':'#1fcb99');b(x+6-(y%2)*4,floor-y-m+4,28,Math.max(1,m-8),'#fff9d2')}
  }
 }
 b(99,floor-3,79,5,'#251a4790');
 if(!r.hit||Math.floor(r.hit*12)%2===0)drawCat(g,140,floor-r.y,3.75,r.phase,r.y>0);
 if(r.shields>0){stamp(g,'star',68,floor-r.y-105,20,20)}
 setText('#distTag',Math.floor(r.distance)+' 米　+'+r.coins+' 币');
 setText('#runLives',r.running?'缓冲 ×'+r.shields:'纪录 '+s.stats.runBest+' 米');
 const pauseMark=$('#runPause');pauseMark.hidden=r.running&&!(r.grace>0);
 if(!pauseMark.hidden)setText(pauseMark,r.running?'准备继续…':r.last?'跑了 '+r.last+' 米':'跳过书堆，冲向下班！')
}
function drawClip(s){
 const d=s.d,v=d.video,t=d.appTime[11]%6,g=$('#video').getContext('2d');
 const wave=Math.sin(t*3),x=240+75*Math.cos(t*1.6),y=144+63*Math.sin(t*2.1);
 g.imageSmoothingEnabled=false;
 const bg=pics[['sky','lake','hills','sky','hills','hills','lake','sky'][v]];
 let w=Math.min(bg.width,bg.height*520/320);
 g.drawImage(bg,(bg.width-w)*(.5+.25*Math.sin(t)),0,w,bg.height,0,0,520,320);
 switch(v){
   case 0:drawCat(g,Math.floor(-60+t*119),251-Math.max(0,Math.sin(t*3))*66,6,t);break;
   case 1:stamp(g,'f15',x+28,y,116);drawCat(g,107,251,6,t);break;
   case 2:for(let i=0;i<4;i++)stamp(g,'blink',100+105*i,(t*138+i*70)%360,30);drawCat(g,x,y+90,6.5,t,true);break;
   case 3:g.fillStyle='#23234a60';g.fillRect(0,0,520,320);drawCat(g,251,252,8,t,false,true);stamp(g,'moon',331,36+10*wave,45);break;
   case 4:drawCat(g,x-65,270,7,t);stamp(g,'a4',x+9,60+110*Math.abs(wave),108);break;
   case 5:drawCat(g,174,249,7,t);stamp(g,'l14',280,115+8*wave,135);g.fillStyle=ink;g.fillRect(113,59+10*Math.sin(t*5),139,18);g.fillRect(138,71+10*Math.sin(t*5),88,20);g.fillStyle='#ffde51';g.fillRect(125,74+10*Math.sin(t*5),5,45);break;
   case 6:drawCat(g,100,245,5,t);stamp(g,'f12',550-t*134,36+76*wave,236);break;
   case 7:drawCat(g,257,255,7,t,false,false,Math.cos(t*1.6)<0);stamp(g,'star',217+170*Math.cos(t*1.6),97+80*Math.sin(t*1.7),53);break;
 }
 $('#clipTime').style.width=(t/6*100)+'%'
}
function chart(canvas,series,lab=false){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#2a456a';
 for(let i=0;i<12;i++)ctx.fillRect(Math.floor(i*w/12),0,2,h);
 for(let i=0;i<6;i++)ctx.fillRect(0,Math.floor(i*h/6),w,2);
 const low=Math.min(...series)-3,high=Math.max(...series)+3;
 ctx.beginPath();
 let x=0,y=0,color=lab?'#5af5bb':series.at(-1)>=series[0]?'#62eab7':'#ff8c8c';
 series.forEach((val,i)=>{x=16+(w-32)*i/Math.max(1,series.length-1);y=h-12-(h-(lab?29:62))*(val-low)/(high-low);if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
 ctx.lineWidth=5;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.stroke();
 ctx.lineTo(x,h);ctx.lineTo(16,h);ctx.closePath();ctx.fillStyle=color+'26';ctx.fill();
 ctx.fillStyle='#ffffbe';ctx.fillRect(x-6,y-6,12,12)
}
function setAction(key,title,locked=false){
 const el=win.querySelector('[data-act="'+key+'"]');if(el){el.disabled=locked;setText(el,title)}
}
function drawLive(s,force){
 if(s.d.app>=12){extraLive(s,force);return}
 const d=s.d,a=d.app,t=d.appTime[a];
 if(a===2){
    setText('#weatherNow',pondConditions(s));
    const waterArt=$('#deskapp .water');if(waterArt&&waterArt.className!=='water hour'+fishTime(s.d))waterArt.className='water hour'+fishTime(s.d)
 }
 if(a===2&&s.fishing.phase===2&&$('#fishPoint'))$('#fishPoint').style.left=100*reelPos(s.fishing)+'%';
 if(a===3&&(force||s.run.running))drawRun(s);
 if(a===11&&(force||t-clockPrev>=.035))drawClip(s);
 const tick=a===11?.035:.085;
 if(!force&&t>=clockPrev&&t-clockPrev<tick)return;
 clockPrev=t;
 if(a===0){
   setText('#paperTitle',stName(s));setText('#paragraphTitle',['摘 要','方 法','结 果','讨 论','展 望'][d.paragraph]);setText('#abstract',ABSTRACTS[d.paragraph]);
   const p=percent(s.rp,STUDIES[s.study][2]);setText('#researchN',p+'%');$('#researchBar').style.width=p+'%';
   setAction('edit',d.editTime?'整理中 '+Math.ceil(d.editTime)+' 秒':'整理段落 +6',!!d.editTime);
   setText('#readDesc',s.own.page&&!s.life.pageRest?'自动翻页中 · 已发表 '+s.papers+' 篇':d.t-d.lastRead>15?'停在同一页太久啦，整理一下吧。':'整理段落还能降低怀疑。')
 }
 if(a===1){
   const n=d.jobReady?100:d.job?Math.floor(100-d.job/d.jobLen*100):0;setText('#jobN',n+'%');$('#jobBar').style.width=n+'%';
   const status=d.jobReady?'已完成，等待归档':d.job?'正在分析样本 '+n+' / 100':'等待启动…';
   setText('#jobResult',status);
   setAction('job',d.jobReady?'归档 +18':d.job?'剩余 '+Math.ceil(d.job)+' 秒':'开始计算',d.job>0);
   chart($('#simChart'),arr(48).map((_,i)=>i>n*.48?8:11+Math.sin(i*.72)*4+Math.sin(i*1.7)*3+i*.16),true)
 }
 if(a===5){
   setText('#typing',d.chatLimit?'回复中 '+Math.ceil(d.chatLimit)+' 秒':'好感 '+s.favor);
   win.querySelectorAll('[data-act=chat]').forEach(b=>b.disabled=d.chatLimit>0)
 }
 if(a===7){if(force)chart($('#trend'),s.stocks[s.focus].hist);setText('#tradeWait',Math.ceil(5-d.tradeT)+' 秒后更新')}
 if(a===8){
   const p=s.pet;
   setText('#meow',!s.own.pet?'我可以留下来吗？':p.travel?'出门探险啦！':d.petTimer?(p.pose?'呼噜呼噜……':'真香！'):'喵，今天也来啦。');
   if(s.own.pet){
    setText('#petTip',p.travel?'还有 '+timeText(p.travel)+' 回家':d.petTimer?'小猫在撒娇…':p.bond<10||s.level<1?'研二且亲密度 10 可远行':'出门 6 游戏小时，带回一份礼物');
    win.querySelectorAll('[data-act=pet]').forEach(b=>b.disabled=p.travel>0||d.petTimer>0)
   }
 }
 if(a===9){
   setText('#restPower',Math.floor(s.energy));$('#restBar').style.width=s.energy+'%';
   setText('#napTime','已睡 '+timeText(d.sleep)+' · 做了 '+d.napGift+' 个梦');
   setAction('nap',d.sleep<3?'入梦中…':'翻身 +6 精力',d.sleep<3)
 }
 if(a===10){
  setText('#meritNow',s.merit+' / 150');$('#meritBar').style.width=s.merit/150*100+'%';
  setText('#tapInfo','今天敲了 '+(d.m.tap||0)+' 次 · 功德保护 '+Math.floor(s.merit/50))
 }
}

const ADVISER=[
 ['在吗？','这图发我一份。','发个进度吧。','收到消息了吗？'],
 ['数据怎么样？','这页讲一下。','给我看看。','图例再大一点。'],
 ['效率不错啊。','顺路来看看。','这就下班？','最近怎么样？'],
 ['我刚好路过。','这么认真呀。','还在看论文？','今天忙什么？']
];
const HOT={0:2,1:0,2:4,3:3,4:5,5:1,6:6,7:10,8:9,9:11,10:-1,11:7,12:8,13:8,14:-1,15:3,16:2,17:0,18:12,19:13,20:14,21:15,22:16,23:17};
function openAppView(){
 const s=game,d=s.d;
 stationOf(s);clearGesture();
 html('#caption',d.app===DESK?art('a13')+'我的桌面':art(appArt(d.app))+(d.app===3&&s.field.puzzle.on?'推箱猫':APPS[d.app]));
 $('#subCaption').classList.toggle('desktopTag',d.app===DESK);
 $('#winClose').hidden=d.app===DESK;
 win.style.setProperty('--bg','var(--'+(['hills','lake','sky'][s.wall]||'hills')+')');
 win.dataset.app=d.app;
 win.innerHTML=d.app===DESK?desktopView(s):application(s);
 cached='';pendingRepaint=false;displayKey=String(d.app);
 updateOffice(true)
}
function refreshProps(){
 let s=game;
 html('#deskProps',s.pins.map((i,t)=>{
   if(i===-1)return '<button data-act="room" aria-label="布置工位"><span>+</span></button>';
   let row=SHOP[i];
   return '<button data-act="prop" data-n="'+i+'" class="occupied" aria-label="'+row[1]+'" title="'+row[1]+'">'+art(row[5])+'</button>'
 }).join(''))
}
function energyDisplay(s){
 const d=s.d,fatigue=d.workChain>=2*HOUR,work=d.app===0||d.app===1;
 const number=Math.floor(s.energy+1e-7),low=s.energy<25;
 const state=low?'empty':s.energy<55?'warm':'fresh';
 const trend=work?(fatigue?'连轴转':'工作中'):liveApp(s)&&d.phase!=='check'?(s.energy>=100?'充沛':d.app===9?'午睡中':'恢复中'):'';
 const hint=work?(s.energy<=0?'累':'↓'):liveApp(s)&&s.energy<100&&d.phase!=='check'?'↑':'';
 const button=$('#energy');
 button.dataset.state=state;button.dataset.use=work?'out':hint?'in':'idle';
 button.setAttribute('aria-label','精力 '+number+' / 100　'+trend+'　查看状态');
 setText('#energyValue',number);setText('#energyMood',trend+hint);
 $('.powerTrack').setAttribute('aria-valuenow',number);
 $('#powerFill').style.transform='scaleX('+Math.min(1,s.energy/100)+')';
}
function updateOffice(force=false){
 if(!game)return;
 const s=game,d=s.d,v=d.vis,phase=d.phase;
 const watch=phase==='check',warn=phase==='warn';
 const sec=Math.floor(d.t*4);
 const key=[sec,s.station?.intro,s.station?.unread,d.app,canLeave(d),minOf(d.slack),s.cash,d.hits,d.shields,d.completed,phase,v?.hit,v?.skipped,!!openPage,s.mode,Math.round(s.energy),d.started,Math.floor((d.trip-d.t)/HOUR),performance.now()<autoHint].join('-');
 if(force||key!==cached){
   cached=key;office.dataset.light=phase;energyDisplay(s);
   setText('#dayLabel','第 '+s.day+' 天');setText('#clock',clockAt(d.t,d));
   setText('#amount',hm(minOf(d.slack)));setText('#grade',dayGrade(d));setText('#coins',tiny(s.cash));
   $('#fishBar').style.transform='scaleX('+Math.min(1,d.slack/TARGET)+')';
   const hour=localHour(d);
   icon($('#skyIcon'),hour>=19?'moon':'sun');
   all('.life canvas').forEach((el,n)=>icon(el,n<3-d.hits?'heart':'empty'));
   let armor=d.shields+Math.floor(s.merit/50);
   setText('#armor',s.mode===1?'∞':armor?'+'+armor:'');
   const tint=$('#tint');tint.style.background=hour>=19?'#0d1556':hour>=17?'#ff723d':'#ffdf7c';
   tint.style.opacity=hour>=19?.57:hour>=17?.29:hour<10?.11:0;
   const iconName=watch||warn?'alert':'check';icon($('#traffic canvas'),iconName);
   const guarded=liveApp(s);
   let label=d.started?(d.trip>d.t?(s.field.abroad.left?TOURS[s.field.abroad.next][0]+'访学中':'导师出差中'):guarded?'走廊安全':'安全 · 可以摸鱼'):'选个软件开始今天';
   if(warn)label=v.line;
   if(watch)label=v.hit?'被发现了！':v.skipped?'已保护':v.sit?'导师坐在旁边':'导师查岗中';
   setText('#signalWords',label);
   let pinnedNote='',pinned=s.life.pinned;
   if(pinned>=0&&d.started&&phase==='safe'&&!canLeave(d)){
     const [value,total]=medalProgress(s,pinned);
     const name=ACH[pinned][5]===5?'隐藏成就':ACH[pinned][0];
     const txt=ACH[pinned][2](s)?name+' · 下班领取':name+'　'+tiny(value)+' / '+tiny(total);
     pinnedNote=txt
   }
   $('#teacher').hidden=$('#talk').hidden=!watch;
   if(watch){
    if($('#teacher').dataset.who!==String(d.face)){paint($('#teacherSprite'),sprites['prof'+d.face]);$('#teacher').dataset.who=d.face}
    setText('#talk',v.hit?'这是什么软件？':v.sit?'坐下来一起看。':v.follow?'对了，还有件事。':ADVISER[v.face][v.level])
   }
   setText('#firstNote',shortHint(s,pinnedNote));
   const mode=d.app===0?'yes':'no';
   $('#swap').dataset.duty=mode;
   setText('#switchText',d.app===0?(watch||warn?'读论文中':'继续摸鱼'):d.app===1?'切论文':guarded&&warn?'快切论文':'切论文');
   $('#swapIcon').className='art '+(d.app===0&&!(watch||warn)?appArt(d.back):'a0');
   $('#todo').classList.toggle('done',canLeave(d));setText('#todo span:last-child',canLeave(d)?'下班':'今日');
   const tag=d.jobReady&&d.app!==1?'数据已就绪':d.app===DESK?modeNames[s.mode]:d.app<=1?'科研中':'摸鱼中';
   setText('#subCaption',tag);
   const justSaved=!rehearsal&&!vault.issue&&performance.now()<autoHint;
   $('#subCaption').classList.toggle('saved',justSaved);
   $('#subCaption').title=justSaved?'已自动保存':tag;
   updateBoards(s);drawCoach(s,force);
   if(force){
    office.dataset.skin=s.life.skin;
    office.classList.toggle('gaming',!!s.field.keeps[1]);office.classList.toggle('retroRig',!!s.field.keeps[12]);
    refreshProps();html('#termLink',art(WEEKS[weekId(s)][1])+WEEKS[weekId(s)][0]+' ›')}
 }
 if(v)$('#traffic i').style.transform='scaleX('+cap(warn?1-v.elapsed/v.warn:1-(v.elapsed-v.warn)/v.duration,0,1)+')';
 if(d.app>=0)drawLive(s,force)
}
function stopLoop(){cancelAnimationFrame(request);request=0}
function runLoop(){
 stopLoop();playLast=performance.now();clockPrev=0;
 if(!openPage&&game&&!game.summary&&!game.story)request=requestAnimationFrame(frame)
}
function frame(now){
 request=0;
 if(!game||openPage||game.summary||game.story)return;
 let dt=(now-playLast)/1000;
 if(dt>1.2&&game.d.started&&!game.station?.intro){pause();return}
 playLast=now;
 if(game.station?.intro)lessonTick(game,Math.min(.12,dt));else dayTick(game,dt);
 if(openPage||!game)return;
 if(pendingRepaint||displayKey!==String(game.d.app))openAppView();
 else updateOffice();
 deliverAlerts();
 if(game.d.started&&now-lastBackup>5000)save();
 if(dirty&&now-lastBackup>400)save();
 request=requestAnimationFrame(frame)
}
function begin(s){
 stopLoop();game=s;home.hidden=true;office.hidden=false;gameRoot.dataset.scene='active';
 $('#toast').hidden=true;layer.hidden=true;openPage='';pageTab='';office.inert=false;home.inert=false;
 mountStation(s);
 sound.connect();sound.music(true);sound.duck(s.d.phase!=='safe');
 refreshProps();openAppView();
 if(s.summary)showPanel('result');
 else if(s.story)showPanel('story');
 else if(s.final&&!s.finalSeen)showPanel('ending');
 else if(s.extra.show.complete&&!s.extra.show.seen)showPanel('finale');
 else runLoop()
}
function toHome(leaveAnyway=false){
 stopLoop();
 if(game&&!leaveAnyway&&!save()){
   confirmOp({name:'本局还没有保存成功',words:'可以先导出 JSON 留一份备份。',detail:'如果现在返回首页，本窗口还没有写入的进度将丢失。',yes:'仍然离开'},()=>toHome(true));return
 }
 clearAlerts();clearGesture();endIntro();
 game=null;panelStack.length=0;infoBox=null;home.hidden=false;office.hidden=true;layer.hidden=true;home.inert=office.inert=false;
 gameRoot.dataset.scene='home';sound.music(false);sound.duck(false);openPage='';
 $('#toast').hidden=true;homeUI()
}

/* The panel stack suspends every clock, including warning windows. */
const panelStack=[];
let returnFocus=null,infoBox=null,cardURL='',inFile=false;
const pages={
 quick:['快捷菜单','a13'],catalog:['全部软件','a13',['全部','最近使用']],arrange:['桌面设置','a13'],programInfo:['软件说明','a0'],
 road:['生涯路线图','h12'],weekGuide:['新生七日','h1'],adviser:['师姐来信','h1'],teachBack:['轮到你带新人','n0'],
 inbox:['消息记录','a5'],payDetail:['收入明细','a12'],dayRecord:['今日记录','a0'],
 institute:['研究所管理','i0',['生涯','楼层','院务','开放日']],identity:['研究所门牌','i12'],unit:['房间','i1'],
 cohort:['研究生院','n0',['在读','招生','校友录']],visitDesk:['反向查岗','n1'],travel:['学术出差','o15',['路线','相册','美食','纪念品']],
 city:['城市手册','o12'],lensView:['胶片相机','u12'],boutique:['生活馆','j12',['珍藏','住所','伙伴','衣橱']],
 diary:['生涯纪念册','p0',['记事','往事','荣誉','收集']],readTale:['新往事','p1'],printing:['纪念卡','u12'],
 life:['我的校园','h10',['日常','同门','生活']],skills:['成长技能','h15',['摸鱼','科研','经营']],
 review:['投稿信箱','a0',['选刊','审稿','影响力']],lab:['课题组经营','g14',['分工','交流','合作']],
 wardrobe:['个人装扮','h14',['头像','称号','主题']],medals:['成就清单','a11'],
 tackle:['钓鱼社','y7',['鱼饵','比赛']],species:['观察手记','a2'],contact:['同门私信','a5'],
 guide:['研究生生存手册','a0',['入门','桌面','成长','存档']],
 pause:['暂停一下','a9'],slots:['存档管理','a15'],checkpoints:['恢复进度','a15'],
 confirm:['确认操作','a15'],goals:['今日计划','a0',['任务','状态','得分','校历']],
 career:['我的研究所','a14',['生涯','课题','团队','巡查','资产']],
 shop:['摸鱼商店','a12',['工位','资产','补给']],
 room:['我的工位','a13',['物件','壁纸','鱼缸','装扮']],
 ach:['成果收藏','a11',['成就','鱼类','美食','论文','记录','来信']],
 seeds:['天台种子箱','x7'],atlas:['校园生活','x5',['相册','装备','图鉴','开放日','委托','学生']],mailcard:['校园明信片','b15'],finale:['研究所开放日','p11'],
 ponds:['选择钓场','a2'],story:['课间插曲','a5'],result:['下班报告','a11'],ending:['研究所纪念日','g15'],card:['今日纪念卡','a11']
};
const headerTip=(symbol,a,b,extra='',tone='')=>'<section class="heroStrip '+tone+'">'+art(symbol)+'<div><h3>'+a+'</h3><p>'+b+'</p></div>'+extra+'</section>';
const note=(a,b='')=>'<div class="hint '+b+'">'+a+'</div>';
const sub=(a,b='')=>'<div class="subline"><h3>'+a+'</h3><small>'+b+'</small></div>';
const cuts=(a,css='')=>'<div class="cuts '+css+'">'+a.map(([name,value])=>'<div><b>'+value+'</b><small>'+name+'</small></div>').join('')+'</div>';
const tag=(a,tone='')=>'<span class="tag '+tone+'">'+a+'</span>';
const grid=(items,klass='')=>'<div class="cards '+klass+'">'+items.join('')+'</div>';
const rowBox=(symbol,a,b,extra='',style='')=>'<section class="rowBox '+style+'">'+(symbol?(symbol.startsWith('<')?symbol:art(symbol)):'')+'<div class="explain"><b>'+a+'</b><p>'+b+'</p></div>'+extra+'</section>';
const progress=(name,value,max,c='',unit='')=>'<div class="prog">'+sideline(name,money(value)+' / '+money(max)+unit)+track(value,max,c)+'</div>';
const cleanText=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const needTag=(s,n)=>tag(s.level<n?ROLES[n][0]+'开放':'已解锁',s.level>=n?'green':'');
const duo=(a,b)=>'<div class="duo">'+a+b+'</div>';
const footBack=(name='返回')=>btn(name,'close','','yellow');
const popup=(body,foot='',heading='')=>({body,foot,heading});
const resumePanel=()=>btn('返回工位','resume','','yellow');
function showPanel(name,tab=0,how='push'){
 if(!Object.hasOwn(pages,name))return;
 if(!openPage){
  returnFocus=document.activeElement;
  panelStack.length=0;
  if(game&&!game.summary&&!game.story)save()
 }else if(how==='push'&&name!==openPage){
  panelStack.push({name:openPage,tab:pageTab,y:$('#content').scrollTop});
  if(panelStack.length>16)panelStack.shift()
 }
 if(how==='root')panelStack.length=0;
 clearGesture();stopLoop();openPage=name;pageTab=Number(tab)||0;
 home.inert=true;office.inert=true;layer.hidden=false;layer.dataset.page=name;
 $('#toast').hidden=true;
 sound.duck(true);paintPanel(false);
 const first=$('#panelHeader .close:not([hidden])')||$('#content button:not(:disabled)')||$('#panelFoot button:not(:disabled)');
 if(first&&document.querySelector(':focus-visible'))first.focus({preventScroll:true})
}
function paintPanel(retain=true){
 if(!openPage)return;
 const [title,ico,tabs]=pages[openPage],s=game,old=retain?$('#content').scrollTop:0;
 if(s)stationOf(s);
 const fn={quick:pocketPanel,catalog:catalogPanel,arrange:arrangePanel,programInfo:programPanel,road:roadPanel,weekGuide:weekPanel,adviser:advicePanel,teachBack:tutorPanel,inbox:inboxPanel,payDetail:payPanel,dayRecord:dayRecordPanel,institute:directorPanel,identity:identityPanel,unit:unitPanel,cohort:classPanel,visitDesk:studentPanel,travel:travelPanel,city:cityPanel,lensView:lensPanel,boutique:boutiquePanel,diary:diaryPanel,readTale:talePanel,printing:printPanel,life:lifePanel,skills:skillPanel,review:submissionPanel,lab:labPanel,wardrobe:wardrobePanel,medals:medalPanel,tackle:tacklePanel,species:speciesPanel,contact:contactPanel,guide:guidePanel,pause:pausePanel,slots:slotPanel,checkpoints:pastPanel,confirm:confirmPanel,goals:taskPanel,career:careerPanel,
   shop:shopPanel,room:roomPanel,ach:prizePanel,seeds:seedPanel,atlas:atlasPanel,mailcard:mailcardPanel,finale:finalePanel,ponds:pondPanel,story:storyPanel,result:resultPanel,ending:endingPanel,card:postcardPanel}[openPage];
 const result=fn(s,pageTab);
 setText('#panelName',result.heading||title);html('#panelIcon',art(ico));
 $('#panelHeader .close').hidden=['result','story','ending','finale'].includes(openPage);
 $('#panelTabs').hidden=!tabs;
 html('#panelTabs',tabs?tabs.map((k,i)=>'<button data-act="tab" data-n="'+i+'" class="'+(i===pageTab?'selected':'')+'" aria-pressed="'+(i===pageTab)+'">'+k+'</button>').join(''):'');
 html('#content',result.body);html('#panelFoot',result.foot);$('#panelFoot').hidden=!result.foot;
 $('#content').scrollTop=old;
 if(sound.paint)sound.paint()
}
function endPanel(){
 openPage='';pageTab=0;layer.hidden=true;home.inert=office.inert=false;panelStack.length=0;
 html('#content','');html('#panelFoot','');html('#panelTabs','');
 if(returnFocus?.isConnected&&returnFocus.tagName==='BUTTON')returnFocus.focus({preventScroll:true});
 if(game){
  if(game.summary){showPanel('result');return}
  if(game.story){showPanel('story');return}
  if(game.final&&!game.finalSeen){showPanel('ending');return}
  if(game.extra.show.complete&&!game.extra.show.seen){showPanel('finale');return}
  sound.duck(game.d.phase!=='safe');openAppView();runLoop()
 }else{sound.duck(false);homeUI()}
}
function closePanel(){
 if(!openPage||['result','story','ending','finale'].includes(openPage))return;
 if(panelStack.length){
  const pop=panelStack.pop();showPanel(pop.name,pop.tab,'back');$('#content').scrollTop=pop.y
 }else endPanel()
}
function pause(){if(game&&!openPage){if(game.station?.intro){actualSave();return}showPanel('pause')}}
function modeButtons(s){
 return '<div class="picks">'+modeNames.map((n,i)=>btn(n,'mode',i,i===s.mode?'mint':'')).join('')+'</div>'+
   note(['预警宽松，前三天各送一次保护。做不完任务也能正常下班。','查岗时自动切论文，爱心不会减少。绿灯后会自动返回原来的娱乐软件。','预警更短，查岗更频繁。可以随时换回轻松模式。'][s.mode])
}
function pausePanel(s){
 return popup(headerTip('l13','第 '+s.day+' 天　'+clockAt(s.d.t,s.d),'所有计时都已暂停。'+(vault.persistent&&!vault.issue?'进度已在本机保存。':'建议导出进度。'))+
 sub('难度','切换不丢进度')+modeButtons(s)+
 '<div class="pauseActions">'+btn(art('a15')+'存档管理','slots')+
 btn('<canvas class="ico"></canvas><span>声音</span>','sound','','audio')+btn(art('h1')+'生存手册','guide')+btn(art('a14')+'回到首页','home')+'</div>'+sub('游玩偏好')+
    '<div class="preferences">'+adviceToggle(s)+
    rowBox('','背景音乐','可单独关闭配乐，保留提示音。',btn(sound.tunes?'已开启':'已关闭','music','',sound.tunes?'mint':''))+
    rowBox('','熟悉的剧情沿用上次选择','第一次遇见的剧情仍会停下来。',btn(s.repeatChoice?'已开启':'已关闭','use','repeatChoice',s.repeatChoice?'mint':''))+
    rowBox('','到点自动下班','研一 17:00，研二起 21:00，自动结算工资。',btn(s.life.clockOut?'已开启':'已关闭','clockOut','',s.life.clockOut?'mint':''))+
    rowBox('','摸满 12 小时自动下班','适合冲 SSS，没摸满就玩到关门。两种自动下班方式只能选一种。',btn(s.quickFinish?'已开启':'已关闭','use','quickFinish',s.quickFinish?'mint':''))+'</div>',
 btn('继续游戏','resume','','yellow'))
}
const APP_GUIDES=[
 '整理段落赚科研，切回来就安全。','后台计算，别忘了回来归档。','等浮标动，指针进入绿区再收竿。','点画面或按 ↑ 跳过书堆。',
 '点两个同等级杯子合成，也能挪到空位。','回复同门，增加好感或获取情报。','选两样刚好凑到目标价，返币还补精力。','虚拟价格每五秒更新，可买卖持仓。',
 '领养三花后，喂食、摸摸、派它远行。','恢复精力，睡得够久还有好梦奖励。','攒够五十功德，自动抵消一次查岗。','看橘猫短片，点赞得币和精力。',
 '播种、浇水、收获。食材可送去猫咪食堂。','翻出相同图案。可以偷看，不限时间。','点按、拖动或用 ↑ ↓ 寻宝，避开水母。','点格子旋转，让左上角的电源接通全部小灯。','按配方放食材，在绿色区域出餐。','点击画面给小橘对焦，按快门收集照片。'
];
function guidePanel(s,i){
 let body='';
 if(i===0)body=guideTools(s)+headerTip('l13','今天几点下班，自己定','研一 09:00–21:00，17:00 可下班。研二起 09:00–23:00，21:00 可下班。每秒过 4 个游戏分钟，打开第一款软件开始计时。')+
 rowBox('a2','① 打开娱乐软件','钓鱼、合成奶茶、午睡等都能累计摸鱼时间。桌面、论文和跑数据不计入。')+
 rowBox('a0','② 黄灯切论文，绿灯再回来','按空格或点黄色「切论文」。红灯时等导师离开，绿灯再按一次，回到刚才的软件。')+
 rowBox('a9','③ 看顶部闪电安排休息','一直工作会消耗精力。摸鱼能慢慢回满，午睡恢复更快。后台跑数据不会额外扣精力。')+
 rowBox('a11','④ 到点就能下班','点下方「下班」结算工资，也能继续到关门。摸满 12 小时获最高评级 SSS。被发现三次会提前结算，保留收获。')+
 note('点右上角暂停，可改「悠闲」自动切屏，或开启到点下班。点橘猫头像可选技能、约同门、装扮工位。','notice');
 if(i===1)body=note('左右滑动或点分类换页，星标对应可选任务。右键或长按图标查看玩法、固定常用，按住拖动可排序。任务栏能打开全部软件和最近使用。')+
 grid(APPS.map((app,id)=>rowBox(appArt(id),app,APP_GUIDES[id])),'guideList');
 if(i===2)body=headerTip('g15','三条成长线，共享一份生涯','三线达成后开启院士四章，主线约 30 小时。按实际游玩推进，可随时存档。')+
 rowBox('g12','财富积累','收工资，卖鱼，投资房产。让资产和经营收入一起增长。')+rowBox('a0','科研晋升','阅读、跑数据、合作投稿。声望和论文达到门槛后，结算时自动晋升。')+
 rowBox('g14','研究所经营','布置工位、招同门、接管实验室。解锁反向查岗，最终建立校级研究院。')+
 rowBox('h12','投稿与技能','课题里可选普通刊直发或挑战分区期刊。自动投稿会帮忙返修。每晋升一级得 2 技能点，每 5 项成就再得 1 点。')+
 rowBox('w5','垂钓收藏','6 处本地钓场随职称开放，学术出差再解锁 8 处。鱼饵、天气、时段只影响概率。比赛每 3 个游戏周举办一次，可以慢慢收集。')+
 rowBox('i0','院士四章','独立建所、桃李满天下、学术江湖、研究所开放日。下班积累章节进度，助手默认代办必要事项。')+
 rowBox('u12','旅途与生活','去研究所查看出差路线、生活馆和纪念册。在相册里找小橘，集齐 50 张照片。游戏掌机还能解锁推箱猫。')+
 rowBox('n0','每年都有新同学','青年导师接管实验室后可反复招生。到学生工位反向查岗，邀请一起钓鱼，毕业后查看校友来信。')+
 
 note('每 7 个游戏日有组会和新的校园活动。在「今日计划 → 校历」查看纪念章、解锁四季壁纸。结局后仍可继续收集。');
 if(i===3)body=headerTip('a15','存档留在当前浏览器','开局、关键操作、结算和离开时保存，游戏中约每 5 秒再保存一次。')+
 rowBox('a9','随时中断','打开面板、切到后台都会暂停。离开期间没有扣心、收益或离线倒计时。')+
 rowBox('a15','三个独立档位','存档管理可手动备份、回退或导出 JSON。读取旧进度前会保留当前快照。')+
 rowBox('a13','换设备或换网址','先导出，再在新地址导入。浏览器隐私模式、清除数据或移动本地文件都可能使旧档不可见。')+
 note('游戏不会上传你的进度。分享战报图片即可，存档文件含完整生涯。');
 return popup(body,s?footBack():btn('知道了','close')+btn('进入游戏','start','','yellow'))
}
function taskPanel(s,i){
 const d=s.d,win=canLeave(d);
 if(i===3)return festivalPanel(s);
 let body='';
 if(i===0){
  body=shiftIntro(s)+pinStatus(s)+
    duo(btn('生涯路线图','road'),btn('新生七日','weekGuide'))+
    sub('可选任务',taskN(d)+' / 3　每项 '+payPerQuest(s)+' 币')+
    d.tasks.map(id=>{
     const [label,key,target]=TASKS[id],a=HOT[id],done=taskDone(d,id),v=(key==='slack'?d.slack:key==='work'?d.work:d.m[key]||0);
     const time=['work','slack','sleep'].includes(key),count=time?timeText(v):Math.min(Math.floor(v),target)+' / '+target;
     let jumpId=id===16?2:id===17?0:a;
     const action=done?tag('已完成','green'):id===14?btn('巡查','inspectPage'):jumpId>=0?btn('前往','taskApp',jumpId,'mint'):tag('进行中');
     return rowBox(jumpId>=0?appArt(jumpId):'a14',label,count,action)
    }).join('')+rowBox(WEEKS[weekId(s)][1],WEEKS[weekId(s)][0],s.booklet.finished===weekNum(s)?'本周纪念章已到手':WEEKS[weekId(s)][2]+'，下班时发奖。',btn('校历','tab',3))+
   mailShortcut(s)+
   note('到点下班即可结算。工作会赚科研奖励，摸鱼占比越高奖金越多。12 小时是最高成就。')
 }else if(i===1){
  body=headerTip('a9','还有 '+(3-d.hits)+' 颗心',s.mode===1?'悠闲模式会帮你切回论文。':'查岗保护 '+d.shields+' 次　·　木鱼保护 '+Math.floor(s.merit/50)+' 次')+
  '<article class="infoGauge powerExplain">'+progress('精力 · '+(s.energy<25?'有点累':s.energy<55?'需要休息':'状态不错'),s.energy,100,s.energy<25?'rose':s.energy<55?'sunny':'')+
   '<p>连续工作 '+timeText(d.workChain)+'　·　当前主动科研效率 '+Math.round(efficiency(s)*100)+'%</p><p>读论文和跑数据消耗精力，连续 2、4 小时后消耗加快。摸鱼会恢复精力，休息 20 个游戏分钟可解除连续工作疲劳。精力低于 25 时，主动科研速度降至 75%。</p>'+
   duo(btn('去午睡','taskApp',9,'mint'),btn(d.coffee?'今天已喝':s.own.coffee?'喝免费咖啡':'咖啡 · 10 币','use','coffee','yellow',d.coffee))+'</article>'+
   [[s.trust,'信任','提升后查岗间隔更长，还能申请基金。'],[s.suspicion,'怀疑','摸鱼会慢慢增加，整理段落可降低。'],[s.favor,'同门好感','群聊能提升好感，超过 60 点会延长预警。']].map(([num,n,ex],i)=>'<div class="infoGauge">'+progress(n,num,100,i===2?'rose':'')+'<p>'+ex+'</p></div>').join('')+
  note('预警额外提示 '+d.tip+' 次　·　咖啡'+(d.coffee?'已生效':'未使用')+(d.trip>d.t?'　·　免查岗 '+timeText(d.trip-d.t):''))
 }else{
  body=headerTip('a11',score(d)+' / 1000 分','预计绩效 '+payslip(s,win,score(d),taskN(d)).perf+' 币，按得分、摸鱼比例和科研成果计算。')+
   cuts([['摸鱼分钟',Math.min(720,minOf(d.slack))],['任务分',taskN(d)*50],['极限分',Math.min(50,(d.m.close||0)*10)],['无伤下班',win&&!d.hits?80:0]])+
   rowBox('a0','上限 1000 分','摸鱼每分钟 1 分，三个任务共 150 分。预警结束前 0.25 秒切屏，每次加 10 分，最多 50 分。')+
   rowBox('g4','额外 80 分','正常下班且没有扣心。评级按摸鱼时长，晋升无需满分。')+
   note('摸鱼满 4、6、8、10、12 小时，依次获得 B、A、S、SS、SSS。得分中的摸鱼时间最多计 720 分。')+
   progress('今日小游戏奖励',d.gameRewards,PASSIVE_MAX(s),'sunny',' 币')+
   note('小游戏收益额度用完后，仍能收集物品。工资、资产收入、成就与论文奖励另计。')
 }
 return popup(body,win?btn('再玩会儿','resume')+btn('下班结算','finish','','yellow'):resumePanel())
}

function careerPanel(s,i){
 let g=goals(s),d=s.d,b='',foot=resumePanel();
 if(i===0){
   const up=ROLES[s.level+1];
   b=headerTip(profileIcon(s),getRole(s)+'　·　第 '+s.day+' 天',up?'下一阶段　'+up[0]:'已晋升院士，继续经营你的研究所。',tag('第 '+(s.level+1)+' / 8 阶','navy'))+
   (up?progress('生涯声望',s.xp,up[1],'sunny')+progress('累计论文',s.papers,up[2],'')+note(up[3]+' 达到两项要求后，下班时晋升。'):'')+
   duo(btn('生涯路线图','road','','mint'),btn('生存手册','guide'))+fieldLinks(s)+dashboardLinks(s)+sub('生涯目标',g.filter(Boolean).length+' / 3')+
   rowBox('g12','财富自由','总资产 '+tiny(wealth(s))+' / 100 万　·　日收入 '+money(passive(s))+' / 500',g[0]?tag('达成','green'):btn('资产','tab',4))+
   rowBox('a0','科研登顶',getRole(s)+' / 院士　·　论文 '+s.papers+' / 100 篇',g[1]?tag('达成','green'):btn('课题','tab',1))+
   rowBox('g15','研究帝国','工位物件 '+gearN(s)+' / 12　团队 '+teamN(s)+' / 4<br>接管实验室 '+(s.own.lab?'✓':'○')+'　校级研究院 '+(s.own.dome?'✓':'○')+'<br>声望 '+money(s.xp)+' / 32,000',g[2]?tag('达成','green'):btn('经营','tab',2))+
   rowBox('i0',s.extra.show.complete?'毕业不散场 · 已通关':s.final?'院士篇 · '+chapterName(s):'院士四章',s.final?'已完成 '+money(s.extra.show.points)+' / '+money(SHOW_TARGET)+' 点生涯进度':'完成三条成长线即可独立建所。',btn('管理','headOffice','','yellow'))+
   rowBox('p12','学生培养 · '+grads(s)+' 人毕业',s.own.lab?'指导课题，收集毕业留言。':'接管实验室后，可以指导学生。',btn('带学生','students','','mint'))+
   sub('晋升路线','声望 / 论文篇数')+ROLES.map(([name,need,n],j)=>'<div class="rankStep '+(s.level>=j?'reached':'')+'">'+tag(j+1)+'<b>'+name+'</b>'+(s.level===j?tag('当前','green'):'')+'<span>'+money(need)+' / '+n+' 篇</span></div>').join('');
   foot=btn('研究所管理','headOffice','','mint')+(s.final&&!s.extra.show.complete?btn('自由的猫','replayEnd','','mint'):'')+(s.extra.show.complete?btn('重温','replayFinal'):'')+resumePanel()
 }
 if(i===1){
  const field=STUDIES[s.study],auto=s.autoSubmit;
  b=headerTip('a0','《'+stName(s)+'》',field[0]+'　·　已发 '+s.papers+' 篇　·　本篇稿费 '+currentFee(s)+' 币')+
    progress('科研进度',s.rp,field[2])+duo(btn('自动投稿 '+(auto?'开':'关'),'use','auto',auto?'mint':''),btn('手动投稿','submit','','yellow',s.rp<field[2]||s.life.journal.target>0&&s.life.journal.queue.length>=12))+
    journalLink(s)+
    note('整理段落 +6，归档数据 +18。团队与设备每分钟自动积累约 '+(teamRate(s)*60).toFixed(1)+' 点。切换课题保留百分比。')+
    sub('课题方向','要求 · 稿费')+grid(STUDIES.map(([name,l,need,pay],j)=>{
     let allowed=hasStudy(s,j),why=j===4?'购买办公室':j===5?'建设联合基地':ROLES[l][0];
     return rowBox('a'+(j===1?2:j===2?13:j>2?14:1),name,allowed?need+' 点 · '+manuscriptPay(s,j,s.life.journal.target)+' 币':why+'开放',s.study===j?tag('研究中','green'):allowed?btn('选择','study',j):tag('待解锁'))
    }))+
    sub('申请基金','信任 '+Math.floor(s.trust))+
    (s.grants?note('基金支持中，剩 '+s.grants+' 天。课题提速，每篇另加 35 币。','notice'):
     ['校内启动基金','独立研究基金'].map((n,j)=>rowBox(j?'a14':'a1',n,ROLES[3+j][0]+' · 信任 '+(j?65:40)+'　资助 '+(j?6:3)+' 天',
      btn(coin(j?800:300)+' 申请','grant',j,'yellow',s.level<3+j||d.grant))).join(''))
 }
 if(i===2){
  b=headerTip('a14','同门团队　'+teamN(s)+' / 4','招募后长期生效，每位同门都会自动积累科研进度。')+
   '<div class="picks">'+['均衡','主攻科研','经营优先'].map((n,j)=>btn(n,'teamMode',j,s.teamMode===j?'mint':'',!teamN(s))).join('')+'</div>'+
   note(['均衡协作，稳定积累科研进度。','团队科研速度提升 55%。','团队科研保留 60%，每位成员每天额外赚 125 币。'][s.teamMode])+
   CREW.map(([name,title,level,price,,desc],j)=>{
     let available=s.level>=level&&(j!==3||s.own.base);
     return rowBox('h'+j,name+' · '+title,available?desc:j===3?'建好联合研究基地开放。':ROLES[level][0]+'阶段开放。'+desc,
        s.team[j]?tag('已入组','green'):btn(coin(price)+' 招募','hire',j,'yellow',!available))
   }).join('')+rowBox('h6','课题组经营','安排学生项目，选择助理和学术交流行程。',btn('去管理','program','','mint'))+sub('反向查岗')+rowBox('g14','体验一天当导师','晋升青年导师并接管实验室后开放。',btn('查看','tab',3));
  foot=coin(s.cash)+resumePanel()
 }
 if(i===3){
  const v=d.inspector;
  if(!s.own.lab)b=headerTip('t2','轮到你当导师了','成为青年导师后，在商店「资产」中接管实验室，即可巡查同学的工位。')+
     note('每天三道观察题，找出正在摸鱼的同学。答对两题就有经营奖励。')+btn('查看资产商店','assets','','yellow');
  else b=headerTip('t2',v.done?v.good>=2?'今日巡查成功':'今日巡查结束':'哪台电脑正在摸鱼？',v.done?'答对 '+v.good+' / 3　·　明天可以再来。':'第 '+(v.index+1)+' / 3 间　·　已答对 '+v.good+' 次')+
     (v.done?note(v.good>=2?'管理奖励 150 币和 3 点好感已到账。':'没事，大家都很会隐藏。'):'<div class="inspection">'+supervisorCases(d).map((text,j)=>'<button class="inspectSeat" data-act="inspect" data-n="'+j+'"><span>'+(j+1)+' 号工位</span>'+art('a13')+'<b>'+text+'</b></button>').join('')+'</div>'+note('看工位上的活动，找出在休闲的同学。三次里选对两次，可得 150 币。'))+
     cuts([['累计成功',s.stats.inspect],['同门人数',teamN(s)],['好感',s.favor]])
 }
 if(i===4){
  const owned=earnedAssets(s),market=sum(s.stocks.map(t=>t.qty*t.price));
  b=headerTip('g12','总资产 '+money(wealth(s))+' 币','含现金、持仓、合作本金、工位、生活升级和房产原价。招募费和补给另计。')+
   cuts([['现金',tiny(s.cash)],['持仓',tiny(market)],['实物资产',tiny(sum(owned.map(row=>row[2]))+clubAssets(s)+lifestyleValue(s)+fieldAssets(s))],['日收入',tiny(passive(s))]])+
   progress('财富目标',wealth(s),1000000,'sunny')+progress('每日固定收入',passive(s),500)+
   duo(btn('校内合作','partners','','mint'),btn('我的生活','realty'))+
   rowBox('x5','休闲装备和设施','总值 '+money(clubAssets(s))+' 币　·　项目额外日入 '+money(venueIncome(s))+' 币',btn('查看','workshop'))+
   sub('持有物件和房产',owned.length+' 件')+(owned.length?grid(owned.slice().reverse().map(row=>rowBox(row[5],row[1],money(fixedValue(s,row))+' 币'+(row[4]?' · 基础日入 +'+row[4]:'')))):note('可以先从桌面鱼缸和咖啡机开始。'))+
   note(incomeRule(s))
  foot=btn('购置资产','assets','','yellow')+btn('返回工位','resume')
 }
 if(i===3&&director(s))b+=rowBox('n0','到学生桌边看看','反向查岗，私下指导或邀请学生一起钓鱼。',btn('去看看','cohort','','yellow'));
 if(i===2)b+=rowBox('n8','研究生院','分届招生、指导新生和查看毕业去向。',btn('招生','admissions'));
 if(i===4)b=duo(btn('生活馆','boutique','','mint'),btn('研究所扩建','affairs'))+b;
 return popup(b,foot)
}
function shopPanel(s,i){
 const d=s.d,words=['买下就会自动生效，最近 4 件会摆在工位上。','资产每天结算收入。接管实验室后，能体验导师查岗。','冰美式即买即用。出差券买好后，在「工位」使用。'];
 const content=SHOP.map(([k,name,price,level,per,symbol,description,group],j)=>{
   if(group!==i)return '';
   price=shopCost(s,SHOP[j]);let owned=s.own[k]&&group<2,locked=s.level<level,spent=(k==='cup'&&d.coffee)||(k==='trip'&&(d.book||d.tripUsed))||(k==='foodbag'&&s.pet.food>=100);
   let button=owned?tag('已拥有','green'):spent?tag('已购买'):locked?tag(ROLES[level][0]+'开放'):btn(coin(price)+' 购买','buy',j,'yellow');
   return '<article class="shelf '+(locked?'waiting':'')+'">'+art(symbol)+'<div class="goods"><h4>'+name+'</h4><p>'+description+'</p></div><div class="shelfFoot"><small>'+(per?'基础日入 '+money(per)+' 币':locked?coin(price):group===2?'补给':'')+'</small>'+button+'</div></article>'
 }).filter(Boolean);
 return popup(duo(btn('生活馆','boutique','','mint'),btn('研究所扩建','affairs'))+note(words[i]+(i<2?' '+incomeRule(s):''))+(i===1?duo(btn('校内合作','partners'),btn('生活升级','realty','','mint')):i===2?rowBox('z13','钓鱼社补给','鱼饵可以直接买，也可以用天台作物换。',btn('鱼饵','baitshop')):'')+(i===0?rowBox('x5','休闲装备','喷灌、磁铁、灶台等，已安装 '+sum(s.extra.mods)+' / 8 件。',btn('去改装','workshop','','mint')):'')+grid(content,'shopGrid'),'<div class="funds">'+coin(s.cash)+'<small>每天 +'+money(passive(s))+'</small></div>'+btn('我的工位','room')+footBack('返回'))
}
function propControl(s,k){
 const d=s.d;
 if(k==='coffee'||k==='cup')return btn(d.coffee?'已喝咖啡':'喝咖啡','use',k,'yellow',d.coffee);
 if(k==='plant')return btn(d.water?'已浇水':'浇水','use',k,'mint',d.water);
 if(k==='trip')return btn('使用出差券','use',k,'yellow',!d.book);
 if(k==='headset')return btn(s.headset?'摘下':'戴上','use',k,s.headset?'mint':'');
 if(k==='bowl')return btn('换鱼','tab',2);
 if(k==='pet')return btn('去陪它','taskApp',8);
 if(k==='rod')return btn('钓鱼','taskApp',2);
 if(k==='page')return btn(s.life.pageRest?'启用翻页':'暂停翻页','pageRest');
 return ''
}
function roomPanel(s,i){
 let d=s.d,b='';
 if(i===0){
  let owned=SHOP.map((row,j)=>s.own[row[0]]&&row[7]===0?j:-1).filter(j=>j>=0);
  b=headerTip('a13','工位陈列　'+s.pins.filter(n=>n>=0).length+' / 4','收回只影响陈列。物件的功能和收益会一直生效。')+
    (d.book?rowBox('a14','导师出差券','免查岗 2 个游戏小时。仅限今天。',propControl(s,'trip')):'')+
    (owned.length?owned.map(j=>{
      let [k,n,,,,symbol,desc]=SHOP[j],placed=s.pins.includes(j);
      return rowBox(symbol,n,desc,'<div class="propActs">'+propControl(s,k)+btn(placed?'收回':'摆上','pin',j,placed?'':'mint')+'</div>')
    }).join(''):note('工位还是空的。可以先去商店带个鱼缸回来，再把钓到的鱼放进去。'))+
    (s.own.bowl&&s.aquarium>=0?rowBox(fishIcon(s.aquarium),FISH[s.aquarium],'展示中 · 每种鱼增加 4 币基础日入，上限 90 币',btn('更换','tab',2)):'')
 }else if(i===1){
  b=wallTools(s)+grid(['天文台','校园湖畔','落日天台',...SEASONS].map((label,j)=>{
   let available=!j||j===1&&s.own.home||j===2&&s.own.studio||j>2&&hasSeason(s,j-3);
   return '<article class="wallPreview">'+(j>2?'<div class="campus term'+(j-3)+'"></div>':'<div style="background-image:var(--'+['hills','lake','sky'][j]+')"></div>')+'<div><b>'+label+'</b>'+(j===s.wall&&!s.life.theme?tag('当前','green'):available?btn('设为壁纸','wall',j,'mint'):tag(j===1?'出租屋解锁':j===2?'游戏房解锁':'参加当季活动'))+'</div></article>'
  }))+travelWallGallery(s)
 }else{
  if(i===2)return tankPanel(s);
  b=wardrobeEntry(s)
 }
 return popup(b,btn('去商店','shop')+resumePanel())
}
function prizePanel(s,i){
 let b='',d=s.d;
 if(i===0){
   b=duo(btn('纪念册','diary','','mint'),btn('全收集手册','indexBook'))+awardDesk(s)
 }
 if(i===1)b=atlasFish(s);
 if(i===2){
   b=rowBox('q0','味觉地图　'+foodCount(s)+' / 50','外卖、料理、八城风味和两道招牌菜。',btn('去看看','foodMap'))+rowBox('x4','猫咪食堂','已完成 '+countKinds(s.extra.diner.found)+' / 12 道料理',btn('看菜谱','collections','','mint'))+sub('奶茶配方',s.tea.max+1+' / 8')+
    '<div class="collection">'+TEAS.map((n,j)=>'<article class="'+(j>s.tea.max?'undiscovered':j===7?'shiny':'')+'">'+teaPic(j)+'<b>'+n+'</b></article>').join('')+'</div>'+
    note('同级杯子任意两杯都可合并，点空位还能挪动。两杯 7 级合成限定款，交付后自动腾出位置。')+sub('外卖图鉴',s.menus.filter(Boolean).length+' / 12')+
    '<div class="collection">'+MENUS.map((n,j)=>'<article class="'+(s.menus[j]?'':'undiscovered')+'">'+art('l'+j)+'<b>'+n+'</b><small>×'+s.menus[j]+'</small></article>').join('')+'</div>'
 }
 if(i===3){
  b=journalLink(s)+headerTip('a0','累计发表 '+s.papers+' 篇','趣味论文由特殊经历触发，单独收录。')+sub('趣味论文',SPECIAL.filter(row=>row[1](s)).length+' / '+SPECIAL.length)+
  grid(SPECIAL.map(([name,rule,desc])=>rowBox('a0','《'+name+'》',desc,rule(s)?tag('收录','green'):'',rule(s)?'earned':'')))+
  sub('发表记录','保留最近 120 篇')+
  (s.archive.length?s.archive.map(a=>'<div class="entry"><small>第 '+a.day+' 天　·　'+STUDIES[a.study][0]+' · '+JOURNALS[a.grade||0][0]+(a.edits?' · 修回':'')+'</small><b>《'+cleanText(a.title)+'》</b></div>').join(''):note('打开论文工坊或跑数据，科研进度达到要求即可发表。'))
 }
 if(i===4){
  b=headerTip('a15','在这里度过了 '+Math.floor(s.elapsed/3600)+' 小时 '+Math.floor(s.elapsed/60%60)+' 分','累计游戏内摸鱼 '+timeText(s.stats.slack)+'。只计算游戏实际运行时间。')+
    cuts([['总收入',tiny(s.stats.earned)],['自行通过查岗',s.stats.evade],['跑酷纪录',s.stats.runBest+' 米'],['合成次数',s.stats.mix],['分析数据',s.stats.data+' 组'],['极限切屏',s.stats.close],['组会',s.stats.meet+' 次'],['参加基金',s.stats.grant+' 次']])+
    sub('休闲收藏','已收集 '+(countKinds(s.extra.farm.found)+countKinds(s.extra.diner.found)+countKinds(s.extra.photo.taken))+' / 32 种')+
    cuts([['作物收获',s.extra.farm.count+' 株'],['翻牌通关',s.extra.memory.wins+' 局'],['打捞宝物',s.extra.dive.total+' 件'],['接通灯串',s.extra.net.wins+' 组'],['食堂出餐',s.extra.diner.served+' 份'],['校园摄影',s.extra.photo.shots+' 张'],['充分休息',s.extra.breaks+(d.done?0:d.breaks)+' 次'],['学生毕业',grads(s)+' 人']])+
    sub('本周小结','第 '+Math.ceil(s.day/7)+' 周')+
    note('达标 '+s.week.wins+' 天　·　发表 '+s.week.papers+' 篇　·　收入 '+money(s.week.income)+' 币')+
    sub('每日战绩','最近 42 天')+
    (s.history.length?'<div class="logTable">'+[['天数','得分','收入','摸鱼','论文','扣心'],...s.history].map((r,idx)=>'<div>'+r.map((v,k)=>'<span>'+(idx&&k===3?hm(v):v)+'</span>').join('')+'</div>').join('')+'</div>':note('第一天的成绩会在结算后出现在这里。'))
 }
 if(i===5)b=rowBox('p0','往事 · '+attended(s)+' / 32','还有 '+waitingTales(s)+' 封未读的新故事。',btn('拆信','letters2','','mint'))+rowBox('h1','同门来信 · '+friendsMade(s)+' / 6','亲密度达到 60 就能收到一封信。',btn('看私信','friends'))+headerTip('t0','导师来信 '+(s.level+1)+' / '+LETTERS.length,'每个生涯阶段收到一封信，可以随时重读。')+
   LETTERS.slice(0,s.level+1).map(([name,text],j)=>'<article class="letter"><small>'+ROLES[j][0]+'</small><h3>'+name+'</h3><p>'+text+'</p><b>—— 导师</b></article>').reverse().join('');
 return popup(b,i===1?btn('去钓鱼','taskApp',2,'mint')+footBack():i===2?btn('调奶茶','taskApp',4)+btn('去拼单','taskApp',6,'mint')+footBack():footBack())
}
const snapLine=(snap,more=false)=>{
 if(!snap||!snap.data)return '尚无进度';
 const s=snap.data;return getRole(s)+'　·　第 '+s.day+' 天 '+(s.summary?'已下班':clockAt(s.d.t,s.d))+(more?'<br>'+money(s.cash)+' 币　·　论文 '+s.papers+' 篇　·　'+messageAge(snap.at):'')
};
function currentSlot(i){
 const file=vault.read(i);
 if(file?.current){try{vault.validate(file.current.data)}catch{return {bad:true}}}return file
}
function slotPanel(s){
 let selected=s?vault.slot:vault.last();
 let b=s?headerTip('a15','正在游玩　存档 '+selected,(vault.persistent&&!vault.issue?'最近保存 '+messageAge(vault.stamp):'建议现在导出备份。'))+
    duo(btn('手动备份','manual','','mint',vault.conflict),btn('导出本局','export',0,'yellow')):note('点击继续，或在空档里开始一段独立生涯。');
 b+=[1,2,3].map(i=>{
   let slot=currentSlot(i),here=s&&selected===i,used=!!slot?.current;
   return '<section class="saveCard '+(selected===i?'chosen':'')+'"><div>'+art('a15')+'<div><b>存档 '+i+'　'+(here?tag('本局','green'):selected===i&&used?tag('最近','green'):'')+'</b><p>'+(slot?.bad?'存档数据异常，无法直接打开。':used?snapLine(slot.current,true):'空白生涯')+'</p></div></div>'+
      '<div class="saveBtns">'+(used?(here&&!vault.conflict?btn('回到本局','resume','','mint'):btn('继续','load',i,'yellow'))+btn('回退','history',i,'',!slot.manual&&!slot.past?.length)+btn('导出','export',i):'')+
      btn('导入','import',i)+btn(used?'重开':'新生涯','new',i,used?'':'yellow')+'</div></section>'
 }).join('');
 b+=note('每个档位保留 1 份手动备份和最多 4 份历史快照。导入、回退和重开会先确认。跨设备、换网址前请导出 JSON。');
 return popup(b,footBack())
}
function pastPanel(){
 const slot=currentSlot(lastSlot);
 const rows=(slot?.manual?[[slot.manual,'manual','手动备份']]:[]).concat((slot?.past||[]).map((v,i)=>[v,i,'快照 '+(i+1)]));
 return popup(note('恢复会将所选进度复制为当前生涯，并先保留现在的进度。')+
   rows.map(([snap,which,label])=>{
    try{vault.validate(snap.data);return rowBox('a15',label,snapLine(snap,true),btn('恢复','restore',which,'mint'))}
    catch{return note('此快照不完整，已跳过。')}
   }).join(''),footBack(),'存档 '+lastSlot+' · 恢复进度')
}
function confirmPanel(){
 return popup(headerTip(infoBox.art||'a15',infoBox.name,infoBox.words)+note(infoBox.detail||'现有进度将加入历史快照，也可以先返回导出 JSON 备份。'),btn('取消','close')+btn(infoBox.yes||'确认','agree','','yellow'))
}
function festivalPanel(s){
 const f=s.booklet,i=weekId(s),season=seasonId(s),week=weekNum(s);
 const row=WEEKS[i],free=hasSeason(s,season);
 const done=f.finished===week,earned=weekProgress(s);
 const name=['春','夏','秋','冬'][season]+'季 · 第 '+((week-1)%3+1)+' 周';
 const intro='<section class="seasonBanner"><div class="campus term'+season+'"></div><div><small>校园第 '+(Math.floor((week-1)/12)+1)+' 年　'+name+'</small><h3>'+row[0]+'</h3></div></section>';
 let body=intro+academicWeek(s)+progress(row[2],earned,row[4],'sunny')+
   (done?rowBox(row[1],'本周纪念章已收集',row[6],btn('换壁纸','papersWall','','mint'),'earned'):
    rowBox(row[1],earned>=row[4]?'已达成，下班时领奖':'纪念章和 '+weekEarn(s)+' 币',free?'重复参加可以积攒纪念章。':'本季第一次达成还会解锁「'+SEASONS[season]+'」壁纸。',row[5]<0?btn(i===11?'看任务':'去桌面',i===11?'tab':'taskApp',i===11?0:-1):btn('去参加','taskApp',row[5],'mint')))+
    note('每 7 个游戏日换一次活动，12 周后循环。未完成的进度留到下次同一主题，现实时间不会让活动过期。')+
    sub('校园纪念册',s.booklet.stamps.filter(Boolean).length+' / 12 种');
 body+=SEASONS.map((n,j)=>'<div class="monthLabel"><b>'+['春日','盛夏','金秋','冬雪'][j]+'</b>　'+n+'壁纸　'+(hasSeason(s,j)?tag('已解锁','green'):tag('任一活动达成'))+'</div><div class="stampList">'+
   WEEKS.slice(j*3,j*3+3).map(([text,sprite],k)=>{
    const idx=j*3+k,n=f.stamps[idx];
    return '<div class="stamp '+(n?'collected ':'')+(i===idx?'now':'')+'">'+art(sprite)+'<b>'+text+'</b><small>'+(n?'印章 ×'+n:i===idx?'进行中':('第 '+(idx+1)+' 周'))+'</small></div>'
   }).join('')+'</div>').join('');
 return popup(body,btn('查看壁纸','papersWall')+resumePanel())
}

/* All of these panels suspend timers, including the camera and the garden. */
function seedPanel(s){
 const f=s.extra.farm;
 const panel=headerTip('x6','已收获 '+f.count+' 株','种子免费，可以无限播种。先选一种，再点空花盆。')+
 grid(CROPS.map(([name,need,time,pay],i)=>{
   const active=f.seed===i,unlock=canSow(s,i);
   return rowBox('x'+(i+8),name,unlock?Math.ceil(time/gardenRate(s))+' 秒 · '+pay+' 币<br>库存 '+f.stock[i]+' 份':'再收 '+(need-f.count)+' 株解锁',active?tag('使用中','green'):unlock?btn('选择','seed',i,'mint'):tag(need+' 株'),active?'earned':'')
 }))+
 note('每株浇水一次，缩短原生长期的 30%。成熟后不会枯萎。种植时间只在游戏日运行时推进。');
 return popup(panel,btn('去食堂','taskApp',16)+footBack('回花园'))
}
function campusStrip(s){
 const b=s.extra.show,j=spotCount(s)-4;
 const main=b.complete?'研究所开放日':s.final?'正在筹备 · '+VENUES[j][0]:'校园生活';
 return '<section class="showBanner">'+art(b.complete?'p12':s.final?'p'+(4+j):'p0')+'<div><small>校园项目 '+Math.max(0,j)+' / 8</small><h3>'+main+'</h3>'+
   (s.final?track(b.points,SHOW_TARGET,'sunny')+'<small>'+money(b.points)+' / '+money(SHOW_TARGET)+' 生涯进度</small>':'<small>完成三条成长线后独立建所</small>')+'</div></section>'
}
function galleryPanel(s){
 const f=s.extra.photo,n=spotCount(s);
 const head=duo(btn('旅途相册','roadAlbum'),btn('去出差','travel','','mint'))+headerTip('x5','校园影集 '+countKinds(f.taken)+' / 12','已拍 '+money(f.shots)+' 张，小橘入镜 '+money(sum(f.clear))+' 次。前四处随晋升开放，其余随开放日筹备解锁。')+
   sub('拍摄地点','已开放 '+n+' / 12');
 const cards=SPOTS.map(([name,story],i)=>{
   const free=i<n,has=f.taken[i];
   const visit=free?btn('去拍照','photoTrip',i,i===f.spot?'yellow':'mint'):tag('未开放');
   return '<article class="campusSpot '+(free?'':'locked')+'">'+(has?'<div class="photoThumb">'+scenicWall(i)+'</div>':'')+
    '<div>'+art('p'+i)+'<div><h4>'+name+'</h4><small>'+(free?(has?'已拍 '+has+' 张　入镜 '+f.clear[i]+' 张':'还没有照片'):spotLock(s,i))+'</small></div>'+visit+'</div>'+
    (has?'<p>'+story+'</p>':'')+'</article>'
 });
 const order=arr(12).map((_,i)=>i);
 if(n>4)order.unshift(order.splice(n-1,1)[0]);
 return head+'<div class="campusGrid">'+order.map(i=>cards[i]).join('')+'</div>'
}
function upgradePanel(s){
 const z=s.extra;
 return headerTip('x5','休闲装备 '+sum(z.mods)+' / '+CLUB_GEAR.length,'买下后永久生效，计入总资产。不会占用工位。',coin(s.cash))+
   grid(CLUB_GEAR.map(([name,price,level,sprite,desc],i)=>{
    const locked=s.level<level||i>=6&&!s.final;
    return '<article class="shelf '+(locked?'waiting':'')+'">'+art(sprite)+'<div class="goods"><h4>'+name+'</h4><p>'+desc+'</p></div><div class="shelfFoot"><small>'+(locked||z.mods[i]?coin(price):'')+'</small>'+
     (z.mods[i]?tag('已安装','green'):locked?tag(i>=6?'三线达成开放':ROLES[level][0]+'开放'):btn(coin(price)+' 购买','mod',i,'yellow'))+'</div></article>'
   }),'shopGrid')
}
function catalogPanel(s){
 const z=s.extra,f=z.farm,q=z.diner,b=z.photo;
 return headerTip('p12','休闲图鉴 '+(countKinds(f.found)+countKinds(q.found)+countKinds(b.taken))+' / 32','花园和食堂共用库存。点击火候条下的加料按钮，可消耗一份天台食材。')+
  sub('天台花园',countKinds(f.found)+' / 8　·　收获 '+money(f.count)+' 株')+
  '<div class="collection">'+CROPS.map(([name,need],i)=>'<article class="'+(f.found[i]?'':'undiscovered')+'">'+cropArt(i)+'<b>'+name+'</b><small>'+(canSow(s,i)?'库存 '+f.stock[i]:'收 '+need+' 株开放')+'</small></article>').join('')+'</div>'+
  sub('猫咪食堂',countKinds(q.found)+' / 12　·　出餐 '+money(q.served)+' 份')+
  grid(FOODS.map(([name,ingredients],i)=>rowBox('b'+i,name,ingredients.map(n=>CROPS[n][0]).join(' · '),q.found[i]?tag('×'+q.found[i],'green'):tag(i===q.dish?'本单':'待收集'),q.found[i]?'earned':'')))+
  sub('校园照片',countKinds(b.taken)+' / 12')+
  grid(SPOTS.map(([title],i)=>rowBox('p'+i,title,b.taken[i]?'小橘入镜 '+b.clear[i]+' 次':spotLock(s,i),b.taken[i]?tag('×'+b.taken[i],'green'):i<spotCount(s)?btn('拍照','photoTrip',i):'',b.taken[i]?'earned':'')))
}
function projectPanel(s){
 const b=s.extra.show,n=spotCount(s)-4;
 const head=campusStrip(s)+rowBox('i0',s.final?chapterName(s):'院士四章','建所、培养、访学与开放日，8 个校园项目沿途解锁。',btn('看章节','headOffice','','mint'))+
  (s.final?b.complete?rowBox('p11','毕业不散场','研究所开放日圆满结束。',btn('重温结局','replayFinal','','yellow')):
    progress('下一项 · '+VENUES[n][0],b.points%PROJECT_SIZE,PROJECT_SIZE,'sunny'):
   rowBox('p12','第一章 · 自由的猫','完成财富、科研、经营三条成长线后，独立建所。',btn('看目标','career'))) +
   rowBox('g14','学生培养 · '+grads(s)+' 人毕业','接管实验室后开始带学生。每名毕业生为开放日每天多贡献 1 点进度。',btn('学生','tab',5,'mint'))+
   sub('筹备方式','随时可换')+
   PLANS.map(([name,text],i)=>rowBox(['p11','x0','a0'][i],name,text,b.plan===i?tag('使用中','green'):btn('选用','plan',i),b.plan===i?'earned':'')).join('')+
   note('启动筹备后，摸鱼、科研、日常任务和毕业生都会增加进度。选择社团共建时，收获、翻牌通关、每打捞 4 件宝物、接通灯串、出餐或每拍 2 张照片都能加成。')+
   sub('开放日项目','升级 '+sum(b.built)+' / 8　·　额外日入 '+money(venueIncome(s)))+
   note('每完成一项就有新拍摄地点和校园委托。升级设施是可选的，升级后每天另得 320 币，早早结束的短工作日按时间折算。');
 const cards=VENUES.map(([title,name,desc,price],j)=>{
   const ready=n>j,up=b.built[j];
   const label=up?tag('已升级','green'):ready?btn(coin(price)+' 升级','upgrade',j,'yellow'):tag(s.final&&n===j?'筹备中':'待筹备');
   return '<article class="shelf '+(ready?'':'waiting')+'">'+art('p'+(j+4))+'<div class="goods"><h4>'+title+'</h4><p>'+name+'，'+desc+'。</p></div><div class="shelfFoot"><small>'+(up?'第 '+b.opened[j]+' 天开放':ready?'':coin(price))+'</small>'+label+'</div></article>'
 });
 return head+grid(cards,'shopGrid')
}
function mentorPanel(s){
 const g=s.extra.group;
 return rowBox('n0','研究生院','在原班同门之外，还可以分届招生和指导。',btn('去招生','cohort','','mint'))+headerTip('p12','带学生 · '+grads(s)+' / 4 人毕业',s.own.lab?'每天都能答疑一次，也可以让学生独立推进。毕业可获得 5,000 币和学生的留言。':'晋升青年导师并接管实验室后开始带学生。')+
   rowBox('p10','协作课题','为学生分配任务，毕业后也能作为校友参加。',btn('去分工','program'))+
   note('学生每天自主积累 1～2 点培养进度。当天发论文、重点关注各加 1 点，和学生一起做对应活动加 3 点。答疑额外加 8 点，均在下班时结算。')+
   STUDENTS.map(([name,title,key,act,app,icon,note],i)=>{
    const v=g.credit[i],finished=g.finished[i],active=isEnrolled(s,i);
    if(!active)return rowBox('h'+(6+i),name+' · '+title,i===3?'三线达成后入组':ROLES[5+i][0]+'并接管实验室后入组',tag('未入组'));
    if(finished)return '<article class="letter"><small>第 '+finished+' 天毕业　·　'+title+'</small><h3>'+name+'的毕业留言</h3><p>'+note+'</p></article>';
    return '<section class="letterTask"><header>'+art('h'+(6+i))+'<div><small>'+name+' · '+['选题','开题','实验','答辩'][Math.floor(v/60)]+'</small><h4>'+title+'</h4></div>'+
       (g.focus===i?tag('重点关注','green'):btn('关注','focusStudent',i))+'</header>'+progress('培养进度',v,CREDIT_MAX)+
       duo(btn(s.d.m[key]?'已参与 ✓':act+' ›','taskApp',app,s.d.m[key]?'mint':''),btn(s.d.tutorial===i?'已答疑':s.d.tutorial>=0?'明天答疑':'答疑 +'+(friendPerk(s,5)?10:8),'tutor',i,'yellow',s.d.tutorial>=0))+'</section>'
   }).join('')
}
function atlasPanel(s,i){
 const body=[galleryPanel,upgradePanel,catalogPanel,projectPanel,letterPanel,mentorPanel][i](s);
 let foot=i===2?btn('去花园','taskApp',12)+btn('去食堂','taskApp',16,'mint'):i===4?btn('我的壁纸','papersWall'):
     i===5&&!s.own.lab?btn('查看资产','assets'):i===3||i===1?coin(s.cash):s.d.app===17?'':btn('打开相机','taskApp',17,'mint');
 return popup(body,foot+footBack())
}
function finalePanel(s,i){return commencement(s,i)}
function scenicWall(i){
 return '<div class="campus term'+(i%4)+' mailScene campusPhoto'+i+'" style="background-image:var(--campus'+(1+Math.floor(i/4))+')"></div>'
}
function travelWallGallery(s){
 const dates=s.extra.mail.days;
 return sub('校园明信片',countKinds(dates)+' / 12')+
  rowBox('b15','校园风景','新地点开放时自动接取委托。完成后解锁一张明信片和同款壁纸。',btn('看委托','mail','','mint'))+
  (countKinds(dates)?grid(dates.map((day,i)=>day?'<article class="wallPreview">'+scenicWall(i)+'<div><b>'+SPOTS[i][0]+'</b>'+(s.wall===7+i?tag('当前','green'):btn('设为壁纸','wall',7+i,'mint'))+'</div></article>':'').filter(Boolean)):'')
}
function mailShortcut(s){
 const m=s.extra.mail,slots=spotCount(s);
 const front=m.days.slice(0,slots).findIndex(x=>!x);
 const task=front<0?'已完成当前所有委托':LETTER_TASKS[front][0]+(letterDone(s,front)?' · 等待下班收信':' · 进度跨天保留');
 return rowBox('b15','校园委托 · '+countKinds(m.days)+' / 12',task,btn('委托','mail'))
}
function letterPanel(s){
 const m=s.extra.mail,count=spotCount(s);
 const order=arr(count).map((v,i)=>i).sort((a,b)=>Number(!!m.days[a])-Number(!!m.days[b])||b-a);
 return headerTip('b15','校园明信片 '+countKinds(m.days)+' / 12','地点开放后自动接取，跨天累积。下班时收信，解锁壁纸并领取摸鱼币。所有委托都可以跳过。')+
  order.map(i=>{
   const [title,by,words,a,b]=LETTER_TASKS[i],day=m.days[i],finished=letterDone(s,i);
   if(day)return rowBox('p'+i,SPOTS[i][0]+' · '+title,'第 '+day+' 天收到'+by+'的明信片。',btn('读信','readMail',i,'mint'),'earned');
   const objectives=[a,b].map(([,max,app,name],j)=>{
     let current=m.progress[i][j],done=current>=max;
     return '<div class="shipment">'+progress(name,Math.floor(current),max,done?'':'sunny')+
      (done?tag('完成','green'):btn(APPS[app]+' ›','taskApp',app))+'</div>'
   }).join('');
   return '<section class="letterTask"><header>'+art('p'+i)+'<div><small>'+SPOTS[i][0]+' · '+by+'</small><h4>'+title+'</h4></div>'+(finished?tag('下班收信','green'):coin(cardPay(i)))+'</header><p>'+words+'</p>'+objectives+'</section>'
  }).join('')+
  (count<12?note('下一张明信片来自「'+SPOTS[count][0]+'」，'+spotLock(s,count)+'。'):'')
}
function makeCampusCard(s,i){
 const canvas=surface(1200,1130),g=canvas.getContext('2d');
 const [title,by,,,,words]=LETTER_TASKS[i],day=s.extra.mail.days[i],bg=pics['campus'+(1+Math.floor(i/4))];
 const paint=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const label=(str,x,y,px,color='#14284b',align='left',weight=800)=>{
   g.textAlign=align;g.font=weight+' '+px+'px "Microsoft YaHei","PingFang SC",sans-serif';g.fillStyle=color;g.fillText(str,x,y)
 };
 g.imageSmoothingEnabled=false;
 paint(0,0,1200,1130,'#fff8df');
 for(let k=0;k<1200;k+=48){
  for(const top of [0,1116])paint(k,top,32,14,k%96?'#f17f63':'#366aaa')
 }
 const w=bg.naturalWidth/2,h=bg.naturalHeight/2;
 const dx=i===2?0:i===3?716:i%2*w,sw0=i===2?716:i===3?820:w;
 paint(36,36,1128,758,'#152453');
 g.drawImage(bg,dx+3,(i%4>>1)*h+3,sw0-6,h-6,43,43,1114,744);
 label('摸鱼研究所   /   校园来信  '+two(i+1),56,855,29,'#446692');
 label('第 '+day+' 天   ·   '+SPOTS[i][0],925,855,29,'#446692','right');
 label(title,55,935,54);
 label('',0,0,33,'#344467','left',600);wrapLine(g,words,58,1003,846,50,2);
 g.save();g.translate(1048,920);g.rotate(.14);
 paint(-82,-90,164,180,'#fff0ba');g.lineWidth=4;g.setLineDash([7,5]);g.strokeStyle='#d27659';g.strokeRect(-82,-90,164,180);
 const sheet=pics.campIcons,sw=sheet.naturalWidth/4,sh=sheet.naturalHeight/4;
 g.drawImage(sheet,(i%4)*sw,Math.floor(i/4)*sh,sw,sh,-71,-75,142,142);g.restore();
 label(by+' 寄',1050,1072,29,'#b54f36','center');
 return canvas.toDataURL('image/png')
}
function mailcardPanel(s,i){
 if(!s.extra.mail.days[i])return popup(note('明信片还在路上。'),footBack());
 const image=makeCampusCard(s,i);
 return popup('<div class="poster"><img id="scenicCard" alt="'+SPOTS[i][0]+'的明信片" src="'+image+'"></div>'+
  note('第 '+s.extra.mail.days[i]+' 天收到。可下载或长按保存，已解锁同款主桌面壁纸。'),
  footBack()+(!s.summary?btn(s.wall===7+i?'已设为壁纸':'设为壁纸','wall',7+i,'',s.wall===7+i):'')+btn('保存图片','saveMail',i,'mint'),SPOTS[i][0]+'的来信')
}
function downloadMail(i){
 const el=$('#scenicCard');if(!el)return;
 const a=document.createElement('a');a.href=el.src;
 a.download='摸鱼研究所-明信片-'+two(i+1)+'-'+SPOTS[i][0]+'.png';
 document.body.append(a);a.click();a.remove()
}

/* Campus handbook and daily record. Nothing on a paused page advances time. */
function shiftIntro(s){
 const d=s.d,ready=canLeave(d);
 const intro=headerTip(profileIcon(s),ready?'到点啦，可以下班':leaveAt(d)+' 可下班　·　'+clockAt(d.t,d),
    (d.shift===2?'旧版工作日':getRole(s))+'　'+shiftLabel(d)+'<br>'+(ready?'可以领工资，也可以留下来玩一会儿。':'还差 '+timeText(shift(d).min-d.t)+'，不用凑满摸鱼时长。'),tag(dayGrade(d),'navy'))+
   progress('在岗时间',minOf(d.t),minOf(shift(d).min),'',' 分钟')+
   cuts([['摸鱼',hm(minOf(d.slack))],['占比',percentSlacking(d)+'%'],['工作',hm(minOf(d.work))],['当前得分',score(d)]])+
   (d.shift===2?note('这一局按原时钟继续。下一个工作日从 09:00 开始。','notice'):'');
 return intro+slidesEntry(s)+
   (s.day===1?note('黄灯时按空格切论文，绿灯再按一次。暂停里可开启「悠闲」自动切屏。','notice'):'')
}
function slidesEntry(s){
 const d=s.d;
 if(s.day%7)return '';
 return rowBox('p3','本周组会 · '+(d.m.slides?'材料已交':d.m.schedule?'已预约发送':'提交幻灯片'),d.m.slides?'科研 +12，信任 +4。':'立即交可得科研和信任。也可以预约最后一分钟发送，提前下班会取消。',
 d.m.slides?tag('提交成功','green'):'<div class="propActs">'+btn('现在交','slides','','yellow')+btn(d.m.schedule?'取消预约':'卡点发','schedule','',d.m.schedule?'mint':'')+'</div>')
}
function academicWeek(s){
 const i=weekId(s),c=s.life.camp,entry=ACTS[i],done=c.week===weekNum(s),ready=c.progress[i]>=entry[2];
 return sub('学年活动 · '+entry[0],c.stamps[i]?'已参加 '+c.stamps[i]+' 次':'本周开放')+
   rowBox(appArt(entry[3]),entry[4],done?entry[5]:ready?'完成啦，下班领奖。':'进度 '+Math.floor(c.progress[i])+' / '+entry[2]+'　·　未完成进度跨年保留',done?tag('已完成','green'):btn('去参加','taskApp',entry[3],'mint'))+
   (challengeWeek(s)?rowBox('w15',teamSeason(s),'本周校园钓鱼赛正在进行。',btn('比赛','cupWeek')):'')+sub('本周社团 · '+WEEKS[i][0])
}
const incomeRule=s=>'固定日入 '+money(passive(s))+' 币。基础收入先按职级与技能折算，前 1,000 全额，1,001～4,000 部分计 90%，超出部分计 82%。'+(skill(s,11)?'装备与资产减价 '+skill(s,11)*3+'%。':'');
function tileLinks(rows){
 return '<div class="destinations">'+rows.map(([sprite,label,k,small])=>'<button data-act="'+k+'">'+art(sprite)+'<span><b>'+label+'</b><small>'+small+'</small></span></button>').join('')+'</div>'
}
const dashboardLinks=s=>tileLinks([
 ['h10','校园生活','life','同门与日常'],
 ['h15','技能','perks',freePoints(s)+' 点可用'],
 ['a0','投稿','journalDesk',s.life.journal.queue.length+' 篇在审'],
 ['g14','课题组','program',s.life.camp.budget+' 经费']
]);
function lifePanel(s,i){
 const c=s.life.camp,look=s.life.look;
 if(i===1){
  return popup(headerTip('h1','同门录　'+friendsMade(s)+' / 6 封信','群聊、私聊和小事增加亲密度。30 点解锁帮助，60 点收到来信。')+
  grid(FRIENDS.map(([name,desc,,,,,buff],j)=>
     '<button class="contactTile" data-act="contact" data-n="'+j+'">'+art('h'+j)+'<span><strong>'+name+'　<small>'+desc+'</small></strong>'+
      '<small>'+(friendFinish(s,j)?'信已送达':friendPerk(s,j)?buff:c.quests[j]?'小事已完成':FRIENDS[j][4])+'</small>'+
      track(c.bonds[j],60,'rose')+'</span><b>'+c.bonds[j]+' ›</b></button>'))+
    note('每位同门每天可私聊一次，选择哪句话都加 4 点亲密度。小事随游玩自动记录，完成后另加 12 点。'),btn('去群聊','taskApp',5,'mint')+footBack())
 }
 if(i===2)return lifestylePanel(s);
 const id=s.life.route,up=ROLES[s.level+1],next=up?up[0]:chapterName(s),q=s.life.journal;
 let b='<section class="roomView space'+id+'">'+(s.field.home>=0?sceneView(32+s.field.home,'myRoom'):'')+'<span>'+(s.field.home>=0?HOLIDAY_NAMES[s.field.home]:ROUTES[id][0])+'</span>'+
  '<div>'+art(lookIcon(look))+'<section><b>橘子　·　'+getRole(s)+'</b><small>'+TAGS[s.life.title]+'　/　第 '+s.day+' 天</small></section>'+btn('装扮','badges')+'</div></section>'+
  tileLinks([['h15','技能树','perks',freePoints(s)+' 点可用'],['a0','投稿信箱','sent',q.queue.filter(m=>m.state).length+' 份待修'],
   ['p11','课题组','program','分工 · 交流'],['a11','成就','ach',sum(s.badges)+' / '+ACH.length]])+
  fieldLinks(s)+sub('下一站',s.extra.show.complete?'主线已通关':next)+
  (up?progress('生涯声望',s.xp,up[1],'sunny')+progress('已发表论文',s.papers,up[2]):s.final?progress(chapterName(s),s.extra.show.points,SHOW_TARGET):note('完成三条成长线，开启院士四章。'))+
  rowBox('p8','本周 · '+ACTS[weekId(s)][0],ACTS[weekId(s)][4]+'　·　'+WEEKS[weekId(s)][0],btn('看校历','calendar'))+
  rowBox('x5','校园委托','照片、委托和 12 张明信片。',btn('去看看','mail'))+
  note('成长按游戏时间推进，没有现实打卡和离线扣款。长线目标可随时回来继续。');
 return popup(b,btn('研究所','career')+resumePanel())
}
function contactPanel(s,i){
 const c=s.life.camp,r=FRIENDS[i],last=c.last[i]===s.day,path=c.talks[i]%2,home=friendFinish(s,i);
 const stage=talkStage(s,i),lines=stage?LETTER_TALKS[i][stage-1]:r.slice(7,12);
 return popup(headerTip('h'+i,r[0]+'　·　'+r[1],(friendPerk(s,i)?'已生效　':'亲密度 30 解锁　')+r[6],tag(c.bonds[i]+' / 60','sun'))+
  track(c.bonds[i],60,'rose')+
  '<section class="directLine"><p>'+lines[0]+'</p>'+
  (last?'<b>'+lines[1+path]+'</b><p>'+lines[3+path]+'</p><small>亲密度 +4　·　'+(path?'额外提醒一次':'精力 +5')+'　·　明天再聊</small>':
   duo(btn(lines[1],'private',i*2,'yellow'),btn(lines[2],'private',i*2+1,'mint'))+'<small>左边恢复 5 点精力，右边多一次查岗提醒。两种回复都加 4 点亲密度。</small>')+'</section>'+
   rowBox(appArt(r[3]),r[0]+'的小事 · '+r[4],c.quests[i]?'第 '+c.quests[i]+' 天完成　·　亲密度 +12':'累计 '+c.requests[i]+' / '+r[5]+'，自动接取',c.quests[i]?tag('已办好','green'):btn('前往','taskApp',r[3]))+
   (home?'<article class="letter"><small>同门来信</small><h3>'+r[0]+'留给你的话</h3><p>'+r[12]+'</p></article>':note('亲密度到 60 时，'+r[0]+'会给你写一封信。')),
   footBack('返回同门录'),'同门私信 · '+r[0])
}
function lifestylePanel(s){
 const rows=ROUTES.map(([title,key],j)=>{
   const can=!key||s.own[key],here=j===s.life.route;
   return '<button data-act="route" data-n="'+j+'" class="homestead space'+j+(here?' chosen':'')+'" '+(can?'':'disabled')+'><b>'+title+'</b><small>'+(here?'当前场景':can?'设为场景':'购买'+GOODS[key][1])+'</small></button>'
 });
 const rides=['步行','单车','骑行道','开车'].map((n,i)=>btn(n,'ride',i,s.life.ride===i?'mint':'',i>0&&!s.life.decor[RIDES[i]])).join('');
 const upgrades=grid(DECOR.map(([label,cost,level,icon,desc],j)=>rowBox(icon,label,desc,s.life.decor[j]?tag('已拥有','green'):s.level<level?needTag(s,level):btn(coin(cost),'decor',j,'yellow'))));
 return popup(sub('生活场景','切换后在「日常」展示')+grid(rows)+
   duo(btn('资产商店','assets'),btn('设为壁纸','papersWall'))+sub('通勤方式','次日生效')+'<div class="finishes">'+rides+'</div>'+
   note(['慢慢走到实验室。','早上额外恢复 8 点精力。','开局多 2 次延长预警。','开局 72 个游戏分钟免查岗。'][s.life.ride])+
   sub('生活升级',sum(s.life.decor)+' / 12')+upgrades+
   note('单车、骑行卡和车位只在对应的通勤方式下生效。其余物件长期生效，计入资产。'),
   coin(s.cash)+footBack())
}
function skillPanel(s,i){
 let b=headerTip(['h11','h15','h14'][i],['摸鱼技巧','科研能力','经营头脑'][i]+'　·　可用 '+freePoints(s)+' 点','晋升得 2 点，每 5 项成就得 1 点，最多 39 点。随时免费重选。',tag('已用 '+sum(s.life.perks)+' 点','navy'));
 const from=i*5;
 b+='<div class="skillLane">'+SKILLS.slice(from,from+5).map(([n,icon,desc],index)=>{
   const id=from+index,cost=[0,1,2,3,6][index],trained=skill(s,id),max=skillLimit(id),unlocked=prerequisite(s,id);
   const marks='<div class="ranks">'+arr(max).map((_,j)=>'<i class="'+(j<trained?'up':'')+'"></i>').join('')+'</div>';
   return rowBox(icon,n+marks,desc,trained>=max?tag('精通','green'):unlocked?btn('学 1 级','learn',id,'yellow',!freePoints(s)):tag('前置 '+cost+' 点'),trained?'earned':'')
 }).join('')+'</div>';
 b+=note('前置点数只计算这条路线中排在它前面的技能。每升一级花 1 点。三条路线可以混搭。');
 return popup(b,btn('重置三条线','respec','','',!sum(s.life.perks))+footBack())
}
const profileIcon=s=>lookIcon(s.life.look);
function wardrobeEntry(s){
 return headerTip(profileIcon(s),'橘子 · '+TAGS[s.life.title],'装备的头像出现在工位和校园档案，称号会印在今日纪念卡上。',btn('去装扮','badges','','yellow'))+
   grid(BOOKS.map((topic,i)=>medalShortcut(s,i)))
}
function wardrobePanel(s,i){
 const names=[OUTFITS.map(a=>a[0]),TAGS,['深海蓝','薄荷绿','樱花粉','葡萄紫','蜂蜜橙']][i];
 const how=[OUTFITS.map(a=>a[2]),['初来报到','累计摸鱼 100 小时','收齐校园湖图鉴','发表 3 篇','宠物亲密度 100','拿到 12 小时成就','引用达 1,000 次','达成三线','拿到 100 项成就',...TITLE_IDS.map(id=>'达成「'+ACH[id][0]+'」')],['初来报到','达成 5 项成就','达成 25 项成就','达成 50 项成就','达成 80 项成就']][i];
 const k=['setLook','setTitle','setSkin'][i],selected=[s.life.look,s.life.title,s.life.skin][i];
 const b=headerTip(profileIcon(s),'橘子　·　'+TAGS[s.life.title],['头像和服装会在工位和研究所里展示。','称号会显示在纪念卡上。','主题改变显示器边框和窗口标题栏。'][i])+
   grid(names.map((n,j)=>rowBox(i===0?lookIcon(j):i===1?'a11':'<i class="swatch paint'+j+'"></i>',n,how[j],
    selected===j?tag('已装备','green'):canWear(s,k,j)?btn('使用',k,j,'mint'):tag('未解锁'))));
 return popup(b,footBack())
}

const WALL_NAMES=['标准壁纸',...ROUTES.map(r=>r[0]),...LAKES.map(r=>r[0])];
function styleUnlocked(s,j){
 if(!j)return true;
 if(j<=4)return j===1||s.own[ROUTES[j-1][1]];
 return kindsIn(s,j-5)>=5
}
function lifeWallpaper(s,j=s.life.theme){
 return j===0?'':j<=4?'<div class="lifeWall space'+(j-1)+'"></div>':'<div class="lifeWall pond'+(j-5)+'"><div class="water"></div></div>'
}
function wallTools(s){
 return rowBox('u12','旅行壁纸',s.field.abroad.wall<0?'每张出差与家园照片都可以设为壁纸。':'当前 · '+fieldSceneName(s.field.abroad.wall),btn('选照片','roadAlbum'))+sub('我的壁纸',s.field.abroad.wall<0?'当前 · '+(WALL_NAMES[s.life.theme]||'标准壁纸'):'')+
   '<div class="wallOptions">'+WALL_NAMES.map((n,i)=>i?'<button class="homeWall '+(i===s.life.theme&&s.field.abroad.wall<0?'using':'')+'" data-act="wallStyle" data-n="'+i+'" '+(styleUnlocked(s,i)?'':'disabled')+'>'+
    lifeWallpaper(s,i)+'<b>'+n+'</b><small>'+(i===s.life.theme&&s.field.abroad.wall<0?'使用中':styleUnlocked(s,i)?'设为壁纸':i<=4?'解锁场景':kindsIn(s,i-5)+' / 5 种')+'</small></button>':'').join('')+'</div>'+
  note('生活场景解锁后可用作桌面。同一钓场收集 5 种鱼，获得相应风景壁纸。')+sub('经典与四季')
}
const originalCounters=[
 [1,s=>s.stats.wins],[1,s=>s.stats.fish],[1,gearN],[30,s=>s.pet.bond],[1,s=>s.stats.clean],[1000,s=>s.stats.best],[50,s=>s.stats.close],[1,s=>s.papers],
 [100,s=>s.stats.slack/HOUR],[5,s=>s.stats.streak],[12,s=>sum(s.seen.slice(0,12))],[16,s=>s.catches.filter(Boolean).length],[7,s=>s.tea.max],[700,s=>s.stats.runBest],[12,s=>s.menus.filter(Boolean).length],[10000,s=>s.stats.earned],
 [1,s=>s.stats.saint],[100,s=>s.stats.evade],[300,s=>s.pet.bond],[10,s=>s.stats.weeks],[1,s=>s.stats.inspect],[5,s=>teamN(s)+Number(!!s.own.dome)],[100,s=>s.papers],[3,s=>goals(s).filter(Boolean).length],
 [1,s=>s.extra.breaks],[6,s=>sum(s.seen.slice(12))],[8,s=>s.extra.farm.found.filter(Boolean).length],[6,s=>s.extra.memory.wins],[100,s=>s.extra.dive.total],[20,s=>s.extra.net.wins],[12,s=>s.extra.diner.found.filter(Boolean).length],[20,s=>s.extra.diner.local],
 [1,grads],[PROJECT_SIZE,s=>s.extra.show.points],[4*PROJECT_SIZE,s=>s.extra.show.points],[12,s=>s.extra.photo.taken.filter(Boolean).length],[SHOW_TARGET,s=>s.extra.show.points]
];
function medalProgress(s,id){
 const [goal,get]=originalCounters[id]||ACH[id].slice(6),value=Math.min(goal,Math.floor(get(s)+1e-6));
 return [s.badges[id]?goal:value,goal]
}
function medalShortcut(s,i){
 const items=ACH.map((r,k)=>r[5]===i?k:-1).filter(n=>n!==-1),n=items.filter(j=>s.badges[j]).length;
 return '<button class="medalShortcut" data-act="medalBook" data-n="'+i+'">'+art(['h10','w5','a0','g15','p0','t0'][i])+
  '<span><b>'+BOOKS[i]+'　'+n+' / '+items.length+'</b>'+track(n,items.length,i%2?'sunny':'')+'</span><strong>›</strong></button>'
}
function awardDesk(s){
 const count=sum(s.badges);
 return headerTip('a11','成就 '+count+' / '+ACH.length,'下班自动领奖。'+(count===ACH.length?'你已经点亮整面奖章墙了！':'再拿 '+(5-count%5)+' 项得 1 技能点。'),btn('装扮','badges','','yellow'))+
    pinStatus(s)+grid(BOOKS.map((_,i)=>medalShortcut(s,i)))+sub('长线收藏','不会影响主线结局')+
    rowBox('x0','休闲图鉴','作物、料理与校园照片，共 32 种。',btn('查看','collections','','mint'))+
    rowBox('b15','校园明信片 '+countKinds(s.extra.mail.days)+' / 12','完成校园委托，收藏风景和朋友寄来的话。',btn('去看看','mail','','mint'))+
    cuts([['正常下班',s.stats.wins],['最高分',s.stats.best],['最高摸鱼',hm(s.life.records.bestSlack)],['SSS',s.life.records.sss+' 天']])
}
function medalPanel(s,i){
 const ids=ACH.map((row,k)=>row[5]===i?k:-1).filter(n=>n!==-1);
 const ready=ids.filter(j=>s.badges[j]);
 ids.sort((a,b)=>s.badges[a]-s.badges[b]||Number(ACH[b][2](s))-Number(ACH[a][2](s))||a-b);
 const b=sub(BOOKS[i]+'成就',ready.length+' / '+ids.length)+grid(ids.map(j=>{
   const [name,desc,rule,cash,ico]=ACH[j],done=!!s.badges[j],earned=rule(s),secret=i===5&&!done&&!earned;
   const [value,goal]=medalProgress(s,j);
   return '<article class="milestone '+(done?'earned':'')+'">'+rowBox(ico,secret?'隐藏成就':name,desc,done?tag('已获得','green'):earned?tag('待结算','sun'):coin(awardPay(s,j)))+
    '<div>'+track(value,goal,done?'':'sunny')+'<small>'+money(value)+' / '+money(goal)+'</small>'+(done||earned?'':btn(s.life.pinned===j?'已追踪':'追踪','followGoal',j,s.life.pinned===j?'mint':''))+'</div></article>'
 })) +note('一次可追踪 1 项，进度会显示在「任务」。下班自动领奖，金额按结算时的阶段计算。');
 return popup(b,footBack('返回成就'),'成就清单 · '+BOOKS[i])
}

function pinStatus(s){
 const j=s.life.pinned;
 if(j<0||s.badges[j])return '';
 const [n,desc,rule,,icon,section]=ACH[j],[x,target]=medalProgress(s,j),complete=rule(s);
 return '<section class="following">'+rowBox(icon,complete?'等待下班领奖':'追踪 · '+(section===5?'隐藏成就':n),desc,btn('取消','followGoal',j))+
   progress('当前进度',x,target,complete?'':'sunny')+'</section>'
}

const flair=(s,id)=>isShiny(s,id)?' ✦':'';
const pondConditions=s=>s.field.classroom.tandem?'双人同行 ×'+s.field.classroom.tandem:s.field.pond===s.fishing.lake?'庭院 · '+weatherText(s):weatherText(s);
const weatherText=s=>WEATHER[weather(s)]+' · '+TIMES[fishTime(s.d)];
function fishScreen(s){
 const f=s.fishing,k=f.result,success=f.phase===3&&k>=0,w=water(s),l=f.lake;
 const phase=f.phase,season=challengeWeek(s),bait=phase===1||phase===2?w.used:w.lure;
 const action=['抛竿','等鱼上钩…','收竿！','再抛一竿'][phase];
 const name=success?(w.gloss?'✦ ':'')+FISH[k]+' · '+TIERS[typeOf[k]]:null;
 const next=success?name:['水面平静，试试手气','浮标动了再收竿','在绿色区域内收竿','溜走了，再试一次'][phase];
 const seen=s.catches.filter(Boolean).length;
 const detail=success&&w.last?(w.novel?'新图鉴　':w.pb?'新纪录　':'')+tagWeight(w.last)+' · '+seen+'/100'+
  (Number.isInteger(w.lastPay)&&w.lastPay>0?'　+'+w.lastPay+' 币':''):
    '连钓 '+f.streak+' 条　·　图鉴 '+seen+' / 100';
 const display=success?'<button class="catchButton" data-act="fishLog" data-n="'+k+'" aria-label="查看鱼获">'+
    art(fishIcon(k),'catchShow'+(w.gloss?' goldfish':''))+'</button>':phase?'<span class="buoy '+(ownsGift(s,10)?'pearlFloat ':'')+(phase===2?'dip':'')+'">'+art('l15')+'</span>':'';
 return '<section class="program fishing pond'+l+'"><div class="water hour'+fishTime(s.d)+'"></div><div class="climate climate'+weather(s)+'"></div>'+
   '<div class="fishTop">'+btn(LAKES[l][3]+' ▾','ponds','','navy')+btn(BAIT[bait][0]+' ▾','baitshop','','navy')+
   btn('图鉴','fishdex','','navy')+btn('卖鱼 ×'+sum(s.creel),'sell','','navy',!sum(s.creel))+'</div>'+
   '<div class="lakeDay"><span id="weatherNow">'+pondConditions(s)+'</span><button data-act="cupWeek">'+(season?teamSeason(s)+' '+sum(w.contest.weights)+' 分':'钓鱼赛')+' ›</button></div>'+
   '<div class="fishStage">'+display+(phase===2?'<b class="hooked">!</b>':'')+'</div>'+
   '<div class="fishControls"><div class="fishInfo"><span>'+next+'</span>'+
   (phase===2?'<span class="fishGauge"><i style="width:'+(100*reelWidth(s))+'%"></i><b id="fishPoint"></b></span>':'<small>'+detail+'</small>')+'</div>'+
   btn(action,'cast','','yellow catchAct',phase===1)+'</div></section>'
}
function pondPanel(s){
 return popup(note('换钓场会收回鱼竿。鱼王不限时间，天气和鱼饵合适更容易遇到。')+
  grid(LAKES.map(([name,level,ids],j)=>{
   const here=s.fishing.lake===j,locked=!lakeAllowed(s,j);
   return '<article class="fishingSite pond'+j+'"><div class="siteArt"><i class="water"></i>'+art(fishIcon(ids.at(-1)))+'</div><div><b>'+name+'</b><small>图鉴 '+kindsIn(s,j)+' / '+ids.length+'</small>'+(here?tag('当前','green'):locked?(j>=6?btn('访学','city',j-6):needTag(s,level)):btn('出发','place',j,'mint'))+'</div></article>'
  })),btn('鱼类图鉴','fishdex')+footBack('回湖边'))
}
function tacklePanel(s,i){
 const w=water(s),f=s.fishing;
 if(!i){
   const [name,,ids]=LAKES[f.lake],king=ids.at(-1),p=fishChances(s,f.lake,w.lure);
   return popup(headerTip(fishIcon(king),name+' · '+weatherText(s),'鱼王偏好'+BAIT[appetite[king]][0]+'、'+WEATHER[weatherPref[king]]+'、'+TIMES[timePref[king]]+'。')+
    cuts(TIERS.map((name,j)=>[name,(p[j]*100).toFixed(1)+'%']))+
    note('当前选择会用在下一竿。以上是基础概率，另有补缺和鱼王保底。鱼饵耗尽后自动换回免费素饵。')+
    (kindsIn(s,f.lake)===ids.length&&ids.some(i=>!w.shine[i])?progress('本水域闪光补缺',s.field.glow[f.lake],120,'sunny')+note('集齐本水域普通图鉴后，每成功钓起 120 条，保底补录一种未见的闪光鱼。遇上鱼王保底时顺延一竿。'):'')+
    rowBox('a2','素饵 · 不限量','所有物种都能钓到。',w.lure===0?tag('使用中','green'):btn('换上','lure',0))+
    grid(BAIT.slice(1).map(([label,id,cost,plant],j)=>{
       const n=j+1,farm=s.extra.farm.stock[plant];
       return '<article class="supply">'+rowBox(id,label+' ×'+w.baits[n],'可用'+CROPS[plant][0]+'兑换',w.lure===n?tag('使用中','green'):btn('换上','lure',n,'mint',!w.baits[n]))+
       duo(btn(coin(cost)+' 买 8 份','baitBuy',n,'yellow'),btn('换 8 份 ('+tiny(farm)+')','baitGrow',n,'',!farm))+'</article>'
    }))+note('每 1 份天台食材换 8 份鱼饵。括号里是已有食材数。'),
    coin(s.cash)+btn('去花园','taskApp',12)+footBack('返回'))
 }
 const c=w.contest,now=challengeWeek(s),points=sum(c.weights),remain=(1-weekId(s)%3+3)%3;
 return popup(headerTip('a11',now?teamSeason(s)+'进行中':'校园钓鱼赛',now?'第 '+(weekNum(s)*7)+' 天下班自动评奖，任意钓场都能参加。':'下场比赛在第 '+((weekNum(s)-1+remain)*7+1)+' 天开始，持续一周。')+
   (now?progress('本周最佳三条 · '+c.weights.join(' + '),points,240,'sunny',' 分'):note('每个季节的第二周自动开赛。只按游戏时间，离线不会错过。'))+
   cuts([['铜牌',c.medals[0]],['银牌',c.medals[1]],['金牌',c.medals[2]],['最高分',c.record]])+
   sub('我的奖杯','四季巡回赛')+grid(TOURNAMENTS.map((n,j)=>rowBox(['w5','w15','y15','f12'][j],n,['暂未参赛','铜牌','银牌','金牌'][c.cups[j]],c.cups[j]===3?tag('冠军','sun'):'')))+
   sub('计分规则')+note('每条按相对同类的体重得分，优良、稀有和鱼王加 5、10、15 分。只取本周最高三条。参与得铜，175 分得银，240 分得金。卖鱼不影响成绩，奖金和 6 份饵料自动发。'),
   btn('去钓鱼','taskApp',2,'mint')+footBack())
}
function atlasFish(s){
 const w=water(s),l=s.fishing.lake;
 const overall=headerTip('w5','水生图鉴　'+s.catches.filter(Boolean).length+' / 100','点剪影看线索。闪光是额外收藏，不影响图鉴完成度。',btn('看比赛','cupWeek','','yellow'))+
  cuts([['鱼王',allRoyals(s)+' / 14'],['闪光种类',w.shine.filter(Boolean).length],['累计鱼获',tiny(s.stats.fish)],['鱼篓',tiny(sum(s.creel))]])+
  duo(btn('鱼缸','fishtank'),btn('鱼饵与概率','baitshop','','mint'));
 const grounds=[l,...LAKES.map((_,i)=>i).filter(i=>i!==l)];
 return overall+grounds.map(j=>{
  const [name,level,ids]=LAKES[j],unlocked=lakeAllowed(s,j);
  return '<section class="watersBook"><div class="lakeHead pond'+j+'"><div class="water"></div><span><b>'+name+'　'+kindsIn(s,j)+' / '+ids.length+'</b><small>'+
       (unlocked?'鱼王保底 · '+w.dry[j]+' / 55 条':j<6?ROLES[level][0]+'开放':'去'+TOURS[j-6][0]+'访学开放')+'</small></span>'+
       (unlocked?btn(j===l?'去钓鱼':'出发','place',j,'yellow'):j<6?tag('待开放'):btn('访学','city',j-6))+'</div>'+
     '<div class="fishesBook">'+ids.map(id=>{
      const has=s.catches[id],tier=typeOf[id];
      return '<button class="fishTile tier'+tier+(has?'':' missing')+'" data-act="fishLog" data-n="'+id+'">'+art(fishIcon(id))+
         '<b>'+(has?FISH[id]+flair(s,id):'？ ？ ？')+'</b><small>'+TIERS[tier]+(has?' ×'+tiny(has):'')+'</small></button>'
     }).join('')+'</div></section>'
 }).join('')+note('各水域独立统计。连续 '+(bonusPity(s)-1)+' 条重复后，下一条优先补缺普通、优良或稀有鱼。鱼王保底优先，每 55 条至少一条。闪光跨水域累计，每 90 条至少一次。每处图鉴集齐后，每 120 条还会定向补缺一种闪光鱼，鱼王保底冲突时顺延一竿。脱钩不清进度。')
}
function speciesPanel(s,i){
 const j=pondOf[i],[name,level,ids,,desc]=LAKES[j],w=water(s),has=!!s.catches[i],tier=typeOf[i];
 const can=lakeAllowed(s,j);
 const next=w.dry[j]>=54?'下一条鱼王':(55-w.dry[j])+' 条内再见鱼王';
 return popup('<div class="specimen pond'+j+(has?'':' unknown')+'"><div class="water"></div>'+art(fishIcon(i),'portraitFish'+(w.shine[i]?' goldfish':''))+'<b>'+name+' · '+TIERS[tier]+'</b></div>'+
  sub(has?FISH[i]+flair(s,i):'还没发现的朋友',can?next:j<6?ROLES[level][0]+'开放':'去'+TOURS[j-6][0]+'访学开放')+
  (has?cuts([['发现次数',tiny(s.catches[i])],['体重纪录',w.best[i]?tagWeight(w.best[i]):'待称重'],['闪光',tiny(w.shine[i])]]):'')+
  rowBox(BAIT[appetite[i]][1],'偏爱'+BAIT[appetite[i]][0]+' · '+TIMES[timePref[i]]+' · '+WEATHER[weatherPref[i]],'其他时间、天气或鱼饵也能遇见。',btn('选饵','baitshop'))+
  note(desc)+
  (has&&s.own.bowl?rowBox('g0','我的鱼缸','可重复展示，卖鱼不会清除记录。',btn(tankFish(s).includes(i)?'取出':'展示','aquarium',i,'mint')):''),
  (can?btn('去'+LAKES[j][3],'place',j,'yellow'):'')+footBack(),'观察手记 · '+two(ids.indexOf(i)+1))
}
function tankPanel(s){
 const w=water(s),slots=TANKS[w.tank],next=TANKS[w.tank+1],list=tankFish(s);
 if(!s.own.bowl)return popup(headerTip('g0','还没有鱼缸','购买桌面鱼缸即可展示鱼获，之后可以扩建。',btn(coin(shopCost(s,GOODS.bowl))+' 购买','buy',0,'yellow')),coin(s.cash)+footBack());
 return popup('<div class="aquascape theme'+w.decor+(s.field.keeps[11]&&s.field.seabed?' seaTank':'')+'"><div class="aquascapeFloor">'+(w.decor?art('v'+(12+w.decor))+art('v'+(12+w.decor)):'')+'</div>'+
    list.map((k,i)=>'<span style="--i:'+i+';top:'+(15+(i%3)*24)+'%;left:'+(7+(i*31)%70)+'%">'+art(fishIcon(k),w.shine[k]?'goldfish':'')+'</span>').join('')+
    '<b>'+slots[0]+'　'+list.length+' / '+slots[1]+'</b></div>'+
    (next?rowBox('g0',next[0]+' · 可展示 '+next[1]+' 条','已购扩建计入总资产。',btn(coin(next[2])+' 升级','tankSize',w.tank+1,'yellow')):'')+
    '<div class="finishes">'+AQUA.map(([label,cost],i)=>btn(label+(w.ornaments[i]?'':coin(cost)),'ornament',i,w.decor===i?'mint':'')).join('')+'</div>'+
    (s.field.keeps[11]?btn(s.field.seabed?'换回原背景':'启用琉璃海景','toggleSea'):'')+
    note('当前基础日入 '+(12+tankIncome(s))+' 币，计入经营收入。展示满时最早放入的鱼会回到图鉴。')+
    sub('选择鱼获','只显示已发现的种类')+
    (s.catches.some(Boolean)?grid(s.catches.map((n,j)=>n?rowBox(fishIcon(j),FISH[j]+flair(s,j),'已发现 '+tiny(n)+' 次',btn(list.includes(j)?'取出':'展示','aquarium',j,list.includes(j)?'mint':'')):null).filter(Boolean)):note('这里等着第一条鱼。')),
    coin(s.cash)+btn('去钓鱼','taskApp',2)+footBack())
}

function journalLink(s){
 const q=s.life.journal,inbox=q.queue.filter(m=>m.state).length;
 return rowBox('a0',JOURNALS[q.target][0]+'　·　投稿信箱',q.queue.length+' 篇在审　'+inbox+' 篇待处理　引用 '+money(q.cites),
  '<div class="propActs">'+btn('选刊','journalDesk','','mint')+btn(inbox?'返修 '+inbox:'查看','sent','',inbox?'yellow':'')+'</div>')
}
function submissionPanel(s,i){
 const q=s.life.journal,j=q.target,backlog=q.queue.filter(m=>m.state).length;
 let b='';
 if(!i){
    b=headerTip('a0','下一篇 · '+JOURNALS[j][0],'《'+stName(s)+'》<br>稿费 '+money(currentFee(s))+' 币，录用后到账。')+
    progress('科研进度',s.rp,STUDIES[s.study][2])+
    duo(btn('自动投稿与修回 '+(s.autoSubmit?'开':'关'),'use','auto',s.autoSubmit?'mint':''),btn('现在投稿','submit','','yellow',s.rp<STUDIES[s.study][2]||j>0&&q.queue.length>=12))+
    rowBox('a1','数据样本 × '+q.samples,'归档一组数据得一份。分区期刊每篇可附一份，首轮录用率 +12 个百分点。',btn(q.addData?'自动附上':'保留样本','sample','',q.addData?'mint':''))+
    sub('投稿去向','不限次数切换')+grid(JOURNALS.map(([name,min,days,chance,mult,cites],k)=>{
       const available=s.level>=min;
       const desc=k?'初审 '+reviewLength(s,k)+' 天 · 直录 '+verdictChance(s,k,q.addData&&q.samples>0)+'%<br>引用 +'+cites+'　稿费 '+money(manuscriptPay(s,s.study,k)):'即时发表，引用 +1<br>稿费 '+money(manuscriptPay(s,s.study,k));
       return rowBox(k===5?'h15':'a0',name,desc,!available?needTag(s,min):k===j?tag('已选','green'):btn('选择','journal',k),'')
    }))+
    note('想轻松晋升可保留普通刊自动直发。新选择只对之后的投稿生效。分区审稿和返修在游戏日下班时处理，退稿保留全部成果。')
 }
 if(i===1){
   b=headerTip('p3','在审 '+q.queue.length+' / 12　·　待修 '+backlog,s.autoSubmit?'系统会帮你处理新的修订意见。':'手动投稿中。选一种方式回复，下一轮保证录用。',btn('自动 '+(s.autoSubmit?'开':'关'),'use','auto',s.autoSubmit?'mint':''))+
     (q.queue.length?q.queue.slice().sort((a,b)=>b.state-a.state||a.due-b.due).map(m=>{
       const row=REPLIES[m.critic],tagline=m.state?VERDICTS[m.state]:m.revision?'修回等待录用':'预计第 '+m.due+' 天回信';
       return '<article class="peer">'+sub(JOURNALS[m.grade][0]+' · #'+m.id,tagline)+
        '<b>《'+cleanText(m.title)+'》</b>'+
        (m.state?note('审稿人　'+row[0])+duo(btn(row[1],'revise',m.id,'yellow'),btn(row[2],'attach',m.id,'mint',!q.samples))+
          '<p>左侧免费，'+(m.state===2?'大修 2 天。':'1 天修回。')+'右侧附 1 份数据，1 天修回。两种方式均保证录用。</p>':
          '<p>稿费 '+m.fee+' 币　·　'+(m.sample?'附数据　·　':'')+'直录机会 '+m.chance+'%</p>')+'</article>'
     }).join(''):note('信箱里暂时没有在审稿件。可以先跑一组数据，在「选刊」选择分区期刊。'))+
     sub('审稿记录','最近 20 条')+
     (q.history.length?q.history.map(([day,id,v,field,key])=>rowBox(v?'p3':'a11','第 '+day+' 天 · '+JOURNALS[id][0]+' · '+(v?VERDICTS[v]:key?'修回录用':'直接录用'),
       v?REPLIES[key][0]:STUDIES[field][0]+'　·　已计入论文数','',''+(v?'':'earned'))).join(''):note('初审、修回及录用记录会保留在这里。'))
 }
 if(i===2){
  const label=q.cites>=10000?'学术常青树':q.cites>=1000?'高被引学者':q.cites>=100?'青年新星':'初露头角';
  b=headerTip('h15',label+'　·　引用 '+money(q.cites),'发表时获得基础引用。每周根据以往论文和技能累积新引用。')+
    cuts([['累计投稿',money(q.sent)],['首轮直录',q.perfect],['返修',q.edits],['退后再中',q.rescued]])+
    sub('已录用分布',s.papers+' 篇')+JOURNALS.map(([name],k)=>progress(name,q.accepted[k],Math.max(1,s.papers))).join('')+
    sub('学术荣誉')+[[100,'新星论文奖'],[1000,'高被引学者'],[10000,'校友学术奖']].map(([n,name])=>rowBox('a11',name,'累计引用 '+money(n)+' 次',q.cites>=n?tag('已获得','green'):tag('待达成'))).join('')+
    note('分区期刊和顶刊才计入首轮直录。引用和荣誉是额外目标，职称晋升仍只看声望和论文数。')
 }
 return popup(b,(i===2?btn('选刊','tab',0,'mint'):btn('跑数据','taskApp',1,'mint'))+btn('课题','research')+footBack())
}
function labPanel(s,i){
 const c=s.life.camp;
 let b='';
 if(!i){
    b=headerTip('p10','课题经费　'+money(c.budget)+' 点','博士阶段起，正常下班每天 +12，经费来自基金、论文和经营。与摸鱼币分开。')+
      (s.own.lab?sub('学生项目','课题自主推进，毕业后可留组合作')+STUDENTS.map(([name,topic],j)=>{
       if(!isEnrolled(s,j))return rowBox('h'+(6+j),name,topic,tag(j===3?'三线达成':ROLES[5+j][0]+'开放'));
       const chosen=c.jobs[j],done=s.extra.group.finished[j];
       return '<article class="fieldwork">'+rowBox('h'+(6+j),name+' · '+(done?'毕业校友':'在读'),topic,tag(chosen<0?'个人课题':PROJECTS[chosen][0],chosen<0?'':'green'))+
         '<div class="finishes">'+['独立','数据','市集','招新'].map((label,id)=>btn(label,'assign',j*4+id,chosen===id-1?'mint':'')).join('')+'</div></article>'
      }).join('')+
       sub('协作课题','每人每天 +1，玩配套软件达成目标再加 3')+
       PROJECTS.map(([title,key,label,,app],j)=>{
         const n=projectPeople(s,j);
         return '<article class="infoGauge">'+progress(title+'　·　'+n+' 人',c.allocation[j],PROJECT_GOAL,'sunny')+
          '<p>'+['分工每人提供后台科研。结项科研 +48，引用 +10。','结项课题经费 +90。','参与学生每天培养 +2，结项 +1,250 币、好感 +6。'][j]+' 已完成 '+c.completed[j]+' 次。</p>'+
          duo(btn(label+(s.d.m[key]?' ✓':' ›'),'taskApp',app),btn(c.meeting===j+1?'今天已开会':'组会 +2 · 10 经费','meeting',j,'yellow',!!c.meeting||!n))+'</article>'
       }).join('')+
       sub('研究助理',c.program?'已聘用，随时调岗':'首次聘用 120 经费')+
       ['暂不安排','科研助理 · 每分钟额外 0.9 科研','教学助理 · 学生每天培养 +1','项目助理 · 活跃课题每天 +1'].map((title,k)=>rowBox(['a14','a0','p12','p10'][k],title,'',c.assistant===k?tag('当前安排','green'):btn(!c.program?'聘请':'选择','assistant',k))).join(''):
       rowBox('g14','接管实验室后安排项目','晋升青年导师并购买实验室，安排研究助理、分配学生项目或召开组会。',btn('查看资产','assets')))+
       note('安排项目后会持续推进，课题每满 32 点自动结项并保留余量。每 28 个游戏日有毕业校友返校。')
 }
 if(i===1){
  b=travelEntry(s)+headerTip('a14','学术交流　·　经费 '+money(c.budget),c.tour?TRIPS[c.tourType][0]+'中 · 剩余 '+c.tour+' 天':'博士阶段起可选交流地点。基金申请也会带来经费。')+
    TRIPS.map(([title,level,cost,days,story],j)=>rowBox(['p2','p9','p1'][j],title+' · '+days+' 天','经费 '+cost+' 点　·　完成 '+c.travel[j]+' 次'+(c.travel[j]?'<br>'+story:''),s.level<level?needTag(s,level):btn(c.tour&&j===c.tourType?'交流中':'报名','tour',j,'yellow',!!c.tour))).join('')+
    note('期间照常使用桌面，每天免查岗 96 个游戏分钟。首轮录用率 +6 个百分点，周引用增量 +30%。返校时另得科研和引用。')+
    rowBox('a0','校内启动与独立研究基金','获批可得 60 / 120 点课题经费，另有摸鱼币补助。',btn('申请','research','','mint'))
 }
 if(i===2){
   b=headerTip('g12','校园合伙人','累计分红 '+money(c.investment)+' 币。合作到期返还本金，本金仍计入总资产。')+
     PARTNERS.map(([label,level,cost,days,dividend,icon],j)=>rowBox(icon,label+' · '+days+' 天','本金 '+money(cost)+' 币　·　分红 '+money(Math.round(dividend*(skill(s,14)?1.5:1)))+' 币<br>完成 '+c.partners[j]+' 期',
       c.invest[j]?tag('第 '+c.invest[j]+' 天结算','green'):s.level<level?needTag(s,level):btn('合作','invest',j,'yellow'))).join('')+
     note('仅使用游戏中的摸鱼币，可同时签约三个项目。没有现实时间等待，游戏下班时统一结算。')+
     rowBox('a7','喵股行情','喜欢自己盯盘的话，试试模拟交易。',btn('行情','taskApp',7))
 }
 return popup(b,(i===0?btn('带学生','students','','mint'):i===1?btn('投稿信箱','sent'):coin(s.cash))+footBack())
}
function academicNews(s){
 const t=s.summary.term;
 if(!t)return '';
 let b='';const a=t.review,n=t.news,f=t.trophy;
 if(a.accept||a.revise||a.return||a.cites)b+=rowBox('p3','投稿信箱 · 录用 '+a.accept+' 篇',
   (a.revise||a.return?'返修 '+a.revise+' 篇，退稿 '+a.return+' 篇。'+(a.auto?'自动修回已送出。':'明天到投稿信箱就能修回。'):'')+(a.cites?'本周引用 +'+a.cites+'。':''),'','earned');
 if(n.calendar>=0)b+=rowBox('p8',ACTS[n.calendar][0]+' · +'+n.paid+' 币',ACTS[n.calendar][5],'','earned');
 if(f)b+=rowBox('a11',TOURNAMENTS[f.season]+' · '+['铜','银','金'][f.rank]+'牌',f.score+' 分，奖励 '+f.pay+' 币和 6 份'+BAIT[f.season+1][0]+'。','','earned');
 if(n.trip>=0)b+=rowBox('a14',TRIPS[n.trip][0]+'归来',TRIPS[n.trip][4],'','earned');
 if(n.share||n.projects.length||n.alumni)b+=rowBox('g15','今日经营',[
    n.share?'合作分红 +'+money(n.share)+' 币，本金已返还。':'',
    n.projects.length?n.projects.map(j=>PROJECTS[j][0]).join('、')+'已结项。':'',
    n.alumni?'校友返校，赞助 +'+money(n.alumni)+' 币。':''].join(''),'','earned');
 return b
}


/* Story decisions and shareable end-of-day records. Nothing leaves the browser. */
function storyGain(row){
 const [,type,n]=row;return type===7?'免查岗 '+minOf(n)+' 分钟':type===5?'怀疑 −'+n:type===4?'预警延长 '+n+' 次':outcomes[type]+' +'+n
}
function storyPanel(s){
 const x=s.story,row=STORIES[x.id],choice=x.choice;
 const who=FRIENDS.findIndex(f=>f[0]===row[1]);
 const portrait=who>=0?'h'+who:row[1]==='导师'?'t'+(x.id===0?0:x.id===12?1:2):x.id===5?'l14':x.id===13||x.id===9?'a14':'l13';
 let b='<div class="storyScene">'+art(portrait)+'<div><b>'+row[1]+'</b><p>'+row[2]+'</p></div></div>';
 if(choice<0)b+='<div class="choiceRows">'+[0,1].map(j=>btn('<span>'+row[j+3][0]+'</span>'+tag(storyGain(row[j+3]),'green'),'answer',j)).join('')+'</div>';
 else{const opt=row[3+choice];b+=rowBox('a5',opt[0],opt[3],tag(storyGain(opt),'green'),'earned')}
 return popup(b,choice<0?'<small>时间已暂停，慢慢选。</small>':btn('回到工位','storyDone','','yellow'),row[0])
}
function endingPanel(s){
 return popup('<div class="endScape">'+art('l13')+'<div><small>三线达成</small><h3>自由的猫</h3></div></div>'+
 note('你把午睡写进了所规，把鱼缸摆到了实验室中央。今天，你在门口停了一下，轻轻地把门带上。','notice')+
 cuts([['总资产',tiny(wealth(s))],['科研职称',getRole(s)],['团队规模',teamN(s)+' 人'],['累计论文',s.papers+' 篇']])+
 rowBox('t2','导师发来消息','“钥匙收到了吧？新楼的门牌就交给你了。下次见，让我看看你的学生。”')+
 note('明天起独立建所、招收新生、出差访学，最后办一次开放日。研究所助手默认开启，不花你的钱。'),btn('继续经营','afterEnd','','yellow'),'摸鱼研究所')
}
function reportExtras(s){
 const r=s.summary;
 let b=newsFromField(s)+academicNews(s);
 if(r.campus?.gain){
    const {venue,gain}=r.campus,show=s.extra.show;
    if(venue>=0)b+=rowBox('p'+(venue+4),VENUES[venue][0]+'筹备完成',SPOTS[venue+4][1]+' 奖励 '+money(3000+venue*500)+' 币，解锁新拍摄地点。','','earned');
    b+=progress((show.complete?'成果展如期开幕':chapterName(s))+' · 今日 +'+gain,show.points,SHOW_TARGET,'sunny')
 }
 for(let j of r.campus?.graduates||[])b+=rowBox('p12',STUDENTS[j][0]+'顺利毕业！','培养奖励 5,000 币。毕业留言已经放进「学生」里了。','','earned');
 for(let id of r.letters||[]){
   b+=rowBox('b15','收到来自'+SPOTS[id][0]+'的明信片','新壁纸 · 摸鱼币 +'+money(cardPay(id)),btn('拆信','readMail',id,'mint'),'earned')
 }
 if(r.promoted)b+=rowBox('a14','晋升为'+ROLES[r.level][0],ROLES[r.level][3]+' 新来信已存进「成果」。','','earned');
 if(r.festival){const w=WEEKS[r.festival.index];b+=rowBox(w[1],w[0]+' · 纪念章 +1',w[6]+'  奖励 '+r.festival.cash+' 币。'+(r.festival.first?' 已解锁「'+SEASONS[Math.floor(r.festival.index/3)]+'」壁纸。':''),'','earned')}
 if(r.fresh.length)b+=rowBox('a11','新成就　'+r.fresh.map(n=>ACH[n][0]).join('、'),'共奖励 '+money(r.prize??sum(r.fresh.map(n=>ACH[n][3])))+' 币，已计入今天收入。','','earned');
 if(r.weekly)b+=sub('第 '+Math.ceil(s.day/7)+' 周 · 组会周报')+cuts([['达标天数',s.week.wins],['论文',s.week.papers+' 篇'],['鱼获',s.week.fish+' 条'],['收入',tiny(s.week.income)]]);
 return b
}
function reportTitle(r){
 return r.win?'顺利下班！':r.reason==='caught'?'下次藏好一点':'今天辛苦啦'
}
function resultPanel(s){return gradeSheet(s)}
function wrapLine(g,text,x,y,width,height,max=2){
 let line='',lines=[];
 for(let ch of String(text)){
   if(g.measureText(line+ch).width>width&&line){lines.push(line);line=''}
   line+=ch
 }
 if(line)lines.push(line);
 lines.slice(0,max).forEach((str,i)=>g.fillText(str,x,y+i*height))
}
function makePostcard(s){
 const r=s.summary,c=surface(960,1250),g=c.getContext('2d');
 const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const box=(x,y,w,h,color,b=6)=>{fill(x+b,y,w-2*b,h,ink);fill(x,y+b,w,h-2*b,ink);fill(x+b,y+b,w-2*b,h-2*b,color)};
 const text=(v,x,y,size,color=ink,align='left')=>{g.textAlign=align;g.fillStyle=color;g.font='900 '+size+'px "Microsoft YaHei", "PingFang SC",sans-serif';g.fillText(String(v),x,y)};
 g.imageSmoothingEnabled=true;
 fill(0,0,960,1250,'#264c86');
 const bg=pics['title-p'];g.drawImage(bg,0,bg.height*.12,bg.width,bg.height*.67,0,0,960,1250);
 g.imageSmoothingEnabled=false;
 let rate=710/titleArt.width;g.drawImage(titleArt,125,49,710,Math.round(titleArt.height*rate));
 box(55,304,850,841,'#fff9e4',10);
 box(90,268,780,92,'#ffda43',7);
 text('第 '+s.day+' 天　·　'+getRole(s)+'　·　'+reportTitle(r),480,329,39,ink,'center');
 text(TAGS[s.life.title]+' · 带薪摸鱼',117,438,32,'#39557b');
 text(hm(minOf(r.slack)),109,548,106,'#132d5b');
 text('今日得分　'+r.points+' / 1000',122,612,37,'#176178');
 box(583,406,250,213,'#233c69');text(r.rank,708,555,r.rank==='SSS'?94:117,'#ffdc50','center');
 for(let k=0;k<39;k++)fill(106+k*19,665,11,4,'#94adba');
 const values=[['摸鱼币','+'+tiny(r.earned)],['查岗通过',safeVisits(s)+' 次'],['今日鱼获',r.fish+' 条'],['生涯声望','+'+r.honors]];
 values.forEach(([label,value],i)=>{let x=194+i*190;text(label,x,737,29,'#405e7a','center');text(value,x,797,39,ink,'center')});
 box(314,880,535,189,'#d6f2ff');text('导师评语',352,938,29,'#2861a2');
 text('',0,0,32);wrapLine(g,r.comment,352,988,468,43,2);
 g.save();g.beginPath();g.rect(65,816,264,319);g.clip();g.imageSmoothingEnabled=true;stamp(g,'prof'+(r.win?2:1),32,820,338);g.restore();
 g.imageSmoothingEnabled=false;stamp(g,'fish',324,1174,55,36);box(391,1163,239,56,'#fff9e4',4);text(r.win?'下班打卡成功':'明天再接再厉',510,1202,29,ink,'center');
 return c.toDataURL('image/png')
}
function postcardPanel(){
 return popup('<div class="poster"><img draggable="false" alt="今天的摸鱼战报" src="'+cardURL+'"></div>'+note('可下载或长按图片保存。不会自动发送给任何人。'),footBack()+btn('保存图片','download','','mint'))
}
function downloadCard(){
 let a=document.createElement('a');a.href=cardURL;a.download='摸鱼研究所-第'+game.day+'天-战报.png';document.body.append(a);a.click();a.remove()
}

/* The institute is a destination inside the existing career menu.
   Nothing runs down while the player is choosing rooms or reading mail. */
const fieldLinks=s=>tileLinks([
 ['i0','研究所', 'headOffice',director(s)?roomCount(s)+' 间亮灯':'楼层与生涯'],
 ['n1','带学生','cohort',director(s)?s.field.classroom.pupils.length+' 人在读':'招生简章'],
 ['o15','学术出差','travel',s.field.abroad.left?TOURS[s.field.abroad.next][0]+' · '+s.field.abroad.left+'天':cityCount(s)+' / 8 城'],
 ['j12','生活馆','boutique',sum(s.field.keeps)+' / 13 件'],
 ['u12','旅行相册','roadAlbum',photoCount(s)+' / 50 张'],
 ['p0','纪念册','diary',waitingTales(s)?waitingTales(s)+' 封未读':'回忆与荣誉']
]);
const buildingName=s=>INSTITUTE_LEVELS[campusRank(s)-1]?.[0]||'校园研究楼';
const faculty=s=>s.field.classroom;
const graduateCount=s=>grads(s)+faculty(s).done;
const unlockedCount=(s,j)=>countMarked(s.field.trails.slice(3*j,3*j+3));
const deedPrice=(s,i)=>FACILITIES[i][1]*[1,2,4][s.field.rooms[i]];
const CH_LINKS=['floors','cohort','travel','fair'];
const CH_BUTTONS=['建设房间','去招生','安排出差','布置现场'];
const fairChoices=[
 ['第一站','研究成果展','鱼王水族馆','猫咪咖啡厅'],
 ['嘉宾席','老朋友们','全体毕业生','师生同桌'],
 ['合影地点','研究楼前','海边小屋','平潭海岸']
];
function instituteBanner(s){
 const f=s.field,j=phaseNow(s),line=j<0?buildingName(s)+'　·　'+getRole(s):j===4?'主线完成 · 自由经营':'第 '+(j+1)+' 章　'+chapterName(s);
 return '<section class="gate decor'+f.decor+'">'+sceneView(38,'gateView')+'<div class="gateSign">'+art(LOGOS[f.logo])+'<div><h3>'+cleanText(instituteName(s))+'</h3><small>'+line+'</small></div>'+btn('改名','identity')+'</div></section>'
}
function chapterPanel(s){
 const f=s.field,b=s.extra.show,p=b.points,j=phaseNow(s),ch=CHAPTERS[j];
 let body=instituteBanner(s)+tileLinks([['n0','招生办','cohort',faculty(s).done+' 名校友'],['o15','学术出差','travel',cityCount(s)+' 座城市'],['j12','生活馆','boutique',sum(f.keeps)+' 件藏品'],['p0','纪念册','diary',waitingTales(s)+' 封未读']]);
 if(j<0)body+=rowBox('a11','三条成长线　'+goals(s).filter(Boolean).length+' / 3','完成财富、科研、经营目标后，开启院士四章。现在就能收集纪念品、读来信。',btn('看目标','career','','yellow'));
 else if(j===4)body+=rowBox('t3','毕业不散场','研究所一直开着。随时可以继续招新、建设和旅行。',btn('看合照','replayFinal','','yellow'));
 else{
   body+=sub(ch[0],unlockedCount(s,j)+' / 3 项')+progress('本章进度',p-ch[1],ch[2]-ch[1],'sunny')+
    note(ch[3]+(f.gift?' 已保留 '+money(f.gift)+' 点，完成本章事项后下班时计入。':''),'notice')+
    CHAPTER_JOBS.slice(j*3,j*3+3).map(([name,words,goal],r)=>{
      const id=j*3+r,t=thresholds[id],due=t-ch[1],done=f.trails[id];
      return rowBox('i'+[1,2,8,2,1,9,8,10,11,4,8,10][id],name,done?words+' · 第 '+done+' 天':goal+' · 本章 '+money(due)+' 点登记',done?tag('达成','green'):p>=t?btn('去安排',CH_LINKS[j],'','mint'):tag('差 '+money(t-p)+' 点'))
    }).join('')+
    duo(btn(CH_BUTTONS[j],CH_LINKS[j],'','yellow'),btn('助手 '+(f.auto?'已开':'已关'),'delegate','',f.auto?'mint':''))+
    note(f.auto?'到达节点后助手会代办建房、招收首名新生、安排三站访学和开放日。只用赠送的资源，先做的选择会保留。':'自主安排中，三件事齐备即可进入下一章。暂时没空时可以重新开启助手。')
 }
 return body+sub('院士生涯',money(b.points)+' / '+money(SHOW_TARGET))+
    '<div class="chapterPath">'+CHAPTERS.map(([name,start,end,desc,icon],i)=>
      '<button class="'+(i===j?'on':p>=end?'complete':'')+'" data-act="'+CH_LINKS[i]+'">'+art(icon)+'<div><small>第 '+(i+1)+' 章　'+(p>=end?'✓':i===j?'进行中':money(end-start)+' 点')+'</small><b>'+name+' ›</b>'+track(cap(p-start,0,end-start),end-start,'sunny')+'</div></button>').join('')+'</div>'+
    note('下班时，摸鱼、科研和任务都会增加进度。校园项目沿路开放，访学收集、住房和高级扩建都由你自由选择。')+
    rowBox('p8','校园共建','共 '+(spotCount(s)-4)+' / 8 项 · 筹备方式、校园设施与来信',btn('去看看','openDay'))
}
function roomTiles(s){
 const f=s.field,count=roomCount(s);
 return '<div class="floorMap decor'+f.decor+'">'+[2,1,0].map(floor=>
  '<div class="floorLine"><b>'+(floor+1)+'F</b>'+FACILITIES.slice(floor*4,floor*4+4).map(([name,,,short],t)=>{
   const i=floor*4+t,lv=f.rooms[i];
   return '<button class="facility '+(lv?'lit':'')+'" data-act="unit" data-n="'+i+'" aria-label="'+name+' '+(lv?lv+'级':'待建')+'">'+art('i'+i)+'<small>'+(lv?'★'.repeat(lv):'+')+'</small><b>'+short+'</b></button>'
  }).join('')+'</div>').join('')+'</div>'
}
function roomEffect(i,lv){
 return ['正常下班增加 '+lv*8+' 点课题经费','每分钟额外积累 '+(1.32*lv).toFixed(2)+' 点科研进度','每名学生每天多得 '+lv+' 点学分','上班恢复 '+(10*lv)+' 点精力','每日小游戏奖励上限增加 '+(120*lv)+' 币','鱼王出现率提高 '+(.4*lv).toFixed(1)+' 个百分点','作物生长加快 '+lv*20+'%','陪玩亲密度多 '+lv+'，收养费用减 '+(10*lv)+'%','每周新增 '+(lv*10)+' 次引用','每项新达成的成就多得 '+(lv*100)+' 币','校园摄影间隔缩短 '+(.6*lv).toFixed(1)+' 秒','每份料理多得 '+(6*lv)+' 币，开放招牌菜'][i]
}
function rankLink(s){
 const r=INSTITUTE_LEVELS[campusRank(s)];
 return r?rowBox(['i0','i1','i8','i10','i12','i13','i14'][campusRank(s)],'下一级 · '+r[0],r[4],btn('看扩建','affairs','','yellow')):
   rowBox('i14','总部落成','三层楼，十二间房。校徽已收入门牌。',btn('门牌','identity'))
}
function floorView(s){
 const f=s.field;
 return headerTip(LOGOS[f.logo],cleanText(instituteName(s)),buildingName(s)+'　·　'+campusRank(s)+' / 7 级',btn('换门牌','identity'))+
  roomTiles(s)+cuts([['已建房间',roomCount(s)+' / '+maxRooms(s)],['满级房间',grade3(s)],['建造券',f.tokens+' 张']])+
  note(director(s)?'点亮任意房间可获增益，点击房间查看详情。建造券可抵首次建设费用。':'点房间看效果。青年导师接管实验室后可以建 4 间，扩建后最多 12 间。')+rankLink(s)+
  (roomCount(s)?sub('当前加成')+grid(FACILITIES.flatMap(([n],i)=>!f.rooms[i]?[]:[rowBox('i'+i,n+' · '+f.rooms[i]+' 级',roomEffect(i,f.rooms[i]),btn('查看','unit',i))])):'')
}
function unitPanel(s,i){
 const f=s.field,lv=f.rooms[i],r=FACILITIES[i],full=!lv&&roomCount(s)>=maxRooms(s),yes=director(s)&&!full;
 const call=['affairs','research','cohort','shop','playMachine','fishtank','seeds','cats','travel','honours','roadAlbum','foodMap'][i];
 return popup('<section class="suite">'+art('i'+i)+'<div><small>研究楼 '+(1+(i>>2))+' 层</small><h3>'+r[0]+'</h3>'+tag(lv?lv+' 级':'待建',lv?'green':'')+'</div></section>'+
  [1,2,3].map(l=>rowBox('',l+' 级 · '+money(r[1]*[1,2,4][l-1])+' 币',roomEffect(i,l),lv>=l?tag(lv===l?'当前':'完成','green'):l===lv+1?tag('下一步','sun'):'',lv===l?'earned':'')).join('')+
  (lv?rowBox('i'+i,'第 '+f.ribbons[i]+' 天启用当前等级',roomEffect(i,lv),btn('去体验',call,'','mint')):'')+
  (!yes?rankLink(s):lv===3?note('这间房已经升满。'):duo(btn(coin(deedPrice(s,i))+(lv?' 升级':' 建造'),'roomBuild',i,'yellow'),!lv&&f.tokens?btn('使用建造券','roomTicket',i,'mint'):'')+
    note('房间费用计入总资产。增益以当前等级为准。')),coin(s.cash)+footBack('回楼层'),r[0])
}
function affairPanel(s){
 const j=campusRank(s),f=s.field;
 return headerTip('i12',buildingName(s)+' · '+j+' 级','已投入扩建及房间 '+money(f.capital+f.roomCost)+' 币。设备与房产另计。',btn('楼层','floors'))+
   INSTITUTE_LEVELS.map(([title,cost,lv],i)=>{
     const ok=i===j&&s.level>=lv&&(i<5||s.final),r=INSTITUTE_LEVELS[i];
     const action=i<j?tag('已启用','green'):ok?btn(coin(labPrice(s,i))+' 扩建','upgradeLab',i,'yellow'):tag(s.level<lv?ROLES[lv][0]:!s.final&&i>=5?'三线达成':'逐级扩建');
     return rowBox('i'+[0,1,8,10,12,13,14][i],(1+i)+' 级 · '+title,r[4]+(i>=j&&!ok?'　·　'+money(cost)+' 币':''),action,ok?'earned':'')
   }).join('')+
   sub('校友基金',tiny(sum(f.endowment))+' 币已资助')+
   note('三线达成后可自愿资助。第一次资助就有长期效果，后续金额只记在致谢墙，资助款会从总资产扣除。')+
   FUND_ROUTES.map(([name,desc,icon,cost],i)=>rowBox(icon,name,desc+(f.endowment[i]?' · 已捐 '+tiny(f.endowment[i]):''),btn(coin(cost)+' 资助','fund',i,'',!s.final))).join('')
}
function eventView(s){
 const f=s.field;
 if(phaseNow(s)<3)return sceneBanner(38,'研究所开放日','第四章开启')+
    note('独立建所、培养新生、走访三座城市之后，邀请老师和校友重返校园。')+duo(btn('章节进度','headOffice','','yellow'),btn('校园共建','openDay'));
 return sceneBanner([38,36,28][(f.fair[2]||1)-1],'研究所开放日',s.extra.show.complete?'欢迎回来':'倒计时 · '+money(SHOW_TARGET-s.extra.show.points)+' 点')+
   (s.extra.show.complete?rowBox('j11','毕业不散场','重温导师来访，领取纪念合影。',btn('看结局','replayFinal','','yellow')):progress('最后的筹备',s.extra.show.points-15000,1800,'sunny'))+
   note('展览、席位和合影将印在你的开放日纪念卡上。决定后可随时重排。')+
   fairChoices.map(([q,...options],i)=>sub(q,f.fair[i]?'✓ 已安排':'选一个')+
    '<div class="picks">'+options.map((k,n)=>btn(k,'arrange',i*3+n,f.fair[i]===n+1?'mint':'')).join('')+'</div>').join('')+
   sub('来宾留言','点开听听他们说了什么')+
   [['n8','第一排的学生','“老师，这次换我给您拍照，麻烦把手从空格键上挪开一下。”'],['t3','门口的老朋友','“我来得不巧？你们刚才明明笑得很大声。”']].map(([a,q,desc],i)=>rowBox(a,q,f.fair[i+3]?desc:'有一张折起来的纸条。',f.fair[i+3]?tag('已读','green'):btn('拆开','fairVisit',i))).join('')
}
function directorPanel(s,i){
 return popup([chapterPanel,floorView,affairPanel,eventView][i](s),(i===1||i===2?coin(s.cash):btn('纪念册','diary'))+footBack())
}
function identityPanel(s){
 const f=s.field;
 return popup(instituteBanner(s).replace(btn('改名','identity'),'')+
  sub('研究所名称','最多 10 个字')+
  '<form id="identityForm"><input id="nameField" autocomplete="off" type="text" value="'+cleanText(f.name||'摸鱼研究所')+'" aria-label="研究所名称" maxlength="20">'+btn('确认','rename','','yellow','', 'type="button"')+'</form>'+
  note('名称只保存在本地，也会印在你生成的纪念合照上。可使用中英文、数字、空格、点或短横线。')+
  sub('门牌图案','皇冠在总部落成后开放')+
  '<div class="chooseSign">'+SIGNS.map((n,j)=>btn(art(LOGOS[j])+n,'symbol',j,f.logo===j?'mint':'',j===5&&!f.head)).join('')+'</div>'+
  sub('配色')+'<div class="picks">'+DECORS.map((n,j)=>btn(n,'colour',j,f.decor===j?'mint':'')).join('')+'</div>',footBack('完成'))
}
function classPanel(s,i){
 const body=classOverview(s,i);
 if(!i&&director(s))body.body=rowBox('h5','学弟的第一天',s.station?.mentor?'小周又捎来了一封信。':'「老师，五点了，我能走了吗？」',btn(s.station?.mentor?'回顾':'回信','teach','','mint'))+body.body;
 return body
}
function classOverview(s,i){
 const c=faculty(s),free=seats(s)-c.pupils.length,able=director(s);
 let body=headerTip('n0',i===2?'校友录 · '+graduateCount(s)+' 位':'研究生院 · '+c.pupils.length+' / '+seats(s)+' 名在读',
  able?'学生每天自主积累学分。到 100 分时毕业，下班后收到一封信。':'青年导师接管实验室即可招生，第一名新生免培养费。',btn(able?'扩招':'去建所','affairs'));
 if(i===0){
  body+=duo(btn('招收新生','admissions','','yellow'),btn('原班同门','students'))+
   sub('培养方向','随时可换')+
   '<div class="picks">'+APPROACH.map((name,j)=>btn(name,'classStyle',j,c.policy===j?'mint':'',!able)).join('')+'</div>'+
   note(['毕业去向跟随特长。忠诚达到 90 优先留所，一起钓鱼可能培养出摸鱼大师。','每人每天多贡献 1 点科研。毕业更易成为高校教师或博士后。','每人每天多带来 2 点课题经费。毕业更易创业或进入企业。'][c.policy])+
   sub('反向查岗','每名学生每天一次')+
   (c.pupils.length?grid(c.pupils.map((p,j)=>'<article class="fieldwork">'+rowBox(studentPic(p),studentName(p)+' · '+studentStage(p),DEGREES[p.degree]+' · '+TRAITS[p.type][0],btn(p.last===s.day?'已聊过':'去看看','visitDesk',j,p.last===s.day?'':'yellow'))+
       progress('学分',p.credit,100,'sunny')+sideline('亲近 '+p.heart+'　忠诚 '+p.loyal,'入学 '+(s.day-p.joined+1)+' 天')+'</article>')):
    rowBox('n1','空着的工位','新生的简历已经放在招生办。',btn('去看看','admissions')))+
   (c.tandem?rowBox('a2','两根竿子都架好了','剩余 '+c.tandem+' 次。更容易遇到新鱼，每次额外获得鱼饵和科研进度。',btn('去钓鱼','taskApp',2,'mint')):'')+
   note('入学 → 开题 → 实验 → 投稿 → 答辩。硕士通常 20 个游戏日毕业，博士 25 个游戏日。指导、建设自习室和访学都能加快进度。')
 }
 if(i===1){
   const fee=c.total?1800+c.degree*1200:0;
   body+=duo(...DEGREES.map((k,j)=>btn('招收'+k,'degree',j,c.degree===j?'mint':'',!able)))+
   sub('本批简历',free>0?'可招 '+free+' 人':able?'已满员':'提前看看')+
   [0,1,2].map(j=>{
     const p=candidate(s,j),r=TRAITS[p.type];
     return rowBox(studentPic(p),studentName(p)+' · '+r[0],r[1],btn(fee?coin(fee)+' 招收':'免费招收','enroll',j,'yellow',!able||free<=0))
   }).join('')+
   duo(btn('换一批','refreshClass','','',!able),btn('查看在读','cohort','','mint'))+note('名单可以免费刷新。每次只扣一次培养费，学生毕业后可以继续招生。')+
   sub('招生手记',countMarked(c.types)+' / 7 种特长')+grid(TRAITS.map(([name,desc],j)=>rowBox('n'+j,name,desc,tag(c.types[j]+' 人',c.types[j]?'green':''))))
 }
 if(i===2)body+=cuts([['新生毕业',c.done],['其中博士',c.doctor],['原班毕业',grads(s)],['回校交流',c.visits]])+
   sub('毕业去向',careerCount(s)+' / 6')+grid(PATHS.map((n,j)=>rowBox('n'+(8+j),n,c.jobs[j]+' 人')))+
   note('校友每两周回校交流一次。保留最近 48 位新生的信，累计人数和去向一直保留。')+
   (c.alumni.length?sub('校友来信',c.letters+' 封已回')+c.alumni.map((p,k)=>rowBox(studentPic(p),studentName(p)+' · '+PATHS[p.job],'第 '+p.day+' 天毕业<br>'+NOTES[p.job],p.reply?tag('已回信','green'):btn('回信 +16','writeBack',k,'mint'))).join(''):'')+
   rowBox('h6','当年的同门','保留原班学生的课题、进度和毕业留言。',btn('去看看','students'))
 return popup(body,(i===1?coin(s.cash):btn('课题组','program'))+footBack())
}
function studentPanel(s,j){
 const p=faculty(s).pupils[j];if(!p)return popup(note('这位学生已经毕业了。'),footBack());
 const done=p.last===s.day;
 return popup(headerTip(studentPic(p),studentName(p)+' · '+studentStage(p),DEGREES[p.degree]+' · '+TRAITS[p.type][0])+
  cuts([['学分',p.credit],['亲近',p.heart],['忠诚',p.loyal]])+
  '<div class="officeVisit">'+art('i2')+'<div><b>抓到了，正在摸鱼！</b><p>“'+(done?COACH[p.answer][2]:TRAITS[p.type][2])+'”</p></div></div>'+
  (done?rowBox('t3',COACH[p.answer][0],COACH[p.answer][1],tag('已指导','green'))+
    (p.answer===4?btn('一起钓鱼去','taskApp',2,'yellow'):note('明天再来看看吧。')):
    '<div class="choicesList">'+COACH.map(([name,plus],k)=>btn('<b>'+name+'</b><small>'+plus+'</small>','guideStudent',j*5+k)).join('')+'</div>'),footBack('回研究生院'),'反向查岗')
}
function newsFromField(s){
 const f=s.field,c=f.classroom,a=f.abroad;
 let news='';
 if(s.final&&!s.extra.show.complete&&f.gift>0)news+=rowBox('i0','本章还有事项待办','进度已保留 '+money(f.gift)+' 点。明天打开研究所，安排事项或开启助手。');
 f.latest.forEach(k=>news+=rowBox(CHAPTERS[Math.floor(k/3)][4],CHAPTER_JOBS[k][0],CHAPTER_JOBS[k][1]+' · 课题经费 +20','','earned'));
 if(a.latest>=0)news+=rowBox(souvenirIcon(a.latest),TOURS[a.latest][0]+' · 带回'+TOURS[a.latest][4],TOURS[a.latest][7],'','earned');
 else if(a.left)news+=rowBox(souvenirIcon(a.next),TOURS[a.next][0]+' · '+planTitle[a.split],'行程还剩 '+a.left+' 天，摄影点与新钓场永久保留。');
 if(c.graduates.length)news+=rowBox('n8','毕业快乐！',c.graduates.map(p=>studentName(p)+' · '+PATHS[p.job]).join('，')+'。校友录有新信。','','earned');
 f.prize.forEach((day,j)=>{if(day===s.day)news+=rowBox('j11',HONOURS[j][0],'荣誉证书已放入纪念册。','','earned')});
 return news
}

/* Four hand-framed scenes per sheet. Share a tile between the city map,
   the camera, wallpaper and the printable travel album. */
const sheetName=i=>i<32?'visit'+Math.floor(i/4):'places'+Math.floor((i-32)/4);
const sceneView=(i,cl='')=>'<span aria-hidden="true" class="sceneView '+cl+'" style="--sheet:var(--'+sheetName(i)+');--sx:'+(i%2*100)+'%;--sy:'+(Math.floor(i/2)%2*100)+'%"></span>';
const sceneBanner=(i,name,line)=>'<div class="postView">'+sceneView(i)+'<div><small>'+line+'</small><h3>'+name+'</h3></div></div>';
const chip=(a,k,n,chosen)=>btn(a,k,n,chosen?'mint':'');
function travelEntry(s){
 const a=s.field.abroad;
 return rowBox('o15','学术出差　'+cityCount(s)+' / 8 城',a.left?'正在'+TOURS[a.next][0]+'，行程还剩 '+a.left+' 天。':'博士生可出发，博士后开放平潭等四站。',btn('去看看','travel','','mint'))
}
function tripCard(s){
 const a=s.field.abroad;
 return a.left?rowBox(souvenirIcon(a.next),'当前 · '+TOURS[a.next][0]+'　'+planTitle[a.split],'还剩 '+a.left+' 个游戏日，照常打卡。每天免查岗约 96 游戏分钟。',btn('行程','city',a.next,'yellow'),'earned'):
   headerTip('o14','差旅经费　'+money(s.life.camp.budget)+' 点','博士生起，下班与组会都能积累经费。每次用时 2～4 个游戏日。',btn('课题组','program'))
}
function travelPanel(s,i){
 const a=s.field.abroad;
 if(i===1)return albumField(s);
 if(i===2)return foodField(s);
 if(i===3)return popup(headerTip('o15','行李架　'+souvenirTotal(s)+' / 8','每段行程结束都会自动带回一件纪念品。搭配的风景和钓点永久开放。')+
   grid(TOURS.map(([city,,,,name,,,story],j)=>rowBox(souvenirIcon(j),name,a.souvenir[j]?city+' · 第 '+a.souvenir[j]+' 天<br>'+story:city+' · 完成一次出差',btn(a.souvenir[j]?'重访':'去看看','city',j),a.souvenir[j]?'earned':'')))+
   sub('访学笔记')+cuts([['报告',a.reports+' 次'],['走访',a.links+' 次'],['考察',a.pass+' 次']]),footBack());
 return popup(tripCard(s)+sub('八城路线',cityCount(s)+' / 8 城')+
  '<div class="tripGrid">'+TOURS.map(([city,lv,title],j)=>{
   const done=a.visits[j],locked=s.level<lv;
   return '<button class="tripCard '+(locked?'later':'')+'" data-act="city" data-n="'+j+'">'+sceneView(j*4)+'<span class="tripStamp">'+(done?'已到访 ✓':locked?ROLES[lv][0]+'开放':tourCost(s,j)+' 经费')+'</span><span class="tripTitle"><b>'+city+'</b><small>'+title+' ›</small></span></button>'
  }).join('')+'</div>'+note('到访后解锁拍照、特色菜和新钓点，回校也能继续收集。学术江湖篇会按进度赠送三座未到访城市的邀请。')+
   rowBox('p10','校内短期交流','原有的 3 个交流地点仍可单独安排。',btn('去交流','seminar')),btn('钓场','ponds')+footBack())
}
const shotTiles=(s,ids)=>'<div class="tripGrid miniAlbum">'+ids.map(id=>{
 const name=fieldSceneName(id),day=s.field.abroad.shots[id];
 return '<button class="tripCard '+(day?'taken':'')+'" data-act="photoStop" data-n="'+id+'">'+sceneView(id)+'<span class="tripStamp">'+(day?'第 '+day+' 天':'拍一张')+'</span><span class="tripTitle"><b>'+name+'</b></span></button>'
}).join('')+'</div>';
const treat=(s,j)=>rowBox(tasteArt(j),TOURS[Math.floor(j/3)][6][j%3],TOURS[Math.floor(j/3)][0]+(s.field.abroad.dishes[j]?' · 已尝过':' · 精力 +8'),s.field.abroad.dishes[j]?tag('已收录','green'):s.field.abroad.visits[Math.floor(j/3)]?btn(coin(25)+' 尝尝','taste',j):btn('出差','city',Math.floor(j/3)));
function cityPanel(s,j){
 const [city,lv,title,lake,name,shots,food,story]=TOURS[j],a=s.field.abroad,here=a.visits[j],fee=tourCost(s,j),busy=a.left,ready=s.level>=lv&&!busy&&s.life.camp.budget>=fee;
 const length=Math.max(2,(j<4?3:4)-Number(ownsGift(s,3)));
 const call=busy?(a.next===j?'行程中 · '+busy+' 天':'行程中'):s.level<lv?ROLES[lv][0]+'开放':!ready?'经费差 '+(fee-s.life.camp.budget):(here?'再去一次':'出发')+' · '+fee+' 经费';
 return popup(sceneBanner(j*4,city+' · '+title,(here?'已到访 '+here+' 次':'待启程')+'　/　'+lake+'钓点')+
  (here?rowBox(souvenirIcon(j),a.souvenir[j]?name:'纪念品 · '+name,a.souvenir[j]?story:'每天可免费尝一道当地菜。行程结束后带回纪念品。',btn('去钓鱼','place',6+j,'mint')):'')+
  (!busy?sub('出差计划',length+' 天 · '+(ownsGift(s,3)?'自驾':'高铁'))+
   '<div class="picks">'+planTitle.map((p,i)=>chip(p,'tourPlan',i,a.mode===i)).join('')+'</div>'+
   note(['报告结束，科研 +28，引用 +18。','走访结束，课题经费 +40，导师好感 +6。','考察结束，带回 12 份鱼饵，精力回满。'][a.mode]+' 全体在读新生学分 +4。'):tripCard(s))+
  (!ready&&!busy?rowBox('i8','经费余额 '+money(s.life.camp.budget)+' 点','博士起通过正常下班和组会获取，学术江湖篇会收到邀请。',btn('课题组','program')):'')+
  sub('四个取景点','可收入相册与设为壁纸')+
  (here?shotTiles(s,shots.map((_,i)=>4*j+i)):note(shots.join('　·　')+'<br>第一次到访后永久开放。'))+
  sub('当地风味',here?'离开后也能补尝':'行程中每天送一道')+grid(food.map((_,i)=>treat(s,3*j+i)))+
  sub('新钓场 · '+lake,'5 种鱼获')+
  '<div class="shoal">'+LAKES[6+j][2].map(n=>'<button data-act="fishLog" data-n="'+n+'">'+art(fishIcon(n))+'<small>'+(s.catches[n]?FISH[n]:typeOf[n]===3?'鱼王':'未发现')+'</small></button>').join('')+'</div>',
   footBack('返回')+btn(call,'startTour',j,'yellow',!ready),city+' · 学术出差')
}
function albumField(s){
 const a=s.field.abroad;
 let groups='';
 TOURS.forEach(([city,,,,,shots],j)=>{
  if(a.visits[j])groups+=sub(city,countMarked(a.shots.slice(4*j,4*j+4))+' / 4')+shotTiles(s,shots.map((_,i)=>4*j+i))
 });
 const home=COLLECT_HOME.flatMap((_,j)=>sceneUnlocked(s,j+32)?[32+j]:[]);
 return popup(headerTip('u12','摄影集　'+photoCount(s)+' / 50','校园 12 张、出差 32 张、生活 6 张。新照片可作为壁纸，或保存为明信片。',a.wall>=0?btn('清除壁纸','photoWall',-1):'')+
  rowBox('p10','校园相册　'+countMarked(s.extra.photo.taken)+' / 12','到校园摄影里拍照，还能解锁校园委托。',btn('相册','atlas'))+
  rowBox('i6','家里的六个机位','购入生活馆的房产或设备，解锁家园拍照。',btn('生活馆','boutique'))+
  (home.length?shotTiles(s,home):'')+
  (groups||sceneBanner(28,'第一站想去哪里？','到访后在这里取景'))+
  (cityCount(s)<8?note('还没有去过的城市　'+TOURS.flatMap(([city],i)=>a.visits[i]?[]:[city]).join('、')):''),
  btn('去出差','tab',0,'mint')+footBack())
}
function lensPanel(s){
 const a=s.field.abroad,id=a.shot;
 if(!sceneUnlocked(s,id))return popup(note('先解锁这处风景吧。'),footBack());
 const done=a.shots[id]>0,ok=focusFits(id,a.focus);
 const name=fieldSceneName(id),loc=id<32?TOURS[id>>2][0]:'我的家';
 const camera='<div class="viewfinder">'+sceneView(id)+'<div class="nineGrid">'+arr(9).map((_,j)=>
   '<button class="'+(a.focus===j?ok?'sharp':'soft':'')+'" aria-label="第 '+(1+Math.floor(j/3))+' 行第 '+(j%3+1)+' 列" data-act="lens" data-n="'+j+'"><span></span></button>').join('')+'</div></div>';
 return popup(sub(name,loc+' · '+(done?'第 '+a.shots[id]+' 天':'等待拍摄'))+camera+
  duo(btn('自动对焦','autoLens'),btn('按下快门','expose','','yellow'))+
  note(ok?'合焦成功！按下快门，留下这张照片。':'点小橘所在的格子对焦，或让相机帮你找它。')+
  (done?rowBox('u12','已收入相册',a.wall===id?'这张照片已设为主桌面。':'送给朋友一张不含存档数据的明信片。',btn(a.wall===id?'撤下壁纸':'设为壁纸','photoWall',a.wall===id?-1:id,'mint')):''),
  footBack()+(done?btn('保存明信片','printShot',id,'yellow'):''),loc+' · '+name)
}
function foodField(s){
 const a=s.field.abroad,served=s.extra.diner.served;
 return popup(headerTip('q0','味觉地图　'+foodCount(s)+' / 50 道','集齐菜单与日常料理，沿着出差路线吃遍八座城市。')+
   duo(btn('外卖 '+countMarked(s.menus)+' / 12','recipes'),btn('料理 '+countMarked(s.extra.diner.found)+' / 12','collections'))+
   sub('研究所招牌菜','猫咪食堂建成后试吃')+
   ['熊猫奶黄包','小橘蛋包饭'].map((name,i)=>{
     const ready=served>=5+5*i;
     return rowBox(i?'j9':'q15',name,'食堂出餐 '+served+' / '+(5+5*i)+' 份',s.field.meals[i]?tag('已品尝','green'):!s.field.rooms[11]?btn('建食堂','unit',11):ready?btn('试吃','extraMeal',i,'mint'):btn('去出餐','taskApp',16))
   }).join('')+sub('地方特色',countMarked(a.dishes)+' / 24 道')+
   grid(TOURS.flatMap(([name,,,,,,items],i)=>a.visits[i]?items.map((n,j)=>treat(s,3*i+j)):[rowBox(tasteArt(i*3),name,items.join(' · '),btn('去看看','city',i))])),footBack())
}
function boutiquePanel(s,i){
 const f=s.field;
 let body='';
 if(i===0)body=headerTip('j12','我的心愿单　'+sum(f.keeps)+' / 13','收藏、建房与设备都计入个人资产，随时可以攒钱再买。',btn('房间','tab',1))+
  grid(OWNERSHIP.map(([name,price,lv,icon,desc],j)=>{
    const yes=f.keeps[j],available=s.level>=lv,id=COLLECT_HOME.indexOf(j);
    const where=j===0?btn('打开','playMachine'):id>=0?btn('去看看','tab',1):j===11?btn('鱼缸','fishtank'):j===10?btn('钓鱼','taskApp',2):tag('已收藏','green');
    return '<article class="shelf '+(available?'':'waiting')+'">'+art(icon)+'<div class="goods"><h4>'+name+'</h4><p>'+desc+'</p></div><div class="shelfFoot"><small>'+(yes?'已入手':money(price)+' 币')+'</small>'+(yes?where:available?btn('购买','buyGift',j,'yellow'):needTag(s,lv))+'</div></article>'
  }),'shopGrid');
 if(i===1)body=headerTip('i6','我的生活空间','点已拥有的房间拍照。可设为个人档案背景，也可将照片铺到桌面。',btn('原工位','house',-1,'',f.home<0))+
    '<div class="homeCards">'+COLLECT_HOME.map((id,j)=>{
       const yes=f.keeps[id],using=f.home===j;
       return '<section class="homeCard '+(yes?'':'locked')+'">'+sceneView(j+32)+'<div><b>'+HOLIDAY_NAMES[j]+'</b>'+
        (yes?duo(btn(using?'使用中':'入住','house',j,'mint',using),btn('拍照','photoStop',j+32)):btn(OWNERSHIP[id][0],'tab',0))+'</div></section>'
    }).join('')+'</div>'+
    (f.keeps[5]?sub('私人鱼塘',f.pond>=0?LAKES[f.pond][0]:'未指定')+note('选一个已经到访的水域作为庭院鱼塘。去这里钓鱼时，鱼王概率增加 1 个百分点，闪光概率增加 0.6 个百分点。')+
      '<div class="waterPicks">'+LAKES.map(([name],j)=>lakeAllowed(s,j)?chip(name,'privatePond',j,j===f.pond):'').join('')+'</div>'+
      (f.pond>=0?btn('去庭院钓鱼','place',f.pond,'yellow'):''):'');
 if(i===2)body=headerTip(catIcon(f.companion),'猫咪伙伴　'+petsTotal(s)+' / 12',s.own.pet?'伙伴共享猫窝、口粮与亲密度，换猫不会打断旅行。':'先在桌面电子宠物里领养三花猫。',btn(s.own.pet?'去陪玩':'去领养','taskApp',8,'mint'))+
   grid(PETS.map((name,j)=>{
     const yes=f.cats[j],active=s.own.pet&&f.companion===j;
     return rowBox(catIcon(j),name,yes?'已入住':j===0?'购买小猫窝':money(catPrice(s,j))+' 币',active?tag('陪伴中','green'):!s.own.pet?tag('需猫窝'):btn(yes?'陪伴':'领养','petChoose',j,yes?'mint':'yellow'),active?'earned':'')
   }))+note('猫咪活动室每升一级，领养费用减免 10%。已购伙伴会计入总资产。');
 if(i===3)body=headerTip(profileIcon(s),'橘子的衣柜','定制头像购买后直接穿戴，随时可以换回原有装扮。',btn('装扮','badges'))+
   grid(CUSTOM_LOOK.map((name,j)=>rowBox('u'+(j+12),name,f.outfits[j]?'已收入衣柜':money(lookCost(j))+' 币',s.life.look===j+6?tag('穿戴中','green'):btn(f.outfits[j]?'换上':'购买','suit',j,'yellow'))))+
   sub('经典衣橱')+grid(OUTFITS.slice(0,6).map(([name,j,hint])=>rowBox(lookIcon(j),name,hint,s.life.look===j?tag('穿戴中','green'):canWear(s,'setLook',j)?btn('换上','setLook',j):tag('未解锁'))));
 return popup(body,coin(s.cash)+footBack())
}
function puzzleScreen(s){
 const u=s.field.puzzle,l=u.level,win=boxed(l,u.pos);
 const piece=(c,j)=>{
   const box=u.pos.slice(1).includes(j);
   return '<i class="squareBox '+(c==='#'?'stone':c==='.'?'targetBox':'')+'">'+(u.pos[0]===j?art('u1'):box?'<b class="'+(c==='.'?'placed':'')+'"></b>':c==='.'?'★':'')+'</i>'
 };
 return '<section class="program catBoxes"><div class="boxHalf"><div class="boxTop"><b>推箱猫　'+(l+1)+' / '+CRATES.length+'</b><small>'+u.steps+' 步</small></div><div class="boxBoard">'+Array.from(CRATES[l],piece).join('')+'</div></div><div class="boxPlay">'+
  (win?'<b>全部归位！</b>'+btn(l===7?'再来一轮':'下一关','boxNext','','yellow'):('<b>把木箱推到星星上</b><div class="arrowPad">'+['↑','→','↓','←'].map((q,j)=>btn(q,'boxMove',j,u.clue===j?'yellow':'',false,'aria-label="'+['上','右','下','左'][j]+'"')).join('')+'</div>'+duo(btn('撤回','boxUndo','','',!u.history.length),btn('提示','boxHelp'))))+
   duo(btn('重置','boxReset'),btn('跑酷','pocket','','mint'))+'</div></section>'
}


function diaryPanel(s,i){
 const f=s.field,d=f.book,c=f.classroom;
 let body='';
 if(i===0){
   const ids=DIARY.map((_,j)=>j).sort((x,y)=>(d.days[y]||0)-(d.days[x]||0)||y-x);
   body='<div class="bookHero">'+sceneView(f.watched?39:38)+'<div><small>'+cleanText(instituteName(s))+'　·　生涯纪念册</small><h3>橘子的第 '+s.day+' 天</h3><p>'+getRole(s)+'　·　'+TAGS[s.life.title]+'</p></div>'+art(f.keeps[9]?'j11':profileIcon(s))+'</div>'+
     cuts([['摸鱼小时',money(s.stats.slack/HOUR)],['文章',s.papers],['毕业生',graduateCount(s)],['成就',sum(s.badges)]])+
     rowBox('p0','未读往事　'+waitingTales(s)+' 封','每个选择都留在信里，内容随生涯解锁。',btn('拆信','tab',1,'mint'))+
     sub('那些第一次',countMarked(d.days)+' / '+DIARY.length)+
     '<div class="timeStream">'+ids.map(j=>{
       const [name,text,icon]=DIARY[j],yes=d.days[j];
       return '<article class="'+(yes?'recalled':'awaiting')+'"><small>'+(yes?d.before[j]?'旧档已达成':'第 '+yes+' 天':'待记录')+'</small>'+art(icon)+'<section><b>'+name+'</b>'+(yes?'<p>'+text+'</p>':'')+'</section></article>'
     }).join('')+'</div>'
 }
 if(i===1){
  const score=j=>!f.tales[j]?2:f.decisions[j]<0?0:1;
  body=headerTip('p0','新往事　'+attended(s)+' / 32','回信不会影响主线与其他收藏。选择后可以重读。',tag(waitingTales(s)+' 未读','sun'))+
    grid(TALES.map((_,j)=>j).sort((x,y)=>score(x)-score(y)||f.tales[y]-f.tales[x]).map(j=>{
      const [title,hint]=TALES[j],open=f.tales[j],read=f.decisions[j]>=0;
      return rowBox('p'+(j%12),open?title:'未拆封 · '+two(j+1),open?'第 '+open+' 天 · '+(read?'已回信':'有你的信'):hint,open?btn(read?'重读':'拆开','readTale',j,read?'':'yellow'):tag('未到达'))
    }))
 }
 if(i===2)body=headerTip('j11','学术荣誉　'+honorTotal(s)+' / 8','团队、论文与教学成果会陈列在这里。',btn('看成就','ach'))+
  grid(HONOURS.map(([name,rule],j)=>'<section class="honorPlaque '+(f.prize[j]?'earned':'')+'">'+art('n'+(8+j))+'<div><b>'+name+'</b><small>'+rule+'</small><small>'+(f.prize[j]?'第 '+f.prize[j]+' 天授予':'待达成')+'</small></div></section>'))+
  sub('致谢墙',tiny(sum(f.endowment))+' 币已资助')+FUND_ROUTES.map(([name,,icon],k)=>rowBox(icon,name,money(f.endowment[k])+' 币',btn('基金','affairs'))).join('');
 if(i===3)body=headerTip('i9','全收集手册','每一项都可以通关后继续收集。最后一枚成就在其他 199 枚集齐后获得。')+
  [['成就',sum(s.badges),200,'ach'],['鱼种',kindsTotal(s),100,'fishdex'],['闪光鱼',shinyTotal(s),100,'fishdex'],['鱼王',allRoyals(s),14,'ponds'],['美食',foodCount(s),50,'foodMap'],['照片',photoCount(s),50,'roadAlbum'],['旅行纪念品',souvenirTotal(s),8,'souvenirs'],['房间升级',sum(f.rooms),36,'floors'],['生活珍藏',sum(f.keeps),13,'boutique'],['猫咪伙伴',petsTotal(s),12,'cats'],['衣橱',OUTFITS.filter((_,n)=>canWear(s,'setLook',n)).length,10,'closet'],['称号',TAGS.filter((_,n)=>canWear(s,'setTitle',n)).length,50,'titles'],['新生特长',countMarked(c.types),7,'admissions'],['校友去向',careerCount(s),6,'alumni'],['新往事',attended(s),32,'letters2'],['学术荣誉',honorTotal(s),8,'honours'],['校园明信片',countMarked(s.extra.mail.days),12,'mail']].map(([name,v,max,k])=>
    '<button class="albumGauge" data-act="'+k+'"><strong>'+name+'</strong>'+track(v,max,v===max?'sunny':'')+'<span>'+v+' / '+max+' ›</span></button>').join('');
 return popup(body,(s.extra.show.complete?btn('毕业合影','printGrad','','mint'):btn('生涯卡','printBook','','mint'))+footBack())
}
function talePanel(s,id){
 const f=s.field,x=f.decisions[id],r=TALES[id];
 if(!f.tales[id])return popup(note('这封信还没到。'),footBack());
 return popup('<article class="storyPaper"><small>第 '+f.tales[id]+' 天　·　'+r[1]+'</small><h3>'+r[0]+'</h3><p>'+r[2]+'</p>'+
   (x>=0?'<strong>我选择了「'+r[x+3]+'」</strong><p>'+r[5+x]+'</p>':'')+'</article>'+
  (x===-1?'<div class="choicesList">'+[0,1].map(k=>btn('<b>'+r[3+k]+'</b><small>'+(k?'鱼饵 ×4':'精力 +15 · 好感 +1')+'</small>','replyTale',id*2+k)).join('')+'</div>':note('这段回忆已夹进纪念册。')),
   footBack('回信箱')+(x>=0&&waitingTales(s)?btn('下一封','nextTale','','mint'):''),'往事　'+two(id+1))
}
function commencement(s,step){
 const f=s.field,day=f.book.days[26]||s.day;
 if(step===1)return popup(sceneBanner(38,'导师来了！','熟悉的脚步声又响了起来……')+
    rowBox('t1','“这个界面，我好像在哪里见过？”','你下意识去摸空格键。桌面上，浮漂动了两下。')+
    note('按空格切回论文，或点击下方按钮。没有查岗惩罚。'),btn('请老师坐下','sitDown')+btn('切回论文','lastSwap','','yellow'),'最后一次查岗');
 if(step>=2)return popup(sceneBanner(39,'薪火相传','第 '+day+' 天　·　毕业不散场')+
   rowBox('t3',step===2?'“都当院士了，还怕我查岗啊？”':'“好啊，这个位置我熟。”','“那个……你那个钓鱼游戏，发我一份。”')+
   note('老师把椅子拉到你旁边，笨拙地抛出第一竿。窗外下课铃响了，这一次，没人急着切屏。','notice')+
   cuts([['毕业生',graduateCount(s)],['到访城市',cityCount(s)],['论文',s.papers],['总资产',tiny(wealth(s))]])+
   note('已解锁「薪火相传」。明天起照常经营、招新和旅行。'),
   btn('保存合照','printGrad','','mint')+btn('继续经营','afterFinale','','yellow'),'摸鱼研究所');
 return popup(sceneBanner([38,36,28][(f.fair[2]||1)-1],'毕业不散场',cleanText(instituteName(s))+'　·　开放日')+
   note('结束铃声响过，学生们合力搬走了最后一块展板。你从口袋里摸出一张旧门禁卡，照片上还是那个第一次走进实验室的自己。','notice')+
   cuts([['开放项目','8 / 8'],['毕业生',graduateCount(s)],['累计论文',s.papers],['亮灯房间',roomCount(s)]])+
   rowBox('t2','门外有人敲了两下。','“你们还没下班啊？”','')+
   note(fairChoices.map((row,i)=>row[f.fair[i]||1]).join('　·　')),
   btn('老师来了','lastCheck','','yellow')+btn('保存合照','printGrad')+btn('继续经营','afterFinale'),'摸鱼研究所')
}
let printable='',printedName='';
function printPanel(){
 return popup('<div class="poster"><img id="keepsakeCard" alt="'+cleanText(printedName)+'" src="'+printable+'"></div>'+note('可长按图片或保存 PNG。图上仅有游戏内昵称、研究所名称与展示数据。'),footBack()+btn('保存图片','saveSheet','','mint'),printedName)
}
function savePrint(){
 if(!printable)return;
 const link=document.createElement('a');link.href=printable;link.download='摸鱼研究所-'+printedName+'.png';
 document.body.append(link);link.click();link.remove()
}
function cropScene(g,id,x,y,w,h){
 const src=pics[sheetName(id)],cw=src.naturalWidth/2,ch=src.naturalHeight/2;
 g.drawImage(src,id%2*cw+3,Math.floor(id/2)%2*ch+3,cw-6,ch-6,x,y,w,h)
}
function cardSprite(g,src,idx,x,y,size){
 const image=pics[src],w=image.naturalWidth/4,h=image.naturalHeight/4;
 g.drawImage(image,w*(idx%4),h*Math.floor(idx/4),w,h,x,y,size,size)
}
async function composePrint(s,k,id){
 const f=s.field,grad=k==='printGrad',shot=k==='printShot';
 if(grad&&!s.extra.show.complete||shot&&!f.abroad.shots[id])return;
 const stage=shot?id:grad?[38,36,28][(f.fair[2]||1)-1]:f.home>=0?32+f.home:38;
 const keys=grad?['talent','profiles','friends2']:shot?[]:['profiles','friends2'];
 const owner=openPage;
 try{
   if(!pics[sheetName(stage)])showToast('正在冲洗照片…');
   await needSheets(sheetName(stage),...keys);
   if(game!==s||owner!==openPage)return;
   const card=surface(1080,1230),g=card.getContext('2d');
   const deep=['#1b335c','#174f44','#723832','#533377'][f.decor],light=['#88d9fd','#92e4be','#ffc170','#dcb8ff'][f.decor];
   const text=(words,x,y,px,bg=deep,width=920,align='left')=>{
     g.fillStyle=bg;g.textAlign=align;g.font='bold '+px+'px "Microsoft YaHei","PingFang SC",sans-serif';g.fillText(words,x,y,width)
   };
   g.imageSmoothingEnabled=false;
   g.fillStyle=deep;g.fillRect(0,0,1080,1230);g.fillStyle='#fff6dc';g.fillRect(16,16,1048,1198);
   for(let j=0;j<20;j++){g.fillStyle=j%2?light:'#ff8869';g.fillRect(41+j*50,40,32,13);g.fillRect(41+j*50,1180,32,13)}
   const day=shot?f.abroad.shots[id]:grad?f.book.days[26]||s.day:s.day;
   text(instituteName(s),55,119,41,deep,647);text('第 '+day+' 天',1024,117,31,deep,295,'right');
   g.fillStyle=deep;g.fillRect(44,154,992,666);
   cropScene(g,stage,54,164,972,646);
   if(grad){
     const crowd=f.fair[1]||1;
     g.fillStyle='#10264361';g.fillRect(54,705,972,105);
     g.drawImage(sprites.prof3,385,440,308,308);
     for(let t=0;t<6;t++){
       const j=[0,1,2,4,5,6][t],old=crowd===1&&t<4;
       const face=old?6+t:crowd===3?t:8+t;
       cardSprite(g,old?'profiles':'talent',face,60+j*137,586+(j%2)*24,144)
     }
     const icon=lookIcon(s.life.look);cardSprite(g,icon[0]==='u'?'friends2':'profiles',Number(icon.slice(1)),455,620,170)
   }
   if(shot){
     const city=id<32?TOURS[id>>2][0]:'我的生活';
     text(city+'   /   '+fieldSceneName(id),56,920,58,deep,948);
     text('旅行纪念　　'+two(id+1)+' / 38',60,990,30,'#48769a');
     g.font='bold 32px "Microsoft YaHei","PingFang SC",sans-serif';g.fillStyle=deep;
     wrapLine(g,id<32?TOURS[id>>2][7]:'忙碌过后，留一点时间给自己的小日子。',60,1078,948,52,2)
   }else{
     text(grad?'毕业不散场':'橘子的生涯手记',56,926,65,deep,810);
     text(grad?fairChoices.map((r,i)=>r[f.fair[i]||1]).join('  ·  '):getRole(s)+'  ·  '+TAGS[s.life.title],58,990,35,deep,945);
     const rows=[['摸鱼小时',money(s.stats.slack/HOUR)],['发表论文',money(s.papers)],['毕业生',money(graduateCount(s))],['足迹',cityCount(s)+' 城']];
     rows.forEach(([name,val],i)=>{const x=169+i*247;text(val,x,1080,43,deep,220,'center');text(name,x,1130,28,deep,200,'center')})
   }
   printedName=grad?'开放日合照':shot?fieldSceneName(id)+'明信片':'生涯纪念卡';printable=card.toDataURL('image/png');showPanel('printing')
 }catch{showToast('图片暂时没有加载成功，请联网后重试或使用单文件版。','warn')}
}


const deskDestinations={
 headOffice:['institute'],floors:['institute',1],affairs:['institute',2],fair:['institute',3],identity:['identity'],
 cohort:['cohort'],admissions:['cohort',1],alumni:['cohort',2],travel:['travel'],roadAlbum:['travel',1],
 foodMap:['travel',2],souvenirs:['travel',3],boutique:['boutique'],houses:['boutique',1],cats:['boutique',2],
 closet:['boutique',3],diary:['diary'],letters2:['diary',1],honours:['diary',2],indexBook:['diary',3],titles:['wardrobe',1]
};
const fieldActions=new Set(['toggleSea','roomBuild','roomTicket','upgradeLab','buyGift','house','symbol','colour','delegate','arrange','fairVisit','privatePond','extraMeal',
 'startTour','tourPlan','taste','photoWall','lens','autoLens','expose','enroll','refreshClass','degree','classStyle','guideStudent','writeBack',
 'petChoose','suit','replyTale','rename','pocket','boxMove','boxNext','boxUndo','boxReset','boxHelp']);
function afterFieldAction(s,k){
 if(['enroll','roomBuild','roomTicket','guideStudent','startTour'].includes(k))inspectChapters(s);
 checkTales(s);writeDiary(s);actualSave('change');
 if(!['boxMove','lens'].includes(k))sound.fx('click');
 if(openPage)paintPanel();else openAppView()
}
function directorDispatch(k,n){
 const s=game;if(!s)return false;
 const f=s.field,a=f.abroad;
 if(k==='readMail'&&s.extra.mail.days[n]){
   if(pics['campus'+(1+Math.floor(n/4))]&&pics.campIcons){showPanel('mailcard',n);return true}
   const owner=openPage;
   needSheets('campus'+(1+Math.floor(n/4)),'campIcons').then(()=>{
     if(s===game&&owner===openPage)showPanel('mailcard',n)
   }).catch(()=>showToast('图片暂时加载失败，稍后再试。','warn'));
   return true
 }
 if(k==='saveSheet'){savePrint();return true}
 if(['printShot','printGrad','printBook'].includes(k)){composePrint(s,k,n);return true}
 if(k==='lastCheck'){if(openPage==='finale'&&s.extra.show.complete){pageTab=1;paintPanel(false);sound.fx('warn')}return true}
 if(['lastSwap','sitDown'].includes(k)){
    if(openPage!=='finale'||pageTab!==1||!s.extra.show.complete)return true;
    pageTab=k==='lastSwap'?2:3;f.watched=true;writeDiary(s);checkTales(s);
    // Only the epilogue achievements can pay during the credits.
    for(const id of [192,198,199]){
       if(!s.badges[id]&&ACH[id][2](s)){
         const value=awardPay(s,id);s.badges[id]=1;inc(s,value);
         if(s.life.pinned===id)s.life.pinned=-1;
         if(s.summary){
           s.summary.earned+=value;s.summary.prize=(s.summary.prize||0)+value;s.summary.fresh.push(id);
           s.summary.wealth=wealth(s);s.week.income+=value;
           if(s.history[0]?.[0]===s.day)s.history[0][2]+=value
         }
       }
    }
    sound.fx('win');actualSave('change');paintPanel(false);return true
 }
 if(s.summary||s.story)return false;
 if(Object.hasOwn(deskDestinations,k)){checkTales(s);writeDiary(s);showPanel(...deskDestinations[k]);return true}
 if(['unit','city','visitDesk','readTale'].includes(k)){
   if(k==='unit'&&!FACILITIES[n]||k==='city'&&!TOURS[n]||k==='visitDesk'&&!f.classroom.pupils[n]||k==='readTale'&&!f.tales[n])return true;
   showPanel(k,n);return true
 }
 if(k==='photoStop'){
   if(sceneUnlocked(s,n)){
     a.shot=n;a.focus=a.shots[n]?fieldTarget(n):4;
     actualSave();showPanel('lensView')
   }
   return true
 }
 if(k==='nextTale'){
    const id=f.tales.findIndex((day,j)=>day&&f.decisions[j]===-1);
    if(id>=0){pageTab=id;paintPanel(false)}return true
 }
 if(k==='playMachine'){
   if(f.keeps[0]){f.puzzle.on=true;s.run.running=false;if(s.d.app===3){actualSave();endPanel()}else doSwitch(3)}
   else doSwitch(3);
   return true
 }
 if(k==='fund'&&FUND_ROUTES[n]&&s.final){
   confirmOp({name:'资助'+FUND_ROUTES[n][0]+'？',words:'从个人资产中捐出 '+money(FUND_ROUTES[n][3])+' 枚摸鱼币。',detail:f.endowment[n]?'你已解锁永久效果，本次资助只增加致谢墙记录。':FUND_ROUTES[n][1],yes:'确认资助'},()=>{
     closePanel();if(sponsor(s,n))afterFieldAction(s,k)
   });
   return true
 }
 if(!fieldActions.has(k))return false;
 if(k==='rename'){
   let name=($('#nameField')?.value||'').trim();
   if(!name||!safeInstituteName(name)){showToast('请输入 1～10 个字，可用汉字、字母、数字和间隔号。','warn');return true}
   f.name=name;showToast('门牌换好啦！','reward')
 }else{
   if((k.startsWith('box')||k==='pocket')&&(s.d.app!==3||openPage))return true;
   if(!campusOps(s,k,n)&&!cohortAction(s,k,n)&&!tourAction(s,k,n)&&!mementoAction(s,k,n)&&!pocketMove(s,k,n))return true
 }
 afterFieldAction(s,k);
 return true
}


/* A desk belongs to one save. Only a newly created slot opts into the
   opening story. Practice runs never bind the temporary player to a slot. */
const FIRST_ICONS=[2,4,3,0,1,9];
const DESK_GROUPS=[
 ['常用','a11',[]],
 ['科研','a0',[0,1,18,19,22,26]],
 ['娱乐','a3',[2,3,4,13,14,15,25]],
 ['生活','a8',[9,8,12,16,17,6,10,11]],
 ['社交','a5',[5,21,20,27]],
 ['理财','a7',[7,23,24]]
];
const SHORTCUTS=[
 ['投稿信箱','a0','journalDesk','选择期刊、附上数据样本，查看审稿进展。'],
 ['我的课题','a1','research','换课题，看看距离发表下一篇论文还有多远。'],
 ['技能树','h15','perks','用技能点学习新能力，可以免费重置。'],
 ['同门私信','h1','friends','给同门回信，增进感情。'],
 ['课题组','g14','program','安排组会、助理与学生分工。'],
 ['购置资产','g12','assets','置办房产和设备，增加固定收入。'],
 ['我的资产','a12','netWorth','查看资产明细、持仓和每日固定收入。'],
 ['推箱猫','j12','playMachine','把所有箱子推到目标点。购买游戏掌机后解锁。'],
 ['学术出差','o15','travel','查看八城路线和当地钓场，博士生起可出发。'],
 ['成就簿','a11','ach','查看收藏目标，追踪一项成就。']
];
const deskName=i=>i<18?APPS[i]:SHORTCUTS[i-18][0];
const deskArt=i=>i<18?appArt(i):SHORTCUTS[i-18][1];
const deskHelp=i=>i<18?APP_GUIDES[i]:SHORTCUTS[i-18][3];
const canLaunch=(s,i)=>i!==25||!!s.field.keeps[0];
const freshStation=(s,novice=false)=>({
 v:1,intro:novice?1:0,novice,tab:!novice&&s.screen?3:0,day:s.day,visit:0,mentor:0,
 pins:[...FIRST_ICONS],order:DESK_GROUPS.flatMap(x=>x[2]),recent:[],known:s.seen.flatMap((v,i)=>v?[i]:[]),
 log:[],unread:0,dismissed:0,advice:true,compact:false
});
let rehearsal=null,coachTarget='',activeTip='',cachedBoards='',hudCounters=null;
function stationOf(s){
 const p=s.station||(s.station=freshStation(s));
 if(p.day!==s.day){
   p.day=s.day;p.log=[];p.unread=0;p.intro=0;
   if(s===game)clearAlerts();
 }
 return p
}
function mountStation(s){
 const p=stationOf(s);
 cachedBoards='';hudCounters=null;activeTip='';coachTarget='';
 clearAlerts();endIntro();clearGesture();
 if(p.intro&&!lessonValid(s))p.intro=0;
 if(p.intro>=5)p.tab=0;
 if(p.intro===5&&!p.pins.includes(2))p.pins=[...FIRST_ICONS]
}
function rememberProgram(s,n){
 if(n<0||n>27)return;
 const p=stationOf(s);
 if(!p.known.includes(n))p.known.push(n);
 p.recent=[n,...p.recent.filter(k=>k!==n)].slice(0,6)
}
function stationSession(s,fresh=false){
 s.station=freshStation(s,fresh);return s
}
function openShortcut(s,id){
 if(!canLaunch(s,id)){showPanel('boutique');return}
 if(id<18){
   if(id===3)s.field.puzzle.on=false;
   doSwitch(id);return
 }
 rememberProgram(s,id);
 if(id===25){s.field.puzzle.on=true;s.run.running=false;doSwitch(3);return}
 const k=SHORTCUTS[id-18][2];
 if(k==='netWorth')showPanel('career',4);
 else dispatchAction(k,'');
 actualSave()
}
function courseName(s){
 const up=ROLES[s.level+1];
 return up?'晋升'+up[0]:s.final?chapterName(s):'达成三线目标'
}
function boardInfo(s){
 const up=ROLES[s.level+1],p=s.extra.show.points;
 if(up)return [courseName(s),[['声望',s.xp,up[1]],['论文',s.papers,up[2]]]];
 if(!s.final)return ['三线成长',[['目标',goals(s).filter(Boolean).length,3],['声望',s.xp,32000]]];
 const phase=phaseNow(s),ch=CHAPTERS[phase];
 return ch?[ch[0],[['进度',p-ch[1],ch[2]-ch[1]],['事项',unlockedCount(s,phase),3]]]:
   ['自由经营',[['成就',sum(s.badges),200],['鱼种',kindsTotal(s),100]]]
}
function updateBoards(s){
 const d=s.d,p=stationOf(s),ready=canLeave(d);
 const info=boardInfo(s),key=JSON.stringify([s.day,s.level,ready,d.tasks,d.completed,info,p.unread]);
 if(cachedBoards!==key){
  cachedBoards=key;
  setText('#shiftGoal',ready?'到点啦，去领工资':leaveAt(d)+' 可下班');
  setText('#taskBonus','可选任务　'+taskN(d)+' / 3');
  setText('.slipLink','每项 +'+payPerQuest(s)+' 币　›');
  html('#questList',d.tasks.map(id=>{
    const done=taskDone(d,id);
    return '<span class="'+(done?'done':'')+'"><i>'+(done?'✓':'')+'</i>'+TASKS[id][0]+'</span>'
  }).join(''));
  setText('#briefPlan',ready?'下班':'计划');
  const [title,stats]=info;
  html('#upCard','<strong>'+title+' <small>›</small></strong>'+stats.map(([t,a,b])=>
    '<span>'+t+' <b>'+tiny(Math.floor(a))+' / '+tiny(b)+'</b></span>'+track(a,b)).join(''));
  const dot=$('#unread');dot.hidden=p.unread===0;setText(dot,p.unread>9?'9+':p.unread);
  $('#inboxKey').ariaLabel=p.unread?'消息记录，'+p.unread+' 条未读':'消息记录';
 }
 $('#shiftFill').style.transform='scaleX('+Math.min(1,d.t/shift(d).min)+')';
 $('#shiftFill').parentElement.classList.toggle('ready',ready);
 const face=profileIcon(s),role=getRole(s);
 if($('#badgeCard').dataset.person!==face+role){
    $('#badgeCard').dataset.person=face+role;
    html('#badgeCard',art(face)+'<span><b>'+role+'</b><small>我的校园 ›</small></span>')
 }
 $('#badgeCard').classList.toggle('mailWaiting',s.life.journal.queue.some(m=>m.state));
 const current=[s.cash,Math.floor(s.energy)];
 if(hudCounters&&!openPage&&d.phase==='safe'&&!p.intro&&!reducedMotion()){
   for(let i=0;i<2;i++)if(hudCounters[i]<current[i]){
      const el=$(i?'#energyValue':'#coins');
      if(el.animate)el.animate([{transform:'scale(1)'},{transform:'scale(1.13)',color:'#faffb3'},{transform:'scale(1)'}],{duration:290})
   }
 }
 hudCounters=current
}
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function shortHint(s,pinned){
 const d=s.d,p=stationOf(s),atDesk=d.app===DESK;
 if(d.phase==='check')return '';
 if(d.phase==='warn')return !liveApp(s)?'已经安全 · 等绿灯':s.mode===1?'悠闲模式会帮你切换':'点「切论文」或按空格';
 if(!d.started)return leaveAt(d)+' 可下班 · '+clockAt(shift(d).end,d)+' 关门';
 if(canLeave(d))return (fullSlack(d)?'已达 SSS · ':'')+'可下班 · '+clockAt(shift(d).end,d)+' 关门';
 if((d.app===0||d.app===1)&&s.energy<25)return '精力低 · 点这里休息';
 if(d.noticeText&&d.bonusTime>d.t)return d.noticeText;
 if(d.trip>d.t)return '剩余 '+Math.ceil((d.trip-d.t)*4)+' 分钟';
 if((d.app===0||d.app===1)&&d.workChain>=2*HOUR)return '已经工作 '+timeText(d.workChain)+' · 去休息';
 if(d.app===0&&s.day<=3)return '点「继续摸鱼」回到刚才的游戏';
 if(d.app===1&&d.job>0)return '数据会在后台继续跑';
 if(d.jobReady)return '数据已就绪 · 去归档';
 if(d.shift===2)return '旧档过渡 · 明天换新班表';
 if(s.day===1&&d.vCount===0&&!atDesk)return '黄灯切论文，绿灯再回来';
 if(pinned&&!atDesk)return pinned;
 return leaveAt(d)+' 可下班 · '+(atDesk?'星标是可选任务':'摸鱼占比 '+percentSlacking(d)+'%')
}
function pocketPanel(s){
 return popup('<div class="pocketGrid">'+[
 ['a12','商店','shop'],['a11','成果','ach'],['a13','我的工位','room'],['h10','我的校园','life'],
 ['h12','生涯路线','road'],['h1','生存手册','guide'],['a5','消息记录','inbox'],['a15','存档管理','slots']
 ].map(([artId,label,action])=>btn(art(artId)+label,action)).join('')+'</div>',resumePanel())
}
function openTodayHint(s){
 const d=s.d;
 if(d.phase==='warn'){if(liveApp(s))togglePaper();return}
 if(canLeave(d)||!d.started)showPanel('goals');
 else if((d.app===0||d.app===1)&&(s.energy<25||d.workChain>=2*HOUR))showPanel('goals',1);
 else if(d.jobReady)doSwitch(1);else showPanel('goals')
}
function stationAction(k,n,b){
 if(welcomeAction(k,n))return true;
 if(!game)return false;
 if(desktopAction(k,n,b)||guideAction(k,n)||bulletinAction(k,n))return true;
 if(k==='todayHint'){openTodayHint(game);return true}
 if(k==='moreDesk'){showPanel('quick');return true}
 return false
}

/* Desktop pages share a stable numeric catalog. Changing order never changes
   the game ids used by the task list, old saves or keyboard shortcuts. */
const catalogPage=(s,i)=>{
 const p=stationOf(s);
 return (i===0?p.pins:p.order.filter(n=>DESK_GROUPS[i][2].includes(n))).filter(n=>canLaunch(s,n))
};
const isNewIcon=(s,n)=>!s.station.known.includes(n)&&
  ((n===25&&s.field.keeps[0])||(n===26&&s.level>=3)||(n===22&&s.own.lab)||(n===8&&s.own.pet));
function deskTaskSet(s){
 const ids=s.d.tasks.filter(id=>!taskDone(s.d,id)).map(id=>HOT[id]);
 return new Set(ids.filter(n=>n>=0))
}
function badgeSymbol(s,n,tasks){
 return isNewIcon(s,n)?'<i class="freshApp">NEW</i>':tasks.has(n)?'<i class="dailyStar" aria-label="可选任务">★</i>':''
}
function deskWallpaper(s){
 return s.field.abroad.wall>=0?sceneView(s.field.abroad.wall,'photoDesk'):s.life.theme?lifeWallpaper(s):s.wall>=7?scenicWall(s.wall-7):s.wall>=3?'<div class="campus term'+(s.wall-3)+'"></div>':''
}
function desktopView(s){
 const p=stationOf(s),x=p.tab,list=catalogPage(s,x),tasks=deskTaskSet(s);
 const tabs=DESK_GROUPS.map(([name,ico],i)=>{
    const has=catalogPage(s,i).some(j=>tasks.has(j)||isNewIcon(s,j));
    return '<button data-act="catalog" data-n="'+i+'" aria-pressed="'+(i===x)+'" class="'+(i===x?'chosen':has?'marked':'')+'">'+
      (i===0?'<b>★</b>':'')+name+'</button>'
 }).join('');
 const launch=list.map(n=>'<button class="launcher" data-appid="'+n+'" data-act="'+(n<18?'app':'shortcut')+'" data-n="'+n+
    '" aria-label="'+deskName(n)+(tasks.has(n)?'，今日可选任务':'')+'" title="'+deskName(n)+' · '+deskHelp(n)+'">'+
    '<i class="iconPlate">'+art(deskArt(n))+badgeSymbol(s,n,tasks)+'</i><span>'+deskName(n)+'</span></button>').join('');
 const recent=p.recent.filter(n=>!list.includes(n)&&canLaunch(s,n)).slice(0,3);
 return '<section class="wall osWall'+(p.compact?' plainIcons':'')+'">'+deskWallpaper(s)+
  '<div class="deskTabs" aria-label="桌面分类">'+tabs+'</div>'+
  '<div class="osSpace"><div class="launchers" data-size="'+list.length+'" data-cols="'+(list.length<=6?3:4)+'">'+launch+'</div></div>'+
  '<div class="deskBar"><button data-act="catalogAll" class="allKey"><i></i>全部软件</button>'+
  '<button data-act="recents">最近</button><span class="recentIcons">'+recent.map(n=>'<button data-act="shortcut" data-n="'+n+'" aria-label="'+deskName(n)+'" title="'+deskName(n)+'">'+art(deskArt(n))+'</button>').join('')+'</span>'+
  '<button data-act="deskArrange" class="arrangeKey">'+art('a13')+'桌面设置</button></div></section>'
}
function catalogButtons(s,list){
 const tasks=deskTaskSet(s);
 return '<div class="appTray">'+list.map(n=>'<button class="trayIcon" data-act="shortcut" data-appid="'+n+'" data-n="'+n+'"><i class="iconPlate">'+art(deskArt(n))+badgeSymbol(s,n,tasks)+'</i><span>'+deskName(n)+'</span></button>').join('')+'</div>'
}
function catalogPanel(s,tab){
 const p=stationOf(s);
 if(tab===1){
  const list=p.recent.filter(n=>canLaunch(s,n));
  return popup(list.length?catalogButtons(s,list):headerTip('a13','第一次来？','打开过的软件会出现在这里，最多显示六个。'),
    footBack()+btn('全部软件','allTab',0,'mint'))
 }
 return popup(DESK_GROUPS.slice(1).map(([name],i)=>'<section class="drawerRow">'+sub(name)+catalogButtons(s,catalogPage(s,i+1))+'</section>').join(''),
    footBack()+btn('整理常用','deskArrange','','mint'))
}
function moveIcon(s,id,to){
 const p=stationOf(s),list=catalogPage(s,p.tab);
 if(!list.includes(id)||!list.includes(to)||id===to)return false;
 const order=p.tab===0?p.pins:p.order;
 const next=list.slice();next.splice(list.indexOf(id),1);next.splice(list.indexOf(to),0,id);
 let j=0;
 for(let i=0;i<order.length;i++)if(list.includes(order[i]))order[i]=next[j++];
 return true
}
function pinChange(s,n){
 const p=stationOf(s),i=p.pins.indexOf(n);
 if(i===-1){
    if(p.pins.length>=8){showToast('常用有 8 个位置，先移除一个吧');return false}
    p.pins.push(n)
 }else{
    if(p.pins.length===1){showToast('至少留一个常用图标');return false}
    p.pins.splice(i,1)
 }
 return true
}

let deskGesture=null,ignoreClickUntil=0;
function clearGesture(){
 const g=deskGesture;if(!g)return;
 clearTimeout(g.timeout);g.el?.classList.remove('holding');g.target?.classList.remove('dropOver');g.ghost?.remove();
 if(g.host?.hasPointerCapture(g.id))g.host.releasePointerCapture(g.id);
 deskGesture=null
}
function iconInfo(el){
 if(el&&game&&!game.station.intro){
    const id=Number(el.dataset.appid);
    if(game.station.order.includes(id))showPanel('programInfo',id)
 }
}
function bindDesktop(){
 const wall='.osWall',who='[data-appid]';
 document.addEventListener('contextmenu',e=>{
   const el=e.target.closest(who);if(!el||!game||game.station.intro)return;
   e.preventDefault();clearGesture();iconInfo(el)
 });
 document.addEventListener('click',e=>{
   if(e.detail>0&&performance.now()<ignoreClickUntil&&e.target.closest('#deskapp,.appTray')){e.stopImmediatePropagation();e.preventDefault()}
 },true);
 document.addEventListener('pointerdown',e=>{
   if(!game||!e.isPrimary||game.station.intro||e.button!==0)return;
   const afterSwipe=e.pointerType==='touch'&&performance.now()<ignoreClickUntil;
   ignoreClickUntil=0;
   const host=e.target.closest(wall),el=e.target.closest(who);
   if(!host&&!el||host&&openPage||!host&&openPage!=='catalog')return;
   clearGesture();
   const g=deskGesture={host,el,x:e.clientX,y:e.clientY,id:e.pointerId,touch:e.pointerType==='touch',
      retap:afterSwipe&&host?e.target.closest('button'):null};
   if(el)g.timeout=setTimeout(()=>{
     if(deskGesture!==g||!el.isConnected)return;
     g.held=true;el.classList.add('holding')
   },410);
 });
 document.addEventListener('pointermove',e=>{
   const g=deskGesture;if(!g||e.pointerId!==g.id)return;
   const dx=e.clientX-g.x,dy=e.clientY-g.y;
   if(!g.ghost&&Math.hypot(dx,dy)<10)return;
   g.retap=null;
    if(!g.host){clearGesture();return}
   if(!g.host.isConnected||openPage||game.d.phase!=='safe'){clearGesture();return}
   clearTimeout(g.timeout);
   if(g.el&&(g.held||!g.touch)){
     if(!g.ghost){
       g.ghost=document.createElement('div');g.ghost.className='dragIcon';
       g.ghost.innerHTML=art(deskArt(+g.el.dataset.appid));
       document.body.append(g.ghost);g.host.setPointerCapture(g.id);
       g.el.classList.add('holding')
     }
     g.ghost.style.left=e.clientX+'px';g.ghost.style.top=e.clientY+'px';
     g.target?.classList.remove('dropOver');
     g.target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.launcher');
     if(g.target!==g.el)g.target?.classList.add('dropOver')
   }else if(Math.abs(dx)>Math.abs(dy)*1.35)g.slide=true
 });
 document.addEventListener('pointerup',e=>{
   const g=deskGesture;if(!g||e.pointerId!==g.id)return;
   const dx=e.clientX-g.x;
   clearGesture();
   if(!game||game.station.intro||!g.host&&!g.held)return;
   // A quick tap after a swipe may deliver pointerup but no click.
    // Accept it only on the original button, with no drag or extra movement.
    if(g.retap&&!g.held&&!g.ghost&&!g.slide&&g.retap.isConnected&&
       Math.hypot(dx,e.clientY-g.y)<10&&g.retap.contains(document.elementFromPoint(e.clientX,e.clientY))){
       e.preventDefault();ignoreClickUntil=performance.now()+400;g.retap.click();return
    }
    if(!g.held&&!g.ghost&&(!g.slide||Math.abs(dx)<40))return;
   e.preventDefault();ignoreClickUntil=performance.now()+400;
   if(g.ghost){
     if(!openPage&&g.target&&moveIcon(game,+g.el.dataset.appid,+g.target.dataset.appid)){openAppView();actualSave()}
   }else if(g.held)iconInfo(g.el);
   else if(g.slide&&!openPage)desktopAction('catalog',(game.station.tab+(dx<0?1:5))%6)
 });
 document.addEventListener('pointercancel',clearGesture);
 window.addEventListener('blur',clearGesture);
 document.addEventListener('keydown',e=>{
   const el=e.target.closest(who);
   if(el&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){e.preventDefault();iconInfo(el);return}
   if(!game||game.station.intro||openPage||game.d.app!==DESK||e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();desktopAction('catalog',(game.station.tab+(e.key==='ArrowRight'?1:5))%6);
     $('.deskTabs .chosen')?.focus()
   }
 })
}
function programPanel(s,n){
 const p=stationOf(s),list=catalogPage(s,p.tab),i=list.indexOf(n),pinned=p.pins.includes(n);
 return popup(headerTip(deskArt(n),deskName(n),deskHelp(n),tag(n<2?'科研':n<18||n===25?'摸鱼':'面板','green'))+
    rowBox('a11','常用桌面　'+p.pins.length+' / 8',pinned?'这个图标已固定。':'固定后可从常用页直接打开。',btn(pinned?'移出常用':'加到常用','pinIcon',n,pinned?'':'mint',!pinned&&p.pins.length>=8||pinned&&p.pins.length<=1))+
    (i<0?'':sub('调整位置',DESK_GROUPS[p.tab][0]+'　'+(i+1)+' / '+list.length)+
      duo(btn('← 前移','iconLeft',n,'',i===0),btn('后移 →','iconRight',n,'',i===list.length-1)))+
    note('长按或右键查看说明。在桌面上按住图标拖动，也可以改变顺序。'),
    footBack()+btn('打开','shortcut',n,'yellow'))
}
function arrangePanel(s){
 const p=stationOf(s);
 return popup(sub('我的常用',p.pins.length+' / 8')+note('点图标固定或移除。拖动桌面的图标，或在右键菜单中前后移动。')+
   '<div class="appTray editTray">'+[...p.pins,...p.order.filter(i=>!p.pins.includes(i)&&canLaunch(s,i))].map(n=>
     '<button data-act="pinIcon" data-n="'+n+'" class="trayIcon" aria-pressed="'+p.pins.includes(n)+'">'+art(deskArt(n))+'<span>'+deskName(n)+'</span></button>').join('')+'</div>'+
     rowBox('a13','小图标','缩小图标和标签，给壁纸多留点位置。',btn(p.compact?'已开启':'已关闭','minIcons','','',false))+
     rowBox('p0','桌面壁纸','选择解锁的校园风景或旅行照片。',btn('换壁纸','papersWall'))+
     rowBox('a0','恢复默认布局','重置排列和常用列表，保留壁纸、成就与存档。',btn('还原','resetDesk')),
     footBack('完成')+btn('回常用','homeTab','','mint'))
}
function desktopAction(k,n,b){
 const s=game,p=stationOf(s);
 switch(k){
   case 'catalog':
    if(s.d.app===DESK&&!openPage&&DESK_GROUPS[n]&&p.tab!==n){
      p.tab=n;s.screen=Number(n===3);sound.fx('on');openAppView();actualSave()
    }
    break;
   case 'shortcut':if(p.order.includes(n))openShortcut(s,n);break;
   case 'catalogAll':showPanel('catalog');break;
   case 'recents':showPanel('catalog',1);break;
   case 'allTab':pageTab=n;paintPanel(false);break;
   case 'deskArrange':showPanel('arrange');break;
   case 'pinIcon':if(pinChange(s,n)){actualSave();paintPanel()}break;
   case 'minIcons':p.compact=!p.compact;actualSave();paintPanel();break;
   case 'resetDesk':confirmOp({name:'恢复默认桌面？',words:'只重置常用列表、图标大小和排序。',yes:'还原'},()=>{
      const orig=freshStation(s);p.pins=orig.pins;p.order=orig.order;p.tab=0;p.compact=false;s.screen=0;actualSave();closePanel()
    });break;
   case 'homeTab':p.tab=0;s.screen=0;actualSave();doSwitch(DESK);break;
   case 'iconLeft':case 'iconRight':{
    const list=catalogPage(s,p.tab),j=list.indexOf(n);
    if(moveIcon(s,n,list[j+(k==='iconLeft'?-1:1)])){actualSave();paintPanel()}break
   }
   default:return false
 }
 return true
}

/* An opening told in the same rooms and portraits as the game. It runs
   on its own clock. Once the lesson starts, only the bite and the supervised
   visit advance real game time. There is no parallel source of rewards. */
const ARRIVAL=[
 ['九月 · 开学日','研一新生','h10','录取通知书上写着「研究生」。我已经想好了，先发论文，再去开学术会议。','campus1'],
 ['实验楼 · 三层','导师','t0','来了啊！靠窗的就是你的工位。别紧张，平时我不怎么过来。','lab'],
 ['五分钟后','摸鱼师姐 · 阿柚','h1','他刚刚已经来过两次了。来，先学一门不写进培养方案的必修课。','rooms'],
 ['工位交接','摸鱼师姐 · 阿柚','h1','研一下午五点就能下班。想在那之前钓条鱼，还不耽误交论文？我带你试一次。','title']
];
let slideClock=0,biteLocked=false,coachFocus=null;
const arrival=$('#enrolment');
function endIntro(){
 arrival.hidden=true;arrival.replaceChildren();arrival.dataset.frame='';
 office.inert=!!openPage;
 $('#coach').hidden=true;$('#coach').replaceChildren();
 delete office.dataset.lesson;
 coachFocus?.classList.remove('taught');coachFocus=null;
 slideClock=0;biteLocked=false
}
function lessonValid(s){
 const i=s.station.intro,d=s.d,f=s.fishing;
 if(!i)return true;
 if(s.day!==1||s.story||s.summary||d.done||d.t>26||d.shift!==0)return false;
 if(i<=5)return !d.started&&d.app===DESK;
 if(!d.started)return false;
 if(i===9)return d.phase==='warn'&&d.app===2&&d.vis?.real;
 if(i===10)return d.phase!=='safe'&&d.app===0;
 if(d.phase!=='safe')return false;
 if(i===11||i===12)return d.app===0;
 return d.app===2&&(i===6?f.phase===0:i===7?[1,2].includes(f.phase):f.phase===3)
}
function paintIntro(i){
 if(arrival.dataset.frame===String(i)&&!arrival.hidden)return;
 const [place,speaker,portrait,line,scene]=ARRIVAL[i-1],choice=i===4;
 arrival.hidden=false;office.inert=true;arrival.dataset.frame=i;
 const skip=rehearsal?'退出练习':'跳过教学';
 arrival.innerHTML='<div class="novel"><div class="arrivalScene sc'+i+'" style="--view:var(--'+scene+')">'+
   '<div class="locator"><span>'+place+'</span><button data-act="skipWelcome">'+skip+' ›</button></div>'+
   '<div class="narrator">'+art(portrait)+'</div>'+(!choice?'<i class="readLine"></i>':'')+'</div>'+
   '<section class="dialogue"><div class="sceneCaption"><b>'+speaker+'</b><span>'+ARRIVAL.map((_,n)=>'<i class="'+(n<i?'on':'')+'"></i>').join('')+'</span></div>'+
   '<p aria-live="polite">'+line+'</p><div class="sceneFoot">'+(choice?
    btn('师姐，带我试试！','learnNow','','yellow')+btn(rehearsal?'返回手册':'我已经是摸鱼高手了','skipWelcome'):
    btn('直接练习','learnNow')+btn('继续  ▶','sceneNext','','yellow'))+'</div></section></div>';
 if(document.querySelector(':focus-visible'))$('.sceneFoot .yellow')?.focus({preventScroll:true});
}
const LESSONS={
 5:['第一次上班','点「湖畔钓鱼」。打开娱乐软件就开始计时，还能恢复精力。','.launcher[data-n="2"]'],
 6:['抛出第一竿','点「抛竿」，等浮标动。上面的小鱼条就是你的带薪摸鱼时间。','.catchAct'],
 7:['等鱼上钩','浮标动了再收竿，第一条我陪你等。',''],
 8:['开张啦！','鱼能卖钱，图鉴会保留。等等……这脚步声我认识！','','练习切屏'],
 9:['黄灯 · 已暂停','点下方「切论文」或按空格。慢慢来，这次不扣心。','#swap'],
 10:['保持论文界面','导师路过，等绿灯亮再换回去。',''],
 11:['绿灯 · 安全了','先点「整理段落」赚科研进度。一直工作会掉精力。','[data-act="edit"]'],
 12:['回到湖边','点「继续摸鱼」或再按一次空格，回到刚才的软件。','#swap'],
 13:['你学会啦！','今天 17:00 点「下班」领工资。星标任务有额外奖励，研二再挑战摸满 12 小时吧。','','自由探索']
};
function explainLesson(s,force){
 const i=s.station.intro;
 if(!i)return;
 if(i<=4){paintIntro(i);return}
 if(!arrival.hidden)endIntro();
 office.dataset.lesson=i;
 const atBite=i===7&&s.fishing.phase===2,waiting=atBite&&!biteLocked;
 const [title,line,sel,call]=atBite?(waiting?['有动静了','等指针进入绿色区域，我会帮你停住。','']:['现在收竿！','指针在绿色区域里，点「收竿」把鱼钓上来。','.catchAct']):LESSONS[i];
 const target=sel?$(sel):null;
 if(coachFocus!==target){coachFocus?.classList.remove('taught');coachFocus=target;target?.classList.add('taught')}
 const key=i+'-'+title;
 if(!force&&coachTarget===key)return;
 coachTarget=key;
 const el=$('#coach');el.hidden=false;el.className='inLesson';
 const lineNo=i<=6?i-4:i<=8?3:i<=10?4:i===11?5:6;
 el.innerHTML='<div class="coachPic">'+art('h1')+'</div><div class="coachText"><strong>阿柚　'+title+' <small>'+lineNo+'/6</small></strong><p aria-live="polite">'+line+'</p></div>'+
 (call?btn(i===13&&rehearsal?'返回手册':call,'lessonNext','','yellow'):'')+
 (i===13?'':'<button class="skipCoach" data-act="skipWelcome">'+(rehearsal?'退出':'跳过')+'</button>');
}
function setLesson(n){
 const p=game.station;p.intro=n;slideClock=0;biteLocked=false;coachTarget='';
 if(n>4&&!arrival.hidden)endIntro();
 if(n===5){p.tab=0;game.screen=0}
 openAppView();actualSave();playLast=performance.now()
}
function lessonTick(s,dt){
 if(document.hidden||dt<=0)return;
 const i=s.station.intro;
 if(i<4){
   if(!reducedMotion()&&(slideClock+=dt)>=4.8)setLesson(i+1);
   return
 }
 if(i===7){
   const f=s.fishing;
   if(f.phase===2&&Math.abs(reelPos(f)-.5)<.14){
     if(!biteLocked){biteLocked=true;explainLesson(s,true);actualSave()}
     return
   }
   dayTick(s,dt);
   if(f.phase===2)explainLesson(s,false)
 }else if(i===10){
   dayTick(s,dt);
   if(s.d.phase==='safe')setLesson(11)
 }
}
function rehearsalStart(){
 if(rehearsal)return;
 if(game&&!save())return;
 rehearsal={source:game,stack:panelStack.slice(),tab:pageTab,autoHint};
 panelStack.length=0;
 begin(stationSession(createGame(71425),true))
}
function leaveWelcome(skipped=false){
 if(rehearsal){
   const {source,stack,tab,autoHint:hint}=rehearsal;
   stopLoop();endIntro();clearAlerts();rehearsal=null;dirty=false;autoHint=hint;
   if(source){begin(source);showPanel('guide',tab,'root')}
   else{toHome(true);showPanel('guide',tab,'root')}
   panelStack.splice(0,panelStack.length,...stack);return
 }
 const s=game,p=s.station;
 if(!p.intro)return;
 if(p.intro===9&&liveApp(s))changeApp(s,0,true);
 if(skipped)p.novice=false;
 else p.visit=Math.max(1,p.visit);
 p.intro=0;clearAlerts();endIntro();coachTarget='';activeTip='';cachedBoards='';
 openAppView();actualSave();playLast=performance.now()
}
function lessonAction(k,n){
 const s=game,i=s.station.intro,f=s.fishing;
 if(k==='skipWelcome'){leaveWelcome(true);return}
 if(k==='learnNow'&&i<=4){setLesson(5);return}
 if(k==='sceneNext'&&i<4){setLesson(i+1);return}
 if(i===5&&k==='app'&&n===2){
    changeApp(s,2);sound.fx('on');setLesson(6)
 }else if(i===6&&k==='cast'){
    if(byApp(s,'cast',0)){sound.fx('click');setLesson(7)}
 }else if(i===7&&k==='cast'&&f.phase===2&&Math.abs(reelPos(f)-.5)<=reelWidth(s)/2){
    if(byApp(s,'cast',0)){sound.fx('on');setLesson(8)}
 }else if(i===8&&k==='lessonNext'){
    appointment(s);setLesson(9)
 }else if(i===9&&k==='swap'){
    changeApp(s,0);s.d.vis.elapsed=Math.max(0,s.d.vis.warn-.5);sound.fx('off');setLesson(10)
 }else if(i===11&&k==='edit'){
    if(byApp(s,'edit',0)){sound.fx('click');setLesson(12)}
 }else if(i===12&&k==='swap'){
    changeApp(s,s.d.back);sound.fx('on');setLesson(13)
 }else if(i===13&&k==='lessonNext')leaveWelcome();
 else if(coachFocus?.animate&&!reducedMotion())coachFocus.animate([{scale:1},{scale:1.045},{scale:1}],{duration:300})
}
function welcomeAction(k,n){
 if(!game&&k==='weekGuide'){showPanel('weekGuide');return true}
 if(k==='rehearse'){rehearsalStart();return true}
 if(!game||openPage||!game.station?.intro)return false;
 lessonAction(k,n);return true
}
function welcomeKey(e){
 if(!game||openPage||!game.station?.intro)return false;
 const i=game.station.intro;
 if(e.code==='Tab'){
   const items=i<=4?all('#enrolment button'):[coachFocus,...all('#coach button')].filter(Boolean);
   if(items.length){
      e.preventDefault();
      const now=items.indexOf(document.activeElement);
      items[(now+(e.shiftKey?-1:1)+items.length)%items.length].focus()
   }
   return true
 }
 if(e.code==='Enter'&&document.activeElement?.matches('button:focus-visible')&&document.activeElement.closest('#coach,#enrolment'))return true;
 if(['Space','Enter','Escape','KeyF'].includes(e.code)){
   e.preventDefault();if(e.repeat)return true;
   if(e.code==='Escape'){leaveWelcome(true);return true}
   if(e.code==='KeyF'&&i!==6&&i!==7)return true;
   const act=i<4?'sceneNext':i===4?'learnNow':i===5?'app':[6,7].includes(i)?'cast':i===9||i===12?'swap':i===11?'edit':'lessonNext';
   lessonAction(act,i===5?2:0)
 }
 return true
}

/* Advice is contextual and can always be dismissed. Reading the handbook
   does not consume a day or enforce the suggested order. */
const FIRST_WEEK=[
 ['a2','先学会下班','黄灯切论文，绿灯再回来。','研一 09:00 上班，17:00 起能领工资，21:00 自动结算。钓鱼、午睡都会累计摸鱼时间，星标任务只影响额外奖励。','湖畔钓鱼','taskApp',2],
 ['g0','第一笔工资','给第一条鱼找个家？','点金币打开商店。桌面鱼缸能展示鱼获，带来固定收入。先看看手里的钱，要不要买由你决定。','看看商店','shop'],
 ['a1','第一篇论文','让电脑干活，自己去摸鱼。','点「开始计算」后切换软件，看到提示再回来归档。论文工坊能整理段落，科研够了会自动投稿。','去跑数据','taskApp',1],
 ['f1','把鱼写进图鉴','今天换个鱼饵试试。','点鱼类图鉴里的剪影看偏好。卖掉鱼也会保留记录。想专心收集时，可以在成就页追踪一项。','看图鉴','fishdex'],
 ['a8','工位也是家','把常用物件摆在手边吧。','在工位面板陈列物件、换壁纸，还能去我的校园布置宿舍。买到小猫窝后，打开电子宠物就能陪猫玩。','布置工位','room'],
 ['h1','交到第一位朋友','回个消息，看看技能点。','同门私信可以培养感情，技能树能延长预警、提高科研效率。技能可免费重置，先试一个喜欢的。','同门私信','friends'],
 ['h12','第一次组会','今天要交幻灯片，别慌。','每七天有组会。在今日计划里可立即交，或预约关门前提交。预约后提前离开会取消。结算后看看周报和下一阶段目标。','今日计划','goals']
];
const adviceToggle=s=>rowBox('h1','师姐建议','显示新生周和偶尔的工位提醒。关闭后仍可查看手册。',
 btn(s.station.advice?'已开启':'已关闭','toggleAdvice','',s.station.advice?'mint':''));
function guideTools(s){
 return '<div class="studyHead">'+art('h1')+'<div><b>阿柚的入学指南</b><small>独立练习，不影响生涯存档</small></div>'+btn('重温教学','rehearse','','yellow')+'</div>'+
   (s?duo(btn('新生七日','weekGuide'),btn('生涯路线图','road')):btn('新生七日','weekGuide','','mint'))
}
function weekPanel(s){
 const day=s&&s.day<=7?s.day:0;
 const card=(r,i)=>{
   const today=i+1===day;
   const action=s&&!(s.d?.done||s.story)?btn(r[4]+' ›',r[5],r[6]??'',today?'mint':''):'';
   return '<article class="lessonCard'+(today?' today':'')+'"><div>'+art(r[0])+'<h3>第 '+(i+1)+' 天　'+r[1]+'</h3>'+action+'</div><p>'+r[3]+'</p>'+(i===5&&s?btn('分配技能点','perks'):'')+'</article>'
 };
 return popup(note('七天按游戏日计算。这些建议可以跳过，今天也能提前尝试后面的内容。','notice')+
    (day?card(FIRST_WEEK[day-1],day-1)+sub('随时翻阅'):'')+FIRST_WEEK.map((r,i)=>i===day-1?'':card(r,i)).join(''),
     footBack()+btn('重温教学','rehearse','', 'mint')+(s?btn('路线图','road'):''))
}
function currentAdvice(s){
 const d=s.d,p=stationOf(s);
 if(!p.advice||d.phase!=='safe'||p.dismissed===s.day||s.summary||d.shift===2)return null;
 if(canLeave(d)){
   if(p.novice&&s.day===1)return ['可以下班啦','点下班领工资，或再玩会儿。','满 8 小时就可以下班。研一最晚 21:00 自动结算，任务没做完也有工资。','去下班','goals'];
   return null
 }
 if(!d.started&&p.novice&&s.day<=7&&p.visit<s.day){
   const r=FIRST_WEEK[s.day-1];
   return [r[1],r[2],r[3],r[4],r[5],r[6]]
 }
 if(d.app===DESK&&d.started){
   if(s.energy<30)return ['先喘口气','论文不会跑，精力快跑光啦。','读论文和跑数据都会消耗精力。午睡或看猫片恢复得更快。','去午睡','taskApp',9];
   if(s.level>=5&&s.own.lab&&!p.mentor&&s.day%5===0)return ['师弟来敲门','当年我教你，现在轮到你了。','有个新同学不敢下班。要不要把当年的经验也传给他？','去看看','teach'];
   if(s.day>1&&!s.own.mouse&&s.cash>=420&&s.day%4===2)return ['少点动静','还在用学校发的那只鼠标吗？','商店里的静音鼠标会减缓怀疑增长。按需购买，攒钱也可以。','看看商店','shop'];
   if(s.day>3&&s.day%9===0&&freePoints(s)>=2)return ['技能点','有新技能可以学啦。','打开技能树看看。技能点可以免费重置，多试几种搭配吧。','看看技能','perks'];
 }
 return null
}
function drawCoach(s,force=false){
 const p=stationOf(s);
 if(p.intro){explainLesson(s,force);return}
 const advice=currentAdvice(s),key=advice?advice[0]+'-'+s.day:'',box=$('#coach');
 if(force||key!==activeTip){
   activeTip=key;box.hidden=!advice;box.className='advice';
   office.classList.toggle('advised',!!advice);
   if(!advice){box.replaceChildren();return}
   box.innerHTML='<button data-act="advice" class="tipMain">'+art('h1')+'<span><strong>阿柚 · '+advice[0]+' ›</strong><small>'+advice[1]+'</small></span></button><button data-act="dismissTip" class="dismissTip" aria-label="今天不再提醒">×</button>';
 }
}
function advicePanel(s){
 const entry=currentAdvice(s);
 return popup((entry?headerTip('h1',entry[0],entry[1])+note(entry[2],'notice')+
   btn(entry[3]+' ›',entry[4],entry[5]??'','yellow'):'')+
   duo(btn('新生七日','weekGuide'),btn('生涯路线图','road'))+adviceToggle(s),footBack())
}
function guideAction(k,n){
 const s=game,p=stationOf(s);
 switch(k){
  case 'weekGuide':showPanel('weekGuide');break;
  case 'road':showPanel('road',s.level);break;
  case 'readRank':pageTab=n;paintPanel(false);break;
  case 'advice':if(currentAdvice(s))showPanel(canLeave(s.d)?'goals':'adviser');break;
  case 'dismissTip':p.dismissed=s.day;actualSave();drawCoach(s,true);break;
  case 'toggleAdvice':p.advice=!p.advice;p.dismissed=0;actualSave();paintPanel();break;
  case 'teach':if(director(s))showPanel('teachBack');break;
  case 'mentorNote':
   if(!director(s)||n<1||n>3)return true;
   p.mentor=n;actualSave();paintPanel(false);break;
  case 'netWorth':showPanel('career',4);break;
  case 'meetTeam':showPanel('career',2);break;
  default:return false
 }
 return true
}
function tutorPanel(s){
 const m=s.station.mentor;
 const choices=['教他看黄灯、切论文','先去吃饭，明天再改','带他一起去钓鱼'];
 const lines=['原来师姐说的必修课，就是这个！','那我给大家带几份饭。老师也记得吃。','好！明天让我负责看门吧。'];
 return popup(headerTip('h5','刚报到的小周','「老师，五点了。我想回去，但大家还坐着……」')+
   (m?rowBox('h10','你的回答',choices[m-1])+rowBox('h5','小周',lines[m-1])+
     note('阿柚在校友群里发来一个笑脸。原来，当年的那堂课还在一届届传下去。','notice'):
      note('还记得报到那天，阿柚教给你的第一课吗？'))+
   '<div class="mentorReply">'+choices.map((v,i)=>btn(v,'mentorNote',i+1,m===i+1?'mint':'')).join('')+'</div>',
    footBack()+(m?btn('去看学生','cohort','','mint'):''))
}

function suggestedSteps(s,i){
 const fish=kindsTotal(s),assets=wealth(s),city=cityCount(s),gr=gearN(s);
 return [
  [['顺利下班一次',s.stats.wins,'goals'],['发表第一篇论文',s.papers,'research'],['买到一件工位装备',gr,'shop'],['累计赚到 1,000 币',s.stats.earned>=1000,'netWorth']],
  [['在两个钓场留下记录',LAKES.filter((_,k)=>kindsIn(s,k)>0).length>=2,'ponds'],['领养猫咪',s.own.pet,'shop'],['买下第一套房产',s.own.home,'assets'],['拿一次单日 12 小时',s.life.records.sss,'goals']],
  [['邀请第一位同门',teamN(s),'meetTeam'],['发现 15 种鱼',fish>=15,'fishdex'],['累计完成 20 项成就',sum(s.badges)>=20,'ach']],
  [['完成第一次出差',s.field.abroad.souvenir.some(Boolean),'travel'],['建好运算中心',s.own.cluster,'assets'],['培养两人团队',teamN(s)>=2,'meetTeam']],
  [['去平潭看蓝眼泪',s.field.abroad.shots[28],'travel'],['拥有独立办公室',s.own.office,'assets'],['总资产达到 20 万',assets>=200000,'netWorth']],
  [['接管实验室',s.own.lab,'assets'],['招收首位新生',s.field.classroom.total,'cohort'],['给新生回一封信',s.station.mentor,director(s)?'teach':'assets'],['带出毕业生',graduateCount(s),'alumni']],
  [['建成联合研究基地',s.own.base,'assets'],['收集 50 种鱼',fish>=50,'fishdex'],['组成四人团队',teamN(s)===4,'meetTeam'],['访学三城',city>=3,'travel']],
  [['回访八座城市',city>=8,'travel'],['建齐 12 间房',roomCount(s)===12,'floors'],['拥有研究所总部',s.field.head,'headOffice'],['收集百种鱼获',fish>=100,'fishdex']]
 ][i]
}
function roadPanel(s,i){
 const rank=ROLES[i],next=ROLES[i+1],achieved=i<s.level;
 const row=ROLES.map((r,j)=>'<button data-act="readRank" data-n="'+j+'" aria-pressed="'+(i===j)+'" class="'+(j<s.level?'past':j===s.level?'now':'')+'"><i>'+(j<s.level?'✓':j+1)+'</i>'+r[0]+'</button>').join('');
 let body='<div class="roadHero">'+art(profileIcon(s))+'<div><small>生涯第 '+s.day+' 天　·　当前 '+getRole(s)+'</small><h3>'+courseName(s)+'</h3></div>'+btn('看三线','career')+'</div>'+
  '<div class="rankList">'+row+'</div>'+sub(rank[0],achieved?'已完成':s.level===i?'你在这里':'未来阶段');
 if(next)body+='<div class="roadStats">'+sub('晋升'+next[0]+'的条件','达标后下班晋升')+
   progress('声望',s.xp,next[1],'sunny')+progress('论文',s.papers,next[2])+'</div>';
 else{
   body+=sub('三条成长线','完成后开启院士四章')+
    ['财富自由','科研登顶','研究帝国'].map((t,k)=>'<div class="stepRow"><i>'+(goals(s)[k]?'✓':'·')+'</i><span>'+t+'</span>'+btn('看目标','career')+'</div>').join('');
   body+=sub('院士四章')+CHAPTERS.map(([t,start,end,,pic],j)=>rowBox(pic,t,Math.floor(cap(s.extra.show.points-start,0,end-start))+' / '+(end-start)+' 点',phaseNow(s)===j?btn('继续','headOffice','','mint'):tag(s.extra.show.points>=end?'已完成':'待开启'))).join('')
 }
 body+=sub('可以顺手做的事','不影响晋升')+suggestedSteps(s,i).map(([title,ok,k])=>
     '<div class="stepRow '+(ok?'reached':'')+'"><i>'+(ok?'✓':'')+'</i><span>'+title+'</span>'+btn(k==='teach'?'回信':'前往',k)+'</div>').join('');
 return popup(body,footBack()+btn('新生七日','weekGuide','','mint')+btn('回到当前','readRank',s.level,'yellow'))
}

/* The hallway is the only urgent channel. Nonblocking cards wait for it
   to clear. The log is bounded and travels with the day's checkpoint. */
let alerts=[],liveAlert=null,alertTimer=0,cooldown=0;
const alertIcons=['a5','a11','a9','a0','a2'];
function clearAlerts(){
 alerts=[];liveAlert=null;alertTimer=cooldown=0;
 office.classList.remove('hasAlert');$('#dayAlert').hidden=true;
}
function interruptAlerts(){
 clearGesture();
 if(liveAlert&&!alerts.some(r=>r.txt===liveAlert.txt))alerts.unshift(liveAlert);
 liveAlert=null;$('#dayAlert').hidden=true;office.classList.remove('hasAlert');
 $('#toast').hidden=true;cooldown=performance.now()+450;
}
function noteEvent(s,message,t=0,mark=false){
 if(!s||!s.station||rehearsal)return;
 const p=stationOf(s),when=shift(s.d).start+minOf(s.d.t),txt=String(message).replace(/[<>\u0000-\u001f]/g,'').slice(0,150);
 if(!txt)return;
 const latest=p.log[0];
 if(latest&&latest[2]===txt&&latest[3]<1000000){latest[0]=when;latest[3]++}
 else{p.log.unshift([when,t,txt,1]);p.log.length=Math.min(64,p.log.length)}
 if(mark)p.unread=Math.min(p.log.length,p.unread+1);
 dirty=true
}
function recordSignal(text,kind='ok'){
 if(!game||!game.station){showToast(text,kind);return}
 const s=game,urgent=kind==='warn',reward=kind==='reward',practice=s.station.intro;
 const subtle=/已连续工作|精力有点低|自动切回|保护生效|悠闲模式|极限切屏|查岗通过|虚惊一场|已帮你切回|功德抵消|段落已整理|换了个睡姿/.test(text);
 const hidden=s.d.phase!=='safe';
 noteEvent(s,text,urgent?2:reward?1:0,!!(hidden&&!subtle&&!practice));
 if(practice)return;
 if(openPage){showToast(text,kind);return}
 if(subtle&&!/极限切屏/.test(text))return;
 const priority=urgent?3:reward?2:1;
 if(!alerts.some(a=>a.txt===text)&&liveAlert?.txt!==text)
  alerts.push({txt:text,priority});
 alerts.sort((a,b)=>b.priority-a.priority);
 if(alerts.length>5)alerts.length=5;
 deliverAlerts()
}
function deliverAlerts(){
 if(!game||openPage||game.d.phase!=='safe'||game.station?.intro||game.summary||game.story)return;
 const now=performance.now(),box=$('#dayAlert');
 if(liveAlert&&now>=alertTimer){
   liveAlert=null;office.classList.remove('hasAlert');box.hidden=true;cooldown=now+260
 }
 if(liveAlert||!alerts.length||now<cooldown)return;
 const a=liveAlert=alerts.shift();
 alertTimer=now+(a.txt.length>20?3400:2400);
 box.dataset.importance=a.priority;
 box.innerHTML=art(a.priority===3?'a9':a.priority===2?'a11':'a5')+'<span>'+cleanText(a.txt)+'</span><b>›</b>';
 box.hidden=false;office.classList.add('hasAlert')
}
function settleAlerts(s){
 clearAlerts();const r=s.summary;if(!r)return;
 if(r.promoted)noteEvent(s,'晋升为'+getRole(s)+' · '+ROLES[s.level][3],1);
 if(r.campus?.graduates?.length)noteEvent(s,'本届有 '+r.campus.graduates.length+' 位同学毕业',1);
 if(r.fresh.length)noteEvent(s,'新成就 · '+r.fresh.map(n=>ACH[n][0]).join('、'),1);
 if(r.festival)noteEvent(s,WEEKS[r.festival.index][0]+' · 纪念章 +1',1);
 noteEvent(s,(r.win?'顺利下班':'今日结算')+' · 收入 '+money(r.earned)+' 币',3)
}
function bulletinAction(k,n){
 if(k==='inbox'){
   const p=stationOf(game);p.unread=0;clearAlerts();actualSave();showPanel('inbox');return true
 }
 if(k==='payInfo'||k==='dayInfo'){
   if(game.summary)showPanel(k==='payInfo'?'payDetail':'dayRecord');return true
 }
 return false
}
function inboxPanel(s){
 const entries=stationOf(s).log;
 return popup(sub('第 '+s.day+' 天','仅保留今天最近的 64 条动态')+
  (entries.length?'<div class="dayLog">'+entries.map(([t,type,line,n])=>'<article>'+art(alertIcons[type])+'<div><small>'+hm(t)+'</small><p>'+cleanText(line)+(n>1?' ×'+n:'')+'</p></div></article>').join('')+'</div>':
    headerTip('a5','今天还没有消息','发现新鱼、完成任务和查岗结果都会记在这里。'))+
  note('消息按时间倒序排列。早前日期的成绩可以在「成果 → 记录」回顾。'),footBack())
}
// Only unassisted visits count towards the existing avoidance objectives.
function safeVisits(s){
 const d=s.d,r=s.summary;
 const pending=d.phase==='check'&&!d.vis?.skipped&&!d.vis?.hit?1:0;
 return Math.max(r.evades,Math.floor(d.check||0)-r.hits-pending)
}
function highlights(s){
 const r=s.summary,a=[];
 if(r.promoted)a.push(['h12','晋升为'+getRole(s)+'！']);
 if(r.campus?.graduates?.length)a.push(['p12','毕业啦 · '+r.campus.graduates.length+' 位学生收到证书']);
 if(r.campus?.venue>=0)a.push(['i0',VENUES[r.campus.venue][0]+' 筹备完成']);
 if(s.field.latest?.length&&s.final)a.push(['i0',CHAPTER_JOBS[s.field.latest.at(-1)][0]+' · 已达成']);
 const fish=s.station.log.find(v=>v[1]===4&&/闪光|新图鉴|新纪录/.test(v[2]));
 if(fish)a.push(['a2',fish[2].split(' · ')[0]]);
 if(r.rank==='SSS'&&r.win)a.push(['h14','单日摸满 12 小时，SSS 到手！']);
 if(r.fresh.length)a.push(['a11','解锁「'+ACH[r.fresh[0]][0]+'」'+(r.fresh.length>1?' 等 '+r.fresh.length+' 项成就':'')]);
 if(r.papers)a.push(['a0','今天发表 '+r.papers+' 篇论文']);
 if(r.festival)a.push([WEEKS[r.festival.index][1],WEEKS[r.festival.index][0]+' · 纪念章 +1']);
 if(r.clutch)a.push(['a13','极限切屏 '+r.clutch+' 次']);
 if(r.letters?.length)a.push(['b15','收到 '+r.letters.length+' 张明信片']);
 if(r.weekly)a.push(['a5','本周组会周报已收好']);
 if(!a.length)a.push([r.win?'a11':'a15',r.win?'完成 '+taskN(s.d)+' 项任务，积累 '+r.honors+' 声望':'今天的金币和科研进度已保留']);
 return a.slice(0,3)
}
function gradeSheet(s){
 const r=s.summary,end=s.final&&!s.finalSeen||s.extra.show.complete&&!s.extra.show.seen;
 const best=highlights(s);
 const special=r.promoted||r.campus?.graduates?.length||r.rank==='SSS'||r.fresh.length>=3;
 const metrics=[['a2','带薪摸鱼',hm(minOf(r.slack))],['a12','今日收入','+'+tiny(r.earned)],['a0','生涯声望','+'+money(r.honors)],['a13','查岗通过',safeVisits(s)+' 次']];
 let b='<section class="payHero '+(r.win?'won':'missed')+(special?' milestone':'')+'">'+
  '<span class="paperGrade">'+r.rank+'</span><div><small>第 '+r.day+' 天　·　'+clockAt(r.t,s.d)+'</small><h3>'+reportTitle(r)+'</h3></div><b>'+r.points+' <small>/ 1000</small></b>'+
  (special?'<i>✦</i><i>✧</i><i>✦</i>':'')+'</section>'+
  '<div class="fourNumbers">'+metrics.map(([icon,id,v])=>'<div>'+art(icon)+'<span><small>'+id+'</small><b>'+v+'</b></span></div>').join('')+'</div>'+
  '<div class="spotlight">'+sub(r.win?'今日亮点':'今天也有收获',r.win?'在岗 '+hm(minOf(r.t)):'试试悠闲模式')+best.map(([id,t])=>'<div>'+art(id)+'<b>'+cleanText(t)+'</b></div>').join('')+'</div>'+
  '<div class="remark">'+art(r.win?'t2':'t1')+'<div><small>导师评语</small><p>'+cleanText(r.comment)+'</p></div></div>'+
  '<div class="duo sheets">'+btn('收入明细  ›','payInfo')+btn((r.weekly?'记录与周报':'今日记录')+'  ›','dayInfo')+'</div>';
 return popup(b,btn('回首页','home')+btn('晒战绩','postcard','','mint')+btn(end?'查看结局':'下一天','next','','yellow'),'下班成绩单')
}
function payPanel(s){
 const r=s.summary,earn=r.interest+(r.campus?.stipend||0);
 return popup(headerTip('a12','收入 +'+money(r.earned)+' 币','第 '+r.day+' 天 · 现金余额 '+money(s.cash)+' 币')+
    '<div class="payslip">'+[['基本工资',r.base],['绩效奖励',r.perf],['任务奖励',r.quest],['经营收益',earn],
    ['游戏、活动、论文与成就等',r.earned-r.base-r.perf-r.quest-earn],['合计',r.earned]].map(([name,n])=>sideline(name,(n>=0?'+':'')+money(n))).join('')+'</div>'+
    note('收入统计包含今天已经到账的奖励。购物等支出会影响现金余额。'),footBack('回成绩单'))
}
function dayRecordPanel(s){
 const r=s.summary,d=s.d;
 return popup(cuts([['在岗',hm(minOf(r.t))],['摸鱼占比',percentSlacking(d)+'%'],['科研时间',hm(minOf(d.work))],['论文',r.papers+' 篇']])+
    note('任务 '+taskN(d)+' / 3　·　鱼获 '+r.fish+' 条　·　极限切屏 '+r.clutch+' 次　·　连续摸鱼下班 '+s.stats.streak+' 天')+
    (safeVisits(s)>r.evades?note('自行通过 '+r.evades+' 次　·　自动保护 '+(safeVisits(s)-r.evades)+' 次。自动保护不计入躲避任务。'):'')+
    (d.workPeak>=2*HOUR?note('最长连续工作 '+timeText(d.workPeak)+'　·　充分休息 '+d.breaks+' 次　·　剩余精力 '+Math.floor(s.energy)):'')+
    reportExtras(s)+(r.reason==='caught'?note('已经保留收入和进度。明天可以在暂停里选择「悠闲」，让系统帮你切屏。'):''),
    footBack('回成绩单')+btn('消息记录','inbox','','mint'))
}

/* Inputs are routed through one place, for mouse, touch and keyboard. */
const actionMap={
  edit:0,job:1,cast:2,pond:2,sell:2,jump:3,lane:3,mix:4,more:4,chat:5,food:6,
  ticker:7,trade:7,pet:8,nap:9,tap:10,like:11,clip:11,
  sow:12,seed:12,pair:13,deal:13,peek:13,dive:14,swim:14,turn:15,newNet:15,ingredient:16,serve:16,local:16,shoot:17,focusCat:17,spot:17
};
const businessKeys=['buy','pin','aquarium','wall','hire','mode','grant','study','teamMode','inspect','submit','use','mod','upgrade','plan','tutor','focusStudent'];
const lifeKeys=['lure','baitBuy','baitGrow','tankSize','ornament','learn','respec','clockOut','journal','sample','revise','attach','slides','schedule','setLook','setSkin','setTitle','private','invest','decor','ride','route','tour','assign','meeting','assistant','pageRest','wallStyle','followGoal'];
const destinations={life:['life'],perks:['skills'],friends:['life',1],realty:['life',2],program:['lab'],seminar:['lab',1],partners:['lab',2],journalDesk:['review'],sent:['review',1],influence:['review',2],badges:['wardrobe'],fishtank:['room',2],baitshop:['tackle'],cupWeek:['tackle',1],mail:['atlas',4],seeds:['seeds'],atlas:['atlas'],workshop:['atlas',1],collections:['atlas',2],openDay:['atlas',3],students:['atlas',5],calendar:['goals',3],stationery:['ach',5],papersWall:['room',1],guide:['guide'],pause:['pause'],slots:['slots'],career:['career'],shop:['shop'],goals:['goals'],status:['goals',1],
  room:['room'],ach:['ach'],research:['career',1],recipes:['ach',2],fishdex:['ach',1],pack:['shop',2],assets:['shop',1],inspectPage:['career',3],ponds:['ponds']};
function actualSave(kind='auto'){
 const ok=save(kind);
 if(!ok&&vault.conflict&&!openPage)pause();
 return ok
}
function signalEvent(type,value){
 switch(type){
  case 'fishCard':if(game)noteEvent(game,value,4);break;
  case 'toast':recordSignal(value.message,value.kind);break;
  case 'warn':interruptAlerts();sound.duck(true);if(!game.headset)sound.fx('warn');break;
  case 'check':if(!game.headset)sound.fx('check');break;
  case 'clear':cooldown=performance.now()+1100;sound.duck(false);sound.fx('escape');break;
  case 'hit':sound.fx('hit');recordSignal('被发现了，已帮你切回论文','warn');dirty=true;break;
  case 'important':dirty=true;break;
  case 'switch':
    if(game&&value>=0&&game.d.phase==='safe')rememberProgram(game,value===3&&game.field.puzzle.on?25:value);
    pendingRepaint=true;dirty=true;break;
  case 'refresh':pendingRepaint=true;break;
  case 'chime':sound.fx('on');break;
  case 'tap':{
    const fx=$('#meritFx');if(fx){
      setText(fx,game.merit>=150?'功德已满':'功德 +1');
      if(fx.animate)fx.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-2.7em)'}],{duration:510,easing:'ease-out'})
    }
    sound.fx('knock');break
  }
  case 'story':actualSave('event');showPanel('story',0,'root');sound.fx('on');break;
  case 'finish':settleAlerts(game);actualSave('settle');sound.fx(value.win?'win':'lose');$('#toast').hidden=true;showPanel('result',0,'root');break
 }
}
function doSwitch(id){
 if(!game||game.summary||game.story)return;
 if(id===game.d.app&&openPage){endPanel();return}
 changeApp(game,id);
 if(openPage)endPanel();else openAppView();
 actualSave();
 sound.fx(id===0?'off':'on')
}
function togglePaper(){
 if(!game||openPage)return;
 const d=game.d;
 if(d.app===0&&d.phase!=='safe'){showToast('等走廊安全再切回去哦');return}
 doSwitch(d.app===0?d.back:0)
}
function appAction(k,n){
 if(!game||game.summary||game.story||game.d.app!==actionMap[k])return;
 const wasRunning=game.run.running;
 if(!(game.d.app>=12?extraAction(game,k,n):byApp(game,k,n)))return;
 if(k==='swim'){dirty=true;return}
 if(['pond','seed','spot'].includes(k)&&openPage){endPanel();actualSave();return}
 if(!['tap','jump','like','mix'].includes(k))sound.fx('click');
 if(k==='tap'||(k==='jump'&&wasRunning)||['job','edit'].includes(k)){
   updateOffice(true)
 }else openAppView();
 if(k==='tap'||(k==='jump'&&wasRunning))dirty=true;
 else actualSave()
}
function transact(k,n){
 if(!game||game.summary||game.story)return;
 if(!(['mod','upgrade','plan','tutor','focusStudent'].includes(k)?refit(game,k,n):business(game,k,n)))return;
 sound.fx('click');actualSave('change');
 if(openPage)paintPanel();else openAppView()
}
function confirmOp(values,run){infoBox={...values,run};showPanel('confirm')}
function safeRestore(i,which='current'){
 try{
   const s=vault.restore(i,which);
   if(which!=='current'&&!vault.commit(s,'rollback'))throw Error('恢复失败，旧进度已保留。');
   resumeLife(s);
 }catch{showToast('读取失败，原进度已保留。可选择另一个快照。','warn');storageMessage()}
}
function resumeLife(s){
 infoBox=null;cardURL='';panelStack.length=0;
 begin(s);storageMessage();
 if(!openPage&&s.d.started&&!s.station?.intro)showPanel('pause',0,'root')
}
function installLife(i,s,kind){
 try{
  vault.validate(s);
  if(!vault.fresh(i,s,kind)){storageMessage();showToast('没有空间写入存档，原进度未覆盖','warn');return}
  resumeLife(s)
 }catch{showToast('存档格式不完整，原进度已保留','warn')}
}
function newLife(i){
 const prev=currentSlot(i);
 const start=()=>installLife(i,stationSession(createGame(),true),'new');
 if(prev)confirmOp({name:'重新开始存档 '+i+'？',words:prev.bad?'这个位置已有异常的存档。':'将替换 '+snapLine(prev.current)+' 的进度。',yes:'确认重开'},start);
 else start()
}
function startOrResume(){
 const i=vault.last(),slot=currentSlot(i);
 if(slot?.bad){showPanel('slots',0,'root');showToast('请换一个存档或导入备份','warn');return}
 if(slot?.current)safeRestore(i);else newLife(i)
}
function startImport(i){
 lastSlot=i;const input=$('#import');input.value='';inFile=true;input.click()
}
async function loadSelection(evt){
 const file=evt.target.files[0];inFile=false;if(!file)return;
 const i=lastSlot;
 try{
   const data=await vault.loadFile(file);
   if(openPage!=='slots')return;
   confirmOp({name:'导入到存档 '+i+'？',words:getRole(data)+' · 第 '+data.day+' 天 · '+money(data.cash)+' 枚摸鱼币',
    detail:currentSlot(i)?'该档位已有进度。继续会覆盖当前生涯，同时保留之前的快照。':'将写入空白档位。',yes:'确认导入'},()=>installLife(i,data,'import'))
 }catch(err){showToast(err.message?.startsWith('这不是')||err.message?.startsWith('存档')||err.message?.startsWith('仅支持')?err.message:'这个文件不能作为存档，旧进度未变。','warn')}
}
function dispatchAction(k,n,b){
 const s=game;
 if(stationAction(k,n,b))return;
 if(directorDispatch(k,n))return;
 if(Object.hasOwn(destinations,k)){showPanel(...destinations[k]);return}
 if(Object.hasOwn(actionMap,k)){appAction(k,n);return}
 if(businessKeys.includes(k)){transact(k,n);return}
 if(lifeKeys.includes(k)){
   if(k==='respec'){
    confirmOp({name:'重新分配技能点？',words:'返还已投入的 '+sum(s.life.perks)+' 点。',detail:'技能可以免费重选，今天用过的保护次数不会重置。',yes:'全部返还'},()=>{
       extrasAction(s,k,n);actualSave('change');closePanel()
    });return
   }
   if(extrasAction(s,k,n)){sound.fx('click');actualSave('change');if(openPage)paintPanel();else openAppView()}return
 }
 switch(k){
  case 'start':startOrResume();break;
  case 'medalBook':showPanel('medals',n);break;
  case 'fishLog':showPanel('species',n);break;
  case 'contact':showPanel('contact',n);break;
  case 'place':if(lakeAllowed(s,n)){
    if(s.fishing.lake!==n)byApp(s,'pond',n);doSwitch(2);actualSave()
   }break;
  case 'close':closePanel();break;
  case 'resume':endPanel();break;
  case 'tab':pageTab=n;paintPanel(false);break;
  case 'home':toHome();break;
  case 'sound':sound.toggle();break;
  case 'music':sound.scoreToggle();paintPanel();break;
  case 'desktop':doSwitch(-1);break;
  case 'swap':togglePaper();break;
  case 'taskApp':doSwitch(n);break;
  case 'app':openShortcut(s,n);break;
  case 'prop':{
   const key=SHOP[n]?.[0];
   if(key==='bowl')showPanel('room',2);
   else if(key==='pet')doSwitch(8);
   else if(key==='rod')doSwitch(2);
   else if(['coffee','plant','headset'].includes(key))transact('use',key);
   else showPanel('room');
   break
  }
  case 'adopt':{
    const j=SHOP.findIndex(x=>x[0]==='pet');
    if(s.cash<shopCost(s,SHOP[j])){showToast('还差 '+money(shopCost(s,SHOP[j])-s.cash)+' 币，明天再来看它吧');break}
    confirmOp({art:'l14',name:'领养三花猫？',words:'支付 '+shopCost(s,SHOP[j])+' 币购买小猫窝。',detail:'猫窝会自动摆上工位，三花可以陪玩、喂食和远行。',yes:'领养'},()=>{
      transact('buy',j);endPanel()
    });break
  }
  case 'answer':if(resolveStory(s,n)){noteEvent(s,STORIES[s.story.id][0]+' · '+STORIES[s.story.id][3+n][0],3);actualSave('choice');sound.fx('on');paintPanel(false)}break;
  case 'storyDone':if(s.story?.choice>=0){s.story=null;actualSave();endPanel()}break;
  case 'finish':if(canLeave(s.d))finishDay(s);break;
  case 'next':{
   if(!s.summary)return;
   if(s.final&&!s.finalSeen){showPanel('ending',0,'root');break}
   if(s.extra.show.complete&&!s.extra.show.seen){showPanel('finale',0,'root');break}
   tomorrow(s);stationOf(s);actualSave('dawn');cardURL='';endPanel();break
  }
  case 'afterEnd':{
    if(s.summary){s.finalSeen=true;tomorrow(s);stationOf(s);actualSave('dawn');endPanel()}
    else{s.finalSeen=true;actualSave();if(panelStack.length){let p=panelStack.pop();showPanel(p.name,p.tab,'back')}else endPanel()}
    break
  }
  case 'replayEnd':showPanel('ending');break;
  case 'replayFinal':if(s.extra.show.complete)showPanel('finale');break;
  case 'afterFinale':{
   s.extra.show.seen=true;
   if(s.summary){tomorrow(s);stationOf(s);actualSave('dawn');cardURL='';endPanel()}
   else{actualSave();if(panelStack.length){const p=panelStack.pop();showPanel(p.name,p.tab,'back')}else endPanel()}
   break
  }
  case 'photoTrip':if(pickSpot(s,n)){doSwitch(17);actualSave()}break;
  
  case 'saveMail':if(s.extra.mail.days[n])downloadMail(n);break;
  case 'postcard':cardURL=makePostcard(s);showPanel('card');break;
  case 'download':downloadCard();break;
  case 'new':newLife(n);break;
  case 'load':safeRestore(n);break;
  case 'manual':{
   if(actualSave('manual')){paintPanel();showToast(vault.persistent?'手动备份已保存':'本次关闭后会丢失，请另行导出')}
   break
  }
  case 'export':{const item=n?currentSlot(n)?.current?.data:s;if(item)vault.dump(item);break}
  case 'import':startImport(n);break;
  case 'history':lastSlot=n;showPanel('checkpoints');break;
  case 'restore':{
    const i=lastSlot,snap=n==='manual'?vault.read(i)?.manual:vault.read(i)?.past?.[n];
    if(!snap)break;
    const selected=vault.validate(snap.data);
    confirmOp({name:'恢复存档 '+i+'？',words:snapLine(snap,true),yes:'确认恢复'},()=>installLife(i,selected,'rollback'));break
  }
  case 'agree':if(infoBox)infoBox.run();break
 }
}
function bind(){
 signal=signalEvent;bindDesktop();
 document.addEventListener('click',evt=>{
  const b=evt.target.closest('button[data-act], a[data-act]');
  if(!b||b.disabled||b.closest('[inert],[hidden]')||!b.isConnected)return;
  const k=b.dataset.act,v=b.dataset.n||'',n=/^-?[0-9]+$/.test(v)?Number(v):v;
  if(k!=='sound')sound.connect();
  if(['tab','close','pause','sound','next','start','guide','resume','slots','goals','room','career','ach','shop','postcard'].includes(k))sound.fx('click');
  dispatchAction(k,n,b)
 });
 layer.addEventListener('submit',evt=>{evt.preventDefault();if(evt.target.id==='identityForm')directorDispatch('rename',0)});
 function divePointer(evt){
  if(openPage||game?.d.app!==14||!game.extra.dive.active||!evt.isPrimary)return;
  const zone=evt.target.closest('#diveZone');if(!zone)return;
  if(evt.type==='pointerdown')zone.setPointerCapture(evt.pointerId);
  if(!zone.hasPointerCapture(evt.pointerId))return;
  const r=zone.getBoundingClientRect();if(swimSet(game,(evt.clientY-r.y)/r.height))dirty=true
 }
 win.addEventListener('click',evt=>{
  if(openPage||game?.d.app!==17||game.summary||game.story)return;
  const view=evt.target.closest('#photoArea');if(!view)return;
  const r=view.getBoundingClientRect();
  if(!evt.detail)focusCamera(game);else focusCamera(game,(evt.clientX-r.left)/r.width,(evt.clientY-r.top)/r.height);
  dirty=true;extraLive(game,true)
 });
 win.addEventListener('pointerdown',divePointer);
 win.addEventListener('pointermove',divePointer);
 $('#import').addEventListener('change',loadSelection);
 $('#import').addEventListener('cancel',()=>{inFile=false});
 layer.addEventListener('click',e=>{if(e.target===layer&&openPage&&openPage!=='confirm')closePanel()});
 document.addEventListener('keydown',evt=>{
   if(evt.altKey||evt.ctrlKey||evt.metaKey||evt.isComposing)return;
   let key=evt.code;
   if(welcomeKey(evt))return;
   if(openPage&&key==='Tab'){
     const controls=all('#layer input,#layer button:not([disabled]):not([hidden])').filter(v=>v.offsetWidth&&!v.closest('[hidden]'));
     if(!controls.length)return;
     const i=controls.indexOf(document.activeElement);
     if(i<0||evt.shiftKey&&i===0||!evt.shiftKey&&i===controls.length-1){
       evt.preventDefault();controls[evt.shiftKey?controls.length-1:0].focus()
     }
     return
   }
   if(key==='Escape'){
    evt.preventDefault();if(evt.repeat)return;
    if(openPage)closePanel();else pause();return
   }
   if(openPage==='finale'&&pageTab===1&&key==='Space'){evt.preventDefault();if(!evt.repeat)directorDispatch('lastSwap',0);return}
   if(!game||openPage)return;
   if(game.d.app===3&&game.field.puzzle.on){
     const dir={ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3}[key];
     if(dir!=null){evt.preventDefault();if(!evt.repeat)directorDispatch('boxMove',dir);return}
   }
   if(game.d.app===14&&['ArrowUp','KeyW','ArrowDown','KeyS'].includes(key)){
    evt.preventDefault();if(!evt.repeat)appAction('swim',key==='ArrowUp'||key==='KeyW'?-1:1);return
   }
   if(['Space','ArrowUp','KeyW','KeyF','KeyP'].includes(key))evt.preventDefault();else return;
   if(evt.repeat)return;
   if(key==='Space')togglePaper();
   if(key==='KeyP')pause();
   if(key==='ArrowUp'||key==='KeyW')appAction('jump',0);
   if(key==='KeyF'&&game.d.app===2)appAction('cast',0)
 });
 function freeze(){
  if(game){
   if(!openPage){if(game.d.started&&!game.station?.intro)pause();else actualSave()}
   else if(!vault.conflict)actualSave();
  }
  sound.sync()
 }
 window.addEventListener('pagehide',freeze);
 window.addEventListener('blur',()=>{if(game&&!openPage&&game.d.started)freeze()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze();else sound.sync()});
 window.addEventListener('storage',e=>{
  if(game&&e.key==='moyu-institute.2.slot.'+vault.slot&&e.newValue&&e.newValue!==e.oldValue){
    if(!openPage)pause();else save();storageMessage()
  }else if(!game&&!openPage)homeUI()
 })
}

ready.then(()=>{
 fillArt();sound.paint();homeUI();
 let h=0;
 setInterval(()=>{if(!home.hidden&&!document.hidden){h=(h+1)%4;setText('#heroLine',['论文写完了？','在忙什么呢？','一起摸鱼吗？','数据跑完了？'][h])}},5900)
 bind();
}).catch(e=>{setText('#start span','加载失败');console.error(e)})

})();