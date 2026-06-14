/**
 * Cybernetic Chemistry Lab: Iron Oxidation Simulator
 * Core Simulation & Canvas Animation Logic
 */

// --- DOM ELEMENT SELECTION ---
const dom = {
    // Top Stats
    systemStatus: document.getElementById('system-status'),
    timeVal: document.getElementById('time-val'),
    oxidationProgressBar: document.getElementById('oxidation-progress-bar'),
    oxidationRateText: document.getElementById('oxidation-rate-text'),
    neonIndicator: document.querySelector('.neon-indicator'),
    
    // Controls
    humiditySlider: document.getElementById('humidity-slider'),
    humidityVal: document.getElementById('humidity-val'),
    saltToggle: document.getElementById('salt-toggle'),
    saltStatus: document.getElementById('salt-status'),
    speedSlider: document.getElementById('speed-slider'),
    speedVal: document.getElementById('speed-val'),
    btnPlay: document.getElementById('btn-play'),
    playText: document.getElementById('play-text'),
    playIconPath: document.getElementById('play-icon-path'),
    btnReset: document.getElementById('btn-reset'),
    
    // Equations
    stepAnode: document.getElementById('step-anode'),
    stepCathode: document.getElementById('step-cathode'),
    stepRust: document.getElementById('step-rust'),
    chemH2O: document.getElementById('chem-h2o'),
    h2oWarningText: document.getElementById('h2o-warning-text'),
    
    // HUD & Legend
    hudWaterStatus: document.getElementById('hud-water-status'),
    hudRustStatus: document.getElementById('hud-rust-status'),
    electrolyteLegendItem: document.querySelector('.electrolyte-legend-item'),
    
    // Canvases
    macroCanvas: document.getElementById('macro-canvas'),
    microCanvas: document.getElementById('micro-canvas'),
    macroPanel: document.getElementById('macro-panel'),
    microPanel: document.getElementById('micro-panel')
};

// --- SIMULATION STATE ---
const state = {
    isPlaying: false,
    humidity: 50,      // 0 - 100 %
    salt: false,       // true/false
    speed: 10,         // Virtual days per real second
    timeElapsed: 0,    // in Virtual Days
    oxidationRate: 0,  // 0.0 to 1.0 (0% to 100%)
    lastTimestamp: 0
};

// --- CANVAS CONTEXTS ---
const macro = {
    ctx: dom.macroCanvas.getContext('2d'),
    width: 0,
    height: 0,
    droplets: [] // Water droplets on nail
};

const micro = {
    ctx: dom.microCanvas.getContext('2d'),
    width: 0,
    height: 0,
    lattice: [],      // Iron atoms (Fe)
    molecules: [],    // Floating H2O, O2, Na+, Cl-
    electrons: [],    // Moving electron sparks
    rustParticles: [] // Oxidized compound clusters
};

// --- CHEMICAL REACTION SPEEDS ---
const CHEMISTRY = {
    baseRate: 0.00015, // speed base multiplier
    rustMaxThickness: 0.5 // maximum mm thickness of rust
};

// --- INITIALIZE CANVASES ---
function initCanvases() {
    resizeCanvas(dom.macroCanvas, macro, dom.macroPanel);
    resizeCanvas(dom.microCanvas, micro, dom.microPanel);
    
    // Initialize molecular lattice and background particles
    setupMicroLattice();
    setupMicroMolecules();
    setupMacroDroplets();
}

function resizeCanvas(canvas, target, container) {
    const rect = container.querySelector('.canvas-wrapper').getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    
    target.width = rect.width;
    target.height = rect.height;
    target.ctx.scale(dpr, dpr);
}

// Handle window resize
window.addEventListener('resize', () => {
    // Preserve state percentages during resize
    initCanvases();
});


// ==========================================
// --- MACRO SIMULATION: IRON NAIL & DROPS ---
// ==========================================

function setupMacroDroplets() {
    macro.droplets = [];
    const count = 30;
    for (let i = 0; i < count; i++) {
        macro.droplets.push({
            // Position along the nail shank
            xPct: 0.25 + Math.random() * 0.55, 
            yOffset: (Math.random() - 0.5) * 16, // offset from center line
            radius: 1.5 + Math.random() * 3.5,
            opacity: 0.2 + Math.random() * 0.5
        });
    }
}

