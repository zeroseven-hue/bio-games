// Presentation only. All timings follow the active game loop.
const patrolFX = (() => {
  const sectors = [
    ["翡翠星環", "#54ffe2", "#006674"],
    ["紫晶碎星帶", "#e5b5ff", "#782ec6"],
    ["日冕風暴", "#ffd588", "#bf4621"],
    ["極光冰原", "#a5ecff", "#106eff"]
  ];
  let zone, age, impact, damage, elapsed = 0;
  function start(index, count) {
    document.getElementById("patrol-prize")?.remove();
    zone = sectors[Math.floor(index / 5) % sectors.length];
    age = 0;
    impact = damage = null;
    const route = document.getElementById("sector-route");
    route.style.setProperty("--signal", isBossWave ? "#ffd490" : zone[1]);
    route.textContent = isBossWave ? "母艦核心" : zone[0];
    const base = index - index % 5;
    for(let i = base; i < Math.min(base + 5,count); i++) {
      const dot = document.createElement("i");
      dot.className = i < index ? "passed" : i === index ? "active" : "";
      route.append(dot);
    }
    route.title = "第 " + (index+1) + " / " + count + " 題";
  }
  function tick(dt) {
    elapsed += dt;
    age += dt;
  }
  function polygon(color, points) {
    ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    ctx.fill();
  }
  function oval(x,y,w,h,color) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
    ctx.fillStyle=color;
    ctx.fill();
  }
  function backdrop() {
    if (!zone) return;
    ctx.save();
    const t = reducedMotion ? 0 : elapsed/1000;
    const light = ctx.createLinearGradient(0,0,0,ch);
    light.addColorStop(0,"#05092900");
    light.addColorStop(.7,(isBossWave ? "#b01c53" : zone[2])+"88");
    light.addColorStop(1,"#02103233");
    ctx.fillStyle=light;
    ctx.fillRect(0,0,cw,ch);
    // Two depths of slowly drifting basalt and reflective facets.
    for(let i=0;i<(zone===sectors[1]?13:7);i++){
      ctx.save();
      const size = i%3===0 ? 1 : .43;
      ctx.translate(((i*.382*cw+t*size*10)%(cw+64))-32,ch*(.39+(i*.283)% .48)+6*Math.sin(i+t*.45));
      ctx.scale(size,size);
      ctx.rotate(i+t*.07);
      ctx.globalAlpha=.46;
      polygon("#091432",[-20,-7,-7,-18,11,-15,22,1,14,16,-8,14]);
      polygon("#536498",[-20,-7,-7,-18,11,-15,3,-8,-6,1]);
      polygon("#273761",[3,-8,11,-15,22,1,14,16,12,3]);
      polygon(zone[1],[-20,-7,-7,-18,11,-15,-6,-15]);
      ctx.restore();
    }
    if (isBossWave) motherShip(t);
    ctx.restore();
  }
  function motherShip(t) {
    const enter = reducedMotion ? 1 : Math.min(1,age/950);
    const size = Math.min(cw/510,ch/370,1.55);
    ctx.translate(cw/2,ch*.55 - (1-enter)**3*ch*.75 + Math.sin(t*1.7)*3);
    ctx.scale(size,size);
    const defeat = impact && !reducedMotion ? Math.min(1,(elapsed-impact.time)/550) : 0;
    ctx.globalAlpha=(.62+Math.cos(t)*.04)*(1-defeat);
    const shell=ctx.createLinearGradient(0,-52,0,45);
    shell.addColorStop(0,"#fc96b2"); shell.addColorStop(.25,"#8346a6");
    shell.addColorStop(.55,"#241944"); shell.addColorStop(1,"#120e38");
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      ctx.translate(55*defeat,0);
      // Swept dorsal fins, articulated feelers and luminous gill plates.
      for(let i=0;i<3;i++){
        ctx.beginPath();
        ctx.moveTo(22+i*21,8);
        ctx.bezierCurveTo(35+i*27,69,108+i*19,16+Math.sin(t*2+i)*12,126+i*24,56-i*14);
        ctx.strokeStyle=i===1?"#ff79ac":"#351a57";
        ctx.lineWidth=i===1?3:7;
        ctx.stroke();
      }
      polygon(shell,[0,-41,47,-28,109,-22,198,-48,167,-7,96,21,45,14,0,52]);
      polygon("#f595bc",[41,-28,109,-22,198,-48,111,-16]);
      polygon("#271942",[41,-18,117,-9,179,-33,116,5,42,12]);
      for(let i=0;i<6;i++){
        const x=54+i*15;
        polygon("#ff907b",[x,-9,x+10,-9,x+4,-3,x-3,-3]);
      }
      polygon("#aa528e",[8,-26,55,-50,40,-12,24,29]);
      polygon("#ffd1a3",[55,-50,44,-18,36,-13]);
      ctx.restore();
    }
    oval(0,0,43,40,shell);
    oval(0,0,34,26,"#180e32");
    ctx.shadowColor="#ff4367";ctx.shadowBlur=14;
    oval(0,0,28,17,"#ff587f");
    oval(0,0,16,16,"#ffdb87");
    oval(Math.sin(t)*4,0,6,15,"#331039");
    oval(-7,-7,4,4,"#fff");
  }
  function ship() {
    const charge=elapsed-(impact?.time ?? -1000);
    if(combo<2 && charge>600) return;
    ctx.save();
    const gold=combo>=3;
    const glow=gold?"#ffca4e":"#6ffaff";
    if(combo>=2){
      const spread=reducedMotion?1:Math.min(1,charge/300);
      for(const side of [-1,1]){
        ctx.save();
        ctx.scale(side*(.6+.4*spread),1);
        const x=combo>=4?48:gold?39:31;
        polygon("#10264b",[6,1,x,-14,x-6,17,8,20]);
        polygon(gold?"#ff9e24":"#12a7db",[9,2,x,-14,x-11,9,12,14]);
        polygon("#f4ffff",[9,2,x,-14,x-5,-8]);
        polygon(glow,[x-8,10,x-2,0,x-5,20,x-14,22]);
        ctx.shadowBlur=9;ctx.shadowColor=glow;
        polygon(glow,[18,12,25,12,21,30+(reducedMotion?0:Math.sin(elapsed/65)*4)]);
        if(combo>=4) polygon("#fff3ac",[34,15,51,5,41,19,29,23]);
        ctx.restore();
      }
    }
    if(!reducedMotion && charge<580){
      ctx.globalAlpha=1-charge/580;
      ctx.strokeStyle=glow;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(0,0,20+charge*.12,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  function burst(enemy) {
    impact={enemy,time:elapsed};
    const hud=document.getElementById("hud-combo");
    hud.classList.remove("charged");
    void hud.offsetWidth;
    hud.classList.add("charged");
  }
  function fracture() {
    damage={time:elapsed,x:player.x,y:player.y};
    requestAnimationFrame(()=>{
      const hint=document.getElementById("hint-banner");
      if(damage && hint.offsetHeight) damage.y=Math.max(46,hint.offsetTop-12);
    });
  }
  function sparks() {
    if(reducedMotion) return;
    for(const effect of [impact,damage]){
      if(!effect) continue;
      const p=(elapsed-effect.time)/590;
      if(p>=1) continue;
      const broken=effect===damage;
      const origin=broken?effect:effect.enemy;
      ctx.save();
      ctx.translate(origin.x,origin.y);
      ctx.globalAlpha=1-p;
      const count=broken?10:18;
      for(let i=0;i<count;i++){
        ctx.save();
        ctx.rotate(i*2*Math.PI/count);
        ctx.translate((broken?27:5)+(1-(1-p)**3)*(36+i%4*14),0);
        ctx.rotate(p*(i%4-2));
        polygon(broken?"#82eaff":i%2?origin.theme:"#ffeaa3",broken?[0,-9,4,0,0,9,-5,-4]:[-9,-2,9,0,-4,3]);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function awards(stars) {
    const row=document.getElementById("end-stars");
    row.replaceChildren(...Array.from(stars,(symbol,i)=>{
      const star=document.createElement("span");
      star.textContent=symbol;
      star.style.animationDelay=(i*.18)+"s";
      return star;
    }));
    const medals=["完成任務"];
    if(maxCombo>=3) medals.push("連擊王牌 ×"+maxCombo);
    if(sporesIntercepted) medals.push("孢子獵手 ×"+sporesIntercepted);
    if(logs.at(-1)?.correct && isBossWave) medals.push("母艦剋星");
    document.getElementById("patrol-medals").replaceChildren(...medals.map(text=>{
      const tag=document.createElement("span");
      tag.textContent="✦ "+text;
      return tag;
    }));

    // A non-interactive ribbon remains visible when the shared report opens.
    const prize=document.createElement("div");
    prize.id="patrol-prize";
    prize.setAttribute("aria-hidden","true");
    for(const item of row.children) prize.append(item.cloneNode(true));
    const label=document.createElement("strong");
    label.textContent=medals.slice(1).join("　") || medals[0];
    prize.append(label);
    document.body.append(prize);
    setTimeout(()=>prize.remove(),3200);
  }
  return {start,tick,backdrop,ship,burst,fracture,sparks,awards,hidden:e=>impact?.enemy===e};
})();
