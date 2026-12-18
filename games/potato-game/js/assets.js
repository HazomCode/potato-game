// Every sprite is painted once and reused. All coordinates are local to its canvas.
export const colors = { ink: '#211137', gold: '#ffbf23', cream: '#fff5bb', rose: '#ff4266' };

const paths = {
  back: 'M20 12H4m7-7-7 7 7 7',
  trophy: 'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10',
  play: 'M6 3.7Q6 2 8 3l13 8q1.5 1 0 2L8 21q-2 1-2-.7Z',
  pause: 'M5 4h5v16H5zm9 0h5v16h-5z',
  sound: 'M3 9h4l5-4v14l-5-4H3Zm13-1q4 4 0 8m3-11q7 7 0 14',
  silent: 'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  jump: 'M12 21V4m-8 8 8-8 8 8',
  close: 'M5 5l14 14M19 5 5 19',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9c0-4 6-4 6 0 0 3-3 2-3 5m0 3v.1'
};

export function icon(name) {
  const fill = ['play','pause'].includes(name) ? 'currentColor' : 'none';
  return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="' + fill + '"><path d="' + paths[name] + '"/></svg>';
}

export function surface(w, h, ratio = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * ratio);
  canvas.height = Math.ceil(h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  ctx.lineJoin = ctx.lineCap = 'round';
  return ctx;
}

function brushes(c) {
  function paint(shape, fill, stroke, line) {
    if (fill) { c.fillStyle = fill; c.fill(shape); }
    if (stroke) { c.lineWidth = line; c.strokeStyle = stroke; c.stroke(shape); }
  }
  function path(d, fill, stroke, line = 3) { paint(new Path2D(d), fill, stroke, line); }
  function oval(x, y, w, h, fill, stroke, line = 3, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    paint(p, fill, stroke, line);
  }
  function box(x, y, w, h, color, radius = 0) {
    c.fillStyle = color;
    if (!radius) c.fillRect(x, y, w, h);
    else { c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill(); }
  }
  function gradient(y1, y2, ...stops) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    stops.forEach((color,i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
  }
  function glow(x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7) + '00');
    box(x-r,y-r,r*2,r*2,g);
  }
  function at(x, y, scale, angle, fn, sy = scale) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,sy); fn(); c.restore();
  }
  return {path, oval, box, gradient, glow, at};
}

function crown(c) {
  const {path,oval,gradient} = brushes(c);
  path('M-34 -29L-14 -15 0 -38 14 -15 34 -29 26 3Q0 11 -26 3Z',
    gradient(-35,7,'#fffec4','#ffe01e','#ff9600','#ffe84d'), '#431629', 4);
  path('M-25 -3Q0 4 25 -3M-28 -21L-21 -11M-8 -18L0 -31',null,'#fffbc4',3);
  for (const [x,y] of [[-34,-29],[0,-38],[34,-29]]) {
    oval(x,y,5,5,'#ffcc24','#642432',2);
    oval(x-1,y-2,2,1.5,'white');
  }
  path('M0 -21L7 -13 0 -6 -7 -13Z','#ff3155','#a53419',2);
  oval(-1,-15,2,2,'#fff7c4');
}

