const canvas = document.getElementById("photoCanvas");
const ctx = canvas.getContext("2d");
const photoInput = document.getElementById("photoInput");

const patternControls = document.getElementById("patternControls");
const applyBtn = document.getElementById("applyPattern");

let img = null;
let imgScale = 1;
let points = [];
let isClosed = false;

// Upload photo
photoInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    img = new Image();
    img.onload = () => {
      const maxWidth = 1000;
      imgScale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;

      canvas.width = img.naturalWidth * imgScale;
      canvas.height = img.naturalHeight * imgScale;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      points = [];
      isClosed = false;
      patternControls.style.display = "none";
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

// Handle clicks for polygon
canvas.addEventListener("mousedown", (e) => {
  if (!img || isClosed) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  if (
    points.length > 2 &&
    Math.hypot(points[0].x - mx, points[0].y - my) < 10
  ) {
    isClosed = true;
    patternControls.style.display = "block";
    draw();
    return;
  }

  points.push({ x: mx, y: my });
  draw();
});

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (img) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  if (points.length > 0) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    if (isClosed) ctx.closePath();
    ctx.strokeStyle = "red";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  points.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = "blue";
    ctx.fill();
  });
}

// Apply perspective pattern
applyBtn.addEventListener("click", async () => {
  if (!isClosed) return alert("Finish selecting area first!");
  if (points.length !== 4) return alert("Need 4 points for perspective!");

  const patternData = localStorage.getItem("generatedPattern");
  if (!patternData) return alert("No generated pattern found. Render in preview first!");

  const patternImg = new Image();
  patternImg.src = patternData;
  await new Promise(res => patternImg.onload = res);

  const src = [
    [0, 0],
    [patternImg.width, 0],
    [patternImg.width, patternImg.height],
    [0, patternImg.height],
  ];
  const dst = points.map(p => [p.x, p.y]);

  // Use perspective-transform lib
  const perspT = PerspT(src, dst);

  // Warp: split into grid cells for now
  const steps = 80; // increase for smoother
  const cellW = patternImg.width / steps;
  const cellH = patternImg.height / steps;

  for (let y = 0; y < steps; y++) {
    for (let x = 0; x < steps; x++) {
      const sx = x * cellW;
      const sy = y * cellH;

      const quad = [
        perspT.transform(sx, sy),
        perspT.transform(sx + cellW, sy),
        perspT.transform(sx + cellW, sy + cellH),
        perspT.transform(sx, sy + cellH),
      ];

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(quad[0][0], quad[0][1]);
      ctx.lineTo(quad[1][0], quad[1][1]);
      ctx.lineTo(quad[2][0], quad[2][1]);
      ctx.lineTo(quad[3][0], quad[3][1]);
      ctx.closePath();
      ctx.clip();

      ctx.drawImage(
        patternImg,
        sx, sy, cellW, cellH,
        quad[0][0], quad[0][1],
        quad[1][0] - quad[0][0],
        quad[3][1] - quad[0][1]
      );

      ctx.restore();
    }
  }
});
