import type { ComponentContribution } from '../entity-of';

/**
 * Contribution for LogicGravity.
 * props/methods mirror publicProperties/publicMethods; events are static listeners/fires from the component definition.
 */
export interface LogicGravityContribution extends ComponentContribution {
    props: {
        // none
    };
    methods: {
        // none
    };
    events: {
    "fall": unknown;
    "glide": unknown;
    "gravitate": unknown;
    "handle-logic": unknown;
    "hit-solid": unknown;
    "hover": unknown;
    };
    componentProps: {
    gravity?: unknown;
    maxVelocity?: unknown;
    maxVelocityX?: unknown;
    maxVelocityY?: unknown;
    xGravity?: unknown;
    yGravity?: unknown;
    };
}

export type LogicGravityProps = LogicGravityContribution['props'];
export type LogicGravityEvents = LogicGravityContribution['events'];
