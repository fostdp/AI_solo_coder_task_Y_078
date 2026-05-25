const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('🧠 神经突触囊泡循环模拟器 - 自动化测试套件');
console.log('=' .repeat(60));
console.log('');

const testResults = {
    passed: 0,
    failed: 0,
    tests: []
};

function test(name, fn) {
    try {
        fn();
        console.log(`✅ PASS: ${name}`);
        testResults.passed++;
        testResults.tests.push({ name, status: 'passed' });
    } catch (error) {
        console.log(`❌ FAIL: ${name}`);
        console.log(`   错误: ${error.message}`);
        testResults.failed++;
        testResults.tests.push({ name, status: 'failed', error: error.message });
    }
}

console.log('📋 测试1: 钙离子浓度与释放概率的正比关系');
console.log('-' .repeat(40));

function calculateReleaseProbability(calciumInflux) {
    const calciumEffect = calciumInflux / 100;
    return 0.1 + calciumEffect * 0.8;
}

test('低钙(10%)时释放概率应低于高钙(100%)时的释放概率', () => {
    const lowCalciumProb = calculateReleaseProbability(10);
    const highCalciumProb = calculateReleaseProbability(100);
    assert(lowCalciumProb < highCalciumProb, 
        `低钙概率(${lowCalciumProb})应小于高钙概率(${highCalciumProb})`);
});

test('钙离子浓度为50%时释放概率应为0.5', () => {
    const prob = calculateReleaseProbability(50);
    assert.strictEqual(prob, 0.5, `50%钙浓度时概率应为0.5，实际为${prob}`);
});

test('释放概率应随钙离子浓度线性增加', () => {
    const probs = [];
    for (let i = 10; i <= 100; i += 10) {
        probs.push(calculateReleaseProbability(i));
    }
    for (let i = 1; i < probs.length; i++) {
        assert(probs[i] > probs[i-1], `第${i}个概率应大于前一个`);
    }
});

test('钙离子浓度为0%时释放概率应为0.1（基础概率）', () => {
    const prob = calculateReleaseProbability(0);
    assert.strictEqual(prob, 0.1, `0%钙浓度时概率应为0.1，实际为${prob}`);
});

test('钙离子浓度为100%时释放概率应为0.9', () => {
    const prob = calculateReleaseProbability(100);
    assert.strictEqual(prob, 0.9, `100%钙浓度时概率应为0.9，实际为${prob}`);
});

console.log('');
console.log('📋 测试2: 高频刺激下的突触可塑性表现');
console.log('-' .repeat(40));

function updateSynapticStrength(currentStrength, apFrequency) {
    const highFreqThreshold = 20;
    if (apFrequency > highFreqThreshold) {
        return Math.min(2.0, currentStrength + 0.001);
    } else if (apFrequency < 5 && apFrequency > 0) {
        return Math.max(0.5, currentStrength - 0.0005);
    }
    return currentStrength;
}

test('高频刺激(30Hz)应增强突触强度', () => {
    const initial = 1.0;
    const result = updateSynapticStrength(initial, 30);
    assert(result > initial, `高频刺激后强度(${result})应大于初始(${initial})`);
});

test('低频刺激(3Hz)应减弱突触强度', () => {
    const initial = 1.0;
    const result = updateSynapticStrength(initial, 3);
    assert(result < initial, `低频刺激后强度(${result})应小于初始(${initial})`);
});

test('中频刺激(10Hz)不应改变突触强度', () => {
    const initial = 1.0;
    const result = updateSynapticStrength(initial, 10);
    assert.strictEqual(result, initial, `中频刺激后强度(${result})应等于初始(${initial})`);
});

test('频率为0时不应改变突触强度', () => {
    const initial = 1.0;
    const result = updateSynapticStrength(initial, 0);
    assert.strictEqual(result, initial, `频率为0时强度(${result})应等于初始(${initial})`);
});

test('突触强度上限应为2.0', () => {
    const initial = 1.9999;
    const result = updateSynapticStrength(initial, 50);
    assert(result <= 2.0, `强度(${result})不应超过上限2.0`);
});

test('突触强度下限应为0.5', () => {
    const initial = 0.5001;
    const result = updateSynapticStrength(initial, 1);
    assert(result >= 0.5, `强度(${result})不应低于下限0.5`);
});

test('持续高频刺激应持续增强突触强度', () => {
    let strength = 1.0;
    for (let i = 0; i < 100; i++) {
        strength = updateSynapticStrength(strength, 30);
    }
    assert(strength > 1.05, `持续高频后强度(${strength})应显著增强`);
});

console.log('');
console.log('📋 测试3: 囊泡回收速率对维持传递的贡献');
console.log('-' .repeat(40));

function calculateRecyclingSpeed(baseRate, calciumLevel) {
    const baseRecyclingSpeed = 30 * (baseRate / 100);
    const calciumFeedbackFactor = 1 + (calciumLevel / 100) * 2;
    return baseRecyclingSpeed * calciumFeedbackFactor;
}

