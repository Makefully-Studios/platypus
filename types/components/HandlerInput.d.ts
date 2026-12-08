import type { ComponentContribution } from '../entity-of';

/**
 * Contribution for HandlerInput.
 * props/methods mirror publicProperties/publicMethods; events are static listeners/fires from the component definition.
 */
export interface HandlerInputContribution extends ComponentContribution {
    props: {
    inputPrecedence?: unknown;
    };
    methods: {
        // none
    };
    events: {
    "blur-control": unknown;
    };
    componentProps: {
    actionMap?: unknown;
    preventDefault?: unknown;
    useHandleLogic?: unknown;
    virtualStickControl?: unknown;
    };
}

export type HandlerInputProps = HandlerInputContribution['props'];
export type HandlerInputEvents = HandlerInputContribution['events'];
