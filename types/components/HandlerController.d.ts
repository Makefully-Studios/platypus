import type { ComponentContribution } from '../entity-of';

/**
 * Contribution for HandlerController.
 * props/methods mirror publicProperties/publicMethods; events are static listeners/fires from the component definition.
 */
export interface HandlerControllerContribution extends ComponentContribution {
    props: {
        // none
    };
    methods: {
        // none
    };
    events: {
        // none
    };
    componentProps: {
        // none
    };
}

export type HandlerControllerProps = HandlerControllerContribution['props'];
export type HandlerControllerEvents = HandlerControllerContribution['events'];
