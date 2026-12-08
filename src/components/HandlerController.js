/**
 * Removed in Platypus 5. Use {@link platypus.components.HandlerInput}.
 *
 * @memberof platypus.components
 * @class HandlerController
 * @deprecated
 */
import createComponentClass from '../factory.js';

export default createComponentClass({
    id: 'HandlerController',

    initialize () {
        throw new Error(
            'HandlerController was renamed to HandlerInput in Platypus 5. ' +
            'Replace "type": "HandlerController" with "type": "HandlerInput" and move physical ' +
            'key/gamepad bindings into HandlerInput.actionMap. EntityController.controlMap should ' +
            'use logical action names. See the Platypus 5 migration guide.'
        );
    }
});