function hero(stride, blink = false) {
  const c = surface(320,300,2);
  const {path,oval,gradient,at} = brushes(c);
  const dark = colors.ink;
  c.translate(168,158);
  // Windblown scarf and sneakers
  path('M-37 26C-87 -5 -108 38 -160 -4Q-156 17 -142 27L-159 39Q-123 58 -95 48Q-60 39 -42 56Z',
    gradient(3,51,'#ff5e3d','#fc1f36','#970d48'),dark,6);
  path('M-146 12Q-121 36 -83 24Q-118 47 -146 12','#ff8863');
  for (const side of [-1,1]) {
    const swing = side * stride;
    const x = side * 35 + swing * 24;
    const y = 103 - Math.abs(stride) * (side === 1 ? 18 : 12);
    path('M' + side*22 + ' 63L' + x + ' ' + y,null,dark,23);
    at(x,y,side,swing * 0.55,() => {
      path('M-16 -10L13 -16Q19 -3 29 -3Q42 1 40 16L-16 16Q-22 8 -16 -10Z',
        gradient(-14,16,'#ff8060','#f22642','#a31053'),dark,5);
      path('M-18 8Q10 13 40 7L41 17Q16 24 -18 17Z','#fffae2',dark,4);
      path('M9 -11L1 -5M16 -6L9 0',null,'white',4);
    },1);
  }
  // Arms and padded gloves
  for (const side of [-1,1]) {
    const y = side > 0 ? -22 + (1-stride)*24 : 47 - (1-stride)*12;
    const arm = 'M' + side*58 + ' 25Q' + side*90 + ' 37 ' + side*101 + ' ' + y;
    path(arm,null,dark,27); path(arm,null,'#da6619',15);
    at(side*105,y,side,side>0 ? 0.3 : -1.8,() => {
      path('M-21 6Q-30 -9 -18 -17Q-13 -31 1 -24Q16 -29 20 -16Q34 -8 22 10Q16 24 -4 21Z',
        gradient(-25,22,'#ffffff','#fff6df','#c7b5ef'), dark,5);
      path('M-18 7Q-17 -12 0 -5M-14 -18L-8 -13M3 -22L6 -16',null,'#936f9b',3);
      path('M-20 10L11 21Q10 34 0 34L-26 24Z','#fff4d0',dark,4);
    },1);
  }
  const body = 'M-77 16C-85 -20 -58 -83 -14 -92C41 -105 75 -67 80 -10C92 50 61 84 5 84C-46 85 -74 61 -77 16Z';
  path(body,gradient(-89,82,'#fff599','#ffbf31','#fc9925','#bd4f1b'),dark,7);
  path('M-68 -10Q-49 -77 -4 -83Q-43 -68 -68 -10','#fffacd');
  path('M19 -86Q61 -73 68 -19Q51 -65 19 -86','#ffdf56');
  for (const [x,y,r] of [[-56,3,5],[-49,-17,3],[-23,-61,6],[-7,-66,3],[62,12,4],[60,-42,3],[-46,29,3],[28,54,5]]) {
    oval(x,y+2,r,r*0.76,'#ffd257'); oval(x,y,r,r*0.72,'#c36922');
  }
  for (const x of [-23,39]) {
    oval(x+Math.sign(x)*10,16,13,7,'#ff6844');
    if (!blink) {
      oval(x,-8,12,20,dark);
      oval(x,-1,8,9,'#5c2540');
      oval(x-3,-15,5,6,'white');
      oval(x+4,-2,2.8,3,'white');
    } else path('M'+(x-11)+' -5q10 -12 22 0',null,dark,5);
    at(x,-38,1,x<0?-0.23:0.23,()=>path('M-11 2Q1 -7 11 2',null,'#71301c',5));
  }
  path('M-13 14Q7 21 31 11Q29 42 10 43Q-7 42 -13 14Z','#4b1031',dark,4);
  path('M-3 34Q6 24 22 30Q14 47 -3 34','#ff5672');
  path('M-8 16Q8 21 26 14L22 21Q6 26 -5 21Z','#fffde8');
  path('M-70 35Q-26 80 66 48Q66 63 49 74Q0 103 -56 71Q-77 58 -70 35Z',
    gradient(38,85,'#ff6646','#f91e3c','#a70f42'),dark,5);
  path('M-59 48Q-14 80 53 55Q7 89 -59 48','#ff8061');
  oval(-63,49,16,19,'#eb263c',dark,4);
  at(-19,-84,1.43,-0.24,()=>crown(c));
  return c.canvas;
}

