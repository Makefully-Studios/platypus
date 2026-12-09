# Platypus 5 input migration

Platypus 5 moves device capture into **`@makefully/engagefully`**. Platypus relays **logical actions**.

## Quick mapping

| Platypus 4 | Platypus 5 |
|------------|------------|
| `HandlerController` | `HandlerInput` |
| Physical keys in `EntityController.controlMap` (`KeyA`, `AButton`, …) | `HandlerInput.actionMap` |
| Logical / gameplay messages in `controlMap` values | `EntityController.controlMap` keys = **action names**, values = entity messages |
| `{code}:down` / `:up` | `{action}:pressed` / `:released` (+ `:held`) |
| ActionState `triggered` | `:pressed` |
| ActionState is-down `pressed` | `:held` |
| `controller-input-down/up` | `VirtualDevice.press/release` via `ControllerInput` |
| UMD `lib/platypus.js` | ESM `import` only |

## Example

```js
// Layer / scene entity
{
  type: 'HandlerInput',
  actionMap: {
    jump: ['Space', 'AButton'],
    move: [
      { control: 'KeyA', data: { x: -1 } },
      { control: 'KeyD', data: { x: 1 } },
      { control: 'LeftStick', sectors: 8 },
      { control: 'VirtualStick', sectors: 8 }
    ]
  }
}

// Actor
{
  type: 'EntityController',
  controlMap: {
    // Same messages on pressed / released / held:
    left: 'go-left',
    // Or different messages per Engagefully phase:
    jump: {
      pressed: ['jump', 'try-to-fly'],
      released: ['jump', 'stop-power-flying']
    },
    action: {
      pressed: 'do-action',
      released: 'stop-action'
    }
  }
}
```

Listen for `jump:pressed` on the layer bus, or mapped gameplay messages like `hero-jump` / `go-left` on the entity. Mapped payloads include `action`, `phase`, and `pressed` (`false` on `:released`).

## Same-screen multiplayer

Use **one** shared `VirtualDevice` (via `HandlerInput` / `platypus.game.input`). Separate players with **control ids** and **logical actions**, not extra VirtualDevice instances.

| Source | Seat isolation |
|--------|----------------|
| Keyboard | Different codes per player (`Space` vs `Enter`) in `actionMap` |
| Gamepad | `Pad0.AButton` / `Pad1.LeftStick` (Engagefully `padControl`); avoid bare `AButton` for MP—it aliases *any* pad |
| On-screen HUD | `ControllerInput.code` / stick ids like `P1Jump`, `P2Stick` listed in that player’s `actionMap` entries |

```js
{
  type: 'HandlerInput',
  actionMap: {
    'p1-jump': ['Space', 'Pad0.AButton', 'P1Jump'],
    'p2-jump': ['Enter', 'Pad1.AButton', 'P2Jump']
  }
}
// Player entities: EntityController.controlMap { 'p1-jump': 'hero-jump' } vs { 'p2-jump': 'hero-jump' }
```

## SpringRoll Container remapping

Enable `features.keyBinding` on the SpringRoll Application. `HandlerInput` responds with the ActionMap catalog and applies `state.keyBinding` via Engagefully `rebind`. Internal ids are always `event.code`; Container `key` strings are normalized at the bridge.

## Dev warnings

Platypus logs once per pattern when it sees outdated usage (physical `controlMap` keys, `:triggered`, `:down`/`:up`, ActionState boolean payloads, missing `HandlerInput` for `ControllerInput`). `HandlerController` throws.
