const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static('public'));

const DATA_DIR = path.join(__dirname, 'data');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const CONFIG_FILE = path.join(DATA_DIR, 'simulation-config.json');

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(RECORDS_FILE)) {
    fs.writeFileSync(RECORDS_FILE, JSON.stringify([]));
}

const VESICLE_STATES = {
    RESERVE: 'reserve',
    TRAFFICKING: 'trafficking',
    DOCKED: 'docked',
    PRIMED: 'primed',
    FUSING: 'fusing',
    EMPTY: 'empty',
    RECYCLING: 'recycling'
};

const VESICLE_POOLS = {
    READILY_RELEASABLE: 'readilyReleasablePool',
    RECYCLING: 'recyclingPool',
    RESERVE: 'reservePool'
};

function readRecords() {
    try {
        const data = fs.readFileSync(RECORDS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error('读取记录失败:', e);
        return [];
    }
}

function writeRecords(records) {
    try {
        fs.writeFileSync(RECORDS_FILE, JSON.stringify(records, null, 2));
        return true;
    } catch (e) {
        console.error('写入记录失败:', e);
        return false;
    }
}

function readConfig() {
    try {
        if (fs.existsSync(CONFIG_FILE)) {
            const data = fs.readFileSync(CONFIG_FILE, 'utf8');
            return JSON.parse(data);
        }
        return getDefaultConfig();
    } catch (e) {
        return getDefaultConfig();
    }
}

function writeConfig(config) {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
        return true;
    } catch (e) {
        console.error('写入配置失败:', e);
        return false;
    }
}

function getDefaultConfig() {
    return {
        simulation: {
            maxVesicles: 100,
            initialDocked: 15,
            vesicleRadius: 8
        },
        stateMachine: {
            globalParameters: {
                maxDocked: 20,
                baseReleaseProbability: 0.1,
                calciumReleaseFactor: 0.8,
                traffickingSpeed: 50,
                baseRecyclingSpeed: 30,
                endocytosisBaseRate: 1.0,
                calciumFeedbackMax: 2.0
            }
        },
        ui: {
            canvasWidth: 1000,
            canvasHeight: 600
        }
    };
}

function validateVesiclePools(pools) {
    if (!pools) return null;
    
    const validated = {
        readilyReleasablePool: pools.readilyReleasablePool || 0,
        recyclingPool: pools.recyclingPool || 0,
        reservePool: pools.reservePool || 0
    };
    
    validated.total = validated.readilyReleasablePool + validated.recyclingPool + validated.reservePool;
    
    return validated;
}

function validateFinalVesicles(vesicles) {
    if (!vesicles) return null;
    
    return {
        total: vesicles.total || 0,
        reserve: vesicles.reserve || 0,
        trafficking: vesicles.trafficking || 0,
        docked: vesicles.docked || 0,
        primed: vesicles.primed || 0,
        readilyReleasable: vesicles.readilyReleasable || 0,
        fused: vesicles.fused || 0,
        empty: vesicles.empty || 0,
        recycling: vesicles.recycling || 0
    };
}

function validateElectrophysiology(ep) {
    if (!ep) return null;
    
    return {
        totalActionPotentials: ep.totalActionPotentials || 0,
        successfulReleases: ep.successfulReleases || 0,
        averageCalciumLevel: ep.averageCalciumLevel || 0,
        finalSynapticStrength: ep.finalSynapticStrength || 1.0
    };
}

function normalizeRecord(record) {
    const normalized = {
        id: record.id || Date.now(),
        timestamp: record.timestamp || new Date().toISOString(),
        score: record.score || 0,
        duration: record.duration || 0,
        apFrequency: record.apFrequency || 0,
        calciumInflux: record.calciumInflux || 50,
        recyclingRate: record.recyclingRate || 50,
        transmitterReleased: record.transmitterReleased || 0,
        synapticStrength: record.synapticStrength || 1.0,
        reliability: record.reliability || 0,
        vesiclePools: validateVesiclePools(record.vesiclePools),
        finalVesicles: validateFinalVesicles(record.finalVesicles),
        electrophysiology: validateElectrophysiology(record.electrophysiology)
    };
    
    if (record.stateMachineConfig) {
        normalized.stateMachineConfig = record.stateMachineConfig;
    }
    if (record.transitionStatistics) {
        normalized.transitionStatistics = record.transitionStatistics;
    }
    
    return normalized;
}

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

app.get('/api/config', (req, res) => {
    const config = readConfig();
    res.json(config);
});

app.put('/api/config', (req, res) => {
    const currentConfig = readConfig();
    const newConfig = { ...currentConfig, ...req.body };
    
    if (writeConfig(newConfig)) {
        res.json({ success: true, config: newConfig });
    } else {
        res.status(500).json({ success: false, error: '保存配置失败' });
    }
});