function pickup(type) {
  const c = surface(120,120,2);
  const {path,oval,gradient,at} = brushes(c);
  const dark = '#361438', yellow = gradient(-43,43,'#ffffaa','#ffda27','#ff8f05');
  c.translate(60,60);
  switch (type) {
    case 'potato':
      path('M-42 -6C-31 -38 24 -41 41 -7C61 31 18 46 -13 39Q-53 30 -42 -6Z',yellow,dark,5);
      path('M-36 3Q-31 -21 -12 -21Q-29 -10 -36 3','#fffada');
      for (const [x,y] of [[-17,4],[16,16],[23,-6],[-6,24]]) oval(x,y,5,4,'#d9750d');
      at(-6,-25,0.77,-0.15,()=>crown(c));
      break;
    case 'star':
      path('M-7 -43Q0 -56 7 -43L17 -20 43 -17Q55 -15 46 -5L26 12 31 37Q33 50 20 44L0 31 -21 44Q-33 49 -31 36L-26 12 -45 -5Q-55 -15 -43 -17L-17 -20Z',yellow,dark,5);
      path('M-38 -10L-13 -15 0 -41 -3 -10Z','#fffde5');
      for (const x of [-10,10]) oval(x,3,4,8,dark);
      break;
    case 'heart':
      path('M0 43C-91 -12 -28 -66 0 -32C32 -66 87 -10 0 43Z',gradient(-40,44,'#ff94a4','#ff2855','#b31458'),dark,5);
      path('M-33 -12Q-35 -27 -21 -29',null,'white',6);
      break;
    case 'chili':
      path('M12 -29C44 -46 50 12 -29 41Q-59 51 -39 34Q-12 16 0 -19Z',gradient(-31,43,'#ff8d2e','#fe262d','#bd0843'),dark,5);
      path('M1 -21Q3 -36 18 -35Q18 -51 37 -49L39 -43Q26 -43 26 -32Q43 -28 37 -12L26 -19 15 -12 13 -23Z','#85e345',dark,4);
      path('M6 -11Q1 4 -13 15',null,'#ffcf8a',5);
      break;
    case 'knife':
      path('M7 -23L30 -5Q4 39 -46 44Q-28 26 7 -23Z',gradient(-22,43,'#76a8ee','#e9ffff','#84abea'),dark,6);
      path('M24 -4Q0 31 -37 39L18 -10Z','white');
      path('M5 -26L26 -50Q40 -53 44 -36L24 -10Z','#d44840',dark,5);
      oval(27,-32,4,4,'#ffe88b');
      path('M-2 -29L31 -4',null,dark,8);
      break;
    case 'fryer':
      path('M19 -12L45 -40',null,dark,18);
      path('M19 -12L45 -40',null,'#8796c7',9);
      oval(-8,7,39,37,'#72688a',dark,5); oval(-8,7,32,31,'#352244',dark,3);
      path('M-6 34Q-36 27 -28 0L-18 8Q-24 -16 -5 -37Q-5 -14 10 -7L15 -21Q35 23 -6 34Z','#ff4927','#8a1d31',3);
      path('M-8 29Q-26 20 -8 -8Q-5 5 4 9L7 4Q16 26 -8 29','#ffe441');
      break;
  }
  return c.canvas;
}

export function sparkle(c, x, y, r, color = '#fff7be') {
  const {at,path} = brushes(c);
  at(x,y,r,0,()=>path('M0 -1Q.1 -.1 .78 0Q.1 .1 0 1Q-.1 .1 -.78 0Q-.1 -.1 0 -1',color));
}

