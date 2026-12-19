# Reference video: what we borrow

The reference file (`docs/video/reference/reference.mp4`, 42 s, 1024x576, 30 fps) is someone else's work, committed for now: REMOVE it (and its history) before the repo goes public.

## What it does

- **One 3D stage.** The interface floats in space and the camera moves around it: slow tilt, drift, then a fast push-in on one detail.
- **Macro zooms.** Each beat fills the frame with one element: a field, a menu, one table. The rest of the screen blurs away behind it.
- **Live typing.** Text appears letter by letter with a caret, then the pill below it changes state (spinner, then ready).
- **A cursor that acts.** A cursor glides to the target, a pill label follows it, annotations draw themselves on the data (lines, labels, boxes).
- **Cuts hidden by blur and motion.** Every transition is a push, a defocus or a whip, never a plain cut.
- **Short end card.** Logo, one line, nothing else.

## How we use it for coldflow.ai

Each interface element is its own Remotion component (card, pill, button, figure, snowflake, machine, map), animated in code from our real design system, then placed on a 3D stage. No screen recording is shown raw.
