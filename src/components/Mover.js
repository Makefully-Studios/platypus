/* global platypus */
import {arrayCache, greenSplice} from '../utils/array.js';
import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

const
    tempVector = Vector.setUp(),
    updateMax   = function (delta, interim, goal, time) {
        if (delta && (interim !== goal)) {
            if (interim < goal) {
                return Math.min(interim + delta * time, goal);
            } else {
                return Math.max(interim - delta * time, goal);
            }
        }
        
        return interim;
    },
    clampNumber = function (v, d) {
        const
            mIn = this.maxMagnitudeInterim = updateMax(this.maxMagnitudeDelta, this.maxMagnitudeInterim, this.maxMagnitude, d);
        
        if (v.magnitude() > mIn) {
            v.normalize().multiply(mIn);
        }
    },
    clampObject = function (v, d) {
        const
            max = this.maxMagnitude,
            mD  = this.maxMagnitudeDelta,
            mIn = this.maxMagnitudeInterim;

        mIn.up    = updateMax(mD, mIn.up,    max.up,    d);
        mIn.right = updateMax(mD, mIn.right, max.right, d);
        mIn.down  = updateMax(mD, mIn.down,  max.down,  d);
        mIn.left  = updateMax(mD, mIn.left,  max.left,  d);
        
        if (v.x > 0) {
            if (v.x > mIn.right) {
                v.x = mIn.right;
            }
        } else if (v.x < 0) {
            if (v.x < -mIn.left) {
                v.x = -mIn.left;
            }
        }

        if (v.y > 0) {
            if (v.y > mIn.down) {
                v.y = mIn.down;
            }
        } else if (v.y < 0) {
            if (v.y < -mIn.up) {
                v.y = -mIn.up;
            }
        }
    };
    
