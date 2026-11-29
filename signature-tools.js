/* ============================================================
   RHS signature cleaner (admin panel)
   Takes ANY photo / scan of a signature (any size, any shape, dark pen on
   plain paper, or a PNG with transparency) and returns a clean PNG:
   - paper background removed (transparent), even with uneven lighting
   - ink set to a dark, print-safe colour
   - cropped tight to the signature and scaled to a sensible size
   so it stays crisp on the membership card (both sides), the ledger and
   anywhere else it is used.
   Exposes: window.RHSSig.clean(file) -> Promise<File>
   ============================================================ */
(function () {
  "use strict";
  var INK = [16, 22, 64];           // dark blue-black pen
  var WORK_MAX = 1800;              // working resolution (longest side)
  var OUT_MAX_W = 900, OUT_MAX_H = 260;

  function load(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); resolve(im); };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("decode")); };
      im.src = url;
    });
  }

  function clean(file) {
    return load(file).then(function (im) {
      var k = Math.min(1, WORK_MAX / Math.max(im.naturalWidth, im.naturalHeight));
      var w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(im, 0, 0, w, h);
      var d = g.getImageData(0, 0, w, h), px = d.data, n = w * h, i;

      // does the image already carry real transparency?
      var transparent = 0;
      for (i = 3; i < px.length; i += 4) if (px[i] < 200) transparent++;

      if (transparent > n * 0.02) {
        // PNG with transparent background: keep its shape, just make the ink dark
        for (i = 0; i < px.length; i += 4) {
          var a = px[i + 3];
          px[i] = INK[0]; px[i + 1] = INK[1]; px[i + 2] = INK[2];
          px[i + 3] = a < 12 ? 0 : Math.min(255, Math.round(a * 1.15));
        }
      } else {
        // photo / scan: work out the local "paper" brightness, ink = darker than paper
        var lum = new Float32Array(n);
        for (i = 0; i < n; i++) lum[i] = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
        var B = 32, bw = Math.ceil(w / B), bh = Math.ceil(h / B);
        var blk = new Float32Array(bw * bh), x, y;
        for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) {
          var m = 0;
          for (var yy = y * B; yy < Math.min(h, (y + 1) * B); yy++) for (var xx = x * B; xx < Math.min(w, (x + 1) * B); xx++) { var l = lum[yy * w + xx]; if (l > m) m = l; }
          blk[y * bw + x] = m;
        }
        var blk2 = new Float32Array(bw * bh);                     // 3x3 max so thick ink never darkens its own background
        for (y = 0; y < bh; y++) for (x = 0; x < bw; x++) {
          var mm = 0;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var by = y + dy, bx = x + dx;
            if (by >= 0 && by < bh && bx >= 0 && bx < bw && blk[by * bw + bx] > mm) mm = blk[by * bw + bx];
          }
          blk2[y * bw + x] = mm;
        }
        function bg(px0, py0) {                                   // bilinear sample of the paper map
          var fx = Math.min(bw - 1, Math.max(0, px0 / B - 0.5)), fy = Math.min(bh - 1, Math.max(0, py0 / B - 0.5));
          var x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(bw - 1, x0 + 1), y1 = Math.min(bh - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
          return (blk2[y0 * bw + x0] * (1 - tx) + blk2[y0 * bw + x1] * tx) * (1 - ty) + (blk2[y1 * bw + x0] * (1 - tx) + blk2[y1 * bw + x1] * tx) * ty;
        }
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          var idx = y * w + x, paper = Math.max(110, bg(x, y));
          var al = (paper - lum[idx]) / (paper * 0.45);           // how much darker than paper
          al = al < 0.2 ? 0 : Math.min(1, (al - 0.2) * 1.9);      // drop paper noise, boost the pen
          px[idx * 4] = INK[0]; px[idx * 4 + 1] = INK[1]; px[idx * 4 + 2] = INK[2]; px[idx * 4 + 3] = Math.round(al * 255);
        }
      }
      // remove tiny isolated specks (JPEG noise, dust) - keeps real strokes and i-dots
      (function despeckle() {
        var seen = new Uint8Array(n), stack = new Int32Array(n), MIN = 14;
        for (var s0 = 0; s0 < n; s0++) {
          if (seen[s0] || px[s0 * 4 + 3] <= 70) continue;
          var sp = 0, members = [], top = 0;
          stack[top++] = s0; seen[s0] = 1;
          while (top) {
            var cur = stack[--top]; sp++; if (members.length < MIN) members.push(cur);
            var cx = cur % w, cy = (cur - cx) / w, nb = [cur - 1, cur + 1, cur - w, cur + w, cur - w - 1, cur - w + 1, cur + w - 1, cur + w + 1];
            for (var q = 0; q < 8; q++) {
              var nx = q === 0 || q === 4 || q === 6 ? cx - 1 : (q === 1 || q === 5 || q === 7 ? cx + 1 : cx);
              var ny = q < 2 ? cy : (q === 2 || q === 4 || q === 5 ? cy - 1 : cy + 1);
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              var ni = nb[q];
              if (!seen[ni] && px[ni * 4 + 3] > 70) { seen[ni] = 1; stack[top++] = ni; }
            }
          }
          if (sp < MIN) for (var m2 = 0; m2 < members.length; m2++) px[members[m2] * 4 + 3] = 0;
        }
      })();
      g.putImageData(d, 0, 0);

      // tight crop around the ink
      var minX = w, minY = h, maxX = -1, maxY = -1, cnt = 0;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        if (px[(y * w + x) * 4 + 3] > 40) { cnt++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
      if (cnt < 40 || maxX < 0) throw new Error("empty");
      var cw = maxX - minX + 1, ch = maxY - minY + 1;
      var s = Math.min(OUT_MAX_W / cw, OUT_MAX_H / ch, 2);        // fit; small ones may grow up to 2x
      var pad = Math.max(6, Math.round(0.05 * Math.max(cw * s, ch * s)));
      var ow = Math.max(1, Math.round(cw * s)) + pad * 2, oh = Math.max(1, Math.round(ch * s)) + pad * 2;
      var out = document.createElement("canvas"); out.width = ow; out.height = oh;
      var og = out.getContext("2d");
      og.imageSmoothingEnabled = true; og.imageSmoothingQuality = "high";
      og.drawImage(c, minX, minY, cw, ch, pad, pad, Math.round(cw * s), Math.round(ch * s));
      // thin pens turn faint when scaled down: measure stroke width and thicken only if needed
      (function embolden() {
        var od = og.getImageData(0, 0, ow, oh), op = od.data, runs = [], r, yy2, xx2;
        for (yy2 = 0; yy2 < oh; yy2 += 2) {
          r = 0;
          for (xx2 = 0; xx2 <= ow; xx2++) {
            var on = xx2 < ow && op[(yy2 * ow + xx2) * 4 + 3] > 110;
            if (on) r++; else { if (r) runs.push(r); r = 0; }
          }
        }
        if (!runs.length) return;
        runs.sort(function (a1, b1) { return a1 - b1; });
        var med = runs[Math.floor(runs.length / 2)], extra = Math.max(0, Math.min(2.2, (4.6 - med) / 1.7));
        if (extra < 0.1 || s >= 1.3) return;                 // already thick, or enlarged (not shrunk)
        var snap = document.createElement("canvas"); snap.width = ow; snap.height = oh;
        snap.getContext("2d").drawImage(out, 0, 0);
        og.globalAlpha = 0.75;
        [[extra, 0], [-extra, 0], [0, extra], [0, -extra], [extra * 0.7, extra * 0.7], [-extra * 0.7, -extra * 0.7], [extra * 0.7, -extra * 0.7], [-extra * 0.7, extra * 0.7]]
          .forEach(function (o) { og.drawImage(snap, o[0], o[1]); });
        og.globalAlpha = 1;
      })();
      return new Promise(function (resolve, reject) {
        out.toBlob(function (b) {
          if (!b) return reject(new Error("blob"));
          resolve(new File([b], "signature.png", { type: "image/png" }));
        }, "image/png");
      });
    });
  }

  window.RHSSig = { clean: clean };
})();
