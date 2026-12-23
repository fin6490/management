/* The case: Level 2's investigation. From the moment the box in your car is open it's a set of questions,
   not a list of errands. They can be worked in any order, most have more than one way in, and the notebook
   (📓 Leads) holds what you've heard rather than where to go. Stuck? "Think it through" gives a nudge, then
   says it plainly.
   The set pieces and puzzles here:
   - Tommy's shoe: count cards for him, and bet your own money that you're right.
   - Stan's dice: the key to the service level against your stake (or a hot dog).
   - The archive: year-old reels filed by the day of the year, in the dark, with the Barman down there.
   - The tape desk: three recorders, one with its clock wrong. Work out what time things really happened.
   - The Salon ledger: who came to wash money, not to play it, and a wager on your answer.
   - The fuse board: lights back on in the car park, if you can balance the load.
   - The roof: Vale lies five times, and you answer each lie with something you actually found. */
const L2Case = (() => {
  const S = () => L2.state, has = k => L2.has(k), set = (k, v) => L2.set(k, v), clue = k => !!S().clues[k];
  const say = (...a) => L2.ui.say(...a), choose = (...a) => L2.ui.choose(...a), panel = (...a) => L2.ui.panel(...a);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const pickOne = a => a[Math.floor(Math.random() * a.length)];

  /* ======================= the questions ======================= */
  const HARD = ['cctv', 'confession', 'ledger', 'lanyard', 'search']; // what a detective can use
  const hard = () => HARD.filter(clue).length;
  const LEADS = [
    { id: 'who', icon: '🚗', q: 'Who from work knew you\'d be away?', ready: () => has('boxDone'), done: () => clue('delia'),
      heard: ['Nora\'s message: "One of your work people, I think? Big guy."'], hint: ['The night shift all drink in the same place when they clock off. Somebody pours for them.', 'Delia Brandt, behind the bar at the Low Tide on Harbour Road. She came to the funeral.'] },
    { id: 'house', icon: '🏚️', q: 'What did they want in the house?', ready: () => has('boxDone'), done: () => clue('lanyard') && clue('search'),
      heard: ['The police said nothing was taken.', () => clue('search') ? 'Upstairs was searched, not robbed.' : null, () => clue('lanyard') && !has('roster') ? 'A lanyard tag, number 1170. Somewhere there\'s a list of whose is whose.' : null], hint: ['You\'ve never been back to look for yourself. You still have a key.', '17 Calder Street, upstairs. The power\'s off, so take a torch (Sully sells them), and know where the wardrobes are.'] },
    { id: 'tapes', icon: '📼', q: 'Where was everybody that night?', ready: () => has('boxDone'), done: () => clue('cctv'),
      heard: ['You ran the Meridian\'s cameras for six years.', () => has('archiveTold') ? 'Last October\'s reels are in the archive on the service level, under the casino.' : null, () => reels() && !clue('cctv') ? `Reels in your coat: ${reels()} of 3.` : null, () => has('stanKey') ? 'Stan\'s key opens the service door in the car park.' : null, () => has('dayWall') ? 'The archive files by the day of the year.' : null],
      hint: ['Your badge is dead. Somebody could switch it back on, and somebody else has a key to the floor underneath.', () => reels() >= 3 ? 'You have all three reels. Play them on the desk in The Eye.' : has('archiveTold') || has('stanKey') || has('badgeOn') ? 'The archive is on the service level: down from The Eye, or through the service door in the car park. 17 October is the 290th day of the year.' : 'Tommy Quinn, in the blackjack pit, can switch your badge on (he\'ll need a reason: talk to Delia first). Or Stan, in the car park booth, has the service key and likes a game of dice.'] },
    { id: 'money', icon: '💵', q: 'What had you found before the trip?', ready: () => has('boxDone'), done: () => clue('ledger'),
      heard: ['You flagged something. High-limit money. You can\'t remember what.', () => S().met.margaux || has('salonTold') ? 'Margaux Reyes, who signs the numbers, sits in the Salon every night.' : null, () => has('salonTold') ? 'The Salon door: ten thousand dollars in your hand, or a member\'s word.' : null], hint: ['Big money plays in one room at the Meridian, and the person who signs for it plays there too.', 'The Salon, at the back of the casino floor. Show the doorman $10,000, or win Sully\'s back-room card game (ask Lou at the Low Tide), or do Raj at the cab rank a favour: he\'s holding something that belongs to a member.'] },
    { id: 'tommy', icon: '🃏', q: 'Why was Tommy wearing Rourke\'s badge?', ready: () => clue('cctv'), done: () => clue('confession'), heard: ['The man on the staff door camera wears a pit boss\'s jacket.'], hint: ['He\'s been waiting a year for somebody to ask.', 'Tommy Quinn, in the blackjack pit.'] },
    { id: 'rabbit', icon: '🐇', q: 'Where is Mr. Buttons?', ready: () => has('noRabbit') || has('moriGarage'), done: () => clue('rabbit'), heard: ['Ellie\'s rabbit isn\'t on her bed. She never slept without him.', () => has('moriGarage') ? 'Mori: "Car park. I\'ll be in my car with the doors locked."' : null], hint: ['The police logged everything in that house. Somebody on the force never liked how the case closed.', () => has('moriGarage') ? 'Detective Mori is in the Meridian car park.' : `Detective Mori won\'t move on a feeling. Get her three solid things and she\'ll ring you. You have ${hard()}.`] },
    { id: 'pass', icon: '🔐', q: 'What did Ellie call the dog?', ready: () => clue('rabbit'), done: () => clue('drive'), heard: ['The drive wants a password: the one she loved before she\'d met him, and her lucky number, the way SHE would write it.'], hint: ['There was never a dog. But there was going to be, and she wrote about him.', () => clue('biskit') ? 'BISKIT, the way she spelled it, and then the number in the gold star on her drawing.' : 'Her desk, in her room, upstairs at 17 Calder Street. Then the number in the gold star on her drawing.'] },
    { id: 'room', icon: '🔑', q: 'Who is waiting in 1717?', ready: () => clue('drive'), done: () => clue('photo'), heard: ['"Room 1717. Come alone. — A.V."'], hint: ['The hotel is over the casino.', 'The hotel lift, on the casino floor or from Meridian Avenue. Seventeenth floor.'] },
    { id: 'roof', icon: '🌧️', q: 'Can you prove it to his face?', ready: () => clue('photo'), done: () => has('finale') || has('done'), heard: ['"Roof. Bring it. Come alone."', () => `He'll lie. You have ${LIES.filter(l => l.ev.some(clue)).length} of the 5 answers you might need.`], hint: ['Anything you haven\'t found is a lie he gets away with.', () => 'Still open: ' + (LIES.filter(l => !l.ev.some(clue)).map(l => l.gap).join('; ') || 'nothing. Go up.')] },
  ];
  const val = x => typeof x === 'function' ? x() : x;
  const openLeads = () => LEADS.filter(l => l.ready() && !l.done());
  // the line at the top of the screen, once the case is open: the question you're working on
  function line() {
    const o = openLeads(); if (!o.length) return null;
    const p = o.find(l => l.id === S().pin);
    return `${L2Night.hour()} · ${p ? p.q : o.length === 1 ? o[0].q : `${o.length} open questions (📓)`}`;
  }
  function leadsTab(refresh) {
    const st = S(); st.hints = st.hints || {};
    const box = h('div', h('p.l2-read', `${L2Night.hour()}. Work these in any order. Nobody is going to tell you where to go.`));
    for (const l of LEADS.filter(l => l.ready())) {
      const done = l.done(), n = st.hints[l.id] || 0;
      box.append(h('div.l2-clue.l2-lead' + (done ? '.got' : ''), h('b', `${done ? '✅' : l.icon} ${l.q}`),
        done ? null : l.heard.map(val).filter(Boolean).map(t => h('p', t)),
        done ? null : l.hint.slice(0, n).map(t => h('p.l2-nudge', '💭 ' + val(t))),
        done ? null : h('div.l2-lrow', h('button.l2-btn' + (st.pin === l.id ? '.on' : ''), { 'aria-pressed': String(st.pin === l.id), onclick: () => { st.pin = st.pin === l.id ? null : l.id; App.save(); L2.hud(); refresh(); } }, st.pin === l.id ? '📌 Working on it' : '📌 Work on this'),
          n < l.hint.length ? h('button.l2-btn.ghost', { onclick: () => { st.hints[l.id] = n + 1; App.save(); refresh(); } }, n ? 'Just tell me' : 'Think it through') : null)));
    }
    return box;
  }
  // called whenever you find something
  function found() {
    L2Night.later();
  }
  // Mori rings when there's enough to work with, the next time you have a quiet moment
  let ringing = false;
  async function tick() {
    if (ringing || has('moriGarage') || clue('rabbit') || hard() < 3 || has('done') || R3.busy || L2Night.on || document.querySelector('.l2-over')) return;
    ringing = true;
    await L2.phone([{ who: 'mori', text: `${(App.state.name || 'you').split(' ')[0]}? Detective Hana Mori. We met at the hospital, you won't remember. ${clue('delia') ? 'Delia Brandt rang me. She says' : 'Word is'} you've been asking questions.` },
      { who: 'mori', text: 'I never liked how that case closed. I couldn\'t reopen it on a feeling. From what I hear, you\'ve got more than a feeling.' },
      { who: 'mori', text: 'I have something of Ellie\'s. I\'m in the Meridian car park, in my car, with the doors locked. *a pause* The lights down here just went. Bring a torch.' }]);
    set('moriGarage'); ringing = false; if (R3.area === 'garage') await L2.go('garage', [R3.player.x, R3.player.y, 0]); L2.hud();
  }

  /* ======================= Tommy's shoe ======================= */
  // three runs through the deck, faster each time; call the count exactly. Two out of three does it, and
  // you can back yourself with real money on every one
  const hiLo = r => ['2', '3', '4', '5', '6'].includes(r) ? 1 : ['7', '8', '9'].includes(r) ? 0 : -1;
  function shoe() {
    return panel('Tommy deals a shoe', done => {
      const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], suits = ['♠', '♥', '♦', '♣'];
      const RUNS = [[14, 820, 1], [18, 700, 1], [11, 980, 2]]; let run = 0, right = 0, stake = 0;
      const wrap = h('div.l2-count'), cards = h('div.l2-cards'), info = h('p.l2-read'), foot = h('div.l2-opts'); wrap.append(cards, info, foot);
      const show = cs => cards.replaceChildren(...cs.map(c => h('div.l2-card.flip' + (c ? (c.s === '♥' || c.s === '♦' ? '.red' : '') : '.back'), c ? c.r + c.s : '?')));
      const intro = () => {
        const [n, , two] = RUNS[run], slow = document.body.classList.contains('l2-shakes');
        show([null]); info.textContent = `${run ? '' : 'Hi-Lo, the way you used to: 2 to 6 are +1, 7 to 9 are nothing, tens and aces are −1. '}Run ${run + 1} of 3: ${n * two} cards${two > 1 ? ', two at a time' : ''}. Two runs out of three and he'll do it.${slow ? ' Your hands are shaking. So are the cards.' : ''}`;
        const bets = [0, 100, 500].filter(b => b <= S().cash);
        foot.replaceChildren(...bets.map(b => h('button.l2-btn' + (b ? '' : '.go'), { onclick: () => { stake = b; go(); } }, b ? `Back yourself: ${fmt(b)}` : 'Deal')));
      };
      const go = async () => {
        foot.replaceChildren(); const [n, ms, two] = RUNS[run]; let count = 0;
        for (let i = 0; i < n; i++) { if (!wrap.isConnected) return; const cs = Array.from({ length: two }, () => ({ r: RNG.pick(ranks), s: RNG.pick(suits) })); for (const c of cs) count += hiLo(c.r); show(cs); info.textContent = `${i + 1} of ${n}`; SFX.card && SFX.card(); await wait(ms); }
        if (!wrap.isConnected) return; show([null]); info.textContent = 'What\'s the count?'; let v = 0; const out = h('b.l2-num', '0');
        const step = d => { v += d; out.textContent = (v > 0 ? '+' : '') + v; };
        foot.replaceChildren(h('button.l2-btn', { onclick: () => step(-1), 'aria-label': 'One less' }, '−'), out, h('button.l2-btn', { onclick: () => step(1), 'aria-label': 'One more' }, '+'), h('button.l2-btn.go', { onclick: () => {
          const ok = v === count; run++; if (ok) right++; if (stake) { if (ok) L2Money.earn(stake); else L2Money.pay(Math.min(stake, S().cash)); }
          const money = stake ? (ok ? ` He counts you out ${fmt(stake)}.` : ` He takes your ${fmt(stake)} without looking at you.`) : '';
          info.textContent = (ok ? `${count > 0 ? '+' : ''}${count}. Dead on.` : `It was ${count > 0 ? '+' : ''}${count}.`) + money;
          const over = right >= 2 || run >= 3 || run - right >= 2;
          foot.replaceChildren(h('button.l2-btn.go', { onclick: () => over ? done(right >= 2) : intro() }, over ? (right >= 2 ? 'Hold out your badge' : 'Put the cards down') : 'Again'));
        } }, 'Call it'));
      };
      intro(); return wrap;
    }, { closeLabel: null });
  }

  /* ======================= Stan's dice ======================= */
  // Pig: roll as often as you dare, a one loses the lot. First to 50. His key against your stake
  const FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  function pig(stake) {
    return panel('Stan\'s dice · first to 50', done => {
      let you = 0, stan = 0, turn = 0, busy = false;
      const die = h('div.l2-die', '⚅'), sc = h('p.l2-pig'), msg = h('p.l2-read', 'Roll as many times as you like and bank the total. Roll a one and the turn\'s total is gone.'), roll = h('button.l2-btn.go', 'Roll'), bank = h('button.l2-btn', 'Bank it');
      const paint = () => { sc.replaceChildren(h('span', h('small', 'You'), h('b', String(you))), h('span.t', h('small', 'This turn'), h('b', String(turn))), h('span', h('small', 'Stan'), h('b', String(stan)))); roll.disabled = busy; bank.disabled = busy || !turn; };
      const toss = async () => { SFX.dice ? SFX.dice() : SFX.chip && SFX.chip(); die.classList.remove('roll'); void die.offsetWidth; die.classList.add('roll'); for (let i = 0; i < 5; i++) { die.textContent = FACES[1 + Math.floor(Math.random() * 6)]; await wait(55); } const v = RNG.pick([1, 2, 3, 4, 5, 6]); die.textContent = FACES[v]; return v; };
      const end = win => { busy = true; paint(); msg.textContent = win ? 'Stan pushes the key across the counter with one finger. "Fair\'s fair."' : `Stan pockets your ${fmt(stake)}. "Bad luck. Same again?"`; roll.replaceWith(h('button.l2-btn.go', { onclick: () => done(win ? 'win' : 'lose') }, win ? 'Take the key' : 'Leave it there')); bank.remove(); };
      const his = async () => {
        busy = true; turn = 0; paint(); let t = 0; await wait(500);
        // he holds at about 20, and pushes harder when you're nearly home
        for (;;) { if (!die.isConnected) return; const v = await toss(); if (v === 1) { msg.textContent = 'Stan rolls a one and says a word his mother wouldn\'t like.'; t = 0; break; } t += v; msg.textContent = `Stan: ${t} this turn...`; if (stan + t >= 50 || t >= (you >= 40 ? 24 : 19)) { stan += t; msg.textContent = `Stan banks ${t}.`; break; } await wait(420); }
        if (stan >= 50) return end(false); busy = false; paint();
      };
      roll.onclick = async () => { if (busy) return; busy = true; paint(); const v = await toss(); busy = false; if (v === 1) { msg.textContent = `A one. ${turn ? turn + ' points, gone.' : 'Nothing lost.'}`; return his(); } turn += v; msg.textContent = `${v}. That's ${turn} this turn.`; if (you + turn >= 50) { you += turn; return end(true); } paint(); };
      bank.onclick = () => { if (busy || !turn) return; you += turn; msg.textContent = `You bank ${turn}.`; SFX.chip && SFX.chip(); his(); };
      paint(); return h('div.l2-count', sc, die, msg, h('div.l2-opts', roll, bank));
    }, { closeLabel: null });
  }
  const STAKE = 200;
  // extra lines when you tap Stan
  const stanRows = () => !has('boxDone') || has('stanKey') || clue('cctv') ? [] : [['stan_key', '🗝️ Ask about the service door'], ...(S().stanDog ? [['stan_dog', '🌭 Give him the hot dog']] : [])];
  async function stan(c) {
    const who = { name: 'Stan', who: 'x' };
    if (c === 'stan_dog') { delete S().stanDog; set('stanKey'); L2Life.lift(4, 'a good turn'); return say([{ ...who, text: '*He opens the paper like it\'s a letter from home.* Onions. Everything. *He doesn\'t say anything for a bit.* My wife had me on salad.' }, { ...who, text: '*The key goes into your hand with a paper napkin round it.* I never saw you. And mind yourself. The lights are bad down there and I don\'t like the noises.' }]); }
    if (!has('stanTold')) { set('stanTold'); await say([{ ...who, text: 'The service door? That\'s all the back corridors. Laundry, plant, the tape archive. *He pats a ring of keys.* I\'m not supposed to. Rourke would have my pension.' }, { ...who, text: 'But I\'ve been sat here forty years with nobody to throw dice with. First to fifty. You win, you borrow the key and I was doing my crossword. I win, I keep your two hundred.' }, { ...who, text: 'Or bring me one of Gus\'s hot dogs with everything on it. I\'m not made of stone.' }]); set('stanDogAsk'); }
    const a = await choose(`First to fifty. Your ${fmt(STAKE)} against the service key. You have ${fmt(S().cash)}.`, [...(S().cash >= STAKE ? [['play', `🎲 Throw the dice (${fmt(STAKE)})`]] : []), ['no', S().cash >= STAKE ? 'Not now' : 'You haven\'t got it. Gus\'s stand is on Harbour Road.']]);
    if (a !== 'play') return;
    L2Money.pay(STAKE); const r = await pig(STAKE);
    if (r === 'win') { L2Money.earn(STAKE); set('stanKey'); App.count('l2_pig'); L2.toast('🗝️ The service key. The door is in the far wall of the car park.'); }
    else if (r === 'lose') L2Life.lift(-2, 'Stan\'s dice');
  }

  /* ======================= the archive ======================= */
  // reels are filed by the day of the year. 17 October is day 290
  const REELS = { doors: ['STAFF DOOR', '1'], cars: ['CAR PARK EXIT', '2'], rooms: ['BAR AND SALON', '3'] }, DAY = 290;
  const reels = () => Object.keys(S().reels || {}).length;
  async function rack(k) {
    const [name, no] = REELS[k], r = S().reels = S().reels || {};
    if (r[k] || clue('cctv')) return say([{ who: 'narr', text: '*A gap on the shelf the width of one reel, and the dust around it.*' }]);
    const days = { doors: [17, 260, 289, 290, 291, 317], cars: [107, 280, 290, 300, 317, 1017], rooms: [170, 271, 287, 290, 294, 327] }[k];
    const c = await choose(`Rack ${no}: ${name}. Grey tins, a number stencilled on each. No dates.`, [...days.map(d => [d, `Reel ${no} · ${String(d).padStart(3, '0')}`]), ['no', 'Leave it']]);
    if (c === 'no' || c == null) return;
    if (c !== DAY) { L2Night.smash(1); L2Night.lure(R3.player.x, R3.player.y, 40); return say([{ who: 'narr', text: '*You ease it out, thumb the lid, and tilt it to what light there is. The wrong night. As you push it back the tin beside it slides, and goes, and hits the concrete like a dropped tray.*' }, { who: 'narr', text: '*Something down here heard that.*' }]); }
    r[k] = 1; App.save(); App.count('l2_reel'); L2.toast(`📼 ${name}, reel 290 (${reels()} of 3)`);
    await say([{ who: 'narr', text: `*${name} · 290. The seventeenth of October. It weighs nothing at all.*` }]);
    if (reels() === 3) L2.toast('📼 All three. The tape desk is up in The Eye.');
  }
  async function dayWall() {
    set('dayWall');
    await panel('Pinned to the wall', () => h('div', h('p.l2-read', 'A laminated sheet, in your own handwriting. You wrote the filing system. Of course you did.'), h('div.l2-doc', h('p', h('b', 'ARCHIVE: HOW TO FILE A REEL')), h('p', 'One reel per camera group per day. Rack 1 doors, rack 2 car park, rack 3 rooms.'), h('p', 'Number each tin by the day of the year, not the date. 1 January is 001. 1 February is 032. 1 March is 060 (ignore leap years, life is short).'), h('p', h('b', 'Days in each month: '), 'Jan 31 · Feb 28 · Mar 31 · Apr 30 · May 31 · Jun 30 · Jul 31 · Aug 31 · Sep 30 · Oct 31'), h('p', 'Put it back where you found it. The tins are LOUD.'))));
  }

  /* ======================= the tape desk ======================= */
  // each reel runs on its own recorder's clock. The car park's is 34 minutes slow: the lightning that dips
  // every picture at 21:26 dips that one at 20:52. Events are in the reel's own time
  const SLOW = 34, hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, T = (hh, mm) => hh * 60 + mm;
  const TAPES = {
    doors: { name: 'STAFF DOOR', tab: 'Staff door', dip: T(21, 26), ev: [[T(20, 41), 'cleaner', 'A cleaner goes out with two bags and comes back with none.'], [T(21, 5), 'none', 'Nobody. The door, the reader, a poster about lifting with your knees.'], [T(21, 15), 'tommy', 'Reader log: C. ROURKE, LEVEL 5. A heavy-set man in a pit boss\'s jacket and a blue tie holds a badge to the reader, looks straight up at the camera, and looks away.'], [T(21, 58), 'guard', 'Hollis on his round. He tries the handle, writes something down, walks on.'], [T(22, 40), 'none', 'Nobody.']] },
    cars: { name: 'CAR PARK EXIT', tab: 'Car park', dip: T(20, 52), ev: [[T(20, 38), 'none', 'The barrier, down. Rain blowing in under the door.'], [T(20, 57), 'car', 'A big grey saloon comes up the ramp with one man in it and doesn\'t wait for the barrier to finish. The headlights burn out the number plate.'], [T(21, 6), 'off', 'NO SIGNAL. System log: cameras offline, "scheduled maintenance". Authorised: C. ROURKE.'], [T(21, 56), 'none', 'Picture back. The barrier, down.'], [T(22, 18), 'carback', 'The same grey saloon comes back. The driver gets out to work the barrier by hand: a big man in a dark coat, soaked to the skin.']] },
    rooms: { name: 'BAR AND SALON', tab: 'Bar', dip: T(21, 26), ev: [[T(20, 52), 'vale', 'Augustin Vale comes out of his office, says one sentence to a very big man in a dark coat, and goes into the Salon smiling.'], [T(21, 20), 'bar', 'Two hundred people, and none of them is the man in the dark coat.'], [T(21, 47), 'margaux', 'Margaux Reyes signs a cash-out at the cage. She reads the page twice.'], [T(22, 35), 'vale', 'Vale takes a phone call by the bar. He listens. He sits down.']] },
  };
  function monitor(c, kind, cam, time, dip) {
    const W = 320, H = 180, g = c.getContext('2d'); g.save(); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    const F = (x, y, w, h2, col) => { g.fillStyle = col; g.fillRect(x, y, w, h2); };
    if (kind === 'off') { F(0, 0, W, H, '#0a0d0b'); for (let i = 0; i < 900; i++) F(Math.random() * W, Math.random() * H, 2, 1, `rgba(170,210,180,${Math.random() * .3})`); g.fillStyle = '#9fe0a8'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('NO SIGNAL', W / 2, H / 2 + 6); }
    else {
      const man = (x, y, s, coat, o = {}) => { g.save(); g.translate(x, y); g.scale(s, s); F(-9, -34, 7, 34, '#0c120e'); F(2, -34, 7, 34, '#0c120e'); g.fillStyle = coat; g.beginPath(); g.moveTo(-13 - (o.wide || 0), -30); g.lineTo(-15 - (o.wide || 0), -66); g.quadraticCurveTo(0, -76, 15 + (o.wide || 0), -66); g.lineTo(13 + (o.wide || 0), -30); g.closePath(); g.fill(); if (o.shirt) { F(-4, -68, 8, 22, '#c8dccb'); F(-1.5, -66, 3, 20, o.tie || '#345'); } g.fillStyle = '#8fae95'; g.beginPath(); g.ellipse(0, -80, 7.5, 9.5, 0, 0, 7); g.fill(); g.fillStyle = o.hair || '#26332a'; g.beginPath(); g.ellipse(0, -85, 8, 6, 0, Math.PI, 0); g.fill(); if (o.long) F(-9, -86, 4, 16, o.hair || '#26332a'); if (o.arm) { g.strokeStyle = coat; g.lineWidth = 7; g.beginPath(); g.moveTo(12, -60); g.lineTo(30, -52); g.stroke(); F(29, -57, 6, 9, '#cfe'); } g.restore(); };
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a2a20'); gr.addColorStop(1, '#0c1510'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (cam === 'doors') { F(0, 128, W, 52, '#17231b'); F(112, 36, 74, 94, '#33483a'); F(118, 42, 62, 88, '#24352a'); F(170, 84, 5, 9, '#9fc'); F(204, 74, 12, 20, '#0a0f0c'); F(208, 78, 4, 4, kind === 'tommy' ? '#6f6' : '#f66'); F(30, 52, 44, 56, '#4a6250'); g.fillStyle = '#1a2a20'; g.font = 'bold 6px sans-serif'; g.fillText('LIFT WITH', 33, 74); g.fillText('YOUR KNEES', 32, 86);
        if (kind === 'tommy') man(178, 168, 1.15, '#3c4a52', { shirt: true, tie: '#3a62a8', wide: 4, arm: true, hair: '#4a3a2a' }); if (kind === 'cleaner') { man(120, 166, 1, '#5a7a66'); F(134, 140, 14, 22, '#0a0f0c'); F(98, 142, 13, 20, '#0a0f0c'); } if (kind === 'guard') man(150, 168, 1.1, '#1a221d', { shirt: true, wide: 3, hair: '#111' }); }
      if (cam === 'cars') { g.fillStyle = '#1d2b22'; g.beginPath(); g.moveTo(60, H); g.lineTo(130, 66); g.lineTo(206, 66); g.lineTo(290, H); g.fill(); F(122, 30, 92, 38, '#060a08'); g.strokeStyle = 'rgba(190,220,200,.35)'; g.lineWidth = 1; for (let i = 0; i < 26; i++) { const x = 124 + (i * 37) % 88, y = 32 + (i * 19) % 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 8); g.stroke(); }
        F(66, 88, 8, 60, '#3a4a3f'); g.save(); g.translate(70, 96); g.rotate(kind === 'car' ? -.75 : 0); for (let i = 0; i < 9; i++) F(i * 18, -3, 18, 6, i % 2 ? '#8a2a22' : '#cfd8cf'); g.restore();
        if (kind === 'car' || kind === 'carback') { const x = kind === 'car' ? 168 : 186; F(x - 40, 104, 82, 30, '#5c6a62'); g.fillStyle = '#4a5850'; g.beginPath(); g.moveTo(x - 28, 105); g.lineTo(x - 18, 86); g.lineTo(x + 20, 86); g.lineTo(x + 30, 105); g.fill(); F(x - 16, 90, 34, 13, '#0d1410'); F(x - 34, 132, 14, 9, '#050706'); F(x + 20, 132, 14, 9, '#050706'); for (const s of [-32, 34]) { const q = g.createRadialGradient(x + s, 116, 1, x + s, 116, 26); q.addColorStop(0, 'rgba(255,255,240,.95)'); q.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = q; g.fillRect(x + s - 26, 90, 52, 52); } } if (kind === 'carback') man(108, 170, 1.25, '#10161a', { wide: 6, hair: '#333' }); }
      if (cam === 'rooms') { F(0, 118, W, 62, '#15211a'); F(0, 70, 150, 50, '#2a3a30'); for (let i = 0; i < 14; i++) F(8 + i * 10, 48, 5, 20, ['#4a6a56', '#6a7a5a', '#3a5a4a'][i % 3]); F(210, 26, 84, 94, '#241d1a'); F(218, 34, 68, 86, '#120e0c'); g.fillStyle = '#c8b070'; g.font = 'bold 9px serif'; g.fillText('THE SALON', 226, 22); for (let i = 0; i < 9; i++) man(18 + i * 23, 150 + (i % 3) * 10, .55, ['#33463a', '#4a3a3a', '#2a3a4a'][i % 3], { long: i % 2 });
        if (kind === 'vale') man(200, 172, 1.05, '#d8ded6', { shirt: true, tie: '#7a1a1a', hair: '#dfe5df' }); if (kind === 'vale' && time < T(21, 0)) man(238, 174, 1.25, '#10161a', { wide: 7, hair: '#333' }); if (kind === 'margaux') man(196, 172, 1, '#7a3038', { long: true, hair: '#b09a60' }); }
      if (dip) { F(0, 0, W, H, 'rgba(235,255,240,.82)'); }
    }
    for (let y = 0; y < H; y += 3) F(0, y, W, 1, 'rgba(0,0,0,.22)'); const v = g.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 190); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.textAlign = 'left'; g.fillStyle = dip ? '#0a2a12' : '#c8ffd0'; g.font = 'bold 11px monospace'; g.fillText(`${TAPES[cam].name}`, 8, 16); g.textAlign = 'right'; g.fillText(`17 OCT  ${hm(time)}`, W - 8, 16); g.restore();
  }
  function tapeDesk() {
    return panel('The tape desk · 17 October, last year', done => {
      let cam = 'doors', time = T(20, 36); const seen = S().taped = S().taped || {};
      const cv = h('canvas.l2-mon', { width: 640, height: 360 }), cap = h('p.l2-read.l2-cap'), tabs = h('div.l2-tabs'), sl = h('input.l2-scrub', { type: 'range', min: T(20, 30), max: T(22, 55), step: 1, value: time, 'aria-label': 'Tape position' });
      const evAt = () => { let e = TAPES[cam].ev[0]; for (const x of TAPES[cam].ev) if (time >= x[0]) e = x; return e; };
      const paint = () => { const e = evAt(), X = TAPES[cam], dip = time === X.dip, here = time - e[0] <= 3 && time >= e[0] || e[1] === 'off'; monitor(cv, here ? e[1] : 'none', cam, time, dip);
        cap.textContent = dip ? 'Lightning. The whole picture jumps to white for a second. Every camera in the building shares one supply, so every reel would have caught this.' : here ? e[2] : '...'; if (here) { seen[cam + e[0]] = 1; } if (dip) seen[cam + 'dip'] = 1;
        tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === cam)); };
      for (const k in TAPES) tabs.append(h('button', { 'data-k': k, onclick: () => { cam = k; paint(); } }, TAPES[k].tab));
      const go = t => { time = Math.max(T(20, 30), Math.min(T(22, 55), t)); sl.value = time; paint(); };
      sl.addEventListener('input', () => { time = +sl.value; paint(); }); sl.addEventListener('keydown', e => e.stopPropagation());
      const skip = d => { const marks = [...TAPES[cam].ev.map(e => e[0]), TAPES[cam].dip].sort((a, b) => a - b), n = d > 0 ? marks.find(m => m > time) : marks.reverse().find(m => m < time); if (n != null) go(n); };
      const ctl = h('div.l2-ctl', h('button.l2-btn', { onclick: () => skip(-1), 'aria-label': 'Back to the last movement' }, '⏮'), h('button.l2-btn', { onclick: () => go(time - 1), 'aria-label': 'Back a minute' }, '−1'), sl, h('button.l2-btn', { onclick: () => go(time + 1), 'aria-label': 'On a minute' }, '+1'), h('button.l2-btn', { onclick: () => skip(1), 'aria-label': 'On to the next movement' }, '⏭'));
      // your report: three blanks
      const sel = (opts) => { const s = h('select.l2-sel', opts.map(([v, l]) => h('option', { value: v }, l))); s.addEventListener('keydown', e => e.stopPropagation()); return s; };
      const who = sel([['', 'who?'], ['rourke', 'Cal Rourke'], ['tommy', 'Tommy Quinn'], ['hollis', 'Hollis'], ['vale', 'Augustin Vale']]);
      const clock = label => { let v = T(21, 0); const o = h('b.l2-num', hm(v)); const st = d => { v = Math.max(T(20, 0), Math.min(T(23, 59), v + d)); o.textContent = hm(v); }; const el = h('span.l2-clock', { role: 'group', 'aria-label': label }, h('button.l2-btn', { onclick: () => st(-10), 'aria-label': 'Ten minutes earlier' }, '−10'), h('button.l2-btn', { onclick: () => st(-1), 'aria-label': 'One minute earlier' }, '−1'), o, h('button.l2-btn', { onclick: () => st(1), 'aria-label': 'One minute later' }, '+1'), h('button.l2-btn', { onclick: () => st(10), 'aria-label': 'Ten minutes later' }, '+10')); return { el, get v() { return v; } }; };
      const left = clock('Time the car left'), back = clock('Time the car came back'), msg = h('p.l2-read', ' ');
      const check = h('button.l2-btn.go', { onclick: () => {
        const r = [who.value === 'tommy', left.v === T(20, 57) + SLOW, back.v === T(22, 18) + SLOW], n = r.filter(Boolean).length;
        if (n === 3) { SFX.win && SFX.win(); return done(true); }
        const raw = left.v === T(20, 57) || back.v === T(22, 18);
        msg.textContent = raw ? 'You reach for the pen, and stop. The lightning hit the whole building in the same instant. So why don\'t all three reels say the same time when it does?' : `${['None of it holds up', 'One of the three holds up', 'Two of the three hold up'][n]}. Nobody will sign this yet.`;
      } }, 'Write it up');
      setTimeout(paint);
      return h('div', tabs, cv, cap, ctl, h('div.l2-report', h('b', 'YOUR REPORT, one year late'), h('p', 'Rourke\'s badge opened the staff door at 21:15. The man holding it was ', who, '.'), h('p', 'The grey saloon really left the building at '), left.el, h('p', 'and really came back at '), back.el), msg, check);
    }, { wide: true });
  }

  /* ======================= the Salon ledger ======================= */
  // dirty cash in, hardly any play, a clean cheque out. All three, or it isn't washing
  const ROWS = [
    // name, in, how, wagered, out, how
    ['K. Albright', 50000, 'cash', 46200, 12000, 'cash'], ['Mr. Grey', 250000, 'cash', 5100, 249400, 'cheque'], ['D. Osei', 30000, 'wire', 81000, 0, '—'], ['P. Lindqvist', 200000, 'wire', 2800, 199100, 'cheque'],
    ['L. Moreau', 75000, 'cash', 222000, 91000, 'cheque'], ['Mr. Pike', 180000, 'cash', 3900, 179200, 'cheque'], ['T. Brandt', 15000, 'cash', 39500, 22800, 'cash'], ['A. Farouk', 90000, 'cash', 2200, 88700, 'cash'],
    ['Ms. Lane', 400000, 'cash', 7600, 398000, 'cheque'], ['R. Castellano', 120000, 'cash', 410000, 296000, 'cheque'], ['G. Whitlock', 310000, 'marker', 8800, 303000, 'cheque'], ['Mr. Holt', 320000, 'cash', 6200, 318900, 'cheque'], ['S. Ng', 260000, 'cash', 158000, 241000, 'cheque'],
  ], BAD = new Set([1, 5, 8, 11]);
  function ledger(stake) {
    return panel('The Salon ledger · 12 to 18 October', done => {
      const picked = new Set(); let tries = 0, money = stake;
      const msg = h('p.l2-read', `"Some of these people came to play," Margaux says. "Some of them came to do laundry."${stake ? ` ${fmt(stake)} says you can tell me which, first time.` : ''}`);
      const tbl = h('table.l2-ledger', h('tr', ['Player', 'Bought in', 'Wagered', 'Left with'].map(t => h('th', t))), ROWS.map((r, i) => h('tr', { tabindex: 0, onclick: e => { picked.has(i) ? picked.delete(i) : picked.add(i); e.currentTarget.classList.toggle('on'); }, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); e.currentTarget.click(); } } }, h('td', r[0]), h('td', fmt(r[1]), h('small', r[2])), h('td', fmt(r[3])), h('td', fmt(r[4]), h('small', r[5])))));
      const hint = h('button.l2-btn.ghost', { onclick: () => { msg.textContent = '"Think like the money," she says. "It arrives dirty. It has to leave clean. And the less that happens to it in between, the better." So: how did it come in, how did it go out, and did it do anything while it was here?'; hint.remove(); } }, 'Ask what she means');
      const check = h('button.l2-btn.go', { onclick: () => {
        if (!picked.size) return; const right = [...picked].filter(i => BAD.has(i)).length;
        if (right === BAD.size && picked.size === BAD.size) return done(tries ? 'right' : 'first');
        tries++; if (money) { money = 0; msg.textContent = `She draws your ${fmt(stake)} across the baize with one nail. "No. Look again. No charge this time."`; return; }
        msg.textContent = picked.size > BAD.size + 1 ? '"Now you\'re accusing everybody."' : right < picked.size ? `"${ROWS[[...picked].find(i => !BAD.has(i))][0]}? No. Look at the whole line, not just the number you like."` : `"${right === 3 ? 'Three' : right === 2 ? 'Two' : 'One'} of them, yes. There are more."`;
      } }, 'These ones');
      return h('div', msg, h('div.l2-scroll', tbl), h('div.l2-opts', check, hint));
    }, { wide: true });
  }
  async function margauxWager() {
    const c = await choose(`Margaux slides a leather ledger half out from under her elbow, and stops. "I never tell anybody anything for free. It's vulgar. Back yourself." You have ${fmt(S().cash)}.`, [...[1000, 5000].filter(n => S().cash >= n).map(n => [n, `Put ${fmt(n)} on it`]), [0, '"I\'ve paid enough for that book already."'], ['no', 'Not now']]);
    if (c === 'no' || c == null) return false;
    if (c) L2Money.pay(c); const r = await ledger(c); if (!r) return c ? (await say([{ who: 'margaux', text: 'Leaving the table forfeits the stake. You of all people know that.' }]), false) : false;
    if (r === 'first' && c) { L2Money.earn(c * 2); App.count('l2_wager'); L2.toast(`💵 Margaux pays up: ${fmt(c)}`); }
    return true;
  }

  /* ======================= the fuse board ======================= */
  const BREAK = { garage: { need: 17, set: [['LIGHTS', 5], ['LIFT', 9], ['PUMP', 6], ['FANS', 4], ['SIGN', 3], ['BARRIER', 8]] }, service: { need: 23, set: [['LIGHTS', 7], ['LAUNDRY', 11], ['BOILER', 9], ['FANS', 4], ['HOIST', 5], ['PUMP', 6]] } };
  function breakers(where) {
    const B = BREAK[where];
    return panel('The fuse board', done => {
      const onn = new Set(), dial = h('b.l2-num', '0 A'), msg = h('p.l2-read', `A card in a plastic sleeve: "Standby generator. Runs steady at ${B.need} amps. Any less it stalls, any more it trips." The LIGHTS have to be on, or what's the point.`);
      const row = h('div.l2-fuses', B.set.map(([n, a], i) => h('button.l2-fuse', { 'aria-pressed': 'false', onclick: e => { onn.has(i) ? onn.delete(i) : onn.add(i); const x = onn.has(i); e.currentTarget.classList.toggle('on', x); e.currentTarget.setAttribute('aria-pressed', x); SFX.click && SFX.click(); dial.textContent = [...onn].reduce((s, k) => s + B.set[k][1], 0) + ' A'; } }, h('i'), h('b', n), h('small', a + ' A'))));
      const go = h('button.l2-btn.go', { onclick: () => { const s = [...onn].reduce((q, k) => q + B.set[k][1], 0); if (s === B.need && onn.has(0)) return done(true); L2Night.smash(.7); L2Night.lure(R3.player.x, R3.player.y, 30); msg.textContent = s === B.need ? 'It runs, sweet and steady, in the pitch dark. The LIGHTS are off.' : s > B.need ? `${s} amps. A bang, a shower of blue sparks, and every switch drops. That was loud.` : `${s} amps. It coughs twice and dies. That was loud.`; } }, 'Throw the main switch');
      return h('div.l2-count', msg, dial, row, go);
    });
  }

  /* ======================= the roof: five lies ======================= */
  const LIES = [
    { say: 'Cal was in the building all night. His badge says so. The police checked.', ev: ['cctv', 'confession'], gap: 'proof Rourke wasn\'t where his badge says he was', back: c => c === 'cctv' ? 'That badge was in Tommy Quinn\'s hand at 21:15. And your grey car went up the ramp at 21:31. Your recorder runs slow, Augustin.' : 'Tommy Quinn swiped it for him. He\'ll say so to a judge. He\'s been waiting to.' },
    { say: 'A vagrant did it. He was sitting across the road in a wet coat. He practically confessed.', ev: ['lanyard', 'nora', 'eddie', 'call'], gap: 'proof of who was really at the house', back: c => c === 'lanyard' ? 'Tag 1170 was under the radiator on my landing. That isn\'t Eddie Marsh\'s number. It\'s Cal\'s.' : c === 'nora' ? 'Nora took a photograph. A big man, your car, your staff permit on the glass. Not Eddie Marsh.' : 'Eddie Marsh was the one who rang for help.' },
    { say: 'And what would I want from your house? You were an analyst. You counted things.', ev: ['ledger', 'search'], gap: 'what Vale stood to lose', back: c => c === 'ledger' ? 'I counted you. Four names, over a million dollars, one week, and every cheque to V. Holdings.' : 'Then why did he turn out my laptop bag and leave Nora\'s jewellery on the dresser?' },
    { say: 'If Cal went anywhere, he went on his own account. I was playing cards.', ev: ['drive'], gap: 'proof of who gave the order', back: () => 'Listen to yourself. "I don\'t care how." 8:52, a year ago tonight.' },
    { say: 'Nobody saw a thing. Nobody has said a thing. For a whole year.', ev: ['delia', 'confession', 'eddie', 'call', 'nora'], gap: 'somebody who saw', back: c => c === 'delia' ? 'Delia poured him a whisky at one in the morning. He was soaked through and he couldn\'t hold the glass.' : c === 'confession' ? 'Tommy Quinn has. Out loud. To me.' : 'Somebody saw all of it from across the road, and rang it in. And the log was changed.' },
  ];
  const gist = t => { const s = t.split('. ')[0]; return s.length <= 92 ? s : s.slice(0, 88).replace(/\s+\S*$/, '') + '…'; };
  // answer each lie with something you found: true if you broke him
  async function confront() {
    let nerve = 3, broke = 0; const used = new Set();
    for (const [i, L] of LIES.entries()) {
      for (;;) {
        const c = await panel(`The roof · ${i + 1} of 5`, done => {
          const mine = Object.keys(S().clues).filter(k => L2.CLUES[k] && k !== 'badge' && k !== 'cheque');
          return h('div', h('p.l2-lie', h('b', 'AUGUSTIN VALE'), `"${L.say}"`), h('p.l2-read', `Answer him with something you found. ${'●'.repeat(nerve)}${'○'.repeat(3 - nerve)} your nerve`),
            h('div.l2-ev2', mine.map(k => h('button.l2-btn', { disabled: used.has(k + i), title: L2.CLUES[k][1], onclick: () => done(k) }, L2.CLUES[k][0], h('small', gist(L2.CLUES[k][1]))))), h('button.l2-btn.ghost', { onclick: () => done('pass') }, 'You have no answer to that'));
        }, { wide: true, closeLabel: null });
        if (!c) continue; // closing the box isn't an answer
        if (c !== 'pass' && L.ev.includes(c)) { broke++; await say([{ who: 'you', text: L.back(c) }, { who: i % 2 ? 'rourke' : 'vale', text: pickOne(i % 2 ? ['*shifts his feet, and looks at Vale instead of at you*', '*says nothing. The hand comes out of his coat, empty.*'] : ['*the smile stays exactly where it is, and everything behind it goes out*', '*laughs, once, and it doesn\'t catch*', '...Go on.']) }]); break; }
        nerve--; used.add(c + i);
        if (nerve <= 0) { await say([{ who: 'vale', text: 'You see? Nothing. Grief, and nothing.' }, { who: 'narr', text: '*Rourke takes a step towards you. You take one back. The edge of the roof is closer than you thought.*' }]); return false; }
        await say([{ who: 'vale', text: c === 'pass' ? 'No? I didn\'t think so.' : pickOne(['What has that got to do with anything?', 'Is that all? I expected better. You used to be good.', 'That\'s sad. It isn\'t evidence.']) }]);
        if (c === 'pass') break;
      }
    }
    if (broke === 5) { App.count('l2_everylie'); Career.checkAchievements(); }
    return broke >= 3;
  }

  return { line, leadsTab, found, tick, hard, shoe, stan, stanRows, rack, dayWall, reels, tapeDesk, margauxWager, breakers, confront, LEADS, LIES, openLeads };
})();
