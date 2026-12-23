/* Level 3's events: what the room does between bets (js/bedsit.js builds the room; this pushes back).
   - A knock at the front door: Joyce from the floor below, the man from Vinnie's Loans, or nobody. Look
     through the spyhole, open it on the chain, or keep still. He listens: walk about and he knows you're in.
   - The phone: answer it or let it ring. LuckyStrike's VIP team, Vinnie's Loans, St Jude's, a wrong number,
     and, later on, your own number.
   - The electric: a prepayment meter by the front door, a pound a minute. When it runs out it goes dark:
     no TV, no kettle, no light but your phone, and four minutes of battery on the laptop.
   - The thing in the mirror gets bolder with every can (`bold`, 0 to 100): it stops copying you, taps on the
     glass, helps itself to the cans, turns up in the room, and in the dark it comes closer when you look away.
     Tea, food and people quieten it; looking it in the eye sends it back.
   Nothing starts in the middle of a hand, a tournament, an autobet, a conversation or an ending. */
const L3Ev = (() => {
  const BATT = 240, DARK = 300, FULL = 3600, RD = 4.5, SAFE_GAP = [150, 240]; // seconds: the laptop's battery; how long before the lights come back on their own; the most the meter holds
  let cur = null, timer = 0, wantRoom = false, shade = null, R = null; // what's ringing or knocking; the room's own bits, rebuilt with it
  const K = () => L3.kit, G = () => L3.G, S = () => L3.state;
  const E = () => { const s = S(); if (!s.ev) s.ev = { next: 80, n: {}, last: '', meter: 480, emerg: 0, off: null, batt: BATT, bold: 0, trick: 50, joyce: 0, paid: 0, collect: 0, talks: 0 }; return s.ev; };
  const lap = () => App.inLaptop(), bal = () => lap() ? App.state.bank : S().cash;
  function pay(n) { if (lap()) App.credit(n); else { S().cash = Math.round((S().cash + n) * 100) / 100; K().hud(); const b = document.querySelector('.l3-lap-h span'); if (b) b.textContent = `Balance ${L3.money(S().cash)}`; } App.save(); }
  const note = (t, k) => G() ? K().toast(t) : UI.toast(t, k || 'warn');
  const drink = n => { S().drink = Math.max(1, Math.min(100, S().drink + n)); K().hud(); if (lap()) L3.lapHud(); };
  const steady = (sec, by = 'talk') => { const s = S(); s.calm = Math.max(s.calm || 0, sec); s.calmBy = by; K().hud(); if (lap()) L3.lapHud(); };
  const bold = n => { const e = E(); e.bold = Math.max(0, Math.min(100, e.bold + n)); };
  const stage = () => { const b = E().bold; return b >= 75 ? 3 : b >= 50 ? 2 : b >= 25 ? 1 : 0; };
  const any = a => a[Math.floor(Math.random() * a.length)];
  const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- when things may happen ---------- */
  const PANELS = '.l3-say, .l3-end, .l3-listbg, .l3-spy, .l3-bars, .modal-bg, .modal';
  // a hand in play, reels turning, a tournament seat, an autobet, a leg of darts: none of them gets interrupted
  const gaming = () => (typeof Holdem !== 'undefined' && Holdem.active && Holdem.active()) || (typeof Originals !== 'undefined' && Originals.busy()) || (typeof Slots !== 'undefined' && Slots.busy()) || (typeof Darts !== 'undefined' && Darts.active && Darts.active()) || !!(Router.table && Router.table.busy);
  function free() {
    if (!App.state || S().ended || document.hidden || document.querySelector(PANELS)) return false;
    if (lap()) return !gaming();
    const g = G(); return !!(g && S().flags.intro && !g.busy && !g.cut && !g.over && !g.sat && !(L3FX.F && L3FX.F.playing) && !document.querySelector('.l3-laptop'));
  }

  /* ---------- the clock: once a second, in the room and at the laptop ---------- */
  function tick(sec, atLap) {
    if (!App.state || S().ended || S().free) return; const e = E();
    e.paid = Math.max(0, e.paid - sec);
    if (e.off) {
      e.off.t -= sec;
      if (atLap && e.batt > 0) { const was = e.batt; e.batt = Math.max(0, e.batt - sec); if (was > 60 && e.batt <= 60) note('🔋 One minute of battery left. The meter is by the front door.'); }
      if (atLap && e.batt <= 0 && !gaming()) { App.save(); Router.go('bedsit'); return; } // the hand, the tournament or the autobet gets finished first
      if (e.off.t <= 0) { e.meter = Math.max(e.meter, 180); lightsOn(); note('💡 The lights come back by themselves. The landlord must have fed the meter. That\'ll be on the rent.'); }
    } else {
      e.batt = Math.min(BATT, e.batt + sec * 2); const was = e.meter; e.meter = Math.max(0, e.meter - sec);
      if (was > 60 && e.meter <= 60) { SFX.beep(2); note('⚡ The electric meter is beeping. A pound left on it.'); }
      if (e.meter <= 0 && free()) return cut('credit');
    }
    if (!atLap) tricks(sec);
    if (cur) return;
    e.next -= sec * (atLap ? .6 : 1);
    if (e.next <= 0 && free()) start(next());
  }
  // what comes next: whoever has turned up least, of those with a reason to
  function next() {
    const e = E(), n = k => e.n[k] || 0, L = [];
    if (e.collect && S().order !== 'coming') return 'knock:collector'; // you said Friday
    if (!e.noVip) L.push('call:vip');
    if (!e.paid) { L.push('call:vinnie'); if (n('call:vinnie')) L.push('knock:collector'); }
    if (n('call:vip')) L.push('call:okafor');
    if (n('call:wrong') < 2) L.push('call:wrong');
    if (e.joyce < 3 || (L3.below() && !e.deep)) L.push('knock:joyce');
    if (stage() >= 2) L.push('knock:nobody', 'call:you');
    const total = Object.values(e.n).reduce((a, b) => a + b, 0), first = ['call:vip', 'knock:joyce', 'call:vinnie'][total];
    if (first && L.includes(first)) return first;
    const pool = L.filter(k => k !== e.last && !(k.startsWith('knock') && S().order === 'coming')), low = Math.min(...pool.map(n)); return any(pool.filter(k => n(k) === low)) || 'call:okafor';
  }

  /* ---------- something starts: a card at the top of the screen, and the noise it makes ---------- */
  const CALLER = { vip: ['LuckyStrike VIP', 'mobile'], vinnie: ['Vinnie\'s Loans', '0800 17 17 17 · 9 missed calls'], okafor: ['No caller ID', ''], wrong: ['Unknown number', '01632 960 117'], you: ['Your own number', 'calling'] };
  function start(kind) {
    if (cur) drop(); const e = E(), [type, who] = kind.split(':'); e.n[kind] = (e.n[kind] || 0) + 1; e.last = kind; e.next = SAFE_GAP[0] + Math.random() * (SAFE_GAP[1] - SAFE_GAP[0]);
    if (who === 'collector') e.collect = 0;
    cur = { type, who, left: 26, noise: 0 }; card(); sound(); clearInterval(timer); timer = setInterval(beat, 1000);
  }
  function card() {
    if (cur.el) cur.el.remove(); const c = cur, call = c.type === 'call', b = (label, fn) => h('button.l3-btn', { onclick: fn }, label);
    const [t, s] = call ? CALLER[c.who] : ['Someone is knocking', G() ? 'Go to the front door, or keep still.' : 'At the front door of the room.'];
    c.el = h('div.l3-ev' + (call ? '.call' : ''), { role: 'alert' }, h('span.l3-ev-i', call ? '📱' : '🚪'), h('div.l3-ev-t', h('b', t), s ? h('small', s) : null),
      h('div.l3-ev-b', call ? [b('Answer', answer), b('Ignore', () => missed(true))] : [G() ? null : b('Get up', toDoor), b('Keep still', still)]));
    document.body.append(c.el);
  }
  function sound() { if (cur.type === 'call') { SFX.ring(); SFX.buzz(); } else SFX.knock(cur.who === 'collector' ? 5 : 3, cur.who === 'collector'); }
  function beat() {
    if (!cur) return clearInterval(timer); if (!App.state || !App.state.l3 || S().ended || (Router.screen !== 'bedsit' && !lap())) return drop();
    if (document.hidden || cur.hold) return; const g = G();
    if (g && g.speed > .05) { cur.noise++; if (cur.quiet) { cur.noise = 9; return missed(); } } // you moved
    cur.left--; if (cur.left <= 0) return missed();
    if (cur.left % (cur.type === 'call' ? 4 : 6) === 0) sound();
    const inRoom = !!g; if (inRoom !== cur.inRoom) { if (cur.inRoom !== undefined && !cur.quiet) card(); cur.inRoom = inRoom; }
  }
  function drop() { clearInterval(timer); if (cur && cur.el) cur.el.remove(); cur = null; if (R && R.phone) R.ring(false); }
  // up from a game to the door; not from the middle of a hand
  function toDoor() { if (gaming()) return note('Finish what you\'re playing first.'); cur.left += 10; wantRoom = true; cur.el.remove(); Router.go('bedsit'); }
  function still() { if (!cur || cur.type !== 'knock') return; cur.quiet = 1; cur.noise = 0; cur.left = Math.min(cur.left, 9); if (cur.el) cur.el.remove(); note(G() ? '🤫 You stop where you are. Don\'t move.' : '🤫 You take your hands off the keys.'); }
  // nobody answered it
  function missed(by) {
    const c = cur, e = E(); drop(); if (!c) return;
    if (c.type === 'call') { if (by) note('📱 You turn it face down.'); if (c.who === 'vinnie') { e.collect = 1; e.next = Math.min(e.next, 90); } if (c.who === 'okafor') e.msg = 1; if (c.who === 'you') setTimeout(() => { if (G()) { SFX.glass(); note('🪞 In the bathroom, a phone stops ringing at the same moment.'); } }, 1200); App.save(); return; }
    if (c.who === 'joyce') note('🚪 Whoever it was goes back down the stairs, slowly.');
    if (c.who === 'nobody') note('🚪 The knocking stops. You didn\'t hear anybody leave.');
    if (c.who === 'collector') { if (G() ? c.noise >= 2 : Math.random() < .35) heard(); else gone(); }
    App.save();
  }
  function gone() { const e = E(); e.paid = Math.max(e.paid, 420); bold(-4); note('🚪 He says your name through the letterbox, twice. Then his shoes go down the stairs.'); }
  // he knows you're in: along the landing there's a cupboard with a switch in it
  function heard() {
    const e = E(); e.paid = 420; drink(-5); if (G()) G().jolt = .7; note('🚪 "I can hear you in there." His shoes go along the landing, to the cupboard with the switches in it.');
    if (!e.off) setTimeout(() => { if (App.state && App.state.l3 && !S().ended && !E().off && (G() || lap()) && !(G() && (G().cut || G().over))) cut('switch'); }, 3500);
  }

  /* ---------- the phone ---------- */
  const canTalk = () => !document.querySelector(PANELS) && !(G() && (G().cut || G().over || (G().busy && !document.querySelector('.l3-laptop'))));
  async function answer() {
    if (!cur || cur.type !== 'call') return; if (!canTalk()) return note('In a moment.');
    const who = cur.who; drop(); mark1('calls'); L3FX.phone(true); try { await CALLS[who](); } finally { L3FX.phone(false); } App.save();
  }
  const mark1 = k => App.count('l3_' + k), name = () => (App.state.name || 'you').split(' ')[0];
  const cutOf = () => Math.max(20, Math.min(500, Math.round(bal() * .05 / 10) * 10)); // what they'll take for now
  const canPay = n => bal() >= n + 1;
  const CALLS = {
    async vip() {
      const e = E(), n = Math.max(50, Math.min(500, Math.round(bal() * .1 / 10) * 10)), again = (e.vip || 0) > 0; e.vip = (e.vip || 0) + 1;
      await K().say([{ who: 'Jordan, VIP team', text: again ? `${name()}! It's Jordan. I said I'd look after you, didn't I?` : `Hi, is that ${name()}? It's Jordan from the VIP team at LuckyStrike. We noticed you've been quiet. Is everything OK?` }, { text: 'You haven\'t been quiet. You were playing four minutes ago. They only ring when you slow down.' }]);
      const c = await K().choose(`"I can put ${L3.money(n)} in your account right now. No strings. Just to get you going again."`, [['yes', `Take the ${L3.money(n)}`], ['no', '"Not today."'], ['never', '"Take my number off your list."']]);
      if (c === 'yes') { pay(n); drink(-10); e.next = Math.min(e.next, 120); return K().say([{ who: 'Jordan, VIP team', text: 'There you go. Good luck tonight, yeah? I\'ll check in on you.' }, { text: '*Your heart is going. You can hear it. The drink goes faster when it does that.*' }]); }
      if (c === 'no') return K().say([{ who: 'Jordan, VIP team', text: 'No problem at all. I\'ll try you again soon.' }]);
      e.noVip = 1; bold(-12); return K().say([{ who: 'Jordan, VIP team', text: 'Oh. OK. I have to ask if you\'re sure. ...Are you sure?' }, { who: 'You', text: 'Yes.' }, { text: 'There\'s a click. That\'s all it took. You keep looking at the phone, waiting for it to be harder than that.' }]);
    },
    async vinnie() {
      const e = E(), n = cutOf();
      await K().say([{ who: 'Vinnie\'s Loans', text: `This call is recorded. Am I speaking to ${name()}?` }, { text: 'It isn\'t Vinnie. It\'s a kid in a call centre, reading. You can hear forty other people saying the same words behind him.' }]);
      const c = await K().choose('"I need to take a payment today, or I have to pass it to our field team."', [...(canPay(n) ? [['pay', `Pay ${L3.money(n)}`]] : []), ['friday', '"Friday. I\'ll have it Friday."'], ['hang', 'Hang up']]);
      if (c === 'pay') { pay(-n); e.paid = 1500; return K().say([{ text: `${L3.money(n)}. It doesn't touch the five hundred thousand. It buys you some quiet.` }]); }
      e.collect = 1; e.next = Math.min(e.next, 100); return K().say([{ text: c === 'friday' ? '"I\'ll note that down," he says, in a voice that has noted it down before. The field team is a man with a clipboard, and he knows where you live.' : 'You hang up on the word "field". It means a man with a clipboard, and he knows where you live.' }]);
    },
    async okafor() {
      const e = E(), known = App.counter('l3_called') > 0 || e.talks > 0; e.msg = 0;
      await K().say([{ text: '*Nobody says anything for a second. Then a voice, calm and unhurried.*' }, { who: 'St Jude\'s', text: known ? `Hello, ${name()}. It's Dr. Okafor. You said I could ring. How's tonight?` : 'This is Dr. Okafor, at St Jude\'s. Somebody rang us from this number a while ago, at four in the morning, and hung up. I said I\'d try them back.' }]);
      const c = await K().choose('She waits. She\'s good at it.', [['talk', known ? 'Tell her how tonight is' : 'Stay on the line'], ['hang', 'Hang up']]);
      if (c === 'hang') return K().say([{ text: '"All right," she\'s saying, as you take it away from your ear. She isn\'t angry. It would be easier if she was.' }]);
      e.talks++; steady(150); bold(-20);
      return K().say([{ text: any(['You tell her about the bulb, and the fridge, and how the bus goes past with its lights on and people in it.', 'You tell her what you owe. You\'ve never said the number out loud. She doesn\'t gasp. She writes it down.', 'You tell her there\'s something in the mirror. She doesn\'t laugh. She asks what it wants.']) }, { who: 'St Jude\'s', text: any(['You\'ve been on the phone for eleven minutes. Did you notice your hands?', 'You don\'t have to fix it tonight. You only have to be there tomorrow.', 'That sounds very tiring. Thank you for telling me.']) }, { text: '*You look down. They\'ve stopped shaking.*' }]);
    },
    async wrong() {
      const e = E(), second = e.wrong; e.wrong = (e.wrong || 0) + 1;
      await K().say([{ who: 'An old man', text: second ? 'It\'s me again, love. It\'s Walter. Is Margaret there?' : 'Margaret? Is that you? It\'s only me.' }]);
      const c = await K().choose(second ? 'He sounds as if he knows.' : 'He has the wrong number. He sounds about ninety.', [['stay', second ? '"No, Walter. But I\'ve got a minute."' : '"She\'s not here. Are you all right?"'], ['no', '"Wrong number."']]);
      if (c === 'no') return K().say([{ who: 'An old man', text: 'Oh. Sorry to trouble you.' }, { text: 'He takes a long time to put the phone down.' }]);
      steady(90); bold(-10);
      return K().say(second ? [{ who: 'Walter', text: 'I know it isn\'t her number. It was. They give them out again, after. I just like to hear it ring.' }, { text: 'You ask him what she was like. He tells you for twenty minutes. The tea she made. How she cheated at whist.' }, { who: 'Walter', text: 'You\'ve a kind voice. Has anyone told you that?' }, { text: '*Nobody ever has. You sit there with it for a while.*' }]
        : [{ who: 'An old man', text: 'Oh, I\'m all right. I\'ve my soup on. She\'d have told me to ring you, you know. "Ring people, Walter." Are you eating?' }, { who: 'You', text: '...Sort of.' }, { who: 'Walter', text: 'Have some soup, love.' }, { text: '*It\'s the longest you\'ve talked to anybody since June.*' }]);
    },
    async you() {
      await K().say([{ text: '*It\'s your own number. You answer it.*' }, { text: 'Breathing. A fridge, humming. The same fridge.' }, { who: 'You', text: 'You\'re nearly out. Go on. You always feel better after.' }, { text: 'You didn\'t say that. You\'re holding the phone and your mouth is shut.' }]);
      const c = await K().choose('It\'s waiting for you to say something.', [['no', '"No."'], ['who', '"Who is this?"'], ['hang', 'Hang up']]);
      if (c === 'no') { bold(-15); return K().say([{ text: 'A long breath. Then, from the bathroom and not the phone, something puts a receiver down.' }]); }
      bold(8); if (G()) G().jolt = .8; SFX.glass(); return K().say([{ text: c === 'who' ? '"You know who it is." You hear it twice: once in your ear, and once through the bathroom wall.' : 'You hang up. In the bathroom, someone taps on the glass, politely, as if to say: that was rude.' }]);
    },
  };
  // the phone on the bed, when it isn't ringing
  async function phone() {
    if (cur && cur.type === 'call') return answer(); const e = E(), n = cutOf();
    const c = await K().choose(e.msg ? 'Your phone. The screen is cracked in one corner. One new voicemail: "It\'s Dr. Okafor. No need to ring back. But you can."' : 'Your phone. The screen is cracked in one corner. No messages from anybody you know.', [['jude', '📞 Ring St Jude\'s'], ...(e.vip && !e.noVip ? [['vip', '📞 Tell LuckyStrike to stop ringing']] : []), ...(e.collect && canPay(n) ? [['pay', `📞 Pay Vinnie's Loans ${L3.money(n)}, so nobody comes round`]] : []), ['no', 'Put it down']]);
    if (c === 'no') return; L3FX.phone(true);
    try {
      if (c === 'jude') { SFX.ring(); if (App.counter('l3_called') > 0 || e.talks > 0) await CALLS.okafor(); else await K().ring(); }
      if (c === 'vip') { e.noVip = 1; bold(-12); await K().say([{ text: 'You ring them. It takes eleven minutes and three people, and each of them has an offer for you. You say no three times.' }, { text: '*They won\'t ring again.*' }]); }
      if (c === 'pay') { pay(-n); e.collect = 0; e.paid = 1500; await K().say([{ text: `${L3.money(n)}, by card, to a machine that thanks you by name. Nobody will be round. Not this week.` }]); }
    } finally { L3FX.phone(false); } App.save();
  }

  /* ---------- the door ---------- */
  const SPY = {
    joyce: ['A woman in her sixties in a housecoat, holding a plate with foil over it. She\'s looking at her slippers, as if she\'s practising what to say.', 'It\'s Joyce, from the floor below. She\'s smoothing her hair in the reflection of the spyhole. She can\'t know you\'re there.', 'Joyce again. No plate this time. She\'s got two mugs hooked on one finger.'],
    collector: ['A man in a thin suit with a clipboard. He\'s looking straight into the spyhole. He does this for a living.'],
    nobody: ['The landing. The banister, the forty-watt bulb, the stairs going down. Nobody.'],
  };
  function door() { return cur && cur.type === 'knock' ? doorScene() : null; }
  async function doorScene() {
    const c = cur, who = c.who, e = E(), g = G(); c.hold = 1; if (c.el) c.el.remove();
    g.busy++; await K().glide({ ...K().lookAt(5.05, 3.72, 5.08, RD, 1.5, 1.6), eye: 1.6 }, 700); if (G() !== g) return; g.busy = Math.max(0, g.busy - 1);
    let looked = false;
    for (;;) {
      const p = await K().choose(looked ? 'They haven\'t gone.' : who === 'nobody' ? 'Three slow knocks, at the height of your own hand.' : 'Someone is on the other side of the door. You can hear them breathing.', [...(looked ? [] : [['spy', '👁️ Look through the spyhole']]), ['open', '🔗 Open it on the chain'], ['still', '🤫 Keep still until they go']]);
      if (G() !== g) return;
      if (p === 'spy') { looked = true; await spy(who); if (G() !== g) return; continue; }
      drop(); if (p === 'still') { if (who === 'collector') gone(); else if (who === 'nobody') { bold(-6); note('🚪 You wait. After a while there\'s nobody there. There may not have been before.'); } else note('🚪 "Another time, then," says a voice, to the door. Slippers go down the stairs.'); App.save(); return; }
      if (who !== 'nobody') { App.count('l3_opened'); K().mark('answered'); } drink(-4); g.busy++; await ajar(who, true); if (G() !== g) return; g.busy = Math.max(0, g.busy - 1);
      try { await VISIT[who](e); } finally { if (G() === g) { g.busy++; await ajar(who, false); if (G() === g) g.busy = Math.max(0, g.busy - 1); } } App.save(); return;
    }
  }
  const VISIT = {
    async joyce(e) {
      if (L3.below() && !e.deep) { // you've been down to HADAL and back: she knows, and she stops pretending about the stairs
        await K().say([{ who: 'Joyce', text: e.joyce >= 2 ? `${name()}? Only me.` : 'Only me, Upstairs. It\'s Joyce.' }, { text: 'She looks past you, at the bathroom mirror, and then at your hair. It\'s wet.' }, { who: 'Joyce', text: 'You\'ve been down, haven\'t you? It\'s eleven, all the way. I counted.' }, { text: '*You\'d thought she meant stairs.*' }]);
        e.deep = 1; bold(-20); steady(120); const c = await K().choose('Behind her, a long way under the landing, there\'s water.', [['how', '"How do I get out?"'], ['who', '"You\'re not from downstairs, are you?"']]);
        return K().say([...(c === 'who' ? [{ who: 'Joyce', text: 'I say I\'m underneath, love. It\'s easier. I\'m two doors along. We\'re all on the one floor.' }, { text: 'There aren\'t two doors along. There\'s only ever been yours.' }] : []), { who: 'Joyce', text: 'Same way as anybody. You open it all the way. I never could. I just knock.' }]);
      }
      if (e.joyce === 0) {
        await K().say([{ text: '*The chain catches. A strip of landing, and half a face.*' }, { who: 'Joyce', text: 'Oh! You are in. I\'m Joyce, I\'m underneath you. I can hear your telly, love, so I know when you\'re up.' }, { who: 'Joyce', text: 'I always make too much. It\'s only chicken and rice.' }]);
        if (await K().choose('She turns the plate sideways so it will fit through the gap.', [['take', 'Take the plate'], ['no', '"I\'m fine. Thank you."']]) === 'no') return K().say([{ text: '"All right, love." She isn\'t offended. She looks at the bit of the room she can see, and then at you, and goes back down.' }]);
        e.joyce = 1; steady(180, 'food'); bold(-25); return K().say([{ text: 'You eat it standing up, with the fork from the sink. It\'s hot. You\'d forgotten food was hot.' }, { text: '*Your hands stop. It\'s not the drink that did it.*' }]);
      }
      if (e.joyce === 1) {
        await K().say([{ who: 'Joyce', text: 'Only me. I\'ve come for my plate.' }, { text: 'It\'s in the sink. You washed it. You washed it twice.' }, { who: 'Joyce', text: 'I never asked your name. I\'ve been calling you Upstairs.' }]);
        if (await K().choose('She\'s waiting, but not hard.', [['name', 'Tell her your name'], ['no', 'Give her the plate and shut the door']]) === 'no') return K().say([{ text: 'You pass it through the gap. "Bye, Upstairs," she says to the door.' }]);
        e.joyce = 2; steady(90); bold(-15); return K().say([{ who: 'Joyce', text: `${name()}. That's nice. That suits you.` }, { text: 'She says it once more on the way down, to herself, so she won\'t forget it.' }]);
      }
      await K().say([{ who: 'Joyce', text: `${name()}? Kettle\'s on downstairs. It\'s eleven stairs. I counted.` }]);
      if (await K().choose('Your hand is on the chain. Your heart has started.', [['try', 'Take the chain off'], ['no', '"I can\'t."']]) === 'no') return K().say([{ who: 'Joyce', text: 'I know, love. I\'ll ask again.' }]);
      drink(-8); e.joyce = 3; bold(-30); steady(150); K().mark('joyce'); Career.checkAchievements();
      return K().say([{ text: '*One stair. Two. The banister is cold. Three. Four.*' }, { text: 'On the fifth your legs stop. Joyce sits down on the stair below as if she\'d meant to all along, and hands you a mug, and you drink it there. Tea. It\'s four more stairs than June.' }, { who: 'Joyce', text: 'You give me your spare key. I won\'t use it. But if I don\'t hear that telly, I\'d want to have it.' }, { text: '*You give her the key.*' }]);
    },
    async collector(e) {
      const n = cutOf(); await K().say([{ who: 'The man with the clipboard', text: `${name()}. There you are. Vinnie\'s Loans. You know what it\'s about.` }, { text: 'He puts his shoe in the gap. It\'s a nice shoe.' }]);
      const c = await K().choose('"I can\'t go back down those stairs with nothing."', [...(canPay(n) ? [['pay', `Give him ${L3.money(n)}`]] : []), ['shut', 'Shut the door on the shoe'], ['truth', '"I haven\'t got it. I haven\'t got anything. Look."']]);
      if (c === 'pay') { pay(-n); e.paid = 1800; return K().say([{ text: 'He writes you a receipt. It says ON ACCOUNT. The five hundred thousand doesn\'t notice.' }, { who: 'The man with the clipboard', text: 'See? Nice and civilised.' }]); }
      if (c === 'truth') { e.paid = 700; bold(-8); return K().say([{ text: 'He looks past you: the bulb, the cans, the one chair. He looks for quite a long time.' }, { who: 'The man with the clipboard', text: '...I\'ll put "no answer".' }]); }
      await K().say([{ text: 'It takes two goes. "Right," he says, through the wood. "Right, then."' }]); heard();
    },
    async nobody() {
      S().cans++; bold(10); K().stock(); K().hud(); if (G()) G().jolt = .6;
      return K().say([{ text: '*The landing is empty. The bulb out there swings a little, as if somebody tall has just walked under it.*' }, { text: 'On the mat there\'s a can. It\'s cold. It\'s your brand.' }, { text: 'You shouldn\'t bring it in. You bring it in.' }]);
    },
  };
  // the door on its chain: it opens a hand's width onto the landing, and whoever is standing there
  async function ajar(who, on) {
    const g = G(); if (!g || !g.frontDoor) return; if (on) { landing(g, who); SFX.latch(); SFX.creak(); } else SFX.creak();
    if (on) K().glide(K().lookAt(5.0, 3.7, innerWidth < innerHeight ? 5.62 : 5.3, RD, 1.42, 1.6), 900); // round to the gap
    const from = g.frontDoor.rotation.y, to = on ? -.42 : 0; await K().tween(on ? 700 : 450, e => { if (G() === g) g.frontDoor.rotation.y = from + (to - from) * e; });
    if (!on && G() === g) { SFX.latch(); L3FX.knock(.4); if (R.land) R.land.visible = false; }
  }
  function landing(g, who) {
    if (!R.land) {
      const grp = new THREE.Group(), mk = (w, hh, c, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); grp.add(m); return m; };
      mk(1.8, 1.8, 0x1c150e, 5.1, .001, RD + .9, -Math.PI / 2, 0); mk(1.8, 1.8, 0x2a241a, 5.1, 2.4, RD + .9, Math.PI / 2, 0); mk(1.8, 2.4, 0x3a3222, 5.1, 1.2, RD + 1.8, 0, Math.PI); mk(1.8, 2.4, 0x2e281c, 6.0, 1.2, RD + .9, 0, -Math.PI / 2); mk(1.8, 2.4, 0x2e281c, 4.2, 1.2, RD + .9, 0, Math.PI / 2);
      R.fig = mk(.86, 1.72, 0xb8a890, 5.64, .9, RD + .5, 0, Math.PI); R.fig.material.transparent = true; R.land = grp; g.scene.add(grp);
    }
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; if (who !== 'nobody') person(c.getContext('2d'), who, 128, 512, 1.72, 0);
    if (R.fig.material.map) R.fig.material.map.dispose(); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; R.fig.material.map = t; R.fig.material.needsUpdate = true; R.fig.scale.x = -1; // seen from behind the plane's front
    R.land.visible = true;
  }
  // someone on the landing, painted: feet at (x, y), k pixels to a unit
  function person(g, who, x, y, k, t) {
    const J = who === 'joyce', sk = J ? '#7a4a30' : '#d8b094', sway = Math.sin(t * 1.1) * 2, P = (px, py) => [x + px * k + sway * (1 - py / 300), y - py * k];
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](...P(a, b))); g.closePath(); g.fill(); }, oval = (c, a, b, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(...P(a, b), rx * k, ry * k, 0, 0, 7); g.fill(); };
    poly(J ? '#5a3a6a' : '#23262e', J ? [[-34, 24], [34, 24], [42, 130], [36, 196], [16, 210], [-16, 210], [-36, 196], [-42, 130]] : [[-24, 8], [24, 8], [32, 120], [42, 198], [18, 214], [-18, 214], [-42, 198], [-32, 120]]);
    if (J) { for (let i = 0; i < 26; i++) oval(i % 2 ? '#c89ac0' : '#8a6aa0', -30 + (i * 37) % 62, 34 + (i * 53) % 150, 2.6, 2.6); poly('#4a2e58', [[-1.5, 24], [1.5, 24], [1.5, 200], [-1.5, 200]]); oval('#c87a8a', -14, 14, 13, 8); oval('#c87a8a', 14, 14, 13, 8); }
    else { poly('#e8e6e0', [[-9, 214], [9, 214], [0, 150]]); poly('#8a1a22', [[-3.5, 208], [3.5, 208], [5, 160], [0, 150], [-5, 160]]); poly('#1a1c22', [[-1, 8], [1, 8], [1, 110], [-1, 110]]); oval('#111', -13, 6, 14, 6); oval('#111', 13, 6, 14, 6); }
    poly(sk, [[-8, 206], [8, 206], [8, 226], [-8, 226]]); oval(sk, 0, 242, 20, 25);
    if (J) { for (let i = 0; i < 15; i++) { const a = Math.PI * (i / 14); oval(i % 3 ? '#b8b4b0' : '#98948f', Math.cos(a) * 21, 250 + Math.sin(a) * 19, 9, 9); } } else { g.fillStyle = '#2a211a'; g.beginPath(); g.ellipse(...P(0, 252), 21 * k, 17 * k, 0, Math.PI, 0); g.fill(); }
    for (const s of [-1, 1]) { oval('#f0ece4', s * 8, 242, 4.4, 2.8); oval('#1a120c', s * 8, 242, 2, 2.3); if (J) { g.strokeStyle = '#3a2a20'; g.lineWidth = 1.4 * k; g.beginPath(); g.ellipse(...P(s * 8, 241), 7 * k, 5.6 * k, 0, 0, 7); g.stroke(); } }
    poly(J ? '#5e3622' : '#c09a80', [[-2.4, 230], [2.4, 230], [0, 242]]); g.strokeStyle = J ? '#4a2018' : '#8a5a4a'; g.lineWidth = 1.8 * k; g.beginPath(); g.moveTo(...P(-6, J ? 224 : 223)); g.quadraticCurveTo(...P(0, J ? 220 : 223), ...P(6, J ? 224 : 223)); g.stroke();
    if (J) { oval('#4c3058', -30, 150, 11, 30); oval('#4c3058', 30, 150, 11, 30); if (E().joyce < 2) { oval('#c8ccd2', 0, 128, 34, 9); oval('#e6e9ee', 0, 133, 28, 9); } else { for (const s of [-8, 10]) { poly('#e8e0d0', [[s - 8, 118], [s + 8, 118], [s + 8, 136], [s - 8, 136]]); } } oval(sk, -26, 128, 7, 6); oval(sk, 26, 128, 7, 6); }
    else { poly('#1c1f26', [[-42, 196], [-28, 200], [-14, 140], [-24, 126]]); poly('#1c1f26', [[42, 196], [28, 200], [16, 140], [26, 126]]); poly('#7a5a36', [[-19, 118], [19, 118], [19, 168], [-19, 168]]); poly('#f2efe6', [[-16, 121], [16, 121], [16, 162], [-16, 162]]); poly('#a8a8a8', [[-6, 160], [6, 160], [6, 168], [-6, 168]]); g.fillStyle = '#888'; for (let i = 0; i < 6; i++) g.fillRect(P(-12, 156 - i * 6)[0], P(0, 156 - i * 6)[1], (14 + (i * 7) % 11) * k, 1.6 * k); oval(sk, -19, 134, 6, 6); oval(sk, 19, 134, 6, 6); }
  }
  // through the spyhole: the landing bent round a fish-eye lens
  function paintSpy(g, who, t) {
    const N = 420, c = N / 2; g.save(); g.clearRect(0, 0, N, N); g.beginPath(); g.arc(c, c, c - 4, 0, 7); g.clip();
    const w = g.createRadialGradient(c, 90, 10, c, c, c); w.addColorStop(0, '#a88a52'); w.addColorStop(.45, '#5a4a2c'); w.addColorStop(1, '#0c0906'); g.fillStyle = w; g.fillRect(0, 0, N, N);
    g.fillStyle = '#2a2014'; g.beginPath(); g.ellipse(c, N + 60, 260, 190, 0, 0, 7); g.fill(); g.strokeStyle = '#8a7a5a'; g.lineWidth = 7; g.beginPath(); g.moveTo(20, 300); g.quadraticCurveTo(70, 235, 92, 150); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(26 + i * 12, 292 - i * 20); g.lineTo(22 + i * 12, 372 - i * 26); g.stroke(); }
    g.fillStyle = '#ffe8a8'; g.beginPath(); g.arc(c + 60, 52, 9, 0, 7); g.fill();
    if (who !== 'nobody') person(g, who, c, 640, 1.95, t);
    else if (t > 2.2) { // then something comes up close to the other side of the glass
      const p = Math.min(1, (t - 2.2) / .25), r = 60 + 190 * p; g.fillStyle = '#120806'; g.fillRect(0, 0, N, N); g.fillStyle = '#c8b45a'; g.beginPath(); g.ellipse(c, c, r, r * .62, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,20,10,.7)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = i * .242; g.beginPath(); g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r * .62); g.quadraticCurveTo(c + Math.cos(a + .1) * r * .7, c + Math.sin(a - .1) * r * .45, c + Math.cos(a) * r * .42, c + Math.sin(a) * r * .3); g.stroke(); }
      g.fillStyle = '#4a3a10'; g.beginPath(); g.arc(c, c, r * .3, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(c, c, r * .13, 0, 7); g.fill(); }
    const v = g.createRadialGradient(c, c, c * .6, c, c, c); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.92)'); g.fillStyle = v; g.fillRect(0, 0, N, N); g.restore();
  }
  // once you've been down and come back, the same people look a little different through it
  const DEEP = { joyce: 'It\'s Joyce. Her slippers are wet. She\'s counting under her breath, and she stops at eleven and starts again.', collector: 'The man with the clipboard. He\'s holding it the wrong way round, so for once you can read it. It doesn\'t say Vinnie\'s Loans. It says 17, and under that, a column of ticks, one for every day.' };
  async function spy(who) {
    const g = G(), cv = document.createElement('canvas'); cv.width = cv.height = 420; const o = h('div.l3-spy', cv), t0 = performance.now(); let run = true, stung = false; document.body.append(o); L3FX.peer([5.05, 1.55, RD], .5);
    const draw = now => { if (!run) return; const t = Math.max(0, (now - t0) / 1000); paintSpy(cv.getContext('2d'), who, t); if (who === 'nobody' && t > 2.25 && !stung) { stung = true; sting(); } requestAnimationFrame(draw); }; requestAnimationFrame(draw);
    try { const L = SPY[who]; await K().say([{ text: L3.below() && DEEP[who] && !(who === 'joyce' && E().deep) ? DEEP[who] : L[who === 'joyce' ? Math.min(2, E().joyce) : 0] }]); if (who === 'nobody' && G() === g) { while (!stung && G() === g) await K().wait(100); await K().say([{ text: '*An eye. Yellow, bloodshot, right up against the glass. You know that eye.*' }]); } }
    finally { run = false; o.remove(); L3FX.peer(null); }
  }
  const sting = () => { if (G()) G().jolt = 1; if (typeof L2Demon !== 'undefined' && L2Demon.sting) try { L2Demon.sting(); } catch (_) { } };

  /* ---------- the electric ---------- */
  function cut(why) {
    const e = E(); if (e.off) return; e.off = { why, t: DARK }; if (why === 'credit') e.meter = 0; e.batt = BATT; e.dark = 0; SFX.breaker(0); lights(); hush(); App.save(); K().hud();
    if (lap()) return UI.toast('💡 The lights have gone out. The laptop is on its battery: about four minutes. The meter is by the front door.', 'warn');
    if (G() && !App.counter('l3_cuts') && free()) K().say([{ text: '*Clunk.*' }, { text: 'Everything stops. The bulb, the television. The fridge gives one shudder and is quiet, and you realise you\'d never once heard this room without it.' }, { text: why === 'credit' ? 'The electric. It\'s on a meter, by the front door. You put your phone\'s light on.' : 'He\'s pulled the switch on the landing, and your trip switch has gone with it. It\'s in the meter box, by the front door. You put your phone\'s light on.' }]);
    else note('💡 The lights have gone out. The meter is by the front door.'); App.count('l3_cuts');
  }
  function lightsOn(mine) { const e = E(); e.off = null; e.warm = 0; S().flags.clock = 0; hide(); lights(); SFX.breaker(1); if (mine) K().mark('lights'); App.save(); K().hud(); } // and the microwave is back to blinking 12:00
  // the room, lit or not
  function lights() {
    const g = G(); if (!g || g.day) return; const off = !!E().off; g.off = off; g.dark = off ? 1 : 0; g.tvOff = off ? 1 : 0;
    g.bulbMesh.material.color.set(off ? 0x2a241c : 0xfff0c8); g.bulb.intensity = off ? 0 : 1.15; if (g.hemi) g.hemi.intensity = off ? .1 : .28; if (g.outside) g.outside.intensity = off ? .75 : .3;
    if (g.bathL && S().flags.bathSeen) { g.bathL.intensity = off ? 0 : 1.5; g.stripM.emissiveIntensity = off ? 0 : .9; }
    if (off) { g.tvCtx.fillStyle = '#050506'; g.tvCtx.fillRect(0, 0, 512, 300); g.tvTex.needsUpdate = true; g.tvLight.color.set(0xdfe8ff); g.tvLight.intensity = 1; g.tvLight.distance = 5.5; g.mwRun = 0; g.mwGlass.material.emissiveIntensity = 0; g.fridgeIn.emissiveIntensity = 0; if (g.fridgeL) g.fridgeL.intensity = 0; }
    else { g.tvLight.position.set(1.1, .9, RD - .7); g.tvLight.distance = 3.6; }
    if (g.renderer.shadowMap.enabled) g.renderer.shadowMap.needsUpdate = true; if (R && R.show) R.show();
    hush();
  }
  const hush = () => { if (typeof Ambient !== 'undefined' && Ambient.refresh) Ambient.refresh(); }; // the fridge stops humming, or starts
  const flat = () => !!E().off && E().batt <= 0;
  const dead = what => E().off ? K().say([{ text: what || 'You press it. Nothing. The electric\'s off.' }]) : null;
  async function meter() {
    const e = E(), left = () => L3.money(Math.floor(e.meter / 60)), owe = e.emerg;
    if (e.off && e.off.why === 'switch') { if (await K().choose('The meter box. One of the switches is down.', [['up', '⚡ Push it back up'], ['no', 'Leave it dark']]) === 'up') { lightsOn(true); await K().say([{ text: '*Clunk.* The bulb, the television, the fridge. The room comes back like someone who\'d only stepped out.' }]); } return; }
    const opt = [20, 50].filter(n => canPay(n)).map(n => [n, `💷 Put ${L3.money(n)} on it${owe ? ` (${L3.money(owe)} of it goes on what you owe the meter)` : ''}`]);
    if (e.off && !owe) opt.push(['em', '🆘 Emergency credit: £5, to pay back next time']);
    const c = await K().choose(e.off ? `The meter. £0.00, and a small red light.${owe ? ' You\'ve had the emergency credit.' : ''}` : `The meter. ${left()} left on it. It goes at about a pound a minute, which can't be right, but you've never rung anyone about it.`, [...opt, ['no', e.off ? 'Leave it dark' : 'Leave it']]);
    if (c === 'no') return;
    if (c === 'em') { e.emerg = 5; e.meter = 300; }
    else { if (e.meter + (c - owe) * 60 > FULL + 60) return K().say([{ text: 'The meter won\'t take any more. It\'s full, for once.' }]); pay(-c); e.meter = Math.min(FULL, e.meter + (c - owe) * 60); e.emerg = 0; }
    const was = e.off; if (was) lightsOn(true); else { K().mark('lights'); SFX.beep(1); App.save(); K().hud(); } if (R && R.show) R.show();
    await K().say([{ text: was ? '*Clunk.* The bulb, the television, the fridge. On the microwave, 12:00 starts to blink.' : `The numbers go up. ${left()}. It's the only thing in here you've ever paid before it asked.` }]);
  }

  /* ---------- the thing in the mirror, getting bolder ---------- */
  const drank = () => { if (App.state && App.state.l3) { const was = stage(); bold(16); if (stage() > was && G()) setTimeout(() => { if (G()) note(['', '🪞 In the bathroom, something moves a moment after you do.', '🪞 It isn\'t copying you any more.', '🪞 It\'s not staying in the mirror.'][stage()]); }, 2600); } };
  const sober = drained => bold(-drained * .2); // it settles as the drink wears off: about a third of what each can gives it
  function tricks(sec) {
    const e = E(), st = stage(), g = G(); if (!st || !g) return; if (e.off) return; e.trick -= sec; if (e.trick > 0 || cur || !free()) return; e.trick = (st === 3 ? 45 : st === 2 ? 65 : 85) + Math.random() * 30;
    const L = ['tap']; if (g.door && !g.door.to && S().flags.bathSeen) L.push('door'); if (st >= 2 && S().cans > 1) L.push('can'); if (st >= 3) L.push('sight', 'sight'); const k = any(L.filter(x => x !== e.lastTrick)) || 'tap'; e.lastTrick = k; trick(k);
  }
  function trick(k) {
    const g = G(), s = S(); if (!g) return;
    if (k === 'tap') { SFX.glass(); note(any(['🪞 Something taps on glass, in the bathroom.', '🪞 Three taps on the bathroom mirror. From behind it.'])); }
    if (k === 'door') { g.door.to = 1; s.bathOpen = 1; SFX.latch(); setTimeout(() => SFX.creak(), 80); note('🚪 The bathroom door opens. You were nowhere near it.'); }
    if (k === 'can') { s.cans--; K().stock(); K().hud(); SFX.can(); note('🍺 *Ssssk.* You didn\'t open that. There\'s one fewer in the fridge, and an empty in the basin.'.replace(/\*/g, '')); }
    if (k === 'sight') sight();
    App.save();
  }
  // a copy of you that isn't in the mirror (the same materials, so it costs nothing to load)
  function figure() {
    const g = G(); if (R.shade) return R.shade; const ud = g.you.userData; g.you.userData = {}; const m = g.you.clone(true); g.you.userData = ud; m.traverse(o => { o.layers.set(0); }); m.visible = false; g.scene.add(m); R.shade = m; return m;
  }
  const put = (x, z) => { const m = figure(), g = G(); m.position.set(x, 1.6, z); m.rotation.set(0, Math.atan2(g.x - x, g.z - z), 0); m.visible = true; shade = { x, z, t: 0, seen: 0 }; };
  const hide = () => { if (R && R.shade) R.shade.visible = false; shade = null; };
  const inView = (x, z, pad = .1) => { const g = G(), a = Math.atan2(-(x - g.x), -(z - g.z)), d = Math.abs(((a - g.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return d < Math.atan(Math.tan(35 * Math.PI / 180) * g.camera.aspect) + pad && Math.abs(g.pitch) < .8; };
  const spots = () => { const L = []; for (let x = .6; x < 5.6; x += .4) for (let z = .6; z < 4.1; z += .35) if (!K().blocked(x, z)) L.push([x, z]); return L; };
  const away = (x, z) => { const g = G(); return Math.hypot(x - g.x, z - g.z); };
  // it's there, and then it isn't
  function sight() {
    const g = G(); if (!g || g.x > 5.9) return; const L = spots().filter(([x, z]) => away(x, z) > 1.7 && inView(x, z, -.15)); if (!L.length) { SFX.glass(); return; }
    const [x, z] = any(L), blink = on => { if (G() === g && !E().off && !calmMotion()) { g.dark = on ? 0 : 1; if (!on) g.bulb.intensity = .06; } };
    blink(false); setTimeout(() => { if (G() !== g || g.cut || g.over) return blink(true); put(x, z); shade.left = .75; SFX.thud(); g.jolt = .5; blink(true); }, 160);
  }
  // counted in what's been drawn, not on the clock, so a slow phone still gets to see it
  function vanish() {
    const g = G(); shade.left = null; if (!calmMotion()) { g.dark = 1; g.bulb.intensity = .06; }
    setTimeout(() => { if (G() !== g) return; if (!E().off) { hide(); g.dark = g.cut || g.over ? g.dark : 0; } if (!S().flags.sight && free()) { S().flags.sight = 1; K().say([{ text: '*There\'s nobody there.*' }, { text: 'There was. By the time you\'ve breathed out there\'s only the wall, and the shape of where it was.' }]); } }, 150);
  }
  // in the dark: it stands where it is while you look at it, and comes closer when you don't
  function stalk(dt) {
    const g = G(), e = E(); if (!e.off || stage() < 2 || g.busy || g.cut || g.over || cur) return; e.dark = (e.dark || 0) + dt; if (e.dark < 12) return;
    if (!shade) { if (e.gone && e.dark < e.gone) return; const L = spots().filter(([x, z]) => !inView(x, z, .2)).sort((a, b) => away(...b) - away(...a)).slice(0, 5); if (!L.length) return; put(...any(L)); if (!S().flags.stalk) { S().flags.stalk = 1; note('🪞 There\'s somebody in here with you. Don\'t look away from it.'); } return; }
    const d = away(shade.x, shade.z), see = inView(shade.x, shade.z), m = figure(); m.rotation.y = Math.atan2(g.x - shade.x, g.z - shade.z);
    if (d < .75) { sting(); drink(-10); bold(-10); hide(); e.gone = e.dark + 40; note('🍺 It says it with your voice: "Have another." Then there\'s only the dark.'); return; }
    if (see) { shade.seen += dt; shade.t = 0; if (shade.seen > 4.5 && d < 3.5) { hide(); bold(-20); e.gone = e.dark + 60; K().mark('gaze'); note('🪞 You look at it until it\'s a coat on a hook. It looked away first.'); } return; }
    shade.seen = Math.max(0, shade.seen - dt); shade.t += dt; if (shade.t < 2.4) return; shade.t = 0;
    const to = spots().filter(([x, z]) => Math.hypot(x - shade.x, z - shade.z) < 1.1 && away(x, z) < d - .2 && !inView(x, z, .05)).sort((a, b) => away(...a) - away(...b)); const p = to[0] || (d < 1.3 ? [g.x + (shade.x - g.x) * .5, g.z + (shade.z - g.z) * .5] : null); if (!p) return; shade.x = p[0]; shade.z = p[1]; m.position.set(p[0], 1.6, p[1]); SFX.step(0);
  }
  // every frame, once the camera is where it's going to be
  function frame(t, dt) {
    const g = G(); if (!g || g.day) return;
    if (g.off) { const c = g.camera.position; g.tvLight.position.set(c.x - Math.sin(g.yaw) * .25, c.y - .1, c.z - Math.cos(g.yaw) * .25); stalk(dt); if (g.lapLight) g.lapLight.intensity = flat() ? 0 : .6; }
    else if (shade && shade.left != null) { shade.t0 = shade.t0 || performance.now(); shade.n = (shade.n || 0) + 1; if ((shade.left -= dt) <= 0 || (shade.n > 3 && performance.now() - shade.t0 > 1500)) vanish(); } // or a slow phone would have it standing there for ten seconds
    if (R && R.phone && cur && cur.type === 'call') { const on = (t * 1.2) % 1 < .7; R.phone.rotation.y = .35 + (on ? Math.sin(t * 90) * .02 : 0); }
    if (R && R.ring) R.ring(!!(cur && cur.type === 'call'));
  }
  // your reflection, once it has ideas of its own: late, then looking at you whichever way you turn
  function reflect(Y, head, dt, eyaw, t) {
    const st = stage(); if (!st || G().cut) { Y.userData.late = null; return; } const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI, u = Y.userData;
    const want = st >= 2 ? -Math.PI / 2 : eyaw; if (u.late == null) u.late = eyaw; u.late += wrap(want - u.late) * Math.min(1, dt * (st >= 2 ? 1.2 : 1.9)); Y.rotation.y = u.late + Math.PI; head.rotation.z += (st >= 2 ? .24 : .1) * Math.sin(t * .35);
  }
  // look it in the eye: three times it gives you the chance to look away
  async function face(must) {
    if (!stage()) return false; const g = G(); if (!g) return false; g.busy++; g.leanT = 1; g.stare = 0; await K().wait(1500); if (G() !== g) return true; g.busy = Math.max(0, g.busy - 1);
    const L = ['It isn\'t copying you. You lean in; it was already there.', 'It smiles first. You feel your own face stay still.', 'Its breath fogs the glass from the other side. "You always look away," it says, without a sound.'];
    for (const q of L) { const c = await K().choose(q, [['hold', 'Hold its gaze'], ['away', 'Look away']], '.eye'); if (G() !== g) return true;
      if (c === 'away') { g.leanT = 0; bold(4); await K().say([{ text: 'You look at the plughole. When you look up again it\'s doing everything you do, very carefully, a little too well.' }]); return true; }
      drink(-2); SFX.glass(); g.jolt = .25; g.busy++; await K().wait(900); if (G() !== g) return true; g.busy = Math.max(0, g.busy - 1); }
    bold(-55); K().mark('gaze'); Career.checkAchievements(); await K().say([{ text: '*It looks away first.*' }, { text: 'Only for a second. Then it\'s a face in a mirror over a basin, and it\'s tired, and it\'s yours.' }]); if (G()) G().leanT = 0; App.save(); return true;
  }

  /* ---------- Joyce has a key: once, somebody comes ---------- */
  function rescue() {
    const e = E(), g = G(); if (e.joyce < 3 || e.saved || !g || g.cut) return false; e.saved = 1; S().drink = 45; drop(); App.save();
    (async () => {
      document.querySelectorAll('.l3-laptop').forEach(n => n.remove()); L3FX.typing(false); g.sat = null; g.cut = 1; g.busy++; g.root.classList.add('cut'); await L3FX.fall(K().glide); if (G() !== g) return; await K().fade(1, 900); if (G() !== g) return;
      await K().say([{ text: '*A long way off, the television stops.*' }, { text: 'Then a key in the door. It isn\'t your key.' }, { who: 'Joyce', text: `${name()}? ${name()}, love. I've got you. I've rung them. They\'re coming.` }, { text: 'Two people in green, and a blanket, and a drip. They want to take you in. You won\'t go; you can\'t, it\'s eleven stairs. So they sit with you until you can hold a cup, and then Joyce does.' }, { text: '*She only had the one key. She says next time you\'ll have to let somebody in yourself.*' }]);
      L3.unmount(); S().pos = null; App.save(); Router.go('bedsit');
    })(); return true;
  }
  const endLines = kind => { const e = E(); return kind === 'collapse' ? (e.joyce || e.saved ? 'It was Joyce who noticed. She knocked, and knocked again, and rang somebody. It took four hours. It could have been four days.' : null) : e.joyce ? 'Joyce is on the landing below, holding the street door open. She doesn\'t say anything. She\'s got her good coat on.' : null; };

  /* ---------- coming and going ---------- */
  // the phone on the pillow and the meter by the door
  function build(b) {
    const g = G(); R = {}; shade = null; const M = o => new THREE.MeshStandardMaterial(o), mk = (w, hh, d, m, x, y, z, par = g.scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = false; par.add(o); return o; };
    const ph = new THREE.Group(); ph.position.set(.6, .632, .34); ph.rotation.y = .35; g.scene.add(ph); mk(.078, .01, .156, M({ color: 0x121216, roughness: .35 }), 0, 0, 0, ph);
    const pc = document.createElement('canvas'); pc.width = 72; pc.height = 148; const px = pc.getContext('2d'), pt = new THREE.CanvasTexture(pc); pt.encoding = THREE.sRGBEncoding; const scr = new THREE.Mesh(new THREE.PlaneGeometry(.07, .146), new THREE.MeshBasicMaterial({ map: pt })); scr.rotation.x = -Math.PI / 2; scr.position.y = .0056; ph.add(scr);
    let lit = null; R.phone = ph; R.ring = on => { if (on === lit) return; lit = on; px.fillStyle = on ? '#d8f0ff' : '#08080b'; px.fillRect(0, 0, 72, 148); if (on) { px.fillStyle = '#1f9d55'; px.beginPath(); px.arc(20, 122, 10, 0, 7); px.fill(); px.fillStyle = '#c0392b'; px.beginPath(); px.arc(52, 122, 10, 0, 7); px.fill(); px.fillStyle = '#122'; px.font = 'bold 11px sans-serif'; px.textAlign = 'center'; px.fillText('calling', 36, 42); } px.strokeStyle = on ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.16)'; px.beginPath(); px.moveTo(72, 18); px.lineTo(50, 34); px.lineTo(58, 60); px.moveTo(50, 34); px.lineTo(36, 20); px.stroke(); pt.needsUpdate = true; }; R.ring(false);
    b.hit(.24, .12, .28, .6, .6, .34, 'Your phone', () => L3.A.phone());
    const bx = 5.765, bz = RD - .055; mk(.3, .42, .09, M({ color: 0xb8b4a8, roughness: .5 }), bx, 1.42, bz); mk(.26, .2, .012, M({ color: 0x2a2c30, roughness: .3 }), bx, 1.5, bz - .049); mk(.1, .05, .02, M({ color: 0x1f6fb0, roughness: .4 }), bx - .06, 1.3, bz - .05); mk(.012, 1.9 - 1.2, .02, M({ color: 0xd8d4c8 }), bx, 1.95, bz + .03);
    const mc = document.createElement('canvas'); mc.width = 128; mc.height = 56; const mx = mc.getContext('2d'), mt = new THREE.CanvasTexture(mc); mt.encoding = THREE.sRGBEncoding; const md = new THREE.Mesh(new THREE.PlaneGeometry(.2, .0875), new THREE.MeshBasicMaterial({ map: mt })); md.position.set(bx, 1.52, bz - .056); md.rotation.y = Math.PI; g.scene.add(md);
    const led = new THREE.Mesh(new THREE.SphereGeometry(.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0x39ff6a })); led.position.set(bx - .07, 1.43, bz - .056); g.scene.add(led); let was = '';
    R.show = () => { const e = E(), txt = e.off && e.off.why === 'switch' ? 'TRIP' : '£' + (e.meter / 60).toFixed(1) + '0', low = e.off || e.meter <= 60; if (txt + low === was) return; was = txt + low; mx.fillStyle = low ? '#3a1008' : '#8aa06a'; mx.fillRect(0, 0, 128, 56); mx.fillStyle = low ? '#ff6a4a' : '#141c0c'; mx.font = 'bold 34px "Courier New", monospace'; mx.textAlign = 'center'; mx.fillText(txt, 64, 40); mt.needsUpdate = true; led.material.color.set(low ? 0xff2a1a : 0x39ff6a); }; R.show();
    b.hit(.34, .5, .14, bx, 1.17, RD - .09, 'The electric meter', () => L3.A.meter());
    if (E().off) lights();
  }
  // leaving the room: what you were in the middle of is dropped, but a phone still rings at the laptop
  function leave() { if (cur && (cur.hold || !lap())) drop(); R = null; shade = null; document.querySelectorAll('.l3-spy').forEach(n => n.remove()); }
  function end() { drop(); hide(); const g = G(); if (App.state && App.state.l3 && E().off) { E().off = null; lights(); } if (g && !g.day) g.dark = 0; document.querySelectorAll('.l3-spy').forEach(n => n.remove()); }
  const toRoom = () => { const w = wantRoom || flat(); wantRoom = false; return w; }; // got up on purpose, or the battery went: don't open the laptop again
  const line = () => { if (!App.state || !App.state.l3) return ''; const e = E(); if (R && R.show) R.show(); return e.off ? ' · ⚡ the power is off' : e.meter <= 120 ? ` · ⚡ £${Math.ceil(e.meter / 60)} on the meter` : ''; };
  return { tick, build, frame, reflect, leave, end, toRoom, door, phone, meter, dead, flat, face, drank, sober, stage, rescue, endLines, line, start, cut, trick, next, free, lightsOn, get cur() { return cur; }, get shade() { return shade; }, get ev() { return E(); } };
})();
