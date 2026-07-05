Test findings 2



Terraforming
- venus spun up day has been revised from GDD. Revised europa-crash: we will always have a Prograde impact with a 2–8 day solar day. this "between 2 and 8" number is RNG. Sun rises in east.
- when europa has crashed into venus, there are no atmosphere changes. the temperature does not rise instantly, and the planet in the orrery does not seem to have an increased spin (and also going from retrograde to prograde)
- europa crash window should not be gated by a hard year number. rather, once venus and mars are unlocked, after 5 seconds the "should we crash europa into venus" modal should be shown (which also pauses the game)
- i'm missing some "planetary data", like "water coverage", "oxygen", "wind speed" and "solar day"
- europa impact should not only have an impact on temperature but also solar day and water coverage. are wind speed and atmosphere impacted as well?
- when any change to the planet is happening, check for all planetary data that should be updated
- earth should not have "research", "bio phase", "overview" and "terraforming" tabs. never show these tabs for any planet (remove the code). always show the "overview" data under a "Planetary data" title instead. if a planet like venus and mars have terraforming data then that will be shown undernearth the planetary data like it currently is.
- when i make a choice for venus (europa crash or not), nothing happens for venus' terraforming progression
- when i make a choice for mars and then get the subphase event like "beam degradation feedback", the game pauses but i can't interact with anything
- "Ongoing Infrastructure" options should only show up when items are available, not show them all in a disabled state
- same goes for "Moon Extraction Rate", this should only be available when a moon is available in the orbit of mars. if we redirect water comets to mars, then show the 
- "Dyson Shade Allocation" and "Moon/Asteroid Extraction Rate" should only be shown once you chose for that terraforming phase. but before we can do that, the player should choose whether it wants to move a watery moon towards the orbit of mars or not. moving a moon is another terraforming phase that needs to happen before we can extract water from it. increasing/decreasing the selector should show an indication of what the remaining time is for the terraforming phase based on the amount that you chose in the ranger slider. even so, increasing the slider should cost you time + resources before you see an effect. dyson panels (if built) need to travel to mercury, how many years does that take? asteroid redirection should cost you minerals + time. actually i don't think should should be a range slider, just something like a button with text "+5 redirections" or something (maybe multiple buttons like +5, +10 + 20 ?). once clicked, the required resources are withdrawn and it takes X years before the effect takes place. once the cooling target has been reached, the phase ends and this dyson panel allocation option is removed/hidden. for the water allocation through asteroids, we should define a target (how much water coverage on the planet do we want) ourselves (player can overshoot by clicking +20 too many times, but the planet should never become 100% water. so only be able to queue asteroid redirections 3/X times?) and once that minimum has been reached, the phase ends, this asteroid allocation option is removed/hidden, culture event pops up that we're done with that phase, etc.
- right now a terraforming subphase complication pauses the game, but if "pause game" boolean is true, then also don't show the "XX yr remaining" progress bar



Culture events
- There is no popup for europa collision into venus. if the player does not click on venus, then the player misses the launch window. this is a super important event/choice, which should always be displayed no matter what the player is doing. pause the game while the modal is active. i believe code for this was created in the last batch but this does not seem to work/fire correctly.



Mercury
- The minimap in the zone selection screen has a lot of black lines between each tile. these lines are not visible in the other minimap at the top right of mercury UI
- The minimap in the zone selection shows 3 yellow rectangle zones. when you hover over a zone in the minimap, it highlights the related zone card which is shown undernearth the minimap. however hovering over a card does not highlight the rectangle on the minimap
- when the player starts placing the first 4 buildings on the map,  this should be communicated better to the player. start with a modal that describes that we need to start setting up a base with components that came from earth, and that mercury then will become a self-sustaining base explain what the purpose of merury is: expand the base, build more refineries and factories so that you can build more dyson panels, terraforming components and expand mercury more. Then: for each initial building step placement (steps 1 through 4) show a modal first with the icon of the building, a title and a text describing what the functionality of the building. Closing the modal still keeps the "step 1 / 4" tooltip that is currently already shown
- i can still place solar arrays on top of reserved slot positions like refinery, mining or mass driver. these reserved slot positions should always be not-allowed for buildings that are not part of that reserve slot position.
- if i put the unlock condition of fusion_reactor to null for testing and try to place the fusion reactor on the "fusion reactor site" tile, then i can't build it. i feel like this whole "can or cannot build on a specific tile" is not very robost, there are bugs for this (also see my points above) all over the place.
- the upgrades tab should only show things if upgrades are researched in the research hub yet. right now it still shows "enhanced drilling" and "catalytic processing" ?
- the resources bar currently overlaps mercury's UI and thus overlap the queue lane. mercury view should be made less tall so that it touches the resources bar but does not go under the resources bar.
- in the space tab, clicking on "Orbital Deployment Network" shows "already queued or built" but this is not shown for some of the other components like precipitation engine?. there should be a maximum per type of component of what you can build and send to mars/venus. show the maximum (and current) amount in the build tile/card in the space tab.
- some space components, like orbital lasers, orbital relay, sky hook, have no icon yet.
- when placing a building on the mercury terrain, it keeps saying "under construction - 0%" but it never seems to complete. so i also cant assign miners to refineries. 
