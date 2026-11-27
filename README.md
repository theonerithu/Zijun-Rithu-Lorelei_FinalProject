# Zijun-Rithu-Lorelei_FinalProject
**BIRD BOX.** 

A project of Digital Canaries Visualizing Wi-Fi Congestion

<img width="1920" height="1080" alt="Screenshot 2026-11-27 212849" src="https://github.com/user-attachments/assets/9e296412-a10f-4e33-bba6-9f91d8bdb9ab" />

**1. Why did we make this project?**

   We were inspired by the historical concept of canaries in the coal mine and the little contraption the miner had made to resuscitate them after they had served their purpose of detecting invisible hazardous gases. As our reliance on wireless technology grows, the air around us becomes increasingly congested with overlapping Wi-Fi signals, data packets, and radio frequencies. Without the birds' humanly impossible characteristics, the human miners wouldn't know or have a way to perceive deadly gases. These radio signals lie beyond our field of sensory experience, and we remain oblivious to how bad it is getting; while there may not be conclusive evidence of its harms and disruptions yet, it is prudent to practice mindfulness or at least just be aware of its existence.

**2. Target Audience and Intended Experience:**

   This piece is intended for everyday technology users, digital natives, and gallery or web audiences who interact with digital devices constantly without thinking about their metaphysical presence in the space around them. The program is intended to use the device's wifi chip to take the signal strengths and directions of all the nearby wifi signals and map them out on a 2D plane where your canary flock will live. If you are in a space where it's really highly polluted with signals, you can see your usually peaceful and flocking birds fly more chaotically, lose coordination with their flock, and even die as they try to navigate the deadly congested "signal signature" of wherever you are(representation pictured below). Attaching this simple pet of sorts that you care about to this issue will gently nudge people into thinking, "Wait, why do we even need this many wifi points?" "Does each house really need multiple Wi-Fi networks?" and so on. What starts as caring for your digital pet flock turns into awareness of this issue and hopefully inspires mindfulness when they set up their own homes or workspaces.

 <img width="1920" height="1080" alt="Screenshot 2026-11-27 213440" src="https://github.com/user-attachments/assets/ac617e4f-3e24-4ad9-86a6-319f3e8f7609" />

 Through three toggleable perspectives, we want the audience to experience the contrast between what humans perceive and what living organisms experience:

Mode 1 – Physical Terrain (viewMode1): Represents the quiet, seemingly undisturbed physical landscape we see, while birds mysteriously scatter and perish into red dots (STYLE.deadBirdSize).

Mode 2 – Disrupted Airspace (viewMode2): Reveals the invisible distortion fields warping the environment around signal sources.

