/*
  Bird Box
  by Rithu, Lorelei & Zijun
  This project is a simulation of birds flying in a box, where the birds are affected by hotspots that represent Wifi signal fields. The birds exhibit flocking behavior and respond to the signal strength in their environment. Inspired by the concept of invisible forces in our skies and invisible pollution, the simulation visualizes how these forces can disorient and harm living creatures in the form of a digital canary flock. The birds health is affected by the signal strength, and they can die if exposed to high levels of signal for too long and their flocking patterns are affecteed when there are more hotspots and more pollution in the environment.
*/

const BOX = {
  x: 160,
  y: 60,
  w: 0,
  h: 0
};

const SETTINGS = {
  birdCount: 80,
  birdSpeed: 2,
  maxSpeed: 4,
  separationDistance: 35,
  maxForce: 0.05,
  separationWeight: 1.5,
  perceptionDistance: 90,
  alignmentWeight: 1.0,
  cohesionWeight: 1.0,
  // fullDisruptionSignal must be greater than safeSignal to avoid division by zero.
  safeSignal: 0.45,
  fullDisruptionSignal: 1.0,
  healthDrain: 0.02,
  healthRegen: 0.0006,
  avoidanceWeight: 2,
  avoidanceSampleDistance: 20,
  avoidanceLookAhead: 40,


  peakToRadius: 150,

  hotspots: [
    { name: "TENexusSG", peakRange: [0.5, 1.8] },
    { name: "eduroam", peakRange: [0.8, 1.3] },
    { name: "NTUGUEST", peakRange: [0.6, 1.2] },
    { name: "Ashley's iPhone 8", peakRange: [0.3, 0.8] },
    { name: "AP0E04F0-5G", peakRange: [0.7, 1,5] },
  ],
  phoneHotspot: {
    name: "Mobile Hotspot",
    peakRange: [0.7, 1.2],
    maxPhones: 30
  }
};

const STYLE = {
  birdSize: 7,
  fieldCellSize: 10,
  fieldOpacity: 150,
  deadBirdSize: 4,
};

let birds = [];
let sources = [];
let phonePlaced = 0;

const VIEW_MODES = {
  HIDDEN: 0,
  FIELD: 1,
  MAP: 2,
};
let viewMode = VIEW_MODES.HIDDEN;
let paused = false;

let gradientConfig;

// topographical map variables
let hMap = [];
let res = 7;
let thresh = 3;
let t = 0;

function getRadius(peak) {
  return peak * SETTINGS.peakToRadius;
}

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);

  // Keep the simulation area away from the screen edges for a clear map layout.
  const bottomMargin = 100;
  const minBoxHeight = windowHeight * 0.6;

  // The box position and width are randomized once so each reset starts with
  // a slightly different composition while remaining inside the viewport.
  BOX.x = random(0.15, 0.3) * width;
  BOX.y = random(0.04, 0.2) * height;
  BOX.w = width - BOX.x - random(0.12, 0.2) * width;

  const maxBoxHeight = height - BOX.y - bottomMargin;
  BOX.h = random(minBoxHeight, maxBoxHeight);

  resetSimulation();

  for (let i = 0; i < 1 + BOX.w / res; i++) {
    hMap[i] = [];
    for (let j = 0; j < 1 + BOX.h / res; j++) {
      hMap[i][j] = noise(i / 50, j / 50) * 100;
    }
  }
}

function initHotspots() {
  sources = SETTINGS.hotspots.map(preset => ({
    name: preset.name,
    x: random(0.1, 0.9) * BOX.w,
    y: random(0.1, 0.9) * BOX.h,
    peak: random(preset.peakRange[0], preset.peakRange[1]),
    isPhone: false
  }));
}

