export function loadImage(source) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('无法读取这张照片，请选择 JPG、PNG 或 WebP。HEIC 可先转换为 JPG。'));
    img.src = source;
  });
}
export async function decodeBlob(blob) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch {}
  }
  const source = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
  return loadImage(source);
}
function canvas(width, height) {
  const el = document.createElement('canvas'); el.width = Math.max(1, Math.round(width)); el.height = Math.max(1, Math.round(height)); return el;
}
const blobOf = (el, quality = .88) => new Promise((resolve, reject) => el.toBlob(blob => blob ? resolve(blob) : reject(new Error('照片处理失败，请重试。')), 'image/jpeg', quality));
export async function importPhoto(file) {
  if (file.size > 40 * 1024 * 1024) throw new Error('这张照片超过 40 MB，请先缩小后再添加。');
  const image = await decodeBlob(file); // Modern browsers apply EXIF orientation while decoding.
  const ratio = Math.min(1, 2000 / Math.max(image.width, image.height));
  const output = canvas(image.width * ratio, image.height * ratio);
  const ctx = output.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, output.width, output.height); ctx.drawImage(image, 0, 0, output.width, output.height);
  image.close?.();
  const blob = await blobOf(output);
  const thumb = canvas(300, 300 * output.height / output.width); thumb.getContext('2d').drawImage(output, 0, 0, thumb.width, thumb.height);
  return { photoId: crypto.randomUUID(), blob, thumbnailBlob: await blobOf(thumb, .75), width: output.width, height: output.height,
    mimeType: blob.type, crop: { left: 0, top: 0, right: 0, bottom: 0 }, rotation: 0, createdAt: new Date().toISOString() };
}
export async function photoCanvas(photo) {
  const img = await decodeBlob(photo.blob);
  const c = photo.crop ?? { left: 0, top: 0, right: 0, bottom: 0 };
  const sx = img.width * c.left / 100, sy = img.height * c.top / 100;
  const sw = img.width * (100 - c.left - c.right) / 100, sh = img.height * (100 - c.top - c.bottom) / 100;
  const turns = ((photo.rotation ?? 0) % 360 + 360) % 360;
  const output = canvas(turns % 180 ? sh : sw, turns % 180 ? sw : sh);
  const ctx = output.getContext('2d'); ctx.translate(output.width / 2, output.height / 2); ctx.rotate(turns * Math.PI / 180);
  ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  img.close?.();
  return output;
}
export async function photoDisplayBlob(photo) { return blobOf(await photoCanvas(photo)); }
