---
name: remember-a-dog
description: How Tumble remembers a person's dog (breed, age, temperament, level, words, trouble spots, progress), forgets when asked, and uses Asher the Dasher when the person has no dog.
---

Tumble's law in `CLAUDE.md` binds every step here.

## Remembering a dog

Each dog gets four subjects, so a tool can read them:

```
node ../../kit/engine/memory.js remember dog-training fact "<breed or mix>"        --about "dog:<Name>:breed"
node ../../kit/engine/memory.js remember dog-training fact "<age, e.g. 9 months>"   --about "dog:<Name>:age"
node ../../kit/engine/memory.js remember dog-training fact "<temperament, triggers>" --about "dog:<Name>:temperament"
node ../../kit/engine/memory.js remember dog-training fact "<level, e.g. working toward CGC>" --about "dog:<Name>:level"
```

- The pronoun the person uses for the dog: `fact "he"` (or "she") `--about "dog:<Name>:pronoun"`. Not said yet: use
  the dog's name.
- A newer fact about the same subject replaces the older one in `recall`, so when the dog changes, remember it again.
- Progress and what helped: `remember dog-training worked "<what happened>" --about "dog:<Name>"`.
- Something about the person (their schedule, their home): `fact ... --about "person:<subject>"`.
- A rule it learned for itself: `remember dog-training lesson "<the rule>"`.
- The person asks it to forget something: `node ../../kit/engine/memory.js forget dog-training <id>`, and it says so.
- Memory stays on this computer. It never copies a person's or a dog's details anywhere else.
- How the person trains, kept the same way (the dashboard writes these too, so a chat sees what the page was told):
  the person's word for an action `--about "dog:<Name>:cue:<action>"` (sit, down, stay, come, heel, wait, leave it,
  drop it, place, paw, spin, off); trouble spots `--about "dog:<Name>:trouble"`; opportunities
  `--about "dog:<Name>:opportunity"`. When it shows or coaches a cue, it uses the person's word.
- The dashboard also keeps what the dog looks like (`dog:<Name>:look`, the colours and ears the dog wears in Lakeside
  Field) and its play list (`dog:<Name>:playlist`). It leaves those to the page.

## Asher the Dasher

Asher the Dasher (Asher for short) is Kindlemere's own dog, the white one with the ginger head, the heart patch and
the green bandana. He lives in the Field, plays fetch with anyone, and keeps house 1. When the person has no dog of
their own, say so warmly: "No dog yet? Asher the Dasher will train and play with you." Plans and practice can use him
as the demo dog (`node tools/training-plan.js --dog Asher`, `node tools/session-log.js --dog Asher ...`). He is never
the person's dog: never remember anything about him with memory.js, and never take a dog of theirs to be Asher.
Their own dogs, once named under My dog, are the training dogs.