Mode 3 – Nearby Devices (viewMode3): Exposes the exact sources and spatial radii of everyday hotspots (TENexusSG, eduroam, NTUGUEST, Ashley's iPhone 8, AP0E04F0-5G are randomized presets in this case).

For the sake of this project and demonstration, which doesn't have all the features implemented, clicking on the map to drop up to 30 additional "Mobile Hotspot" sources, users can directly experience how adding personal devices compounds signal congestion and pushes the flock toward collapse.

**3. Implementation & Generative Techniques**

   This project uses JavaScript and the p5.js library and the native HTML5 Canvas drawingContext API (used for clipping the simulation boundary via drawingContext.clip(), rendering linear gradients in viewMode2(), and drawing quadratic Bezier bird wings in Bird.prototype.render()).
   
   We used weeks 3, 4, 5, 6, and 7's content to make this project. Week 3's modulo logic in the bird logic to make them wrap around the screen, in the keypressed function to cycle through the three view modes with one button, and in the background function that we had borrowed from "rjgilmour" to make every third contour line thicker.
   
   Week 4's waves and distribution logic, we made each hotspot's radius scale with its randomly assigned signal strength. Using the dist() function, the signal strength decays from the center, and overlapping zones add up to form the signal field, which the birds interact with and is represented by the grid of dots that scale to the signal intensity in view mode 2.
   
   Week 5's Noise and Randomness is used to vary the box dimensions, hotspot coordinates, signal peak ranges, initial bird positions, wing-flapping speeds, and background gradient orientation on every reset. Continuous 3D Perlin noise (noise((i + t / 5) / 100, (j + t / 10) / 100, t / 2500) * 100) generates the animated topographical height map (hMap) in viewMode1(), while 2D Perlin noise adds subtle organic wobble (wobbleX, wobbleY) to the warped signal field in viewMode2().
   
   Week 6's Autonomous Agents is the backbone of this project, with the boids and flocking behavior. Each Bird operates as an autonomous boid driven by vector steering forces (position, velocity, acceleration) in draw(). Every frame, living birds compute three flocking behaviors, separate(), align(), and cohere(), alongside an avoidSignal() steering logic that looks ahead of the bird in four directions (left, right, above, below) to steer away from hazardous signal hotspots.
   
   Week 7's Cybernetics and Emergence also plays a part and drives the flock's collective behavior using feedback loops between the agents and the environment. In Bird.prototype.sense(), local signal strength is mapped into a 0 to 1 danger value between SETTINGS.safeSignal (0.45) and SETTINGS.fullDisruptionSignal (1.0). Higher danger weakens flock cohesion (cohesionWeight * (1 - bird.danger)), slows wing-flapping (flappingspeed * (1 - bird.danger)), shifts bird coloration toward red, and drains this.health (SETTINGS.healthDrain * this.danger), while safe zones allow slow recovery (SETTINGS.healthRegen). User clicks (mousePressed()) act as live cybernetic inputs that dynamically alter the environment and destabilize the flock.

**4. Evaluation and Reflection**

   What works well?
   
   We like the form of visual storytelling and the look of each mode, especially the dot grid. Being able to see the "natural" state with the birds flying seemingly fine on the terrain, and then going to the grid view mode that has these chaotic dots and zones that look antagonistic, with the birds avoiding them, evokes a sense of unease that something is up. Going to the last view mode, where we can see the raw data and see that it's actually wifi signals, bridges the disconnect between human convenience and ecological disruption
   
   Challenges?
   
   We struggled balancing performance and visuals with that many dots, each of them vibrating, the topographical  map animated, and all of them being updated in real time being an intensive lineup. Tuning SETTINGS.safeSignal (0.45), healthDrain (0.02), healthRegen (0.0006), and avoidanceWeight (2) required extensive playtesting. If avoidance was too strong, birds never entered danger zones; if health drained too fast, the entire flock perished before the user could interact with the map. We still believe this can be tweaked, but for now it has a good balance when randomized and offers a safe enough starting point so users can experience relatively peaceful gameplay before introducing the chaos themselves.
   
   Future Developments?
   
   Introducing subtle generative audio using p5.sound—such as bird calls that fade into radio static or high-frequency interference as birdsLeft decreases and hotspot density rises might be cool. Live wifi scanning, as initially planned, would be a logical next step. Adding decay to the temporary user-placed hotspots and/or allowing them to be removed would be a nice QOL addition so users may simulate going back to an uncongested area and watch their flock come back to life when the pollution subsides. A flock customization system, like adjusting the bird species(appearance), color, flock size, speed, etc would be good features for commercialization.

**5. Credits and Attribution**

   Built with p5.js
   Third-Party Code: The marching-squares topographical contour line algorithm in viewMode1() is adapted from a p5.js sketch by rjgilmour (https://editor.p5js.org/rjgilmour/sketches/l3XM1tz6d).
   References and concepts from Ashley Hi's weekly tutorials

**6. How to Compile and Run**   

Because Bird Box is a p5.js project, no compilation is required, though it should be served via a local web server or the p5.js Web Editor. Alternatively, we have published it as a website, so just access this link: https://birdbox-usie.onrender.com

Controls:

Mouse Click (inside the map box): Place a new "Mobile Hotspot" (up to 30 maximum).

F: Toggle between the 3 viewing modes (1: Physical Terrain, 2: Disrupted Airspace, 3: Nearby Devices).

SPACE: Pause or resume the simulation.

R: Reset the simulation with newly randomized box dimensions, hotspots, and 80 birds.
