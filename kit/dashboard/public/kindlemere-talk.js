'use strict';

/* /kit/kindlemere-talk.js: the talk with a keeper (/kit/chat.js), the first thing in each room and under the park's picture. It is the
   same talk as in the person's Workspace, so it stands only when this page is opened there; everywhere else the room's own way of
   talking stays as it is. While it stands, <html data-talk="on"> puts a room's older chat away (kit.css).
   A room says whose it is with <body data-agent>; the park has none, so it asks who the person is here to see.
     window.KindlemereTalk.on()          true while the talk stands
     window.KindlemereTalk.say(text)     goes to it, with these words in the box; what the person had typed there stays */
(function () {
  const KEEPERS = {
    nutrition: { who: 'avo', name: 'Avo', face: '/kit/art/keepers/nutrition-happy.svg', words: { ask: 'What are we eating?', hint: 'Ask me about food, or let us plan your week.',
      starters: ["Let's plan next week", "What's for dinner tonight?", "I can't eat this, what can I use instead: ", 'Make me a shopping list for '] } },
    fitness: { who: 'steady', name: 'Steady', face: '/kit/art/keepers/fitness-happy.svg', words: { ask: 'What are we working on?', hint: 'Ask me something, or let us build your training.',
      starters: ['Build me a training week around ', 'A ten minute stretch for ', 'Is it all right to train with ', 'Get me ready for a longer run in '] } },
    'dog-training': { who: 'tumble', name: 'Tumble', face: '/kit/art/keepers/dog-training-happy.svg', words: { ask: "What's your dog up to?", hint: 'Ask me something, or tell me what your dog should learn.',
      starters: ['Teach my dog to ', 'Plan two weeks of training for ', 'Why does my dog ', 'Which treats work best for '] } },
  };
  const place = document.getElementById('talk');
  const on = () => document.documentElement.dataset.talk === 'on';
  if (!place || !window.Chat) return;
  const room = document.body.getAttribute('data-agent');
  let now = null;
  const start = (key, node) => window.Chat.mount(node, KEEPERS[key]);

  if (KEEPERS[room]) now = start(room, place);
  else {
    // The park: one talk for each keeper, and the person picks. The pick is drawn once the first of them stands.
    const talks = {};
    const pick = document.createElement('div');
    pick.className = 'km-talk-who';
    pick.setAttribute('role', 'group');
    pick.setAttribute('aria-label', 'Who is it for?');
    const show = (key, go) => {
      if (!talks[key]) { const node = document.createElement('div'); node.hidden = true; place.append(node); talks[key] = { node: document.createElement('div') }; talks[key].node.append(node); place.append(talks[key].node); talks[key].part = start(key, node); }
      for (const [k, t] of Object.entries(talks)) t.node.hidden = k !== key;
      pick.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
      now = talks[key].part;
      if (go) setTimeout(() => now.focus(), 60);
    };
    for (const [key, k] of Object.entries(KEEPERS)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'km-talk-one'; b.dataset.key = key;
      const face = document.createElement('img');
      face.src = k.face; face.alt = ''; face.width = 32; face.height = 32;
      b.append(face, k.name);
      b.addEventListener('click', () => show(key, true));
      pick.append(b);
    }
    place.append(pick);
    show('nutrition', false);
    place.hidden = false;
  }
  window.KindlemereTalk = {
    on,
    say: (text) => { const box = place.querySelector('.ch-box'); if (text && box && !box.value.trim()) now.say(text); now.focus(); place.scrollIntoView({ block: 'nearest' }); },
  };
}());
