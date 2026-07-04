Test findings



Terraforming
- I automatically get events like "The Atmosphere Stirs", "Mars Phase I Complete" etc even though i made no terraforming choices. Terraforming happens automatically which is not good. The player is supposed to choose between different options per terraforming phase.
- Eventually hte "Mars Bio Phase Complete" keeps popping up
- Subphases (like Nitrogen Sink Discovery) also fire automatically. But choosing one of the options does nothing. It does not close the modal on selection, neither does it close the modal after the time has run out.
- Subphase choices (like Nitrogen Sink Discovery) go by too fast. There is not enough time to read the options and make a choice. Double the amount of time the player has to make a choice (maybe we'll pause the game for these choices in the future, implement a "pause game" possibility and enable it by default with a boolean config. if disabled, use the "double amount of time" solution, time should not exceed the remaining time left for a terraforming phase)
- venus and mars should not have a "research" and "bio phases" tab. the contents of "overview" should be visible by default without a tab. the contents of "terraforming" should be shown undernearth the contents.
- terraforming contents is weird, it seems to show all different paths, past choices, future choices, etc. it should only show something when a choice needs to be made. do not show texts like "path a" but only flavored names/titles like "wild venus" etc. 
- the "build" button under "Adjust Dyson Shade Allocation" does not go to mercury
- "Dyson Shade Allocation" and "Moon/Asteroid Extraction Rate" should only be shown once you chose for that terraforming phase. increasing/decreasing the selector should show an indication of what the remaining time is for the terraforming phase based on the amount that you chose in the ranger slider. even so, increasing the slider should cost you time + resources before you see an effect. dyson panels (if built) need to travel to mercury, how many years does that take? asteroid redirection should cost you minerals + time. actually i don't think should should be a range slider, just something like a button with text "+5" or something (maybe multiple buttons like +5, +10 + 20 ?). once clicked, the required resources are withdrawn and it takes X years before the effect takes place. once the cooling target has been reached, the phase ends and this dyson panel allocation option is removed/hidden. for the water allocation through asteroids, we should define a target ourselves (player can overshoot by clicking +20 too many times, but the planet should never become 100% water. so only be able to queue asteroid redirections 3/X times?) and one that minimum has been reached, the phase ends, this asteroid allocation option is removed/hidden, culture event pops up that we're done with that phase, etc.
- venus spun up day has been revised from GDD. Revised single-Europa estimates: Prograde impact path: 2–8 day solar day at optimistic efficiency. Sun rises in east. Requires overcoming existing retrograde momentum first — more angular momentum needed, but result is more Earth-like in feel.


Culture events
- When an event modal is shown (e.g. terraforming phase is completed) i can immediately close it. it also closes when i click on the backdrop. any player that accidentally clicks somewhere just after the modal is shown will close the modal. only clicking the continue button should close the button, and the continue button should be disabled for the first 2 seconds 
- There is no popup for europa collision into venus. if the player does not click on venus, then the player misses the launch window. this is a super important event/choice, which should always be displayed no matter what the player is doing. pause the game while the modal is active.


Mercury
- The minimap in the zone selection screen looks terrible since it spans the full width of the modal. show it at the same aspect ratio as the minimap at the top-right of the screen
- The minimap in the zone selection shows 3 yellow rectangle zones with a crossair cursor. This suggests that i should be able to choose this zone, but clicking it does not select the zone. What i want: when you hover over a zone in the minimap, it should highlight the related zone card which is shown undernearth the minimap. Clicking either the minimap zone or the zone card will then choose the starting position of the player, this means that camera is then pointed at the chosen zone. A player should still be able to scroll the map and build elsewhere though.
- then the player can place the landing pad on the map, but this should be communicated better to the player. start with a modal that describes that we need to start setting up a base with components that came from earth, and that mercury then will become a self-sustaining base explain what the purpose of merury is: expand the base, build more refineries and factories so that you can build more dyson panels, terraforming components and expand mercury more. Then: for each initial building step placement (steps 1 through 4) show a modal first with the icon of the building, a title and a text describing what the functionality of the building. Closing the modal still keeps the "step 1 / 4" tooltip that is currently already shown
- i can build the landing pad anywhere except inside the crater, but i can still place it on top of refinery positions for example. the landing pad should only be placable on yellow tiles
- after placing the landing pad it seems like i can't place the solar array anywhere because the placement tiles are red instead of green. i can still place the solar array on the map though
- "mining outposts" should only be buildable on blue "refinery slots"
- step 4 is a "rare metals refinery", but step 4 should be a factory instead. without a factory on mercury, nothing can be built even if we would have all the minerals. currently in the right-side menu i also can't choose to build (another) factory.
- step 4's "rare metals refinery" can't be placed anywhere.
- rare metals refinery and volatiles extractor currently cost rare metals. they should only cost common ore so that they can always be built with minerals collected from the first (and always available) mining outpost
- landing-pad en launch pad should be the same thing. initially it is used to land rockets coming in from earth. later it will be re-used to launch big components into space with rockets (and that rocket will also then return to the landing/launching pad on mercury). let's name it launch pad" for all cases.
- why does a launch pad cost 8GW? the ground costs nothing. rockets do not use solar/electrical energy. let's make this cost 0 GW and also don't introduce "a launch costs XX volatiles"
- do we have the option to build other buildings like mass driver, fusion reactor, etc? i don't see them in the right menu yet.
- buildings in the right menu show a text but they are cut off with an ellipsis. don't cut if off, just let the card grow in size for now if the text is longer.
- the upgrades tab should only show things if upgrades are researched in the research hub yet. if nothing is researched, show a text with something like "Research upgrades in the research hub"
- dyson overdrive currently looks like you can choose what to do. obviously this should be researched first. once researched, you can click on buildings to inspect them and then click upgrade for that building. in other words remove "dyson overdrive" from the upgrades tab (an also rename it to just "overdrive" without "dyson" in it)
- space tab's "Reserve for space projects" is something generic that goes for everything and should always be visible in the mercury view, not just under the "space tab". 
- the resources bar currently overlaps mercury's UI and thus overlap the queue lane. mercury view should be made less tall so that it touches the resources bar but does not go under the resources bar.
- in the space tab, clicking on "Orbital Deployment Network" shows "already queued or built" but this is not shown for the other components. also, there should be a maximum per type of component of what you can build and send to mars/venus. mars can have multiple lasers, but each planet only needs 1 skyhook for example.
- where are the other space components, like orbital lasers, sky hook, etc?
- miner units say "train", but this is not a war RTS. show a text like "build" instead.
- currently i can't add miners to refineries yet?
- moving the map around is weird. if i pan the camera down, then the minimap moves down-right. if i pan left then the minimap moves down-left
- if something is in the queue, the dyson panels should have a paused state.