function resetSimulation() {
  // Week 5 - Randomness & Noise:
  // Random hotspot placement and random initial bird positions vary every reset.
  initHotspots();
  phonePlaced = 0;

  birds = [];
  paused = false;

  for (let i = 0; i < SETTINGS.birdCount; i++) {
    const x = random(BOX.w);
    const y = random(BOX.h);
    birds.push(new Bird(x, y));
  }

  // inverse of original colours 
  const Yellow = color(246, 168, 72);
  const Orange = color(243, 121, 65);

  const flipX = random() > 0.5;
  gradientConfig = {
    x0: flipX ? BOX.w : 0,
    y0: 0,
    x1: flipX ? 0 : BOX.w,
    y1: BOX.h,
    startColor: Yellow,
    endColor: Orange
  };
}

function draw() {
  background(16, 5, 33);

  // Week 7 - Cybernetics & Emergence:
  // Each agent senses and responds to the shared signal field, creating flock behaviour.
  push();
  drawingContext.beginPath();
  drawingContext.rect(BOX.x, BOX.y, BOX.w, BOX.h);
  drawingContext.clip();
  translate(BOX.x, BOX.y);

  // The three modes share the same simulation, but each only changes how the
  // terrain, signal distribution, or hotspot data is visually represented.
  if (viewMode === 0) { viewMode1(); }
  else if (viewMode === 1) { viewMode2(); }
  else if (viewMode === 2) { viewMode3(); }

  if (!paused) {
    noStroke();
    // Sense first so every bird reads the signal field before forces are calculated.
    // This prevents earlier birds in the array from acting with fresher data.
    for (const bird of birds) {
      bird.sense();
    }

    for (const bird of birds) {
      if (!bird.alive) continue;

      // Week 6 - Autonomous Agents:
      // Combine separation, alignment, and cohesion with signal avoidance.
      const separation = bird.separate(birds);
      const alignment = bird.align(birds);
      const cohesion = bird.cohere(birds);
      const avoidance = bird.avoidSignal();

      separation.mult(SETTINGS.separationWeight);
      alignment.mult(SETTINGS.alignmentWeight);
      cohesion.mult(SETTINGS.cohesionWeight * (1 - bird.danger));
      avoidance.mult(SETTINGS.avoidanceWeight);

      bird.applyForce(separation);
      bird.applyForce(alignment);
      bird.applyForce(cohesion);
      bird.applyForce(avoidance);
    }

    for (const bird of birds) {
      bird.update();
      bird.acceleration.mult(0);
      bird.flappingangle += bird.flappingspeed * (1 - bird.danger);
    }
  }

  for (const bird of birds) {
    bird.render();
  }
  pop();

  const birdsLeft = birds.filter(bird => bird.alive).length;

  // perspective quads
  noStroke();
  fill(59, 41, 107, 40);
  quad(0, 0, BOX.x, BOX.y, BOX.x, BOX.y + BOX.h, 0, height);
  quad(BOX.x + BOX.w, BOX.y, width, 0, width, height, BOX.x + BOX.w, BOX.y + BOX.h);

  fill(59, 41, 107, 90);
  quad(0, 0, width, 0, BOX.x + BOX.w, BOX.y, BOX.x, BOX.y);

  // UI text
  textFont('monospace');
  textSize(11);
  noStroke();
  fill(235, 198, 142);
  textStyle(NORMAL);
  textAlign(LEFT);
  text("tap on the map to interact with the birds",6, BOX.y + 10, BOX.x - 10, BOX.h - 20);

  const controls = [
  { key: "'F':", desc: "toggle viewing mode" },
  { key: "'SPACE':", desc: "pause simulation" },
  { key: "'R':", desc: "reset simulation" }
];

let currentY = BOX.y + 90;
const leftX = 6;
const rightEdge = BOX.x - 10;
const descMaxWidth = BOX.x - 75; 
for (const item of controls) {

  textAlign(LEFT, TOP);
  fill(235, 198, 142);
  text(item.key, leftX, currentY);

  textAlign(RIGHT, TOP);
  fill(151, 138, 219, 170);
  text(item.desc, rightEdge - descMaxWidth, currentY, descMaxWidth);

  const lineCount = ceil(textWidth(item.desc) / descMaxWidth);
  currentY += max(1, lineCount) * 15 + 12; // 15px per line + 12px gap between rows
}
  textSize(14);
  fill(151, 138, 219, 130);
  textStyle(NORMAL);
  textAlign(LEFT);
  text("BIRDS REMAINING: ",BOX.x + BOX.w -210, BOX.y + BOX.h + 20);

  const deathRatio = 1-birdsLeft/SETTINGS.birdCount
  fill(255, 168-110 * deathRatio, 72-62 * deathRatio);
  textStyle(ITALIC);
  text(birdsLeft + " / " + SETTINGS.birdCount , BOX.x + BOX.w -60, BOX.y + BOX.h + 20)

  textSize(16);
  fill(151, 138, 219, 130);
  textStyle(NORMAL);
  textAlign(LEFT);
  text("BIRD BOX reveals the invisible forces in our skies. Our phones and routers emit radiofrequency fields, silently disorienting the living things around us.\n\n Near the signal hotspots, flocks break apart. Prolonged exposure is fatal, leaving constellations of red dots where birds perish.\n CLick anywhere on the map to create another hotspot. ", BOX.x + BOX.w + 10, BOX.y + 20, windowWidth - BOX.x - BOX.w - 20, BOX.h - 20);

  textSize(12);
  fill(235, 198, 142,170)
  text("(1) physical terrain: \nwhat we see\n\n(2) disrupted airspace: \nwhat the birds experience\n\n(3) nearby devices: \nsignal reach and strength",leftX,BOX.h+BOX.y-150,rightEdge)
  
  fill(235, 198, 142)
  textFont('verdana');
  textStyle(BOLD);
  text("MAP MODES",leftX,BOX.h+BOX.y-170,rightEdge)


  fill(151, 138, 219);
  textSize(11);
  textStyle(NORMAL);
  text("by Rithu, Lorelei & Zijun", BOX.x + 115, BOX.y - 18);
  textFont('verdana')
  textSize(19);
  textStyle(BOLD);
  text("BIRD BOX", BOX.x, BOX.y - 25);
  
}

