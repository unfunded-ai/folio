/* Folio · the maker on boing.land/folio/ (13 Dec 2026). Uses the engine in folio.js.
 * Three steps: your details, your works, the look. A live preview beside it, page by page.
 * Until the artist adds a photograph, the preview shows a sample lookbook (Alex Rowan, a made-up artist).
 * Everything stays in this browser (IndexedDB). Nothing is sent anywhere. */
(function () {
	'use strict';
	var F = window.Folio;
	var root = document.querySelector('[data-fo]');
	if (!F || !root) { return; }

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

	var state = { settings: F.defaults(), works: [] };
	var page = 0;
	var $ = function (sel) { return root.querySelector(sel); };
	var list = $('[data-fo-works]');
	var msg = $('[data-fo-msg]');
	var tAdd = $('[data-fo-add]');

	function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
	function say(t) { msg.textContent = t || ''; }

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
	function drawPreview() {
		var d = shown(), n = F.pageCount(d.w);
		if (page > n - 1) { page = n - 1; }
		pv.innerHTML = F.renderPreview(d.s, d.w, page);
		pvLabel.textContent = (page === 0 ? 'Cover' : page === n - 1 ? 'Last page' : 'Work ' + page + ' of ' + (n - 2)) + ' · ' + (state.settings.paper === 'a4' ? 'A4' : 'US Letter') + ' · ' + (state.settings.orient === 'portrait' ? 'Portrait' : 'Landscape');
		pvPrev.disabled = page === 0; pvNext.disabled = page >= n - 1;
		pvNote.hidden = !d.sample;
		document.body.classList.toggle('fo-portrait', state.settings.orient === 'portrait');
		sizeEl.textContent = state.works.length ? 'About ' + F.formatBytes(F.estimateSize(state.settings, state.works)) + ', small enough to email.' : '';
	}
	pvPrev.addEventListener('click', function () { if (page > 0) { page--; drawPreview(); } });
	pvNext.addEventListener('click', function () { page++; drawPreview(); });

	/* ---------- Saving in this browser (a moment after each change) ---------- */
	var saveT = 0;
	function changed(redrawList) {
		if (redrawList) { drawWorks(); }
		drawPreview();
		clearTimeout(saveT);
		saveT = setTimeout(function () { F.store.save(state.settings, state.works).catch(function () {}); }, 400);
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
	var STATUS = [['available', 'Available'], ['reserved', 'Reserved'], ['sold', 'Sold']];
	function workCard(w, i) {
		var u = state.settings.unit === 'cm' ? 'cm' : 'in';
		var f = function (key, label, cls, attrs) {
			return '<label class="fo-field' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><input type="text" data-w="' + key + '" value="' + esc(w[key]) + '"' + (attrs || '') + '></label>';
		};
		return '<li class="fo-work" data-id="' + w.id + '">' +
			'<div class="fo-work-top"><img src="' + esc(w.image) + '" alt=""><div class="fo-work-head"><b>' + esc(w.title || 'Untitled') + '</b><span>Work ' + (i + 1) + ' of ' + state.works.length + '</span></div>' +
			'<div class="fo-work-btns"><button type="button" data-move="-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>Up</button><button type="button" data-move="1" aria-label="Move down"' + (i === state.works.length - 1 ? ' disabled' : '') + '>Down</button><button type="button" data-remove>Remove</button></div></div>' +
			'<div class="fo-work-grid">' +
			f('title', 'Title', 'fo-wide') + f('year', 'Year', '', ' inputmode="numeric"') + f('medium', 'Medium') +
			f('height', 'Height, ' + u, '', ' inputmode="decimal"') + f('width', 'Width, ' + u, '', ' inputmode="decimal"') + f('depth', 'Depth, ' + u + ', optional', '', ' inputmode="decimal"') +
			f('price', 'Price', '', ' placeholder="$3,400"') +
			'<div class="fo-field"><span>Status</span><div class="fo-seg fo-seg3">' + STATUS.map(function (s) { return '<button type="button" data-status="' + s[0] + '" aria-pressed="' + (w.status === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
			'<label class="fo-field fo-wide"><span>A few words about the work, optional</span><textarea rows="3" data-w="description">' + esc(w.description) + '</textarea></label>' +
			'</div></li>';
	}
	function drawWorks() {
		list.innerHTML = state.works.map(workCard).join('');
		root.classList.toggle('fo-has-works', state.works.length > 0);
		tAdd.textContent = state.works.length ? 'Add more photographs' : 'Add photographs';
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
		if (key === 'title') { f.li.querySelector('.fo-work-head b').textContent = e.target.value || 'Untitled'; }
		page = f.i + 1;
		changed(false);
	});
	list.addEventListener('click', function (e) {
		var b = e.target.closest('button'); if (!b) { return; }
		var f = findWork(b); if (!f) { return; }
		if (b.hasAttribute('data-status')) { f.w.status = b.getAttribute('data-status'); page = f.i + 1; changed(true); return; }
		if (b.hasAttribute('data-remove')) { state.works.splice(f.i, 1); changed(true); return; }
		var to = f.i + Number(b.getAttribute('data-move'));
		if (to < 0 || to >= state.works.length) { return; }
		state.works.splice(to, 0, state.works.splice(f.i, 1)[0]); page = to + 1; changed(true);
		var moved = list.querySelector('[data-id="' + f.w.id + '"] [data-move="' + b.getAttribute('data-move') + '"]');
		if (moved && !moved.disabled) { moved.focus(); }
	});

	var picker = $('[data-fo-photos]');
	picker.addEventListener('change', function () {
		var files = Array.prototype.slice.call(picker.files || []);
		picker.value = '';
		if (!files.length) { return; }
		say('Adding ' + files.length + (files.length === 1 ? ' photograph' : ' photographs') + '…');
		var first = state.works.length;
		files.reduce(function (p, file) {
			return p.then(function () {
				return F.workFromFile(file).then(function (w) { state.works.push(w); }, function () { say(file.name + ' could not be read. Use a JPEG or PNG.'); });
			});
		}, Promise.resolve()).then(function () {
			if (msg.textContent.indexOf('could not') < 0) { say(''); }
			page = first + 1; changed(true);
		});
	});

	/* ---------- Download, save as a file, open a file, start over ---------- */
	var dl = $('[data-fo-download]');
	dl.addEventListener('click', function () {
		if (!state.works.length) { say('Add at least one photograph first.'); picker.focus(); return; }
		var label = dl.textContent; dl.disabled = true; dl.textContent = 'Making the PDF';
		setTimeout(function () {
			try { F.download(state.settings, state.works); say(''); }
			catch (e) { say('The PDF could not be made. Refresh the page and try again.'); }
			dl.disabled = false; dl.textContent = label;
		}, 30);
	});
	$('[data-fo-export]').addEventListener('click', function () {
		if (!state.works.length) { say('There is nothing to save yet.'); return; }
		F.store.exportFile(state.settings, state.works); say('');
	});
	var opener = $('[data-fo-import]');
	opener.addEventListener('change', function () {
		var file = opener.files && opener.files[0]; opener.value = '';
		if (!file) { return; }
		F.store.importFile(file).then(function (d) { state = d; page = 0; fillSettings(); say(''); changed(true); }, function (e) { say(e.message); });
	});
	var clear = $('[data-fo-clear]'), clearT = 0;
	clear.addEventListener('click', function () {
		if (!clear.classList.contains('armed')) {
			clear.classList.add('armed'); clear.textContent = 'Click again to clear everything';
			clearT = setTimeout(function () { clear.classList.remove('armed'); clear.textContent = 'Start over'; }, 4000);
			return;
		}
		clearTimeout(clearT); clear.classList.remove('armed'); clear.textContent = 'Start over';
		state = { settings: F.defaults(), works: [] }; page = 0; fillSettings(); say(''); changed(true);
	});

	/* ---------- Start: bring back what was saved in this browser ---------- */
	fillSettings(); drawWorks(); drawPreview();
	F.store.load().then(function (d) {
		if (d) { state = d; fillSettings(); drawWorks(); drawPreview(); }
	}).catch(function () {});
})();
