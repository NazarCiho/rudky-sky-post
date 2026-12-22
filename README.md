# Рудки · Листівки з неба ✈

A Ukrainian paper-plane game above Rudky, Lviv Oblast, expanded from the original **Rudky-Sky-Post(1).html**. This project keeps its Three.js city, original four landmarks, flight controls, first-person view, lighting, mobile controls, maps and solo stamp collection. The front end is static and includes its own engine and geodata. It does not fetch map tiles.

**Грати:** https://nazarciho.github.io/rudky-sky-post/  
**Резервний вхід на той самий сервер:** https://rudky-sky-post.onrender.com/

## Неонова арена · кооперативний автомат

[Відкрити автомат одразу](https://nazarciho.github.io/rudky-sky-post/?game=arena). На старті натисни **Бластер · Неонова арена**, або **B / Неонова арена** під час гри. В окремій вигаданій залі у руці видно імпульсний бластер «Спектр». Наведи приціл на рухомого робота й натисни ЛКМ або пробіл; на телефоні торкнись робота. **R / ↻ Заряд** поповнює шість енергоімпульсів; **A/D** або дві стрілки змінюють платформу. Стрілками клавіатури також можна рухати приціл. Раунд триває хвилину, звичайне ядро дає 10 очок, золоте — 25. Звук можна вимкнути кнопкою ♪. Esc / × повертає до попереднього місця й режиму. Бластер працює тільки всередині автомата, а не на справжніх вулицях, по перехожих або з літака.

Для кооперативу створіть звичайну кімнату та запросіть друга. Потім кожен відкриває **Неонову арену → Грати з ескадрильєю**. Для всіх у цій кімнаті спільні роботи, очки та таймер; заряд і влучання особисті. Сервер перевіряє натискання, стан роботів, заряд і темп. У соло автомат не потребує мережі після завантаження.

## Поштовий атлас Львівщини · видання 04

**J / «Атлас»** відкриває справжній маршрут Рудки → Львів: **47,88 км дорогами**, включно з Н-13 і міськими вулицями. Обери серед 15 поселень на шляху або поблизу нього. «Позначити напрямок» залишає тебе на місці; «До станції» є явно позначеним швидким переходом. «Експрес уздовж дороги» летить усім безперервним маршрутом на «Кометі», без телепортації; ручне керування перериває подорож. У центрі Львова відшукай Ратушу з годинниками та стилізовану Оперу.

- **Ангар / V**: нова вигадана «Комета», від 378 до 1 512 ігрових км/год. Попередні моделі та спільні штемпелі збережено. Обидва клієнти бачать вибраний транспорт, прогулянку і зміну станції.
- **Пішки**: у містах гуляють вигадані мешканці. Учасники поштового свята мають золоті жетони. Повернись до них поблизу та натисни **F / «Хлопавка конфеті»**: фігурка підстрибує та спалахує конфеті. У кімнаті команда має спільний рахунок; інші люди й літаки не є цілями. Без вогнепальної зброї або ушкоджень.
- **M**: місцева мапа поруч із тобою; «Увесь регіон» перемикає масштаб. Попередня детальна мапа Рудок і мінімапа залишилися в грі.
- **Географія**: 1 378 вихідних контурів + **1 636 додаткових на старій території Рудок**, або 3 014 разом; **67 180** нових контурів у всьому регіоні, з них **47 242** у вибраній міській зоні Львова приблизно 13,15 × 12,3 км. Околиці Рудок ≈8,2 × 7,25 км, решта детальної забудови йде смугою уздовж шляху (~1,9 км у кожний бік). Не всі передмістя й не кожна новобудова покриті. За межами смуги залишається природний рельєф, а не вигадані міста.
- **Потокова модель**: 471 комірка геоданих, 48 gzip-пакетів (1 867 459 байтів сумарно). Клієнт підвантажує лише околиці, вивантажує далекі 3D-моделі й тримає не більш ніж 11 розпакованих пакетів. На слабшому пристрої обери «Економна». Для розпакування потрібен сучасний браузер з DecompressionStream, для графіки — WebGL.

Датування, обмеження та джерела: [SOURCES.md](SOURCES.md). Оновлені OSM або розпізнані контури не є доказом того, що будинок **новозбудований** чи досі існує.

## Міський симулятор · видання 03

- **Прогулянка** на старті перенесе на площу Відродження. WASD — рух, Shift — біг, миша або Q/E — огляд. Стіни не можна пройти наскрізь, а над річкою користуйся мостами. **G** — змінити пішки/політ на поточному місці.
- **Ангар (V)**: паперовий літак, планер «Ластівка» й поштовий біплан з різною швидкістю й керованістю. **−/+** або повзунок — тяга від 25% до 100%. **C** — камера. На телефоні — два незалежні аналогові джойстики; лівий для руху, правий для курсу/висоти в небі або для огляду на землі.
- **T** циклічно перемикає день, захід і ніч. Годину та якість рендеру кожен учасник обирає для себе. «Економна» графіка зменшує внутрішню роздільність та дистанцію деталізації. Ліхтарі й вікна намальовані пакетами без сотень динамічних джерел світла.
- **Путівник**: пошук серед 80 перевірених за картографічними/операторськими джерелами точок, місця з історичною довідкою, позначка на мапі, напрямок і відстань. Підійди до цілі, щоб додати її в особистий журнал пристрою. Кнопка «Оглянути» наближає до місця **лише в соло**; в онлайн-кімнаті працюють маршрут і звичайне пересування.
- **Рельєф**: власна модель з відкритого Copernicus GLO-30, вулиці й фундамент прив’язані до висот. 63 назви публічних вулиць, 19 картографованих переходів. У забудові збережені 1 378 вихідних контурів. Не фотограмметрія: фасади, вітрини, висота будинків, моделі людей/літаків та розстановка світла стилізовані. [Джерела, застереження та ліцензії](SOURCES.md).

## Грати разом

1. Відкрий сайт і натисни **Летіти з друзями**. Вибери позивний і натисни **Створити кімнату**.
2. Під час польоту відкрий **Ескадрилья → Копіювати** й надішли посилання другу. Він введе свій позивний і натисне **Приєднатися до польоту**. Або виберіть «У мене є код» і впишіть шість символів.
3. Біля літаків видно позивні; на мінімапі й великій мапі (**M**) видно кольорові стрілки. Особисті штемпелі зберігаються на пристрої, спільні для кімнати рахує сервер.
4. **W/S** уперед/назад, **A/D** поворот, **Q/E** боком, **пробіл/Shift** висота, **C** камера, **T** день/захід/ніч, **R** на старт. На телефоні діють два аналогові джойстики. Соло не потребує сервера після завантаження сторінки.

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


## City release QA / rebuild
- `npm test` checks network compatibility, rooms, shared stamps, real elevation changes along mapped roads and POI provenance.
- `node tests/city-browser.cjs [public-url]` exercises the live walk/air selector, plane speeds, day/night, journal and two genuine simultaneous mobile touch inputs in separate browser profiles. `node tests/street-walk.cjs [public-url]` exercises a slope, collision against the mapped shop outline and relative auto/eco costs. These use optional Playwright; see installation notes above.
- `docs/terrain.js`, `ground.webp` and `places.js` are bundled with the static page. To reproduce those assets: install GDAL Python bindings, SciPy, NumPy and Pillow; download the GLO-30 GeoTIFF linked in SOURCES; run `python3 tools/build-world.py N49_E023.tif data/public-pois.json`. Source road names and marked crossings in `docs/streets.js` are OSM-derived.
- Network wire format remains protocol 1. Older clients ignore the optional eighth pose field; current clients send **above-ground altitude** and a validated civilian rig. The server uses building polygons for walking checks and still owns the room stamp set.