function signalAt(x, y) {
  let total = 0;

  // Week 4 - Waves & Distribution:
  // Each hotspot contributes an inverse-distance signal strength.
  // The map() call creates a linear falloff: full strength at the centre,
  // decreasing to zero at the edge of that hotspot's effective radius.
  for (const source of sources) {
    const radius = getRadius(source.peak);
    const distance = dist(x, y, source.x, source.y);
    if (distance < radius) {
      const contribution = map(distance, 0, radius, source.peak, 0);
      total += contribution;
    }
  }
  return total;
}

function Bird(x, y) {
  // Position and velocity are separate vectors: position stores location,
  // velocity stores direction and speed, and acceleration accumulates this frame's forces.
  this.position = createVector(x, y);
  this.velocity = p5.Vector.random2D();
  this.velocity.setMag(SETTINGS.birdSpeed);
  this.acceleration = createVector(0, 0);
  this.signal = 0;
  this.danger = 0;
  this.health = 1;
  this.alive = true;
  this.flappingangle = random(TWO_PI);
  this.flappingspeed = random(0.1, 0.5);
}

Bird.prototype.sense = function () {
  if (!this.alive) return;

  // Week 4 - Waves & Distribution:
  // Sample the distance-based radio signal field at the bird's current position.
  this.signal = signalAt(this.position.x, this.position.y);
  // Map the raw signal into a 0-to-1 danger value. Values below the safe threshold
  // become 0, values above the full-disruption threshold become 1, and the middle
  // is linearly interpolated. constrain() guarantees that the result stays valid.
  this.danger = constrain(
    map(this.signal, SETTINGS.safeSignal, SETTINGS.fullDisruptionSignal, 0, 1),
    0,
    1
  );
};

