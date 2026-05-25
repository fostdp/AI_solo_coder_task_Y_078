const VesicleState = {
    RESERVE: 'reserve',
    TRAFFICKING: 'trafficking',
    DOCKED: 'docked',
    PRIMED: 'primed',
    FUSING: 'fusing',
    RECYCLING: 'recycling',
    EMPTY: 'empty'
};

const defaultStateMachineConfig = {
    states: {
        [VesicleState.RESERVE]: {
            name: '储备池',
            color: '#fbbf24',
            transitions: [
                {
                    to: VesicleState.TRAFFICKING,
                    rate: 0.01,
                    condition: (vesicle, context) => {
                        return context.dockedCount < context.maxDocked;
                    },
                    onTransition: (vesicle, context) => {
                        vesicle.targetX = context.dockPosition.x - 20 - Math.random() * 30;
                        vesicle.targetY = context.activeZoneY - 60 + Math.random() * 120;
                    }
                }
            ]
        },
        [VesicleState.TRAFFICKING]: {
            name: '运输中',
            color: '#60a5fa',
            transitions: [
                {
                    to: VesicleState.DOCKED,
                    rate: 1.0,
                    condition: (vesicle, context) => {
                        const dx = vesicle.targetX - vesicle.x;
                        const dy = vesicle.targetY - vesicle.y;
                        return Math.sqrt(dx * dx + dy * dy) < 5;
                    },
                    onTransition: (vesicle, context) => {
                        vesicle.dockTime = 0;
                    }
                }
            ]
        },
        [VesicleState.DOCKED]: {
            name: '锚定',
            color: '#34d399',
            transitions: [
                {
                    to: VesicleState.PRIMED,
                    rate: 0.5,
                    condition: (vesicle, context) => {
                        return vesicle.dockTime > 0.1;
                    }
                },
                {
                    to: VesicleState.FUSING,
                    rate: 0.0,
                    condition: (vesicle, context) => {
                        return context.isActionPotential && 
                               vesicle.dockTime > 0.1 &&
                               Math.random() < context.releaseProbability;
                    },
                    onTransition: (vesicle, context) => {
                        vesicle.fuseProgress = 0;
                    }
                }
            ]
        },
        [VesicleState.PRIMED]: {
            name: '预备',
            color: '#f472b6',
            transitions: [
                {
                    to: VesicleState.FUSING,
                    rate: 0.0,
                    condition: (vesicle, context) => {
                        return context.isActionPotential && 
                               Math.random() < context.releaseProbability * 1.2;
                    },
                    onTransition: (vesicle, context) => {
                        vesicle.fuseProgress = 0;
                    }
                }
            ]
        },
        [VesicleState.FUSING]: {
            name: '融合中',
            color: '#ef4444',
            transitions: [
                {
                    to: VesicleState.EMPTY,
                    rate: 2.0,
                    condition: (vesicle, context) => {
                        return vesicle.fuseProgress >= 1;
                    },
                    onTransition: (vesicle, context) => {
                        context.onFuseComplete(vesicle);
                        vesicle.targetX = context.terminalCenter.x - 50 + Math.random() * 100;
                        vesicle.targetY = context.terminalCenter.y + 80 + Math.random() * 40;
                        vesicle.recycleProgress = 0;
                    }
                }
            ]
        },
        [VesicleState.EMPTY]: {
            name: '空囊泡',
            color: '#94a3b8',
            transitions: [
                {
                    to: VesicleState.RECYCLING,
                    rate: 1.0,
                    condition: (vesicle, context) => {
                        const dx = vesicle.targetX - vesicle.x;
                        const dy = vesicle.targetY - vesicle.y;
                        return Math.sqrt(dx * dx + dy * dy) < 10;
                    }
                }
            ]
        },
        [VesicleState.RECYCLING]: {
            name: '回收中',
            color: '#a78bfa',
            transitions: [
                {
                    to: VesicleState.RESERVE,
                    rate: 1.0,
                    condition: (vesicle, context) => {
                        return vesicle.recycleProgress >= 1;
                    },
                    onTransition: (vesicle, context) => {
                        vesicle.neurotransmitter = Math.floor(Math.random() * 2000) + 3000;
                        vesicle.fuseProgress = 0;
                        vesicle.dockTime = 0;
                        const angle = Math.random() * Math.PI * 2;
                        const distance = 50 + Math.random() * 100;
                        vesicle.x = context.terminalCenter.x + Math.cos(angle) * distance;
                        vesicle.y = context.terminalCenter.y + Math.sin(angle) * distance;
                    }
                }
            ]
        }
    },
    globalParameters: {
        maxDocked: 20,
        baseReleaseProbability: 0.1,
        calciumReleaseFactor: 0.8,
        traffickingSpeed: 50,
        baseRecyclingSpeed: 30,
        endocytosisBaseRate: 1.0,
        endocytosisCalciumSensitivity: 0.02,
        endocytosisCalciumThreshold: 30,
        endocytosisMaxBoost: 3.0,
        calciumFeedbackMax: 2.0,
        calciumDecayRate: 20,
        calciumInfluxMultiplier: 0.5
    }
};

class VesicleStateMachine {
    constructor(customConfig = {}) {
        this.config = this.mergeConfig(defaultStateMachineConfig, customConfig);
        this.transitionHistory = [];
    }

    mergeConfig(defaultConfig, customConfig) {
        const merged = JSON.parse(JSON.stringify(defaultConfig));
        if (customConfig.states) {
            Object.keys(customConfig.states).forEach(stateName => {
                if (merged.states[stateName]) {
                    Object.assign(merged.states[stateName], customConfig.states[stateName]);
                } else {
                    merged.states[stateName] = customConfig.states[stateName];
                }
            });
        }
        if (customConfig.globalParameters) {
            Object.assign(merged.globalParameters, customConfig.globalParameters);
        }
        return merged;
    }

