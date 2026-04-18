// Grab the canvas and 2D drawing context
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const resetButton = document.getElementById("resetButton");
const nextButton = document.getElementById("nextButton");
const messageSpan = document.getElementById("message");

resetButton.addEventListener("click", resetGame);
nextButton.addEventListener("click", nextLevel);

function resetGame() {
  gameState = createInitialGameState(gameState.currentLevel);
  messageSpan.textContent = "";
  nextButton.style.display = "none";
}

function nextLevel() {
  const next = gameState.currentLevel + 1;
  gameState = createInitialGameState(next);
  messageSpan.textContent = "";
  nextButton.style.display = "none";
}

// Set canvas size (you can tweak these)
canvas.width = 800;
canvas.height = 600;

function createInitialGameState(level = 1) {
  const baseState = {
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
    walls: [],
    comet: {
      x: 50,
      y: canvas.height - 80,
      radius: 20,
      speed: 300,
      vx: 0,
      vy: 0,
      isPlaced: false,
      isAiming: false,
      isMoving: false,
      isPushing: false,
      pushingWallIndex: -1
    },
    inputMode: "idle",
    currentLevel: level,
    levelComplete: false
  };

  // Configure per-level walls (for now, just two demo layouts)
  if (level === 1) {
    baseState.walls.push({
      x1: canvas.width / 4,
      y1: canvas.height / 2,
      x2: (canvas.width * 3) / 4,
      y2: canvas.height / 2,
      thickness: 8
    });
  } else if (level === 2) {
    // Example: slightly higher wall
    baseState.walls.push({
      x1: canvas.width / 4,
      y1: canvas.height / 2 - 40,
      x2: (canvas.width * 3) / 4,
      y2: canvas.height / 2 - 40,
      thickness: 8
    });
  }

  return baseState;
}

// Our current live game state
let gameState = createInitialGameState(1);

canvas.addEventListener("click", onCanvasClick);