Bird.prototype.applyForce = function (force) {
  this.acceleration.add(force);
};

Bird.prototype.avoidSignal = function () {
  const steering = createVector(0, 0);
  if (!this.alive) return steering;

  // This is a local steering heuristic: no bird knows the whole field.
  // It looks ahead and compares signal samples in four directions. A large
  // left-minus-right value means the bird should steer right, and similarly
  // above-minus-below means the bird should steer downward.
  const ahead = this.velocity.copy();
  ahead.setMag(SETTINGS.avoidanceLookAhead);

  const probeX = this.position.x + ahead.x;
  const probeY = this.position.y + ahead.y;
  const step = SETTINGS.avoidanceSampleDistance;

  const center = signalAt(probeX, probeY);
  const left = signalAt(probeX - step, probeY);
  const right = signalAt(probeX + step, probeY);
  const above = signalAt(probeX, probeY - step);
  const below = signalAt(probeX, probeY + step);

  if (Math.max(center, left, right, above, below) <= SETTINGS.safeSignal) {
    return steering;
  }

  steering.set(left - right, above - below);

  if (steering.magSq() < 0.000001) {
    steering.set(-this.velocity.x, -this.velocity.y);
    if (steering.magSq() === 0) {
      steering.set(1, 0);
    }
  }

  steering.setMag(SETTINGS.maxSpeed);
  steering.sub(this.velocity);
  steering.limit(SETTINGS.maxForce);

  return steering;
};

Bird.prototype.update = function () {
  if (!this.alive) return;

  // Week 7 - Cybernetics & Emergence:
  // Signal danger feeds back into health; recovered and exposed birds alter the flock.
  // Exposure drains health faster as danger approaches 1, while safety gives
  // a small fixed recovery. This makes survival a negative feedback loop.
  if (this.danger > 0) {
    this.health -= SETTINGS.healthDrain * this.danger;
  } else {
    this.health += SETTINGS.healthRegen;
  }

  this.health = constrain(this.health, 0, 1);

  if (this.health <= 0) {
    this.alive = false;
    this.velocity.mult(0);
    this.acceleration.mult(0);
    return;
  }

  this.velocity.add(this.acceleration);
  this.velocity.limit(SETTINGS.maxSpeed);
  this.position.add(this.velocity);

  // Week 3 - Modulo:
  // Wrap the bird to the opposite side instead of letting it leave the box.
  this.position.x = (this.position.x + BOX.w) % BOX.w;
  this.position.y = (this.position.y + BOX.h) % BOX.h;

  this.acceleration.mult(0);
};

Bird.prototype.render = function () {
  const isFieldMode = viewMode === VIEW_MODES.FIELD;

  if (!this.alive) {
    fill(250, 0, 11);
    circle(this.position.x, this.position.y, STYLE.deadBirdSize);
    return;
  }
if (isFieldMode) {
    fill(16, 5, 33);
    stroke(16, 5, 33);
  } else {
    const birdCol = color(246, 168 - 100 * this.danger, 72);
    fill(birdCol);
    stroke(birdCol);
  }
  strokeWeight(1.2); 

  push();
  translate(this.position.x, this.position.y);
  rotate(this.velocity.heading() + HALF_PI);

  const size = STYLE.birdSize;
  const wingTipY = sin(this.flappingangle) * (size * 0.8);

  drawingContext.beginPath();
  drawingContext.moveTo(0, 0);

  // Left Wing
  drawingContext.quadraticCurveTo(-size * 0.5, wingTipY - size * 0.02, -size, wingTipY);
  drawingContext.quadraticCurveTo(-size * 0.5, wingTipY + size * 0.1, 0, size * 0.15);

  // Right Wing
  drawingContext.quadraticCurveTo(size * 0.5, wingTipY + size * 0.1, size, wingTipY);
  drawingContext.quadraticCurveTo(size * 0.5, wingTipY - size * 0.02, 0, 0);

  drawingContext.closePath();
  drawingContext.fill();
  drawingContext.stroke(); 
  pop();

  noStroke(); 
};