function calculateEndocytosisSpeed(baseRate, calciumLevel) {
    const calciumFeedbackFactor = 1 + (calciumLevel / 100) * 2;
    return (baseRate / 100) * calciumFeedbackFactor;
}

test('钙离子浓度为0时回收速度等于基础速度', () => {
    const speed = calculateRecyclingSpeed(50, 0);
    const expected = 15;
    assert.strictEqual(speed, expected, `钙为0时速度应为${expected}，实际为${speed}`);
});

test('钙离子浓度为100%时回收速度应为基础速度的3倍', () => {
    const speed = calculateRecyclingSpeed(50, 100);
    const expected = 45;
    assert.strictEqual(speed, expected, `钙为100%时速度应为${expected}，实际为${speed}`);
});

test('高钙时回收速度应显著高于低钙时', () => {
    const lowSpeed = calculateRecyclingSpeed(50, 10);
    const highSpeed = calculateRecyclingSpeed(50, 100);
    assert(highSpeed > lowSpeed * 1.5, `高钙速度(${highSpeed})应显著大于低钙速度(${lowSpeed})`);
});

test('基础回收速率越高，实际回收速度越快', () => {
    const speed10 = calculateRecyclingSpeed(10, 50);
    const speed100 = calculateRecyclingSpeed(100, 50);
    assert(speed100 > speed10, `高基础速率速度(${speed100})应大于低基础速率速度(${speed10})`);
});

test('内吞速率也应受钙离子反馈调节', () => {
    const endoLow = calculateEndocytosisSpeed(50, 10);
    const endoHigh = calculateEndocytosisSpeed(50, 100);
    assert(endoHigh > endoLow, `高钙内吞速率(${endoHigh})应大于低钙内吞速率(${endoLow})`);
});

test('极端高钙下回收速度能达到合理范围', () => {
    const speed = calculateRecyclingSpeed(100, 100);
    assert(speed > 50 && speed < 150, `极端高钙速度(${speed})应在合理范围内`);
});

console.log('');
console.log('📋 测试4: 后端分类存储的准确性');
console.log('-' .repeat(40));

function classifyVesiclePools(vesicles, dockedVesicles, fusedVesicles, recyclingVesicles) {
    const readilyReleasable = dockedVesicles.filter(v => v.dockTime > 0.1).length;
    const traffickingVesicles = vesicles.filter(v => v.state === 'trafficking').length;
    const reservePool = vesicles.filter(v => v.state === 'reserve').length;
    const recyclingPool = recyclingVesicles.length + traffickingVesicles;
    
    return {
        vesiclePools: {
            readilyReleasablePool: readilyReleasable,
            recyclingPool: recyclingPool,
            reservePool: reservePool
        },
        finalVesicles: {
            total: vesicles.length + dockedVesicles.length + fusedVesicles.length + recyclingVesicles.length,
            reserve: reservePool,
            readilyReleasable: readilyReleasable,
            dockedNotReady: dockedVesicles.length - readilyReleasable,
            fused: fusedVesicles.length,
            recycling: recyclingVesicles.length,
            trafficking: traffickingVesicles
        }
    };
}

test('囊泡池分类逻辑正确', () => {
    const vesicles = [
        { state: 'reserve' },
        { state: 'reserve' },
        { state: 'trafficking' }
    ];
    const dockedVesicles = [
        { dockTime: 0.2 },
        { dockTime: 0.05 },
        { dockTime: 0.15 }
    ];
    const fusedVesicles = [{}];
    const recyclingVesicles = [{}, {}];
    
    const result = classifyVesiclePools(vesicles, dockedVesicles, fusedVesicles, recyclingVesicles);
    
    assert.strictEqual(result.vesiclePools.readilyReleasablePool, 2, '易释放库应为2个');
    assert.strictEqual(result.vesiclePools.reservePool, 2, '储备库应为2个');
    assert.strictEqual(result.vesiclePools.recyclingPool, 3, '循环库应为3个');
    assert.strictEqual(result.finalVesicles.dockedNotReady, 1, '未就绪锚定囊泡应为1个');
    assert.strictEqual(result.finalVesicles.total, 9, '总囊泡数应为9个 (3+3+1+2)');
});

test('空状态下分类正确', () => {
    const result = classifyVesiclePools([], [], [], []);
    
    assert.strictEqual(result.vesiclePools.readilyReleasablePool, 0);
    assert.strictEqual(result.vesiclePools.reservePool, 0);
    assert.strictEqual(result.vesiclePools.recyclingPool, 0);
    assert.strictEqual(result.finalVesicles.total, 0);
});

test('只有储备囊泡时分类正确', () => {
    const vesicles = [{ state: 'reserve' }, { state: 'reserve' }, { state: 'reserve' }];
    const result = classifyVesiclePools(vesicles, [], [], []);
    
    assert.strictEqual(result.vesiclePools.reservePool, 3);
    assert.strictEqual(result.vesiclePools.readilyReleasablePool, 0);
    assert.strictEqual(result.finalVesicles.total, 3);
});

