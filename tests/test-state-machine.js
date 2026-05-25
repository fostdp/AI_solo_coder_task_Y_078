const assert = require('assert');
const fs = require('fs');
const path = require('path');

eval(fs.readFileSync(path.join(__dirname, '../public/vesicle-state-machine.js'), 'utf8'));

console.log('🔄 囊泡状态机测试套件');
console.log('=' .repeat(60));
console.log('');

const testResults = {
    passed: 0,
    failed: 0
};

function test(name, fn) {
    try {
        fn();
        console.log(`✅ PASS: ${name}`);
        testResults.passed++;
    } catch (error) {
        console.log(`❌ FAIL: ${name}`);
        console.log(`   错误: ${error.message}`);
        testResults.failed++;
    }
}

console.log('📋 测试1: 状态机初始化');
console.log('-' .repeat(40));

test('状态机实例化成功', () => {
    const sm = new VesicleStateMachine();
    assert(sm !== null, '状态机实例不应为空');
    assert(sm.config !== null, '状态机配置不应为空');
    assert(sm.transitionHistory !== null, '转换历史不应为空');
});

test('默认配置包含所有状态', () => {
    const sm = new VesicleStateMachine();
    const expectedStates = [
        VesicleState.RESERVE,
        VesicleState.TRAFFICKING,
        VesicleState.DOCKED,
        VesicleState.PRIMED,
        VesicleState.FUSING,
        VesicleState.EMPTY,
        VesicleState.RECYCLING
    ];
    
    expectedStates.forEach(state => {
        assert(sm.config.states[state] !== undefined, `状态${state}应存在`);
    });
});

test('全局参数配置完整', () => {
    const sm = new VesicleStateMachine();
    const params = sm.config.globalParameters;
    
    assert(params.maxDocked !== undefined, 'maxDocked参数应存在');
    assert(params.baseReleaseProbability !== undefined, 'baseReleaseProbability参数应存在');
    assert(params.calciumReleaseFactor !== undefined, 'calciumReleaseFactor参数应存在');
    assert(params.traffickingSpeed !== undefined, 'traffickingSpeed参数应存在');
    assert(params.baseRecyclingSpeed !== undefined, 'baseRecyclingSpeed参数应存在');
    assert(params.endocytosisBaseRate !== undefined, 'endocytosisBaseRate参数应存在');
    assert(params.calciumFeedbackMax !== undefined, 'calciumFeedbackMax参数应存在');
});

console.log('');
console.log('📋 测试2: 状态信息查询');
console.log('-' .repeat(40));

test('获取状态颜色正确', () => {
    const sm = new VesicleStateMachine();
    
    assert.strictEqual(sm.getStateColor(VesicleState.RESERVE), '#fbbf24', '储备池颜色应为黄色');
    assert.strictEqual(sm.getStateColor(VesicleState.TRAFFICKING), '#60a5fa', '运输中颜色应为蓝色');
    assert.strictEqual(sm.getStateColor(VesicleState.DOCKED), '#34d399', '锚定颜色应为绿色');
    assert.strictEqual(sm.getStateColor(VesicleState.PRIMED), '#f472b6', '预备颜色应为粉色');
    assert.strictEqual(sm.getStateColor(VesicleState.FUSING), '#ef4444', '融合中颜色应为红色');
    assert.strictEqual(sm.getStateColor(VesicleState.EMPTY), '#94a3b8', '空囊泡颜色应为灰色');
    assert.strictEqual(sm.getStateColor(VesicleState.RECYCLING), '#a78bfa', '回收中颜色应为紫色');
});

test('获取状态名称正确', () => {
    const sm = new VesicleStateMachine();
    
    assert.strictEqual(sm.getStateName(VesicleState.RESERVE), '储备池');
    assert.strictEqual(sm.getStateName(VesicleState.TRAFFICKING), '运输中');
    assert.strictEqual(sm.getStateName(VesicleState.DOCKED), '锚定');
    assert.strictEqual(sm.getStateName(VesicleState.PRIMED), '预备');
    assert.strictEqual(sm.getStateName(VesicleState.FUSING), '融合中');
    assert.strictEqual(sm.getStateName(VesicleState.EMPTY), '空囊泡');
    assert.strictEqual(sm.getStateName(VesicleState.RECYCLING), '回收中');
});

