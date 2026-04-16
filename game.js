// Grab the canvas and 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Set canvas size (you can tweak these)
canvas.width = 800;
canvas.height = 600;

const gameState = {
  star: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 30,      // outer radius
    speed: 200,
    vx: 0,
    vy: 0,
    isMoving: false
  },
  target: {
    x: canvas.width / 2,
    y: canvas.height / 4,
    radius: 30       // outer radius
  }
};

canvas.addEventListener("click", onCanvasClick);

function onCanvasClick(event) {
  const rect = canvas.getBoundingClientRect();

  // Mouse position relative to the canvas
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;

  const star = gameState.star;

  // Check if the click is inside the star (circle hit test)
  const dx = mouseX - star.x;
  const dy = mouseY - star.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance <= star.radius) {
    // Clicked the star: set it moving toward the target
    const target = gameState.target;

    const tx = target.x - star.x;
    const ty = target.y - star.y;
    const len = Math.sqrt(tx * tx + ty * ty);

    if (len > 0) {
      const nx = tx / len; // normalized direction x
      const ny = ty / len; // normalized direction y

      star.vx = nx * star.speed;
      star.vy = ny * star.speed;
      star.isMoving = true;
    }
  }
}

// Main update function (called every frame before drawing)
function update(dt) {
  const star = gameState.star;
  const target = gameState.target;

  if (star.isMoving) {
    // Move star by velocity * time
    star.x += star.vx * dt;
    star.y += star.vy * dt;

    // Check if we've reached (or passed) the target
    const dx = target.x - star.x;
    const dy = target.y - star.y;
    const distanceSq = dx * dx + dy * dy;

    const stopRadius = target.radius * target.radius;

    if (distanceSq <= stopRadius) {
      // Snap to target and stop
      star.x = target.x;
      star.y = target.y;
      star.vx = 0;
      star.vy = 0;
      star.isMoving = false;
    }
  }
}

/**
 * Draws a star path at (cx, cy).
 * points: number of spikes (12 for your star)
 * outerRadius: radius of the spike tips
 * innerRadius: radius of the inner “valleys”
 */
function drawStarPath(ctx, cx, cy, points, outerRadius, innerRadius) {
  const step = Math.PI / points; // half-step: outer, inner, outer, ...

  ctx.beginPath();

  for (let i = 0; i < points * 2; i++) {
    const isOuter = (i % 2 === 0);
    const r = isOuter ? outerRadius : innerRadius;

    // Start at the top (-Math.PI/2) and go around
    const angle = i * step - Math.PI / 2;

    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;

    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }

  ctx.closePath();
}

// Main draw function
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const star = gameState.star;
  const target = gameState.target;

  // Draw target (dark 12-point outline)
  ctx.save();
  ctx.strokeStyle = "#444466";
  ctx.lineWidth = 3;
  drawStarPath(ctx, target.x, target.y, 12, target.radius, target.radius * 0.5);
  ctx.stroke();
  ctx.restore();

  // Draw star (bright filled 12-point)
  ctx.save();
  ctx.fillStyle = "#ffd966";
  drawStarPath(ctx, star.x, star.y, 12, star.radius, star.radius * 0.5);
  ctx.fill();
  ctx.restore();
}

// Game loop using requestAnimationFrame
let lastTimestamp = 0;

function gameLoop(timestamp) {
  const dt = (timestamp - lastTimestamp) / 1000; // time delta in seconds
  lastTimestamp = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

// Start the loop
requestAnimationFrame(gameLoop);