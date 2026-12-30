// Dibuja un documento en un canvas y lo exporta a PNG o PDF.
// doc = {clinica, titulo, ref, fecha, filas:[[etiqueta, valor]], veredicto:{texto, tono}, bloques:[{h, p} | {h, barras:[[nombre, pct]]}], firma:{firma, nombre, cargo, colegiado}}
async function dibujarDocumento(cv, doc) {
  try { await Promise.all(['400 40px Marcellus', '400 24px Figtree', '700 24px Figtree', '400 60px Sacramento'].map(f => document.fonts.load(f))); } catch {}
  const W = 1240, M = 96, A = W - 2 * M, fed = '#45309c', tinta = '#260f35', gris = '#66506f', rojo = '#a81d3a';
  const x = cv.getContext('2d'), logo = new Image(); logo.src = LOGO; try { await logo.decode(); } catch {}
  const S = 'Marcellus,Georgia,serif', F = 'Figtree,system-ui,sans-serif';
  const lineas = (t, w) => String(t).split('\n').flatMap(par => {
    const out = []; let l = '';
    for (let p of par.split(/\s+/)) {
      while (x.measureText(p).width > w) { let n = p.length; while (n > 1 && x.measureText(p.slice(0, n)).width > w) n--; if (l) { out.push(l); l = ''; } out.push(p.slice(0, n)); p = p.slice(n); }
      if (l && x.measureText(l + ' ' + p).width > w) { out.push(l); l = p; } else l = l ? l + ' ' + p : p;
    }
    return [...out, l];
  });
  const pinta = real => {
    let y = 0;
    const txt = (t, px, py, font, color, w = A, alto = 34) => { x.font = font; x.fillStyle = color; for (const l of lineas(t, w)) { if (real) x.fillText(l, px, py); py += alto; } return py; };
    if (real) {
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.fillStyle = doc.federal ? fed : '#230a31'; x.fillRect(0, 0, W, 170);
      if (logo.naturalWidth) x.drawImage(logo, W - M - 146, 12, 146, 146);
    }
    const claro = '#fff';
    txt(doc.clinica, M, 82, '400 38px ' + S, claro, A - 170, 44);
    if (real) { x.font = '400 22px ' + F; x.fillStyle = claro; x.fillText('Ref. ' + doc.ref + '  ·  ' + doc.fecha, M, 142); }
    y = txt(doc.titulo, M, 250, '400 50px ' + S, tinta, A, 56) + 6;
    const cw = A / 2 - 20;
    for (let i = 0; i < doc.filas.length; i += 2) {
      if (real) { x.fillStyle = '#e2d2e8'; x.fillRect(M, y - 22, A, 2); }
      const fin = [0, 1].map(k => { const f = doc.filas[i + k]; if (!f) return y; const px = M + k * (cw + 40); txt(f[0], px, y + 12, '400 20px ' + F, gris, cw); return txt(f[1], px, y + 44, '600 25px ' + F, tinta, cw, 32); });
      y = Math.max(...fin) + 14;
    }
    y += 10;
    if (doc.veredicto) {
      x.font = '400 46px ' + S; const n = lineas(doc.veredicto.texto, A - 80).length, h = n * 54 + 50;
      if (real) { x.fillStyle = doc.veredicto.tono === 'mal' ? rojo : fed; x.fillRect(M, y - 10, A, h); }
      txt(doc.veredicto.texto, M + 40, y + 54, '400 46px ' + S, '#fff', A - 80, 54); y += h + 50;
    }
    for (const b of doc.bloques) {
      y = txt(b.h, M, y + 10, '400 28px ' + S, tinta) + 6;
      if (b.barras) for (const [n, v] of b.barras) {
        txt(n, M, y + 4, '400 23px ' + F, tinta, 300);
        if (real) { x.fillStyle = '#f0e6f3'; x.fillRect(M + 310, y - 14, A - 420, 20); x.fillStyle = v < 50 && !b.inverso || v >= 70 && b.inverso ? rojo : fed; x.fillRect(M + 310, y - 14, (A - 420) * v / 100, 20); }
        txt(b.inverso ? v / 10 + '/10' : v + ' %', W - M - 80, y + 4, '600 23px ' + F, tinta, 90); y += 38;
      } else y = txt(b.p, M, y, '400 24px ' + F, tinta);
      y += 24;
    }
    const fy = Math.max(y + 150, 1754 - 190), f = doc.firma;
    if (real) {
      x.font = '400 68px Sacramento, cursive'; x.fillStyle = '#6a1e6f'; x.fillText(f.firma, M + 6, fy - 22, 520);
      x.fillStyle = tinta; x.fillRect(M, fy, 460, 2);
      x.font = '600 24px ' + F; x.fillText(f.nombre, M, fy + 34, 700); x.font = '400 21px ' + F; x.fillStyle = gris; x.fillText([f.cargo, f.colegiado && 'Col. ' + f.colegiado].filter(Boolean).join('  ·  '), M, fy + 64, 700);
      x.font = '600 20px ' + F; x.fillText('Documento de ficción para roleplay. Sin validez real.', M, fy + 130);
    }
    return fy + 190;
  };
  cv.width = W; const alto = Math.ceil(pinta(false)); cv.height = Math.max(1754, alto); pinta(true);
}
// PDF mínimo de una página con el canvas como imagen JPEG
function canvasAPdf(cv) {
  const jpg = atob(cv.toDataURL('image/jpeg', .92).split(',')[1]), w = 595, h = Math.round(595 * cv.height / cv.width);
  const flujo = `q ${w} 0 0 ${h} 0 0 cm /I Do Q`;
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`,
    `<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n${jpg}\nendstream`,
    `<</Length ${flujo.length}>>\nstream\n${flujo}\nendstream`];
  let s = '%PDF-1.4\n'; const pos = [];
  objs.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xr = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
  return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: 'application/pdf' });
}
