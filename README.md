# Japan in season

Plan a Japan trip around autumn leaves, cherry blossom, snow or summer. Tap the day you land, watch your checklist fill up, then swap stops until you like the route.

**Play it:** https://devansh-vaghasiya.github.io/my-japan-trip/

## How it plays

1. **Season** and **likes**: pick what you want to see and what you love.
2. **Dates**: every day on the calendar shows how many of your days would be in season. Tap one and the checklist scores it: days in season, what happens if the season moves a week, holiday rush, weather, travel and pace. Any line that isn't ticked offers a date that fixes it.
3. **Route**: the map and your stops. Swap one and see what it does to your score.
4. **Days** and **Pack**: a card for each day, then a list to tick off. Share it as a link or add it to your calendar.

## Inside

- `src/places.js`: 34 places with interests, season dates, things to do, food, weather and travel times
- `src/engine.js`: finds the best route for a landing date
- `src/score.js`: turns a route into the checklist and points
- `src/photos.js`: a photo for each place in each season, with credits
- `src/app.js`, `src/app.css`: the app

No accounts, no tracking, no build step. `node test/run.js` runs the checks.

## Credits

Season dates: typical ones from japan-guide.com, with the 2026 forecast for a few places. Windows ending in `1` in the data are our estimates. Weather: Japan Meteorological Agency normals, 1991 to 2020. Coastline: Natural Earth. Photos: Wikimedia Commons, each credited in the app and in `src/photos.js` under its own licence, plus three from the trip that started this. Travel times, costs and place scores are estimates, so check before you book.