function drawMacroView() {
    const ctx = macro.ctx;
    const w = macro.width;
    const h = macro.height;
    ctx.clearRect(0, 0, w, h);
    
    // 1. Draw grid lines inside canvas (SF look)
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.025)';
    ctx.lineWidth = 1;
    const gridSize = 30;
    for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Nail dimensions based on canvas size
    const nailXStart = w * 0.15;
    const nailXEnd = w * 0.85;
    const nailY = h * 0.45;
    const nailThickness = Math.min(22, h * 0.08);
    const nailLength = nailXEnd - nailXStart;
    
    ctx.save();
    
    // 2. Draw Nail Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 10;
    
    // Draw base iron nail (grey metal)
    // A path for head, shank, and point
    const drawNailPath = (offsetRadius = 0) => {
        ctx.beginPath();
        // Nail head
        ctx.moveTo(nailXStart, nailY - nailThickness * 1.5 - offsetRadius);
        ctx.lineTo(nailXStart + 10, nailY - nailThickness * 1.5 - offsetRadius);
        ctx.lineTo(nailXStart + 10, nailY - nailThickness/2 - offsetRadius);
        
        // Shank top
        ctx.lineTo(nailXEnd - 45, nailY - nailThickness/2 - offsetRadius);
        // Point top to tip
        ctx.lineTo(nailXEnd + offsetRadius, nailY);
        // Point bottom
        ctx.lineTo(nailXEnd - 45, nailY + nailThickness/2 + offsetRadius);
        
        // Shank bottom
        ctx.lineTo(nailXStart + 10, nailY + nailThickness/2 + offsetRadius);
        ctx.lineTo(nailXStart + 10, nailY + nailThickness * 1.5 + offsetRadius);
        ctx.lineTo(nailXStart, nailY + nailThickness * 1.5 + offsetRadius);
        ctx.closePath();
    };

    // 3. Draw Steel base nail
    drawNailPath(0);
    const metalGrad = ctx.createLinearGradient(nailXStart, nailY - nailThickness, nailXStart, nailY + nailThickness);
    metalGrad.addColorStop(0, '#535b66');
    metalGrad.addColorStop(0.3, '#8e9aa8');
    metalGrad.addColorStop(0.5, '#cbd5e1'); // shiny highlight
    metalGrad.addColorStop(0.7, '#6b7785');
    metalGrad.addColorStop(1, '#333b45');
    ctx.fillStyle = metalGrad;
    ctx.shadowColor = 'transparent'; // Reset shadow for fill to avoid overlapping issues
    ctx.fill();
    
    // Specular highlight line along the center
    ctx.beginPath();
    ctx.moveTo(nailXStart + 10, nailY - 2);
    ctx.lineTo(nailXEnd - 40, nailY - 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 4. Draw Rust overlay (grows with state.oxidationRate)
    if (state.oxidationRate > 0) {
        ctx.save();
        drawNailPath(0.5); // Slightly larger than nail path to overlay properly
        ctx.clip();
        
        // Rust gradient overlay with rough patterns
        // We render multiple layers of noise rust color using canvas globalCompositeOperation
        const rustGrad = ctx.createLinearGradient(nailXStart, nailY - nailThickness, nailXStart, nailY + nailThickness);
        rustGrad.addColorStop(0, '#7c3f12');
        rustGrad.addColorStop(0.3, '#b85a1c');
        rustGrad.addColorStop(0.5, '#e07a2c');
        rustGrad.addColorStop(0.7, '#8f4411');
        rustGrad.addColorStop(1, '#502607');
        
        ctx.globalAlpha = state.oxidationRate;
        ctx.fillStyle = rustGrad;
        ctx.fill();

        // Draw rust bumps/roughness using a textured noise overlay
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = state.oxidationRate * 0.7;
        
        // Render 200 tiny rust specks of different tones (red-brown, orange, dark-brown)
        // Set deterministic seed or use loops with math.sin for stability
        for (let i = 0; i < 120; i++) {
            const rx = nailXStart + 12 + Math.abs(Math.sin(i * 12.3)) * (nailLength - 52);
            const ry = nailY + Math.sin(i * 4.5) * (nailThickness * 0.9);
            const rSize = 3 + Math.abs(Math.cos(i * 9.1)) * 12 * (0.3 + state.oxidationRate * 0.7);
            
            const rGrad = ctx.createRadialGradient(rx, ry, 1, rx, ry, rSize);
            const choice = i % 3;
            if (choice === 0) {
                rGrad.addColorStop(0, 'rgba(230, 95, 10, 0.85)');
                rGrad.addColorStop(1, 'rgba(150, 60, 5, 0)');
            } else if (choice === 1) {
                rGrad.addColorStop(0, 'rgba(120, 50, 10, 0.9)');
                rGrad.addColorStop(1, 'rgba(60, 20, 2, 0)');
            } else {
                rGrad.addColorStop(0, 'rgba(255, 140, 0, 0.6)');
                rGrad.addColorStop(1, 'rgba(200, 70, 0, 0)');
            }
            
            ctx.beginPath();
            ctx.arc(rx, ry, rSize, 0, Math.PI * 2);
            ctx.fillStyle = rGrad;
            ctx.fill();
        }
        
        ctx.restore();
        
        // Draw jagged rust surface outline if heavily oxidized
        if (state.oxidationRate > 0.15) {
            ctx.save();
            ctx.strokeStyle = '#b85a1c';
            ctx.lineWidth = 1;
            ctx.globalAlpha = state.oxidationRate * 0.6;
            ctx.beginPath();
            // Jittery stroke along top and bottom shank
            for (let x = nailXStart + 10; x <= nailXEnd - 45; x += 8) {
                const jitterTop = (Math.sin(x * 0.2) + Math.cos(x * 0.8)) * 1.2 * state.oxidationRate;
                if (x === nailXStart + 10) ctx.moveTo(x, nailY - nailThickness/2 - jitterTop);
                else ctx.lineTo(x, nailY - nailThickness/2 - jitterTop);
            }
            ctx.stroke();
            
            ctx.beginPath();
            for (let x = nailXStart + 10; x <= nailXEnd - 45; x += 8) {
                const jitterBot = (Math.cos(x * 0.35) + Math.sin(x * 0.7)) * 1.2 * state.oxidationRate;
                if (x === nailXStart + 10) ctx.moveTo(x, nailY + nailThickness/2 + jitterBot);
                else ctx.lineTo(x, nailY + nailThickness/2 + jitterBot);
            }
            ctx.stroke();
            ctx.restore();
        }
    }
    
    ctx.restore();

    // 5. Draw Water condensation layer (proportional to state.humidity)
    if (state.humidity > 0) {
        ctx.save();
        const humidityFactor = state.humidity / 100;
        
        // Wet gloss coat over the nail
        ctx.globalAlpha = humidityFactor * 0.35;
        drawNailPath(1);
        ctx.fillStyle = 'rgba(0, 170, 255, 0.15)';
        ctx.fill();
        
        // Active droplets
        const activeDropletCount = Math.floor(macro.droplets.length * humidityFactor);
        ctx.globalAlpha = 1.0;
        
        for (let i = 0; i < activeDropletCount; i++) {
            const drop = macro.droplets[i];
            const dx = nailXStart + drop.xPct * nailLength;
            const dy = nailY + drop.yOffset;
            
            // Draw glass droplet
            ctx.beginPath();
            ctx.arc(dx, dy, drop.radius, 0, Math.PI * 2);
            
            // Droplet shading (3D look)
            const dropGrad = ctx.createRadialGradient(
                dx - drop.radius * 0.3, 
                dy - drop.radius * 0.3, 
                1, 
                dx, 
                dy, 
                drop.radius
            );
            
            // If salt is ON, make water droplets slightly green-blue tinted showing electrolyte
            if (state.salt) {
                dropGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
                dropGrad.addColorStop(0.3, 'rgba(0, 240, 255, 0.5)');
                dropGrad.addColorStop(0.8, 'rgba(0, 160, 220, 0.35)');
                dropGrad.addColorStop(1, 'rgba(0, 120, 200, 0.6)');
            } else {
                dropGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
                dropGrad.addColorStop(0.3, 'rgba(180, 230, 255, 0.4)');
                dropGrad.addColorStop(0.9, 'rgba(80, 180, 240, 0.2)');
                dropGrad.addColorStop(1, 'rgba(40, 140, 220, 0.45)');
            }
            
            ctx.fillStyle = dropGrad;
            ctx.fill();
            
            // Highlight specular rim
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 0.5;
            ctx.stroke();
            
            // Tiny salt crystals at the bottom of the droplet if salt is enabled
            if (state.salt && state.oxidationRate > 0.05) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.fillRect(dx - 1, dy + drop.radius - 1.5, 1.5, 1.5);
                ctx.fillRect(dx + 1.2, dy + drop.radius - 2, 1, 1);
            }
        }
        ctx.restore();
    }
}


