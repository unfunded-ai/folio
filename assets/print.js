/* Signed and Folio use the same drawing instructions for PDF and direct printing.
 * Draw with the PDF's point coordinates and text measurements. No upload, new
 * window, PDF viewer plug-in, or saved file is needed for a print preview. */
(function () {
  'use strict';
  var active;
  function clear() {
    if (!active) return;
    active.container.remove();
    active.style.remove();
    active = null;
  }
  window.addEventListener('pagehide', clear);
  window.addEventListener('afterprint', clear);
  // A few print services omit afterprint. Discard their job on the next edit.
  document.addEventListener('pointerdown', clear, true);
  document.addEventListener('keydown', clear, true);
  document.addEventListener('input', clear, true);

  function svg(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }
  function rgb(r, g, b) { return 'rgb(' + [r,g,b].join(',') + ')'; }

  // Reuse the local jsPDF instance as a ruler for line breaks and widths.
  function surface(page, ruler, pending) {
    var font, style, size, spacing = 0, color, stroke, weight, fill;
    return {
      internal: ruler.internal,
      getTextWidth: function (s) { return ruler.getTextWidth(s); },
      splitTextToSize: function (s, w) { return ruler.splitTextToSize(s, w); },
      setFont: function (f, s) { font = f; style = s; ruler.setFont(f, s); },
      setFontSize: function (n) { size = n; ruler.setFontSize(n); },
      setCharSpace: function (n) { spacing = n; ruler.setCharSpace(n); },
      setTextColor: function (r,g,b) { color = rgb(r,g,b); },
      setDrawColor: function (r,g,b) { stroke = rgb(r,g,b); },
      setFillColor: function (r,g,b) { fill = rgb(r,g,b); },
      setLineWidth: function (w) { weight = w; },
      line: function (x1,y1,x2,y2) {
        page.append(svg('line', {x1:x1,y1:y1,x2:x2,y2:y2,stroke:stroke,'stroke-width':weight}));
      },
      rect: function (x,y,w,h) {
        page.append(svg('rect', {x:x,y:y,width:w,height:h,fill:fill}));
      },
      text: function (value, x, y, opts) {
        var s = String(value);
        if (!s) return;
        var gap = opts.charSpace || spacing;
        var attrs = {
          x:x, y:y + size * (opts.baseline === 'bottom' ? -0.15 : 0.85),
          fill:color, 'letter-spacing':gap, 'font-size':size,
          'font-family':font === 'times' ? 'Times New Roman,serif' : 'Arial,Helvetica,sans-serif',
          'font-weight':style === 'bold' ? 700 : 400,
          'font-style':style === 'italic' ? 'italic' : 'normal',
          'text-anchor':opts.align === 'right' ? 'end' : opts.align === 'center' ? 'middle' : 'start'
        };
        var width = ruler.getTextWidth(s) + gap * (s.length - 1);
        if (width > 0) { attrs.textLength = width; attrs.lengthAdjust = 'spacingAndGlyphs'; }
        var t = svg('text', attrs);
        t.textContent = s;
        page.append(t);
      },
      addImage: function (data, type, x, y, width, height) {
        if (!/^data:image\/jpeg;base64,\/9j\//.test(data)) throw new Error('Expected a local photograph');
        var img = svg('image', {x:x,y:y,width:width,height:height,preserveAspectRatio:'none'});
        pending.push(new Promise(function (resolve, reject) {
          img.onload = resolve;
          img.onerror = reject;
        }));
        img.setAttribute('href', data);
        page.append(img);
      }
    };
  }

  function print(ruler, count, draw) {
    const size = ruler.internal.pageSize;
    return pages(size.getWidth(), size.getHeight(), count, (page, i, pending) => {
      draw(surface(page, ruler, pending), i);
    });
  }

  // Placard already draws vector sheets, including QR codes, in point units.
  async function pages(w, h, count, render) {
    clear();
    if (!window.print || !count) throw new Error('Printing unavailable');
    var container = document.createElement('div'), style = document.createElement('style');
    var job = active = {container:container, style:style};
    var pending = [];
    container.id = 'boing-print';
    container.setAttribute('aria-hidden','true');
    style.textContent = `
      #boing-print {display:none}
      @media print {
        @page {size:${w}pt ${h}pt; margin:0}
        html,body {display:block!important; width:auto!important; height:auto!important; min-height:0!important; margin:0!important; padding:0!important; background:white!important}
        body > :not(#boing-print) {display:none!important}
        #boing-print {display:block; line-height:0; letter-spacing:normal}
        #boing-print > svg {display:block; width:${w}pt; height:${h}pt; max-width:none; margin:0; break-inside:avoid}
        #boing-print > svg + svg {break-before:page; page-break-before:always}
      }`;
    document.head.append(style);
    document.body.append(container);
    try {
      for (var i = 0; i < count; i++) {
        var page = svg('svg', {viewBox:'0 0 ' + w + ' ' + h});
        container.append(page);
        render(page, i, pending);
      }
      await Promise.all(pending);
      if (active === job) window.print();
    } catch (error) {
      if (active === job) { clear(); throw error; }
    }
  }
  window.BoingPrint = {print:print, pages:pages, clear:clear};
})();
