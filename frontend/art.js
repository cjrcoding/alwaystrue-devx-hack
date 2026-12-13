// Original placeholder landscape. A fixed seed keeps the print identical on reload.
const ctx = document.querySelector("canvas").getContext("2d");
let seed = 72;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}
function wash(top, bottom, from, to) {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
}
washSky();
function washSky() {
  ctx.fillStyle = wash(0, 800, "#aac4c6", "#ffe1b6");
  ctx.fillRect(0, 0, 1200, 1350);
  ctx.fillStyle = "#eb603b";
  ctx.beginPath();
  ctx.arc(758, 389, 194, 0, 2 * Math.PI);
  ctx.fill();
}
function pine(x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x-h/180, y-h*.85, h/90, h*.85);
  for (let i=0; i<40; i++) {
    const dy = h*i/50;
    const w = dy*(.07+random()*.17);
    ctx.beginPath();
    ctx.moveTo(x,y-h+dy);
    ctx.lineTo(x-w,y-h+dy+h*.12);
    ctx.lineTo(x+w,y-h+dy+h*.11);
    ctx.fill();
  }
}
function ridge(points, color, haze, trees = 0) {
  ctx.beginPath();
  ctx.moveTo(0, 900);
  let noise = 0;
  for (let x=0; x<1200; x++) {
    const i = Math.floor(x/100);
    noise = noise*.96 + (random()-.5)*9;
    ctx.lineTo(x, points[i] + (points[i+1]-points[i])*(x%100)/100 + noise);
  }
  ctx.lineTo(1200,900);
  ctx.fillStyle = wash(490,900,color,haze);
  ctx.fill();
  if (trees) for (let i=0; i<500; i++) {
    const x = random()*1200, j = Math.floor(x/100);
    const y = points[j]+(points[j+1]-points[j])*(x%100)/100;
    pine(x,y+22,30+random()*trees,color);
  }
}
ridge([430,400,485,438,500,580,510,558,530,488,410,370,418],"#839da5","#f6dfb8");
ridge([480,520,574,523,560,625,665,615,600,652,592,548,522],"#587c8a","#fde4bd");
ridge([700,740,755,785,820,790,740,712,650,675,595,576,505],"#32596a","#b5c5ba");
ridge([540,615,630,710,750,788,838,880,910,930,950,950,940],"#234957","#608084",42);
ridge([990,990,980,970,955,940,913,870,827,780,730,675,630],"#193e49","#315962",67);
ctx.fillStyle = wash(880,1350,"#f8d9ab","#467887");
ctx.fillRect(0,880,1200,470);
for(let i=0;i<5200;i++){
  const x=random()*1200, y=random()*470;
  ctx.fillStyle = Math.abs(x-740)<random()*(55+y*.46) ? "#ffdb926e" : "#244f6233";
  ctx.fillRect(x,880+y,random()*75,random()*3);
}
for(let i=0;i<135;i++){
  const x=random()*680;
  pine(x,1400,60+(680-x)*random()*.91,"#112f39");
}
for(let i=0;i<7;i++){
  const x=140+random()*360, y=240+random()*128, w=10+random()*18;
  ctx.strokeStyle="#203c43";
  ctx.lineWidth=3;
  ctx.beginPath();
  ctx.moveTo(x-w,y-7);
  ctx.quadraticCurveTo(x-4,y-6,x,y+4);
  ctx.quadraticCurveTo(x+7,y-9,x+w,y-11);
  ctx.stroke();
}
const print = ctx.getImageData(0,0,1200,1350);
for(let i=0;i<print.data.length;i+=4){
  const grain=(random()-.5)*32;
  for(let j=0;j<3;j++) print.data[i+j]+=grain;
}
ctx.putImageData(print,0,0);

// Phase Shift: a stack of contour lines drawn along five overlapping waves.
function phaseShift(c) {
  c.fillStyle = "#171134";
  c.fillRect(0,0,1200,1350);
  for (let k=0;k<5;k++) {
    const g = c.createLinearGradient(0,0,1200,0);
    const colors = ["#8c74ff","#ff78b1","#ffb496","#7464f7","#7bf7fa"];
    for (let j=0;j<5;j++) g.addColorStop(j/4,colors[(j+k)%5]);
    for (let i=0;i<140;i++) {
      const t = i/140;
      c.beginPath();
      for(let x=0;x<=1200;x+=5) {
        const y = 90 + k*270 + t*310 + 196*Math.sin(x/235+k*.88+t*1.75)
          + 95*Math.sin(x/151-t*2.8+k);
        c.lineTo(x,y);
      }
      c.lineTo(1200,1550);
      c.lineTo(0,1550);
      c.fillStyle = "#100d27";
      c.fill();
      c.strokeStyle = g;
      c.globalAlpha = .32+.68*Math.pow(Math.cos(t*4+k),2);
      c.lineWidth = 2.6;
      c.stroke();
      c.globalAlpha = 1;
    }
  }
}

// Portico: a cut-paper coastal view framed by a pair of arches.
function portico(c) {
  function arch(x,y,r,color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x,y,r,Math.PI,2*Math.PI);
    c.lineTo(x+r,1350);
    c.lineTo(x-r,1350);
    c.fill();
  }
  c.fillStyle = wash(0,1350,"#f6b881","#dc6746");
  c.fillRect(0,0,1200,1350);
  arch(600,570,440,"#a43b30");
  arch(660,580,380,wash(190,800,"#ffc57c","#ffedbc"));
  c.save();
  c.clip();
  c.fillStyle="#fffbdc";
  c.beginPath(); c.arc(762,475,123,0,Math.PI*2); c.fill();
  c.fillStyle=wash(660,1140,"#1c7594","#2ab6ae");
  c.fillRect(0,660,1200,700);
  for(let i=0;i<1000;i++){
    c.fillStyle = "#ffefd952";
    c.fillRect(random()*1200,660+random()*480,random()*40,2);
  }
  c.fillStyle="#244861";
  c.beginPath(); c.moveTo(1100,545);c.lineTo(924,620);c.lineTo(844,653);
  c.lineTo(780,677);c.lineTo(1100,677);c.fill();
  for(let i=0;i<3;i++){
    c.fillStyle=["#113f39","#255247","#1a3732"][i];
    c.beginPath();
    c.ellipse(347+i*67,737+i*34,46,360-i*53,.04,0,Math.PI*2);
    c.fill();
  }
  c.restore();
  for (let i=0;i<8;i++){
    c.fillStyle="#ffe1aa";
    c.fillRect(0,880+60*i,565+58*i,61);
    c.fillStyle="#cf5636";
    c.fillRect(0,903+60*i,565+58*i,37);
  }
  c.fillStyle="#88293b";
  c.beginPath();c.moveTo(1200,280);c.lineTo(1040,570);c.lineTo(1040,1350);
  c.lineTo(1200,1350);c.fill();
  const pixels=c.getImageData(0,0,1200,1350);
  for(let i=0;i<pixels.data.length;i+=4) {
    const noise=(random()-.5)*26;
    for(let j=0;j<3;j++) pixels.data[i+j]+=noise;
  }
  c.putImageData(pixels,0,0);
}
const canvases = document.querySelectorAll("#prints canvas");
phaseShift(canvases[1].getContext("2d"));
portico(canvases[2].getContext("2d"));