export default createComponentClass(/** @lends platypus.components.Mover.prototype */{
    
    id: 'Mover',

    properties: {
        /**
         * Normalized vector describing which direction counts as "ground" for grounded / friction.
         *
         * @property ground
         * @type Array|Vector
         * @default Vector(0, 1)
         */
        ground: [0, 1]
    },
    
    publicProperties: {
        /**
         * Advanced: Motion channel definitions summed into velocity each tick.
         * Prefer writing `owner.velocity` / `owner.acceleration` or calling `impulse`.
         *
         * @property movers
         * @type Array
         * @default []
         */
        movers: [],
        
        /**
         * Velocity dampening when not grounded. 0 = none, 1 = full stop.
         * Keep 0 when intent components re-assert velocity each tick.
         *
         * @property drag
         * @type number
         * @default 0
         */
        drag: 0,
        
        /**
         * Velocity dampening when grounded. 0 = none, 1 = full stop.
         * Keep 0 when intent components re-assert velocity each tick.
         *
         * @property friction
         * @type number
         * @default 0
         */
        friction: 0,
        
        /**
         * Maximum velocity magnitude (number) or per-direction caps `{up,right,down,left}`.
         *
         * @property maxMagnitude
         * @type number|Object
         * @default Infinity
         */
        maxMagnitude: Infinity,
        
        /**
         * Rate of change when updating maxMagnitude.
         *
         * @property maxMagnitudeDelta
         * @type number
         * @default 0
         */
        maxMagnitudeDelta: 0,
        
        /**
         * Whether orientation changes should apply external velocities from pre-change momentum.
         *
         * @property reorientVelocities
         * @type Boolean
         * @default true
         */
        reorientVelocities: true
    },
    
    /**
     * Dynamic body integrator: intent components write velocity / acceleration / impulses
     * during `handle-logic`; Mover applies them on `handle-movement` and resolves `hit-solid`.
     * Kinematic movers (platforms, scripted paths) should set `x`/`y` directly and omit Mover.
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     * @listens platypus.Entity#component-added
     * @listens platypus.Entity#component-removed
     * @listens platypus.Entity#handle-movement
     * @listens platypus.Entity#handle-post-collision-logic
     * @listens platypus.Entity#hit-solid
     * @listens platypus.Entity#load
     * @listens platypus.Entity#pause-movement
     * @listens platypus.Entity#orientation-updated
     * @listens platypus.Entity#set-mover
     * @listens platypus.Entity#unpause-movement
     */
    initialize: function () {
        const
            max = this.maxMagnitude,
            state = this.state = this.owner.state;
        let maxMagnitude = Infinity;            
        
        Vector.assign(this.owner, 'position',  'x',  'y',  'z');
        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');
        Vector.assign(this.owner, 'acceleration', 'ax', 'ay', 'az');

        this.position = this.owner.position;
        this.velocity = this.owner.velocity;
        this.acceleration = this.owner.acceleration;
        
        this.pause = false;
        this.paused = false;
        
        // Copy movers so we're not re-using mover definitions
        this.moversCopy = this.movers;
        this.movers = arrayCache.setUp();

        this.velocityChanges = arrayCache.setUp();
        this.velocityDirections = arrayCache.setUp();

        this.ground = Vector.setUp(this.ground);
        this.grounded = false;
        
        state.set('grounded', false);
        
        Object.defineProperty(this.owner, "maxMagnitude", {
            get: function () {
                return maxMagnitude;
            },
            set: function (max) {
                if (typeof max === 'number') {
                    this.clamp = clampNumber;
                    maxMagnitude = max;
                    if (!this.maxMagnitudeDelta) {
                        this.maxMagnitudeInterim = max;
                    }
                } else {
                    this.clamp = clampObject;
                    if (typeof maxMagnitude === 'number') {
                        maxMagnitude = {
                            up: maxMagnitude,
                            right: maxMagnitude,
                            down: maxMagnitude,
                            left: maxMagnitude
                        };
                    }
                    if (typeof max.up === 'number') {
                        maxMagnitude.up = max.up;
                    }
                    if (typeof max.right === 'number') {
                        maxMagnitude.right = max.right;
                    }
                    if (typeof max.down === 'number') {
                        maxMagnitude.down = max.down;
                    }
                    if (typeof max.left === 'number') {
                        maxMagnitude.left = max.left;
                    }

                    if (typeof this.maxMagnitudeInterim === 'number') {
                        if (this.maxMagnitudeDelta) {
                            this.maxMagnitudeInterim = {
                                up: this.maxMagnitudeInterim,
                                right: this.maxMagnitudeInterim,
                                down: this.maxMagnitudeInterim,
                                left: this.maxMagnitudeInterim
                            };
                        } else {
                            this.maxMagnitudeInterim = {
                                up: maxMagnitude.up,
                                right: maxMagnitude.right,
                                down: maxMagnitude.down,
                                left: maxMagnitude.left
                            };
                        }
                    } else if (!this.maxMagnitudeDelta) {
                        this.maxMagnitudeInterim.up    = maxMagnitude.up;
                        this.maxMagnitudeInterim.right = maxMagnitude.right;
                        this.maxMagnitudeInterim.down  = maxMagnitude.down;
                        this.maxMagnitudeInterim.left  = maxMagnitude.left;
                    }
                }
            }.bind(this)
        });
        this.maxMagnitudeInterim = 0;
        this.maxMagnitude = max;
        this.clamp = typeof max === 'number' ? clampNumber : clampObject;
    },

    events: {
        "component-added": function (component) {
            if (component.type === 'Motion') {
                this.movers.push(component);
            }
        },
        
        "component-removed": function (component) {
            if (component.type === 'Motion') {
                let i = this.movers.indexOf(component);
                if (i >= 0) {
                    greenSplice(this.movers, i);
                }
            }
        },
        
        "load": function () {
            const
                movs = this.moversCopy;
            
            delete this.moversCopy;
            for (let i = 0; i < movs.length; i++) {
                this.addMover(movs[i]);
            }
        },
        
        "handle-movement": function ({delta}) {
            const
                {acceleration, movers, position, state, velocity} = this,
                vect = Vector.setUp();
            
            if (state.get('paused') || this.paused) {
                return;
            }

            // Intent: acceleration applied once per tick, then cleared.
            velocity.add(vect.setVector(acceleration).multiply(delta));
            acceleration.setXYZ(0, 0, 0);

            if (this.grounded) {
                velocity.multiply(1 - this.friction);
            } else {
                velocity.multiply(1 - this.drag);
            }

            this.clamp(velocity, delta);
            
            vect.setVector(velocity).multiply(delta);
            position.add(vect);
            vect.recycle();
            
            state.set('grounded', this.grounded);
            
            this.grounded = false;
        },
        
        /**
         * Stops velocity into solids and sets grounded when colliding with the ground.
         *
         * @event platypus.Entity#hit-solid
         * @param collisionInfo {Object}
         * @param collisionInfo.direction {platypus.Vector} The direction of collision from the entity's position.
         */
        "hit-solid": function ({direction, entity}) {
            const
                entityV = entity?.velocity,
                vc = this.velocityChanges,
                vd = this.velocityDirections;
            let add = true,
                i = vc.length,
                s = 0;
            
            if (direction.dot(this.ground) > 0) {
                this.grounded = true;
            }

            s = this.velocity.scalarProjection(direction);
            if (s > 0) {
                if (entityV) {
                    const
                        e = Math.max(entityV.scalarProjection(direction), 0);

                    if (e < s) {
                        s = e;
                    } else {
                        s = 0;
                    }
                } else {
                    s = 0;
                }
                
                while (i--) {
                    if ((s < vc[i]) && (vd[i].dot(direction) > 0)) {
                        vc[i] = s;
                        vd[i].setVector(direction);
                        add = false;
                        break;
                    }
                }
                
                if (add) {
                    vc.push(s);
                    vd.push(Vector.setUp(direction));
                }
            }
        },
        
        "handle-post-collision-logic": function () {
            const
                vc = this.velocityChanges,
                vd = this.velocityDirections,
                i = vc.length;
            
            if (!i) {
                return;
            }

            const
                ms = this.movers,
                v = tempVector,
                soc = ms.filter(({stopOnCollision}) => stopOnCollision);
            let n = i;

            while (n--) {
                const
                    direction = vd[n],
                    into = this.velocity.scalarProjection(direction);

                // Primary path: remove velocity into the solid from owner.velocity.
                if (into > vc[n]) {
                    v.setVector(direction).normalize().multiply(into - vc[n]);
                    this.velocity.subtract(v);
                }

                // Advanced Motion channels that stop on collision.
                let j = soc.length;
                const sdi = vc[n] / (j || 1);

                while (j--) {
                    const m = soc[j];

                    v.setVector(direction).normalize().multiply(sdi - m.velocity.scalarProjection(direction));
                    m.velocity.add(v);
                }
                direction.recycle();
            }
            
            vc.length = 0;
            vd.length = 0;
            arrayCache.recycle(soc);
        },
        
        /**
         * Update mover properties.
         *
         * @event platypus.Entity#set-mover
         * @param mover {Object}
         * @param [mover.maxMagnitude] {Number|Object} New maximums for magnitude.
         * @param [mover.magnitude] {Number} Delta for the change in maximums.
         */
        "set-mover": function (mover) {
            if (typeof mover.maxMagnitudeDelta === 'number') {
                this.maxMagnitudeDelta = mover.maxMagnitudeDelta;
            }
            
            if (mover.maxMagnitude) {
                this.maxMagnitude = mover.maxMagnitude;
            }
        },
        
        /**
         * Stops all movement on the Entity.
         *
         * @event platypus.Entity#pause-movement
         */
        "pause-movement": function () {
            this.paused = true;
        },
        
        /**
         * Unpauses all movement on the Entity.
         *
         * @event platypus.Entity#unpause-movement
         */
        "unpause-movement": function () {
            this.paused = false;
        },
        
        "orientation-updated": function (matrix) {
            if (!this.reorientVelocities && Array.isArray(matrix)) {
                this.velocity.multiply(matrix);
            }
        }
    },
    
    methods: {
        destroy: function () {
            const
                max = this.maxMagnitude;
            
            for (let i = this.movers.length - 1; i >= 0; i--) {
                this.removeMover(this.movers[i]);
            }
            arrayCache.recycle(this.movers);
            
            this.ground.recycle();
            arrayCache.recycle(this.velocityChanges);
            arrayCache.recycle(this.velocityDirections);
            
            delete this.owner.maxMagnitude; // remove property handlers
            this.owner.maxMagnitude = max;
            
            this.state = null;
        }
    },
    
    publicMethods: {
        /**
         * Add an instantaneous velocity change (knockback, jump, etc.).
         *
         * @method platypus.components.Mover#impulse
         * @param vector {platypus.Vector|Array|Object} Delta to add to velocity.
         */
        impulse: function (vector) {
            this.velocity.add(vector);
        },

        /**
         * Advanced: adds a Motion channel. Prefer `impulse` / writing velocity for new code.
         *
         * @method platypus.components.Mover#addMover
         * @param mover {Object} Motion definition properties.
         * @return motion {Motion}
         */
        addMover: function (mover) {
            return this.owner.addComponent(new platypus.components.Motion(this.owner, mover));
        },
        
        /**
         * Removes a Motion channel.
         *
         * @method platypus.components.Mover#removeMover
         * @param motion {Motion}
         */
        removeMover: function (m) {
            this.owner.removeComponent(m);
        }
    }
});
