import fs from 'fs';
import path from 'path';
import { director, game } from '../../exports/base';
import { profiler } from '../../cocos/profiler/profiler';
import { Batcher2D } from '../../cocos/2d/renderer/batcher-2d';

function mockCanvas2D (): void {
    HTMLCanvasElement.prototype.getContext = function getContext (this: HTMLCanvasElement, type: string) {
        if (type !== '2d') {
            return null;
        }
        return {
            canvas: this,
            font: '',
            textBaseline: 'top',
            textAlign: 'left',
            fillStyle: '',
            fillText: () => undefined,
            fillRect: () => undefined,
            measureText: (text: string) => ({ width: Math.max(text.length, 1) * 10 }),
        } as unknown as CanvasRenderingContext2D;
    } as typeof HTMLCanvasElement.prototype.getContext;
}

const profilerEffectPath = path.join(__dirname, '../../editor/assets/effects/util/profiler.effect');
const profilerSourcePath = path.join(__dirname, '../../cocos/profiler/profiler.ts');

function readProfilerStatKeys (): string[] {
    const source = fs.readFileSync(profilerSourcePath, 'utf8');
    const match = source.match(/const _profileInfo = \{([\s\S]*?)\n\};/);
    expect(match).not.toBeNull();
    const keys: string[] = [];
    const keyRegex = /^\s{4}(\w+):/gm;
    let keyMatch: RegExpExecArray | null = keyRegex.exec(match![1]);
    while (keyMatch) {
        keys.push(keyMatch[1]);
        keyMatch = keyRegex.exec(match![1]);
    }
    return keys;
}

describe('Profiler renderer stats', () => {
    beforeEach(() => {
        mockCanvas2D();
        profiler.hideStats();
        // @ts-expect-error
        director.root!._batcher = new Batcher2D(director.root!);
    });

    afterEach(() => {
        profiler.hideStats();
    });

    test('HUD shader row capacity matches profiler stat rows', () => {
        const effect = fs.readFileSync(profilerEffectPath, 'utf8');
        const rowsMatch = effect.match(/#pragma define ROWS\s+(\d+)/);
        const colsMatch = effect.match(/#pragma define COLS\s+(\d+)/);
        expect(rowsMatch).not.toBeNull();
        expect(colsMatch).not.toBeNull();

        const rows = Number(rowsMatch![1]);
        const cols = Number(colsMatch![1]);
        const keys = readProfilerStatKeys();

        expect(keys).toEqual([
            'fps',
            'draws',
            'frame',
            'instances',
            'tricount',
            'vertcount',
            'indexcount',
            'saveddraw',
            'quadcount',
            'logic',
            'physics',
            'render',
            'present',
            'textureMemory',
            'bufferMemory',
        ]);
        expect(rows).toBe(keys.length);
        expect(cols * rows / 4).toBe(30);

        const profilerSource = fs.readFileSync(profilerSourcePath, 'utf8');
        expect(profilerSource).toContain('(profilerStats.vertcount.counter as PerfCounter).value = device.numVerts');
        expect(profilerSource).toContain('savedByBatching');
        expect(profilerSource).toContain('batcher2D.stats.savedDraws');
    });

    test('profiler.stats is null while HUD is hidden, runtime APIs stay readable', () => {
        profiler.hideStats();
        game.step();

        expect(profiler.isShowingStats()).toBe(false);
        expect(profiler.stats).toBeNull();
        expect(typeof director.root!.device.numVerts).toBe('number');
        expect(typeof director.root!.device.numIndices).toBe('number');
        expect(typeof director.root!.device.numTris).toBe('number');
        expect(typeof director.root!.device.numDrawCalls).toBe('number');
        expect(director.root!.batcher2D.stats).toEqual(expect.objectContaining({
            batches: expect.any(Number),
            quads: expect.any(Number),
            vertices: expect.any(Number),
            indices: expect.any(Number),
            memoryUsed: expect.any(Number),
            savedDraws: expect.any(Number),
        }));
    });

    test('showStats exposes vertex, index, saved draw and quad counters', () => {
        profiler.showStats();
        expect(profiler.isShowingStats()).toBe(true);
        expect(profiler.stats).not.toBeNull();
        expect(profiler.stats).toEqual(expect.objectContaining({
            vertcount: expect.anything(),
            indexcount: expect.anything(),
            saveddraw: expect.anything(),
            quadcount: expect.anything(),
        }));

        profiler.hideStats();
        expect(profiler.isShowingStats()).toBe(false);
        expect(profiler.stats).toBeNull();
    });
});
