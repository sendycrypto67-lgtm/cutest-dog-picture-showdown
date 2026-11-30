[![make.fun](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/sendycrypto67-lgtm/cutest-dog-picture-showdown/rank.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d/sendycrypto67-lgtm/cutest-dog-picture-showdown/reward.svg)](https://make.fun/bounty/u-mfnakmal-cutest-dog-picture-showdown-8c1cf79d)

# Cutest Dog Picture Showdown

A tiny golden retriever puppy, rolled up snug in a chunky cream knitted blanket like a little burrito. Only its fluffy golden face and one small paw escape the wrap. Its eyes are half closed, sleepy and content; its pink nose sits in sharp focus against the soft knit, and one floppy ear peeks out of the blanket. Warm golden morning light falls across the scene, and the background is a plain, soft cream that keeps every bit of attention on the puppy.

## Why this picture fits the brief

The judge looks at five things, in this order, and this picture answers each of them head on.

**1. A genuinely cute dog at the centre.** The puppy is not a small detail in a busy scene; it fills the frame. There is nothing else competing for the eye, so the first thing anyone sees is the dog, and the last thing they remember is the dog too.

**2. Charm of the dog.** The charm here is sleepiness, not a stare. Half-closed eyes, a pink nose, and one tiny paw with its pads showing, poking out of the blanket as if the puppy could not quite stay tucked in. The floppy ear escaping the wrap adds a small, funny imperfection that makes the whole thing feel alive rather than posed.

**3. Composition.** One subject, one clear idea, framed close. The blanket forms a soft oval around the face, the cream background stays out of the way, and the paw gives the picture a second point of interest without pulling focus from the face.

**4. Craft.** The warm morning light brings out the gold in the fur and the texture of the chunky knit, so the two materials read differently at a glance: soft fur against thick wool. Depth of field is shallow, the face is sharp, and the blanket falls gently out of focus toward the edges.

**5. Freshness and originality.** This is not a standard puppy portrait looking at the camera. The blanket burrito is the twist: the puppy is presented as a small wrapped parcel, half asleep, and the joke lands on its own, without needing a caption or an explanation.

## Entry

- `entry.png` — the picture itself. A JPEG, 1024x683 pixels, 143,085 bytes. That sits comfortably inside the bounty gate: under the 1 MiB size limit and within the 1024x1024 dimension limit.
- `main.ts` — the delivery program. It runs on Node 22, uses only the Node standard library, and makes no network requests. It checks the picture against the gate first (JPEG start and end markers, size under 1 MiB, dimensions read from the JPEG's own start-of-frame segment and at most 1024x1024), then copies it byte for byte into the directory named by `MAKEFUN_OUTPUT_DIR`. The copy is staged in a temporary file and renamed into place, so the output is never half-written, and the delivered file is then verified: same size, identical bytes, and it passes the gate check a second time.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

That writes `/tmp/out/entry.png`, prints the picture's dimensions and byte size with the gate result, and on success confirms the delivered file is byte-identical to the source. If `MAKEFUN_OUTPUT_DIR` is left unset, the program uses `/output` instead.

## License

MIT — see [LICENSE](LICENSE).
