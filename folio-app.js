/* Folio · the maker on unfunded.ai/folio/ (13 Dec 2026). Uses the engine in folio.js.
 * Three steps: your details, your works, the look. A live preview beside it, page by page.
 * Until the artist adds a photograph, the preview shows a sample lookbook (Alex Rowan, a made-up artist).
 * Edits live only on this page. The artist chooses which files to save and open. */
(function () {
	'use strict';
	var F = window.Folio;
	var root = document.querySelector('[data-fo]');
	if (!F || !root) { return; }
	var T = F.T;   // the words, English or Spanish (folio.js)

	var SAMPLE_SETTINGS = {
		artist: 'Alex Rowan', studio: 'Alex Rowan Studio', title: 'Gravity and Line', subtitle: 'Paintings',
		preparedFor: 'Jordan Ellis', intro: 'Six paintings shaped by weight, movement and the irreversibility of a final line. A private selection of recent work across bright grounds, open passages and darker intervals.',
		email: 'studio@alexrowan.example', website: 'alexrowan.museum.studio', phone: '', year: String(new Date().getFullYear())
	};
	var SAMPLE_WORKS = [
		['Saffron Weather', 64, 48, '$3,400', 'sample-1.jpg', 880, 1100, 'Saffron, cadmium and deep green fall through a warm linen ground while white and black lines cross the surface with the urgency of handwritten thought.'],
		['The Distance Between', 42, 85, '$3,800', 'sample-2.jpg', 1100, 550, 'Small gatherings of red, ochre and sage move across a broad cream field, connected by lines that nearly meet and then continue on their separate ways.'],
		['A Letter Left Open', 60, 55, '$3,600', 'sample-3.jpg', 1004, 1100, 'Sage and coral settle into a worn, paper-like ground where looping lines and fragments of script hover between private notation and fading memory.'],
		['Held in the Margin', 62, 50, '$6,200', 'sample-4.jpg', 880, 1100, 'Crimson, rose and ochre gather along the upper and right edges, leaving an expansive cream ground alive with faint revisions and restless linear marks.'],
		['August, Still Burning', 52, 52, '$4,800', 'sample-5.jpg', 784, 784, 'Yellow and orange bloom across a softened mineral ground, carried downward in luminous drips and crossed by quick white lines that keep the heat in motion.'],
		['The Long Way Home', 44, 85, '$4,600', 'sample-6.jpg', 1100, 550, 'Across a wide turquoise ground, yellow, orange and dark verticals rise and fall while sweeping white lines turn the painting into a map of return.']
	].map(function (a) {
		return F.newWork({ title: a[0], height: String(a[1]), width: String(a[2]), price: a[3], image: a[4], w: a[5], h: a[6], description: a[7], medium: 'Oil on canvas', year: '2026' });
	});

	/* (21 Dec 2026) the Spanish page shows the sample in Spanish */
	if (F.T.cover === 'Portada') {
		SAMPLE_SETTINGS.studio = 'Estudio Alex Rowan'; SAMPLE_SETTINGS.title = 'Peso y línea'; SAMPLE_SETTINGS.subtitle = 'Pinturas';
		SAMPLE_SETTINGS.intro = 'Seis pinturas hechas de peso, movimiento y lo irreversible de una línea final. Una selección privada de obra reciente entre fondos luminosos, pasajes abiertos e intervalos más oscuros.';
		[['Clima de azafrán', 'Azafrán, cadmio y verde profundo caen sobre un fondo cálido de lino, mientras líneas blancas y negras cruzan la superficie con la urgencia de un pensamiento escrito a mano.'],
		 ['La distancia entre', 'Pequeños grupos de rojo, ocre y salvia se mueven sobre un amplio campo crema, unidos por líneas que casi se tocan y luego siguen cada una su camino.'],
		 ['Una carta abierta', 'Salvia y coral se asientan sobre un fondo gastado, como de papel, donde líneas en bucle y fragmentos de escritura flotan entre la nota privada y el recuerdo que se apaga.'],
		 ['Sostenido en el margen', 'Carmesí, rosa y ocre se juntan en los bordes superior y derecho, y dejan un amplio fondo crema vivo de correcciones tenues y trazos inquietos.'],
		 ['Agosto, todavía ardiendo', 'Amarillo y naranja florecen sobre un fondo mineral suave, llevados hacia abajo en chorreados luminosos y cruzados por rápidas líneas blancas que mantienen el calor en movimiento.'],
		 ['El camino largo a casa', 'Sobre un amplio fondo turquesa, amarillos, naranjas y verticales oscuras suben y bajan mientras líneas blancas convierten la pintura en un mapa del regreso.']
		].forEach(function (t, i) { SAMPLE_WORKS[i].title = t[0]; SAMPLE_WORKS[i].description = t[1]; SAMPLE_WORKS[i].medium = 'Óleo sobre lienzo'; });
	}
	var state = { settings: F.defaults(), works: [] };
	var page = 0;
	var $ = function (sel) { return root.querySelector(sel); };
	var list = $('[data-fo-works]');
	var msg = $('[data-fo-msg]');
	var tAdd = $('[data-fo-add]');

	function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function say(t, ok) { msg.textContent = t || ''; msg.classList.toggle('is-ok', !!ok); }
	/* (21 Dec 2026) photo problems show under the Add photographs button, where the person just acted */
	var addMsg = document.createElement('p');
	addMsg.className = 'fo-msg fo-add-msg'; addMsg.setAttribute('role', 'alert');
	var addRow = $('.fo-addrow'); if (addRow) { addRow.insertAdjacentElement('afterend', addMsg); }
	function sayAdd(t) { addMsg.textContent = t || ''; addMsg.classList.remove('is-ok'); }
	/* Leaving with work that is not in a saved Folio file asks first (the page keeps nothing by itself) */
	var dirty = false;
	window.addEventListener('beforeunload', function (e) { if (dirty && hasEdits()) { e.preventDefault(); e.returnValue = ''; } });

	/* What the preview shows: the artist's own lookbook, or the sample until a photograph is added */
	function shown() {
		if (state.works.length) { return { s: state.settings, w: state.works, sample: false }; }
		var s = {}; Object.keys(state.settings).forEach(function (k) { s[k] = state.settings[k]; });
		Object.keys(SAMPLE_SETTINGS).forEach(function (k) { if (!String(s[k] || '').trim()) { s[k] = SAMPLE_SETTINGS[k]; } });
		return { s: s, w: SAMPLE_WORKS, sample: true };
	}

	/* ---------- Preview, page by page ---------- */
	var pv = $('[data-fo-preview]'), pvLabel = $('[data-fo-page]'), pvNote = $('[data-fo-sample]');
	var pvPrev = $('[data-fo-prev]'), pvNext = $('[data-fo-next]'), sizeEl = $('[data-fo-size]');
	pvLabel.setAttribute('aria-live', 'polite');
	function drawPreview() {
		var d = shown(), n = F.pageCount(d.w);
		if (page > n - 1) { page = n - 1; }
		pv.innerHTML = F.renderPreview(d.s, d.w, page);
		pvLabel.textContent = (page === 0 ? T.cover : page === n - 1 ? T.last : T.workOf.replace('%i', page).replace('%n', n - 2)) + ' · ' + (state.settings.paper === 'a4' ? 'A4' : T.letter) + ' · ' + (state.settings.orient === 'portrait' ? T.portrait : T.landscape);
		pvPrev.disabled = page === 0; pvNext.disabled = page >= n - 1;
		pvNote.hidden = !d.sample;
		document.body.classList.toggle('fo-portrait', state.settings.orient === 'portrait');
		sizeEl.textContent = state.works.length ? T.size.replace('%s', F.formatBytes(F.estimateSize(state.settings, state.works))) : '';
	}
	pvPrev.addEventListener('click', function () { if (page > 0) { page--; drawPreview(); if (pvPrev.disabled) { pvNext.focus(); } } });
	pvNext.addEventListener('click', function () { page++; drawPreview(); if (pvNext.disabled) { pvPrev.focus(); } });
	/* (21 Dec 2026) each row of switches is named by its caption for screen readers */
	root.querySelectorAll('.fo-step .fo-field > .fo-seg').forEach(function (g) {
		var cap = g.parentNode.querySelector(':scope > span'); if (!cap) { return; }
		g.setAttribute('role', 'group'); g.setAttribute('aria-label', cap.textContent);
	});

	/* A new session invalidates unfinished photo, file and PDF jobs. */
	var generation = 0;
	function changed(redrawList) {
		dirty = true;
		if (redrawList) { drawWorks(); }
		drawPreview();
	}

	/* ---------- Step 1 and 3: the settings ---------- */
	root.querySelectorAll('[data-s]').forEach(function (el) {
		el.addEventListener('input', function () { state.settings[el.getAttribute('data-s')] = el.value; changed(false); });
	});
	function pressAll() {
		root.querySelectorAll('[data-set]').forEach(function (b) {
			b.setAttribute('aria-pressed', String(state.settings[b.getAttribute('data-set')] === b.value));
		});
	}
	root.querySelectorAll('[data-set]').forEach(function (b) {
		b.addEventListener('click', function () { state.settings[b.getAttribute('data-set')] = b.value; pressAll(); changed(b.getAttribute('data-set') === 'unit'); });
	});
	function fillSettings() {
		root.querySelectorAll('[data-s]').forEach(function (el) { el.value = state.settings[el.getAttribute('data-s')] || ''; });
		pressAll();
	}

	/* ---------- Step 2: the works ---------- */
	var STATUS = [['available', T.available], ['reserved', T.reserved], ['sold', T.sold]];
	function workCard(w, i) {
		var u = state.settings.unit === 'cm' ? 'cm' : T.inch, nm = w.title || (T.work + ' ' + (i + 1));
		var f = function (key, label, cls, attrs) {
			return '<label class="fo-field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><input type="text" autocomplete="off" data-w="' + key + '" value="' + esc(w[key]) + '"' + (attrs || '') + '></label>';
		};
		return '<li class="fo-work" data-id="' + w.id + '">' +
			'<div class="fo-work-top"><img src="' + esc(w.image) + '" alt=""><div class="fo-work-head"><b>' + esc(w.title || T.untitled) + '</b><span>' + T.workOf.replace('%i', i + 1).replace('%n', state.works.length) + '</span></div>' +
			'<div class="fo-work-btns"><button type="button" data-move="-1" aria-label="' + esc(T.moveUp + ' ' + nm) + '"' + (i === 0 ? ' disabled' : '') + '>' + T.up + '</button><button type="button" data-move="1" aria-label="' + esc(T.moveDown + ' ' + nm) + '"' + (i === state.works.length - 1 ? ' disabled' : '') + '>' + T.down + '</button><button type="button" data-remove aria-label="' + esc(T.remove + ' ' + nm) + '">' + T.remove + '</button></div></div>' +
			'<div class="fo-work-grid">' +
			f('title', T.title, 'fo-wide') + f('year', T.year, '', ' inputmode="numeric"') + f('medium', T.medium) +
			f('height', T.height + ', ' + u, '', ' inputmode="decimal"') + f('width', T.width + ', ' + u, '', ' inputmode="decimal"') + f('depth', T.depth.replace('%u', u), '', ' inputmode="decimal"') +
			f('price', T.price, '', ' placeholder="$3,400"') +
			'<div class="fo-field"><span>' + T.status + '</span><div class="fo-seg fo-seg3" role="group" aria-label="' + esc(T.status + ', ' + nm) + '">' + STATUS.map(function (s) { return '<button type="button" data-status="' + s[0] + '" aria-pressed="' + (w.status === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
			'<label class="fo-field fo-wide"><span>' + T.words + '</span><textarea rows="3" autocomplete="off" data-w="description">' + esc(w.description) + '</textarea></label>' +
			'</div></li>';
	}
	function drawWorks() {
		list.innerHTML = state.works.map(workCard).join('');
		root.classList.toggle('fo-has-works', state.works.length > 0);
		tAdd.textContent = state.works.length ? T.addMore : T.addPhotos;
	}
	function findWork(el) {
		var li = el.closest('.fo-work'); if (!li) { return null; }
		for (var i = 0; i < state.works.length; i++) { if (state.works[i].id === li.getAttribute('data-id')) { return { w: state.works[i], i: i, li: li }; } }
		return null;
	}
	list.addEventListener('input', function (e) {
		var key = e.target.getAttribute('data-w'), f = findWork(e.target);
		if (!key || !f) { return; }
		f.w[key] = e.target.value;
		if (key === 'title') {
			f.li.querySelector('.fo-work-head b').textContent = e.target.value || T.untitled;
			var nm = e.target.value || (T.work + ' ' + (f.i + 1));   // button names follow the title as it is typed
			f.li.querySelector('[data-move="-1"]').setAttribute('aria-label', T.moveUp + ' ' + nm);
			f.li.querySelector('[data-move="1"]').setAttribute('aria-label', T.moveDown + ' ' + nm);
			f.li.querySelector('[data-remove]').setAttribute('aria-label', T.remove + ' ' + nm);
			f.li.querySelector('.fo-seg3').setAttribute('aria-label', T.status + ', ' + nm);
		}
		page = f.i + 1;
		changed(false);
	});
	list.addEventListener('click', function (e) {
		var b = e.target.closest('button'); if (!b) { return; }
		var f = findWork(b); if (!f) { return; }
		if (b.hasAttribute('data-status')) {
			f.w.status = b.getAttribute('data-status'); page = f.i + 1; changed(true);
			var again = list.querySelector('[data-id="' + f.w.id + '"] [data-status="' + f.w.status + '"]'); if (again) { again.focus(); }
			return;
		}
		if (b.hasAttribute('data-remove')) {
			/* (21 Dec 2026) Remove can be undone, and focus lands on the next work (or Add photographs) */
			var gone = state.works.splice(f.i, 1)[0], at = f.i; changed(true);
			undoLast = function () {
				state.works.splice(Math.min(at, state.works.length), 0, gone); page = at + 1; changed(true); sayAdd('');
				var back = list.querySelector('[data-id="' + gone.id + '"] [data-remove]'); if (back) { back.focus(); }
			};
			addMsg.innerHTML = ''; addMsg.classList.add('is-ok');
			addMsg.appendChild(document.createTextNode(T.removed.replace('%s', gone.title || T.untitled) + ' '));
			var u = document.createElement('button'); u.type = 'button'; u.className = 'fo-link'; u.textContent = T.undo;
			u.addEventListener('click', function () { if (undoLast) { undoLast(); undoLast = null; } });
			addMsg.appendChild(u);
			var nextBtn = list.querySelectorAll('[data-remove]')[Math.min(at, state.works.length - 1)];
			(nextBtn || $('[data-fo-photos]')).focus();
			return;
		}
		var to = f.i + Number(b.getAttribute('data-move'));
		if (to < 0 || to >= state.works.length) { return; }
		state.works.splice(to, 0, state.works.splice(f.i, 1)[0]); page = to + 1; changed(true);
		var moved = list.querySelector('[data-id="' + f.w.id + '"] [data-move="' + b.getAttribute('data-move') + '"]');
		var other = list.querySelector('[data-id="' + f.w.id + '"] [data-move="' + (-Number(b.getAttribute('data-move'))) + '"]');
		if (moved && !moved.disabled) { moved.focus(); } else if (other) { other.focus(); }
	});

	var undoLast = null;
	var picker = $('[data-fo-photos]');
	picker.addEventListener('change', function () {
		var files = Array.prototype.slice.call(picker.files || []);
		picker.value = '';
		if (!files.length) { return; }
		sayAdd(T.adding.replace('%n', files.length).replace('%s', files.length === 1 ? T.photo1 : T.photoN)); var bad = [];
		var first = state.works.length, job = generation;
		say('');
		files.reduce(function (p, file) {
			return p.then(function () {
				if (job !== generation) { return; }
				return F.workFromFile(file).then(function (w) {
					if (job === generation) { state.works.push(w); }
				}, function () {
					if (job === generation) { bad.push(file.name); }
				});
			});
		}, Promise.resolve()).then(function () {
			if (job !== generation) { return; }
			sayAdd(bad.length ? T.unread.replace('%s', bad.join(', ')) : '');
			page = first + 1; changed(true);
		});
	});

	/* ---------- Explicit files and session controls ---------- */
	var printBtn = $('[data-fo-print]');
	var dl = $('[data-fo-download]'), dlLabel = dl.textContent, pdfTimer;
	var opener = $('[data-fo-import]'), clear = $('[data-fo-clear]');
	var ask = $('[data-fo-confirm]'), cancel = $('[data-fo-cancel]');
	function hasEdits() {
		var defaults = F.defaults();
		return state.works.length > 0 || Object.keys(defaults).some(function (key) {
			return defaults[key] !== state.settings[key];
		});
	}
	function startSession(data) {
		generation++;
		F.store.release();
		if (window.BoingPrint) window.BoingPrint.clear();
		printBtn.disabled = false;
		clearTimeout(pdfTimer);
		dl.disabled = false; dl.textContent = dlLabel;
		picker.value = ''; opener.value = '';
		ask.hidden = true; clear.setAttribute('aria-expanded', 'false');
		state = data || { settings: F.defaults(), works: [] };
		page = 0;
		say(''); sayAdd(''); undoLast = null; fillSettings(); changed(true); dirty = false;
	}
	printBtn.addEventListener('click', async function () {
		if (!state.works.length) { say(T.needPhoto); return; }
		var current = generation;
		printBtn.disabled = true;
		say('');
		try { useCount('count/folio-print'); await F.print(state.settings, state.works); }
		catch (e) {
			if (current === generation) say(T.noPrint);
		} finally {
			if (current === generation) printBtn.disabled = false;
		}
	});
	// unfunded.ai counts openings, PDFs and prints: the page asks for one empty address, and nothing you typed is in it.
	// Only on unfunded.ai: a copy of this app anywhere else counts nothing.
	function useCount(w){if(/(^|\.)unfunded\.ai$/.test(location.hostname))try{new Image().src='/'+w;}catch(e){}}
	useCount('opened/folio');
	dl.addEventListener('click', function () {
		if (!state.works.length) { say(T.needPhoto); return; }
		var hadFocus = document.activeElement === dl;
		dl.disabled = true; dl.textContent = T.making;
		pdfTimer = setTimeout(function () {
			try { F.download(state.settings, state.works); say(T.downloading, true); useCount('count/folio-pdf'); }
			catch (e) { say(T.noPdf); }
			dl.disabled = false; dl.textContent = dlLabel;
			if (hadFocus) { dl.focus(); }
		}, 30);
	});
	$('[data-fo-export]').addEventListener('click', function () {
		if (!hasEdits()) { say(T.nothingToSave); return; }
		F.store.exportFile(state.settings, state.works); dirty = false; say(T.saved, true);
	});
	opener.addEventListener('change', function () {
		var file = opener.files && opener.files[0]; opener.value = '';
		if (!file) { return; }
		say('');
		var job = generation;
		F.store.importFile(file).then(function (d) {
			if (job !== generation) { return; }
			if (hasEdits() && dirty && !window.confirm(T.replace)) { return; }
			startSession(d); dirty = false;
		}, function (e) { if (job === generation) { say(e.message); } });
	});
	function cancelClear() {
		ask.hidden = true; clear.setAttribute('aria-expanded', 'false'); clear.focus();
	}
	clear.addEventListener('click', function () {
		if (!ask.hidden) { cancelClear(); return; }
		ask.hidden = false; clear.setAttribute('aria-expanded', 'true'); cancel.focus();
	});
	cancel.addEventListener('click', cancelClear);
	ask.addEventListener('keydown', function (e) {
		if (e.key === 'Escape') { e.preventDefault(); cancelClear(); }
	});
	$('[data-fo-finish]').addEventListener('click', function () {
		startSession();
		$('[data-s="artist"]').focus();
	});

	/* Clear before a history snapshot. A file picker can hide the tab without leaving it. */
	startSession();
	window.addEventListener('pagehide', function () { startSession(); });
	window.addEventListener('pageshow', function (e) {
		if (e.persisted) { startSession(); }
		/* History traversal can restore form values just after pageshow. */
		setTimeout(function () { fillSettings(); picker.value = ''; opener.value = ''; }, 0);
	});
})();
