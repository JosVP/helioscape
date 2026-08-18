# BUGS

orrery:
- when scene is flat, atmosphereGlow can disappear once a planet moves almost after the sun
- when scene is flat, atmosphereGlow can overlap with other planets
- mars, when at the far sides of the orbit, is a bit wider and thus the perfectly round atmosphereGlow is a bit narrower than mars
- on window resize, the orrery adjusts it's size when the browser becomes less wide, but does not resize  when the browser becomes less tall
- when placing a building like a mining outpost, you should be able to place any of the 4 tiles from the mining outpost on a "refinery slot". 
- when macbook battery is low, animations are throttled and the orrery planets move much slower. maybe we can circumvent this by positioning a planet based on gameyear instead, then have a lower framerate naturally?
- load game/save game does not seem to work at all
- implement moons, space components like space mirrors, dyson swarm to the orrery


# TODOS

- you can still build factories and refineries if the building is still selected and you already built more than 7/8. "hide from build list" also maybe not best solution
- mercury panels never exceed 32 trillion per year?