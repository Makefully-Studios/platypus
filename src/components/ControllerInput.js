/**
 * Maps pointer presses on this entity to Engagefully VirtualDevice Button presses
 * (consumed by HandlerInput ActionMap). Requires Interactive (or similar) on the same entity.
 *
 * @memberof platypus.components
 * @class ControllerInput
 * @uses platypus.Component
 */
/* global platypus */
import createComponentClass from '../factory.js';

export default createComponentClass(/** @lends platypus.components.ControllerInput.prototype */{
    id: 'ControllerInput',

    properties: {
        /**
         * Physical Button control id passed to VirtualDevice (must appear in HandlerInput.actionMap).
         * Defaults to the entity's `type` when unset.
         *
         * @property code
         * @type String
         * @default null
         */
        code: null,

        /**
         * Input device style. Only `button` is supported.
         *
         * @property controllerType
         * @type String
         * @default button
         */
        controllerType: 'button'
    },

    initialize () {
        const
            {code, controllerType, owner: entity} = this,
            control = () => code ?? entity.type,
            onDown = () => {
                const virtual = platypus.game?.input?.virtualDevice;
                if (virtual) {
                    virtual.press(control());
                } else {
                    console.warn('[platypus 5 input] ControllerInput pressed but platypus.game.input.virtualDevice is missing. Add HandlerInput to a layer.');
                }
            },
            onUp = () => {
                platypus.game?.input?.virtualDevice?.release(control());
            };

        switch (controllerType) {
            default: {
                const
                    down = this.addEventListener('pointerdown', onDown),
                    up = this.addEventListener('pointerup', onUp),
                    upOutside = this.addEventListener('pointerupoutside', onUp),
                    cancel = this.addEventListener('pointercancel', onUp);

                this.unattachControls = () => {
                    this.removeEventListener('pointerdown', down);
                    this.removeEventListener('pointerup', up);
                    this.removeEventListener('pointerupoutside', upOutside);
                    this.removeEventListener('pointercancel', cancel);
                    onUp();
                };
            }
        }
    },

    methods: {
        destroy () {
            this.unattachControls?.();
        }
    }
});
