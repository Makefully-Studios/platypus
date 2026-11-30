import {describe, expect, it} from 'vitest';
import {cloneDefinition} from '../../../src/utils/clone.js';

describe('cloneDefinition', () => {
    it('deep-clones plain objects and arrays', () => {
        const source = {a: 1, nested: {b: [2, 3]}};
        const copy = cloneDefinition(source);

        expect(copy).toEqual(source);
        expect(copy).not.toBe(source);
        expect(copy.nested).not.toBe(source.nested);
        expect(copy.nested.b).not.toBe(source.nested.b);
    });

    it('passes functions and class references through', () => {
        class Demo {}
        const fn = () => 1;
        const source = {type: Demo, handler: fn, value: 3};
        const copy = cloneDefinition(source);

        expect(copy.type).toBe(Demo);
        expect(copy.handler).toBe(fn);
        expect(copy.value).toBe(3);
        expect(copy).not.toBe(source);
    });
});