    getStateInfo(stateName) {
        return this.config.states[stateName] || null;
    }

    getStateColor(stateName) {
        const state = this.getStateInfo(stateName);
        return state ? state.color : '#888888';
    }

    getStateName(stateName) {
        const state = this.getStateInfo(stateName);
        return state ? state.name : stateName;
    }

    getPossibleTransitions(stateName) {
        const state = this.getStateInfo(stateName);
        return state ? state.transitions : [];
    }

    update(vesicle, context, deltaTime) {
        const currentState = this.getStateInfo(vesicle.state);
        if (!currentState) return;

        for (const transition of currentState.transitions) {
            if (transition.condition && !transition.condition(vesicle, context)) {
                continue;
            }

            const transitionProbability = transition.rate * deltaTime;
            if (transition.rate === 0 || Math.random() < transitionProbability) {
                this.transition(vesicle, transition, context);
                return true;
            }
        }
        return false;
    }

    transition(vesicle, transition, context) {
        const oldState = vesicle.state;
        const newState = transition.to;

        if (transition.onTransition) {
            transition.onTransition(vesicle, context);
        }

        vesicle.state = newState;
        vesicle.stateColor = this.getStateColor(newState);

        this.transitionHistory.push({
            vesicleId: vesicle.id,
            from: oldState,
            to: newState,
            timestamp: Date.now()
        });

        if (this.transitionHistory.length > 1000) {
            this.transitionHistory.shift();
        }
    }

    calculateCalciumDependentEndocytosisBoost(calciumLevel) {
        const params = this.config.globalParameters;
        const threshold = params.endocytosisCalciumThreshold;
        const sensitivity = params.endocytosisCalciumSensitivity;
        const maxBoost = params.endocytosisMaxBoost;
        
        if (calciumLevel < threshold) {
            return 1.0;
        }
        
        const excessCalcium = calciumLevel - threshold;
        const boost = 1.0 + (excessCalcium * sensitivity);
        
        return Math.min(boost, maxBoost);
    }

    calculateCalciumDependentRecyclingSpeed(calciumLevel) {
        const params = this.config.globalParameters;
        const calciumFeedback = 1 + (calciumLevel / 100) * params.calciumFeedbackMax;
        return calciumFeedback;
    }

    updateMovement(vesicle, context, deltaTime) {
        const params = this.config.globalParameters;
        
        switch (vesicle.state) {
            case VesicleState.RESERVE:
                vesicle.x += (Math.random() - 0.5) * 20 * deltaTime;
                vesicle.y += (Math.random() - 0.5) * 20 * deltaTime;
                break;

            case VesicleState.TRAFFICKING:
            case VesicleState.EMPTY:
                const traffickingSpeed = params.traffickingSpeed * deltaTime;
                const dx = vesicle.targetX - vesicle.x;
                const dy = vesicle.targetY - vesicle.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 0) {
                    vesicle.x += (dx / dist) * traffickingSpeed;
                    vesicle.y += (dy / dist) * traffickingSpeed;
                }
                break;

            case VesicleState.FUSING:
                vesicle.fuseProgress += deltaTime * 2;
                break;

            case VesicleState.RECYCLING:
                const calciumLevel = context.calciumLevel || 0;
                const recyclingBoost = this.calculateCalciumDependentRecyclingSpeed(calciumLevel);
                const endocytosisBoost = this.calculateCalciumDependentEndocytosisBoost(calciumLevel);
                
                const recyclingSpeed = params.baseRecyclingSpeed * 
                                       (context.recyclingRate / 100) * 
                                       recyclingBoost * deltaTime;
                
                const rdx = vesicle.targetX - vesicle.x;
                const rdy = vesicle.targetY - vesicle.y;
                const rdist = Math.sqrt(rdx * rdx + rdy * rdy);
                
                if (rdist < 10) {
                    const endocytosisSpeed = params.endocytosisBaseRate * 
                                             (context.recyclingRate / 100) * 
                                             endocytosisBoost;
                    vesicle.recycleProgress += deltaTime * endocytosisSpeed;
                    
                    if (context.isActionPotential) {
                        vesicle.recycleProgress += deltaTime * endocytosisSpeed * 0.5;
                    }
                } else if (rdist > 0) {
                    vesicle.x += (rdx / rdist) * recyclingSpeed;
                    vesicle.y += (rdy / rdist) * recyclingSpeed;
                }
                break;

            case VesicleState.DOCKED:
            case VesicleState.PRIMED:
                vesicle.dockTime += deltaTime;
                break;
        }
    }

    getTransitionHistory() {
        return [...this.transitionHistory];
    }

    getStatistics() {
        const stats = {};
        Object.keys(this.config.states).forEach(state => {
            stats[state] = 0;
        });
        
        this.transitionHistory.forEach(t => {
            stats[t.to] = (stats[t.to] || 0) + 1;
        });
        
        return stats;
    }

    exportConfig() {
        return JSON.parse(JSON.stringify(this.config));
    }

    static createVesicle(x, y, initialState = VesicleState.RESERVE, stateMachine) {
        return {
            id: Math.random(),
            x: x,
            y: y,
            targetX: x,
            targetY: y,
            state: initialState,
            stateColor: stateMachine.getStateColor(initialState),
            radius: 8,
            dockTime: 0,
            fuseProgress: 0,
            recycleProgress: 0,
            neurotransmitter: Math.floor(Math.random() * 2000) + 3000
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        VesicleState,
        defaultStateMachineConfig,
        VesicleStateMachine
    };
}
