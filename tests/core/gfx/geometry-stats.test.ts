import { CommandBuffer } from '../../../cocos/gfx/base/command-buffer';
import { EmptyCommandBuffer } from '../../../cocos/gfx/empty/empty-command-buffer';
import { director } from '../../../cocos/game';

class StatsCommandBuffer extends EmptyCommandBuffer {
    public accumulateGeometryStats (vertexCount: number, indexCount: number, instanceCount: number): void {
        this._accumulateGeometryStats(vertexCount, indexCount, instanceCount);
    }

    public resetGeometryStats (): void {
        this._numVerts = 0;
        this._numIndices = 0;
    }
}

describe('GFX geometry stats', () => {
    let cmdBuff: StatsCommandBuffer;

    beforeEach(() => {
        cmdBuff = new StatsCommandBuffer();
        cmdBuff.resetGeometryStats();
    });

    test('device exposes vertex and index counters', () => {
        const device = director.root!.device;
        expect(typeof device.numVerts).toBe('number');
        expect(typeof device.numIndices).toBe('number');
        expect(device.numVerts).toBeGreaterThanOrEqual(0);
        expect(device.numIndices).toBeGreaterThanOrEqual(0);
    });

    test('indexed draw records indices and vertices when vertexCount is available', () => {
        cmdBuff.accumulateGeometryStats(4, 6, 0);
        expect(cmdBuff.numVerts).toBe(4);
        expect(cmdBuff.numIndices).toBe(6);
    });

    test('indexed draw with vertexCount 0 still records indices', () => {
        cmdBuff.accumulateGeometryStats(0, 6, 1);
        expect(cmdBuff.numVerts).toBe(0);
        expect(cmdBuff.numIndices).toBe(6);
    });

    test('non-indexed draw uses vertexCount for both vertices and indices', () => {
        cmdBuff.accumulateGeometryStats(3, 0, 0);
        expect(cmdBuff.numVerts).toBe(3);
        expect(cmdBuff.numIndices).toBe(3);
    });

    test('instanceCount multiplies submitted geometry', () => {
        cmdBuff.accumulateGeometryStats(4, 6, 3);
        expect(cmdBuff.numVerts).toBe(12);
        expect(cmdBuff.numIndices).toBe(18);
    });

    test('multiple draws accumulate in one command buffer', () => {
        cmdBuff.accumulateGeometryStats(4, 6, 1);
        cmdBuff.accumulateGeometryStats(8, 12, 1);
        cmdBuff.accumulateGeometryStats(0, 36, 1);
        expect(cmdBuff.numVerts).toBe(12);
        expect(cmdBuff.numIndices).toBe(54);
    });

    test('reset clears recorded vertex and index counts', () => {
        cmdBuff.accumulateGeometryStats(4, 6, 1);
        cmdBuff.resetGeometryStats();
        expect(cmdBuff.numVerts).toBe(0);
        expect(cmdBuff.numIndices).toBe(0);
    });

    test('CommandBuffer getters start at zero', () => {
        const fresh = new StatsCommandBuffer() as CommandBuffer;
        expect(fresh.numVerts).toBe(0);
        expect(fresh.numIndices).toBe(0);
        expect(fresh.numDrawCalls).toBe(0);
        expect(fresh.numTris).toBe(0);
    });
});
