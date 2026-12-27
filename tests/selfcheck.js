'use strict';
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const core=html.split('/*JD2-CORE-START*/')[1].split('/*JD2-CORE-END*/')[0];
const JD2=eval(core+';JD2');
let pass=0,fail=0;const t=(name,cond)=>{cond?pass++:fail++;console.log((cond?'PASS':'FAIL')+' '+name)};
const S=JD2.SEEDS.services,D=JD2.SEEDS.demands;
// 种子与去重
t('服务总数>=280',S.length>=280);
JD2.TAX.cats.forEach(c=>t(c+'服务>=40',S.filter(s=>s.cat===c).length>=40));
JD2.TAX.cats.forEach(c=>t(c+'需求>=8',D.filter(d=>d.cat===c).length>=8));
t('字段齐全',S.every(s=>s.id&&s.cat&&s.form&&s.cycle&&s.level&&s.collab&&s.pricing&&s.diff&&s.deliverables.length&&s.pain));
const audit=JD2.audit(S);
t('审计无交付物+协作重复',audit.dupDeliverable.length===0);
t('审计无标题重复',audit.dupTitles.length===0);
t('差异点全唯一且非空',audit.uniqueDiff===S.length&&audit.emptyDiff===0);
t('需求组合不重复',new Set(D.map(d=>d.deliverable+'|'+d.budget+'|'+d.deadline)).size===D.length);
// 筛选连切10次结果数正确
let ok=true;const combos=[{cat:'设计'},{cat:'开发',form:'成品交付'},{form:'按小时'},
 {cycle:'当天',level:'入门'},{collab:'线下'},{pricing:'时薪'},{cat:'写作',pricing:'按量'},
 {cat:'全部'},{cat:'技能与兴趣',form:'按小时',collab:'线下'},{level:'专业',cycle:'一周内'}];
combos.forEach(f=>{const r=JD2.filter(S,f);
 const manual=S.filter(s=>(!f.cat||f.cat==='全部'||s.cat===f.cat)&&(!f.form||s.form===f.form)&&
  (!f.cycle||s.cycle===f.cycle)&&(!f.level||s.level===f.level)&&(!f.collab||s.collab===f.collab)&&
  (!f.pricing||s.pricing===f.pricing));
 if(r.length!==manual.length)ok=false});
t('筛选连切10次结果数正确',ok);
// 搜索去重
const ppt=JD2.search(S,'PPT');
t('搜PPT有结果且交付物不重复',ppt.length>0&&
 new Set(ppt.map(s=>s.deliverables[0]+s.collab)).size===ppt.length);
const design=JD2.search(S,'设计');
t('搜设计无换皮重复',new Set(design.map(s=>s.deliverables[0])).size===design.length);
t('搜索建议<=5且含差异点',JD2.suggest(S,'设计').length<=5&&JD2.suggest(S,'设计').every(x=>x.diff));
// 报价锁定
const d=JSON.parse(JSON.stringify(D[5]));
t('首次报价成功',JD2.quote(d,{id:'q1',from:'甲',amount:50,cycle:'当天',plan:'方案',status:'待选定'}).ok);
JD2.quote(d,{id:'q2',from:'乙',amount:60,cycle:'3天内',plan:'方案2',status:'待选定'});
const sel=JD2.selectQuote(d,'q1',1700000000000);
t('选定报价生成订单且其余失效',sel.ok&&sel.order.status==='pending'&&
 d.quotes.find(q=>q.id==='q2').status==='已失效'&&sel.notified.includes('乙'));
const locked=JD2.quote(d,{id:'q3',from:'丙',amount:40,cycle:'当天',plan:'x',status:'待选定'});
t('锁定后第二人报价提示已被锁定',!locked.ok&&locked.msg.includes('已被其他同学接单'));
// 状态机双视角
const o=sel.order;
t('卖家确认开始',JD2.transition(o,'confirm','seller').ok&&o.status==='doing');
t('买家申请取消',JD2.transition(o,'cancel','buyer','需求变化').ok&&o.status==='cancel_pending');
t('卖家同意取消同步已取消+原因',JD2.transition(o,'cancel_agree','seller').ok&&
 o.status==='cancelled'&&o.cancelReason==='需求变化');