app.get('/api/states', (req, res) => {
    res.json({
        vesicleStates: VESICLE_STATES,
        vesiclePools: VESICLE_POOLS,
        stateInfo: {
            [VESICLE_STATES.RESERVE]: { name: '储备池', color: '#fbbf24', pool: VESICLE_POOLS.RESERVE },
            [VESICLE_STATES.TRAFFICKING]: { name: '运输中', color: '#60a5fa', pool: VESICLE_POOLS.RECYCLING },
            [VESICLE_STATES.DOCKED]: { name: '锚定', color: '#34d399', pool: VESICLE_POOLS.READILY_RELEASABLE },
            [VESICLE_STATES.PRIMED]: { name: '预备', color: '#f472b6', pool: VESICLE_POOLS.READILY_RELEASABLE },
            [VESICLE_STATES.FUSING]: { name: '融合中', color: '#ef4444', pool: null },
            [VESICLE_STATES.EMPTY]: { name: '空囊泡', color: '#94a3b8', pool: VESICLE_POOLS.RECYCLING },
            [VESICLE_STATES.RECYCLING]: { name: '回收中', color: '#a78bfa', pool: VESICLE_POOLS.RECYCLING }
        }
    });
});

app.post('/api/records', (req, res) => {
    try {
        const records = readRecords();
        const normalizedRecord = normalizeRecord(req.body);
        
        records.push(normalizedRecord);
        
        if (writeRecords(records)) {
            res.json({ 
                success: true, 
                id: normalizedRecord.id,
                record: normalizedRecord
            });
        } else {
            res.status(500).json({ success: false, error: '保存记录失败' });
        }
    } catch (error) {
        console.error('保存记录错误:', error);
        res.status(400).json({ success: false, error: error.message });
    }
});

app.get('/api/records', (req, res) => {
    try {
        let records = readRecords();
        
        const { sort = 'timestamp', order = 'desc', limit, offset = 0 } = req.query;
        
        records.sort((a, b) => {
            let comparison = 0;
            switch (sort) {
                case 'score':
                    comparison = a.score - b.score;
                    break;
                case 'duration':
                    comparison = a.duration - b.duration;
                    break;
                case 'timestamp':
                default:
                    comparison = new Date(a.timestamp) - new Date(b.timestamp);
            }
            return order === 'desc' ? -comparison : comparison;
        });
        
        if (limit) {
            records = records.slice(parseInt(offset), parseInt(offset) + parseInt(limit));
        }
        
        res.json(records);
    } catch (error) {
        console.error('获取记录错误:', error);
        res.status(500).json({ error: '获取记录失败' });
    }
});

app.get('/api/records/:id', (req, res) => {
    try {
        const records = readRecords();
        const record = records.find(r => r.id === parseInt(req.params.id));
        
        if (record) {
            res.json(record);
        } else {
            res.status(404).json({ error: '记录不存在' });
        }
    } catch (error) {
        console.error('获取记录错误:', error);
        res.status(500).json({ error: '获取记录失败' });
    }
});

app.get('/api/records/:id/pools', (req, res) => {
    try {
        const records = readRecords();
        const record = records.find(r => r.id === parseInt(req.params.id));
        
        if (record) {
            res.json({
                id: record.id,
                vesiclePools: record.vesiclePools,
                finalVesicles: record.finalVesicles
            });
        } else {
            res.status(404).json({ error: '记录不存在' });
        }
    } catch (error) {
        console.error('获取囊泡池数据错误:', error);
        res.status(500).json({ error: '获取囊泡池数据失败' });
    }
});

app.get('/api/statistics/summary', (req, res) => {
    try {
        const records = readRecords();
        
        if (records.length === 0) {
            res.json({
                totalRecords: 0,
                averageScore: 0,
                averageDuration: 0,
                averageReliability: 0,
                topScore: 0,
                poolDistribution: {
                    readilyReleasablePool: 0,
                    recyclingPool: 0,
                    reservePool: 0
                }
            });
            return;
        }
        
        const totalRecords = records.length;
        const averageScore = records.reduce((sum, r) => sum + r.score, 0) / totalRecords;
        const averageDuration = records.reduce((sum, r) => sum + r.duration, 0) / totalRecords;
        const averageReliability = records.reduce((sum, r) => sum + r.reliability, 0) / totalRecords;
        const topScore = Math.max(...records.map(r => r.score));
        
        const poolDistribution = records.reduce((acc, r) => {
            if (r.vesiclePools) {
                acc.readilyReleasablePool += r.vesiclePools.readilyReleasablePool || 0;
                acc.recyclingPool += r.vesiclePools.recyclingPool || 0;
                acc.reservePool += r.vesiclePools.reservePool || 0;
            }
            return acc;
        }, { readilyReleasablePool: 0, recyclingPool: 0, reservePool: 0 });
        
        if (totalRecords > 0) {
            poolDistribution.readilyReleasablePool = Math.round(poolDistribution.readilyReleasablePool / totalRecords);
            poolDistribution.recyclingPool = Math.round(poolDistribution.recyclingPool / totalRecords);
            poolDistribution.reservePool = Math.round(poolDistribution.reservePool / totalRecords);
        }
        
        res.json({
            totalRecords,
            averageScore: Math.round(averageScore),
            averageDuration: Math.round(averageDuration),
            averageReliability: Math.round(averageReliability),
            topScore,
            poolDistribution
        });
    } catch (error) {
        console.error('获取统计数据错误:', error);
        res.status(500).json({ error: '获取统计数据失败' });
    }
});