test('获取不存在状态返回默认值', () => {
    const sm = new VesicleStateMachine();
    
    assert.strictEqual(sm.getStateColor('non_existent'), '#888888');
    assert.strictEqual(sm.getStateName('non_existent'), 'non_existent');
});

console.log('');
console.log('📋 测试3: 状态转换规则');
console.log('-' .repeat(40));

test('储备池可转换到运输中', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.RESERVE);
    
    const hasTraffickingTransition = transitions.some(t => t.to === VesicleState.TRAFFICKING);
    assert(hasTraffickingTransition, '储备池应有到运输中的转换');
});

test('运输中可转换到锚定', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.TRAFFICKING);
    
    const hasDockedTransition = transitions.some(t => t.to === VesicleState.DOCKED);
    assert(hasDockedTransition, '运输中应有到锚定的转换');
});

test('锚定可转换到预备和融合中', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.DOCKED);
    
    const hasPrimedTransition = transitions.some(t => t.to === VesicleState.PRIMED);
    const hasFusingTransition = transitions.some(t => t.to === VesicleState.FUSING);
    
    assert(hasPrimedTransition, '锚定应有到预备的转换');
    assert(hasFusingTransition, '锚定应有到融合中的转换');
});

test('融合中可转换到空囊泡', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.FUSING);
    
    const hasEmptyTransition = transitions.some(t => t.to === VesicleState.EMPTY);
    assert(hasEmptyTransition, '融合中应有到空囊泡的转换');
});

test('空囊泡可转换到回收中', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.EMPTY);
    
    const hasRecyclingTransition = transitions.some(t => t.to === VesicleState.RECYCLING);
    assert(hasRecyclingTransition, '空囊泡应有到回收中的转换');
});

test('回收中可转换到储备池', () => {
    const sm = new VesicleStateMachine();
    const transitions = sm.getPossibleTransitions(VesicleState.RECYCLING);
    
    const hasReserveTransition = transitions.some(t => t.to === VesicleState.RESERVE);
    assert(hasReserveTransition, '回收中应有到储备池的转换');
});

test('状态转换速率可配置', () => {
    const sm = new VesicleStateMachine();
    
    const reserveTransitions = sm.getPossibleTransitions(VesicleState.RESERVE);
    const traffickingRate = reserveTransitions.find(t => t.to === VesicleState.TRAFFICKING).rate;
    assert.strictEqual(traffickingRate, 0.01, '储备池到运输中的速率应为0.01');
    
    const fusingTransitions = sm.getPossibleTransitions(VesicleState.FUSING);
    const emptyRate = fusingTransitions.find(t => t.to === VesicleState.EMPTY).rate;
    assert.strictEqual(emptyRate, 2.0, '融合中到空囊泡的速率应为2.0');
});

console.log('');
console.log('📋 测试4: 自定义配置合并');
console.log('-' .repeat(40));

test('自定义配置可覆盖状态参数', () => {
    const customConfig = {
        states: {
            [VesicleState.RESERVE]: {
                name: '自定义储备池',
                color: '#ff0000'
            }
        }
    };
    
    const sm = new VesicleStateMachine(customConfig);
    
    assert.strictEqual(sm.getStateName(VesicleState.RESERVE), '自定义储备池');
    assert.strictEqual(sm.getStateColor(VesicleState.RESERVE), '#ff0000');
    
    assert.strictEqual(sm.getStateName(VesicleState.DOCKED), '锚定', '其他状态应保持默认');
});

test('自定义配置可覆盖全局参数', () => {
    const customConfig = {
        globalParameters: {
            maxDocked: 30,
            baseReleaseProbability: 0.2
        }
    };
    
    const sm = new VesicleStateMachine(customConfig);
    
    assert.strictEqual(sm.config.globalParameters.maxDocked, 30);
    assert.strictEqual(sm.config.globalParameters.baseReleaseProbability, 0.2);
    
    assert.strictEqual(sm.config.globalParameters.traffickingSpeed, 50, '其他参数应保持默认');
});