function onCanvasClick(event) {
  if (gameState.levelComplete) {
    // Ignore input after completion; wait for Reset or Next
    return;
  }


  const rect = canvas.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;

  const star = gameState.star;
  const comet = gameState.comet;

  if (gameState.inputMode === "idle") {
    // 1) Check if we clicked the comet icon (sidebar)
    const dcx = mouseX - comet.x;
    const dcy = mouseY - comet.y;
    const distCometIcon = Math.sqrt(dcx * dcx + dcy * dcy);

    if (distCometIcon <= comet.radius && !comet.isPlaced && !comet.isMoving) {
      // Start placing the comet
      gameState.inputMode = "placingComet";
      return;
    }

    // 2) Otherwise, check if we clicked the star to move it
    const dx = mouseX - star.x;
    const dy = mouseY - star.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance <= star.radius) {
      const target = gameState.target;
      const tx = target.x - star.x;
      const ty = target.y - star.y;
      const len = Math.sqrt(tx * tx + ty * ty);

      if (len > 0) {
        const nx = tx / len;
        const ny = ty / len;

        star.vx = nx * star.speed;
        star.vy = ny * star.speed;
        star.isMoving = true;
      }

      return;
    }

  } else if (gameState.inputMode === "placingComet") {
    // Place comet in the field at click position
    comet.x = mouseX;
    comet.y = mouseY;
    comet.isPlaced = true;
    comet.isAiming = true;
    gameState.inputMode = "aimingComet";
    return;

  } else if (gameState.inputMode === "aimingComet") {
    // Set comet direction based on click
    const dx = mouseX - comet.x;
    const dy = mouseY - comet.y;
    const len = Math.sqrt(dx * dx + dy * dy);

    if (len > 0) {
      const nx = dx / len;
      const ny = dy / len;

      comet.vx = nx * comet.speed;
      comet.vy = ny * comet.speed;
      comet.isMoving = true;
      comet.isAiming = false;
      gameState.inputMode = "idle";
    }

    return;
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
  const comet = gameState.comet;

  // --- Star movement & wall blocking ---
  if (star.isMoving) {
    const newX = star.x + star.vx * dt;
    const newY = star.y + star.vy * dt;

    let collidedWithWall = false;

    for (const wall of walls) {
      if (circleIntersectsSegment(newX, newY, star.radius, wall.x1, wall.y1, wall.x2, wall.y2)) {
        collidedWithWall = true;
        break;
      }
    }

    if (!collidedWithWall) {
      star.x = newX;
      star.y = newY;
    } else {
      star.vx = 0;
      star.vy = 0;
      star.isMoving = false;
    }

    // Check if we've reached (or passed) the target
    const dx = target.x - star.x;
    const dy = target.y - star.y;
    const distanceSq = dx * dx + dy * dy;
    const stopRadius = target.radius * target.radius;

    if (distanceSq <= stopRadius && !gameState.levelComplete) {
      star.x = target.x;
      star.y = target.y;
      star.vx = 0;
      star.vy = 0;
      star.isMoving = false;

      gameState.levelComplete = true;
      messageSpan.textContent = "Level " + gameState.currentLevel + " complete!";
      nextButton.style.display = "inline-block";
    }
  }

  // --- Comet movement & wall shove ---
  if (comet.isMoving) {
    const newX = comet.x + comet.vx * dt;
    const newY = comet.y + comet.vy * dt;

    let hitWall = null;

    for (const wall of walls) {
      if (circleIntersectsSegment(newX, newY, comet.radius, wall.x1, wall.y1, wall.x2, wall.y2)) {
        hitWall = wall;
        break;
      }
    }

    if (!hitWall) {
      // No collision: move comet
      comet.x = newX;
      comet.y = newY;
    } else {
      // Collision: start pushing this wall continuously
      const wallIndex = walls.indexOf(hitWall);
      comet.isPushing = true;
      comet.pushingWallIndex = wallIndex;
      // Keep comet moving; don't stop its velocity
      comet.x = newX;
      comet.y = newY;
    }
  }
    // --- Comet pushing behavior ---
  if (comet.isPushing) {
    const idx = comet.pushingWallIndex;
    if (idx < 0 || idx >= walls.length) {
      // Safety: no valid wall to push anymore
      comet.isPushing = false;
    } else {
      const wall = walls[idx];

      // Move comet forward
      const moveX = comet.vx * dt;
      const moveY = comet.vy * dt;

      comet.x += moveX;
      comet.y += moveY;

      // Move wall forward by the same amount
      wall.x1 += moveX;
      wall.y1 += moveY;
      wall.x2 += moveX;
      wall.y2 += moveY;

      // Check if both comet and wall are off-screen
      const offRight  = wall.x1 > canvas.width && wall.x2 > canvas.width && comet.x > canvas.width;
      const offLeft   = wall.x1 < 0 && wall.x2 < 0 && comet.x < 0;
      const offBottom = wall.y1 > canvas.height && wall.y2 > canvas.height && comet.y > canvas.height;
      const offTop    = wall.y1 < 0 && wall.y2 < 0 && comet.y < 0;

      if (offRight || offLeft || offBottom || offTop) {
        // Remove the wall from the array
        walls.splice(idx, 1);

        // Reset comet (you can tweak this behavior)
        comet.isPushing = false;
        comet.isMoving = false;
        comet.vx = 0;
        comet.vy = 0;
        comet.isPlaced = false;
        comet.pushingWallIndex = -1;
      }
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

  const comet = gameState.comet;

  // Draw comet in the field (if placed)
  if (comet.isPlaced) {
    ctx.save();
    ctx.fillStyle = "#ff9966";
    ctx.beginPath();
    ctx.arc(comet.x, comet.y, comet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw comet icon in sidebar (always visible for now)
  ctx.save();
  ctx.strokeStyle = comet.isPlaced ? "#555555" : "#ff9966"; // greyed if used
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gameState.comet.x, gameState.comet.y, comet.radius, 0, Math.PI * 2);
  ctx.stroke();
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