// Deterministic skyline and market. Rebuild only when the stage geometry changes.
export function scenery(w, h, ground, ratio, menu) {
  const c = surface(w,h,ratio);
  const {path,oval,box,gradient,glow,at} = brushes(c);
  let seed = 7741;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const compact = w < 900;
  box(0,0,w,h,gradient(0,ground,'#0b1035','#212061','#523192','#b3589b','#ff975a'));
  glow(w*0.51,ground*0.85,w*0.55,'#ff848878');
  for (let i=0; i<w*0.15; i++) {
    const x=rand()*w, y=rand()*ground*0.72;
    if (rand()<0.12) sparkle(c,x,y,rand()*5+3,'#ffeacb');
    else oval(x,y,1,1,rand()<0.5?'#ffeacb91':'#bcadf580');
  }
  // Crescent and thin banks of illuminated clouds
  at(w*(compact?0.12:0.19),ground*(compact?0.319:0.365),compact?0.51:0.92,-0.3,()=>{
    glow(0,0,108,'#ffeab353');
    path('M11 -31A33 33 0 1 0 32 13A28 28 0 0 1 11 -31','#fff1b7');
  });
  for(let i=0;i<22;i++) {
    at(rand()*w,ground*(0.39+rand()*0.43),rand()*1.5+0.4,0,()=>{
      path('M-108 0Q-88 -6 -40 -6Q-21 -21 5 -15Q27 -40 57 -10Q84 -9 108 0Z','#ffb3bf20');
    });
  }
  function palace(x,y,s,tint,tower) {
    at(x,y,s,0,()=>{
      if(tower) {
        path('M-11 0L-8 -93H8L11 0ZM-12 -89L-17 -99H17L12 -89ZM-9 -98V-118H9V-98ZM-13 -118L0 -154L13 -118Z',tint);
        for (const x of [-6,0,6]) box(x-1.5,-113,3,11,'#ffcf85',2);
        box(-16,-98,32,2,'#ffb177');
        oval(0,-154,2,2,'#ffdc8a');
      } else {
        box(-44,-40,88,53,tint);
        path('M-37 -40Q-56 -70 -16 -89L0 -102L18 -89Q57 -67 37 -40Z',tint);
        path('M-36 -60Q-36 -75 -7 -90Q-29 -76 -36 -60','#ffbd893b');
        box(-1,-114,2,14,tint); oval(0,-115,3,3,'#ffd584');
        for(let a=-3;a<=3;a++) box(a*10-2,-34,4,15,'#ffb565a6',2);
      }
    });
  }
  for (let layer=0;layer<3;layer++) {
    const tint = ['#9a518c','#643f87','#37296a'][layer];
    for (let x=-10; x<w;) {
      const width=rand()*57+32;
      const y=ground*(0.68+layer*0.093)-rand()*65;
      box(x,y,width,ground-y,tint);
      box(x-2,y-4,width+4,6,tint);
      if(rand()<0.45) palace(x+width/2,y,rand()*0.66+0.38,tint,rand()<0.55);
      for(let col=x+8;col<x+width-7;col+=13)
        for(let row=y+9;row<ground;row+=21)
          if(rand()<0.4) box(col,row,5,10,rand()<0.6?'#ffad6170':'#ffec99ba',3);
      x+=width-1;
    }
  }
  for(const side of [-1,1]) {
    const sign = side===-1?1:-1;
    at(side===-1?0:w,ground,sign*(compact?0.62:1),0,()=>{
      palace(149,-148,1.53,'#332253',true);
      palace(228,-115,1.02,'#38265c',false);
      // Palm silhouettes, archways and rooflines
      at(32,-184,1.12,-0.08,()=>{
        path('M-22 116Q17 21 0 -91Q35 0 4 116','#201737');
        for(let i=0;i<11;i++) at(0,-87,0.7+rand()*0.63,i*0.52-2.8,()=>{
          path('M0 0Q40 -55 105 2Q81 -9 69 -5L60 -18L62 -6L47 -9L36 -19L39 -7Z','#201737');
        });
      });
      box(-3,-145,247,146,'#24183d');
      for(let a=0;a<4;a++){
        at(a*60+25,-15,1,0,()=>{
          path('M-21 0V-69Q-20 -94 0 -101Q20 -94 21 -69V0Z',gradient(-94,0,'#b14a54','#ffad54','#452247'));
          box(-3,-94,5,87,'#3a1b42');
          box(-21,-52,42,4,'#481c46');
        });
      }
      awning(260,-151,side<0);
    },compact?0.62:1);
  }
  // Paving stones
  box(0,ground-12,w,h-ground+12,gradient(ground-12,h,'#654072','#362759','#181531'));
  for(let y=ground-9,row=0;y<h;row++){
    const depth=10+row*4, width=60+row*22;
    for(let x=-width*(row%2);x<w;x+=width) {
      box(x+2,y,width-4,depth-2,rand()<0.5?'#17133050':'#a1638833',4);
      box(x+5,y,width-11,2,'#f99a9d33',1);
    }
    y+=depth;
  }
  box(0,ground-13,w,4,'#ffb76a9c');
  function awning(width,y,red) {
    const span=width/10;
    const tones = red? ['#f04850','#90203e']:['#2ac1bf','#146486'];
    for(let i=0;i<10;i++){
      const x=i*span;
      at(x,y,1,0,()=>{
        const [light,dark] = i%2 ? ['#ffdda3','#d78454'] : tones;
        path('M0 0L-22 -49H'+(span-22)+'L'+span+' 0V8q-'+(span/2)+' 22 -'+span+' 0Z',
          gradient(-50,20,dark,light,light,dark),'#401e46',1.6);
        box(0,-2,span,4,'#3914355e');
      });
    }
    box(-25,y-54,width+9,7,'#341735',3);
    box(width-20,y+10,10,-y,'#28162e');
    box(width-17,y+10,2,-y,'#97513c');
    for(let i=0;i<4;i++){
      at(i*57+16,-20,1,0,()=>{
        for(let k=0;k<17;k++){
          const x=rand()*44-22, y=-rand()*19-14;
          oval(x,y,8,7,['#ff9523','#be3051','#8eb738','#e67b28'][i],'#52203b',1.8);
          oval(x-2,y-3,3,1.5,'#ffffa565');
        }
        box(-28,-18,56,42,'#351931',3);
        for(let k=0;k<3;k++) box(-26,-16+12*k,52,9,gradient(-15,14,'#b45a3b','#572944'),2);
        box(-22,-18,5,39,'#502236');
      });
    }
  }
  // Festoon lights and filigree lanterns
  function lantern(x,y,s) {
    at(x,y,s,0,()=>{
      const metal='#351734';
      glow(0,3,95,'#ff8e22a1');
      path('M0 -66V-41',null,metal,2.5);
      path('M-17 -23L0 -41 17 -23 12 24 0 39 -12 24Z','#d37321',metal,3);
      path('M-16 -18H16L11 19H-11Z',gradient(-18,19,'#ff8721','#ffff98','#ffbb23'),metal,2);
      path('M-7 -20L-5 20M7 -20L5 20M-19 -20H19M-14 21H14M0 36V49',null,metal,3);
      path('M-13 -25H13M-10 26H10',null,'#ffcb45',2);
      oval(0,49,3,4,'#ffb339',metal,2);
      glow(0,0,35,'#ffdb565c');
    });
  }
  for(const side of [-1,1]) {
    at(side<0?0:w,0,side<0?1:-1,0,()=>{
      const span=w*(compact?0.5:0.46);
      const sag=compact?76:112;
      const line = f => 70*(1-f)-17*f+4*sag*f*(1-f);
      c.beginPath();
      for(let i=0;i<=100;i++) c.lineTo(i*span/100,line(i/100));
      c.strokeStyle='#190f2a'; c.lineWidth=3; c.stroke();
      const n=Math.max(6, Math.floor(span/38));
      for(let i=0;i<n;i++){
        const x=span*(i+0.5)/n, y=line(x/span);
        box(x-2,y,4,8,'#21122e');
        const col=['#ffc435','#ff8b37','#ffce58','#ff7989'][i%4];
        glow(x,y+10,22,col+'8a');
        oval(x,y+10,4,6,col); oval(x-0.6,y+9,2.3,3.6,'#fff5bb');
      }
      const anchor = compact ? 0.115 : 0.23;
      const scale = compact ? 0.56 : 1.12;
      lantern(span*anchor,line(anchor)+65*scale,scale);
      if(w>1190) lantern(span*0.49,line(0.49)+44,0.68);
    },1);
  }
  if (!menu) box(0,0,w,h,'#090b31a1');
  else box(0,0,w,h,gradient(0,h,'#0c0a244d','#0b082000','#160e2a05','#09062288'));
  return c.canvas;
}

