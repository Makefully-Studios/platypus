import type { ComponentContribution } from '../entity-of';

/**
 * Contribution for EntityController.
 * props/methods mirror publicProperties/publicMethods; events are static listeners/fires from the component definition.
 */
export interface EntityControllerContribution extends ComponentContribution {
    props: {
    paused?: unknown;
    };
    methods: {
        // none
    };
    events: {
    "pause-controls": unknown;
    "pointerdown": unknown;
    "pressmove": unknown;
    "pressup": unknown;
    "unpause-controls": unknown;
    };
    componentProps: {
    controlMap?: unknown;
    joystick?: unknown;
    stateMaps?: unknown;
    virtualStickControl?: unknown;
    };
}

export type EntityControllerProps = EntityControllerContribution['props'];
export type EntityControllerEvents = EntityControllerContribution['events'];
