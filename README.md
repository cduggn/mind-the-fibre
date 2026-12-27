# Ray’s Plant Hire

[Play in your browser](https://cduggn.github.io/rays-plant-hire/)

Start in Charlestown, Co. Mayo with a 2.7-tonne Lu Gann mini digger, a High Lough 4×4, a trailer and €1,850. Pick **Job board** and take any of the ten contracts. The numbers suggest a route. The next unfinished job is highlighted. To see the airliner circle and land, pick **Last flight into Knock**.

## Your first morning

1. Choose **The back site**. The first clump of briars is already within reach. Hold **Space** until the bucket clears it. Move along the footprint with **W**. The green ring shows when the attachment can work.
2. Hold **X** to line up the next cut or steer by hand. Keep **Space** down to work as soon as the bucket reaches the mark. On touchscreens, use **Line up** and **Work**.
3. Try the trench in front of the Sarsfields stand and the hedge at Aghamore. The hydraulic grab needs two moves per section. Lift the log or barrier and set it down on the next mark. The apron and Croke Park each need a return pass.
4. Spend the proceeds in **My fleet**. A hired tool costs 15% of its purchase price per job, deducted at payment. Buy it to keep it. Larger machines work faster and reach further. Upgrade the tow vehicle if you want to move a heavier digger yourself.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Drive, steer or walk | W A S D or arrow keys |
| Work, line up | Hold Space, hold X |
| Reach, lift | I and K, R and F |
| Cab, chase and overhead cameras | V |
| Look around and centre the view | Drag, then press C or double-click |
| Step out or enter a nearby vehicle | Stop and press E |
| Switch vehicles or fit an attachment | Tab |
| Couple the trailer, load or unload plant | T, B while stationary in a tow vehicle |
| Map, job board, horn and pause | M, J, H and Escape |

On phones, use the steering pad, the action buttons and the wheel menu. Landscape gives a wider view. The game saves purchases, completed jobs, surveys and discoveries in this browser when storage is available. A new job resets positions. Work in progress is not saved.

## Fly from Knock

Hold **W** on runway 08 to take off. Use **A** and **D** to bank, **R** and **F** to change height, and **V** to look straight down. Fly within 210 game metres of a job and press **Space** to survey it. **J** opens that job with a €300 bonus. **L** brings the plane back to Knock. You can also find a county coach in the yard. The tricolour on the title screen rewards persistence.

## Display and testing

Use a WebGL 2 browser with hardware acceleration. **Settings** includes three render budgets and a performance display. [Graphics and frame times](PERFORMANCE.md) explains what the numbers mean. The [reference notes](REFERENCES.md) cover the fictional geography, source photos, news references and credits.

The site uses static files. Serve the repository root with `python3 -m http.server 8247 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8247/). The game needs no build or sign-in. Run `npm test` with Node.js. For browser tests, install the development dependencies with `npm install` and `npx playwright install chromium`, then use `npm run browser` and `node test/mobile.mjs` while the server is running. Set the URL environment variable to test a hosted copy.

The [development log](decisions.tsv) records 48 iterations across gameplay, vehicles, scenery and verification.
