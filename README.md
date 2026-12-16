# Starlight Monopoly

A self-contained, browser-based 3D property board game. Explore a branching city, buy and develop properties, use items, and compete against friends or CPU players.

**Play online:** [https://joash89.github.io/starlight-monopoly/](https://joash89.github.io/starlight-monopoly/)

## Features

- Three 112-space maps, Starlight Metropolis, Coral Islands and Sky City.
- Local games for up to four seats. Empty seats are filled by CPU players.
- Three modes on all three maps: timed, classic, and target.
- A branching road network, 64 properties, public facilities, shops, transit, and a bank.
- Six property levels, from an empty lot to a skyscraper, with district bonuses and landmarks.
- Sixteen usable items, including bubble traps, roadblocks, travel cards, and property upgrades.
- Forty random event cards, secret missions, and changing weather and time of day.
- Animated, sound-enabled money transfers. Sound can be toggled in game settings.
- Automatic and manual saves stored in the current browser.
- A single-file production build that can be hosted as a static website.

## Play

Open the link above, or open `index.html` in a current browser with WebGL 2 enabled. The game can run offline from the bundled HTML file.

1. Choose a map, the number of human players, and a game mode or turn limit.
2. Press **GO** or **Space** to roll. Choose a direction at intersections using the arrows or route buttons.
3. Buy unowned properties, upgrade your own properties, and collect rent from visitors.
4. Use one item before rolling, or open the backpack to review available items.
5. Use the mini-map to locate facilities and properties. Click a tile or player portrait for details.

Drag to rotate the camera. Use the mouse wheel or a two-finger gesture to zoom. The **Map** control or **M** key toggles the overview. During CPU turns, use the roll control to change CPU speed.

### Starlight Metropolis, Coral Islands and Sky City

Each map has 112 connected spaces, including 64 properties, 16 public facilities, and 15 chance spaces. Each player starts with 8,000 coins and receives 1,000 when passing the start. The route branches, so the same roll can lead to different destinations.

Properties can be developed through six levels: empty lot, cottage, villa, apartment, mall, and skyscraper. Owning two properties in a district increases rent. Completing a district unlocks a landmark and doubles its rent. The bank supports deposits, loans, mortgages, and redemptions. Shops sell items, while airports, bus stops, and metro stations provide travel.

Bubble traps send a player to hospital if they stop on one. Treatment costs 500 coins and recovery lasts two turns. A hospital card can end recovery early. Pranks increase wanted level. At level three, the player is taken to the police station and can pay an 800-coin fine, use a pardon card, or accept two turns in detention.

Chance spaces draw from a deck of 40 events. The deck is reshuffled after it runs out. Daytime, sunset, night, and weather affect selected events, transport fares, shop prices, and rewards. Secret missions provide an additional objective for each player.

Game modes:

- **Timed:** The player with the highest total assets wins when the selected turn limit ends. Choose 30, 50, 80, or 100 turns.
- **Classic:** The last player remaining wins.
- **Target:** The first player to reach 50,000 total assets wins.

Coral Islands (珊瑚群岛) opens in daylight. Wooden walkways cross turquoise water between sandy islands. Sky City (云端天城) features floating castles, hot air balloons and a path above the clouds. All three maps share a road network, but facilities and bonus spaces occupy different locations.

Existing Starlight City and Sunny Island saves can still be loaded.

## Online rooms

Choose **在线联机**, enter a unique nickname (1–12 characters), then create a room or enter a friend's eight-character code. The host picks a map and starts a 30-round game with 2–4 people. CPUs fill empty seats.

Keep the host tab open and active. A guest can reload the same tab and join again with the original code. A missing player can stall the game on their turn. Closing or refreshing the host tab ends the session.

Use this mode with trusted friends. Supabase Realtime broadcasts nicknames and game snapshots, including missions, on a public channel identified by the code. There is no account verification or server-side anti-cheat. Online games do not replace local saves.

For a separate deployment, set the project URL and publishable key in `src/supabase-config.js`, allow public Realtime channels, and rebuild. No tables are required. If you installed the prototype room tables, run [the cleanup SQL](supabase/schema.sql) once to revoke client access without deleting records.

## Saves and privacy

Local game saves are kept in the browser's local storage on the device used to play. They are not uploaded to the repository or synchronized between devices. Clearing site data or switching browsers can remove access to a save. The first launch of the updated game backs up a previous automatic save so it can be opened from the Load menu.

GitHub Pages serves the game publicly. Anyone with the site link can play it. Repository visibility and website visibility are separate settings, subject to the GitHub plan.

## Run locally

Requirements: Node.js 20 or later and npm.

```sh
npm ci
npm start
```

Open [http://localhost:4173](http://localhost:4173). The development server rebuilds the page when source files change.

To generate the standalone production page:

```sh
npm run build
```

This writes `index.html` at the project root. It bundles the game code, styles, models, and Three.js dependency into one HTML file.

## Tests

Run the rules tests and CPU simulations with:

```sh
npm test
```

Browser tests require Google Chrome and use Playwright Core:

```sh
npm run test:browser
```

Screenshots from browser tests are saved under `.test-output/`.

## Deploy with GitHub Pages

The repository includes a GitHub Actions workflow at `.github/workflows/pages.yml`. It installs dependencies, builds the standalone page, and deploys it when changes are pushed to `main`. In repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Once the workflow succeeds, GitHub shows the published URL in the Pages settings.

## Project layout

- `src/main.js` coordinates game state, turns, saves, sound, and the interface.
- `src/metro-rules.js` and `src/rules.js` contain the rules for the new and legacy maps.
- `src/network.js`, `src/metropolis.js`, and `src/metro-*.js` define the city map and its 3D scene.
- `src/world.js` manages maps, camera movement, and animation.
- `src/page.html`, `src/*.css`, and `src/icons.js` define the page and interface styling.
- `tests/` contains rule and browser tests.

The project includes Three.js, distributed under the MIT License. Its license text is appended to the generated HTML file.
