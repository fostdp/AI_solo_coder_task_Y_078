const canvas = document.getElementById('simulationCanvas');
const ctx = canvas.getContext('2d');

const config = {
    apFrequency: 5,
    calciumInflux: 50,
    recyclingRate: 50,
    maxVesicles: 100,
    initialDocked: 15,
    vesicleRadius: 8,
    dockPosition: { x: 700, y: 300 },
    terminalCenter: { x: 400, y: 300 },
    terminalRadius: 200,
    activeZoneWidth: 150,
    activeZoneY: 300,
    plasmaMembrane: { x: 650, y: 200, width: 10, height: 200 }
};

const stateMachine = new VesicleStateMachine();

let simulationState = {
    running: false,
    paused: false,
    time: 0,
    score: 0,
    lastAPTime: 0,
    vesicles: [],
    dockedVesicles: [],
    fusedVesicles: [],
    recyclingVesicles: [],
    neurotransmitters: [],
    calciumLevel: 0,
    transmitterReleased: 0,
    synapticStrength: 1.0,
    recentReleases: [],
    totalAttemptedReleases: 0,
    successfulReleases: 0,
    actionPotentials: [],
    isActionPotential: false
};

function getVesicleColor(state) {
    return stateMachine.getStateColor(state);
}

function getVesicleStateName(state) {
    return stateMachine.getStateName(state);
}

function createVesicle(x, y, state) {
    return VesicleStateMachine.createVesicle(x, y, state, stateMachine);
}

function initVesicles() {
    simulationState.vesicles = [];
    simulationState.dockedVesicles = [];
    simulationState.fusedVesicles = [];
    simulationState.recyclingVesicles = [];
    simulationState.neurotransmitters = [];

    for (let i = 0; i < 50; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = 50 + Math.random() * 100;
        const x = config.terminalCenter.x + Math.cos(angle) * distance;
        const y = config.terminalCenter.y + Math.sin(angle) * distance;
        simulationState.vesicles.push(createVesicle(x, y, VesicleState.RESERVE));
    }

    for (let i = 0; i < config.initialDocked; i++) {
        const x = config.dockPosition.x - 20 - Math.random() * 10;
        const y = config.activeZoneY - 60 + Math.random() * 120;
        const vesicle = createVesicle(x, y, VesicleState.DOCKED);
        vesicle.targetX = x;
        vesicle.targetY = y;
        vesicle.dockTime = Math.random() * 0.5;
        simulationState.dockedVesicles.push(vesicle);
    }
}

function getStateContext() {
    const dockedCount = simulationState.dockedVesicles.length;
    
    return {
        dockedCount: dockedCount,
        maxDocked: stateMachine.config.globalParameters.maxDocked,
        dockPosition: config.dockPosition,
        activeZoneY: config.activeZoneY,
        terminalCenter: config.terminalCenter,
        isActionPotential: simulationState.isActionPotential,
        releaseProbability: getReleaseProbability(),
        calciumLevel: simulationState.calciumLevel,
        recyclingRate: config.recyclingRate,
        onFuseComplete: (vesicle) => {
            simulationState.successfulReleases++;
            simulationState.recentReleases.push({
                time: Date.now(),
                amount: vesicle.neurotransmitter
            });
            releaseNeurotransmitters(vesicle);
        }
    };
}

function getReleaseProbability() {
    const calciumEffect = config.calciumInflux / 100;
    const baseProb = stateMachine.config.globalParameters.baseReleaseProbability;
    const calciumFactor = stateMachine.config.globalParameters.calciumReleaseFactor;
    return (baseProb + calciumEffect * calciumFactor) * simulationState.synapticStrength;
}

