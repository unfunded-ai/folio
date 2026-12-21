/* Folio · unfunded.ai/folio/ (13 Dec 2026) · the free lookbook maker for artists.
 * Everything runs in the browser. No network calls of any kind, nothing is sent anywhere.
 *
 * One layout function (layoutPage) turns settings + works into a list of simple drawing
 * items for each page (text, rectangle, image, all in PDF points). The PDF writer and the
 * HTML preview both read that same list, so the preview always matches the PDF.
 *
 * Needs jsPDF (jspdf.umd.min.js) loaded before this file.
 */
(function (root) {
	'use strict';

	var Folio = {};

	/* ---------- Words (21 Dec 2026): the Spanish page (/es/folio/) makes a Spanish lookbook ---------- */
	var ES = root.document && (root.document.documentElement.lang || '').slice(0, 2) === 'es';
	Folio.T = ES ? {
		lookbook: 'Lookbook', studio: 'Estudio', preparedFor: 'Preparado para', work1: 'obra', workN: 'obras', selection: 'Selección del estudio',
		untitled: 'Sin título', sold: 'Vendida', reserved: 'Reservada', onRequest: 'Precio a consultar', shipping: 'Envío no incluido',
		thanks: 'Gracias por dedicar tiempo a estas obras. Escribe al estudio para consultar disponibilidad, más imágenes o una visita privada.',
		inch: 'pulg.', badPicture: 'Este archivo no se pudo leer como imagen.', badLookbook: 'Este archivo de Folio no se pudo leer.',
		badPhoto: 'Una fotografía de este archivo no se pudo leer.', notFolio: 'Este no es un archivo de Folio.', unreadable: 'Este archivo no se pudo leer.',
		moveUp: 'Subir', moveDown: 'Bajar', up: 'Subir', down: 'Bajar', remove: 'Quitar', work: 'Obra', status: 'Estado',
		title: 'Título', year: 'Año', medium: 'Técnica', height: 'Altura', width: 'Ancho', depth: 'Profundidad, %u, opcional', price: 'Precio',
		words: 'Unas palabras sobre la obra, opcional', available: 'Disponible', workOf: 'Obra %i de %n', cover: 'Portada', last: 'Última página',
		letter: 'Carta', portrait: 'Vertical', landscape: 'Horizontal', size: 'Unos %s, lo bastante pequeño para enviar por correo.',
		addPhotos: 'Agregar fotografías', addMore: 'Agregar más fotografías', adding: 'Agregando %n %s…', photo1: 'fotografía', photoN: 'fotografías',
		unread: 'No se pudo leer: %s. Usa JPEG o PNG.', removed: 'Quitaste «%s».', undo: 'Deshacer',
		needPhoto: 'Primero agrega al menos una fotografía.', noPrint: 'No se pudo abrir la ventana de impresión. Descarga el PDF para imprimir tu lookbook.',
		making: 'Haciendo el PDF', downloading: 'Tu lookbook se está descargando.', noPdf: 'No se pudo hacer el PDF. Guarda un archivo de Folio antes de recargar la página.',
		nothingToSave: 'Primero agrega tus datos o una fotografía.', saved: 'Archivo de Folio guardado. Ábrelo la próxima vez para seguir.',
		replace: '¿Abrir este archivo de Folio y reemplazar el lookbook actual? Lo que no hayas guardado se perderá.'
	} : {
		lookbook: 'Lookbook', studio: 'Studio', preparedFor: 'Prepared for', work1: 'work', workN: 'works', selection: 'Studio selection',
		untitled: 'Untitled', sold: 'Sold', reserved: 'Reserved', onRequest: 'Price on request', shipping: 'Shipping not included',
		thanks: 'Thank you for spending time with these works. Contact the studio for availability, further images or a private viewing.',
		inch: 'in', badPicture: 'This file could not be read as a picture.', badLookbook: 'This Folio file could not be read.',
		badPhoto: 'A photograph in this file could not be read.', notFolio: 'This is not a Folio file.', unreadable: 'This file could not be read.',
		moveUp: 'Move up', moveDown: 'Move down', up: 'Up', down: 'Down', remove: 'Remove', work: 'Work', status: 'Status',
		title: 'Title', year: 'Year', medium: 'Medium', height: 'Height', width: 'Width', depth: 'Depth, %u, optional', price: 'Price',
		words: 'A few words about the work, optional', available: 'Available', workOf: 'Work %i of %n', cover: 'Cover', last: 'Last page',
		letter: 'US Letter', portrait: 'Portrait', landscape: 'Landscape', size: 'About %s, small enough to email.',
		addPhotos: 'Add photographs', addMore: 'Add more photographs', adding: 'Adding %n %s…', photo1: 'photograph', photoN: 'photographs',
		unread: 'Could not read %s. Use a JPEG or PNG.', removed: 'Removed “%s”.', undo: 'Undo',
		needPhoto: 'Add at least one photograph first.', noPrint: 'The print window could not open. Download the PDF to print your lookbook.',
		making: 'Making the PDF', downloading: 'Your lookbook is downloading.', noPdf: 'The PDF could not be made. Save a Folio file before refreshing the page.',
		nothingToSave: 'Add your details or a photograph first.', saved: 'Folio file saved. Open it next time to carry on.',
		replace: 'Open this Folio file and replace the current lookbook? Unsaved changes will be lost.'
	};
	var T = Folio.T;

	/* ---------- Constants ---------- */
	var PAPER = { letter: [612, 792], a4: [595.28, 841.89] };   // portrait size in points
	var MARGIN = 54;                                            // 0.75 in
	var MAX_SIDE = 1800;                                        // longest side of a shrunk photo, px
	var JPEG_QUALITY = 0.82;
	var DESC_LINES = { landscape: 8, portrait: 5 };             // longest description that fits
	var TITLE_LINES = 2;

	/* ---------- Defaults ---------- */
	Folio.defaults = function () {
		return {
			artist: '', studio: '', title: '', subtitle: '', preparedFor: '', intro: '',
			email: '', website: '', phone: '', year: String(new Date().getFullYear()),
			paper: 'letter', orient: 'landscape', price: 'show', unit: 'in'
		};
	};

	var uid = 0;
	Folio.newWork = function (over) {
		uid += 1;
		var w = {
			id: 'w' + Date.now().toString(36) + uid + Math.floor(Math.random() * 1e4).toString(36),
			image: '', w: 0, h: 0, title: '', year: '', medium: '',
			height: '', width: '', depth: '', description: '', price: '', status: 'available'
		};
		for (var k in (over || {})) { if (Object.prototype.hasOwnProperty.call(over, k)) { w[k] = over[k]; } }
		return w;
	};

	/* ---------- Small helpers ---------- */
	function str(v) { return v == null ? '' : String(v).trim(); }

	function esc(t) {
		return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
		});
	}

	function num(v) {
		var n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
		return isFinite(n) && n > 0 ? n : 0;
	}

	// One decimal, and ".0" is dropped (121.92 -> "121.9", 48 -> "48").
	function fmt(n) { return String(Math.round(n * 10) / 10); }

	function studioName(s) {
		return str(s.studio) || (str(s.artist) ? (ES ? T.studio + ' ' + str(s.artist) : str(s.artist) + ' ' + T.studio) : '');
	}

	function pageSize(s) {
		var p = PAPER[s.paper] || PAPER.letter;
		return s.orient === 'portrait' ? [p[0], p[1]] : [p[1], p[0]];
	}

	// "48 x 36 in · 121.9 x 91.4 cm" from numbers typed once in the chosen unit.
	Folio.dimsText = function (work, unit) {
		var vals = [work.height, work.width, work.depth].map(num).filter(function (n) { return n > 0; });
		if (!vals.length) { return ''; }
		var typedIn = unit !== 'cm';
		var inch = vals.map(function (n) { return typedIn ? n : n / 2.54; });
		var cm = vals.map(function (n) { return typedIn ? n * 2.54 : n; });
		function join(a) { return a.map(fmt).join(' x '); }
		return join(inch) + ' ' + T.inch + ' · ' + join(cm) + ' cm';
	};

	function contactLine(s) {
		return [str(s.email), str(s.website), str(s.phone)].filter(Boolean).join(' · ');
	}

	function spacedUpper(t) { return str(t).toUpperCase(); }
	// (21 Dec 2026) letter-spaced capitals wrapped by their real width, so a long name never runs off the page
	function spacedLines(t, size, cs, maxW, maxLines) {
		var out = [], cur = '';
		t.split(/\s+/).forEach(function (wd) {
			var next = cur ? cur + ' ' + wd : wd;
			if (!cur || widthOf(next, 'helvetica', 'normal', size, cs) <= maxW) { cur = next; } else { out.push(cur); cur = wd; }
		});
		if (cur) { out.push(cur); }
		var max = maxLines || 2;
		if (out.length > max) { out = out.slice(0, max); out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…'; }   // cut text says so
		return out;
	}

	/* ---------- Text measuring (uses a scratch jsPDF document) ---------- */
	var scratch = null;
	function lib() {
		var J = root.jspdf && root.jspdf.jsPDF;
		if (!J) { throw new Error('jsPDF is not loaded'); }
		return J;
	}
	function meter() {
		if (!scratch) { scratch = new (lib())({ unit: 'pt', format: 'letter' }); }
		return scratch;
	}
	function setFont(d, font, style, size) {
		d.setFont(font, style);
		d.setFontSize(size);
	}
	// Width of one line in points, including letter spacing.
	function widthOf(text, font, style, size, cs) {
		var d = meter();
		setFont(d, font, style, size);
		return d.getTextWidth(text) + (cs || 0) * text.length;
	}
	// Wrap text to a width and cut it off with "..." if it needs more lines than allowed.
	function wrap(text, font, style, size, maxW, maxLines) {
		var d = meter();
		setFont(d, font, style, size);
		var lines = d.splitTextToSize(String(text), maxW);
		if (maxLines && lines.length > maxLines) {
			lines = lines.slice(0, maxLines);
			var last = lines[maxLines - 1];
			while (last.length > 1 && d.getTextWidth(last + '…') > maxW) { last = last.slice(0, -1); }
			lines[maxLines - 1] = last.replace(/\s+$/, '') + '…';
		}
		return lines;
	}

	/* ---------- Layout: build the drawing items for one page ---------- */
	function Builder() { this.items = []; }
	/* (21 Dec 2026) letters outside the PDF's Western set become their plain form (Ł to L, ő to o), the same in preview and PDF */
	var WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ', MAP = { 'Ł': 'L', 'ł': 'l', 'Đ': 'D', 'đ': 'd', '№': 'No.', 'ı': 'i', 'Ħ': 'H', 'ħ': 'h' };
	function latin(t) {
		return Array.from(String(t)).map(function (c) {
			if (c.charCodeAt(0) < 256 || WIN.indexOf(c) >= 0) { return c; }
			if (MAP[c]) { return MAP[c]; }
			var b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
			return b.length && b.charCodeAt(0) < 256 ? b : '';
		}).join('');
	}
	Builder.prototype.text = function (t, x, y, o) {
		t = latin(t);
		this.items.push({
			k: 'text', t: t, x: x, y: y, size: o.size, font: o.font || 'helvetica',
			style: o.style || 'normal', color: o.color || [17, 17, 17], cs: o.cs || 0
		});
	};
	// Text placed by its centre or right edge: we work out the left edge here.
	Builder.prototype.textAt = function (t, x, y, o) {
		var w = widthOf(t, o.font || 'helvetica', o.style || 'normal', o.size, o.cs || 0);
		var left = o.align === 'center' ? x - (w - (o.cs || 0)) / 2 : (o.align === 'right' ? x - w : x);
		this.text(t, left, y, o);
	};
	Builder.prototype.rect = function (x, y, w, h, fill) {
		this.items.push({ k: 'rect', x: x, y: y, w: w, h: h, fill: fill });
	};
	Builder.prototype.img = function (src, x, y, w, h, id) {
		this.items.push({ k: 'img', src: src, x: x, y: y, w: w, h: h, id: id });
	};

	function footer(b, s, W, H) {
		var yr = str(s.year) || String(new Date().getFullYear());
		var copy = '© ' + yr + ' ' + studioName(s);
		var contact = contactLine(s);
		var o = { size: 7, color: [150, 150, 150], cs: 0.8, align: 'center' };
		var one = contact ? copy + '   ·   ' + contact : copy;
		if (widthOf(one, 'helvetica', 'normal', 7, 0.8) <= W - 2 * MARGIN) {
			b.textAt(one, W / 2, H - 38, o);
		} else {
			/* (21 Dec 2026) a long email, website and phone never run off the page: the contact parts go on lines that fit */
			var lines = [copy], cur = '';
			contact.split(' · ').forEach(function (part) {
				var next = cur ? cur + ' · ' + part : part;
				if (!cur || widthOf(next, 'helvetica', 'normal', 7, 0.8) <= W - 2 * MARGIN) { cur = next; } else { lines.push(cur); cur = part; }
			});
			if (cur) { lines.push(cur); }
			lines = lines.slice(0, 3);
			lines.forEach(function (ln, i) { b.textAt(ln, W / 2, H - 33 - (lines.length - 1 - i) * 11, o); });
		}
	}

	function coverPage(s, works, W, H) {
		var b = new Builder();
		var maxW = Math.min(W - 2 * MARGIN, 470);
		var cx = W / 2;
		var y = H * 0.24;
		var artist = str(s.artist), title = str(s.title);
		if (artist) {
			wrap(artist, 'helvetica', 'normal', 34, maxW, 2).forEach(function (ln) {
				b.textAt(ln, cx, y, { size: 34, align: 'center' }); y += 40;
			});
		}
		if (title) {
			wrap(title, 'helvetica', 'normal', 34, maxW, 2).forEach(function (ln) {
				b.textAt(ln, cx, y, { size: 34, align: 'center' }); y += 40;
			});
		}
		y += 8;
		if (str(s.subtitle)) {
			wrap(s.subtitle, 'helvetica', 'normal', 15, maxW, 2).forEach(function (ln) {
				b.textAt(ln, cx, y, { size: 15, color: [60, 60, 60], align: 'center' }); y += 20;
			});
			y += 6;
		}
		if (str(s.intro)) {
			wrap(s.intro, 'times', 'italic', 11, Math.min(maxW, 380), 6).forEach(function (ln) {
				b.textAt(ln, cx, y, { size: 11, font: 'times', style: 'italic', color: [70, 70, 70], align: 'center' }); y += 16;
			});
			y += 8;
		}
		if (str(s.preparedFor)) {
			b.textAt(T.preparedFor + ' ' + str(s.preparedFor), cx, y, { size: 11, font: 'times', style: 'italic', color: [70, 70, 70], align: 'center' });
			y += 22;
		}
		var n = works.length;
		var small = n + ' ' + (n === 1 ? T.work1 : T.workN) + ' · ' + T.selection + (str(s.year) ? ' · ' + str(s.year) : '');
		b.textAt(small, cx, y, { size: 10, font: 'times', style: 'italic', color: [110, 110, 110], align: 'center' });

		// Studio name small at the bottom, contact line under it
		var studio = spacedUpper(studioName(s));
		var contact = contactLine(s), cl = [];
		if (contact) {   // (21 Dec 2026) long contact details go on lines that fit the page
			var cur = '';
			contact.split(' · ').forEach(function (part) {
				var next = cur ? cur + ' · ' + part : part;
				if (!cur || widthOf(next, 'helvetica', 'normal', 7, 0.8) <= W - 2 * MARGIN) { cur = next; } else { cl.push(cur); cur = part; }
			});
			if (cur) { cl.push(cur); }
			cl = cl.slice(0, 3);
			cl.forEach(function (ln, i) { b.textAt(ln, cx, H - 52 + i * 11, { size: 7, color: [150, 150, 150], cs: 0.8, align: 'center' }); });
		}
		if (studio) {
			var sl = spacedLines(studio, 7, 2.6, W - 2 * MARGIN, 2);
			sl.forEach(function (ln, i) { b.textAt(ln, cx, H - 70 - (sl.length - 1 - i) * 11 - Math.max(0, cl.length - 1) * 11, { size: 7, color: [130, 130, 130], cs: 2.6, align: 'center' }); });
		}
		return b.items;
	}

	// The text beside (or under) a picture. Returns items placed from y = 0, and the height used.
	function workText(s, work, x, w) {
		var b = new Builder();
		var y = 0;
		if (str(s.artist)) {
			spacedLines(spacedUpper(s.artist), 7.5, 2.2, w, 2).forEach(function (ln) { b.text(ln, x, y, { size: 7.5, color: [140, 140, 140], cs: 2.2 }); y += 12; });
			y += 12;
		}
		var title = str(work.title) || T.untitled;
		wrap(title, 'helvetica', 'normal', 24, w, TITLE_LINES).forEach(function (ln) {
			b.text(ln, x, y, { size: 24 }); y += 29;
		});
		y += 6;
		var medium = spacedUpper(work.medium);
		if (medium) {
			spacedLines(medium, 7.5, 1.5, w, 2).forEach(function (ln) {
				b.text(ln, x, y, { size: 7.5, color: [120, 120, 120], cs: 1.5 }); y += 12;
			});
		}
		var dims = Folio.dimsText(work, s.unit);
		var yr = str(work.year);
		var line2 = [dims, yr].filter(Boolean).join(' · ');
		if (line2) {
			spacedLines(line2, 7.5, 1, w, 2).forEach(function (ln) {
				b.text(ln, x, y, { size: 7.5, color: [120, 120, 120], cs: 1 }); y += 12;
			});
		}
		y += 14;
		var lim = DESC_LINES[s.orient === 'portrait' ? 'portrait' : 'landscape'];
		if (str(work.description)) {
			wrap(work.description, 'times', 'italic', 11, w, lim).forEach(function (ln) {
				b.text(ln, x, y, { size: 11, font: 'times', style: 'italic', color: [70, 70, 70] }); y += 16;
			});
			y += 12;
		}
		// Price box, "Price on request" in the same style, "Sold" or "Reserved" instead of a price
		var label = '';
		var mode = s.price;
		if (work.status === 'sold' || work.status === 'reserved' || mode === 'show' || mode === 'request') {   // (21 Dec 2026) sold and reserved say so even when prices are left out
			if (work.status === 'sold') { label = T.sold; }
			else if (work.status === 'reserved') { label = T.reserved; }
			else if (mode === 'request') { label = T.onRequest; }
			else { label = str(work.price); }
		}
		if (label) {
			var tw = widthOf(label, 'helvetica', 'normal', 13, 0);
			var bw = Math.min(w, tw + 28), bh = 31;
			b.rect(x, y, bw, bh, [0, 0, 0]);
			b.text(label, x + 14, y + 9, { size: 13, color: [255, 255, 255] });
			y += bh + 6;
			if (work.status === 'available' && mode === 'show') {   // only under a real price
				b.text(T.shipping, x, y, { size: 6.5, color: [150, 150, 150], cs: 0.3 });
				y += 9;
			}
		}
		return { items: b.items, height: Math.max(0, y) };
	}

	function offset(items, dy) {
		items.forEach(function (it) { it.y += dy; });
		return items;
	}

	function fitInto(work, bx, by, bw, bh) {
		var ar = work.w > 0 && work.h > 0 ? work.w / work.h : 1.25;
		var w = bw, h = bw / ar;
		if (h > bh) { h = bh; w = bh * ar; }
		return { x: bx + (bw - w) / 2, y: by + (bh - h) / 2, w: w, h: h };
	}

	function workPage(s, work, W, H) {
		var b = new Builder();
		var foot = 62;                                  // room kept for the footer
		var r;
		if (s.orient === 'portrait') {
			var allow = 270;                            // fixed room for the text under the picture
			var boxH = H - MARGIN - foot - allow - 24;
			r = fitInto(work, MARGIN, MARGIN, W - 2 * MARGIN, boxH);
			var colW = Math.max(260, Math.min(W - 2 * MARGIN, r.w));
			var colX = (W - colW) / 2;
			var t = workText(s, work, colX, colW);
			b.items = b.items.concat(offset(t.items, MARGIN + boxH + 24));
		} else {
			var boxW = (W - 2 * MARGIN) * 0.54;
			var boxH2 = H - MARGIN - foot;
			r = fitInto(work, MARGIN, MARGIN, boxW, boxH2);
			var tx = MARGIN + boxW + 42;
			var tw = W - MARGIN - tx;
			var t2 = workText(s, work, tx, tw);
			// Centre the text block on the picture box
			var top = MARGIN + Math.max(0, (boxH2 - t2.height) / 2);
			b.items = b.items.concat(offset(t2.items, top));
		}
		var imgItems = [];
		if (work.image) {
			imgItems.push({ k: 'img', src: work.image, x: r.x, y: r.y, w: r.w, h: r.h, id: work.id });
		} else {
			imgItems.push({ k: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: [238, 238, 238] });
		}
		b.items = imgItems.concat(b.items);
		footer(b, s, W, H);
		return b.items;
	}

	function closingPage(s, W, H) {
		var b = new Builder();
		var cx = W / 2;
		var y = H * 0.34;
		var studio = spacedUpper(studioName(s));
		if (studio) {
			spacedLines(studio, 8, 2.8, W - 2 * MARGIN, 2).forEach(function (ln) { b.textAt(ln, cx, y, { size: 8, color: [110, 110, 110], cs: 2.8, align: 'center' }); y += 13; });
			y += 21;
		}
		var msg = T.thanks;
		wrap(msg, 'times', 'italic', 13, Math.min(W - 2 * MARGIN, 380), 5).forEach(function (ln) {
			b.textAt(ln, cx, y, { size: 13, font: 'times', style: 'italic', color: [60, 60, 60], align: 'center' }); y += 20;
		});
		y += 16;
		[str(s.email), str(s.website), str(s.phone)].filter(Boolean).forEach(function (c) {
			b.textAt(c, cx, y, { size: 11, color: [30, 30, 30], align: 'center' }); y += 17;
		});
		// no credit line on the artist's lookbook
		footer(b, s, W, H);
		return b.items;
	}

	// Number of pages: cover + one per work + closing page
	Folio.pageCount = function (works) { return (works || []).length + 2; };

	Folio.layoutPage = function (settings, works, index) {
		var s = settings, size = pageSize(s), W = size[0], H = size[1];
		var last = works.length + 1;
		var items;
		if (index <= 0) { items = coverPage(s, works, W, H); }
		else if (index >= last) { items = closingPage(s, W, H); }
		else { items = workPage(s, works[index - 1], W, H); }
		return { w: W, h: H, items: items };
	};

	/* ---------- PDF ---------- */
	function drawPage(doc, page) {
		page.items.forEach(function (it) {
			if (it.k === 'rect') {
				doc.setFillColor(it.fill[0], it.fill[1], it.fill[2]);
				doc.rect(it.x, it.y, it.w, it.h, 'F');
			} else if (it.k === 'img') {
				doc.addImage(it.src, 'JPEG', it.x, it.y, it.w, it.h, it.id);
			} else {
				setFont(doc, it.font, it.style, it.size);
				doc.setTextColor(it.color[0], it.color[1], it.color[2]);
				var o = { baseline: 'top' };
				if (it.cs) { o.charSpace = it.cs; }
				doc.text(it.t, it.x, it.y, o);
			}
		});
	}

	function blankDocument(size) {
		var J = lib();
		return new J({
			unit: 'pt', format: [size[0], size[1]], compress: true,
			orientation: size[0] > size[1] ? 'landscape' : 'portrait'
		});
	}

	Folio.print = function (settings, works) {
		var doc = blankDocument(pageSize(settings));
		return root.BoingPrint.print(doc, Folio.pageCount(works), function (page, i) {
			drawPage(page, Folio.layoutPage(settings, works, i));
		});
	};

	Folio.makePdf = function (settings, works) {
		var size = pageSize(settings), doc = blankDocument(size);
		var n = Folio.pageCount(works);
		for (var i = 0; i < n; i++) {
			if (i > 0) { doc.addPage([size[0], size[1]], size[0] > size[1] ? 'landscape' : 'portrait'); }
			drawPage(doc, Folio.layoutPage(settings, works, i));
		}
		doc.setProperties({
			title: (str(settings.title) || T.lookbook) + (str(settings.artist) ? ' · ' + str(settings.artist) : ''),
			author: str(settings.artist), creator: 'Folio'
		});
		return doc;
	};

	function fileName(settings) {
		var base = str(settings.title) || str(settings.artist);
		base = base.replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
		if (base.length > 60) { base = base.slice(0, 60).replace(/\s+\S*$/, '').replace(/[\s.,;:\-]+$/, ''); }   // (21 Dec 2026) short names, never "Lookbook - Lookbook"
		var word = T.lookbook;
		return base && base !== word ? word + ' - ' + base + '.pdf' : word + '.pdf';
	}
	Folio.fileName = fileName;

	Folio.download = function (settings, works) {
		var doc = Folio.makePdf(settings, works);
		doc.save(fileName(settings));
		return doc;
	};

	// Exact size in bytes, by making the PDF.
	Folio.exactSize = function (settings, works) {
		return Folio.makePdf(settings, works).output('arraybuffer').byteLength;
	};

	// Quick guess without making the PDF: the photos dominate, plus a little for text.
	Folio.estimateSize = function (settings, works) {
		var bytes = 30000;
		(works || []).forEach(function (w) {
			if (w.image) {
				var i = w.image.indexOf(',');
				bytes += Math.floor((w.image.length - i - 1) * 0.75);
			}
			bytes += 1500;
		});
		return bytes;
	};

	Folio.formatBytes = function (n) {
		if (n >= 1048576) { return (n / 1048576).toFixed(1) + ' MB'; }
		return Math.max(1, Math.round(n / 1024)) + ' KB';
	};

	/* ---------- HTML preview of one page ---------- */
	// Positions are percentages of the page and font sizes are "cqw" (percent of the page
	// width), so the page scales to whatever width its container has. Needs no script.
	var FONTS = {
		helvetica: "Helvetica, Arial, 'Liberation Sans', sans-serif",
		times: "'Times New Roman', Times, 'Liberation Serif', serif"
	};

	Folio.renderPreview = function (settings, works, pageIndex) {
		var n = Folio.pageCount(works);
		var idx = Math.max(0, Math.min(n - 1, pageIndex | 0));
		var p = Folio.layoutPage(settings, works, idx);
		var W = p.w, H = p.h;
		function px(v) { return (v / W * 100).toFixed(3) + 'cqw'; }
		function pc(v, tot) { return (v / tot * 100).toFixed(3) + '%'; }
		var out = ['<div class="folio-page" style="container-type:inline-size;position:relative;overflow:hidden;background:#fff;width:100%;aspect-ratio:' + W + ' / ' + H + ';">'];
		p.items.forEach(function (it) {
			if (it.k === 'rect') {
				out.push('<div style="position:absolute;left:' + pc(it.x, W) + ';top:' + pc(it.y, H) + ';width:' + pc(it.w, W) + ';height:' + pc(it.h, H) + ';background:rgb(' + it.fill.join(',') + ');"></div>');
			} else if (it.k === 'img') {
				out.push('<img alt="" src="' + esc(it.src) + '" style="position:absolute;display:block;left:' + pc(it.x, W) + ';top:' + pc(it.y, H) + ';width:' + pc(it.w, W) + ';height:' + pc(it.h, H) + ';">');
			} else {
				out.push('<div style="position:absolute;white-space:pre;line-height:1;left:' + pc(it.x, W) + ';top:' + pc(it.y + it.size * TOP_NUDGE, H) +
					';font-family:' + FONTS[it.font] + ';font-style:' + it.style + ';font-size:' + px(it.size) +
					';letter-spacing:' + (it.cs ? (it.cs / it.size).toFixed(3) + 'em' : 'normal') +
					';color:rgb(' + it.color.join(',') + ');">' + esc(it.t) + '</div>');
			}
		});
		out.push('</div>');
		return out.join('');
	};
	// Small vertical correction so a browser text line sits where jsPDF puts it (checked by eye).
	var TOP_NUDGE = 0;

	/* ---------- Photos: shrink to 1800 px JPEG ---------- */
	Folio.shrink = function (file) {
		return new Promise(function (resolve, reject) {
			var url = URL.createObjectURL(file);
			var img = new Image();
			img.onload = function () {
				var w = img.naturalWidth, h = img.naturalHeight;
				var k = Math.min(1, MAX_SIDE / Math.max(w, h));
				var cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
				var c = document.createElement('canvas');
				c.width = cw; c.height = ch;
				var x = c.getContext('2d');
				x.fillStyle = '#fff';                 // transparent PNG or WebP areas turn white
				x.fillRect(0, 0, cw, ch);
				x.imageSmoothingQuality = 'high';
				x.drawImage(img, 0, 0, cw, ch);
				URL.revokeObjectURL(url);
				resolve({ dataUrl: c.toDataURL('image/jpeg', JPEG_QUALITY), w: cw, h: ch });
			};
			img.onerror = function () {
				URL.revokeObjectURL(url);
				reject(new Error(T.badPicture));
			};
			img.src = url;
		});
	};

	// A file name like "saffron_weather-01.jpg" becomes "Saffron weather 01".
	Folio.titleFromFileName = function (name) {
		var t = String(name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
		return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
	};

	// Make a new work from a picture file.
	Folio.workFromFile = function (file) {
		return Folio.shrink(file).then(function (r) {
			return Folio.newWork({ image: r.dataUrl, w: r.w, h: r.h, title: Folio.titleFromFileName(file.name) });
		});
	};

	/* ---------- Files chosen by the artist, including older .folio.json exports ---------- */
	function clean(data) {
		if (!data || data.folio !== 1 || !data.settings || typeof data.settings !== 'object' ||
			Array.isArray(data.settings) || !Array.isArray(data.works)) { throw new Error(T.badLookbook); }
		var s = Folio.defaults(), d = data.settings;
		Object.keys(s).forEach(function (k) {
			if (typeof d[k] === 'string' || typeof d[k] === 'number') { s[k] = String(d[k]); }
		});
		if (s.paper !== 'a4') { s.paper = 'letter'; }
		if (s.orient !== 'portrait') { s.orient = 'landscape'; }
		if (['show', 'request', 'hide'].indexOf(s.price) < 0) { s.price = 'show'; }
		if (s.unit !== 'cm') { s.unit = 'in'; }
		var works = data.works.map(function (w) {
			/* Folio embeds its own JPEG copies. Never load an address supplied in a file. */
			if (!w || typeof w.image !== 'string' || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+\/]*={0,2}$/.test(w.image) ||
				!Number.isInteger(w.w) || !Number.isInteger(w.h) || Math.min(w.w, w.h) < 1 || Math.max(w.w, w.h) > MAX_SIDE) {
				throw new Error(T.badPhoto);
			}
			var n = Folio.newWork();
			Object.keys(n).forEach(function (k) {
				if (k !== 'id' && (typeof w[k] === 'string' || typeof w[k] === 'number')) { n[k] = w[k]; }
			});
			n.status = String(n.status).toLowerCase().trim();   // (21 Dec 2026) "SOLD" typed by hand stays sold
			if (['available', 'sold', 'reserved'].indexOf(n.status) < 0) { n.status = 'available'; }
			return n;
		});
		return { settings: s, works: works };
	}

	var fileUrls = new Set();
	Folio.store = {
		release: function () {
			fileUrls.forEach(function (url) { URL.revokeObjectURL(url); });
			fileUrls.clear();
		},
		// One file with everything, pictures inside.
		exportBlob: function (settings, works) {
			var data = { folio: 1, settings: settings, works: works };
			return new Blob([JSON.stringify(data)], { type: 'application/json' });
		},
		exportFile: function (settings, works) {
			var blob = Folio.store.exportBlob(settings, works);
			var a = document.createElement('a');
			var base = str(settings.title) || str(settings.artist) || T.lookbook;
			var url = a.href = URL.createObjectURL(blob);
			fileUrls.add(url);
			a.download = base.replace(/[\\\/:*?"<>|]+/g, ' ').trim() + '.folio.json';
			document.body.appendChild(a);
			try { a.click(); } finally {
				a.remove();
				setTimeout(function () { if (fileUrls.delete(url)) URL.revokeObjectURL(url); }, 1000);
			}
			return blob;
		},
		importFile: function (file) {
			return new Promise(function (resolve, reject) {
				var r = new FileReader();
				r.onload = function () {
					var data;
					try { data = JSON.parse(r.result); } catch (e) { reject(new Error(T.notFolio)); return; }
					try { resolve(clean(data)); }
					catch (e) { reject(new Error(e && e.message === T.badPhoto ? T.badPhoto : T.notFolio)); }   // (21 Dec 2026) say when only a photograph is the problem
				};
				r.onerror = function () { reject(new Error(T.unreadable)); };
				r.readAsText(file);
			});
		}
	};

	root.Folio = Folio;
}(window));