// Week 6 - Autonomous Agents:
// This rule repels the bird from nearby flock members to avoid collisions.
Bird.prototype.separate = function (birds) {
  const steering = createVector(0, 0);
  // Squared distance is used for the radius test because it avoids the expensive
  // square-root operation until an actual distance is not needed.
  const sepDistSq = SETTINGS.separationDistance * SETTINGS.separationDistance;
  let count = 0;

  for (const other of birds) {
    if (other === this || !other.alive) continue;

    const dx = this.position.x - other.position.x;
    const dy = this.position.y - other.position.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > 0 && distSq < sepDistSq) {
      // Dividing by distSq makes very close neighbours influence the result more,
      // while distant neighbours within the radius contribute less.
      steering.x += dx / distSq;
      steering.y += dy / distSq;
      count++;
    }
  }

  if (count > 0) {
    steering.div(count);
    if (steering.magSq() > 0) {
      // Convert the averaged neighbour velocity into a desired velocity,
      // then subtract the bird's own velocity to obtain the steering change.
      steering.setMag(SETTINGS.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(SETTINGS.maxForce);
    }
  }

  return steering;
};

// Week 6 - Autonomous Agents:
// This rule averages nearby velocities so the flock moves in a shared direction.
Bird.prototype.align = function (birds) {
  const steering = createVector(0, 0);
  const percDistSq = SETTINGS.perceptionDistance * SETTINGS.perceptionDistance;
  let count = 0;

  for (const other of birds) {
    if (other === this || !other.alive) continue;

    const dx = this.position.x - other.position.x;
    const dy = this.position.y - other.position.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > 0 && distSq < percDistSq) {
      steering.x += other.velocity.x;
      steering.y += other.velocity.y;
      count++;
    }
  }

  if (count > 0) {
    steering.div(count);
    if (steering.magSq() > 0) {
      steering.setMag(SETTINGS.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(SETTINGS.maxForce);
    }
  }

  return steering;
};

// Week 6 - Autonomous Agents:
// This rule steers toward the average position of nearby flock members.
Bird.prototype.cohere = function (birds) {
  const steering = createVector(0, 0);
  const percDistSq = SETTINGS.perceptionDistance * SETTINGS.perceptionDistance;
  let count = 0;

  for (const other of birds) {
    if (other === this || !other.alive) continue;

    const dx = this.position.x - other.position.x;
    const dy = this.position.y - other.position.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > 0 && distSq < percDistSq) {
      steering.x += other.position.x;
      steering.y += other.position.y;
      count++;
    }
  }

  if (count > 0) {
    steering.div(count);
    // The average neighbour position is treated as the centre of the local flock.
    // Subtracting this bird's position creates a vector pointing back to that centre.
    steering.sub(this.position);
    if (steering.magSq() > 0) {
      steering.setMag(SETTINGS.maxSpeed);
      steering.sub(this.velocity);
      steering.limit(SETTINGS.maxForce);
    }
  }

  return steering;
};

