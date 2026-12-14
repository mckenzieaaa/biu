/* Distance-driven contact and swing phases with two-bone leg IK. */
const rigAtlas=new Image();rigAtlas.src='assets/hero-rig-atlas.webp';const rigImages={};for(const q of heroRigData)rigImages[q.name]=rigAtlas;for(const n of ['upper-leg','lower-leg'])rigImages[n]=rigAtlas;
const rigMotion={phase:0,weight:0,clock:0,turn:1,dx:1,dy:0};
const stepLength=24;
function rigStep(dt,dx,dy){
 const distance=Math.hypot(dx,dy);
 const walking=distance>.035&&!heroAnim.cast&&dashTime<=0;
 rigMotion.clock+=dt;
 const blend=1-Math.exp(-dt/(walking?.075:.095));
 rigMotion.weight+=((walking?1:0)-rigMotion.weight)*blend;
 if(walking){
  const directionX=dx/distance,directionY=dy/distance;
  rigMotion.dx+=(directionX-rigMotion.dx)*blend;
  rigMotion.dy+=(directionY-rigMotion.dy)*blend;
  rigMotion.phase=(rigMotion.phase+distance/(2*stepLength))%1;
  if(Math.abs(directionX)>.2)rigMotion.turn=directionX>0?1:-1;
 }else if(rigMotion.weight<.003){
  rigMotion.weight=0;
  rigMotion.phase=0;
 }
}
function gaitAt(phase){
 const cycle=(phase%1+1)%1;
 const swing=cycle>=.5;
 const fraction=swing?(cycle-.5)*2:cycle*2;
 const eased=fraction*fraction*(3-2*fraction);
 const travel=(swing?eased-.5:.5-fraction)*stepLength*rigMotion.weight/.30;
 const lift=swing?Math.sin(fraction*Math.PI)*17*rigMotion.weight:0;
 return {x:travel*rigMotion.dx*rigMotion.turn,y:travel*rigMotion.dy-lift,angle:swing?-.15*Math.sin(fraction*Math.PI)*rigMotion.weight:0};
}
function hipDrop(foot){
 const horizontal=Math.min(50,Math.abs(foot.x)+3);
 return Math.max(0,57+foot.y-Math.sqrt(60*60-horizontal*horizontal));
}
function makeHeroRenderer(g){
// Draw in head-local coordinates so eyes, blink and smile share one tilt.
function drawExpression(blink){
 g.save();
 g.translate(221,119);
 g.rotate(-.145);
 g.lineCap='round';
 g.lineWidth=3.2;
 g.strokeStyle='#452833';
 function eye(x,r){
  if(blink){
   g.beginPath();g.moveTo(x-r,2);g.quadraticCurveTo(x,6,x+r,2);g.stroke();
   return;
  }
  g.fillStyle='#302334';
  g.beginPath();g.ellipse(x,0,r,9.6,0,0,Math.PI*2);g.fill();
  g.fillStyle='#fffaf1';
  g.beginPath();g.arc(x-1.5,-4,2.25,0,Math.PI*2);g.fill();
 }
 eye(-20,6.7);eye(19,5.5);
 g.strokeStyle='#823e38';
 g.beginPath();g.moveTo(-5,22);g.quadraticCurveTo(1,28,8,21);g.stroke();
 g.restore();
}
function drawRigPart(name,transform){const meta=heroRigData.find(q=>q.name===name),im=rigImages[name];if(!meta||!ready(im))return;g.save();if(transform)transform();const b=meta.bounds;g.drawImage(im,...meta.atlas,b[0],b[1],b[2]-b[0],b[3]-b[1]);g.restore()}
function rigPivot(x,y,a){g.translate(x,y);g.rotate(a);g.translate(-x,-y)}
function rigLeg(side,pose,bodyY){const near=side==='near',hip={x:near?145:211,y:366+bodyY},rest={x:near?142:213,y:423};const foot={x:rest.x+pose.x,y:rest.y+pose.y};const dx=foot.x-hip.x,dy=foot.y-hip.y,L1=31,L2=30,d=Math.max(.001,Math.min(60.8,Math.hypot(dx,dy))),base=Math.atan2(dy,dx),off=Math.acos(Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))),angle=base-off,knee={x:hip.x+Math.cos(angle)*L1,y:hip.y+Math.sin(angle)*L1};
 function segment(name,p0,p1,width){const im=rigImages[name];if(!ready(im))return;g.save();g.translate(p0.x,p0.y);g.rotate(Math.atan2(p1.y-p0.y,p1.x-p0.x)-Math.PI/2);g.drawImage(im,...heroRigExtra[name],-width/2,-width*.3,width,Math.hypot(p1.x-p0.x,p1.y-p0.y)+width*.65);g.restore()}
 segment('upper-leg',hip,knee,31);segment('lower-leg',knee,foot,27);drawRigPart('boot_'+side,()=>{g.translate(foot.x-rest.x,foot.y-rest.y);rigPivot(rest.x,rest.y,pose.angle)});
}
function drawLayeredHero(x,y,face){const complete=heroRigData.every(q=>ready(rigImages[q.name]));if(!complete){if(ready(art.hero)){g.save();g.translate(x,y);g.scale(face,1);g.drawImage(art.hero,-57,-99,114,124);g.restore()}return}
 const w=rigMotion.weight,ph=rigMotion.phase*Math.PI*2,cast=heroAnim.cast,ct=cast?cast.elapsed/cast.duration:0,spell=cast?(ct<.45?ct/.45:ct<.68?1:Math.max(0,(1-ct)/.32)):0,nearFoot=gaitAt(rigMotion.phase),farFoot=gaitAt(rigMotion.phase+.5),bodyY=Math.max(hipDrop(nearFoot),hipDrop(farFoot),4*w)+1.2*w*Math.cos(ph*2),armSwing=.135*Math.sin(ph)*w,blink=(rigMotion.clock%4.7)>4.55;face=cast?cast.face:rigMotion.turn;
 g.save();g.translate(x,y+22);g.scale(face*.30,.30);g.translate(-170,-487);rigLeg('far',farFoot,bodyY);rigLeg('near',nearFoot,bodyY);
 const body=()=>{g.translate(0,bodyY);rigPivot(180,345,.012*Math.sin(ph)*w-.012*spell)};
 // Keep the chin over the scarf and let the gaze counter the torso sway.
 const head=()=>{
  body();
  g.translate(-14,3);
  rigPivot(205,184,-.012*Math.sin(ph)*w+.003*Math.sin(2*ph)*w);
 };
 const arms=(near)=>{body();rigPivot(near?137:245,near?210:212,(near?armSwing:-armSwing)-(near?1.03:.35)*spell)};
 const skip=/^(thigh|calf|boot)_/;
 for(const q of heroRigData){const n=q.name;if(skip.test(n)||n==='star_brooch')continue;let tr=body;
 if(n==='hair_back'||n==='hair_front'||n==='face_neck')tr=head;
 if(n.startsWith('upperarm_')||n.startsWith('forearm_')||n.startsWith('hand_'))tr=()=>arms(n.endsWith('near'));
 if(n==='coat_panel_near'||n==='coat_panel_far'||n==='skirt')tr=()=>{body();rigPivot(180,280,.015*Math.sin(ph+.6)*w)};
 if(n==='scarf_tail')tr=()=>{body();rigPivot(170,196,.035*Math.sin(ph-.7)*w)};
 if(n==='satchel'||n==='bag_strap')tr=()=>{body();rigPivot(170,200,-.02*Math.sin(ph)*w)};
 if(n.startsWith('eye_')||n.startsWith('brow_'))continue;
 if(n==='mouth'){g.save();head();drawExpression(blink);g.restore();continue}
 drawRigPart(n,tr);
 }
 g.restore();
}
return drawLayeredHero;
}
const drawLayeredHero=makeHeroRenderer(g);
function preparePortrait(){
 if(!ready(rigAtlas))return;
 const portrait=document.createElement('canvas');
 portrait.width=360;portrait.height=510;
 const ctx=portrait.getContext('2d');
 ctx.scale(1/.30,1/.30);
 makeHeroRenderer(ctx)(54,126,1);
 const url=portrait.toDataURL();
 portraits['你']=url;
 $('.status img').src=url;
}
drawAnimatedHero=drawLayeredHero;
const rigUpdate=update;update=function(dt){const x=p?.x||0,y=p?.y||0;rigUpdate(dt);rigStep(dt,(p?.x||0)-x,(p?.y||0)-y)};
const rigBegin=beginStage;beginStage=function(...args){rigMotion.phase=0;rigMotion.weight=0;rigMotion.turn=1;rigMotion.dx=1;rigMotion.dy=0;rigBegin(...args)};
