import {beforeEach, describe, expect, it, vi} from 'vitest';
import {createComponentOwner, installPlatypusGlobal} from '../helpers/componentOwner.js';
import ComponentSwitcher from '../../../src/components/ComponentSwitcher.js';
import createComponentClass from '../../../src/factory.js';

const Dummy = createComponentClass({
    id: 'DummySwitch',
    initialize () {},
    methods: {
        destroy () {}
    }
});

Dummy.getAssetList = () => ['dummy-asset'];

describe('ComponentSwitcher', () => {
    beforeEach(() => {
        installPlatypusGlobal({
            components: {
                DummySwitch: Dummy
            }
        });
    });

    it('getAssetList reads componentMap without throwing', () => {
        const assets = ComponentSwitcher.getAssetList({
            componentMap: {
                'found-item': {
                    add: [{type: 'DummySwitch'}]
                }
            }
        });

        expect(assets).toContain('dummy-asset');
    });

    it('switches using the event name, not the payload', () => {
        const owner = createComponentOwner();
        const component = new ComponentSwitcher(owner, {
            componentMap: {
                'found-item': {
                    add: [{type: 'DummySwitch'}]
                }
            }
        });

        owner.triggerEvent('found-item', {ignored: true});
        owner.triggerEvent('prepare-logic');

        expect(owner.components.some((entry) => entry.type === 'DummySwitch')).toBe(true);
        component.destroy();
    });
});
