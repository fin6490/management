# The Meridian

(Formerly High Roller.) A casino story game in three levels, with table games and a career mode. Open `index.html` in any modern browser: no install,
no build step, no internet needed. Everything runs from local files.

## Install on your phone

The Meridian is an installable web app: once it's hosted, add it to your home screen and it runs
full-screen and offline like a native app.

1. Host it with GitHub Pages: in the repo go to **Settings → Pages**, set **Source** to *Deploy from a
   branch*, pick `main` and `/ (root)`, and save. After a minute it's live at
   `https://<your-github-username>.github.io/<repo>/casino/`.
2. Open that link on your phone.
   - **iPhone (Safari):** Share button → **Add to Home Screen**.
   - **Android (Chrome):** ⋮ menu → **Install app** (or **Add to Home screen**).
3. Launch it from the icon. After the first launch it works with no connection.

Saves live on the phone. Export a backup from **☰ → Export save file** now and then.

## Games

| Game | Side bets / progressive |
| --- | --- |
| Blackjack (6 decks, splits, doubles, surrender, insurance) | Perfect Pairs, 21+3, Blazing 7s jackpot |
| Ultimate Texas Hold'em | Trips, Pocket Bonus, Hold'em jackpot |
| Mississippi Stud | 3-Card Bonus, Stud jackpot |
| Three Card Poker | Pair Plus, 6-Card Bonus, Mini Royal jackpot |
| Let It Ride | 3-Card Bonus |
| Baccarat (2.5% commission or EZ; Player natural 9 pays 6:5) | Player/Banker Pair, Dragon 7, Panda 8, Four of a Kind jackpot |
| Craps (come-out 12 pushes Pass) | Odds up to 100x, come bets, place bets, true-odds props, Fire Bet, All/Tall/Small |
| Roulette (American, European, French; House Zero refunds) | Inside and outside bets |
| Casino War (a war win pays both bets) | Tie / suited tie |
| Crazy 4 Poker (best four of five; the Salon only, and Level 2's Meridian) | Super Bonus up to 200:1, Queens Up |

### Crazy 4 Poker

You and the dealer each get five cards, and the best four play.
- **Betting:** an equal Super Bonus bet goes out with your Ante. Then you fold, play 1x, or play 3x
  with a pair of aces or better.
- **The dealer** needs king high to qualify. If it doesn't, the Ante pushes and the Play bet still
  goes against the dealer's hand.
- **Super Bonus:** a straight or better pays whatever the dealer has: Four Aces 200, Straight Flush
  50, Four of a Kind 40, Flush 5:2, Straight 3:2. Otherwise it pushes when you beat or tie the dealer.
- **Queens Up** is an optional side bet on your own hand and returns 99.9%.
- **Odds:** the main game returns about 101.5% of the Ante with the simple strategy, which Doc's
  hint shows: 3x with aces or better, 1x with any pair or K-Q-8-4 and up, fold the rest.
- **Where to play:** in the dream it's only dealt at the Monte Royale Salon Privé. In the waking
  world it has its own table on the Meridian floor.

### Player-friendly odds

Every main game is tuned so a player using good basic strategy has the edge, or at worst breaks even:

| Game | House rule or paytable | Return |
|---|---|---|
| Blackjack | Blackjack pays 2:1 at every table | 101.5–102% (by venue rules) |
| Roulette | House Zero: when a zero hits, every losing bet comes back | 100% on any bet off the zeros |
| Craps | Come-out 12 pushes Pass and wins for Don't Pass; Field pays 3x on 2 and 12; place bets at true odds | Pass 101.4%, Don't 101.4%, Field and place 100% |
| Baccarat | 2.5% commission (2% in the Salon); Player natural 9 pays 6:5; Tie 9.5:1; EZ three-card 7 pays half | Player 100.5%, Banker 100.1–100.3%, Tie 99.9% |
| Casino War | Winning a war pays the original bet too | 101.1% |
| Ultimate Texas Hold'em | Blind: Straight 3:2, Flush 2:1, Quads 12:1 | about 101.3% |
| Mississippi Stud | Full House 12, Flush 8, Straight 6 | about 100.8% |
| Let It Ride | Straight 6, Trips 4 | about 101.3% |
| Three Card Poker | Ante Bonus: Straight 2, Trips 5, Straight Flush 6 | 100.3% |
| Crazy 4 Poker | Super Bonus: Flush 5:2, Straight 3:2 | about 101.5% |

The poker games' figures come from `tools/main-odds.js`, a simulation of millions of hands with the
same strategy the hints teach (accurate to about ±0.3%); the rest are exact.

The side bets use paytables no real casino would offer. Most return 98.5–100.6%, and craps props
pay true odds. Progressive jackpots start a little under break-even; each one goes positive once its
meter climbs past a certain point (the Jackpot Tracker item shows the live return). The figures come
from an exact calculation, not a simulation:

```
node casino/tools/odds.js   # prints every return-to-player and regenerates js/rtp.js
```

Edit `js/paytables.js` and re-run the script to rebalance anything.

## Career mode

Uncle Sal left you a silver dollar and a **$500,000 marker** owed to Vinnie "The Vig", a loan shark.
You start with $500 outside the Starlite Motel and work up from The Rusty Spur through the
Riverboat, the Gilded Palace and the Monte Royale Salon Privé. Better venues have higher limits and
better rules (S17, surrender, bigger craps odds, single-zero roulette, lower baccarat commission).

### Sal's marker

The marker charges no interest as long as you pay Vinnie every week.

- **Weekly payments.** The amount grows as you come up in the world:

  | Chapter | Weekly payment |
  | --- | --- |
  | 1 | $1,500 |
  | 2 | $3,000 |
  | 3 | $10,000 |
  | 4 | $30,000 |
  | Legend | $60,000 |

- **Chapter one** ends when you make the first payment.
- **Paying more.** Anything over the weekly amount comes off the marker.
- **Missing a payment.**
  - Nico takes 30% of your wallet.
  - Three weeks' payments go on the marker.
  - You get a strike. Three strikes ends the career.
- **Where to see it.** The status screen shows how much is left and what's due this week. Vinnie's
  loan counter has a **Pay this week** button.
- **Achievements.** Like Clockwork for ten payments on time. Free and Clear for paying off every
  cent.

### Walking around

The game is a top-down town you walk around. Use the arrow keys or WASD (the on-screen pad on a
phone), **Space / A** to talk, sit down or buy, and hold **Shift / B** to run.

- **Old Town**: The Rusty Spur, Mel's Diner, the Quik-Stop, the Starlite Motel, Vinnie's Pawn &
  Loan and Lucky Strike Outfitters.
- **Riverfront**: Lucky Lou's Riverboat at the east dock, the Grand Hotel and Downtown Apartments.
- **The Strip**: The Gilded Palace and the Monte Royale.
- **Lucky Park** and **Prime Cut Steakhouse** to the south.

Walk through a door to go in. Inside a casino, walk up to a dealer and press A to sit down at that
table; the bar is on the left wall, with a bartender behind it in every casino (Dolores, Skip,
Vivienne, Mr. Ash), and the story characters are on the floor. Each casino has its own back wall
(wanted posters and longhorns at the Spur, portholes and a ship's wheel on the Riverboat, gilt
paintings and drapes at the Palace, dark panelling and sconces in the Salon), rugs under its tables
and warm light pooled over them. The Spur has a jukebox: a dollar a song changes what the band
plays (honky-tonk, doo-wop, lounge jazz, slow noir or ragtime).

Every other building has an inside too, each with its own staff, locals and things to poke at:

- **Mel's Diner**: order at the counter, eye the pie case, play the jukebox and look at the old photo on the wall.
- **Quik-Stop**: snacks and drinks at the register or the cooler, today's paper and $5 scratch cards
  (three matching symbols wins).
- **Starlite Motel**: the front desk rents a room for the night; the lobby has an ice machine,
  vending machine, Sal's old Room 7 and your own Room 12.
- **Vinnie's Pawn & Loan**: the loan counter, cases of pawned treasures, and Vinnie himself leaning
  on the safe. Ask him for an **errand** (lean on the safe with him, or ask in his chat): carry something
  across town, two a day. Most pay ($250 to $1,000+, more in later chapters); about one in four goes
  wrong and costs you. Run five and he gives you the key to the door that says KNOCK. THEN LEAVE.:
  **Vinnie's back office**, a secret room. His desk and his ledger (turn it over while he's on the shop
  phone and you might read what he did to Sal; get caught and it's $10,000 on the marker), the big
  safe, a racehorse that came last in 1979, a photo of him and Sal, and his phone: the **big errands**,
  once a day, for real money and real risk.
- **Lucky Strike Outfitters**: Rosa's counter, the racks, the showroom car and a full-length mirror.
- **Grand Hotel**: reception (a suite for the night), the lobby fountain, piano and elevator.
- **Downtown Apartments**: the mailboxes, your own front door once you rent a place, and the elevator.
- **Prime Cut Steakhouse**: the maître d', the lobster tank, and the **wine cellar** down the stairs
  behind his desk. Philippe opens it to regulars (dine there three times) or for a $250
  consideration. Inside: wine racks and casks, a tasting table (a glass of the good stuff, $40), the
  bin book (the postcard trail's bin is down here), and his **deliveries**: a case of wine across town,
  once a day, a safe little errand.

The rooms fill the screen when you walk in (a small room is drawn bigger), with boards that run in
rows, carpets with a pile, panelled walls under a cornice, pools of light from the ceiling and a
shadow under everything that stands on the floor. Each has something on its walls: windows and a
clock and a pink EAT sign at Mel's (and stools at the counter), LOTTO and 2 FOR $3 posters at the
Quik-Stop, the key board and a lobby sofa at the Starlite, a LOANS sign and guitars at Vinnie's,
sconces and paintings at Rosa's and the Grand (sofas in the lobby), a notice board and a bench at the
Apartments, a wine rack at Prime Cut (chairs at its tables).

Out on the street there's a newsstand, an ATM, a phone booth and the Lucky Park duck pond, and the
main roads are signposted. Tap 🗺️ (or press **M**, or ☰ → Town map) for a map of the whole town
with everywhere labelled and a marker where you're standing.

### Messages and nights

Story news (a new chapter, new evidence, a keepsake, a whisper, a side job paid, Sal's marker cleared)
stays on screen until you tap it, with a "tap to close" under it, so you can't miss it while you're
walking; no more than three at a time, and the rest wait their turn. Achievements and friendships
stay eight seconds (tap to clear them sooner), and everyday messages slip away after three.

Going to bed fades to a night sky with the clock running on from bedtime to morning (a tap skips
it), then the morning summary. A nap gets a short one. Pass out, from drink or from running out
of energy, and the screen simply goes dark ("Everything goes dark… You come round: somewhere
outside"), so it's clear what happened before you find out where you woke up.

### Work, when the tables have been cruel

- **The Rusty Spur's staff board** (the notice by the bar, or ask Dolores): a shift behind the bar,
  two a day, taking hours and energy like anything else. You start as a glass collector ($60 for two
  hours) and every few shifts move up: barback, bartender (tips), floor manager, night manager
  ($1,300 a shift), and every chapter adds a fifth to the pay. Achievement: On the Clock.
- **Pool at the Spur**: the table in the corner, against the regulars, from Hank ($20, can't aim) to
  The Professor ($500, chapter 3). Same game as Level 2's: touch the table to aim, ◀ ▶ for fine
  aim, set the power with the slider and Shoot (or arrow keys and Space). The pockets are generous.
  Achievement: Pool Shark (beat five).
- **Errands** for Vinnie and Philippe (above).
- **Small businesses** you can buy from day one in Lucky Strike Outfitters → Investments, each paying
  every morning: a shoeshine stand ($800, $45 a day), a hot dog cart ($2,500, $130), vending machines
  ($6,000, $300); from the Riverboat chapter a laundromat ($15,000, $650) and a taxi medallion ($40,000,
  $1,500).

### Hunger, thirst and energy

Three bars drain as you walk and play. If any of them is empty you can't deal a new hand, and if
energy runs out while walking you pass out on the street (and someone goes through your pockets).

- **Eat and drink** at Mel's, the Quik-Stop, the steakhouse or any casino bar. Casino bars comp
  drinks once you've wagered 20x the table minimum that day.
- **Tiredness.** After about eight hours awake you start to get tired, and the end of your energy
  bar turns striped. Food and coffee can only refill the unstriped part; only sleep gives the rest
  back. By the small hours there's almost nothing left to refill, so plan to be in bed.
- **Caffeine** (coffee, soda, energy drinks, espresso) shares one tolerance for the day: the first
  two work fully, then each one does half as much, and past five you just get the jitters. The menus
  show what each drink is actually worth to you right now.
- **Sleep** to end the day. Where you sleep matters:
  - the Starlite Motel ($25) keeps you sharp for about 8 hours
  - your apartment for 9 hours
  - the Grand Hotel ($350) for 10 hours, and you wake with extra energy
  - the penthouse for 11 hours
  - a park bench is free but risky, and you wake up already tired
  
  Sleeping compounds loan interest, charges rent and pays your players club cash-back.
- A hand at the tables takes about four minutes of game time, so a full day is roughly 200 hands.

### Mood, drinks and the degen meter

A fourth HUD bar with a face tracks your **mood**. It drifts back toward "getting by" over the day.
These lift it:

- a good night in a real bed (the better the room, the bigger the lift)
- restaurant meals and pie
- a drink or two
- big wins and winning days

These wear it down:

- debt keeping you up at night
- hangovers and going hungry, thirsty or exhausted
- losing streaks
- sleeping rough

A happy player tires more slowly. A miserable one tires faster.

- **Booze** (beer, whiskey, cocktails, champagne) raises your **buzz**. You go from Merry to Tipsy,
  then Drunk, then Hammered. The first couple of drinks cheer you up, but after that they stop
  helping and start hurting.
  - Merry steadies your darts arm a touch.
  - Tipsy makes the screen sway.
  - Drunk drops the dealer hints, makes your darts wobble, and gets you turned away by the bouncers
    at the Gilded Palace and the Salon.
  - Drinking too much makes you black out. You wake up the next morning somewhere random outside in
    town (in a flowerbed, on the dock, in a doorway), with no idea how you got there and a lighter
    wallet.
  - Water and food sober you up, and buzz wears off by the hour.
  - Going to bed with a big buzz means a hangover in the morning.
- **Coffee.** Four caffeinated drinks in a day make you jittery: the HUD shakes, your mood dips and
  your darts get worse. Three or more coffees in a day also spoil that night's sleep.
- **The degen meter** rises when you play recklessly:
  - betting a big share of your bankroll
  - chasing losses
  - playing drunk or exhausted
  - playing the 3 AM session
  - gambling on the day you borrowed

  It cools off overnight. Your title goes Recreational → Regular → Grinder → Degenerate → Full Degen.
  The status screen shows all three gauges and what moved your mood lately. The end-of-day summary
  explains the night's changes.
- **The Degen Diaries.** Lonnie in town keeps a diary of legends. Start a page with him, then:
  - chase a loss back to even
  - win a hand while tipsy
  - play a hand between 4 and 6 AM
  - win with half your roll on one hand

  Do all four for $2,500 and the "In the Book" achievement.
- New achievements cover living well, rock bottom, your first hangover, the coffee jitters, a full
  degen and a clean week.

### People in town

- **Story characters** follow the chapters: Dolores (the Spur's bar), Doc (the Riverboat), Lucky Lou
  (the dock), Vinnie (inside his pawn shop), Nico (only when you're behind on a payment), Margot
  (the Palace) and Kessler (the Salon). A gold **!** marks them. Some offer side jobs for cash and
  swagger.
- **Rival gamblers** (red **♦**): Tex Calhoun, Mei "The Calculator" Lin, Baron von Hollow and Rico
  Suave each have a bankroll and a personality. Every day they show up at a different casino or
  around town, and they sometimes sit down at your table, bet alongside you and talk trash.
  ☰ → Status shows who's ahead.
- **Dealers** have names and personalities that fit their casino. Tap the 💬 button with the
  dealer's name at any table to chat; they know the table's rules and how your sitting is going.
- **Talk to anyone in your own words** with Claude. See [AI chat](#ai-chat) below.

### Friends

Dolores, Doc, Lucky Lou, Mick, Sparky and Margot each keep a friendship level with you:
Stranger → Acquaintance → Friend → Close friend → Family. The hearts in their chat window show
where you stand. You earn friendship by:

- stopping to talk (once a day)
- buying them something they like, such as Dolores's good bourbon or Doc's pie and coffee (once a
  day; the price grows with the story)
- finishing their side jobs
- hearing their whispers

Once they're your friend they treat you better:

| Person | Friend | Close friend |
| --- | --- | --- |
| Dolores | Spur drinks on the house | Shifts pay half as much again |
| Doc | You wake up in a better mood | The degen meter cools twice as fast |
| Lou | Paddlewheel Lounge drinks free | Lounge food free too |
| Mick | Steadier darts arm | Steadier still |
| Sparky | +$100 a day in slot tech tips | +$300 a day |
| Margot | Palace drinks free | +5 swagger |

Every Friend level also adds swagger, and so does every Close friend level. Friends open up in AI
chat, and each one has a personal side job that only appears once you're friends (the chat shows
🔒 until then). The status screen lists everyone you know. Achievements: Regular, Inner Circle and
Family.

### Side jobs

| From | Job | What to do |
| --- | --- | --- |
| Dolores | Twenty-One at the Spur | Win 15 blackjack hands at the Spur |
| Dolores | Big Night | Finish a day $5,000 up |
| Dolores | The Back Room | Refit the Spur's poker room |
| Dolores (friend) | Dolores's Night Off | Cover three of her bar shifts |
| Doc | Doc's sweet tooth | Bring him cherry pie |
| Doc | Three Card Monte | Win Pair Plus with a straight or better |
| Doc | Cash in the Back | Finish in the money in a Back Room tournament |
| Doc (friend) | A Letter for Lou | Carry his letter to Lou |
| Lou | Hot shooter | Make three points on one shooter |
| Lou | The Hard Way | Win a hardways bet |
| Lou (friend) | Storm Watch | Play 20 Riverboat rounds between 10 PM and 4 AM |
| Vinnie | Tex owes Vinnie | Beat the table while Tex is there |
| Vinnie | Vinnie's Number | Hit 17 straight up at roulette |
| Margot | Humble the Baron | Win three hands against him |
| Margot | Royal Treatment | Win UTH Trips with a flush or better |
| Margot (friend) | The Banker's Daughter | Win five Banker bets at the Palace |
| Mick | Darts ladder | Four darts jobs, ending in the Golden Arrow |
| Mick (friend) | Bar Legend | Win three darts money matches in a row |
| Sparky | Slots ladder | Four slots jobs |
| Sparky (friend) | Field Survey | 50 spins in each of three casinos |

Finish ten side jobs for the Odd Jobs achievement.

**After the story.** Once the dream's story has an ending and you go back to the town, Kessler is
gone and everyone you know has one more thing to ask (`js/afterstory.js`):

| From | Job | What to do |
| --- | --- | --- |
| Vinnie | Victory Lap | Win a round in every casino in town |
| Vinnie | Going Legit | Own two businesses that pay you every night |
| Margot | The Charity Gala | Finish a day $25,000 up at the Gilded Palace |
| Margot | A Seat at the Table | Buy a stake in the Palace or the Grand Hotel |
| Lou | The Last Run of the Season | Play 40 rounds on the Riverboat |
| Doc | The Final Table | Win a Back Room poker tournament |
| Doc | High Roller | Win the High Roller or Super High Roller |
| Mick | Joost Wants a Rematch | Win the Golden Arrow again |
| Mick | Maximum! | Throw a 180 |
| Sparky | Lost Property | Find all seventeen fragments |
| Dolores | Everybody's Here | Become good friends with five people in town |
| Dolores | Sal's Wake (For Real) | Put $20,000 behind the Spur's bar for the party |
| Sal | Sal's Last Secret | Get Room 7 at the Starlite opened (Darlene's price is Mel's cherry pie) |
| Sal | The Combination | Open the lock behind the Spur's longhorns |
| Sal | The Seventeen Club | Go down the stairs and find Sal at the bottom |

**Sal's Last Secret** (`js/salquest.js`) is the one job that opens a room you've never seen. Sal is
behind the Spur's bar after the Justice or Double-Cross endings (at Mel's counter if you took
Kessler's place). Room 7 holds a key and a note: "The year I won it all. The room I hid in. The
number I never stopped betting." The note doesn't give the numbers; the town does (the Golden
Arrow photo at Mel's, Darlene, and every 17 you've seen). The three dials behind the longhorns open
a door to the **Seventeen Club**, a 1926 speakeasy under the Spur: a mahogany bar (Sal's coffee is
free, his rye is $17), a player piano that changes the music, a wall of old photographs, Sal's safe
($17,000 and his pocket watch, once he's shown you round) and a **faro** bank. Faro: put chips on
any of the thirteen cards; each turn the first card drawn loses and the second wins (even money),
a pair splits (the bank takes half), and with three cards left you can call their order for 4 to 1.
The beads show how many of each rank are left.

### The Seventeenth Card

The story is a four-act mystery about what happened at Sal's last game. ☰ → Case file (or 🔎 on
the map) holds the case board: clues, statements and a timeline.

1. **The Last Hand.** Follow clues from Dolores and Doc, crack Sal's lockbox at the Starlite Motel
   and the cipher inside, get a frightened dealer to talk by showing him the right evidence, and
   accuse the culprit with the right method and proof.
2. **The Ledger.** Take statements around town and break them by presenting the evidence that
   contradicts them. Who you trust and what you keep (or burn) are remembered.
3. **The Code.** Eight digits open Kessler's vault. Each pair is hidden in a different puzzle: a
   coin, a bead road, Sal's last dice, and a stacked shoe you have to read 17 cards deep.
4. **The Invitational.** A $100,000 buy-in night at the Salon. Beat Kessler heads-up, open the
   vault, and choose what to do with what's inside. There are four endings. Bringing Kessler to
   justice pays about as well as taking his empire: a $5,000,000 whistleblower's reward and a
   court-appointed trusteeship of the Monte Royale worth $300,000 a day.

Rivals have their own arcs too: challenge any of them to a heads-up blackjack match from their
chat window.

**The Seventeen Postcards.** Once Oscar talks, postcards signed only "17" start reaching you.
- Each one is a different puzzle that points somewhere in town: a jukebox, a pawn ticket, a wine
  bin, a piano.
- Each one you solve gives up a keepsake from Sal's life and the next card.
- The trail ends with a tape Sal recorded for you. It only plays once you know the truth about him.
- Postcards and keepsakes live in the case file's **Postcards** tab, with a nudge if you're stuck.

### Whispers

Some people in town are holding a secret they'll only share once they trust you. These secrets are
called whispers.

- **Needs AI chat.** Each whisper needs AI chat switched on. None of them are needed to finish the
  story.
- **Where to find them.** The case file's **Whispers** tab lists who is holding something back,
  with a lead (never the exact question). Some only show up once the story has reached them.
- **They ask you back.** Bring the subject up in your own words and they won't just tell you: they
  ask you something first, and only someone who has done the legwork knows the answer (a time on a
  receipt, a name in the police report, an engraving on a chip). Answer well and they open up. Once
  you've raised it, the Whispers tab shows the question you were asked.
- **What you get.** Each one is a piece of the town's past, plus some cash or a perk. Perks include:
  - $500 off your debt
  - free pie at Mel's for good
  - a steadier darts arm
- **Achievements.** Good Listener for your first whisper, All Ears for all nine.
- **How the game checks it.** The game follows the conversation itself, from what you type: whether
  you've raised the subject, and whether your answer is right. Before each reply the character is
  told where things stand, and the secret only counts once you've answered every question, so you
  can't trick someone into handing it over.

### Fragments

Seventeen small things are hidden around the town and inside the buildings: a child's drawing, a
theatre ticket, a recipe card, a cassette and more. They don't belong in the dream.

- **Finding them.** Every few seconds a hidden item gives off a faint glint. Stand next to it and
  press Space (or tap ✋) to pick it up. There are seven in town and one in each casino and room.
- **Where they're kept.** The **Fragments** panel on the Status screen lists what you've found.
- **Achievements.** Something Familiar for your first, Remember for all seventeen.
- **What they're for.** Each one has a torn square of a photograph taped to the back. In Level 2
  you put them together.
- **Asking around.** Once you've woken up (reached Level 2) and gone back to sleep, the people of the
  dream seem to know you're looking. Ask anyone in the chat window and they'll point you to one you
  haven't found: the building it's in, or what it's near outside (*"I saw a seashell in the grass not
  far from the Quik-Stop"*). With AI chat, just ask them about lost things, the photograph or
  anything that doesn't belong; without it, use the **🧩 Ask about the lost things** button.

### Your file

☰ → Your file lets you tell the town a few real things about yourself: first name, hometown,
birthday, your drink, and so on. All of it is optional. Characters use it: Dolores pours your
usual, Sal's postcards use your name, Kessler reads out his dossier on you at the final table, and
your real birthday throws a party at the Spur. It's stored only in this browser, never in save
files or exports. When AI chat is on, it is sent to Claude with each message so characters can
use it.

The town also knows about your betting-tool projects in this repository: the Auto-Dice
progression simulator, the Betfair value-betting bot and the Value & Reload Finder. Kessler's
dossier brings them up, Mei, Tex and Rico needle you about them at the tables, the Lucky Ledger
runs the odd story about a local tinkerer, and your laptop is open in **Room 12** at the Starlite
Motel. Untick the box in Your file to turn this off.

### Your look

New careers start at the mirror: pick your skin tone, hairstyle and colour, facial hair, glasses,
shirt and trousers, and which of your bought outfits, hats, shades and chains to wear. It changes
your walking sprite and your portrait. Change it any time at the full-length mirror in Lucky Strike
Outfitters or from ☰ → Your look.

Everyone in town has a drawn portrait now instead of an emoji (story characters, rivals, staff,
regulars and locals), and each table game has its own drawn crest on its sign and in the table
header.

### The Back Room (poker)

From the Riverboat chapter on, Dolores has a side job: buy the Back Room Refit (Lucky Strike Outfitters →
Investments), tell her, and a door opens behind the Spur's jukebox straight away. Inside are real no-limit hold'em tournaments:

| Tournament | Buy-in | Field | Notes |
| --- | --- | --- | --- |
| Back Room Sit & Go | $100 + $10 | 6 | One table, top two paid. A soft game |
| Nine-Handed Turbo | $1,000 + $100 | 9 | Top three paid. Mostly amateurs |
| The Spur Daily | $5,000 + $500 | 27 | Three tables |
| The Tenth-Day Major | $50,000 + $5,000 | 45 | Every tenth day, from the Palace chapter |
| High Roller | $500,000 + $25,000 | 18 | From the Salon chapter |
| Super High Roller | $5,000,000 + $100,000 | 9 | After the story ends |

**How good they are.** The cheap games are easier. The $100 sit and go (and the Thursday Game in
Level 2) is full of people who came for a drink: mostly calling stations and rocks, a nit, the odd
wild man, never a shark or a regular; they don't study how you play, bluff far less, and their sense
of their own chances can be well off, so they call with too little and fold too much. The $1,000 turbo is in between
(the odd regular, a little adjusting, smaller mistakes). From the Spur Daily up it's the full range,
and the good ones adjust to you.

**Who you're playing.** Every opponent has a personality:

| Personality | How they play |
| --- | --- |
| Nit | Hardly plays a hand |
| Rock | Tight and passive; a big bet means a big hand |
| Tight-aggressive regular | Solid, aggressive play |
| Loose-aggressive | Plays lots of hands and pushes them |
| Calling station | Calls you down with anything |
| Maniac | Raises everything; bets biggest when bluffing |
| Trapper | Slow-plays monsters and check-raises |
| Shark | Balanced, and adapts to you |

The rivals have their own versions: Tex is a wild cowboy who tilts, Mei is a calculating shark, the
Baron is a stiff aristocrat and Rico is a showman.

Opponents mix their play:
- continuation bets and second barrels
- semi-bluffs with draws
- slow-played monsters and check-raises
- floats and bluff-raises
- bet sizes that vary from player to player

They respect bets, folding more against bigger ones.

**How to read them.**
- **Stats.** After six hands each seat shows a quick read, for example **45/20 LAG**: plays 45% of
  hands and raises 20%. Rock, Passive, Reg, Fish and LAG describe how they play. Table talk spells
  it out.
- **Table talk.** Players react to the actual hands.
  - **After a pot nobody called:** if you folded, the winner may show their cards (the loose ones
    love to show a bluff) or say what they had. If you bet someone off a hand, they may tell you what
    they laid down. What they say is only as honest as they are: nits mostly tell the truth, and
    sharks and maniacs lie.
  - **In AI chat:** they know the hand in play (the board, the pot and every action so far) and
    their own cards, which they won't honestly reveal while the hand is live. They also remember
    the last hand: what they held, whether you folded to them, and what they claimed, true or not.
  - **Your play:** they know your stats at the table, so ask what they had, needle them, or try to
    talk them out of a call.
  - **Folding face up:** now and then a player who folds to a bet lays their cards down face up,
    to show you it was a real laydown or that they had nothing. That one is always the truth.
  - **Show or muck:** at showdown the best hand is turned over, and so is any hand that's all in or
    could still win a side pot. A hand that's beaten can go into the muck unseen ("mucks"), unless
    its owner likes to show.
  - **Reads:** talk to someone who's still in the hand (💬 Table talk) and, more often than not,
    you notice something while they answer: they go very still, or talk too fast, or keep glancing
    at their stack. It reads as strength or weakness, and it's right as often as that player is
    honest. Sharks and actors fake it, and the read says so. The AI plays the same tell in its reply.
- **Short stacks.**
  - **Calling a short all-in:** if everyone left is all-in for less than the bet, you only have to
    match what they put in. If the big blind went all-in for 30 when the blind is 50, you're asked
    for 30, or nothing if you've already put it in.
  - **Shoving:** players with fewer than 12 big blinds shove or fold, and shove wider the shorter
    they get. At 10 big blinds they shove only good hands; at 3 they shove nearly anything.
  - **Calling an all-in** is decided on equity against pot odds. A big blind with a few chips
    left calls with anything, and a big stack calls a short shove with A-7 but folds 7-2 to a big
    one.
- **Quick bets.** One tap bets a standard size, and each button shows the amount:
  - **Opening preflop:** 2, 2.5, 3 or 4 big blinds, plus one big blind per limper on the 3 BB
    button.
  - **Facing a raise:** a 3× or 4× re-raise.
  - **After the flop:** ⅓, ½, ⅔ or a full pot.
  - **All-in** is always there.

  The slider and the amount box are still there for anything else.
- **Tilt.** A player who loses a big pot can go on tilt (😤) and play wilder for a few hands.
- **Tells.** When someone bets after the flop you may notice a tell, such as "stares right at you"
  or "stacks their chips neatly". Each player has one habit for strength and one for weakness. Nits
  and rocks are honest; sharks fake theirs.
- **They read you too.** Good players adapt: raise too often and they play back at you, fold too
  often and they bluff you more.

When everyone left in a hand is all in, the hole cards turn face up and the board runs out one
street at a time, slowly enough to sweat. A showdown you played in waits for you to tap **Next
hand** (or press Space). Blinds and antes rise on a schedule. Players at the other tables bust out, and survivors move to
your table until it's the final table. Side pots, minimum raises and short all-ins follow the real
rules. Opponents play differently (nits, tight-aggressive regulars, calling stations, maniacs), and the rivals buy in
when they can afford it. The controls show pot odds, and you can size bets with the slider or the
½ pot, pot and all-in buttons. By default, once you fold, the rest of the hand plays out quickly.

### Darts at the Spur

There's a dartboard on the Rusty Spur's back wall, and Mick "The Arrow" Doyle, Sal's old hustling
partner, stands beside it. Walk up to the board, or talk to Mick and press **🎯 Play darts**.

- **How to throw**: two taps per dart. First a pointer sweeps around the board: tap (or press
  **Space**) to stop it on the number you want. Then a marker runs along that line in to the bull
  and back out: tap again to stop it on the ring you want. The thin outer ring is the double, the
  thin inner ring the treble, and the marker names the bed it's over. A steadier arm slows both
  sweeps down.
- **The rules** are regulation: a 451mm board, 501 or 301, double out, bust on 1 or below zero, and a
  bull-up to decide who throws first. The game suggests standard checkouts like T20 · T20 · Bull.
- **Your arm** steadies as you throw more darts. Custom flights and Sal's tungsten darts help, and
  being tired makes it shakier. **Around the Clock** is free practice.
- **Mick's side jobs**: beat Mick at 301 (he throws left-handed), win three money matches against
  the regulars (Benny the Barfly at $50, Shotgun Sheila at $250, the Professor at $1,000, and
  eventually Mick himself at $5,000) or any rival drinking at the Spur. Then buy back Sal's
  tungsten darts and win **the Golden Arrow**, an eight-player knockout ($2,000 entry, $18,000 to
  the winner) where Kessler's ringer, Dutch Joost, is the favourite. After that it runs every
  seventh day.
- Achievements include a 180, a 170 checkout ("The Big Fish") and a bullseye finish.

### Slots

Every casino has a bank of slot machines on its right-hand wall, each with its own theme, art, bets
and bonus. The cabinets have chasing bulbs round them, a lit marquee, reel strips in each machine's own
stock that curve away top and bottom under a sheen of glass, and chrome between the reels:

| Machine | Where | Bets | Bonuses |
| --- | --- | --- | --- |
| Dusty Dollars | Rusty Spur | $0.25–$10 | Gold Rush Hold & Spin coins; Wanted poster pick-em; free spins with ×2/×3 wilds |
| Paddlewheel Gold | Riverboat | $1–$50 | The Paddlewheel (cash, 8 free spins, or ⬆ UP to the Captain's Wheel with 100×–500×, the MAJOR and the GRAND); free spins with a multiplier that grows with every win |
| Gilded Dragon | Palace | $5–$250 | Free spins with sticky expanding wild reels; Dragon Pearl Hold & Spin |
| Kessler's Vault | Salon | $25–$2,500 | Crack the Vault: open safes until three jackpots match, and maybe take Kessler's buy-out; free spins with ×2/×3 wilds |

- **243 ways**: symbols pay left to right on adjacent reels, in any row. Wilds on reels 2 to 4.
- **Bonus symbols** on each of reels 1, 2 and 3 start the machine's bonus game. Each outcome is
  decided (and paid) the moment it triggers, so closing the app mid-bonus never costs you.
- **Hold & Spin**: 6 or more coins or pearls lock in with cash values and give you 3 respins, reset
  whenever one lands. They can carry the MINI (20× bet), MINOR (50×) or MAJOR (250×); fill all 15 for
  the GRAND (1,000×).
  - First pick one of three boxes for a **booster**. Three of six are in the boxes each time, in a
    random order:
    - +1 respin (4 every time)
    - a **Collector** straight away
    - every starting coin **doubled**
    - **two more coins** land straight away
    - a **MINI** jackpot coin lands straight away
    - **big coins**: every starting coin is worth half as much again
  - You spin every respin yourself: tap **SPIN** (or Space), or **AUTO** for the rest. The empty spots
    spin and the reels stop left to right, and a reel that's about to drop a coin (or might) holds
    on a moment, glowing.
  - While respinning, a coin can land as a **Collector**, which scoops up the value of every cash coin
    showing, or a **Doubler**, which doubles them all.
  - The screen shows your respins (●●○), the running total and how many spots are left for the GRAND.
- **Wanted posters**: one of the twelve posters is special. A **×2** doubles every bounty so far; the
  **Sheriff's Star** blocks the next COLLECT.
- **The Paddlewheel**: hold the button to wind it up and let go. Land on **⬆ UP** to spin the Captain's
  Wheel in the middle, where every wedge is 100× or better and the jackpots live.
- **Crack the Vault**: after four safes Kessler slides an envelope across the table: a cash buy-out, a
  little under what the vault is worth on average from there. Take the deal, or keep cracking.
- **Sal's Lucky 17**: at random, one or two middle reels turn completely wild.
- **Gamble** ordinary wins on red or black (a fair 50/50), and **autoplay** 10 to 100 spins.
- **Mystery jackpots to target**: each casino has four must-hit-by meters (Copper, Silver, Gold,
  Diamond). Every spin by anyone feeds them, and each must hit before its cap, so a meter close to
  its cap is worth more than it costs to chase. Other players feed them overnight (and sometimes hit
  them); ☰ → Status shows each casino's hottest meter.
- **Return**: about 97–98% from the reels and features on every machine (`node tools/slots-sim.js`
  simulates them all: free spins about 1 in 100–120, Hold & Spin about 1 in 175, bonus games about 1
  in 420–510), plus about 2.6% from the mystery jackpots on average. That's roughly 100% overall, and
  more when you play a meter near its cap.
- **Sparky's side jobs**: Ignatius "Sparky" Vance, the fired slot tech by the Spur's slot row, secretly
  reflashed every machine in town. Play 100 spins, win a mystery jackpot, then buy the **Meter
  Reader** (it shows exactly what the next spin is worth), and finally hit a Gold or Diamond (or the
  GRAND) for $10,000.

### Legend goals

When the story ends, the game keeps going. ☰ → Status shows your legend goals: be worth $10M,
$100M, $1B and $10B, earn $1M a day from businesses, own every business in town, build The
Seventeen Resort & Casino, and win $1M on a single round. The Investments tab sells businesses
that pay out every night, from a stake in Mel's Diner up to the Salon itself. The Salon's tables
go up to $1,000,000 a hand.

### Everything else

- **Vinnie's Pawn & Loan**: pay Sal's marker, or borrow against a credit line that grows with your
  swagger (4% a day, compounding). Miss a weekly payment, or borrow too far past your line, and
  Nico pays a visit. Three strikes ends the career.
- **Lucky Strike Outfitters**: clothes and cars (swagger and energy), players club cards (nightly
  cash-back on everything you wager), strategy cards, the counting course, the Odds Book, the
  Jackpot Tracker, felts and card backs, and finally the deeds. Your clothes show on your character.
- **Spot for Doc's team** (talk to Doc on the Riverboat): a skill job for the middle of the
  career. Cards flash past and you keep the Hi-Lo running count (2 to 6 is +1, 7 to 9 is 0, tens,
  faces and aces are −1). An exact count earns Doc's full cut, one off earns 40%. Three tables,
  from one card at a time up to three at once; one paid shift a day, unlimited free practice, and
  the pay grows each chapter (up to $24,000 a shift before the ending).
- **☰ → Status**: story progress, trophies and stats.

**Free Play** opens every venue with all helpers on, no hunger or tiredness, and a refillable $10,000 bankroll (☰ → Status).

## Level 2: The Meridian

When the dream's story ends, you wake up. Level 2 is a mystery in the real world, and it looks
nothing like the dream: an isometric city at night in the rain, drawn in a noir, illustrated style
(ink outlines, flat shading, sodium streetlights, neon, wet reflections). The bright little town
was a dream. The Meridian is a real casino in a real city, and you can walk all of it.

**The story.** A year ago your wife Nora and your children Ellie and Sam were killed at home
while you were away on a work trip. The police blamed a drifter and closed the case. Tonight is
the anniversary, and you go back to the casino where you used to work to find out what really
happened. The story is told gently and never shown.

**The city.** Four blocks and a river, all of it walkable, most of it with an inside:
- St Jude's, the sleep clinic where you wake
- the Meridian: the casino floor, the surveillance room (The Eye), the high-limit Salon, the car
  park underneath where your car has waited all year, and the hotel: the 17th floor, room 1717 and
  the roof
- Calder Street: the house that used to be yours (number 17), the bus shelter and the payphone
  across the road
- Harbour Road: the Low Tide bar, Rosie's all-night diner, the Kwik Mart and Sully's Pawn &
  Hardware
- the police station, St Brigid's chapel and the park, the river embankment, and Greenhill
  cemetery
People are out in the rain, and the places you'd expect are open all night.
The hotel's 17th floor has a runner down its length, plants and an ice machine; the roof has its
vents and steam, the lift housing, crates, puddles and a lamp; and the real Rusty Spur, when you find
it, has its back bar, bottles, a COLD BEER sign, a dartboard, a jukebox and tables to sit at.
The roads are two full lanes, one each way, with wide pavements, so the traffic passes cleanly and
there's room to walk.

**The tables.** The Meridian floor has the dream's table games with your real money: two blackjack
tables, roulette, craps, baccarat, Crazy 4 Poker, Ultimate Texas Hold'em, Three Card Poker and Let
It Ride. The high-limit Salon has blackjack, Crazy 4 Poker and Mississippi Stud. The poker games
(the Thursday game at Sully's, Mr. Chen's table) use the same engine as the dream's Back Room.

**The case is open.** Once you've been through the box in your car, Level 2 stops telling you where to go.
The 📓 notebook's **Leads** tab (`js/reality/case.js`) holds questions, what you've heard about each, and
nothing else: who knew you'd be away, what they wanted in the house, where everybody was, what you'd found
before the trip, and more as you dig. Work them in any order, and pin one to see it at the top of the
screen. Stuck? **Think it through** gives a nudge, and pressing it again says it plainly.
- **Detective Mori** rings when you have three solid things (of the footage, Tommy's confession, the
  ledger, the lanyard clip and the searched bedroom), whichever three they are.
- **Two ways to the tapes.** Tommy switches your badge back on if you can count for him; or Stan in the
  car park booth lends you the service key, for a game of dice or one of Gus's hot dogs.
- **Three ways into the Salon.** Show $10,000, win the Harbour game at Sully's, or do Raj's favour.

**Puzzles and wagers:**
- **Tommy's shoe.** Three runs through the deck, each harder, and you call the exact Hi-Lo count. Two out
  of three does it, and you can bet up to $500 on yourself each time.
- **Stan's dice.** First to 50: roll as often as you dare, but a one loses the turn. $200 against the key.
- **The archive.** A dark service level under the casino. Reels are filed by the day of the year, and
  you need the three for 17 October. Pull the wrong one and the noise carries.
- **The tape desk.** Scrub through three cameras to find who used Rourke's badge and when the grey car
  really left and came back. One recorder's clock is wrong; something on all three tapes tells you by how much.
- **The ledger.** Thirteen lines from the high-limit room, four of them washing money. Margaux takes bets
  of up to $5,000 on you getting it right first time.
- **The fuse boards.** Balance the generator to get the lights back in the car park and the archive.
- **The password.** Your daughter set it. Her drawing has half the answer; the rest is in her room.
- **The roof.** Augustin Vale lies five times. Answer each lie with something you found. Break three and
  he's finished; lose your nerve and you go back down to find what you're missing.

**The long night** (`js/reality/night.js`). The Barman isn't only what the craving brings. He walks the city,
and he's waiting in the dark places: the archive, the car park with the lights out, upstairs at Calder
Street, the hotel corridor.
- **He has senses.** He sees you further off when you're in the light, running or carrying a lit torch, and
  hardly at all from behind. He hears running. A line under your bars says how much he knows.
- **Getting away.** Break his line of sight and hide (lockers, wardrobes, behind cars and bins), and hold
  your breath while he's close. Public places are safe; dark ones aren't, because he follows you in. A cab works too.
- **Light and noise.** Lamps slow him until they burst. A thrown bottle (Q, or 🍾) sends him to the sound.
- **The night gets later** with every big piece of the case, not with the clock on your wall: more streetlights
  dead, sharper eyes, faster feet.
- **Three hearts.** Each catch costs one. A proper sleep in a real bed, the circle at St Brigid's and your
  wedding ring each win one back.
- **If you never drank in the dream** he's slower, blinder and rarer. Sober, he can't see you at all.

**Endings.** On the roof the paths split three ways. Each ending closes with a scene with your
doctor.
- 🌅 **Good: Eyes Open.**
- 🩸 **Horror: The House Always Wins.** A seventeenth floor where every door is 1717.
- 🃏 **Mystery: The Seventeenth Card.** The Rusty Spur, real, where the roof should be.

After an ending you can go **back to the roof** and choose again, from the ending screen or the ☰
menu. The ending screen shows which ones you've found. There are achievements for each ending and
for all three.

**The dream echoes the real world.** Everyone in the dream was someone from your waking life.
- The **Notebook** (📓) lists your evidence, the people you've met and who each one was in the
  dream.
- The **fragments** you found in the dream are waiting in a box in your car.
- **Home.** 17 Calder Street is still there, the police tape still on the gatepost. Your key still
  fits. Downstairs is memories. Upstairs, in the dark, is evidence.

**Playing for real money.** You can sit down at the tables and slots with the money in your
wallet. Your dream bankroll is kept safe and comes back when you return to the dream.

**The bottle.** You had a drinking problem before the dream, and the dream didn't help.
- **Withdrawal.** In Level 2 the craving builds while you play. First a cold sweat, then nausea
  (the view sways and sours), then the shakes: the view trembles, you walk slower, and cards and
  coins get harder to handle.
- **Severity.** How hard it hits depends on how much you drank in Level 1: drinks, tipsy nights
  and hangovers, per day played.
- **Drinking.** A drink stops it for a while, and each drink brings the next craving sooner.
- **The side story ends one of two ways:**
  - **One Day at a Time.** Tell Dr. Okafor the truth, pour out the flask in your glovebox, call
    Detective Mori when it gets loud (she's eleven years sober), and turn down three drinks you're
    offered: Delia's, Margaux's and the minibar's.
  - **Last Call.** Six drinks, and you stop fighting.
- **The Barman.** If you don't kick the habit, the craving comes for you: something too tall and
  starved thin, hunched on legs that bend the wrong way, arms hanging past its knees, in a barman's
  white jacket gone grey and stained. Where its face should be there's only black, two red points,
  and a split that might be a grin. Smoke comes off it.
  - **It hides.** While the craving is bad you catch it standing very still in the dark parts of a
    place, a little way off. Walk towards it, or let the light find it, and it's gone.
  - **When it hunts you** (when the craving has been screaming for a while, or every few minutes
    once you've given in), it hunts you for most of a minute. It steps out from somewhere you can't
    see, round a corner or out of the dark, and comes at you in jerky stop-motion bursts. Then it goes
    up in smoke and steps out again, a little closer. Light drives it off, and a torch slows it. You
    hear it before you see it: a low drone, ragged breathing, whispers, a heartbeat that gets louder.
    All of it is made in the browser, with no sound files.
  - **Escaping:** keep moving and stay in the light until it gives up (walking is just faster than
    it; running is safe), or get out through a door, take a cab, or call Mori.
  - **Getting caught:** then you see its face. It's yours, built from your look in the dream (your
    skin, hair, beard and glasses) a few years and a lot of bottles on: grey, gaunt, the eyes yellowed
    in black sockets, the lips shrunk back off the teeth. Its eyes snap open and its jaw drops too far,
    with a flash and a scream (a steady red tint instead of flashing if your device asks for reduced
    motion). Then you go down. The third time you don't get up, and that's the 🥀 **Closing
    Time** ending. You can wake up in the clinic and try the night again, with your story
    progress kept.
  - **Getting sober** sends him away for good. There are achievements for outrunning him and for
    the death ending.
- **Effect on the story.** The endings remember which way it went, but nothing in the main story
  depends on it. The notebook's **The bottle** tab tracks it.

**Floor games.** Three games stand on the Meridian's floor, and each fills the screen when you play,
like the tables in the dream: the machine on top, the bets underneath.
- **Big Six money wheel.** A 54-segment wheel with pegs, a leather flapper and chasing bulbs. Bet on
  $1, $2, $5, $10, $20, Joker or Meridian. The last results run along the top.
- **Sic Bo.** Three dice rattle under a glass dome. Bets include Small and Big, Odd and Even, any
  triple or a specific triple, totals from 4 to 17, and single numbers.
- **High Tide and Low Tide coin pushers**, in 2.5D: a shelf in perspective with coins that have
  thickness, a pusher that sweeps, the gutters and your tray. Time the dropper:
  - **The BONUS pocket** slides along the back wall. Drop a coin into it and three bonus reels spin:
    a shower of coins, a gold token (ten coins) or a JP chip.
  - **A JP chip** pushed into your tray spins the Jackpot Wheel.
  - **Every 150th coin** the machine adds a gold token.

  Each shelf is saved, so a machine you've loaded up is still loaded when you come back.
- **The Meridian Jackpots.** Three progressive meters (Mini from $100, Major from $500, Grand from
  $2,000) show on every machine, and they climb as the floor plays:
  - **Big Six:** turn on the ★ jackpot bet (+$5 a spin) and a Joker or Meridian spins the
    **Jackpot Wheel**.
  - **Sic Bo:** turn on the ★ jackpot bet (+$5 a roll) and any triple pays $40, then spins the
    Jackpot Wheel.

  You spin the Jackpot Wheel yourself: thirty segments of cash and the three meters.

They return 95–98% (the pusher about 92% if you drop at random, a little over 100% if you only drop
when the pocket lines up). Big Six, Sic Bo and the jackpot bets are worked out exactly and the pusher
is simulated:

```
node casino/tools/l2-odds.js
```

**AI chat.** With AI chat on, the people you meet can talk freely (see **Everyone talks** below).

**Getting there and back:**
- **Into Level 2.** When the dream's story ends, you wake up in the clinic.
- **Back to the dream.** Sleep in the Meridian and a fever dream takes you back to town, with all
  your Level 1 progress intact, so you can keep chasing its end-game achievements. You can sleep
  in the clinic bed, your car, room 1717 or from the ☰ menu.
- **Choosing each night.** From then on, every bed in town asks whether to stay in the dream or
  wake up to reality. If you wake, that night in town finishes the next time you fall asleep in
  the Meridian.
- **Older saves.** Saves that finished the dream before Level 2 existed get a **Wake up** button on
  the title screen.

**Your car, the first time.** Your hands are shaking before you've found the key. In the glovebox
is your hip flask, half full; in the door pocket, a bottle of water. Drink from the flask (the
shakes stop, and it counts as a drink), drink the water (it takes the edge off), pour the flask out
into the rain and drink the water (a step towards getting sober), or grip the wheel until it
passes (that counts as turning a drink down).

**Food, water, sleep and spirit**, like in the dream.

**The bars.** Level 2 uses the dream's own hunger 🍔, thirst 💧 and energy ⚡ bars, so you wake up as
hungry as you went to sleep, and they come back with you when you dream again. Awake they drain in
real time (hunger in about half an hour, thirst a little faster, energy in about forty minutes) and a
bit more for every round at a table. They show under your objective, with a fourth: spirit 🙂.
- **Thirst** makes the craving come on faster. **Hunger** and **tiredness** slow you down. With no
  energy left you can't run, and with any bar empty the edges of the screen go dark.

**Spirit 🙂** is how you're holding up: Hollow, Low, Holding on or Hopeful. A line floats up when
something moves it.
- **What lifts it:** a hot meal, a pot of tea, the cat, a song, a candle, a kind word with someone
  new, saying no to a drink, each recovery step, sleep, flowers for the graves, and helping people.
- **What sinks it:** going hungry, thirsty or exhausted, the Barman, losing hard at the tables, and
  the drink wearing off.
- **What it does:** low spirit makes the craving come faster and brings dark thoughts; high spirit
  slows the craving.

**Menus, like the dream's.** Every place shows what it sells, what it costs and what it does
(🍔 💧 ⚡ 🙂), with your bars on top, and you buy as much as you like before you close it.
- **The Low Tide:** pick your drink (lager, stout, red wine, whisky, rum and cola), a soft drink or
  food. Delia offers your usual on the house the first time; "Just water, Delia" counts as saying no.
- **Rosie's diner:** pancakes, eggs and bacon, cherry pie and coffee with free refills, and work
  washing up if you're broke.
- **The Kwik Mart:** drinks, food, mints and carnations (for Greenhill), plus a booze aisle that
  counts as a drink you're offered.
- **Elsewhere:** Gus's hot dog cart, the car-park vending machine and the minibar in room 1717.

**Sleep, like the dream's.** At any bed you can nap for an hour, sleep properly (energy full, spirit
up, hungrier and thirstier), or let the dream take you back to the town. The car is cold, the clinic
bed is a hospital bed, and room 1717 is a real bed. You can't sleep with the shakes.

**Other places that help:** St Brigid's chapel (light a candle, or sit in the circle of chairs
where the Thursday meeting happens) and the river take the edge off the craving.

**Money, awake.** In the dream, money was the whole game. Awake, it's what gets you through the
night, and the Meridian is still the only place in the city where it can turn into more: the tables,
the slots and the floor games all use your real wallet (you wake with $1,000). The 📓 notebook's
Money page keeps track.
- **Kit**, at Sully's Pawn & Hardware. The basics:
  - 🔦 a torch ($120): your own light, so the Barman slows down and you only have to outlast it for
    20 seconds, not 30, and it hides less often. The batteries run down, faster while it hunts you;
    new ones are $15 at Sully's or $18 at the Kwik Mart.
  - 👟 running shoes ($220): run a quarter faster.
  - 🧥 a raincoat ($160): without one, the rain wears your energy down half as fast again.

  The proper stuff, which Sully only gets in once you've needed it:
  - 🔦 a police Maglite ($1,200, after the Barman first hunts you): twice the reach, half the
    battery drain.
  - 👟 proper running shoes ($1,500, deeper into the case): run nearly half as fast again.
  - 🧥 a waxed jacket ($900): the rain stops wearing you down, and you tire slower.
  - 📿 a St Christopher medal ($2,000, after two hunts): the Barman comes less often.

  Dr. Okafor can prescribe 💊 naltrexone so the craving comes on slower, but your insurance lapsed
  while you slept, so it's $300.
- **Things worth buying back:** 💍 your wedding ring ($9,500), pawned the week after the funeral and
  kept out of the window by Sully ever since (it makes the craving come slower and takes back one of
  the times the Barman caught you), and, once you know who Eddie Marsh was, a 🪦 headstone for the
  numbered marker he was buried under at Greenhill ($4,500).
- **Meridian Rewards:** tonight's promotions pay cash bounties, claimed at the Rewards desk on the
  casino floor: land the Joker or the Meridian on the Big Six wheel ($1,500), push a gold token off a
  coin pusher ($500), be at Sic Bo with a bet down when the dice roll a triple ($2,500), leave a
  table or the slots up three times ($1,000), and win $5,000 in one sitting ($2,000).
- **Losing hurts more awake:** walk away from a table down hard and the craving surges.
- **A cab** (☰ menu, out on the street) takes you anywhere in the city for a fare by distance, even
  with the Barman behind you.
- **Broke?** The cage won't cash the insurance cheque (that's the bank's job, and five working
  days), but it will advance you $5,000 against it, once. Lose that at the tables and there's no
  second advance and no loan anywhere: your credit died while you slept. You work instead
  (`js/reality/shifts.js`), as often as you can stand it, at four places that will always give you
  an hour:

  | Where | The work | Pay |
  | --- | --- | --- |
  | Rosie's diner | Wash up a sinkful of plates | $40 and a bowl of soup |
  | The Kwik Mart | Put the night delivery on the right shelves for Omar | $45 |
  | Sully's Pawn & Hardware | Count the bins in the back for the stocktake | $50 |
  | The Low Tide | Pull five pints behind Delia's bar, each to the line | $55 and tips, but the craving rises (not if you're sober) |

  Do the job well and the pay goes up by as much as half again. Every shift costs energy and makes
  you hungry and thirsty; you need a bit of energy left to be given one, and each boss wants you to
  rest a minute and a half between shifts. Ask from the menu at Rosie's, the Kwik Mart and the Low
  Tide, or from Sully's counter.
- Achievements: Eyes Open, N. (the ring), He Called for Help (the headstone), Comped (every
  promotion), Ready for the Dark (all the kit), Honest Work (a shift) and Every Door on Harbour Road
  (a shift at all four).

**How it looks.** Everything is drawn on a canvas, nothing is downloaded:
- the ground first, then everything that stands up (buildings, walls, furniture, people) back to
  front a tile at a time, so you walk in front of and behind things properly; anything tall between
  you and the camera goes see-through so you never lose yourself;
- buildings are built from one-metre cubes with lit and dark windows, doorways, shopfronts and
  neon; rooms are cut away so you see into them;
- night is a layer of darkness with every lamp, window and sign cut out of it, and its colour laid
  back on top; rain falls across the screen and stands in puddles;
- small rooms are framed whole; out in the city the camera follows you, a little ahead of where
  you're going;
- people are inked figures with faces, hats, aprons, uniforms and umbrellas, and they stand behind
  counters and bars properly;
- brick, stucco and stone are textured, windows have curtains, blinds and the odd silhouette,
  shops have awnings and lit windows, and roofs have their air-conditioning units and water tanks;
- signs and neon cast coloured light; cars go by with their headlights on and stop for you;
- footsteps are soft and sound different on wet pavement, concrete and carpet;
- **☰ → Graphics: low** uses simpler lighting and lighter rain on older phones.

**The man on Calder Street (a hidden story).** The police said a drifter did it. Nobody ever asked
who he was. Underneath the main story there's another one, and only conversation and the dream can
get you to it:
- **The newspaper cutting** in the box in your car names him: Eddie Marsh, arrested at the bus
  shelter across the road, who died in custody.
- **Nora's photograph.** Every fragment you found in the dream has a torn piece of it on the back.
  Put them together in the box (tap a piece to pick it up, tap again to turn it, then tap where it
  goes). It's what Nora saw out of the window at 9:38 that night, and the two middle pieces of the
  bottom half carry the car's number plate. If you're missing either, the notebook tells you where
  in the dream it is: sleep, find it, and come back.
- **Three conversations, by AI chat.** Delia, Detective Mori and Dr. Okafor each know part of it.
  Talk to them (💬 Talk freely, or phone Mori and Dr. Okafor from the ☰ menu), bring it up in your
  own words, and expect to be asked something back. The answers are in your evidence: a time on a
  voicemail, a street in the paper, a plate in the photograph.
- **What it changes.** The good ending clears Eddie's name in court, and at the cemetery there's a
  fourth stone. Achievements: The Man on Calder Street, and Seventeen Pieces for the whole photograph,
  front and back. The **Loose threads** page in the notebook shows who is holding something back and
  what they asked you.

**Everyone talks.** Dr. Okafor, Delia, Tommy, Margaux and Mori all have 💬 Talk freely once you've
been through their scene, and you can phone Mori and Dr. Okafor from the ☰ menu. So does everyone
else in the city (`js/reality/people.js`): tap someone and they say something, and 💬 Talk opens an
AI chat with them. They don't know the answers to the mystery; they know the city, tonight, and
themselves, and they ask you things back. Most have something to offer:
- **On the street:** Marcus the busker under the Meridian's canopy (tip him, ask for a song), Ida
  at the news stand (the late edition, and Lucky Sevens scratchcards), Gus's hot dog cart on the
  embankment, Rajesh at the taxi rank, Shona smoking outside the Low Tide, Officer Danny Price on his
  beat, Carla and Pete walking home in the rain, and a black cat with somewhere to be.
- **The Low Tide:**
  - Delia's full menu.
  - **Darts** with Big Sean: the dream's own game, one leg of 301 with a double out, for $20, $50
    or $100. Two taps a dart; the shakes or a drink make the sweeps faster.
  - **Pool** with Lou Marino, full screen, pub rules, reds and yellows. Touch the table to aim: a
    guide shows the ghost ball and where the object ball goes. Hold Shoot and let go when the power
    is right. A foul (going in-off, or hitting nothing) gives the other player two shots: the second
    is kept while they keep potting and used up by their first miss. The Spur's table plays the same.
  - The jukebox: $1 a song, and it changes the music.
  - Mags at the bar and Old Walt in his corner.
- **Rosie's:** a longer menu (pancakes, a BLT, milkshakes, juice, tea), Benny the cook, Dale the
  trucker and Priya, a nurse from St Jude's on her break.
- **Elsewhere:** Omar at the Kwik Mart (mints, batteries, a bigger fridge), Sully at the pawn shop,
  Sergeant Hanley and Terry (sleeping it off) at the police station, Father Tom and Ruth at St
  Brigid's, Bree with her tray, Hollis, Glenda and Tiffany on the Meridian floor, Mr. Chen in the
  Salon, Lupe on the 17th floor, Nurse Adeyemi at the clinic and Stan in the car park booth.

**Side jobs.** Ask people if they need a hand (it's an option when you tap them):
- **The Good Horn:** buy Marcus's Selmer back from Sully's window ($600) and he plays for you, free,
  for ever.
- **The Late Edition:** deliver Ida's papers to the Low Tide, Rosie's and the Meridian.
- **Mind the Stand:** serve Gus's customers what they ask for, for tips.
- **Lost Property:** find the owner of the briefcase Rajesh found in his cab ($1,000).
- **Last One:** take Shona some nicotine gum from the Kwik Mart.
- **The Circle:** sit in the circle of chairs at St Brigid's for Ruth.

**The white tulips** (found only by talking, with AI chat on). Somebody leaves three white tulips on
the graves every week. Ask the right people the right things:
1. Ida, at the news stand, knows who buys them.
2. Hollis, on the casino floor, knows what happened at the back door that night.
3. Ruth, at St Brigid's, knows who sits outside the Thursday meeting in his car.

The ending happens in the circle of chairs.

Achievements: Good Neighbour (four side jobs), The Night Watch (the tulips), Hopeful (spirit at its
best) and Meridian Jackpot (the Major or the Grand).

**The card games.** Ask Lou Marino at the Low Tide about a card game and he'll tell you about the
Thursday game in the back room at Sully's: six-handed no-limit hold'em, $500 to sit, top two paid,
against Lou, Big Sean, Mags, Dale and Sully himself (each plays their own way, and 💬 Table talk
reaches them as themselves). Win it and Mr. Chen in the Salon offers you a seat at his private game:
$5,000 to sit, against an art dealer, a restaurateur, a surgeon and a property developer.
Achievements: The Thursday Game and Private Table.

**Starting again.** ☰ → **Start Level 2 again** goes back to waking up in the clinic, keeping the
dream and the endings you've found. A save from before Level 2 was rebuilt is offered a fresh start.

**Controls:**
- **Tap or click** where you want to go and you walk there, finding your way round things. Tap
  someone or something to walk up to it and use it.
- **Drag** anywhere to steer like a joystick; drag further to run, or tap 🏃 to keep running.
- **Computer:** WASD or the arrow keys walk too, Shift runs, and E, Space or Enter uses whatever
  you're next to (so does the ✋ button).

## Level 3: The bedsit

The true ending. Once you've seen any ending of Level 2, the roof offers a fourth choice: **look at
your reflection in the black glass of the roof door**. There's no rain in the reflection. There's a
small room with a yellow bulb, and a man lit blue by a laptop.

There was no Meridian, no town, no case. You live in a bedsit over a bookmaker's and haven't been
outside since the summer. You have no job, no friends, £850, and £500,000 of debt. Level 3 is fully
3D and first person, and the only place in it is the room.

**If you never drank in the dreams.** How much you drank in the town (Level 1) sets how hard the
withdrawal hits when you wake (Level 2): mild, moderate or severe, and never none, because the drink
was there before the dream. If you stayed off it in both dreams (not a drop in the town, none in the
city, not even the flask in the car), Level 3 is still the same room and the same drink, but it's
told differently: the dreams were the part of you that knows, telling you to deal with it. The
intro says so, the mirror says you kept it away in the dreams but it was here all along, you tell the
St Jude's helpline that in your dreams you never drink, and Day One and Last Orders each have a line
of their own.

**The drink.** One bar is left. It runs down by the clock: twelve minutes from full in the room, a
third as fast at the laptop (the laptop's top bar shows it), and a sixth as fast while you're in a
poker tournament or an autobet is running, so neither gets cut short. If it does run out at the
laptop, the hand in play finishes, any autobet stops, and you're back in the room. The fridge has
three cans to start (each one adds 30), and the 🍺 button on the laptop's bar drinks one without
getting up; the laptop can order eight more for £16, and they're left outside the door. Below 35 the room shakes and the darts wobble; below 15
it blurs. Let it run out and you collapse: **Last Orders**, a bad true ending. Once you have the
shakes, two paracetamol from the bathroom cabinet quieten them and make the drink last twice as long
for two and a half minutes (12 in the box; not again until the last two wear off; the HUD shows 💊).

**The laptop.** LuckyStrike.bet has every game from the dreams, played with your real money in
pounds: blackjack, Ultimate Texas Hold'em, Three Card Poker, Mississippi Stud, Let It Ride,
Crazy 4 Poker, baccarat, craps, roulette, Casino War, all four slot machines and the poker
tournaments. Make **£500,000** and you clear the debt, ring the number on the leaflet and check into
rehab: **Day One**, the good true ending. Fall below the £5 minimum and that's **The House Always
Wins**, the other bad true ending. After any ending you can wake up in the bedsit again; the
endings you've found are kept.

**Day One plays out in the room.** You sit down at the laptop and watch every debt paid down to
nothing, one creditor at a time; you take the leaflet off the fridge and ring St Jude's, and this
time give your name; and then it is two weeks later: the cans and the bin bag are gone, the blind is
up, daylight is in the room for the first time, the front door swings open on the landing and you
walk out to the stairs. Tap any line to move on. The other two endings are still told in your own
voice over the room as it is.

**What the room does between bets** (`js/bedsit-events.js`). Every few minutes something happens, in the
room or while you're at the laptop. Nothing starts in the middle of a hand, a tournament, an autobet, a
conversation or an ending.
- **A knock at the door.** Look through the spyhole, open it on the chain, or keep still. Joyce from the
  floor below has made too much dinner; let her in three times over and she ends up with your spare key, and
  the first time you collapse, somebody comes. The man from Vinnie's Loans listens: walk about while he's
  knocking and he knows you're in, and turns your power off at the landing. Sometimes there's nobody there.
- **The phone.** Answer or ignore it. LuckyStrike's VIP team offer money to get you going again (it sets your
  heart off, or you can tell them to stop ringing). Vinnie's want a payment, or they send somebody. Dr. Okafor
  steadies you. A man called Walter has the wrong number. Later on, your own number rings. The phone is on the
  pillow when you want to ring somebody.
- **The electric.** It's on a meter by the front door, about a pound a minute, and starts with £8. When it
  runs out the lights, the TV, the kettle and the microwave stop, you've only your phone's light, and the
  laptop has four minutes of battery (a tournament or an autobet gets finished first). Put £20 or £50 on it,
  use the £5 emergency credit, or wait five minutes and it comes back by itself.
- **The mirror gets bolder** with every can, and settles as the drink wears off. It copies you late, then not
  at all; it taps on the glass, opens the bathroom door, drinks your cans, and turns up in the room. In a
  power cut it comes closer whenever you look away. Tea, food, Joyce and Dr. Okafor quieten it, and holding
  its gaze three times in the mirror sends it back.

**Small things.** The microwave on the fridge has blinked 12:00 since the power went off in the
spring: set it, and it keeps real time from then on (run it empty and it hums for thirty seconds).
The kettle makes a cup of tea, which steadies your hands for a minute. Lying on the bed puts you
on your back, looking up at the bulb and the stain on the ceiling.

**Promotions.** LuckyStrike.bet dangles offers like any online casino, except these are worth
taking (the debt is meant to be hard, not hopeless). They sit at the top of the laptop, with a 🎁
count of what's waiting:

| Offer | What you get | How often |
| --- | --- | --- |
| Welcome back bonus | 100% of your balance, up to £1,000, paid as cash once you've wagered 5× the bonus | once |
| Reload bonus | 50% of your balance, up to £5,000, paid once you've wagered 4× it | every 30 minutes, after the welcome, one bonus at a time |
| 25 free spins | on any LuckyStrike slot, each paying up to £2 of the stake | every 15 minutes |
| 20% cashback | on what you've lost since the last claim, up to £25,000 | every 10 minutes |
| 2% rakeback | on everything you wager, on every game | any time |
| Originals Power Hour | for ten minutes every Originals win pays 3% more (102% return) | every 30 minutes |

Timers run on the real clock. Every hand, spin and bet at the laptop counts towards the bonuses'
wagering and the rakeback.

**LuckyStrike Originals.** The laptop also has the site's own games (`js/originals.js`), each
returning 99%, each with autobet:
- **Dice:** drag the line and roll over or under it (0.00 to 100.00). The multiplier follows the odds.
- **Limbo:** name a multiplier from 1.01× up; the result has to reach it.
- **Crash:** the line climbs from 1.00× until it crashes. Cash out before it does, or set an auto
  cash-out.
- **Plinko:** 8, 12 or 16 rows of pegs, low, medium or high risk, up to 1,000×.
- **Mines:** a 5×5 grid hiding 1 to 24 mines. Each gem raises the multiplier; cash out any time, or
  hit a mine and lose the lot.

**Autobet** (every game): the number of bets (0 runs until you stop), then what to do after a win
and after a loss: reset the bet; increase or decrease it by a percentage; add or take off a sum;
set it to a sum; increase or decrease the win chance by a percentage (relative, so 10% on 49.5% is
54.45%), set it or reset it; switch Dice between over and under; or stop. The win chance is Dice's
line, Limbo's target, Crash's auto cash-out (both 99% ÷ the multiplier) and, in Mines, the number
of mines. **Advanced rules** add as many conditions as you like: on *every*, *every streak of*,
*first streak of* or *streak above* N wins, losses or bets, or when the run's profit or loss
reaches £N, do any of the same actions (a martingale that stops after a first streak of five
losses, say, or a bet that doubles on every streak of three wins). Stop-on-profit and stop-on-loss
end the run. Mines' autobet turns the tiles you tick, every round. A running total, a profit graph
and the last results sit under each game. The drink runs down with the clock while you play, not with the number of bets. The smallest
stake is £1; when you leave a game you land back on the laptop's list of games. Achievement: Set and Forget (an autobet of fifty bets).

**The list on the fridge.** A note stuck to the fridge door, in your own handwriting: THINGS TO DO.
Open it from the fridge, by tapping the note, or from ☰. It crosses itself off as you go:

| On the list | How |
| --- | --- |
| Look yourself in the eye | the mirror |
| Find where it all came from | the TV, the photo, the letters, the postcards, the books, the calendar, the window, the radio |
| Watch every channel | the TV, all five |
| Beat Mick at darts | the dartboard |
| Ring the number on the leaflet, and tell them your name | the leaflet on the fridge: the St Jude's helpline answers |
| Get a delivery to the door | order cans on the laptop, collect them |
| Open the door to somebody | when there's a knock, open it on the chain |
| Keep the lights on | put money on the electric meter, or push the switch back up |
| Make it look away first | hold its gaze in the mirror, or in the dark |
| Win ten times your stake on one bet | any game on the laptop |
| Win a hundred times your stake on one bet | any game on the laptop |
| Let an autobet run fifty bets | the Originals |
| Get to £10,000 / Get to £100,000 | your best balance |
| Pay them all back. Walk out of the door. | £500,000: the good true ending |

It also shows which of the three endings you've found. Ticks stay ticked if you wake up in the bedsit
again. Achievements: Eleven Stairs, It Looked Away First, Where It Came From, Mick Never Turns Up, Hundredfold, Somebody Answered and
Every Line Crossed Out.

**The bathroom** is through a door in the right-hand wall, and the door is a real one: it swings
open on its hinges and shuts again (the way through is closed while it's shut, and it won't shut on
you). The mirror is on the far wall, straight across from the door, so the first time you open it the
strip light ticks on and somebody is standing in there, looking at you. Inside: tiles to shoulder
height, damp paint and mould above, a lino floor in a worn check, a pedestal basin under the mirror,
the cabinet beside it (its door opens; the paracetamol is in there), a toilet you can use (the lid
lifts; it trickles and flushes), and a shower in the corner with a curtain gone black at the
bottom, which isn't worth it: you gave up on being clean around the time you gave up on being anyone.

**Taps on a phone** use things the moment the finger lifts, even if it wobbled a little (the view
only turns once you really drag), and the click the browser sends after a tap is swallowed for half
a second, so it can't land on whatever the tap just opened (a game on the laptop, say). The laptop's
games sound like the room they're played in, the fridge and the rain, not a casino floor.

**The room is where the dreams came from.** The television's channels are a sitcom called The
Rusty Spur (Dolores), Lucky Lou's Riverboat game show, a crime drama called Meridian Nights
(Mori), the Vinnie's Loans advert and a 1987 film called The Seventeenth Card (Kessler). The
dartboard is where you play 301 against Mick, who isn't there. The family in the photo frame is the
picture the frame came with. The letters by the door are from Vinnie's Loans, Kessler Capital and
Big Nico. There are postcards and a St Jude's leaflet on the fridge, paperbacks on the shelf, a
radio that plays the Spur or the riverboat, and a calendar with the 17th circled. And there's the
mirror over the bathroom basin, where you can see what you really are: the face from the Meridian's jump
scare, your own face (it follows Your look), wasted by the drink, on a body starved thin in a
yellowed vest and an open dressing gown, a can in its hand. It stands where you stand and moves
as you move; only the mirror sees it. Use the mirror and you lean in over the basin until the face
fills it, and if you hold its gaze the jaw drops open.

**The room** is built in three.js out of real shapes: a bed with a headboard and a rumpled duvet,
an office chair, a desk with drawers and an ashtray, a laptop with its lid tipped back, kitchen
units, a steel sink with the plates still in it, two rings and a kettle, a fridge with the
microwave on top and tiles behind the worktop, a four-panel front door, two coats on the hook nobody wears, a bookcase of real books, a
radio with an aerial, the window's blinds (one slat bent), curtains and a radiator, a TV on a
cabinet, a velour armchair with a blanket over it, a rug, and the cans, the clothes, the bin bag
and the pizza box on the floor; papered walls with a picture rail and coving. The bulb throws soft shadows (on high graphics),
drawn once and redrawn only while the bathroom door swings; the bathroom's walls keep its light out.

Achievements: It's You, Last Orders and Day One. The title screen has a **Level 3** button on any
save that has reached it, and so do the ☰ menus of Level 1 and Level 2.

**Controls:**
- **Look** by dragging anywhere (or with ← → on a keyboard).
- **Walk** with WASD or ↑ ↓, or with the stick that appears when you touch the left side of a
  phone screen.
- **Use** whatever is in the middle of the screen with E, Space, Enter or the ✋ button, or tap the
  thing itself.
- ☰ saves, switches to lighter graphics for slower phones, turns the sound off, or starts the
  level over.

The room is drawn with three.js r149 (MIT licence), bundled in `js/vendor` so the game still works
offline. It's modelled and lit in Blender: `js/pack.js` loads it (`assets/bedsit*`, `assets/tex`), with the
bulb, the television and the window kept apart in the light map so each can flicker or go out. The man in the
mirror (`assets/man.bin`) and your hands (`assets/hands.bin`) are sculpted. The plain room in `js/bedsit.js` is
what you walk into until they arrive, and what's left if they can't.

**Hands, weight and light** (`js/bedsit-fx.js`). You have hands now, in the dressing gown's sleeves. They
swing as you walk, reach for what you use, and tremble in front of you when the drink runs low. They crack
a can, drink it and drop the empty on the carpet, hold a mug, take the tablets, open a letter, work the
remote and rest on the laptop. They're on their own layer, so the mirror never shows them. You sit down
at the desk and in the armchair and get up again, lean in to look at things, and take a moment to start
and stop walking. The fridge opens on a hinge, and the cans on the shelf are the cans you have. Both bad
endings are now scenes: you go down on the carpet, or the room goes dark one light at a time.

The room has dust in the bulb's light, a moth, rain on the glass, a buzzing sign and headlights that cross
the ceiling. On high graphics, metal and glass reflect the room and there's a soft bloom, a little grain
and a colour split that worsens with the shakes. Low graphics leaves out the reflections, the dust and
that pass, and the pass turns itself off if the device can't keep up. Reduced motion calms the camera.

**The trilogy.** On spindecks.app the bedsit's mirror and front door connect to HADAL through
`localStorage['spindecks.trilogy']`: once HADAL's third door is unlocked, the mirror leads back down to HADAL
and the front door opens. The endings lead on too:

- **The good ending** is still earned the same way: pay the £500,000, ring the number, walk out. A year goes by.
  Then the day counter runs on to 4,111 and you wake to the voice from the helpline, which is HADAL's MOTHER,
  saying the first thing she says in HADAL. The end card's button goes down to HADAL. The two bad endings
  offer the same way down, and each has a line that belongs to HADAL.
- **What you paid stays paid.** Come back up through the third door after the good ending and the room is
  tidy and owes nothing (`l3.free`): the drink doesn't run down, nobody knocks, the laptop has nothing for you,
  and there's a packed holdall by the front door. The way out is that door.
- **Reach the £500,000 after you've been to HADAL** and the ending goes out of the front door, not to the bus.
- **Joyce and the man with the clipboard** have different lines once you've been down: nobody is really "downstairs".

What's past the door isn't written yet: it ends on a card. The hosted copy lives in
`the-meridian/play` in the site's repository and is generated from this folder by `tools/build-host.py`, so
change it here: before rebuilding, check whether anyone has edited the hosted copy directly.

## The pictures

Everything in `assets/` is made by Python scripts driving Blender, kept in the website's repository under
`the-meridian/art` (they share tools with the other two games there).

| Folder | What | Drawn by | Until it loads |
|---|---|---|---|
| `assets/map` | the town by day and night, the rooms in it, the people | `js/world.js` | the painted tiles |
| `assets/iso` | every Level 2 place, its people and props | `js/reality/isopic.js` | `js/reality/isoart.js` |
| `assets/people` | portraits, in layers dyed to each look | `js/busts.js` | `js/portraits.js` |
| `assets/slots` | reel symbols and game crests | `js/slotart.js`, `js/gameart.js` | drawings in the same files |
| `assets/tables` | chips, dice, the shoe, card backs and court cards, the rail and cloth, the roulette wheel | `css/style.css` (`.pics`) | the drawn ones in `css/style.css` |
| `assets/*.bin`, `assets/tex` | the bedsit, the man in the mirror, your hands | `js/pack.js` | `js/bedsit.js` |

They need a web server: opened straight from a folder, the game draws everything itself, as before. Each set
has a version letter next to its address in the script (`?v=a1`); change it when the pictures change.

## AI chat

Everyone in town can talk back, in text: story characters, rivals, dealers (the 💬 button
at any table), the staff behind every counter (Mel, Raj at the Quik-Stop, the bartenders, Darlene at
the motel, Mr. Pemberton at the Grand, Rosa at the Outfitters), the townsfolk and the regulars by the
tables, and your darts and poker opponents (💬 Talk and 💬 Table talk). They know the story so far,
your bankroll and needs, what they sell, and the state of the game you're playing.

- **On claude.ai** (the published artifact): nothing to set up. The first time you chat, Claude asks
  for permission to answer from your account.
- **On spindecks.app** (SpinDecks Premium): nothing to set up. Replies come through the site, up to
  100 a day per player.
- **The installed app or GitHub Pages version**: you need your own Anthropic API key (up to 100
  replies a day).
  1. Sign in at console.anthropic.com, add a payment method and buy some credits under Billing.
  2. Create a key under API Keys.
  3. In the game, open ☰ → AI chat (or press **Set up AI chat** in any chat window), paste the key
     and press **Test**. Each phone or browser needs the key once.

  Each reply costs roughly 1 to 2 cents. The key stays in that browser and is never saved into save
  files or exports.
- **Without either**, characters use their scripted lines and the whole game still works.

### Background sound

Each place has its own quiet soundscape, generated live:
- the Spur's murmur and clinking glasses
- the Riverboat's water and paddle thump
- the Palace's slot chimes
- the clock ticking in Vinnie's shop
- the motel sign's buzz
- wind in town by day, crickets at night

Turn it off with ☰ → Background sound.

### Music

Every casino has its own band, generated live in the browser (no audio files):

| Where | Style |
| --- | --- |
| The Rusty Spur | Honky-tonk piano shuffle |
| The Riverboat | Ragtime stride |
| The Gilded Palace | Lounge jazz on electric piano and vibes |
| The Salon Privé | Slow minor-key noir |
| Mel's Diner | Jukebox doo-wop |
| The Spur's jukebox | Whatever you put on |

The tunes follow each venue's chord changes and are built from short phrases that repeat and vary,
so they never loop exactly. The street stays quiet.

Turn the music off with ☰ → Music.

Table sounds:
- The roulette ball clicks round the rim, slows down and rattles into its pocket.
- Slot reels tick while they spin and land with a thunk.

### At the tables

- The top-right badge shows this sitting's profit and loss, split into **main** bets and **side** bets.
- After each round a results strip lists every bet you had down and what it did ("21+3 · Flush +$45"),
  and it stays up until the next round settles, so a side-bet win never flashes past.
- **×2** next to Rebet doubles every bet on the table (or rebets twice over).
- **Blackjack: play up to three hands** (Hands 1 / 2 / 3 in the table header). Each hand has its own
  bet; side bets ride on hand 1, insurance covers every hand, and splits work on every hand.
- Tap a player sitting at your table to talk to them.
- Craps shows the point, a coaching line that says what to do next, and the pass line's **Odds**
  bet right behind it (pays true odds, no house edge; it pulses when a point is set). Props and side
  bets fold away under "Props & side bets". On phones, roulette turns upright: three columns of
  numbers, twelve rows.
- The night ends at 4 AM: sleep before then. Dolores has one eight-hour shift a day, and energy
  drinks lose their kick after the second one.

## Saving

The game autosaves to browser storage after every round, in one of three slots. Whenever you like,
use **☰ → Save a copy to another slot**: you keep playing in your own slot, and the copy waits
in the one you pick (the title screen and the slot list show which slot it's a copy of, and when it
was saved). If it goes badly, **☰ → Load another slot** brings the copy back. Use **☰ → Export save
file** to download a backup `.json`, and **Import save file** on the title screen to load one,
including on another computer.

The title screen is The Meridian's: a neon sign over a city at night in the rain, the tower in the
middle with its beacon, and your three slots.

## Controls

Pick a chip in the rack, then click a betting spot to add it. Right-click (or long-press on touch)
removes the last chip. Keyboard shortcuts are shown on the action buttons (Space deals).

Everything works from the keyboard and with a screen reader: Tab moves between chips, betting
spots and buttons; the arrow keys change the selected chip; Enter or Space on a betting spot adds a
chip and Backspace takes one off. Each spot announces its name and current bet, and results and the
session profit and loss are read out as they change. On touch screens the buttons are sized for
fingers.

## Tests

```
node tests/run.js                 # everything, about three minutes
node tests/run.js level2          # one level
node tests/run.js level3 ending   # anything matching all the words
```

They need Node and Playwright with Chromium. Each case plays the real game in its own browser: a new
player's first steps, saves, every table (the bankroll has to match the wins and losses to the penny),
the slots, a poker tournament, Level 2's case through its real panels and all its endings, the Barman,
everything you can use in the bedsit and Level 3's endings. `files.test.js` also builds the website copy
and the private copy and starts a game in each. `PAGE=<url>` tests another copy
(`PAGE=http://localhost:8000/` with a local server plays it with the pictures), `JOBS=2` runs fewer at
once. Nothing in a test reaches the internet, so real AI chat isn't covered.

`tools/build-artifact.py <new-folder>` packages the private copy for claude.ai.
