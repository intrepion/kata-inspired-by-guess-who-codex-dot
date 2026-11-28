"use strict";
(function () {
    'use strict';
    function $(id) {
        const el = document.getElementById(id);
        if (!el)
            throw new Error('Missing Lantern element: ' + id);
        return el;
    }
    const accessories = ['hat', 'glasses', 'scarf', 'earrings', 'freckles'];
    const E = Lantern, P = Portraits;
    let selected = null, match = null, flipped = new Set(), guessMode = false, pendingGuess = null;
    function traits(p) { return [p.hair === 'ink' ? 'dark hair' : p.hair + ' hair', ...accessories.map(k => p[k] ? k : 'no ' + k)].join(', '); }
    function face(p) { return `<div class="preview-face">${P.portrait(p)}<span>${p.name}</span></div>`; }
    $('hero-one').innerHTML = P.portrait(E.people[9]);
    $('hero-two').innerHTML = P.portrait(E.people[22]);
    function drawBoard() { const previous = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.id : undefined; $('board').innerHTML = E.people.map(p => `<button class="card${!match && selected === p.id ? ' selected' : ''}${flipped.has(p.id) ? ' eliminated' : ''}${guessMode ? ' guess-target' : ''}" data-id="${p.id}" aria-label="${p.name}: ${traits(p)}${match ? guessMode ? '. Activate to guess.' : flipped.has(p.id) ? '. Eliminated; activate to restore.' : '. Activate to eliminate.' : '. Choose as your secret.'}" aria-pressed="${match ? flipped.has(p.id) : selected === p.id}">${P.portrait(p)}<span class="card-name">${p.name}</span></button>`).join(''); if (previous !== undefined)
        $('board').querySelector(`[data-id="${previous}"]`)?.focus({ preventScroll: true }); $('remaining').textContent = String(24 - flipped.size); }
    function render() {
        const v = match?.view(), over = v?.phase === 'over', player = v?.phase === 'player';
        drawBoard();
        $('start').hidden = !!match;
        $('start').disabled = selected === null;
        $('secret-preview').innerHTML = !match && selected !== null ? face(E.people[selected]) : '';
        $('play-controls').hidden = !match || over;
        $('outcome').hidden = !over;
        $('restore').hidden = !match || over;
        $('notes').hidden = !match;
        if (!v) {
            $('phase').textContent = '01 / CHOOSE YOUR SECRET';
            $('board-title').textContent = 'Meet the neighbors';
            $('status-label').textContent = 'YOUR FIRST MOVE';
            $('status-title').textContent = 'Pick your secret.';
            $('status-body').textContent = 'Click any neighbor, then seal your card. Their accessories and hair are the clues the Archivist will ask about.';
            $('board-hint').textContent = 'Choose a face to keep secret from the Archivist.';
            $('board-foot').textContent = 'Everyone has a name. Everyone has a clue.';
            return;
        }
        $('secret-card').innerHTML = `${P.portrait(E.people[v.secret])}<span><small>YOUR SEALED SECRET</small><strong>${E.people[v.secret].name}</strong><small>Archivist has ${v.computerCount} possible faces</small></span>`;
        $('phase').textContent = over ? '03 / MYSTERY SOLVED' : `02 / ROUND ${v.turn} · ${player ? 'YOUR TURN' : 'ARCHIVIST’S TURN'}`;
        $('board-title').textContent = over ? 'The secret is out' : guessMode ? 'Who is your final guess?' : 'Follow the little clues';
        $('board-hint').textContent = over ? 'Start a fresh mystery to play again.' : guessMode ? 'Choose any neighbor to make your final guess.' : 'Click a card to flip it down. Click again to restore it.';
        $('board-foot').textContent = guessMode ? 'Escape cancels guess mode. A wrong final guess loses.' : 'Flipping cards is your notebook. It never spends a turn.';
        $('question-controls').hidden = !player || guessMode;
        $('computer').hidden = player;
        $('tidy').disabled = !v.evidence.length;
        $('guess-mode').disabled = !player;
        $('guess-mode').textContent = guessMode ? 'Cancel final guess' : 'Make a final guess';
        const old = $('question').value;
        $('question').innerHTML = E.questions.filter(q => !v.asked.includes(q.id)).map(q => `<option value="${q.id}">${q.label}</option>`).join('');
        if ([...$('question').options].some(o => o.value === old))
            $('question').value = old;
        $('ask').disabled = !$('question').value;
        $('history').innerHTML = v.history.map(h => `<li><b>${h.who}</b>${h.text} <span class="answer${h.answer ? '' : ' no'}">${h.answer ? 'Yes' : 'No'}</span></li>`).join('');
        $('clue-count').textContent = String(v.history.length);
        if (over) {
            $('status-label').textContent = v.winner === 'player' ? 'CASE CLOSED · YOU WIN' : 'CASE CLOSED · ARCHIVIST WINS';
            $('status-title').textContent = v.winner === 'player' ? 'Beautifully deduced.' : 'A good mystery, well played.';
            $('status-body').textContent = v.reason;
            $('outcome').innerHTML = `<p class="eyebrow">THE ARCHIVIST’S SECRET</p>${face(E.people[v.rival])}<p class="micro">Your secret was ${E.people[v.secret].name}. Try a new neighbor and a new line of questioning.</p><button class="primary" id="replay">Another mystery →</button>`;
            $('replay').onclick = reset;
        }
        else if (guessMode) {
            $('status-label').textContent = 'YOUR FINAL GUESS';
            $('status-title').textContent = 'Ready to name a name?';
            $('status-body').textContent = 'Select a face on the board. You’ll confirm before your guess is final.';
        }
        else if (player) {
            $('status-label').textContent = 'YOUR TURN';
            $('status-title').textContent = v.turn === 1 ? 'Let curiosity lead.' : 'Your next little clue?';
            $('status-body').textContent = v.turn === 1 ? 'Choose a yes/no question below. You can flip cards yourself or apply known clues after each answer.' : `The Archivist asked: ${v.history[0].text} You answered ${v.history[0].answer ? 'yes' : 'no'} automatically. It has ${v.computerCount} possible faces left. Your turn to ask or guess.`;
        }
        else {
            const h = v.history[0];
            $('status-label').textContent = h?.who === 'You' ? 'THE ARCHIVIST ANSWERS' : 'ARCHIVIST’S TURN';
            $('status-title').textContent = h?.who === 'You' ? h.answer ? '“Yes.”' : '“No.”' : 'Over to the Archivist.';
            $('status-body').textContent = h?.who === 'You' ? `${h.text} Review your board, then let the Archivist take a turn.` : 'Your opponent will ask a question using the clues it has earned.';
        }
    }
    function reset() { for (const d of document.querySelectorAll('dialog[open]'))
        d.close(); selected = null; match = null; flipped = new Set(); guessMode = false; pendingGuess = null; $('history').replaceChildren(); $('notes').open = false; render(); $('board').querySelector('button').focus({ preventScroll: true }); }
    $('board').onclick = event => { const b = event.target instanceof Element ? event.target.closest('[data-id]') : null; if (!b)
        return; const id = Number(b.dataset.id); if (!match) {
        selected = id;
        render();
        return;
    } if (match.view().phase === 'over')
        return; if (guessMode) {
        if (match.view().phase !== 'player')
            return;
        pendingGuess = id;
        $('guess-preview').innerHTML = face(E.people[id]);
        $('guess-title').textContent = `Is it ${E.people[id].name}?`;
        $('guess-dialog').showModal();
        return;
    } flipped.has(id) ? flipped.delete(id) : flipped.add(id); drawBoard(); };
    $('board').onkeydown = event => { if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        return;
    } const b = event.target instanceof Element ? event.target.closest('[data-id]') : null; if (!b)
        return; const cols = getComputedStyle($('board')).gridTemplateColumns.split(' ').length; const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }; if (event.key in moves) {
        event.preventDefault();
        $('board').querySelector(`[data-id="${(Number(b.dataset.id) + moves[event.key] + 24) % 24}"]`).focus();
    } };
    $('start').onclick = () => { if (match || selected === null)
        return; match = E.createMatch(selected); flipped.clear(); render(); $('question').focus(); };
    $('ask').onclick = () => { if (match?.ask($('question').value)) {
        render();
        $('computer').focus();
    } };
    $('computer').onclick = () => { if (match?.computerTurn()) {
        render();
        if (match.view().phase === 'player')
            $('question').focus();
        else
            $('replay').focus();
    } };
    $('tidy').onclick = () => { if (!match)
        return; let possible = E.ids(); for (const x of match.view().evidence)
        possible = E.narrow(possible, x.qid, x.answer); flipped = new Set(E.ids().filter(id => !possible.includes(id))); drawBoard(); };
    $('restore').onclick = () => { flipped.clear(); drawBoard(); };
    $('guess-mode').onclick = () => { if (match?.view().phase !== 'player')
        return; guessMode = !guessMode; render(); if (guessMode)
        $('board').querySelector('button').focus(); };
    $('cancel-guess').onclick = () => $('guess-dialog').close();
    $('guess-dialog').addEventListener('close', () => { pendingGuess = null; });
    $('confirm-guess').onclick = () => { if (pendingGuess === null)
        return; const id = pendingGuess; $('guess-dialog').close(); if (match?.guess(id)) {
        guessMode = false;
        render();
        $('replay').focus();
    } };
    $('help').onclick = () => $('help-dialog').showModal();
    $('restart').onclick = () => $('restart-dialog').showModal();
    $('confirm-restart').onclick = reset;
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog')?.close());
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && guessMode && !document.querySelector('dialog[open]')) {
        guessMode = false;
        render();
        $('guess-mode').focus();
    } if (e.repeat && (e.key === 'Enter' || e.key === ' '))
        e.preventDefault(); });
    render();
})();