function viewMode1() {
  background(11, 13, 16);

  // Week 5 - Randomness & Noise:
  // Animate a 3D Perlin-noise value to create the changing terrain height map.
  // Topographical map code adapted from:
  // https://editor.p5js.org/rjgilmour/sketches/l3XM1tz6d
  if (!paused) {
    for (let i = 0; i < 1 + BOX.w / res; i++) {
      hMap[i] = [];
      for (let j = 0; j < 1 + BOX.h / res; j++) {
        hMap[i][j] = noise((i + t / 5) / 100, (j + t / 10) / 100, t / 2500) * 100;
      }
    }
    t += 1;
  }

  for (let i = 0; i < 1 + BOX.w / res; i++) {
    for (let j = 0; j < 1 + BOX.h / res; j++) {
      if (i < BOX.w / res && j < BOX.h / res) {
        // Each grid square has four corner heights. The floor()/threshold comparison
        // groups nearby heights into contour bands, then interpolates where a contour
        // crosses an edge instead of simply drawing along the grid itself.
        let a = floor(hMap[i][j] / thresh);
        let b = floor(hMap[i + 1][j] / thresh);
        let c = floor(hMap[i][j + 1] / thresh);
        let d = floor(hMap[i + 1][j + 1] / thresh);

        let ab = 0;
        let ac = 0;
        let bcx = 0;
        let bcy = 0;
        let bd = 0;
        let cd = 0;
        let height = 0;

        if (a != b) {
          let contourValue = thresh * max(a, b);
          height = contourValue;
          // Linear interpolation finds the exact fractional position where the
          // edge value crosses the selected contour, rather than snapping to a corner.
          let diff = abs(hMap[i][j] - hMap[i + 1][j]);
          let add = abs(hMap[i][j] - contourValue);
          ab = i * res + res * add / diff;
        }

        if (a != c) {
          let contourValue = thresh * max(a, c);
          height = contourValue;
          let diff = abs(hMap[i][j] - hMap[i][j + 1]);
          let add = abs(hMap[i][j] - contourValue);
          ac = j * res + res * add / diff;
        }

        if (c != d) {
          let contourValue = thresh * max(c, d);
          height = contourValue;
          let diff = abs(hMap[i][j + 1] - hMap[i + 1][j + 1]);
          let add = abs(hMap[i][j + 1] - contourValue);
          cd = i * res + res * add / diff;
        }

        if (b != c) {
          let contourValue = thresh * max(b, c);
          height = contourValue;
          let diff = abs(hMap[i + 1][j] - hMap[i][j + 1]);
          let add = abs(hMap[i + 1][j] - contourValue);
          bcx = (i + 1) * res - res * add / diff;
          bcy = j * res + res * add / diff;
        }

        if (b != d) {
          let contourValue = thresh * max(b, d);
          height = contourValue;
          let diff = abs(hMap[i + 1][j] - hMap[i + 1][j + 1]);
          let add = abs(hMap[i + 1][j] - contourValue);
          bd = j * res + res * add / diff;
        }

        stroke(76, 0, 153, 80);
        strokeWeight(1);
        if (height % 9 == 0) {
          strokeWeight(2);
        }

        // The variables ending in a, b, c or d mark points where a contour crosses
        // that edge. Connecting available points turns each grid cell into line segments.
        if (ab) {
          if (ac) {
            line(ab, j * res, i * res, ac);
          }
          if (bcx || bcy) {
            line(ab, j * res, bcx, bcy);
          }
        } else if (ac) {
          if (bcx || bcy) {
            line(i * res, ac, bcx, bcy);
          }
        }

        if (cd) {
          if (bd) {
            line(cd, (j + 1) * res, (i + 1) * res, bd);
          }
          if (bcx || bcy) {
            line(cd, (j + 1) * res, bcx, bcy);
          }
        } else if (bd) {
          if (bcx || bcy) {
            line((i + 1) * res, bd, bcx, bcy);
          }
        }
      }
    }
  }
}