// ==========================================
// --- MICRO SIMULATION: ATOMS & MOLECULES ---
// ==========================================

const MOLECULE_TYPES = {
    H2O: 'H2O',
    O2: 'O2',
    Na: 'Na',
    Cl: 'Cl'
};

function setupMicroLattice() {
    micro.lattice = [];
    
    // Create iron atom lattice rows at the bottom
    // We'll create a 5-layer crystalline lattice of Fe atoms
    const rows = 5;
    const cols = 22;
    const atomRadius = 11;
    const spacingX = 25;
    const spacingY = 20;
    
    // Starting coordinates
    const startX = 35;
    const startY = micro.height - 110;
    
    for (let r = 0; r < rows; r++) {
        // Shift every even row slightly for hexagonal packaging look
        const xOffset = (r % 2) * (spacingX / 2);
        
        for (let c = 0; c < cols; c++) {
            const lx = startX + c * spacingX + xOffset;
            const ly = startY + r * spacingY;
            
            // Only spawn if within canvas limits
            if (lx < micro.width - 20) {
                micro.lattice.push({
                    x: lx,
                    y: ly,
                    ox: lx, // original coordinates
                    oy: ly,
                    radius: atomRadius,
                    state: 'metallic', // 'metallic', 'oxidizing', 'oxidized'
                    oxidationRate: 0,  // individual atom oxidation level (0 to 1)
                    electronsLeft: 2,  // electrons it can discharge
                    sparkTimer: 0,
                    anodeSite: (c < cols / 2) // split simulation visual anode vs cathode
                });
            }
        }
    }
}

function setupMicroMolecules() {
    micro.molecules = [];
    micro.electrons = [];
    micro.rustParticles = [];
    
    // Spawn initial atmospheric particles
    updateAtmosphereMolecules();
}

