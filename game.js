const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let luffy = {
  x:100, y:100, width:50, height:50, speed:5, health:100,
  vy:0, gravity:0.5, jumping:false, attacking:false,
  gearThirdCooldown:0, gearFourthCooldown:0, gearFourthActive:false, gearFourthTimer:0,
  flashTimer:0
};

let bosses = [
  {x:600,y:100,width:50,height:50,health:50,name:'Arlong',color:'#7ec8e3',direction:1,cooldown:0,flash:0,type:'arrow'},
  {x:600,y:100,width:60,height:60,health:80,name:'Crocodile',color:'#c2b280',direction:1,cooldown:0,flash:0,type:'sand'},
  {x:600,y:100,width:50,height:70,health:100,name:'Doflamingo',color:'#ff69b4',direction:1,cooldown:0,flash:0,type:'zigzag'},
  {x:600,y:100,width:80,height:80,health:120,name:'Kaido',color:'#4b0082',direction:1,cooldown:0,flash:0,type:'arc'}
];

let currentBoss = 0;
let keys = [];
let projectiles = [];
let bossProjectiles = [];

// Beep for attack feedback
function beep(volume=0.5, duration=100, frequency=440){
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  gainNode.gain.value = volume;
  oscillator.frequency.value = frequency;
  oscillator.type = 'square';
  oscillator.start();
  setTimeout(()=>{ oscillator.stop(); context.close(); }, duration);
}

// Controls
document.addEventListener('keydown', e=>{
  keys[e.key]=true;
  if(e.key===" " && !luffy.jumping){ luffy.vy=-10; luffy.jumping=true; beep(0.3,100,600); }
  if(e.key==="f") { luffy.attacking=true; beep(0.3,50,800); }
  if(e.key==="g" && luffy.gearThirdCooldown<=0){ gearThirdAttack(); }
  if(e.key==="h" && luffy.gearFourthCooldown<=0){ gearFourthActivate(); }
});
document.addEventListener('keyup', e=>{ keys[e.key]=false; });

// Resize
function resizeCanvas(){
  const container = document.getElementById('game-container');
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Luffy shooting and Gear attacks
function shootProjectile(){ 
  projectiles.push({x:luffy.x+luffy.width, y:luffy.y+25, width:20, height:10, speed:10});
  beep(0.2,80,900);
  luffy.flashTimer=5;
}

function gearThirdAttack(){
  let b=bosses[currentBoss];
  b.health -= 30;
  b.flash=10;
  luffy.gearThirdCooldown=300;
  beep(0.3,200,1200);
}

function gearFourthActivate(){
  luffy.gearFourthActive=true;
  luffy.gearFourthTimer=180;
  luffy.gearFourthCooldown=600;
  beep(0.5,300,1500);
}

// Boss shooting
function bossShoot(boss){
  if(boss.type==='arrow'){
    bossProjectiles.push({x:boss.x,y:boss.y+boss.height/2,width:15,height:15,speed:-5,color:'#7ec8e3',type:'rect'});
  }
  else if(boss.type==='sand'){
    bossProjectiles.push({x:boss.x,y:boss.y+boss.height/2,width:12,height:12,speed:-3,vy:1,color:'#c2b280',type:'rect'});
    bossProjectiles.push({x:boss.x,y:boss.y+boss.height/2,width:12,height:12,speed:-3,vy:-1,color:'#c2b280',type:'rect'});
  }
  else if(boss.type==='zigzag'){
    bossProjectiles.push({x:boss.x,y:boss.y+boss.height/2,width:15,height:15,speed:-6,vy:Math.sin(Date.now()/200)*2,color:'#ff69b4',type:'rect'});
  }
  else if(boss.type==='arc'){
    for(let i=-1;i<=1;i++){
      bossProjectiles.push({x:boss.x,y:boss.y+boss.height/2,width:15,height:15,speed:-5,vy:i*2,color:'#4b0082',type:'circle'});
    }
  }
  beep(0.3,150,400);
}

// Update
function update(){
  let scaleX=canvas.width/800, scaleY=canvas.height/600;
  if(keys['ArrowRight']) luffy.x+=luffy.speed*scaleX;
  if(keys['ArrowLeft']) luffy.x-=luffy.speed*scaleX;
  if((keys['ArrowUp']) && !luffy.jumping){ luffy.vy=-10*scaleY; luffy.jumping=true; }

  luffy.vy+=luffy.gravity*scaleY;
  luffy.y+=luffy.vy;
  if(luffy.y+luffy.height>canvas.height-50){ luffy.y=canvas.height-50-luffy.height; luffy.vy=0; luffy.jumping=false; }

  if(luffy.attacking) shootProjectile();

  // Projectiles hit boss
  projectiles.forEach((p,i)=>{
    p.x+=p.speed;
    let b=bosses[currentBoss];
    if(p.x+p.width>b.x && p.x<b.x+b.width && p.y+p.height>b.y && p.y<b.y+b.height){ 
      b.health-=2; projectiles.splice(i,1); 
      b.flash=5;
    }
    if(p.x>canvas.width) projectiles.splice(i,1);
  });

  // Boss movement and shooting
  let b=bosses[currentBoss];
  b.x+=b.direction*2;
  if(b.x+b.width>canvas.width||b.x<0) b.direction*=-1;
  if(b.cooldown<=0){ bossShoot(b); b.cooldown=100; } else b.cooldown--;

  // Boss projectiles hitting Luffy
  bossProjectiles.forEach((bp,i)=>{
    bp.x+=bp.speed;
    if(bp.vy) bp.y+=bp.vy;
    if(bp.x<0||bp.x>canvas.width||bp.y<0||bp.y>canvas.height) bossProjectiles.splice(i,1);
    if(bp.x+bp.width>luffy.x && bp.x<luffy.x+luffy.width && bp.y+bp.height>luffy.y && bp.y<luffy.y+luffy.height