export function sprites(items) {
  const pieces = Object.fromEntries(Object.keys(items).map(name => [name,pickup(name)]));
  return {pieces, run: [hero(1), hero(0), hero(-1), hero(0,true)]};
}

// Fit the actual ink bounds so the wordmark adapts to available system fonts.
export function wordmark(labels, ar) {
  const c = surface(680,224,2);
  const {gradient,at,path} = brushes(c);
  c.direction = ar ? 'rtl' : 'ltr';
  c.textAlign = 'center';
  c.font = ar ? '1000 92px "Noto Sans Arabic", Tahoma, Arial, sans-serif'
              : '1000 92px "Arial Black", "DejaVu Sans", Arial, sans-serif';
  const line = (word,y,w,h,gold) => {
    const metrics = c.measureText(word);
    const sx = w / (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight);
    const sy = h / (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent);
    at(340,y,sx,0,()=>{
      const baseline = metrics.actualBoundingBoxAscent;
      function outline(offset,size,color) {
        c.strokeStyle = color;
        c.lineWidth = size;
        c.strokeText(word,0,baseline+offset/sy);
      }
      const edge = Math.min(sx,sy);
      outline(11,23/edge,'#211136');
      outline(5,23/edge,'#211136');
      outline(0,20/edge,'#211136');
      outline(7,8/edge,gold?'#ae3912':'#6860aa');
      outline(3,7/edge,gold?'#f68009':'#a99bd2');
      const fill = gold?gradient(0,h/sy,'#fff8ad','#ffdb31','#ffaf15'):
        gradient(0,h/sy,'#ffffff','#fff8e7','#ffefd5');
      outline(0,ar?1.4:3,fill);
      c.fillStyle = fill; c.fillText(word,0,baseline);
    },sy);
  };
  for(let side of [-1,1]) {
    at(340+side*205,63,side,0,()=>{
      path('M-4 -6L53 -28 38 -6 2 3ZM-5 12L31 10 20 23 0 20Z','#ffc42a','#281136',5);
    },1);
  }
  line(labels.top,15,ar?263:366,ar?77:69,false);
  line(labels.bottom,103,602,92,true);
  return c.canvas;
}