function updateAtmosphereMolecules() {
    // Determine target counts based on variables
    // O2 is always present in standard amount
    const targetO2Count = 14; 
    
    // H2O count depends heavily on humidity
    const targetH2OCount = Math.round((state.humidity / 100) * 25);
    
    // Salt ions (Na+, Cl-) active if salt is enabled and humidity is > 0
    const targetIonCount = (state.salt && state.humidity > 10) ? 12 : 0;
    
    // Filter existing array
    micro.molecules = micro.molecules.filter(m => {
        if (m.type === MOLECULE_TYPES.O2) return true; // keep, adjust later
        if (m.type === MOLECULE_TYPES.H2O) return m.isCondensed; // keep condensed film water
        if (m.type === MOLECULE_TYPES.Na || m.type === MOLECULE_TYPES.Cl) return false; // respawn ions
        return true;
    });

    // Helper to spawn a floating molecule
    const spawnMolecule = (type) => {
        // Spawn in the upper half of screen
        return {
            x: 20 + Math.random() * (micro.width - 40),
            y: 30 + Math.random() * (micro.height - 180),
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            radius: type === MOLECULE_TYPES.O2 ? 7 : (type === MOLECULE_TYPES.H2O ? 5.5 : 5),
            type: type,
            isCondensed: false,
            phaseOffset: Math.random() * Math.PI * 2
        };
    };

    // Spawn/cull O2 molecules
    const currentO2 = micro.molecules.filter(m => m.type === MOLECULE_TYPES.O2);
    if (currentO2.length < targetO2Count) {
        for (let i = 0; i < targetO2Count - currentO2.length; i++) {
            micro.molecules.push(spawnMolecule(MOLECULE_TYPES.O2));
        }
    } else if (currentO2.length > targetO2Count) {
        let diff = currentO2.length - targetO2Count;
        micro.molecules = micro.molecules.filter(m => {
            if (m.type === MOLECULE_TYPES.O2 && diff > 0) {
                diff--;
                return false;
            }
            return true;
        });
    }

    // Spawn/cull H2O molecules
    const currentH2O = micro.molecules.filter(m => m.type === MOLECULE_TYPES.H2O && !m.isCondensed);
    if (currentH2O.length < targetH2OCount) {
        for (let i = 0; i < targetH2OCount - currentH2O.length; i++) {
            micro.molecules.push(spawnMolecule(MOLECULE_TYPES.H2O));
        }
    } else if (currentH2O.length > targetH2OCount) {
        let diff = currentH2O.length - targetH2OCount;
        micro.molecules = micro.molecules.filter(m => {
            if (m.type === MOLECULE_TYPES.H2O && !m.isCondensed && diff > 0) {
                diff--;
                return false;
            }
            return true;
        });
    }

    // Spawn Na+ and Cl- ions
    if (targetIonCount > 0) {
        for (let i = 0; i < targetIonCount / 2; i++) {
            // Spawn Na+
            const na = spawnMolecule(MOLECULE_TYPES.Na);
            na.vx *= 1.5; na.vy *= 1.5; // ions move faster
            micro.molecules.push(na);
            
            // Spawn Cl-
            const cl = spawnMolecule(MOLECULE_TYPES.Cl);
            cl.vx *= 1.5; cl.vy *= 1.5;
            micro.molecules.push(cl);
        }
    }
}

// Generate electron spark animations zipping from Anode side (left lattice) to Cathode side (right lattice/water film)
function triggerElectronSpark(startX, startY, endX, endY) {
    micro.electrons.push({
        x: startX,
        y: startY,
        startX: startX,
        startY: startY,
        endX: endX,
        endY: endY,
        pct: 0,
        speed: 0.04 + Math.random() * 0.03,
        trail: []
    });
}

