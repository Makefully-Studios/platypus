import type { ComponentContribution } from '../entity-of';

/**
 * Contribution for LogicJump.
 * props/methods mirror publicProperties/publicMethods; events are static listeners/fires from the component definition.
 */
export interface LogicJumpContribution extends ComponentContribution {
    props: {
        // none
    };
    methods: {
        // none
    };
    events: {
    "air-jump": unknown;
    "handle-logic": unknown;
    "hit-solid": unknown;
    "jump": unknown;
    };
    componentProps: {
    velocity?: unknown;
    velocityCapRatio?: unknown;
    velocityX?: unknown;
    velocityY?: unknown;
    };
}

export type LogicJumpProps = LogicJumpContribution['props'];
export type LogicJumpEvents = LogicJumpContribution['events'];
