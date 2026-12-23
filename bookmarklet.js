// KNLTB Padel Rekentool — auto-fill bookmarklet.
//
// Runs (via a tiny loader bookmarklet) ON any mijnknltb page, in that page's
// context, using the user's own login (same-origin fetch). Two modes:
//   - on a head-2-head page: reads the 4 players from the URL;
//   - anywhere else: asks for 4 names and searches mijnknltb's own player
//     search, letting the user pick when a name has several matches.
// Then it reads the 4 padel-dubbel ratings, guesses gender, and opens the
// calculator pre-filled. No extension, no server. The user confirms ♂/♀ and
// clicks "Bereken".
//
// Served as a static file from GitHub Pages; the saved bookmark just loads it:
//   javascript:(function(){var s=document.createElement('script');
//   s.src='https://ruudvanderweijde.github.io/knltb-rekentool/bookmarklet.js?'+Date.now();
//   document.body.appendChild(s);})();

(async () => {
  const CALC = 'https://ruudvanderweijde.github.io/knltb-rekentool/';
  const LAST = 'knltbRekentoolNames';
  const clean = s => (s || '').trim().replace(/\s+/g, ' ');
  const getDoc = async path => new DOMParser().parseFromString(
    await (await fetch(path, { credentials: 'include' })).text(), 'text/html');

  // Gender is not on KNLTB — guess from first name (user confirms on the page).
  const FEMALE = new Set(('anna anne anouk astrid bianca carla chantal claudia daphne denise ' +
    'eline ellen els emma esther eva femke fleur ilse ingrid irene iris janneke jasmijn jolanda ' +
    'julia karin kim laura linda lisa lotte maaike manon marieke marjolein marlou maria mirjam ' +
    'monique nadia nienke noa petra renske rianne romy sandra sanne sara sarah saskia sophie ' +
    'suzanne tess tessa wilma yvonne').split(' '));
  const guess = name => {
    const f = (name || '').trim().split(/\s+/)[0].toLowerCase();
    if (FEMALE.has(f)) return 'v';
    if (/(a|ke|je)$/.test(f)) return 'v';
    return 'm';
  };

  function fromHeadToHead(u) {
    const org = u.searchParams.get('OrganizationCode');
    const ids = ['T1P1MemberID', 'T1P2MemberID', 'T2P1MemberID', 'T2P2MemberID']
      .map(k => u.searchParams.get(k));
    if (!org || ids.some(x => !x)) return null;
    const slug = id => btoa('base64:' + id);
    return ids.map(id => {
      const a = document.querySelector("a[href$='/" + slug(id) + "']");
      return { name: a ? clean(a.textContent) : '', path: '/player/' + org.toUpperCase() + '/' + slug(id) };
    });
  }

  // Only the "1 Resultaat" / "N Resultaten" list — the same page also lists favourites and suggestions.
  async function searchPlayer(q) {
    const doc = await getDoc('/find/player?q=' + encodeURIComponent(q));
    const heads = [...doc.querySelectorAll('h1,h2,h3,h4,h5')];
    const start = heads.find(h => /\d+ Resulta(at|ten)/i.test(h.textContent));
    if (!start) return [];
    const end = heads.find(h => start.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING &&
      !h.classList.contains('media__title'));
    return [...doc.querySelectorAll('li.list__item')]
      .filter(li => start.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING &&
        !(end && end.compareDocumentPosition(li) & Node.DOCUMENT_POSITION_FOLLOWING))
      .map(li => {
        const a = li.querySelector('.media__title a[href*="/player-profile/"]');
        return a && {
          name: clean(a.textContent),
          path: a.getAttribute('href'),
          info: clean([li.querySelector('.media__title-aside'), li.querySelector('.media__subheading')]
            .map(e => e ? e.textContent : '').join(' ')),
        };
      })
      .filter(Boolean);
  }

  async function fromNames() {
    const input = prompt(
      'Namen van de 4 spelers, gescheiden door komma\'s:\nTeam 1 speler 1, Team 1 speler 2, Team 2 speler 1, Team 2 speler 2',
      localStorage.getItem(LAST) || '');
    if (input === null) return null;
    const qs = input.split(',').map(clean).filter(Boolean);
    if (qs.length !== 4) throw new Error('Vul precies 4 namen in, gescheiden door komma\'s.');
    localStorage.setItem(LAST, qs.join(', '));
    const players = [];
    for (const q of qs) {
      if (q.length < 3) throw new Error('"' + q + '": vul minstens 3 tekens in.');
      const hits = await searchPlayer(q);
      if (!hits.length) throw new Error('Geen speler gevonden voor "' + q + '".');
      if (hits.length === 1) { players.push(hits[0]); continue; }
      const list = hits.slice(0, 15).map((h, i) => (i + 1) + '. ' + h.name + ' ' + h.info).join('\n');
      const pick = prompt('Meerdere spelers voor "' + q + '". Kies een nummer' + (hits.length > 15 ? ' (of verfijn de naam)' : '') + ':\n' + list, '1');
      if (pick === null) return null;
      const hit = hits[parseInt(pick, 10) - 1];
      if (!hit) throw new Error('Ongeldige keuze "' + pick + '".');
      players.push(hit);
    }
    return players;
  }

  try {
    const players = fromHeadToHead(new URL(location.href)) || await fromNames();
    if (!players) return;

    const ratings = [];
    for (const p of players) {
      const el = (await getDoc(p.path)).querySelector("span[title^='Padel Dubbel'] .tag-duo__value");
      if (!el) {
        alert('Geen Padel-Dubbel rating gevonden' + (p.name ? ' voor ' + p.name : '') +
          '. Ben je ingelogd op mijnknltb?');
        return;
      }
      ratings.push(el.textContent.trim().replace(',', '.'));
    }

    const names = players.map(p => p.name);
    const q = 'R1=' + ratings[0] + '&R2=' + ratings[1] + '&R3=' + ratings[2] + '&R4=' + ratings[3] +
      '&n=' + names.map(encodeURIComponent).join(',') +
      '&g=' + names.map(guess).join(',');
    window.open(CALC + '?' + q, '_blank');
  } catch (e) {
    alert('Auto-fill mislukt: ' + (e && e.message || e));
  }
})();
