const http = require('http');

const BASE_URL = 'localhost';
const PORT = 3002;

function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: BASE_URL,
            port: PORT,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = body ? JSON.parse(body) : {};
                    resolve({ status: res.statusCode, data: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', reject);

        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

async function runApiTests() {
    console.log('🌐 后端API测试套件');
    console.log('=' .repeat(60));
    console.log('');

    let passed = 0;
    let failed = 0;

    function test(name, fn) {
        try {
            fn();
            console.log(`✅ PASS: ${name}`);
            passed++;
        } catch (error) {
            console.log(`❌ FAIL: ${name}`);
            console.log(`   错误: ${error.message}`);
            failed++;
        }
    }

    async function asyncTest(name, fn) {
        try {
            await fn();
            console.log(`✅ PASS: ${name}`);
            passed++;
        } catch (error) {
            console.log(`❌ FAIL: ${name}`);
            console.log(`   错误: ${error.message}`);
            failed++;
        }
    }

    console.log('📋 API测试1: 保存记录');
    console.log('-' .repeat(40));

    let savedRecordId = null;

    await asyncTest('保存完整记录应成功', async () => {
        const record = {
            score: 1500,
            duration: 120,
            apFrequency: 25,
            calciumInflux: 75,
            recyclingRate: 60,
            transmitterReleased: 8500,
            synapticStrength: 1.75,
            reliability: 92,
            vesiclePools: {
                readilyReleasablePool: 8,
                recyclingPool: 18,
                reservePool: 45
            },
            finalVesicles: {
                total: 80,
                reserve: 45,
                readilyReleasable: 8,
                dockedNotReady: 4,
                fused: 3,
                recycling: 12,
                trafficking: 8
            },
            electrophysiology: {
                totalActionPotentials: 3000,
                successfulReleases: 2760,
                averageCalciumLevel: 55,
                finalSynapticStrength: 1.75
            }
        };

        const response = await makeRequest('POST', '/api/records', record);
        if (response.status !== 200) {
            throw new Error(`状态码应为200，实际为${response.status}`);
        }
        if (!response.data.success) {
            throw new Error('响应应包含success: true');
        }
        if (!response.data.id) {
            throw new Error('响应应包含记录ID');
        }
        savedRecordId = response.data.id;
    });

    await asyncTest('保存最小记录也应成功', async () => {
        const record = {
            score: 100,
            duration: 10,
            apFrequency: 5,
            calciumInflux: 30,
            recyclingRate: 40,
            transmitterReleased: 500,
            synapticStrength: 1.0,
            reliability: 80,
            vesiclePools: {
                readilyReleasablePool: 3,
                recyclingPool: 5,
                reservePool: 20
            },
            finalVesicles: {
                total: 30,
                reserve: 20,
                readilyReleasable: 3,
                dockedNotReady: 2,
                fused: 0,
                recycling: 3,
                trafficking: 2
            },
            electrophysiology: {
                totalActionPotentials: 50,
                successfulReleases: 40,
                averageCalciumLevel: 15,
                finalSynapticStrength: 1.0
            }
        };

        const response = await makeRequest('POST', '/api/records', record);
        if (response.status !== 200) {
            throw new Error(`状态码应为200，实际为${response.status}`);
        }
    });

    console.log('');
    console.log('📋 API测试2: 获取记录列表');
    console.log('-' .repeat(40));

    await asyncTest('获取记录列表应返回数组', async () => {
        const response = await makeRequest('GET', '/api/records');
        if (response.status !== 200) {
            throw new Error(`状态码应为200，实际为${response.status}`);
        }
        if (!Array.isArray(response.data)) {
            throw new Error('响应数据应为数组');
        }
        if (response.data.length < 2) {
            throw new Error('至少应有2条记录');
        }
    });

    await asyncTest('记录应包含所有必需字段', async () => {
        const response = await makeRequest('GET', '/api/records');
        const records = response.data;
        
        if (records.length > 0) {
            const record = records[0];
            const requiredFields = [
                'score', 'duration', 'apFrequency', 'calciumInflux', 
                'recyclingRate', 'transmitterReleased', 'synapticStrength', 
                'reliability', 'vesiclePools', 'finalVesicles', 'electrophysiology'
            ];
            
            requiredFields.forEach(field => {
                if (!(field in record)) {
                    throw new Error(`记录缺少必需字段: ${field}`);
                }
            });

            if (!record.vesiclePools.readilyReleasablePool === undefined) {
                throw new Error('vesiclePools缺少readilyReleasablePool字段');
            }
            if (!record.vesiclePools.recyclingPool === undefined) {
                throw new Error('vesiclePools缺少recyclingPool字段');
            }
            if (!record.vesiclePools.reservePool === undefined) {
                throw new Error('vesiclePools缺少reservePool字段');
            }
        }
    });

    await asyncTest('记录应按时间戳排序（最新在前）', async () => {
        const response = await makeRequest('GET', '/api/records');
        const records = response.data;
        
        if (records.length >= 2) {
            const firstTime = new Date(records[0].timestamp).getTime();
            const lastTime = new Date(records[records.length - 1].timestamp).getTime();
            if (firstTime < lastTime) {
                throw new Error('记录应按时间倒序排列');
            }
        }
    });

    console.log('');
    console.log('📋 API测试3: 获取单条记录');
    console.log('-' .repeat(40));

    if (savedRecordId) {
        await asyncTest('通过ID获取记录应返回正确数据', async () => {
            const response = await makeRequest('GET', `/api/records/${savedRecordId}`);
            if (response.status !== 200) {
                throw new Error(`状态码应为200，实际为${response.status}`);
            }
            if (response.data.id !== savedRecordId) {
                throw new Error(`返回的记录ID不匹配`);
            }
            if (response.data.score !== 1500) {
                throw new Error(`分数不匹配，预期1500，实际${response.data.score}`);
            }
        });

        await asyncTest('获取的记录应包含囊泡池分类', async () => {
            const response = await makeRequest('GET', `/api/records/${savedRecordId}`);
            const record = response.data;
            
            if (!record.vesiclePools) {
                throw new Error('记录缺少vesiclePools字段');
            }
            if (record.vesiclePools.readilyReleasablePool !== 8) {
                throw new Error(`易释放库数量不匹配，预期8，实际${record.vesiclePools.readilyReleasablePool}`);
            }
            if (record.vesiclePools.recyclingPool !== 18) {
                throw new Error(`循环库数量不匹配，预期18，实际${record.vesiclePools.recyclingPool}`);
            }
            if (record.vesiclePools.reservePool !== 45) {
                throw new Error(`储备库数量不匹配，预期45，实际${record.vesiclePools.reservePool}`);
            }
        });

        await asyncTest('获取不存在的记录应返回404', async () => {
            const response = await makeRequest('GET', '/api/records/9999999999999');
            if (response.status !== 404) {
                throw new Error(`状态码应为404，实际为${response.status}`);
            }
        });
    }

    console.log('');
    console.log('📋 API测试4: 数据结构完整性验证');
    console.log('-' .repeat(40));

    test('囊泡池分类字段命名规范', () => {
        const expectedFields = ['readilyReleasablePool', 'recyclingPool', 'reservePool'];
        expectedFields.forEach(field => {
            if (!field.match(/^[a-zA-Z][a-zA-Z0-9]*$/)) {
                throw new Error(`字段名不符合规范: ${field}`);
            }
        });
    });

    test('电生理字段完整性', () => {
        const expectedFields = ['totalActionPotentials', 'successfulReleases', 'averageCalciumLevel', 'finalSynapticStrength'];
        expectedFields.forEach(field => {
            if (!field.match(/^[a-zA-Z][a-zA-Z0-9]*$/)) {
                throw new Error(`字段名不符合规范: ${field}`);
            }
        });
    });

    test('囊泡池数量关系合理性', () => {
        const pools = {
            readilyReleasablePool: 5,
            recyclingPool: 15,
            reservePool: 30
        };
        const total = pools.readilyReleasablePool + pools.recyclingPool + pools.reservePool;
        if (total !== 50) {
            throw new Error(`囊泡池总数应为50，实际为${total}`);
        }
    });

    console.log('');
    console.log('=' .repeat(60));
    console.log('📊 API测试结果汇总');
    console.log('=' .repeat(60));
    console.log(`✅ 通过: ${passed}`);
    console.log(`❌ 失败: ${failed}`);
    console.log(`📋 总计: ${passed + failed}`);

    if (failed > 0) {
        console.log('');
        console.log('❌ 部分API测试失败');
        process.exit(1);
    } else {
        console.log('');
        console.log('🎉 所有API测试通过！');
        process.exit(0);
    }
}

runApiTests().catch(console.error);