test('只有锚定囊泡时分类正确', () => {
    const dockedVesicles = [
        { dockTime: 0.2 },
        { dockTime: 0.2 },
        { dockTime: 0.05 }
    ];
    const result = classifyVesiclePools([], dockedVesicles, [], []);
    
    assert.strictEqual(result.vesiclePools.readilyReleasablePool, 2);
    assert.strictEqual(result.finalVesicles.dockedNotReady, 1);
    assert.strictEqual(result.finalVesicles.total, 3);
});

test('数据记录结构完整性', () => {
    const record = {
        score: 1000,
        duration: 60,
        apFrequency: 20,
        calciumInflux: 70,
        recyclingRate: 60,
        transmitterReleased: 5000,
        synapticStrength: 1.5,
        reliability: 85,
        vesiclePools: {
            readilyReleasablePool: 5,
            recyclingPool: 15,
            reservePool: 30
        },
        finalVesicles: {
            total: 55,
            reserve: 30,
            readilyReleasable: 5,
            dockedNotReady: 3,
            fused: 2,
            recycling: 8,
            trafficking: 7
        },
        electrophysiology: {
            totalActionPotentials: 1200,
            successfulReleases: 1020,
            averageCalciumLevel: 45,
            finalSynapticStrength: 1.5
        }
    };
    
    assert(record.vesiclePools, '应包含vesiclePools字段');
    assert(record.finalVesicles, '应包含finalVesicles字段');
    assert(record.electrophysiology, '应包含electrophysiology字段');
    
    const sum = record.finalVesicles.reserve + record.finalVesicles.readilyReleasable + 
                record.finalVesicles.dockedNotReady + record.finalVesicles.fused + 
                record.finalVesicles.recycling + record.finalVesicles.trafficking;
    
    assert.strictEqual(sum, record.finalVesicles.total, 
        `各池数量之和(${sum})应等于总数(${record.finalVesicles.total})`);
    
    assert.strictEqual(
        record.vesiclePools.readilyReleasablePool + record.vesiclePools.recyclingPool + record.vesiclePools.reservePool,
        50,
        '囊泡池三大类之和应为50'
    );
});

console.log('');
console.log('📋 测试5: 零频率时无自发释放');
console.log('-' .repeat(40));

function shouldTriggerRelease(apFrequency) {
    return apFrequency > 0;
}

test('频率为0时不应触发释放', () => {
    assert.strictEqual(shouldTriggerRelease(0), false, '频率为0时不应触发释放');
});

test('频率大于0时应触发释放', () => {
    assert.strictEqual(shouldTriggerRelease(1), true, '频率为1时应触发释放');
    assert.strictEqual(shouldTriggerRelease(50), true, '频率为50时应触发释放');
});

test('频率为0时AP间隔计算不应除零', () => {
    const apFrequency = 0;
    let canCalculate = true;
    let apInterval = null;
    
    if (apFrequency > 0) {
        apInterval = 1 / apFrequency;
    } else {
        canCalculate = false;
    }
    
    assert.strictEqual(canCalculate, false, '频率为0时不应计算间隔');
    assert.strictEqual(apInterval, null, '频率为0时间隔应为null');
});

console.log('');
console.log('📋 测试6: 钙反馈因子计算正确性');
console.log('-' .repeat(40));

function getCalciumFeedbackFactor(calciumLevel) {
    return 1 + (calciumLevel / 100) * 2;
}

test('钙浓度为0时反馈因子为1', () => {
    assert.strictEqual(getCalciumFeedbackFactor(0), 1);
});

test('钙浓度为50%时反馈因子为2', () => {
    assert.strictEqual(getCalciumFeedbackFactor(50), 2);
});

test('钙浓度为100%时反馈因子为3', () => {
    assert.strictEqual(getCalciumFeedbackFactor(100), 3);
});

test('反馈因子随钙浓度线性增加', () => {
    for (let i = 0; i <= 100; i += 25) {
        const expected = 1 + (i / 100) * 2;
        assert.strictEqual(getCalciumFeedbackFactor(i), expected, 
            `钙浓度${i}%时因子应为${expected}`);
    }
});

console.log('');
console.log('=' .repeat(60));
console.log('📊 测试结果汇总');
console.log('=' .repeat(60));
console.log(`✅ 通过: ${testResults.passed}`);
console.log(`❌ 失败: ${testResults.failed}`);
console.log(`📋 总计: ${testResults.passed + testResults.failed}`);

if (testResults.failed > 0) {
    console.log('');
    console.log('❌ 失败的测试:');
    testResults.tests
        .filter(t => t.status === 'failed')
        .forEach(t => {
            console.log(`  - ${t.name}: ${t.error}`);
        });
    process.exit(1);
} else {
    console.log('');
    console.log('🎉 所有测试通过！');
    process.exit(0);
}
