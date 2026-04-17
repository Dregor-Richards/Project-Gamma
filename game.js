// Grab the canvas and 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Set canvas size (you can tweak these)
canvas.width = 800;
canvas.height = 600;

const gameState = {
  star: {
    x: canvas.width / 2,
    y: canvas.height / 2 + 80,
    radius: 30,
    speed: 200,
    vx: 0,
    vy: 0,
    isMoving: false
  },
  target: {
    x: canvas.width / 2,
    y: canvas.height / 4,
    radius: 30
  },
  walls: [
    {
      x1: canvas.width / 4,
      y1: canvas.height / 2,
      x2: (canvas.width * 3) / 4,
      y2: canvas.height / 2,
      thickness: 8
    }
  ]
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

// Returns the closest point on the segment AB to point P
function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;

  const apx = px - ax;
  const apy = py - ay;

  const abLenSq = abx * abx + aby * aby;

  if (abLenSq === 0) {
    // A and B are the same point
    return { x: ax, y: ay };
  }

  // Project AP onto AB, clamped to [0, 1]
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq));

  return {
    x: ax + t * abx,
    y: ay + t * aby
  };
}

// Check if a circle (cx, cy, r) intersects a line segment (x1,y1)-(x2,y2)
function circleIntersectsSegment(cx, cy, r, x1, y1, x2, y2) {
  const closest = closestPointOnSegment(cx, cy, x1, y1, x2, y2);

  const dx = closest.x - cx;
  const dy = closest.y - cy;
  const distSq = dx * dx + dy * dy;

  return distSq <= r * r;
}

// Main update function (called every frame before drawing)
function update(dt) {
  const star = gameState.star;
  const target = gameState.target;
  const walls = gameState.walls;

  if (star.isMoving) {
    // Proposed new position
    const newX = star.x + star.vx * dt;
    const newY = star.y + star.vy * dt;

    let collidedWithWall = false;

    // Check collision with each wall
    for (const wall of walls) {
      if (circleIntersectsSegment(newX, newY, star.radius, wall.x1, wall.y1, wall.x2, wall.y2)) {
        collidedWithWall = true;
        break;
      }
    }

    if (!collidedWithWall) {
      // No wall hit: move normally
      star.x = newX;
      star.y = newY;
    } else {
      // Hit a wall: stop the star
      star.vx = 0;
      star.vy = 0;
      star.isMoving = false;
      // (Later we can refine: place star exactly at collision point, bounce, etc.)
    }

    // Check if we've reached (or passed) the target
    const dx = target.x - star.x;
    const dy = target.y - star.y;
    const distanceSq = dx * dx + dy * dy;
    const stopRadius = target.radius * target.radius;

    if (distanceSq <= stopRadius) {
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
  const walls = gameState.walls;

  // Draw walls (simple line segments)
  walls.forEach(wall => {
    ctx.save();
    ctx.strokeStyle = "#6b5b95"; // nebula-like purple
    ctx.lineWidth = wall.thickness;
    ctx.lineCap = "round"; // rounded ends look nicer
    ctx.beginPath();
    ctx.moveTo(wall.x1, wall.y1);
    ctx.lineTo(wall.x2, wall.y2);
    ctx.stroke();
    ctx.restore();
  });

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