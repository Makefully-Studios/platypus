import {describe, expect, it, vi, beforeEach} from 'vitest';
import {
    clearInputMigrationWarnings,
    looksLikePhysicalControl,
    warnLegacyInputEvent,
    warnPhysicalControlMap
} from '../../../src/utils/inputMigration.js';

beforeEach(() => {
    clearInputMigrationWarnings();
});

describe('inputMigration', () => {
    it('detects physical control names', () => {
        expect(looksLikePhysicalControl('KeyA')).toBe(true);
        expect(looksLikePhysicalControl('AButton')).toBe(true);
        expect(looksLikePhysicalControl('Space')).toBe(true);
        expect(looksLikePhysicalControl('jump')).toBe(false);
        expect(looksLikePhysicalControl('hero-move')).toBe(false);
    });

    it('warns once for physical controlMap keys', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        warnPhysicalControlMap({KeyW: 'up', jump: 'hero-jump'});
        warnPhysicalControlMap({KeyW: 'up'});

        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0][0]).toMatch(/KeyW/);
        warn.mockRestore();
    });

    it('warns for legacy :triggered and :down phases', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

        warnLegacyInputEvent('jump:triggered');
        warnLegacyInputEvent('KeyA:down');
        warnLegacyInputEvent('jump:pressed');

        expect(warn).toHaveBeenCalledTimes(2);
        warn.mockRestore();
    });
});