const o2={id:'x',status:'doing',progress:35,buyer:'我',seller:'甲',reviews:{},timeline:[]};
JD2.transition(o2,'timeout','buyer');t('交付超时标记',o2.status==='timeout');
JD2.transition(o2,'continue','buyer');JD2.transition(o2,'deliver','seller');
t('交付待验收',o2.status==='reviewing');
JD2.transition(o2,'dispute','buyer');t('验收争议平台介入',o2.status==='dispute');
JD2.transition(o2,'deliver','seller');JD2.transition(o2,'accept','buyer');
t('验收完成',o2.status==='done');
t('买家评价',JD2.transition(o2,'review','buyer',{stars:5,tags:['质量高'],text:'好'}).ok);
t('重复评价拒绝',!JD2.transition(o2,'review','buyer',{stars:5}).ok);
JD2.transition(o2,'review','seller',{stars:5,tags:[],text:'配合好'});
t('双评后已评价',o2.status==='reviewed');
const o3={id:'y',status:'doing',buyer:'我',seller:'甲',collab:'线下',reviews:{},timeline:[]};
const ns=JD2.transition(o3,'no_show','buyer');
t('爽约扣演示信用',ns.ok&&ns.creditPenalty===5);
const d2=JSON.parse(JSON.stringify(D[6]));
JD2.quote(d2,{id:'q9',from:'甲',amount:10,cycle:'当天',plan:'p',status:'待选定'});
const s2=JD2.selectQuote(d2,'q9',1700000000001);
JD2.transition(s2.order,'confirm','seller');
const sc=JD2.transition(s2.order,'cancel','seller','时间冲突');
if(sc.relist)JD2.relist(d2);
t('接单者取消需求回大厅',s2.order.status==='cancelled'&&d2.status==='待报价'&&!d2.lockedBy);
// 持久化/降级
const backing={m:{},getItem(k){return this.m[k]??null},setItem(k,v){this.m[k]=v},removeItem(k){delete this.m[k]}};
const st=JD2.makeStore(backing);
st.set('orders',[o2]);st.set('demands',[d]);
const st2=JD2.makeStore(backing);
t('刷新后订单/报价/评价保留',st2.get('orders',[])[0].reviews.buyer.stars===5&&
 st2.get('demands',[])[0].quotes.length===2);
const bad={getItem(){throw new Error('no')},setItem(){throw new Error('no')},removeItem(){}};
const mem=JD2.makeStore(bad);mem.set('x',1);
t('localStorage禁用降级内存模式',mem.memory===true&&mem.get('x',0)===1);
t('降级提示文案存在',html.includes('已降级为内存模式')&&html.includes('数据不会保存'));
// 旧数据迁移
t('旧订单迁移',JD2.migrateOrder({status:'wait',seller:'甲'}).status==='pending');
t('旧需求迁移',JD2.migrateDemand({title:'x',from:'我发布的需求'}).owner==='我');
// 320 适配 CSS 断言
t('320抽屉不溢出CSS',html.includes('.jd2-sheet{width:min(480px,100vw)')&&html.includes('@media (max-width:340px)'));
t('触控>=44',html.includes('.jd2-chips .chip{min-height:44px}')&&html.includes('min-height:44px'));
t('空状态引导',html.includes('发布第一条需求')&&html.includes('等待同学报价'));
t('身份切换存在',html.includes('我是买家')&&html.includes('我是卖家'));
t('进度节点可点',html.includes('data-node')&&html.includes('订单进度'));
t('单文件零外网',!/src="https?:|href="https?:/.test(html));
console.log(`\n${pass}/${pass+fail} PASS`);
process.exit(fail?1:0);
