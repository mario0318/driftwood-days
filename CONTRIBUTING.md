# Contributing

Bug reports are the most useful thing, especially with a screenshot and the time of day on the island.

If you want to add or change a scene, please open an issue first so we can talk about the idea. A few things hold the island together:

- It's slow. A scene should breathe and end on something you can see, and nothing should make events come faster at the Relaxed pace.
- There's no dialogue and no text on screen. He reacts with his whole body.
- Objects don't fade away. He puts them down, keeps them or carries them off.
- Solid objects are painted, not drawn in code, and each one gets its own shadow from `app/shadows.js`.
- New scenes go at the end of the list in `app/episodes.js`, since the tools find scenes by position.

Run `npm test` before sending a pull request. To run only one check, add part of its name, like `npm test -- pastimes`. The checks only prove that a scene runs, so please watch it from start to finish too, by day and at night.

The project is under the [PolyForm Noncommercial license](LICENSE). By sending a pull request you agree that your part comes under it too.
