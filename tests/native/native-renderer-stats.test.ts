import fs from 'fs';
import path from 'path';

const engineRoot = path.join(__dirname, '../..');

function readEngineFile (relativePath: string): string {
    return fs.readFileSync(path.join(engineRoot, relativePath), 'utf8');
}

describe('Native renderer stats', () => {
    test('GFX base exposes vertex and index counters', () => {
        const deviceHeader = readEngineFile('native/cocos/renderer/gfx-base/GFXDevice.h');
        const commandBufferHeader = readEngineFile('native/cocos/renderer/gfx-base/GFXCommandBuffer.h');

        expect(deviceHeader).toContain('getNumVerts()');
        expect(deviceHeader).toContain('getNumIndices()');
        expect(commandBufferHeader).toContain('getNumVerts()');
        expect(commandBufferHeader).toContain('getNumIndices()');
        expect(commandBufferHeader).toContain('accumulateGeometryStats');
        expect(commandBufferHeader).toContain('resetGeometryStats');
    });

    test('native backends accumulate geometry stats on draw and present', () => {
        const backendFiles = [
            'native/cocos/renderer/gfx-gles2/GLES2CommandBuffer.cpp',
            'native/cocos/renderer/gfx-gles2/GLES2PrimaryCommandBuffer.cpp',
            'native/cocos/renderer/gfx-gles3/GLES3CommandBuffer.cpp',
            'native/cocos/renderer/gfx-gles3/GLES3PrimaryCommandBuffer.cpp',
            'native/cocos/renderer/gfx-vulkan/VKCommandBuffer.cpp',
            'native/cocos/renderer/gfx-metal/MTLCommandBuffer.mm',
            'native/cocos/renderer/gfx-wgpu/WGPUCommandBuffer.cpp',
        ];

        for (const file of backendFiles) {
            const source = readEngineFile(file);
            expect(source).toContain('accumulateGeometryStats');
            expect(source).toContain('resetGeometryStats');
        }

        expect(readEngineFile('native/cocos/renderer/gfx-gles2/GLES2Device.cpp')).toContain('_numVerts = queue->_numVerts');
        expect(readEngineFile('native/cocos/renderer/gfx-gles3/GLES3Device.cpp')).toContain('_numVerts = queue->_numVerts');
        expect(readEngineFile('native/cocos/renderer/gfx-vulkan/VKDevice.cpp')).toContain('_numVerts = queue->_numVerts');
        expect(readEngineFile('native/cocos/renderer/gfx-metal/MTLDevice.mm')).toContain('_numVerts = queue->gpuQueueObj()->numVerts');
        expect(readEngineFile('native/cocos/renderer/gfx-wgpu/WGPUDevice.cpp')).toContain('_numVerts = queue->getNumVerts()');
    });

    test('JSB and agent layers forward native vertex and index counters', () => {
        expect(readEngineFile('native/cocos/renderer/gfx-agent/DeviceAgent.h')).toContain('getNumVerts()');
        expect(readEngineFile('native/cocos/renderer/gfx-agent/CommandBufferAgent.h')).toContain('getNumIndices()');
        expect(readEngineFile('native/cocos/renderer/gfx-validator/DeviceValidator.h')).toContain('getNumVerts()');
        expect(readEngineFile('native/cocos/renderer/gfx-validator/CommandBufferValidator.h')).toContain('getNumIndices()');
        expect(readEngineFile('native/cocos/renderer/gfx-wgpu/WGPUExports.h')).toContain('.property("numVerts"');
        expect(readEngineFile('native/cocos/renderer/gfx-base/GFXDevice.h')).toContain('virtual uint32_t getNumVerts()');
        expect(readEngineFile('native/cocos/renderer/gfx-base/GFXCommandBuffer.h')).toContain('virtual uint32_t getNumIndices()');
    });

    test('native Batcher2d records 2D stats and JS reads them on JSB', () => {
        const batcherHeader = readEngineFile('native/cocos/2d/renderer/Batcher2d.h');
        const batcherSource = readEngineFile('native/cocos/2d/renderer/Batcher2d.cpp');
        const batcherJs = readEngineFile('cocos/2d/renderer/batcher-2d.ts');

        expect(batcherHeader).toContain('getStatsBatches()');
        expect(batcherHeader).toContain('getStatsQuads()');
        expect(batcherHeader).toContain('getStatsVertices()');
        expect(batcherSource).toContain('resetStats()');
        expect(batcherSource).toContain('accumulateDrawInfoStats');
        expect(batcherSource).toContain('_statsSavedDraws');
        expect(batcherJs).toContain('nativeObj.getStatsBatches');
        expect(readEngineFile('cocos/2d/renderer/native-2d.ts')).toContain('getStatsBatches(): number');
        expect(readEngineFile('native/cocos/profiler/Profiler.cpp')).toContain('getNumVerts()');
        expect(readEngineFile('native/cocos/profiler/Profiler.cpp')).toContain('getNumIndices()');
    });
});