function updateMicroPhysics() {
    const w = micro.width;
    const h = micro.height;
    
    // 1. Water liquid film height at the bottom
    // Liquid water sits just above and within the iron lattice (from lattice top: y = 200 down to bottom)
    const latticeTopY = h - 130;
    const targetFilmHeight = (state.humidity / 100) * 75; // max thickness 75px
    const waterFilmLevel = latticeTopY - targetFilmHeight;

    // Adjust molecules for water film boundary and speed dampening
    micro.molecules.forEach(m => {
        // Molecule physics bounce walls
        m.x += m.vx;
        m.y += m.vy;
        
        if (m.x - m.radius < 0) { m.x = m.radius; m.vx *= -1; }
        if (m.x + m.radius > w) { m.x = w - m.radius; m.vx *= -1; }
        if (m.y - m.radius < 0) { m.y = m.radius; m.vy *= -1; }
        
        // Ground ceiling
        if (m.y + m.radius > h) { m.y = h - m.radius; m.vy *= -1; }

        // Interactions with Water Film
        const inWater = (m.y > waterFilmLevel);
        
        if (inWater) {
            // Apply drag in liquid
            m.vx *= 0.95;
            m.vy *= 0.95;
            
            // Add slight buoyancy/jitter
            m.vy += (Math.random() - 0.53) * 0.15;
            m.vx += (Math.random() - 0.5) * 0.2;
            
            // Dissolve O2 slow down
            if (m.type === MOLECULE_TYPES.O2) {
                m.vx = Math.max(-0.8, Math.min(0.8, m.vx));
                m.vy = Math.max(-0.8, Math.min(0.8, m.vy));
            }
        } else {
            // Air movement
            const speedLimit = m.type === MOLECULE_TYPES.Na || m.type === MOLECULE_TYPES.Cl ? 4.5 : 3.0;
            const currentSpeed = Math.sqrt(m.vx * m.vx + m.vy * m.vy);
            
            if (currentSpeed < 0.8) {
                m.vx += (Math.random() - 0.5) * 0.5;
                m.vy += (Math.random() - 0.5) * 0.5;
            } else if (currentSpeed > speedLimit) {
                m.vx *= 0.95;
                m.vy *= 0.95;
            }
        }
        
        // Salt ions should remain ONLY in water film if water is present
        if (state.salt && (m.type === MOLECULE_TYPES.Na || m.type === MOLECULE_TYPES.Cl)) {
            if (m.y < waterFilmLevel + 10 && state.humidity > 5) {
                m.y = waterFilmLevel + 10;
                m.vy *= -0.8;
            }
        }
    });

    // 2. Electron sparks update
    micro.electrons.forEach(el => {
        el.pct += el.speed;
        if (el.pct > 1) el.pct = 1;
        
        // Current coordinate using Bezier curve or linear + noise
        const t = el.pct;
        // Jittery electron movement path
        const midX = (el.startX + el.endX) / 2 + (Math.sin(t * 15) * 12);
        const midY = Math.min(el.startY, el.endY) - 30 + (Math.cos(t * 15) * 12);
        
        // Quadratic bezier
        const cx = (1-t)*(1-t)*el.startX + 2*(1-t)*t*midX + t*t*el.endX;
        const cy = (1-t)*(1-t)*el.startY + 2*(1-t)*t*midY + t*t*el.endY;
        
        el.trail.push({x: cx, y: cy});
        if (el.trail.length > 5) el.trail.shift();
        
        el.x = cx;
        el.y = cy;
    });
    
    // Filter dead electrons
    micro.electrons = micro.electrons.filter(el => el.pct < 1);

    // 3. Reacting molecular state conversion
    // Rate of oxidation affects lattice atoms
    const totalAtoms = micro.lattice.length;
    const targetOxidizedCount = Math.floor(state.oxidationRate * totalAtoms);
    
    // Sort lattice by exposure (top layer oxidizes first)
    // Find atoms that should oxidize
    let currentOxidizedCount = micro.lattice.filter(a => a.state === 'oxidized' || a.state === 'oxidizing').length;
    
    if (currentOxidizedCount < targetOxidizedCount && state.humidity > 0) {
        // Get all unoxidized atoms, sort by height (y coordinate ascending, i.e., highest on screen first)
        const candidates = micro.lattice.filter(a => a.state === 'metallic')
            .sort((a, b) => a.y - b.y + (Math.random() - 0.5) * 10);
            
        const countToOxidize = Math.min(candidates.length, targetOxidizedCount - currentOxidizedCount);
        
        for (let i = 0; i < countToOxidize; i++) {
            const atom = candidates[i];
            atom.state = 'oxidizing';
            atom.sparkTimer = 25; // spark glow duration
            
            // Trigger spark zipping to cathodic surface (right side water layer)
            const destX = w * 0.6 + Math.random() * (w * 0.3);
            const destY = Math.max(30, waterFilmLevel + Math.random() * targetFilmHeight);
            triggerElectronSpark(atom.x, atom.y, destX, destY);
        }
    }

    // 4. Update lattice atoms state transition
    micro.lattice.forEach(atom => {
        if (atom.state === 'oxidizing') {
            atom.oxidationRate += 0.02 * (state.salt ? 2.5 : 1);
            if (atom.oxidationRate >= 1) {
                atom.oxidationRate = 1;
                atom.state = 'oxidized';
                
                // Spawn floating Rust particle!
                if (Math.random() < 0.65) {
                    micro.rustParticles.push({
                        x: atom.x,
                        y: atom.y - 10,
                        vx: (Math.random() - 0.5) * 0.8,
                        vy: -0.2 - Math.random() * 0.5, // floats up slowly
                        radius: 5 + Math.random() * 6,
                        opacity: 1,
                        rot: Math.random() * Math.PI * 2,
                        rotSp: (Math.random() - 0.5) * 0.02
                    });
                }
            }
        }
    });

    // 5. Update rust particles floating
    micro.rustParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotSp;
        
        // slow down and float
        p.vx *= 0.98;
        
        // Keep inside water film or just above lattice
        if (p.y < waterFilmLevel + 10) {
            p.y = waterFilmLevel + 10;
            p.vy = 0; // stop floating up
            p.vx = (Math.random() - 0.5) * 0.1; // slow drift
        }
    });
}

