# Japan in season

Plan a Japan trip around autumn leaves, cherry blossom, snow or summer. Tap the day you land, watch your checklist fill up, then swap stops until you like the route.

**Play it:** https://devansh-vaghasiya.github.io/my-japan-trip/

## How it plays

1. **Season** and **likes**: pick what you want to see and what you love.
2. **Dates**: every day on the calendar shows how many of your days would be in season. Tap one and the checklist scores it: days in season, what happens if the season moves a week, holiday rush, weather, travel and pace. Any line that isn't ticked offers a date that fixes it.
3. **Route**: one line on the map, from stop 1 to the last. Change how long you stay or swap a stop, and see what it does to your score. Every route keeps a few rules: a minimum stay in each place (three nights for Kyoto), a limit on how many places fit, and at least four days in five for sightseeing.
4. **Days**: each day planned by the hour, with other days to choose from.
5. **Budget**: a calculator to play with. Paint each night as a hostel, Airbnb, 2 to 5-star hotel or inn, drag how often you eat out, set a limit, and it suggests what to trim or add. It opens from any screen.
6. **Pack**: a list to tick off. Share it as a link or add it to your calendar.

## Inside

- `src/places.js`: 34 places with interests, season dates, food, weather and travel times
- `src/plans.js`: how long to stay in each place, and nearly 800 things to do, by the hour
- `src/engine.js`: finds the best route for a landing date
- `src/score.js`: turns a route into the checklist and points
- `src/budget.js`, `src/budget-view.js`: typical prices, what each choice costs, and the budget window
- `src/photos.js`: a photo for each place in each season, with credits
- `src/trip.js`: the player. It runs a trip stop by stop on the map: Devansh's own from November 2026 (photos in `photos/trip/`), or the one you've planned. A link ending in `p=play` opens a plan on Play
- `src/shots.js`: a photo for every day, tied to the line of the plan it shows. No photo repeats in a trip. Food photos say whether there is meat or fish in them, and someone vegetarian never sees one that does. `test/photos.html` shows them all beside their plans
- `src/count.js`: anonymous visit counts
- `src/app.js`, `src/app.css`: the app

No accounts, no cookies, no build step. Visits are counted anonymously with Umami: which steps people open and a few button presses, never the trip itself. `node test/run.js` runs the checks.

## Credits

Season dates: typical ones from japan-guide.com, with the 2026 forecast for a few places. Windows ending in `1` in the data are our estimates. Weather: Japan Meteorological Agency normals, 1991 to 2020. Coastline: Natural Earth. Photos: Wikimedia Commons, each credited in the app and in `src/photos.js` under its own licence, plus three from the trip that started this. Budget prices: typical 2026 ones from japantravelcosts.com, airroi.com, triptojapan.com, japan-guide.com and Kyoto City; peak-week increases are our estimate. Exchange rates: European Central Bank, through frankfurter.dev. Travel times, costs and place scores are estimates, so check before you book.
