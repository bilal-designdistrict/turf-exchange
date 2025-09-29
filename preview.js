const select = document.getElementById("patternSelect");
const canvas = document.getElementById("pavement");
const ctx = canvas.getContext("2d");

// Visible viewport
const VIEW_W = 2000;
const VIEW_H = 2000;
canvas.width = VIEW_W;
canvas.height = VIEW_H;

// Internal render area (bigger than viewport)
const OFF_W = 2400;
const OFF_H = 2400;
const CELL = 120; // base grid size

// Load patterns
const patterns = JSON.parse(localStorage.getItem("brickPatterns") || "[]");
patterns.forEach((p, i) => {
  const option = document.createElement("option");
  option.value = i;
  option.textContent = p.name;
  select.appendChild(option);
});

document.getElementById("renderBtn").addEventListener("click", () => {
  if (select.value === "") return alert("Please choose a pattern");
  renderPattern(patterns[select.value]);
});

document.getElementById("deleteBtn").addEventListener("click", () => {
  if (select.value === "") return alert("Select a pattern to delete first");
  const patterns = JSON.parse(localStorage.getItem("brickPatterns") || "[]");
  patterns.splice(select.value, 1); // remove selected
  localStorage.setItem("brickPatterns", JSON.stringify(patterns));
  location.reload(); // refresh dropdown
});

async function renderPattern(pattern) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  const GAP = 2; // grout gap → set >0 if you want spacing later

  // Load images
  const imgs = await Promise.all(
    pattern.images.map(
      src =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        })
    )
  );
  if (!imgs.length) return;

  // Brick shapes
  const bricks = [
    { w: 240, h: 240, cellsW: 2, cellsH: 2 }, // square
    { w: 240, h: 120, cellsW: 2, cellsH: 1 }, // horizontal
    { w: 120, h: 240, cellsW: 1, cellsH: 2 }  // vertical
  ];

  // Setup offscreen canvas
  const offCanvas = document.createElement("canvas");
  offCanvas.width = OFF_W;
  offCanvas.height = OFF_H;
  const offCtx = offCanvas.getContext("2d");

  const gridW = Math.ceil(OFF_W / CELL);
  const gridH = Math.ceil(OFF_H / CELL);
  const grid = Array.from({ length: gridH }, () => Array(gridW).fill(false));

  function canPlace(gx, gy, shape) {
    if (gx + shape.cellsW > gridW || gy + shape.cellsH > gridH) return false;
    for (let y = 0; y < shape.cellsH; y++) {
      for (let x = 0; x < shape.cellsW; x++) {
        if (grid[gy + y][gx + x]) return false;
      }
    }
    return true;
  }

  function occupy(gx, gy, shape) {
    for (let y = 0; y < shape.cellsH; y++) {
      for (let x = 0; x < shape.cellsW; x++) {
        grid[gy + y][gx + x] = true;
      }
    }
  }

  // Draw background if exists
if (pattern.background) {
  const bgImg = new Image();
  bgImg.src = pattern.background;
  await new Promise(res => bgImg.onload = res);

  const patternFill = offCtx.createPattern(bgImg, "repeat");
  offCtx.fillStyle = patternFill;
  offCtx.fillRect(0, 0, OFF_W, OFF_H);
}

  // Fill grid row by row
  for (let gy = 0; gy < gridH; gy++) {
    for (let gx = 0; gx < gridW; gx++) {
      if (grid[gy][gx]) continue;

      // Shuffle bricks for randomness
      const shuffled = bricks.sort(() => Math.random() - 0.5);
      let placed = false;

      for (const shape of shuffled) {
        if (canPlace(gx, gy, shape)) {
          occupy(gx, gy, shape);

          const px = gx * CELL;
          const py = gy * CELL;
          const img = imgs[Math.floor(Math.random() * imgs.length)];

          offCtx.drawImage(
            img,
            px + GAP / 2,
            py + GAP / 2,
            shape.w - GAP,
            shape.h - GAP
          );

          placed = true;
          break;
        }
      }

      if (!placed) {
        grid[gy][gx] = true; // mark as filled to avoid loops
      }
    }
  }

  // Copy center 2000×2000 viewport onto visible canvas
  ctx.drawImage(offCanvas, 0, 0, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);

  console.log("Pattern rendered with offscreen buffer + viewport crop.");
}