function drawMicroView() {
    const ctx = micro.ctx;
    const w = micro.width;
    const h = micro.height;
    ctx.clearRect(0, 0, w, h);
    
    // Grid line background
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.02)';
    ctx.lineWidth = 1;
    const gridSize = 35;
    for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    const latticeTopY = h - 130;
    const targetFilmHeight = (state.humidity / 100) * 75; 
    const waterFilmLevel = latticeTopY - targetFilmHeight;

    // 1. Draw Liquid Water Electrolyte Film
    if (state.humidity > 0) {
        ctx.save();
        
        // Wave logic for liquid top surface
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, waterFilmLevel);
        
        // Draw wavy water line
        const waveAmp = 2;
        const waveFreq = 0.02;
        const timeFactor = Date.now() * 0.003;
        for (let x = 0; x <= w; x += 10) {
            const wy = waterFilmLevel + Math.sin(x * waveFreq + timeFactor) * waveAmp;
            ctx.lineTo(x, wy);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        
        // Salty water has a neon cyan-green tint, pure water is neon-blue
        const waterGrad = ctx.createLinearGradient(0, waterFilmLevel, 0, h);
        if (state.salt) {
            waterGrad.addColorStop(0, 'rgba(0, 240, 255, 0.25)'); // neon cyan edge
            waterGrad.addColorStop(0.3, 'rgba(0, 190, 240, 0.15)');
            waterGrad.addColorStop(1, 'rgba(0, 100, 180, 0.35)');
        } else {
            waterGrad.addColorStop(0, 'rgba(0, 150, 255, 0.2)'); // neon blue edge
            waterGrad.addColorStop(0.3, 'rgba(0, 100, 220, 0.12)');
            waterGrad.addColorStop(1, 'rgba(0, 50, 180, 0.25)');
        }
        
        ctx.fillStyle = waterGrad;
        ctx.fill();
        
        // Draw water surface glowing border line
        ctx.strokeStyle = state.salt ? 'rgba(0, 240, 255, 0.7)' : 'rgba(0, 150, 255, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        
        ctx.restore();
    }

    // 2. Draw Iron Lattice Atoms
    micro.lattice.forEach(atom => {
        ctx.save();
        
        // Color transition based on state and individual oxidation rate
        const metallicGrad = ctx.createRadialGradient(
            atom.x - atom.radius*0.2, 
            atom.y - atom.radius*0.2, 
            1, 
            atom.x, 
            atom.y, 
            atom.radius
        );
        
        if (atom.state === 'metallic') {
            // Shiny Metallic Iron
            metallicGrad.addColorStop(0, '#e2e8f0');
            metallicGrad.addColorStop(0.4, '#a0aec0');
            metallicGrad.addColorStop(1, '#4a5568');
            
            ctx.fillStyle = metallicGrad;
            ctx.beginPath();
            ctx.arc(atom.x, atom.y, atom.radius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1;
            ctx.stroke();
        } else {
            // Atom is oxidizing or fully oxidized
            const rate = atom.oxidationRate;
            
            // Blending colors: silver-grey to rust-brown
            const c0 = blendColors('#e2e8f0', '#ff9f59', rate);
            const c1 = blendColors('#a0aec0', '#d2691e', rate);
            const c2 = blendColors('#4a5568', '#5c2207', rate);
            
            metallicGrad.addColorStop(0, c0);
            metallicGrad.addColorStop(0.4, c1);
            metallicGrad.addColorStop(1, c2);
            
            ctx.fillStyle = metallicGrad;
            
            // Add jitter/swelling if oxidizing
            let radiusJitter = 0;
            if (atom.state === 'oxidizing') {
                radiusJitter = Math.sin(Date.now() * 0.05) * 0.8 * (1 - rate);
            }
            
            ctx.beginPath();
            ctx.arc(atom.x, atom.y, atom.radius + radiusJitter, 0, Math.PI * 2);
            ctx.fill();
            
            // Glow effect if actively losing electrons
            if (atom.state === 'oxidizing' && atom.sparkTimer > 0) {
                ctx.strokeStyle = `rgba(57, 255, 20, ${0.4 * (atom.sparkTimer / 25)})`; // neon green glow
                ctx.lineWidth = 2;
                ctx.stroke();
                atom.sparkTimer--;
            } else {
                ctx.strokeStyle = `rgba(181, 79, 22, ${0.3 * rate})`; // rust orange outline
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
        
        ctx.restore();
    });

    // 3. Draw Floating Atmosphere Molecules
    micro.molecules.forEach(m => {
        ctx.save();
        
        if (m.type === MOLECULE_TYPES.O2) {
            // Oxygen molecule (O2) - Red Double Spheres
            ctx.shadowColor = 'rgba(255, 50, 0, 0.4)';
            ctx.shadowBlur = 6;
            ctx.fillStyle = '#ff3300';
            
            // Left sphere
            ctx.beginPath();
            ctx.arc(m.x - 4, m.y, m.radius * 0.8, 0, Math.PI * 2);
            ctx.fill();
            
            // Right sphere
            ctx.beginPath();
            ctx.arc(m.x + 4, m.y, m.radius * 0.8, 0, Math.PI * 2);
            ctx.fill();
            
            // Bond line
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(m.x - 3, m.y);
            ctx.lineTo(m.x + 3, m.y);
            ctx.stroke();
            
            // Molecule label
            ctx.fillStyle = '#ffffff';
            ctx.font = '7px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText('O₂', m.x, m.y - m.radius - 2);
            
        } else if (m.type === MOLECULE_TYPES.H2O) {
            // Water molecule (H2O) - Blue central O with 2 tiny H ears
            ctx.shadowColor = 'rgba(0, 170, 255, 0.4)';
            ctx.shadowBlur = 5;
            
            // Central oxygen sphere
            ctx.fillStyle = '#00aaff';
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.radius * 0.8, 0, Math.PI * 2);
            ctx.fill();
            
            // Hydrogens
            ctx.fillStyle = '#ffffff';
            const hAngle = Date.now() * 0.002 + m.phaseOffset;
            const hDist = m.radius * 0.75;
            
            // H1
            const h1x = m.x + Math.cos(hAngle) * hDist;
            const h1y = m.y + Math.sin(hAngle) * hDist;
            ctx.beginPath();
            ctx.arc(h1x, h1y, m.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();
            
            // H2 (104.5 degrees apart)
            const h2x = m.x + Math.cos(hAngle + 1.8) * hDist;
            const h2y = m.y + Math.sin(hAngle + 1.8) * hDist;
            ctx.beginPath();
            ctx.arc(h2x, h2y, m.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();
            
            // Label
            ctx.fillStyle = '#ffffff';
            ctx.font = '7px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText('H₂O', m.x, m.y - m.radius - 2);
            
        } else if (m.type === MOLECULE_TYPES.Na) {
            // Sodium Ion (Na+) - Small yellow-green glowing sphere
            ctx.shadowColor = 'rgba(229, 255, 0, 0.6)';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#e5ff00';
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 7px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText('Na⁺', m.x, m.y + 2.5);
            
        } else if (m.type === MOLECULE_TYPES.Cl) {
            // Chloride Ion (Cl-) - Slightly larger green glowing sphere
            ctx.shadowColor = 'rgba(57, 255, 20, 0.6)';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#39ff14';
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.radius * 1.1, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#000000';
            ctx.font = 'bold 7px Orbitron';
            ctx.textAlign = 'center';
            ctx.fillText('Cl⁻', m.x, m.y + 2.5);
        }
        
        ctx.restore();
    });

    // 4. Draw Floating Rust Compounds
    micro.rustParticles.forEach(p => {
        ctx.save();
        
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        
        // Rust cluster (amorphous bumpy particle)
        ctx.shadowColor = 'rgba(210, 105, 30, 0.3)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = `rgba(181, 79, 22, ${p.opacity})`;
        
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // draw inner bumps for texture
        ctx.fillStyle = `rgba(92, 34, 7, ${p.opacity * 0.8})`;
        ctx.beginPath();
        ctx.arc(-p.radius*0.3, -p.radius*0.2, p.radius * 0.4, 0, Math.PI * 2);
        ctx.arc(p.radius*0.2, p.radius*0.3, p.radius * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });

    // 5. Draw Electron Sparks (flowing electric currents)
    micro.electrons.forEach(el => {
        if (el.trail.length < 2) return;
        
        ctx.save();
        ctx.shadowColor = 'var(--neon-green)';
        ctx.shadowBlur = 12;
        
        // Draw trailing spark line
        ctx.beginPath();
        ctx.moveTo(el.trail[0].x, el.trail[0].y);
        for (let i = 1; i < el.trail.length; i++) {
            ctx.lineTo(el.trail[i].x, el.trail[i].y);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw head spark particle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(el.x, el.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw floating minus sign
        ctx.fillStyle = 'var(--neon-green)';
        ctx.font = 'bold 10px Orbitron';
        ctx.fillText('e⁻', el.x + 5, el.y - 5);
        
        ctx.restore();
    });
}

// Color blending helper for transitions
function blendColors(c1, c2, balance) {
    const parse = (c) => {
        if (c.startsWith('#')) {
            if (c.length === 4) {
                return [
                    parseInt(c[1] + c[1], 16),
                    parseInt(c[2] + c[2], 16),
                    parseInt(c[3] + c[3], 16)
                ];
            }
            return [
                parseInt(c.substring(1, 3), 16),
                parseInt(c.substring(3, 5), 16),
                parseInt(c.substring(5, 7), 16)
            ];
        }
        return [0, 0, 0];
    };
    
    const [r1, g1, b1] = parse(c1);
    const [r2, g2, b2] = parse(c2);
    
    const r = Math.round(r1 + (r2 - r1) * balance);
    const g = Math.round(g1 + (g2 - g1) * balance);
    const b = Math.round(b1 + (b2 - b1) * balance);
    
    return `rgb(${r}, ${g}, ${b})`;
}


// ==========================================
// --- SIMULATION TICK & STATE SYNCHRONIZER ---
// ==========================================

function updateSimulation(deltaSec) {
    if (!state.isPlaying) return;

    // 1. Calculate reaction speed multiplier
    // Reactants available: Humidity (H2O), Oxygen (O2 is constant at 100% in loop)
    // If humidity is 0%, reaction rate is strictly 0.
    const humidityMultiplier = state.humidity / 100; 
    
    // Salt (Electrolyte) speeds up reaction rate by ~4.5 times
    const saltMultiplier = state.salt ? 4.5 : 1.0;
    
    // Chemical kinetics formula: d(Oxidation) / dt
    let rateDelta = CHEMISTRY.baseRate * humidityMultiplier * saltMultiplier * state.speed * deltaSec;
    
    // Safety boundaries
    state.oxidationRate += rateDelta;
    if (state.oxidationRate > 1.0) state.oxidationRate = 1.0;

    // Time advancement: proportional to speed multiplier
    // state.speed corresponds to virtual days elapsed per real second
    state.timeElapsed += state.speed * deltaSec;
    
    // Update DOM UI gauges
    syncStatusIndicators();
}

function syncStatusIndicators() {
    // Progress Bar
    const progressPercent = (state.oxidationRate * 100).toFixed(1);
    dom.oxidationProgressBar.style.width = `${progressPercent}%`;
    dom.oxidationRateText.innerText = `${progressPercent}%`;

    // Days elapsed
    dom.timeVal.innerText = `${state.timeElapsed.toFixed(1)} Days`;

    // HUD items
    dom.hudRustStatus.innerText = `${(state.oxidationRate * CHEMISTRY.rustMaxThickness).toFixed(3)}mm`;
    
    let waterText = '건조 (반응 없음)';
    if (state.humidity > 75) waterText = '포화 (급격함)';
    else if (state.humidity > 40) waterText = '적정 (원활함)';
    else if (state.humidity > 0) waterText = '건조함 (느림)';
    
    dom.hudWaterStatus.innerText = waterText;

    // Chemical highlight classes
    // System status indicator toggles
    if (state.humidity === 0) {
        // Red warning: H2O is required!
        dom.chemH2O.classList.add('highlight-h2o');
        dom.stepCathode.classList.add('disabled-warn');
        dom.stepCathode.classList.remove('highlighted');
        dom.stepAnode.classList.remove('highlighted');
        dom.stepRust.classList.remove('highlighted-orange');
        dom.h2oWarningText.innerText = '⚠️ 수분(H₂O)이 차단되어 음극 환원 반응 및 전자 전달이 중단되었습니다.';
        
        dom.systemStatus.innerText = 'STALLED';
        dom.systemStatus.className = 'status-val neon-red';
        dom.neonIndicator.className = 'neon-indicator stalled';
    } else {
        dom.stepCathode.classList.remove('disabled-warn');
        dom.h2oWarningText.innerText = '수분과 산소가 철이 방출한 전자를 받아 수산화 이온(OH⁻)을 형성합니다.';
        
        if (state.isPlaying) {
            // Actively reacting (orange theme)
            dom.stepAnode.classList.add('highlighted');
            dom.stepCathode.classList.add('highlighted');
            dom.stepRust.classList.add('highlighted-orange');
            
            dom.systemStatus.innerText = 'REACTING';
            dom.systemStatus.className = 'status-val neon-orange';
            dom.neonIndicator.className = 'neon-indicator reacting';
        } else {
            // Stagnant offline or paused
            dom.stepAnode.classList.remove('highlighted');
            dom.stepCathode.classList.remove('highlighted');
            dom.stepRust.classList.remove('highlighted-orange');
            
            dom.systemStatus.innerText = 'PAUSED';
            dom.systemStatus.className = 'status-val';
            dom.neonIndicator.className = 'neon-indicator';
        }
    }
}


// --- MAIN LOOP ---
function animLoop(timestamp) {
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    
    // Cap delta time to prevent giant jumps when tab is inactive
    const deltaSec = Math.min(0.1, (timestamp - state.lastTimestamp) / 1000);
    state.lastTimestamp = timestamp;

    // Physics update
    updateSimulation(deltaSec);
    updateMicroPhysics();

    // Canvas render calls
    drawMacroView();
    drawMicroView();

    requestAnimationFrame(animLoop);
}


// ==========================================
// --- INTERACTION EVENT LISTENERS ---
// ==========================================

// Humidity Slider
dom.humiditySlider.addEventListener('input', (e) => {
    state.humidity = parseInt(e.target.value);
    dom.humidityVal.innerText = `${state.humidity}%`;
    
    // Dynamic chemical formula color highlighting
    if (state.humidity === 0) {
        dom.humidityVal.className = 'control-val neon-red';
    } else {
        dom.humidityVal.className = 'control-val neon-cyan';
    }
    
    // Sync molecules structure in micro panel
    updateAtmosphereMolecules();
    syncStatusIndicators();
});

// Salt Toggle
dom.saltToggle.addEventListener('change', (e) => {
    state.salt = e.target.checked;
    
    if (state.salt) {
        dom.saltStatus.innerText = 'ACTIVE (4.5x)';
        dom.saltStatus.className = 'control-status neon-orange';
        dom.electrolyteLegendItem.classList.remove('hide');
    } else {
        dom.saltStatus.innerText = 'DISABLED';
        dom.saltStatus.className = 'control-status neon-cyan';
        dom.electrolyteLegendItem.classList.add('hide');
    }
    
    updateAtmosphereMolecules();
});

// Speed Slider
dom.speedSlider.addEventListener('input', (e) => {
    state.speed = parseInt(e.target.value);
    dom.speedVal.innerText = `${state.speed}x Days/s`;
});

// Play/Pause button
dom.btnPlay.addEventListener('click', () => {
    state.isPlaying = !state.isPlaying;
    
    if (state.isPlaying) {
        // UI shift to pause state
        dom.btnPlay.className = 'btn btn-primary active-pause';
        dom.playText.innerText = 'PAUSE SIMULATION';
        // HTML path change to pause double-bar SVG
        dom.playIconPath.setAttribute('d', 'M6 19h4V5H6v14zm8-14v14h4V5h-4z');
    } else {
        // UI shift to play state
        dom.btnPlay.className = 'btn btn-primary';
        dom.playText.innerText = 'START SIMULATION';
        // HTML path change to play arrow SVG
        dom.playIconPath.setAttribute('d', 'M8 5v14l11-7z');
    }
    syncStatusIndicators();
});

// Reset Button
dom.btnReset.addEventListener('click', () => {
    // Pause simulation
    state.isPlaying = false;
    dom.btnPlay.className = 'btn btn-primary';
    dom.playText.innerText = 'START SIMULATION';
    dom.playIconPath.setAttribute('d', 'M8 5v14l11-7z');
    
    // Reset state values
    state.timeElapsed = 0;
    state.oxidationRate = 0;
    
    // Reinitialize configurations
    setupMicroLattice();
    setupMicroMolecules();
    setupMacroDroplets();
    syncStatusIndicators();
});


// --- INITIAL START TRIGGER ---
window.addEventListener('load', () => {
    initCanvases();
    syncStatusIndicators();
    // Kick off animation loop
    requestAnimationFrame(animLoop);
});
