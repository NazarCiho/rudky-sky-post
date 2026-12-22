# Рудки · Листівки з неба ✈

A Ukrainian paper-plane game above Rudky, Lviv Oblast, expanded from the original **Rudky-Sky-Post(1).html**. This project keeps its Three.js city, original four landmarks, flight controls, first-person view, lighting, mobile controls, maps and solo stamp collection. The front end is static and includes its own engine and geodata. It does not fetch map tiles.

**Грати:** https://nazarciho.github.io/rudky-sky-post/  
**Резервний вхід на той самий сервер:** https://rudky-sky-post.onrender.com/

## Грати разом

1. Відкрий сайт і натисни **Летіти з друзями**. Вибери позивний і натисни **Створити кімнату**.
2. Під час польоту відкрий **Ескадрилья → Копіювати** й надішли посилання другу. Він введе свій позивний і натисне **Приєднатися до польоту**. Або виберіть «У мене є код» і впишіть шість символів.
3. Біля літаків видно позивні; на мінімапі й великій мапі (**M**) видно кольорові стрілки. Особисті штемпелі зберігаються на пристрої, спільні для кімнати рахує сервер.
4. **W/S** уперед/назад, **A/D** поворот, **Q/E** боком, **пробіл/Shift** висота, **C** камера, **T** день/захід, **R** на старт. На телефоні є сенсорні кнопки. Соло не потребує сервера після завантаження сторінки.

## Local quick start

Install Node.js 22 or newer. In the project folder:

```sh
npm ci
npm test
npm start
```

Open http://localhost:3000/ in two separate profiles and create/join one room. For friends on a local network, both should open the same LAN address served by Node, not `localhost` on the friend's device. **Do not double-click index.html for online play.**

## Deployment: GitHub Pages + Render Free

- Use one dedicated repository. The website root is `docs/`; the Node service is in the repo root. No database, tokens, paid add-ons or third-party relay is needed.
- Render: create a Blueprint from the repo using `render.yaml`, or a **Web Service** (Node, **Free**, Frankfurt, main; build `npm ci --omit=dev`, start `npm start`, health `/health`). Use **one server instance**, because the room registry is in memory. If deployed by URL instead of GitHub integration, redeploy manually after commits as appropriate.
- Get the actual HTTPS URL of the service. In `docs/config.js`, set the address used on GitHub Pages to that exact URL if Render assigned a different slug. Do not use an internal hostname or expose credentials. `ALLOWED_ORIGINS` is a comma-separated list of HTTPS **origins** (no path). For this deployment, `https://nazarciho.github.io` is configured. The server's own origin is also supported.
- The deployed site publishes from **gh-pages → /(root)**. The publish workflow copies a changed docs tree into that existing branch and requests a build. If your account disallows workflow writes or you prefer native publishing straight from main, choose **Settings → Pages → Deploy from a branch → main → /docs → Save**. That publishing source updates on normal pushes without the sync workflow. Both the Pages URL and the Render service root can serve the game. A user can open the same kind of link they received; the room code is shared across both origins when both use the same server.
- Verify the actual Pages page, `https://<actual-service>/health` and a room with a second device before distributing a play link. `/flight` upgrades to WebSocket (WSS on HTTPS). Do not send a dashboard link as the game link.
- Render Free may sleep when idle. A cold first connection may need about a minute. Existing rooms and team stamps are transient and disappear after a server restart. If a room expired, create a new one. The first player does not have to be present after someone else joins.
- Provider documentation: [Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Render Node deployment](https://render.com/docs/deploy-node-express-app), [Render WebSockets](https://render.com/docs/websocket), [Render Free](https://render.com/docs/free).

## Architecture and checks

- `docs/index.html`, `three.min.js`, `game.js`: actual original city, physics, controls, camera and renderer; integration adds interpolated remote planes and map marks. `docs/crew.js` and `crew.css`: invite lobby, deep link, connection state, self-hosting support, reconnect and room overlay.
- `server.mjs`: 8 pilots/room, 10 snapshots/s. It assigns identity, room, stable color and spawn. It filters callsigns, constrains movements to the map plus speed/height budgets, awards shared stamps itself, rate-limits incoming messages, times out inactive connections and limits payloads and total rooms. This is a cooperative casual game, not a ranked anti-cheat service.
- A short invite code is not a password. Anyone with the link/code can join. There is no global room listing or public text chat. The app does not store accounts, IP addresses or travel history, and prints no nicknames in logs. Hosting providers may keep normal infrastructure logs. Reconnect keys are ephemeral and not embedded in links.
- Four original sector coordinates, 8 crew colors, up to 90s to recover a slot after a disconnect and ~10min room retention when empty (unless a free instance sleeps/restarts). Press “Вийти з кімнати” to release a slot immediately.
- `npm test` exercises real WebSocket peers: create/join, two-room isolation, movement, reconnect with the same identity, reset/leave and a shared stamp obtained by flying to the landmark.
- Optional independent desktop/mobile browser check: install Playwright separately (`npm install --no-save --package-lock=false playwright`, `npx playwright install chromium`), then `node tests/browser.cjs`. Supply `CHROMIUM_PATH` for an existing Chromium executable. To run against a deployment, pass its public game URL as the last argument. Test identities create temporary rooms; they do not use accounts.

## Attribution

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived dataset is included as `docs/geodata.json` and downloadable from the help panel. Building façades and heights are stylized. Engine: Three.js, MIT; original copyright/license is retained in `docs/three.min.js`. The `ws` package is MIT; npm includes its license. Third-party terms are unchanged.
