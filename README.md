# Mind the Fibre

[Play in your browser](https://cduggn.github.io/rays-plant-hire/)

Choose **Atlantic coast** to walk the headland with Moss at blue hour. Click the ground to walk, drag to look around and press **H** to call him. Choose **Free roam** to drive straight out of the yard.

![In-game view of Ray and Moss on the Atlantic coast](art/atlantic-gameplay.png)

Ray starts in Charlestown, Co. Mayo with a 2.7-tonne Lu Gann mini digger, a High Lough 4×4, a trailer and €1,850. Pick **Job board** and take any of the ten contracts. The numbers suggest a route. The next unfinished job is highlighted. To see the airliner circle and land, pick **Last flight into Knock**.

## Your first morning

1. Choose **The back site**. The first clump of briars is already within reach. Hold **Space** until the bucket clears it. Move along the footprint with **W**. The green ring shows when the attachment can work.
2. Hold **X** to line up the next cut or steer by hand. Keep **Space** down to work as soon as the bucket reaches the mark. On touchscreens, use **Line up** and **Work**.
3. Try the trench in front of the Sarsfields stand and the hedge at Aghamore. The hydraulic grab needs two moves per section. Lift the log or barrier and set it down on the next mark. The apron and Croke Park each need a return pass.
4. Spend the proceeds in **My fleet**. A hired tool costs 15% of its purchase price per job, deducted at payment. Buy it to keep it. Larger machines work faster and reach further. Upgrade the tow vehicle if you want to move a heavier digger yourself.

## Off the plan

The stakes tell you where the customer wants the work. You can dig elsewhere. Point the bucket at the ground, click once, swing the cab and right-click to empty it. Tip soil back into a hole to fill it. Step down and inspect the cut at close range. Choose **Walk the finished site** on the invoice to take a last look.

Two teams are playing at Fr O’Hara Park. Watch the stand when you swing the bucket. A strike can bring it down. There are 27 destructible structures across the map. Each demolition costs up to €750 and leaves a job owing. The next contract pays nothing, even with a survey bonus. The club will let you collect its cones instead. More damage on an unpaid job leaves another shift owing.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Drive and steer | WASD, arrows or click **Steering pad** and drag the stick |
| Walk, run, jump | Click the ground or use WASD, hold Shift, press Space |
| Step out or enter a nearby cab | E or the yellow button |
| Call Moss, inspect nearby work | H, F or right-click on foot |
| Work on green, line up | Click once or hold Space, hold X |
| Dig manually, tip soil | Q, G or right-click |
| Swing the cab independently of the tracks | U and O, then C to realign |
| Extend or retract, raise or lower, open or curl | Wheel or I and K, R and F, square brackets. **Arm controls** has clickable levers |
| Change view, turn, zoom | V, drag, scroll with Shift held in the digger or scroll normally outside it |
| Daylight or blue hour, work lights, hide or show display | Y, L on the ground, Z |
| Switch vehicles or fit an attachment | Tab or the steering wheel icon |
| Couple trailer, load or unload plant | T, B while stationary in a tow vehicle |
| Map, job board, horn, cab radio, pause | M, J, H, N, Escape |

On phones, use the steering pad, action buttons and wheel menu. Landscape gives a wider view. The game saves purchases, completed jobs, surveys, discoveries and outstanding penalties in this browser when storage is available. Starting a new site resets the positions, cuts and buildings.

## Fly from Knock

Hold **W** on runway 08 to take off. Use **A** and **D** to bank, **R** and **F** to change height, and **V** to look straight down. Fly within 210 game metres of a job and press **Space** to survey it. **J** opens that job with a €300 bonus. **L** brings the plane back to Knock. You can also find a county coach in the yard. The tricolour on the title screen rewards persistence.

## Display and testing

The game starts in 3D when WebGL 2 is available. If 3D fails to load or the browser loses graphics access, the same job continues in an overhead view. [Play without WebGL](https://cduggn.github.io/rays-plant-hire/?view=plan) to go straight to that view. It uses the same saves, tools and controls. V changes map scale and orientation in place of cab cameras.

**Settings** includes three render budgets and a performance display. [Graphics and frame times](PERFORMANCE.md) explains what the numbers mean. The [reference notes](REFERENCES.md) cover the fictional geography, source photos, news references and credits.

The site uses static files. Serve the repository root with `python3 -m http.server 8247 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8247/). The game needs no build or sign-in. Run `npm test` with Node.js. For browser tests, install the development dependencies with `npm install` and `npx playwright install chromium`, then use `npm run browser` followed by `node test/mobile.mjs` and `node test/offscript.mjs` while the server is running. Set the URL environment variable to test a hosted copy.

Run `CHROME=1 node test/startup.mjs` to simulate graphics loss and an unavailable 3D module in a temporary Chrome profile. Use `CHROME=1 NO_WEBGL=1 node test/play.mjs` to play all ten contracts with WebGL disabled in the test browser.

The [original development log](decisions.tsv) covers the first 48 iterations. The [refinement log](refinements.tsv) covers 30 further changes and their checks.
