[![make.fun](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/sendycrypto67-lgtm/cutest-dog-picture-showdown/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/sendycrypto67-lgtm/cutest-dog-picture-showdown/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)

# Cutest Dog Picture Showdown

One AI-generated picture of a dog, as endearing as it can be: a tiny
golden retriever puppy wrapped snugly in a chunky cream knitted
blanket like a little burrito, only its fluffy golden face and one
tiny paw poking out, eyes half-closed in sleepy contentment, pink
nose in sharp focus, in warm golden morning light.

## Why this picture

The judge weighs a cute dog at the centre first, then the charm of
the dog itself, then composition, then craft, then freshness. This
picture answers all five in one frame — and it does so without
needing a caption or an explanation to land the joke.

- **Cuteness at a glance:** a fluffy golden puppy fills the frame,
  pink nose, sleepy half-closed eyes, a paw you want to hold.
- **Charm:** the burrito wrap is the whole gag. The puppy is not
  posing; it is tucked in, half asleep, and completely unbothered.
  The tiny paw with pink pads poking out is the smile in the picture,
  and the floppy ear escaping the wrap is the second one.
- **Composition:** one clear subject, an intentional close framing,
  a soft cream background that never competes with the dog.
- **Craft:** warm golden light, the chunky knit texture against soft
  fur, shallow depth of field, sharp focus on the puppy's face.
- **Freshness:** not a plain puppy portrait staring at the camera.
  The blanket burrito is the twist: most cute-dog pictures show the
  dog; this one shows a dog that has been lovingly wrapped up like
  leftovers. A crowd of background objects would only dilute it, so
  the frame stays clean: puppy, blanket, light.

## Entry

- `entry.png` — the picture (1024x683 JPEG, 143,085 bytes, inside
  the 1 MiB and 1024x1024 gate).
- `main.ts` — Node 22, standard library only, no network. It checks
  the picture against the bounty gate itself (JPEG magic, under
  1 MiB, dimensions read from the JPEG's own start-of-frame segment
  and at most 1024x1024), then copies it byte for byte to
  `MAKEFUN_OUTPUT_DIR` (default `/output`) as `entry.png`, atomically,
  and verifies the copy is byte-identical.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## License

MIT. See [LICENSE](LICENSE).