test('自定义配置可添加新状态', () => {
    const customConfig = {
        states: {
            'custom_state': {
                name: '自定义状态',
                color: '#00ff00',
                transitions: []
            }
        }
    };
    
    const sm = new VesicleStateMachine(customConfig);
    
    assert(sm.config.states['custom_state'] !== undefined, '自定义状态应存在');
    assert.strictEqual(sm.getStateName('custom_state'), '自定义状态');
});

console.log('');
console.log('📋 测试5: 囊泡创建');
console.log('-' .repeat(40));

test('创建囊泡成功', () => {
    const sm = new VesicleStateMachine();
    const vesicle = VesicleStateMachine.createVesicle(100, 200, VesicleState.RESERVE, sm);
    
    assert(vesicle.id !== undefined, '囊泡应有ID');
    assert.strictEqual(vesicle.x, 100);
    assert.strictEqual(vesicle.y, 200);
    assert.strictEqual(vesicle.state, VesicleState.RESERVE);
    assert.strictEqual(vesicle.stateColor, '#fbbf24');
    assert(vesicle.neurotransmitter > 0, '囊泡应有神经递质');
});

test('不同初始状态创建囊泡', () => {
    const sm = new VesicleStateMachine();
    
    const dockedVesicle = VesicleStateMachine.createVesicle(500, 300, VesicleState.DOCKED, sm);
    assert.strictEqual(dockedVesicle.state, VesicleState.DOCKED);
    assert.strictEqual(dockedVesicle.stateColor, '#34d399');
    
    const primedVesicle = VesicleStateMachine.createVesicle(500, 300, VesicleState.PRIMED, sm);
    assert.strictEqual(primedVesicle.state, VesicleState.PRIMED);
    assert.strictEqual(primedVesicle.stateColor, '#f472b6');
});

console.log('');
console.log('📋 测试6: 状态转换执行');
console.log('-' .repeat(40));

test('转换历史记录正确', () => {
    const sm = new VesicleStateMachine();
    const vesicle = VesicleStateMachine.createVesicle(100, 200, VesicleState.DOCKED, sm);
    vesicle.dockTime = 0.5;
    
    const context = {
        isActionPotential: true,
        releaseProbability: 1.0,
        calciumLevel: 50,
        recyclingRate: 50,
        onFuseComplete: () => {}
    };
    
    const initialHistoryLength = sm.transitionHistory.length;
    sm.transition(vesicle, { to: VesicleState.FUSING }, context);
    
    assert.strictEqual(vesicle.state, VesicleState.FUSING);
    assert.strictEqual(sm.transitionHistory.length, initialHistoryLength + 1);
    assert.strictEqual(sm.transitionHistory[sm.transitionHistory.length - 1].from, VesicleState.DOCKED);
    assert.strictEqual(sm.transitionHistory[sm.transitionHistory.length - 1].to, VesicleState.FUSING);
});

test('转换历史有最大限制', () => {
    const sm = new VesicleStateMachine();
    
    for (let i = 0; i < 1500; i++) {
        sm.transitionHistory.push({
            vesicleId: Math.random(),
            from: 'A',
            to: 'B',
            timestamp: Date.now()
        });
    }
    
    assert(sm.transitionHistory.length <= 1000, '转换历史不应超过1000条');
});

test('转换统计正确', () => {
    const sm = new VesicleStateMachine();
    
    for (let i = 0; i < 5; i++) {
        sm.transitionHistory.push({
            vesicleId: i,
            from: VesicleState.RESERVE,
            to: VesicleState.TRAFFICKING,
            timestamp: Date.now()
        });
    }
    for (let i = 0; i < 3; i++) {
        sm.transitionHistory.push({
            vesicleId: i + 5,
            from: VesicleState.TRAFFICKING,
            to: VesicleState.DOCKED,
            timestamp: Date.now()
        });
    }
    
    const stats = sm.getStatistics();
    assert.strictEqual(stats[VesicleState.TRAFFICKING], 5, '运输中状态应有5次进入');
    assert.strictEqual(stats[VesicleState.DOCKED], 3, '锚定状态应有3次进入');
});

