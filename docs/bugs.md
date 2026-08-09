# BUGS

orrery:
- when scene is flat, atmosphereGlow can disappear once a planet moves almost after the sun
- when scene is flat, atmosphereGlow can overlap with other planets
- mars, when at the far sides of the orbit, is a bit wider and thus the perfectly round atmosphereGlow is a bit narrower than mars
- on window resize, the orrery adjusts it's size when the browser becomes less wide, but does not resize  when the browser becomes less tall
- when the research hub is open, or a culture event is shown, hitting the escape button should close either. only when there is nothing to close, should the pause menu be shown when the escape button is pressed
- when placing a building like a mining outpost, you should be able to place any of the 4 tiles from the mining outpost on a "refinery slot". 
- this is a game and should not behave like a browser. disable text selection, pinch zoom, -/+ zooming, right click, maybe that "macos longpress to search for dictionary definitions", browser shortcuts, swipe gestures like prev/next page, anything else? 
- when macbook battery is low, animations are throttled and the orrery planets move much slower. maybe we can circumvent this by positioning a planet based on gameyear instead, then have a lower framerate naturally?
- load game/save game does not seem to work at all
- implement moons, space components like space mirrors, dyson swarm to the orrery
- implement moving dots in the orrery for things that move from one planet to another (things launched from mercury to other planets, rockets going from earth to mercury after finishing "launch mercury mission" research, etc)
- when europa will crash onto venus, move the europa moon (currently outside of the orrery's view as we don't have jupiter yet) towards venus in the orrery. remove it on impact


# TODOS

- you can still build factories and refineries if the building is still selected and you already built more than 7/8. "hide from build list" also maybe not best solution
    - mercury panels never exceed 32 trillion per year?
- be able to ship mercury stuff to other bodies like titan, europa
- come up with a plan to be able to reallocate moons.
    - how will this work? 
    - through mercury? 
    - needs visualization of outher ring bodies, moons and asteroid belt so we can show europa and titan in the "inner circle" game phase