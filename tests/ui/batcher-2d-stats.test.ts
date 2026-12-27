import { Canvas, Sprite, SpriteFrame, UITransform } from '../../cocos/2d';
import { Texture2D } from '../../cocos/asset/assets';
import { Camera, director, game, Scene, Size } from '../../exports/base';
import { Node } from '../../cocos/scene-graph/node';
import { Batcher2D } from '../../cocos/2d/renderer/batcher-2d';
import { profiler } from '../../cocos/profiler/profiler';

function ensureBatcher (): Batcher2D {
    // @ts-expect-error
    director.root!._batcher = new Batcher2D(director.root!);
    return director.root!.batcher2D;
}

function createSpriteScene (spriteCount: number): { scene: Scene; sprites: Sprite[] } {
    const scene = new Scene('batcher-2d-stats');
    director.runSceneImmediate(scene);

    const canvasNode = new Node('Canvas');
    scene.addChild(canvasNode);
    const canvas = canvasNode.addComponent(Canvas) as Canvas;
    const canvasTransform = canvasNode.addComponent(UITransform) as UITransform;
    canvasTransform.contentSize = new Size(600, 600);

    const uiCamera = new Node('UICamera');
    const camera = uiCamera.addComponent(Camera) as Camera;
    uiCamera.parent = canvasNode;
    canvas.cameraComponent = camera;

    const spriteFrame = new SpriteFrame();
    const texture = new Texture2D();
    texture.reset({ width: 4, height: 4 });
    spriteFrame.texture = texture;

    const sprites: Sprite[] = [];
    for (let i = 0; i < spriteCount; i++) {
        const node = new Node(`sprite${i}`);
        const transform = node.addComponent(UITransform) as UITransform;
        transform.contentSize = new Size(40, 40);
        const sprite = node.addComponent(Sprite) as Sprite;
        sprite.spriteFrame = spriteFrame;
        sprite.type = Sprite.Type.SIMPLE;
        node.parent = canvasNode;
        sprites.push(sprite);
    }

    return { scene, sprites };
}

describe('Batcher2D stats', () => {
    beforeEach(() => {
        profiler.hideStats();
        ensureBatcher();
    });

    afterEach(() => {
        profiler.hideStats();
    });

    test('stats start at zero and expose the inspection fields', () => {
        const stats = director.root!.batcher2D.stats;
        expect(stats).toEqual({
            batches: 0,
            quads: 0,
            vertices: 0,
            indices: 0,
            memoryUsed: 0,
            savedDraws: 0,
        });
    });

    test('one simple sprite records one quad', () => {
        createSpriteScene(1);
        game.step();

        const stats = director.root!.batcher2D.stats;
        expect(stats.quads).toBe(1);
        expect(stats.vertices).toBe(4);
        expect(stats.indices).toBe(6);
        expect(stats.batches).toBeGreaterThanOrEqual(1);
        expect(stats.memoryUsed).toBe(4 * 36 + 6 * 2);
        expect(stats.savedDraws).toBe(Math.max(stats.quads - stats.batches, 0));
    });

    test('sprite batch input assembler records submitted vertex count', () => {
        createSpriteScene(1);
        const batcher = director.root!.batcher2D;
        batcher.update();

        expect(batcher.batches.length).toBeGreaterThanOrEqual(1);
        const spriteBatch = batcher.batches.array.find((batch, index) => index < batcher.batches.length && batch.inputAssembler && batch.inputAssembler.indexCount === 6);
        expect(spriteBatch).toBeTruthy();
        expect(spriteBatch!.inputAssembler!.vertexCount).toBe(4);
        expect(spriteBatch!.inputAssembler!.indexCount).toBe(6);
        batcher.reset();
    });

    test('same-texture sprites batch and increase saved draws', () => {
        createSpriteScene(1);
        game.step();
        const one = { ...director.root!.batcher2D.stats };

        createSpriteScene(9);
        game.step();
        const nine = director.root!.batcher2D.stats;

        expect(nine.quads).toBe(one.quads + 8);
        expect(nine.vertices).toBe(one.vertices + 32);
        expect(nine.indices).toBe(one.indices + 48);
        expect(nine.batches).toBe(one.batches);
        expect(nine.savedDraws).toBe(Math.max(nine.quads - nine.batches, 0));
        expect(nine.savedDraws).toBeGreaterThan(one.savedDraws);
    });

    test('stats reset every frame instead of accumulating', () => {
        createSpriteScene(2);
        game.step();
        const first = { ...director.root!.batcher2D.stats };

        game.step();
        const second = director.root!.batcher2D.stats;

        expect(second.quads).toBe(first.quads);
        expect(second.vertices).toBe(first.vertices);
        expect(second.indices).toBe(first.indices);
        expect(second.batches).toBe(first.batches);
        expect(second.memoryUsed).toBe(first.memoryUsed);
    });

    test('stats stay readable while profiler HUD is hidden', () => {
        createSpriteScene(1);
        profiler.hideStats();
        game.step();

        expect(profiler.stats).toBeNull();
        expect(director.root!.device.numDrawCalls).toBeGreaterThanOrEqual(0);
        expect(director.root!.device.numIndices).toBeGreaterThanOrEqual(0);
        expect(director.root!.batcher2D.stats.quads).toBe(1);
        expect(director.root!.batcher2D.stats.vertices).toBe(4);
        expect(director.root!.batcher2D.stats.indices).toBe(6);
    });
});