app.get('/api/statistics/vesicle-pools', (req, res) => {
    try {
        const records = readRecords();
        
        const poolData = records
            .filter(r => r.vesiclePools)
            .map(r => ({
                timestamp: r.timestamp,
                score: r.score,
                ...r.vesiclePools
            }));
        
        res.json(poolData);
    } catch (error) {
        console.error('获取囊泡池统计错误:', error);
        res.status(500).json({ error: '获取囊泡池统计失败' });
    }
});

app.delete('/api/records', (req, res) => {
    try {
        if (writeRecords([])) {
            res.json({ success: true, message: '所有记录已删除' });
        } else {
            res.status(500).json({ success: false, error: '删除记录失败' });
        }
    } catch (error) {
        console.error('删除记录错误:', error);
        res.status(500).json({ error: '删除记录失败' });
    }
});

app.delete('/api/records/:id', (req, res) => {
    try {
        const records = readRecords();
        const idToDelete = parseInt(req.params.id);
        const filteredRecords = records.filter(r => r.id !== idToDelete);
        
        if (filteredRecords.length === records.length) {
            res.status(404).json({ success: false, error: '记录不存在' });
            return;
        }
        
        if (writeRecords(filteredRecords)) {
            res.json({ success: true, message: '记录已删除' });
        } else {
            res.status(500).json({ success: false, error: '删除记录失败' });
        }
    } catch (error) {
        console.error('删除记录错误:', error);
        res.status(500).json({ error: '删除记录失败' });
    }
});

app.post('/api/records/batch', (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids)) {
            res.status(400).json({ success: false, error: 'ids必须是数组' });
            return;
        }
        
        const records = readRecords();
        const idSet = new Set(ids.map(Number));
        const result = records.filter(r => !idSet.has(r.id));
        
        if (writeRecords(result)) {
            res.json({ 
                success: true, 
                deletedCount: records.length - result.length 
            });
        } else {
            res.status(500).json({ success: false, error: '批量删除失败' });
        }
    } catch (error) {
        console.error('批量删除错误:', error);
        res.status(500).json({ error: '批量删除失败' });
    }
});

app.get('/api/export/records', (req, res) => {
    try {
        const records = readRecords();
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="synapse-records-${Date.now()}.json"`);
        res.json({
            exportedAt: new Date().toISOString(),
            count: records.length,
            records
        });
    } catch (error) {
        console.error('导出记录错误:', error);
        res.status(500).json({ error: '导出记录失败' });
    }
});

app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ error: '服务器内部错误' });
});

app.use((req, res) => {
    res.status(404).json({ error: '接口不存在' });
});

const server = app.listen(PORT, () => {
    console.log('🧠 神经突触囊泡模拟器服务器');
    console.log('=' .repeat(50));
    console.log(`📍 服务器地址: http://localhost:${PORT}`);
    console.log(`📁 数据目录: ${DATA_DIR}`);
    console.log(`📊 记录文件: ${RECORDS_FILE}`);
    console.log('');
    console.log('🔧 可用API:');
    console.log('  GET  /api/health              - 健康检查');
    console.log('  GET  /api/config              - 获取配置');
    console.log('  PUT  /api/config              - 更新配置');
    console.log('  GET  /api/states              - 囊泡状态定义');
    console.log('  GET  /api/records             - 获取所有记录');
    console.log('  POST /api/records             - 保存新记录');
    console.log('  GET  /api/records/:id         - 获取单条记录');
    console.log('  GET  /api/records/:id/pools   - 获取囊泡池数据');
    console.log('  GET  /api/statistics/summary  - 获取统计摘要');
    console.log('  GET  /api/statistics/vesicle-pools - 囊泡池统计');
    console.log('  GET  /api/export/records      - 导出所有记录');
    console.log('=' .repeat(50));
});

process.on('SIGINT', () => {
    console.log('\n正在关闭服务器...');
    server.close(() => {
        console.log('服务器已关闭');
        process.exit(0);
    });
});

module.exports = app;