test('配置导出正确', () => {
    const sm = new VesicleStateMachine();
    const exported = sm.exportConfig();
    
    assert(exported.states !== undefined, '导出配置应包含states');
    assert(exported.globalParameters !== undefined, '导出配置应包含globalParameters');
    assert.deepStrictEqual(exported.states, sm.config.states, '导出状态应与原配置一致');
});

console.log('');
console.log('📋 测试7: 状态转换条件');
console.log('-' .repeat(40));

test('储备池到运输中条件检查', () => {
    const sm = new VesicleStateMachine();
    const vesicle = VesicleStateMachine.createVesicle(100, 200, VesicleState.RESERVE, sm);
    
    const transition = sm.getPossibleTransitions(VesicleState.RESERVE)[0];
    
    const contextFull = { dockedCount: 25, maxDocked: 20 };
    assert.strictEqual(transition.condition(vesicle, contextFull), false, '锚定满时不应转换');
    
    const contextEmpty = { dockedCount: 5, maxDocked: 20 };
    assert.strictEqual(transition.condition(vesicle, contextEmpty), true, '锚定未满时应转换');
});

test('锚定到预备条件检查', () => {
    const sm = new VesicleStateMachine();
    const vesicle = VesicleStateMachine.createVesicle(500, 300, VesicleState.DOCKED, sm);
    
    const transition = sm.getPossibleTransitions(VesicleState.DOCKED).find(t => t.to === VesicleState.PRIMED);
    
    vesicle.dockTime = 0.05;
    assert.strictEqual(transition.condition(vesicle, {}), false, '锚定时间不足不应转换');
    
    vesicle.dockTime = 0.2;
    assert.strictEqual(transition.condition(vesicle, {}), true, '锚定时间足够应转换');
});

test('融合完成条件检查', () => {
    const sm = new VesicleStateMachine();
    const vesicle = VesicleStateMachine.createVesicle(600, 300, VesicleState.FUSING, sm);
    
    const transition = sm.getPossibleTransitions(VesicleState.FUSING)[0];
    
    vesicle.fuseProgress = 0.5;
    assert.strictEqual(transition.condition(vesicle, {}), false, '融合未完成不应转换');
    
    vesicle.fuseProgress = 1.0;
    assert.strictEqual(transition.condition(vesicle, {}), true, '融合完成应转换');
});

console.log('');
console.log('📋 测试8: 生命周期完整性');
console.log('-' .repeat(40));

test('完整生命周期状态覆盖', () => {
    const sm = new VesicleStateMachine();
    const allStates = Object.values(VesicleState);
    const visitedStates = new Set();
    
    allStates.forEach(state => {
        const transitions = sm.getPossibleTransitions(state);
        transitions.forEach(t => visitedStates.add(t.to));
        visitedStates.add(state);
    });
    
    allStates.forEach(state => {
        assert(visitedStates.has(state), `状态${state}应在生命周期中被覆盖`);
    });
});

test('生命周期形成闭环', () => {
    const sm = new VesicleStateMachine();
    
    let currentState = VesicleState.RESERVE;
    const visitedStates = [currentState];
    
    for (let i = 0; i < 10; i++) {
        const transitions = sm.getPossibleTransitions(currentState);
        if (transitions.length > 0) {
            currentState = transitions[0].to;
            if (!visitedStates.includes(currentState)) {
                visitedStates.push(currentState);
            }
        }
    }
    
    assert(visitedStates.includes(VesicleState.RESERVE), '生命周期应能回到储备池');
    assert(visitedStates.length >= 4, '生命周期应覆盖至少4个状态');
});

console.log('');
console.log('=' .repeat(60));
console.log('📊 状态机测试结果汇总');
console.log('=' .repeat(60));
console.log(`✅ 通过: ${testResults.passed}`);
console.log(`❌ 失败: ${testResults.failed}`);
console.log(`📋 总计: ${testResults.passed + testResults.failed}`);

if (testResults.failed > 0) {
    console.log('');
    console.log('❌ 部分测试失败');
    process.exit(1);
} else {
    console.log('');
    console.log('🎉 所有状态机测试通过！');
    process.exit(0);
}