function viewMode2() {
  // Week 4 - Waves & Distribution:
  // The dotted field is warped by each hotspot's distance and signal strength.
  const gradient = drawingContext.createLinearGradient(
    gradientConfig.x0,
    gradientConfig.y0,
    gradientConfig.x1,
    gradientConfig.y1
  );
  gradient.addColorStop(0, gradientConfig.startColor);
  gradient.addColorStop(1, gradientConfig.endColor);
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, BOX.w, BOX.h);

  const spacing = 18;
  noStroke();

  // Each dot begins on a regular row-and-column grid. Nearby hotspots add
  // displacement vectors and strength values, so the final pattern is still
  // ordered but visibly distorted where stronger signals occur.
  let row = 0;
  for (let y = 0; y <= BOX.h + spacing; y += spacing * 0.866) {
    const xOffset = (row % 2 === 0) ? 0 : spacing * 0;

    for (let x = -spacing; x <= BOX.w + spacing; x += spacing) {
      const baseX = x + xOffset;
      const baseY = y;

      let totalStrength = 0;
      let pushX = 0;
      let pushY = 0;

      for (const source of sources) {
        const radius = getRadius(source.peak);
        // dx/dy describe the dot-to-hotspot direction. Falloff multiplies both
        // displacement and strength, making distant dots move and grow much less.
        const dx = baseX - source.x;
        const dy = baseY - source.y;
        const distance = sqrt(dx * dx + dy * dy);

        if (distance < radius * 1.4 && distance > 0.001) {
          const normalizedDist = distance / (radius * 1.4);
          const falloff = pow(1 - normalizedDist, 1.5);
          totalStrength += source.peak * falloff;

          const warpAmount = falloff * normalizedDist * (spacing * 1.2) * source.peak;
          pushX += (dx / distance) * warpAmount;
          pushY += (dy / distance) * warpAmount;
        }
      }

      // Independent Perlin-noise offsets add smooth, organic wobble. Taking the
      // result from 0.5 to -0.5 makes it possible for dots to wobble in either axis.
      const wobbleX = (noise(baseX * random(0.01, 0.05), baseY * random(0.01, 0.05)) - 0.5) * (spacing * 0.5);
      const wobbleY = (noise(baseX * random(0.01, 0.05) + 50, baseY * random(0.01, 0.05) + 50) - 0.5) * (spacing * 0.35);

      const finalX = baseX + pushX + wobbleX;
      const finalY = baseY + pushY + wobbleY;

      // Low signal values keep small dots; stronger combined values enlarge dots
      // up to a capped intensity, preventing a hotspot cluster from growing infinitely.
      const intensity = constrain(totalStrength, 0, 1.5);
      const dotDiameter = map(intensity, 0, 1.3, spacing * 0.4, spacing * 1.3);

      fill(180, 0, 0);
      noStroke();
      circle(finalX, finalY, dotDiameter);
    }
    row++;
  }
}

function viewMode3() {
  // Week 4 - Waves & Distribution:
  // Display hotspot locations and the spatial radius reached by each signal.
  background(151, 138, 219, 90);
  noStroke();
  fill(16, 5, 33);
  textSize(10);
  textFont('monospace');

  for (const source of sources) {
    const radius = getRadius(source.peak);
    text(source.name + " " + source.peak.toFixed(2), source.x + 12, source.y);

    noFill();
    stroke(16, 5, 33);
    strokeWeight(1);
    circle(source.x, source.y, radius * 2);
    noStroke();
    fill(16, 5, 33);
  }
}

function keyPressed() {
  if (key === "f" || key === "F") {
    viewMode = (viewMode + 1) % Object.keys(VIEW_MODES).length;
  }

  if (key === " ") {
    paused = !paused;
    return false;
  }

  if (key === "r" || key === "R") {
    resetSimulation();
  }
}

function mousePressed() {
  const localX = mouseX - BOX.x;
  const localY = mouseY - BOX.y;

  // Convert the global screen click into local map coordinates and reject clicks
  // outside the simulation box so new hotspots cannot be placed on the interface.
  if (localX < 0 || localX >= BOX.w || localY < 0 || localY >= BOX.h) {
    return;
  }

  // Week 7 - Cybernetics & Emergence:
  // User-created hotspots become new inputs that change bird behaviour in real time.
  const phoneCfg = SETTINGS.phoneHotspot;
  if (phonePlaced >= phoneCfg.maxPhones) {
    return;
  }

  sources.push({
    name: phoneCfg.name,
    x: localX,
    y: localY,
    peak: random(phoneCfg.peakRange[0], phoneCfg.peakRange[1]),
    isPhone: true,
  });

  phonePlaced++;
}