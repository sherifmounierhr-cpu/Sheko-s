// Shrinks a photo from the phone's camera or gallery to a small JPEG, so it uploads fast
// and fits the limits in neon/024_employee_data.sql. Returns base64 without the "data:" prefix.

async function load(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* fall back below */ }
  }
  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad photo")); };
    img.src = url;
  });
}

export async function shrink(file, maxSide, maxBytes) {
  if (!file || !/^image\//.test(file.type || "image/jpeg")) throw new Error("bad photo");
  const img = await load(file);
  const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight;
  if (!w0 || !h0) throw new Error("bad photo");
  let scale = Math.min(1, maxSide / Math.max(w0, h0));
  for (let round = 0; round < 6; round++) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w0 * scale)); c.height = Math.max(1, Math.round(h0 * scale));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);   // a transparent PNG becomes white, not black
    ctx.drawImage(img, 0, 0, c.width, c.height);
    for (let q = 0.85; q >= 0.4; q -= 0.09) {
      const data = c.toDataURL("image/jpeg", q).split(",")[1];
      if (data.length * 0.75 <= maxBytes) return data;
    }
    scale *= 0.8;   // still too big: a smaller picture
  }
  throw new Error("bad photo");
}
