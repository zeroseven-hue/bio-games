import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
function boot(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!gl)return;
 const render=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
 const scene=new T.Scene(), cam=new T.OrthographicCamera(-3,3,3,-3,.1,40);
 cam.position.z=12;
 const {sin,cos,PI}=Math, clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>clamp(x)**2*(3-2*clamp(x));
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};

 // HDR cards are reflected in the curved lens and metal trim.
 const env=new Float32Array(512*256*4);
 for(let j=0;j<256;j++)for(let i=0;i<512;i++){
  const u=i/512,v=j/256,k=(j*512+i)*4;
  const boxLight=(x,y,w,h)=>Math.max(0,Math.min(1,2-Math.max(Math.abs((u-x)/w),Math.abs((v-y)/h))*1.7));
  const strip=boxLight(.86,.64,.022,.14)*5+boxLight(.66,.76,.11,.024)*7+boxLight(.54,.57,.025,.12)*3;
  const warm=boxLight(.39,.66,.065,.21)*7,cool=boxLight(.12,.57,.055,.14)*6;
  for(let c=0;c<3;c++)env[k+c]=.055+.29*v+strip+warm*[1,.51,.18][c]+cool*[.1,.83,1][c];env[k+3]=1
 }
 const studio=new T.DataTexture(env,512,256,T.RGBAFormat,T.FloatType);
 studio.mapping=T.EquirectangularReflectionMapping;studio.needsUpdate=true;scene.environment=studio;
 scene.environmentIntensity=.76;
 const light=(hex,power,x,y,z)=>{const l=new T.DirectionalLight(hex,power);l.position.set(x,y,z);scene.add(l);return l};
 const key=light(0xffedd4,1.94,-4,7,5);
 light(0xffb453,2.68,-4,3,-4);light(0x81fff1,2.05,4,2,-3);
 scene.add(new T.HemisphereLight(0xd0eaff,0xe39c75,.72));
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap;
 key.castShadow=true;key.shadow.mapSize.set(768,768);
 Object.assign(key.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:3,far:16});
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.019;key.shadow.bias=-.00028;
 const grain=new Uint8Array(256*256*4);let seed=873;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<grain.length;i+=4){
  const speck=rand()<.006;
  grain[i]=grain[i+1]=grain[i+2]=speck?99:212+rand()*43;grain[i+3]=255;
 }
 const noise=new T.DataTexture(grain,256,256);noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
 function finish(color,metalness,roughness,textured=true){
  return new T.MeshStandardMaterial({color,metalness,roughness,roughnessMap:textured?noise:null,map:textured?noise:null});
 }
 const white=finish(0xfbe3cc,.24,.38),orange=finish(0xff680d,.26,.3),gold=finish(0xffb22c,.67,.28),
 dark=finish(0x384047,.62,.4),steel=finish(0xb4babe,.89,.27),black=finish(0x121922,.35,.44),
 green=finish(0x00af72,.39,.29),rubber=finish(0x38302d,.06,.72);
 const lit=color=>new T.MeshBasicMaterial({color}),mint=lit(0x72ffda),yellow=lit(0xffe569);
 const meshes=new Map();
 function shape(p,kind,args,m,x,y,z){
  let id=kind.name+args.join('/');
  if(!meshes.has(id))meshes.set(id,new kind(...args));
  let o=new T.Mesh(meshes.get(id),m);o.castShadow=o.receiveShadow=!!m.isMeshStandardMaterial;p.add(o);o.position.set(x,y,z);return o
 }
 const box=(p,m,x,y,z,w,h,d,r=.04)=>shape(p,RoundedBoxGeometry,[w,h,d,Math.max(w,h,d)>1?5:2,r],m,x,y,z);
 const ball=(p,m,x,y,z,r)=>shape(p,T.SphereGeometry,[r,20,14],m,x,y,z);
 const tube=(p,m,x,y,z,r,h,b=r)=>shape(p,T.CylinderGeometry,[r,b,h,24],m,x,y,z);
 const cross=(p,x,y,z,s)=>{box(p,green,x,y,z,s,s*.38,.065);box(p,green,x,y,z+.001,s*.38,s,.065)};
 const root=group(scene), chest=group(root,0,-.65), head=group(root,0,.86);
 box(chest,black,0,-.14,0,1.24,1.4,.92,.36);
 box(chest,white,0,.08,0,1.57,1.03,1.17,.36);
 cross(chest,0,.05,.595,.5);
 box(chest,orange,0,-.63,0,1.39,.29,1.01,.11);
 box(chest,dark,0,-.63,.52,.54,.34,.13);box(chest,gold,0,-.63,.61,.37,.19,.06);

 function halo(parent,x,y,z,color,size,opacity){
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const p=tile.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'white');g.addColorStop(.23,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');
  p.fillStyle=g;p.fillRect(0,0,64,64);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tile),color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));
  parent.add(sprite);sprite.position.set(x,y,z);sprite.scale.setScalar(size);return sprite;
 }
 function screw(p,x,y,z,r){
  tube(p,black,x,y,z,r,.042).rotation.x=PI/2;
  tube(p,steel,x,y,z+.021,r*.74,.032).rotation.x=PI/2;
  box(p,black,x,y,z+.039,r*.98,r*.23,.009,.003).rotation.z=.68
 }
 // The helmet and visor share a rounded, convex profile.
 box(head,white,0,.01,0,2.57,2.14,2.04,.97);
 box(head,dark,0,-.12,.5,2.48,1.64,1.16,.57);
 box(head,white,0,-.12,.57,2.455,1.605,1.16,.56);
 box(head,black,0,-.12,.61,2.32,1.46,1.18,.55);
 box(head,white,0,.795,.93,.70,.49,.19,.092);
 cross(head,0,.785,1.046,.38);
 tube(chest,steel,0,.52,0,.47,.18);
 for(let i=0;i<3;i++)tube(chest,black,0,.52+i*.069,0,.49,.045);
 box(chest,dark,0,-.32,.535,.46,.105,.06,.035);
 for(const i of [-1,0,1])box(chest,mint,i*.123,-.32,.575,.085,.047,.014,.005);
 const antenna=group(head,.73,.78,-.14);
 tube(antenna,dark,0,.31,0,.046,.64);tube(antenna,gold,0,.11,0,.11,.2);
 ball(antenna,gold,0,.64,0,.157);ball(antenna,yellow,0,.67,.052,.124);
 halo(antenna,0,.66,.155,0xffb30a,.88,.9);
 tube(antenna,steel,0,.46,0,.066,.12);
 const face=document.createElement('canvas');face.width=512;face.height=256;
 const pen=face.getContext('2d'),tex=new T.CanvasTexture(face);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;

 const visorGeo=new T.PlaneGeometry(2.26,1.39,52,36);
 const pos=visorGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const u=pos.getX(i)/1.13,v=pos.getY(i)/.695;
  const x=u*1.13*Math.sqrt(1-.29*v**4),y=v*.695*Math.sqrt(1-.21*u**4);
  pos.setXYZ(i,x,y,.14-.12*u*u-.08*v*v-.081*(u**6+v**6))
 }
 visorGeo.computeVertexNormals();
 const glass=finish(0x051117,.42,.155,false);
 glass.emissive.setHex(0xffffff);glass.emissiveMap=tex;glass.emissiveIntensity=1.16;

 // Two long softboxes and a blue rim reflected by the curved visor.
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
   'vec3 R=reflect(vec3(0.,0.,-1.),normal);',
   'vec2 q=vec2(R.x+R.y*.36,R.y-R.x*.12);',
   'float band=(1.-smoothstep(.055,.085,abs(q.y-.29)))*(1.-smoothstep(.26,.42,abs(q.x+.29)));',
   'float rim=(1.-smoothstep(.025,.058,abs(q.x-.43)))*(1.-smoothstep(.07,.34,abs(q.y-.27)));',
   'outgoingLight+=vec3(.11,.151,.19)*band*max(0.,q.y+.18)+vec3(.09,.13,.16)*rim;',
   '#include <opaque_fragment>'
  ].join('\n'))
 };
 const visor=new T.Mesh(visorGeo,glass);visor.position.set(0,-.12,1.183);head.add(visor);
 const limbs=[];
 for(const s of [-1,1]){
  for(const [x,r,h,m] of [[1.17,.61,.24,dark],[1.3,.55,.22,orange],[1.43,.4,.08,gold],[1.48,.314,.06,black],[1.516,.235,.025,mint],[1.535,.186,.025,dark],[1.55,.132,.03,steel]])tube(head,m,x*s,0,0,r,h).rotation.z=PI/2;
  for(const y of [-.67,.43])screw(head,s*.977,y,1.063,.062);
  for(let k=0;k<3;k++)box(chest,dark,s*(.43+k*.086),.264,.547,.04,.124,.06,.012).rotation.z=-s*.35;
  for(let k=0;k<3;k++)box(head,dark,s*(.47+k*.11),.744,.956-k*.022,.046,.104,.04,.01).rotation.z=-s*.35;
  box(head,orange,.72*s,-.85,.905,.22,.1,.11);
  box(chest,orange,s*.538,-.63,.423,.265,.37,.27,.061);
  box(chest,black,s*.538,-.627,.567,.128,.16,.028,.024);
  screw(chest,s*.526,-.65,.59,.038);
  box(chest,orange,.48*s,-.08,.58,.14,.055,.04).rotation.z=s*.65;

  for(let k=0;k<2;k++){
   box(head,orange,s*(.766+k*.096),.608,.938-k*.057,.051,.148,.042,.015).rotation.z=-s*.64;
  }
  tube(head,steel,s*1.22,0,0,.616,.053).rotation.z=PI/2;
  for(let i=0;i<6;i++){
   const a=i*PI/3;
   tube(head,black,s*1.483,.355*cos(a),.355*sin(a),.029,.025).rotation.z=PI/2
  }
  const leg=group(chest,.42*s,-.78,0);
  tube(leg,black,0,-.22,0,.24,.53);box(leg,white,0,-.48,.14,.68,.64,.88,.23);
  box(leg,dark,0,-.78,.12,.68,.23,.85,.11);box(leg,mint,0,-.76,.552,.33,.08,.04);
  const jet=group(leg,0,-.9,0);
  tube(leg,steel,0,-.87,0,.233,.105,.186);
  tube(jet,mint,0,-.081,0,.16,.16,.08);
  halo(jet,0,-.115,.13,0x00ffc8,.86,.78);
  halo(jet,0,-.22,.12,0x42faff,.47,.95);
  box(leg,orange,s*.303,-.51,.21,.13,.3,.3,.06);
  screw(leg,s*.19,-.47,.568,.051);

  tube(leg,steel,0,-.19,0,.255,.065);
  box(leg,black,0,-.67,.528,.51,.052,.044,.02);
  for(let k=0;k<2;k++)box(leg,orange,-s*(.134-k*.088),-.48,.578,.059,.172,.024,.009).rotation.z=-s*.47;
  const upper=group(chest,.77*s,.2,0);
  ball(upper,dark,0,0,0,.29);tube(upper,white,0,-.32,0,.285,.46,.225);tube(upper,orange,0,-.44,0,.26,.11);
  const elbow=group(upper,0,-.69,0);ball(elbow,black,0,0,0,.23);
  box(elbow,white,0,-.36,0,.54,.59,.59,.18);tube(elbow,steel,0,-.63,0,.285,.12);
  tube(elbow,orange,0,-.53,0,.297,.076);
  tube(elbow,black,0,-.711,0,.212,.094);
  box(elbow,orange,0,-.357,.284,.216,.132,.043,.022);
  const palm=group(elbow,0,-.79,0);
  ball(palm,dark,0,0,0,.28);
  box(palm,rubber,0,.1,0,.56,.52,.36,.15);
  const fingers=[];
  for(let i=0;i<4;i++){
   const f=group(palm,(i-1.5)*.138,.24,0);
   box(f,dark,0,.1,0,.137,.25,.16,.061);
   const tip=group(f,0,.214,0);box(tip,rubber,0,.085,0,.134,.205,.15,.063);
   fingers.push({f,tip,i});
  }
  const thumb=group(palm,-s*.232,.048,.09);box(thumb,rubber,0,.14,0,.21,.37,.23,.09);
  limbs.push({s,upper,elbow,palm,leg,jet,fingers,thumb});
 }
 // Crossed forged jaws share a pin. The hand closes around the insulated grips.
 const tool=group(limbs[0].palm,0,.62,.24),jaws=[];
 const cutPoint=new T.Vector3(-1.345,-.115,1.466);
 const gripOffset=new T.Vector3(0,.93,.24).applyEuler(new T.Euler(.09,.23,0));
 const gripTarget=cutPoint.clone().sub(gripOffset);
 const profile=new T.Shape();
 profile.moveTo(-.044,.03);profile.lineTo(.13,.12);
 profile.bezierCurveTo(.183,.32,.134,.55,.016,.765);
 profile.lineTo(-.033,.53);profile.lineTo(-.044,.03);
 const forging=new T.ExtrudeGeometry(profile,{depth:.064,steps:1,bevelThickness:.019,bevelSize:.014,bevelSegments:2,curveSegments:12});
 for(const s of [-1,1]){
  const blade=group(tool);jaws.push(blade);
  const jaw=new T.Mesh(forging,steel);
  jaw.position.z=s*.058-.032;jaw.scale.x=s; jaw.castShadow=jaw.receiveShadow=true;blade.add(jaw);
  box(blade,dark,-s*.066,-.184,0,.134,.425,.131,.037).rotation.z=-s*.225;
  box(blade,orange,-s*.105,-.53,0,.159,.618,.185,.073);
  for(let i=0;i<4;i++)box(blade,rubber,-s*.105,-.46-i*.082,.084,.113,.025,.021,.009);
  box(blade,black,-s*.105,-.814,0,.149,.069,.168,.033)
 }
 screw(tool,0,0,.256,.076);
 tube(tool,dark,0,0,.08,.17,.21).rotation.x=PI/2;
 tube(tool,steel,0,0,.205,.112,.08).rotation.x=PI/2;
 const cable=group(scene,-.71,-.3,2.08),halves=[];
 for(const s of [-1,1]){
  const half=group(cable);
  tube(half,orange,s*.042,0,0,.049,.084).rotation.z=PI/2;
  tube(half,gold,s*1.154,0,0,.087,2.172).rotation.z=PI/2;
  tube(half,steel,s*.185,0,0,.12,.17).rotation.z=PI/2;halves.push(half)
 }
