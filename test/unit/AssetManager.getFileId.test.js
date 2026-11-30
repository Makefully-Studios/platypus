import {beforeEach, describe, expect, it, vi} from 'vitest';
import AssetManager from '../../src/AssetManager.js';

vi.mock('pixi.js', () => ({
    Assets: {
        resolver: {hasKey: () => false},
        get: () => null,
        setPreferences: () => {}
    }
}));

vi.mock('@pixi/sound', () => ({
    sound: {
        exists: () => false,
        remove: () => {}
    }
}));

vi.mock('../../src/PIXIAnimation.js', () => ({
    default: {invalidateTextureSources: () => {}}
}));

vi.mock('../../src/utils/audioTags.js', () => ({
    clearAudioTags: () => {}
}));

vi.mock('../../src/utils/loadSoundAsset.js', () => ({
    isAudioSrc: () => false,
    loadSoundAsset: async () => null
}));

describe('AssetManager.getFileId', () => {
    let manager;

    beforeEach(() => {
        globalThis.platypus = {
            debug: {warn: vi.fn(), log: vi.fn()}
        };
        manager = new AssetManager();
    });

    it('extracts an alias from a path string', () => {
        expect(manager.getFileId('audio/ambiance-0.mp3')).toBe('ambiance-0');
    });

    it('accepts clip objects and arrays', () => {
        expect(manager.getFileId({sound: 'ambiance-0.ogg'})).toBe('ambiance-0');
        expect(manager.getFileId([{soundId: 'hit'}])).toBe('hit');
        expect(manager.getFileId(['clip-a.mp3'])).toBe('clip-a');
    });
});