function drawSynapticTerminal() {
    ctx.save();
    
    const gradient = ctx.createRadialGradient(
        config.terminalCenter.x, config.terminalCenter.y, 0,
        config.terminalCenter.x, config.terminalCenter.y, config.terminalRadius
    );
    gradient.addColorStop(0, 'rgba(30, 64, 175, 0.3)');
    gradient.addColorStop(0.7, 'rgba(30, 58, 138, 0.2)');
    gradient.addColorStop(1, 'rgba(30, 58, 138, 0.05)');
    
    ctx.beginPath();
    ctx.arc(config.terminalCenter.x, config.terminalCenter.y, config.terminalRadius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
    ctx.fillRect(100, config.terminalCenter.y - 30, 200, 60);
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(100, config.terminalCenter.y - 30, 200, 60);

    const membraneGradient = ctx.createLinearGradient(
        config.plasmaMembrane.x, 0,
        config.plasmaMembrane.x + config.plasmaMembrane.width, 0
    );
    membraneGradient.addColorStop(0, 'rgba(239, 68, 68, 0.8)');
    membraneGradient.addColorStop(0.5, 'rgba(248, 113, 113, 0.9)');
    membraneGradient.addColorStop(1, 'rgba(239, 68, 68, 0.8)');
    
    ctx.fillStyle = membraneGradient;
    ctx.fillRect(
        config.plasmaMembrane.x,
        config.plasmaMembrane.y,
        config.plasmaMembrane.width,
        config.plasmaMembrane.height
    );

    ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.fillRect(
        config.plasmaMembrane.x - 5,
        config.activeZoneY - config.activeZoneWidth / 2,
        20,
        config.activeZoneWidth
    );

    ctx.fillStyle = '#fbbf24';
    ctx.font = '14px Arial';
    ctx.fillText('活动区', config.plasmaMembrane.x - 15, config.activeZoneY - config.activeZoneWidth / 2 - 10);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
    ctx.fillRect(config.plasmaMembrane.x + 30, config.plasmaMembrane.y - 50, 250, config.plasmaMembrane.height + 100);
    
    ctx.fillStyle = '#22c55e';
    ctx.font = '14px Arial';
    ctx.fillText('突触间隙', config.plasmaMembrane.x + 100, config.plasmaMembrane.y - 60);

    ctx.fillStyle = 'rgba(139, 92, 246, 0.15)';
    ctx.beginPath();
    ctx.ellipse(
        config.plasmaMembrane.x + 200,
        config.terminalCenter.y,
        80, 100, 0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#a78bfa';
    ctx.font = '14px Arial';
    ctx.fillText('突触后', config.plasmaMembrane.x + 170, config.terminalCenter.y - 110);

    ctx.restore();
}

function drawVesicle(vesicle) {
    ctx.save();
    
    const gradient = ctx.createRadialGradient(
        vesicle.x - 2, vesicle.y - 2, 0,
        vesicle.x, vesicle.y, vesicle.radius
    );
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(0.3, vesicle.stateColor);
    gradient.addColorStop(1, shadeColor(vesicle.stateColor, -30));

    ctx.beginPath();
    ctx.arc(vesicle.x, vesicle.y, vesicle.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    
    if (vesicle.state === VesicleState.FUSING) {
        ctx.globalAlpha = vesicle.fuseProgress;
        ctx.beginPath();
        ctx.arc(vesicle.x, vesicle.y, vesicle.radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        if (vesicle.fuseProgress > 0.5) {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
            ctx.beginPath();
            ctx.arc(vesicle.x + 10, vesicle.y, vesicle.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    ctx.restore();
}

function drawNeurotransmitter(nt) {
    ctx.save();
    ctx.globalAlpha = nt.alpha;
    ctx.fillStyle = nt.color;
    ctx.beginPath();
    ctx.arc(nt.x, nt.y, nt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawActionPotentials() {
    ctx.save();
    const startX = 100;
    const startY = 480;
    const width = 250;
    const height = 80;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(startX, startY, width, height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.strokeRect(startX, startY, width, height);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(startX, startY + height / 2);
    ctx.lineTo(startX + width, startY + height / 2);
    ctx.stroke();
    
    ctx.fillStyle = '#fff';
    ctx.font = '12px Arial';
    ctx.fillText('动作电位', startX + 10, startY + 15);
    
    const now = Date.now();
    simulationState.actionPotentials = simulationState.actionPotentials.filter(
        ap => now - ap.time < 1000
    );
    
    simulationState.actionPotentials.forEach(ap => {
        const age = (now - ap.time) / 1000;
        const x = startX + width - age * width;
        
        ctx.strokeStyle = `rgba(251, 191, 36, ${1 - age})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 5, startY + height / 2);
        ctx.lineTo(x, startY + 10);
        ctx.lineTo(x + 5, startY + height / 2);
        ctx.stroke();
    });
    
    ctx.restore();
}

function drawCalciumIndicator() {
    ctx.save();
    const x = 300;
    const y = 100;
    const size = 60;
    
    const intensity = Math.min(simulationState.calciumLevel / 100, 1);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, `rgba(251, 191, 36, ${0.3 + intensity * 0.7})`);
    gradient.addColorStop(0.5, `rgba(251, 146, 60, ${0.2 + intensity * 0.5})`);
    gradient.addColorStop(1, 'rgba(251, 191, 36, 0)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#fff';
    ctx.font = '14px Arial';
    ctx.fillText(`Ca²⁺: ${Math.floor(simulationState.calciumLevel)}%`, x - 30, y + 5);
    
    ctx.restore();
}

function drawLabels() {
    ctx.save();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Arial';
    
    ctx.fillText('囊泡储备池', 200, 180);
    ctx.fillText('→', 320, 250);
    ctx.fillText('运输→锚定→融合', 400, 220);
    ctx.fillText('→', 550, 280);
    ctx.fillText('↻ 回收', 350, 420);
    
    ctx.restore();
}

function shadeColor(color, percent) {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 +
        (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
        (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
        (B < 255 ? B < 1 ? 0 : B : 255)
    ).toString(16).slice(1);
}

function updateVesicles(deltaTime) {
    const context = getStateContext();
    
    simulationState.vesicles = simulationState.vesicles.filter(vesicle => {
        stateMachine.updateMovement(vesicle, context, deltaTime);
        const stateChanged = stateMachine.update(vesicle, context, deltaTime);
        
        if (vesicle.state === VesicleState.DOCKED || vesicle.state === VesicleState.PRIMED) {
            simulationState.dockedVesicles.push(vesicle);
            return false;
        }
        
        return true;
    });
    
    simulationState.dockedVesicles = simulationState.dockedVesicles.filter(vesicle => {
        stateMachine.updateMovement(vesicle, context, deltaTime);
        const stateChanged = stateMachine.update(vesicle, context, deltaTime);
        
        if (vesicle.state === VesicleState.FUSING) {
            simulationState.fusedVesicles.push(vesicle);
            return false;
        }
        if (vesicle.state === VesicleState.RESERVE || vesicle.state === VesicleState.TRAFFICKING) {
            simulationState.vesicles.push(vesicle);
            return false;
        }
        
        return true;
    });
    
    simulationState.fusedVesicles = simulationState.fusedVesicles.filter(vesicle => {
        stateMachine.updateMovement(vesicle, context, deltaTime);
        const stateChanged = stateMachine.update(vesicle, context, deltaTime);
        
        if (vesicle.state === VesicleState.EMPTY || vesicle.state === VesicleState.RECYCLING) {
            simulationState.recyclingVesicles.push(vesicle);
            return false;
        }
        
        return true;
    });
    
    simulationState.recyclingVesicles = simulationState.recyclingVesicles.filter(vesicle => {
        stateMachine.updateMovement(vesicle, context, deltaTime);
        const stateChanged = stateMachine.update(vesicle, context, deltaTime);
        
        if (vesicle.state === VesicleState.RESERVE) {
            simulationState.vesicles.push(vesicle);
            return false;
        }
        
        return true;
    });
}

function releaseNeurotransmitters(vesicle) {
    const count = Math.floor(vesicle.neurotransmitter / 100);
    const releaseX = config.plasmaMembrane.x + config.plasmaMembrane.width + 10;
    
    for (let i = 0; i < count; i++) {
        simulationState.neurotransmitters.push({
            x: releaseX,
            y: vesicle.y + (Math.random() - 0.5) * 20,
            vx: 50 + Math.random() * 100,
            vy: (Math.random() - 0.5) * 80,
            radius: 2 + Math.random() * 2,
            alpha: 1,
            color: Math.random() > 0.5 ? '#fbbf24' : '#f472b6',
            lifetime: 1 + Math.random()
        });
    }
    
    simulationState.transmitterReleased += count;
}

function updateNeurotransmitters(deltaTime) {
    simulationState.neurotransmitters = simulationState.neurotransmitters.filter(nt => {
        nt.x += nt.vx * deltaTime;
        nt.y += nt.vy * deltaTime;
        nt.vy += 10 * deltaTime;
        nt.lifetime -= deltaTime;
        nt.alpha = Math.max(0, nt.lifetime);
        
        if (nt.x > config.plasmaMembrane.x + 200) {
            return false;
        }
        if (nt.y < config.plasmaMembrane.y - 50 || nt.y > config.plasmaMembrane.y + config.plasmaMembrane.height + 50) {
            return false;
        }
        return nt.lifetime > 0;
    });
}

function triggerActionPotential() {
    if (config.apFrequency <= 0) return;
    
    simulationState.actionPotentials.push({ time: Date.now() });
    simulationState.totalAttemptedReleases++;
    
    simulationState.calciumLevel = Math.min(100, simulationState.calciumLevel + config.calciumInflux * 0.5);
    
    simulationState.isActionPotential = true;
    
    const context = getStateContext();
    const availableVesicles = [...simulationState.dockedVesicles].filter(v => v.dockTime > 0.1);
    
    if (availableVesicles.length > 0) {
        const primedVesicles = availableVesicles.slice(0, Math.min(3, availableVesicles.length));
        
        primedVesicles.forEach(vesicle => {
            if (Math.random() < context.releaseProbability) {
                vesicle.state = VesicleState.FUSING;
                vesicle.stateColor = stateMachine.getStateColor(VesicleState.FUSING);
                vesicle.fuseProgress = 0;
                simulationState.dockedVesicles = simulationState.dockedVesicles.filter(v => v.id !== vesicle.id);
                simulationState.fusedVesicles.push(vesicle);
                simulationState.successfulReleases++;
                
                simulationState.recentReleases.push({
                    time: Date.now(),
                    amount: vesicle.neurotransmitter
                });
            }
        });
    }
    
    simulationState.isActionPotential = false;
    
    const highFreqThreshold = 20;
    if (config.apFrequency > highFreqThreshold) {
        simulationState.synapticStrength = Math.min(2.0, simulationState.synapticStrength + 0.001);
    } else if (config.apFrequency < 5 && config.apFrequency > 0) {
        simulationState.synapticStrength = Math.max(0.5, simulationState.synapticStrength - 0.0005);
    }
}

function updateCalcium(deltaTime) {
    simulationState.calciumLevel = Math.max(0, simulationState.calciumLevel - deltaTime * 20);
    
    simulationState.recentReleases = simulationState.recentReleases.filter(
        r => Date.now() - r.time < 5000
    );
}

function calculateScore(deltaTime) {
    if (simulationState.totalAttemptedReleases === 0) return;
    
    const reliability = simulationState.totalAttemptedReleases > 0 
        ? (simulationState.successfulReleases / simulationState.totalAttemptedReleases) * 100 
        : 100;
    
    const freqBonus = config.apFrequency;
    const timeBonus = simulationState.time;
    
    const scoreIncrement = (reliability / 100) * freqBonus * deltaTime * 10;
    simulationState.score += scoreIncrement;
}

function updateUI() {
    document.getElementById('score').textContent = Math.floor(simulationState.score);
    
    const reliability = simulationState.totalAttemptedReleases > 0
        ? Math.round((simulationState.successfulReleases / simulationState.totalAttemptedReleases) * 100)
        : 100;
    document.getElementById('reliability').textContent = reliability + '%';
    
    document.getElementById('timer').textContent = Math.floor(simulationState.time) + 's';
    
    const totalVesicles = simulationState.vesicles.length + 
                          simulationState.dockedVesicles.length + 
                          simulationState.fusedVesicles.length + 
                          simulationState.recyclingVesicles.length;
    
    const primedCount = simulationState.dockedVesicles.filter(v => v.state === VesicleState.PRIMED).length;
    const dockedCount = simulationState.dockedVesicles.length - primedCount;
    const emptyCount = simulationState.recyclingVesicles.filter(v => v.state === VesicleState.EMPTY).length;
    const recyclingCount = simulationState.recyclingVesicles.length - emptyCount;
    
    document.getElementById('totalVesicles').textContent = totalVesicles;
    document.getElementById('dockedVesicles').textContent = `${dockedCount}/${primedCount}`;
    document.getElementById('fusedVesicles').textContent = simulationState.fusedVesicles.length;
    document.getElementById('recyclingVesicles').textContent = `${recyclingCount}/${emptyCount}`;
    document.getElementById('transmitterReleased').textContent = simulationState.transmitterReleased;
    document.getElementById('synapticStrength').textContent = simulationState.synapticStrength.toFixed(2);
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawSynapticTerminal();
    drawLabels();
    
    simulationState.vesicles.forEach(drawVesicle);
    simulationState.dockedVesicles.forEach(drawVesicle);
    simulationState.fusedVesicles.forEach(drawVesicle);
    simulationState.recyclingVesicles.forEach(drawVesicle);
    
    simulationState.neurotransmitters.forEach(drawNeurotransmitter);
    
    drawActionPotentials();
    drawCalciumIndicator();
}

let lastTime = 0;
function gameLoop(currentTime) {
    if (!lastTime) lastTime = currentTime;
    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;

    if (simulationState.running && !simulationState.paused) {
        simulationState.time += deltaTime;
        
        if (config.apFrequency > 0) {
            const apInterval = 1 / config.apFrequency;
            if (simulationState.time - simulationState.lastAPTime >= apInterval) {
                triggerActionPotential();
                simulationState.lastAPTime = simulationState.time;
            }
        }
        
        updateVesicles(deltaTime);
        updateNeurotransmitters(deltaTime);
        updateCalcium(deltaTime);
        calculateScore(deltaTime);
        updateUI();
    }

    render();
    requestAnimationFrame(gameLoop);
}

function setupEventListeners() {
    document.getElementById('apFrequency').addEventListener('input', (e) => {
        config.apFrequency = parseInt(e.target.value);
        document.getElementById('apFreqValue').textContent = config.apFrequency;
    });

    document.getElementById('calciumInflux').addEventListener('input', (e) => {
        config.calciumInflux = parseInt(e.target.value);
        document.getElementById('calciumValue').textContent = config.calciumInflux;
    });

    document.getElementById('recyclingRate').addEventListener('input', (e) => {
        config.recyclingRate = parseInt(e.target.value);
        document.getElementById('recyclingValue').textContent = config.recyclingRate;
    });

    document.getElementById('startBtn').addEventListener('click', () => {
        if (!simulationState.running) {
            resetSimulation();
            simulationState.running = true;
            simulationState.paused = false;
        } else if (simulationState.paused) {
            simulationState.paused = false;
        }
    });

    document.getElementById('pauseBtn').addEventListener('click', () => {
        simulationState.paused = !simulationState.paused;
        document.getElementById('pauseBtn').textContent = simulationState.paused ? '继续' : '暂停';
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
        resetSimulation();
    });

    document.getElementById('saveBtn').addEventListener('click', saveRecord);
}

function resetSimulation() {
    simulationState = {
        running: false,
        paused: false,
        time: 0,
        score: 0,
        lastAPTime: 0,
        vesicles: [],
        dockedVesicles: [],
        fusedVesicles: [],
        recyclingVesicles: [],
        neurotransmitters: [],
        calciumLevel: 0,
        transmitterReleased: 0,
        synapticStrength: 1.0,
        recentReleases: [],
        totalAttemptedReleases: 0,
        successfulReleases: 0,
        actionPotentials: [],
        isActionPotential: false
    };
    initVesicles();
    updateUI();
    document.getElementById('pauseBtn').textContent = '暂停';
}

async function saveRecord() {
    const readilyReleasable = simulationState.dockedVesicles.filter(v => v.dockTime > 0.1).length;
    const primedCount = simulationState.dockedVesicles.filter(v => v.state === VesicleState.PRIMED).length;
    const emptyCount = simulationState.recyclingVesicles.filter(v => v.state === VesicleState.EMPTY).length;
    const traffickingCount = simulationState.vesicles.filter(v => v.state === VesicleState.TRAFFICKING).length;
    const reserveCount = simulationState.vesicles.filter(v => v.state === VesicleState.RESERVE).length;
    const recyclingCount = simulationState.recyclingVesicles.length - emptyCount;
    
    const record = {
        score: Math.floor(simulationState.score),
        duration: Math.floor(simulationState.time),
        apFrequency: config.apFrequency,
        calciumInflux: config.calciumInflux,
        recyclingRate: config.recyclingRate,
        transmitterReleased: simulationState.transmitterReleased,
        synapticStrength: simulationState.synapticStrength,
        reliability: simulationState.totalAttemptedReleases > 0
            ? Math.round((simulationState.successfulReleases / simulationState.totalAttemptedReleases) * 100)
            : 100,
        finalVesicles: {
            total: simulationState.vesicles.length + simulationState.dockedVesicles.length + 
                   simulationState.fusedVesicles.length + simulationState.recyclingVesicles.length,
            reserve: reserveCount,
            trafficking: traffickingCount,
            docked: simulationState.dockedVesicles.length - primedCount,
            primed: primedCount,
            readilyReleasable: readilyReleasable,
            fused: simulationState.fusedVesicles.length,
            empty: emptyCount,
            recycling: recyclingCount
        },
        vesiclePools: {
            readilyReleasablePool: readilyReleasable,
            recyclingPool: recyclingCount + emptyCount + traffickingCount,
            reservePool: reserveCount
        },
        electrophysiology: {
            totalActionPotentials: simulationState.totalAttemptedReleases,
            successfulReleases: simulationState.successfulReleases,
            averageCalciumLevel: simulationState.calciumLevel,
            finalSynapticStrength: simulationState.synapticStrength
        },
        stateMachineConfig: stateMachine.exportConfig(),
        transitionStatistics: stateMachine.getStatistics()
    };

    try {
        const response = await fetch('/api/records', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(record)
        });
        
        if (response.ok) {
            alert('记录保存成功！');
            loadRecords();
        } else {
            alert('保存失败，请重试');
        }
    } catch (error) {
        console.error('保存记录失败:', error);
        alert('保存失败，请检查服务器连接');
    }
}

async function loadRecords() {
    try {
        const response = await fetch('/api/records');
        const records = await response.json();
        
        const recordsList = document.getElementById('recordsList');
        
        if (records.length === 0) {
            recordsList.innerHTML = '<p class="no-records">暂无记录，完成一次模拟后保存记录</p>';
            return;
        }
        
        records.sort((a, b) => b.score - a.score);
        
        recordsList.innerHTML = records.slice(0, 10).map(record => {
            const pools = record.vesiclePools || {
                readilyReleasablePool: record.finalVesicles?.readilyReleasable || 0,
                recyclingPool: record.finalVesicles?.recycling || 0,
                reservePool: record.finalVesicles?.reserve || 0
            };
            
            return `
            <div class="record-card">
                <div class="record-score">${record.score} 分</div>
                <div class="record-info">
                    <p>时长: <span>${record.duration}s</span> | 可靠性: <span>${record.reliability}%</span></p>
                    <p>频率: <span>${record.apFrequency}Hz</span> | 钙内流: <span>${record.calciumInflux}%</span></p>
                    <p>递质释放: <span>${record.transmitterReleased}</span> | 突触强度: <span>${record.synapticStrength.toFixed(2)}</span></p>
                    <p style="margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.1);">
                        <strong>囊泡池分布:</strong><br>
                        易释放库: <span>${pools.readilyReleasablePool}</span> | 
                        循环库: <span>${pools.recyclingPool}</span> | 
                        储备库: <span>${pools.reservePool}</span>
                    </p>
                    ${record.finalVesicles?.primed !== undefined ? `
                    <p style="font-size: 0.8rem; color: #94a3b8; margin-top: 4px;">
                        预备: <span>${record.finalVesicles.primed}</span> | 
                        空囊泡: <span>${record.finalVesicles.empty}</span>
                    </p>
                    ` : ''}
                    <p style="font-size: 0.75rem; color: #64748b; margin-top: 5px;">${new Date(record.timestamp).toLocaleString()}</p>
                </div>
            </div>
        `}).join('');
    } catch (error) {
        console.error('加载记录失败:', error);
    }
}

function init() {
    initVesicles();
    setupEventListeners();
    updateUI();
    loadRecords();
    requestAnimationFrame(gameLoop);
}

init();