const flash=halo(cable,0,0,.33,0xffbf38,1.34,0);
 const sparks=Array.from({length:12},()=>box(cable,yellow,0,0,.3,.043,.22,.034));

 const down=new T.Vector3(0,-1,0),V=(...a)=>new T.Vector3(...a);
 function reach(l,target,bend,tilt,curl){
  const {upper,elbow,palm,s,fingers,thumb}=l;
  const start=upper.getWorldPosition(V()),axis=target.clone().sub(start);
  const d=Math.min(1.479,axis.length());axis.normalize();
  const a=(.69**2-.79**2+d*d)/(2*d);
  const side=bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const mid=start.clone().addScaledVector(axis,a).addScaledVector(side,Math.sqrt(Math.max(0,.69**2-a*a)));
  const aim=(obj,q)=>obj.quaternion.copy(obj.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));
  aim(upper,new T.Quaternion().setFromUnitVectors(down,mid.clone().sub(start).normalize()));
  aim(elbow,new T.Quaternion().setFromUnitVectors(down,target.clone().sub(mid).normalize()));
  aim(palm,new T.Quaternion().setFromEuler(new T.Euler(.09,-s*.23,tilt)));
  for(const {f,tip,i} of fingers){
   f.rotation.set(curl*1.38,0,(1.5-i)*.15*(1-curl));tip.rotation.x=curl*1.63;
  }
  thumb.rotation.set(.4+curl*.41,0,s*(.74-curl*1.48));
 }
 let lastFace='';
 function expression(mode,t,energy){
  const blink=(t+(['cut','wrong','good'].includes(mode)?1:0))%3.2;
  const open=1-.962*(ease((blink-.55)/.091)-ease((blink-.65)/.149));
  const bad=mode==='wrong',sad=mode==='lost',happy=mode==='good',win=mode==='win',cut=mode==='cut';
  const gaze= Math.round(cut?-12*ease(t/.23):mode==='wave'?7*sin(t*2+.8):4*sin(t*2.5));
  const id=gaze+mode+':'+Math.round(open*12)+':'+Math.round(energy*14);
  if(id===lastFace)return;lastFace=id;
  pen.shadowBlur=0;pen.fillStyle='#000';pen.fillRect(0,0,512,256);
  pen.fillStyle="rgba(140,220,255,.09)";pen.beginPath();pen.ellipse(130,26,112,12,-.16,0,PI*2);pen.fill();
  pen.fillStyle=pen.strokeStyle=pen.shadowColor=bad?'#ffc13e':sad?'#6aedff':'#50ffbf';
  pen.shadowBlur=24;pen.lineCap='round';pen.lineWidth=14;
  const arc=(a,b,c,d,e,f)=>{pen.beginPath();pen.moveTo(a,b);pen.quadraticCurveTo(c,d,e,f);pen.stroke()};
  for(const s of [-1,1]){
   pen.save();pen.translate(256+s*102,104);pen.scale(1,open);
   if(win){
    pen.beginPath();for(let i=0;i<10;i++){let u=i*PI/5-PI/2,r=i%2?25:54;pen.lineTo(cos(u)*r,sin(u)*r)}pen.closePath();pen.fill()
   }else if(sad)arc(-46,0,0,42,46,0);
   else if(happy&&s===1&&energy>.25)arc(-43,12,0,-42,43,12);
   else{
    pen.beginPath();pen.ellipse(0,6,bad?41:39,47+energy*8,0,0,PI*2);pen.fill();
    if(!bad){pen.save();pen.shadowBlur=0;pen.fillStyle='#031b20';pen.beginPath();pen.ellipse(-s*9+gaze,cut?8:-5,19,29,0,0,PI*2);pen.fill();pen.restore()}
    if(bad){pen.save();pen.shadowBlur=0;pen.fillStyle="#130e06";pen.beginPath();pen.ellipse(gaze,-1,14,23,0,0,PI*2);pen.fill();pen.restore();arc(-30,-48,0,-76,30,-48)}
    if(cut||mode==='focus'){
     pen.save();pen.fillStyle='#000';pen.shadowBlur=0;pen.beginPath();pen.moveTo(-53,-90);pen.lineTo(53,-90);pen.lineTo(53,-32-24*s);pen.lineTo(-53,-32+24*s);pen.fill();pen.restore();
     arc(-46,-37+21*s,0,-37,46,-37-21*s)
    }
   }
   pen.restore()
  }
  if(bad){pen.beginPath();pen.ellipse(256,199,22,20+energy*12,0,0,PI*2);pen.stroke()}
  else if(sad)arc(216,212,256,169,296,212);
  else if(win||happy){pen.beginPath();pen.moveTo(200,178);pen.lineTo(312,178);pen.quadraticCurveTo(256,285,200,178);pen.fill();pen.save();pen.shadowBlur=0;pen.fillStyle='#0b4444';pen.beginPath();pen.moveTo(213,186);pen.lineTo(299,186);pen.quadraticCurveTo(256,253,213,186);pen.fill();pen.restore()}
  else arc(222,186,256,208,290,186);
  tex.needsUpdate=true
 }
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function pose(mode,t){
  const cue=(a,b)=>ease((t-a)/(b-a));
  const wave=mode==='wave',win=mode==='win',sad=mode==='lost',good=mode==='good',bad=mode==='wrong',cut=mode==='cut';
  const up=win||good,cheer=cue(.09,.39)-.26*cue(.47,.63)+.26*cue(.64,.85);
  const cycle=t%5.8;
  const salute=wave?ease((cycle-.08)/.44)-ease((cycle-2)/.5):0;
  const shock=bad?cue(.03,.31):0,slump=sad?cue(.08,.84):0;
  const snap=cut?cue(.12,.48)-cue(.92,1.36):0;
  const squeeze=cut?cue(.456,.612)-cue(.97,1.31):0;
  const brace=cut?cue(.04,.19)-cue(.19,.43):0;
  const recoil=cut?cue(.615,.717)-cue(.717,1.08):0;
  const bob=sin(t*3);
  const victory=win?cheer:0;
  const hero=wave?ease((cycle-2.1)/.73)-ease((cycle-4.71)/1.03):0;
  const lift=win?.105*sin(Math.max(0,t-.8)*5):0;
  const energy=up?cheer:bad?shock:cut?snap:salute;
  root.position.y=.052*bob+(up?.22*cheer-.1*sin(PI*cue(0,.16)):0)+shock*.09-.17*slump+lift;
  root.rotation.y=wave?.19+.16*sin(t*2)+hero*.19:.07*bob;
  root.position.x=wave?.055*sin(t*2.1):0;
  chest.rotation.z=.04*bob-.09*salute+(good?.14*cheer:0)+victory*.075*sin(t*6);
  head.rotation.set(.052*sin(t*3-.43)+.32*slump+.15*snap-.09*shock, -.31*(cut?cue(.025,.26)-cue(.87,1.18):0)-.18*hero+.12*sin(t*2.3)-.09*salute,-.15*salute-.18*hero+.1*energy+.09*slump+.08*shock*sin(t*19)*Math.exp(-1.7*t));
  antenna.rotation.z=-.35-.11*sin(t*4)-.12*energy+.09*sin(t*12)*energy-.91*slump;
  expression(hero>.54?'focus':mode,t,energy);
  tool.visible=cut||wave||mode==='focus';
  cable.visible=cut&&t<1.27;
  for(const l of limbs){
   const s=l.s;
   l.upper.position.y=.2+.26*victory+.14*shock;
   l.leg.rotation.x=hero*(s>0?-.68:.45)+.06+s*.21*sin(t*2.6)+.14*energy;
   l.leg.rotation.z=s*(.17+.18*energy+.19*hero);
   l.jet.scale.y=1.03+.108*sin(23*t+s)+.07*sin(31*t)+energy*.21;
   let goal=V(s*1.31,-1.24+.08*bob,.61), tilt=-s*.65,curl=.65,bend=V(s,-.8,-.4);
   if(up){
    if(win)goal.lerp(V(s*(1.71+.12*sin(t*5)),1.13+.23*cheer+lift,.42),cheer);
    else if(s===1)goal.lerp(V(1.7,.77+.32*cheer,.41),cheer);
    else goal.lerp(V(-.62,-.58,1.03),cheer);
    tilt=-s*.24*cheer;curl=.97;
   }else if(bad){
    goal.lerp(V(s*1.23,.48+.055*sin(t*14)*Math.exp(-1.5*t),.83),shock);tilt=s*.39;curl=.24;
   }else if(sad&&s===1){
    goal.lerp(V(.81+.17*sin(t*3),.15,1.06),slump);tilt=.8;curl=.54
   }else if(wave&&s===1){
    goal.lerp(V(1.84+.14*sin(t*10),.34+.1*sin(t*5),.53),salute);
    tilt=-.52+salute*(.43+.53*sin(t*10-.52));curl=.6*(1-salute);
    goal.lerp(V(1.15,-.61,1.34),hero);tilt-=hero*.33;curl*=1-hero*.87;
   }else if(s===-1&&tool.visible){
    goal.set(-1.66,-.61+.06*bob,.66).lerp(gripTarget,snap);
    goal.lerp(V(-1.76,.115,.89),hero);
    goal.y+=brace*.15-recoil*.09;
    tilt=.21*(1-snap)+recoil*.19+hero*.1;curl=.94;
   }else if(cut){
    goal.lerp(V(.82,-.73,1.32),snap);curl=.81;tilt=-.45
   }
   reach(l,goal,bend,tilt,curl)
   // Wrap each finger around the moving handle instead of closing a generic fist.
   if(s<0&&tool.visible){
    for(const {f,tip,i} of l.fingers){
     f.position.set(-.27-.05*(1-squeeze),.32-i*.129,.105);
     f.rotation.set(1.04+.12*squeeze,0,-1.44,'ZXY');
     tip.rotation.set(.65+.33*squeeze,0,0);
    }
    l.thumb.position.set(.265,.02,.17);
    l.thumb.rotation.set(.67,.18,.48+.4*squeeze);
   }else{
    for(const {f,i} of l.fingers){f.position.set((i-1.5)*.138,.24,0);f.rotation.set(1.38*curl,0,(1.5-i)*.14*(1-curl),'XYZ')}
    l.thumb.position.set(-s*.232,.048,.09)
   }
   if(wave&&s>0){
    for(const {f,i,tip} of l.fingers){
     f.rotation.x+=salute*(.21+.17*sin(10*t-.32*i));
     tip.rotation.x+=salute*(.25+.2*sin(10*t-.32*i-.5))
    }
   }
  }
  const spread=cut?.337-.332*squeeze:.24+.033*sin(t*2.8);
  jaws.forEach((j,i)=>j.rotation.z=(i?-1:1)*spread);
  // Inverse kinematics brings the jaw throat to a stationary cable.
  cable.position.copy(cutPoint);
  const release=cue(.61,1.22);
  flash.material.opacity=cue(.582,.621)*(1-cue(.621,.786));
  halves.forEach((h,i)=>{
   const s=i?1:-1;
   h.position.x=s*(release*1.94);h.position.y=-.98*release+.25*sin(release*PI);
   h.rotation.z=s*release*.25;h.scale.y=cue(.03,.18)*(1-release);
  });
  sparks.forEach((v,i)=>{
   const q=cue(.607,1.04),angle=i*2.4;
   v.visible=q>0&&q<1;v.position.set(cos(angle)*q*(.85+i*.055),sin(angle)*q*1.18-q*q*.42,.36);
   v.rotation.z=angle-PI/2;v.scale.setScalar(1-q)
  })
 }


 // Retain the previous joint transforms to ease into new game states.
 const joints=[];
 root.traverse(o=>{if(o.isGroup)joints.push({o,q:o.quaternion.clone(),v:o.position.clone()})});
 function remember(){for(const {o,q,v} of joints){q.copy(o.quaternion);v.copy(o.position)}}
 function blend(t){const remaining=1-ease(t/.16);if(remaining>0)for(const {o,q,v} of joints){o.quaternion.slerp(q,remaining);o.position.lerp(v,remaining)}}
 const $=s=>document.querySelector(s);
 let mode='',host=null,begin=0,last=0;
 function mount(){
  const screen=$('.screen.active');
  if(!screen)return;
  let next,slot;
  if(screen.id==='screen-setup'){
   slot=screen.querySelector($('.brief').hidden?'.bot':'.scene');next='wave'
  }else if(screen.id==='screen-result'){
   next=screen.classList.contains('victory')?'win':'lost';
   slot=screen.querySelector(next==='win'?'.medal':'.recovery')
  }else{
   const feedback=screen.querySelector('.feedback-box:not(.hidden)');
   slot=feedback||screen.querySelector('.q-meta');
   next=!feedback?'focus':feedback.classList.contains('err')?'wrong':
    screen.classList.contains('secured')||screen.querySelector('.wire-card.active-turn.cut')?'cut':'good'
  }
  if(!slot||host===slot&&mode===next)return;
  if(host)remember();host?.classList.remove('live-rig');host=slot;mode=next;
  canvas.className='robot3d '+mode;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',({wave:'揮手出動',focus:'準備拆彈',good:'答對歡呼',wrong:'驚訝抱頭',cut:'剪斷線路',win:'舉手慶祝',lost:'低頭擦汗'})[mode]);
  slot.prepend(canvas);slot.classList.add('live-rig');begin=performance.now();last=-100;
 }
 const watch=new MutationObserver(mount);
 for(const node of document.querySelectorAll('.screen,.brief,.feedback-box,#wires-container')){
  watch.observe(node,{attributeFilter:['class','hidden'],childList:node.id==='wires-container'})
 }
 mount();
 function frame(now){
  requestAnimationFrame(frame);
  if(!host||document.hidden||now-last<14)return;
  if(now-begin>4000 && mode!=='wave' && now-last<31)return;
  if(reduce.matches&&last>begin)return;
  last=now;
  const size=Math.min(768,Math.max(160,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio*1.3))));
  if(canvas.width!==size)render.setSize(size,size,false);
  const time=reduce.matches?(mode==='cut'?.56:1.1):Math.max(0,(now-begin)/1000);
  pose(mode,time);blend(time);
  const portrait=mode==='focus'||mode==='good'||mode==='wrong'||mode==='lost'||mode==='win';
  const span=portrait?2.85:mode==='cut'?2.84:3;
  cam.left=cam.bottom=-span;cam.right=cam.top=span;cam.position.y=0;
  cam.updateProjectionMatrix();render.render(scene,cam)
 }
 canvas.addEventListener('webglcontextlost',()=>{watch.disconnect();host?.classList.remove('live-rig');canvas.remove()});
 requestAnimationFrame(frame)
}
boot()






