import {describe, expect, it} from 'vitest';
import formatAudioPath from '../../../src/utils/formatAudioPath.js';

describe('formatAudioPath', () => {
    it('passes through non-strings', () => {
        expect(formatAudioPath(null)).toBeNull();
        expect(formatAudioPath({sound: 'x'})).toEqual({sound: 'x'});
    });

    it('keeps known extensions and URL-like paths', () => {
        expect(formatAudioPath('clip.ogg')).toBe('clip.ogg');
        expect(formatAudioPath('https://cdn.example/a.mp3')).toBe('https://cdn.example/a.mp3');
        expect(formatAudioPath('/assets/audio/bed')).toBe('/assets/audio/bed');
    });

    it('appends .mp3 for bare aliases', () => {
        expect(formatAudioPath('ambiance-0')).toBe('ambiance-0.mp3');
    });
});
