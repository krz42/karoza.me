// What the build has to see in a picture itself: whether its corners may be rounded and whether it says where it was taken.
import sharp from 'sharp';

/**
 * Round corners do harm to a picture with see-through corners, with a thin frame, and to a drawing
 * whose flat colours reach its edge, such as a flag. A photograph or an even background takes them well.
 */
export const canRound = async (file) => {
  const { data, info: { width, height } } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x, y) => data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4);
  const near = (a, b, by) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= by;
  if (Math.min(width, height) < 32) return false;
  if ([[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]].some(([x, y]) => pixel(x, y)[3] < 250)) return false;
  // Each side as a line of pixels, `deep` pixels from the edge
  const sides = [
    [width, (i, deep) => pixel(i, deep)], [width, (i, deep) => pixel(i, height - 1 - deep)],
    [height, (i, deep) => pixel(deep, i)], [height, (i, deep) => pixel(width - 1 - deep, i)],
  ];
  return sides.every(([length, at]) => {
    const places = Array.from({ length: 200 }, (_, i) => Math.round((length - 1) * (0.04 + (0.92 * i) / 199)));
    const colours = [];
    for (const i of places) {
      const one = at(i, 0);
      const same = colours.find((colour) => near(colour.one, one, 24));
      if (same) same.times++; else colours.push({ one, times: 1 });
    }
    colours.sort((a, b) => b.times - a.times);
    const share = (n) => colours.slice(0, n).reduce((sum, { times }) => sum + times, 0) / places.length;
    if (share(1) > 0.8) return ![2, 4, 8, 12, Math.round(width / 100)].some((deep) => places.filter((i) => !near(at(i, Math.min(deep, 31)), colours[0].one, 30)).length > places.length * 0.7);
    if (share(4) <= 0.9) return true;
    // Few colours: a photograph passes from one to another little by little, a drawing at once
    const still = places.filter((i) => near(at(i, 0), at(Math.min(length - 1, i + 4), 0), 9)).length;
    const jumps = Array.from({ length: length - 4 }, (_, i) => near(at(i, 0), at(i + 4, 0), 110)).includes(false);
    return !(jumps && still > places.length * 0.75);
  });
};

/** The same for a video or a sound, by the names phones give to the place in it. */
export const filmSaysWhere = (bytes) => ['\u00a9xyz', 'loci', 'location.ISO6709'].some((name) => bytes.subarray(0, 2e5).includes(name, 0, 'latin1') || bytes.subarray(-2e6).includes(name, 0, 'latin1'));

/** Whether the file holds the place where the photograph was taken: the tag GPSInfo in the first table of its EXIF, or its words in XMP. */
export const saysWhere = (exif, xmp) => {
  if (xmp?.includes('GPSLatitude')) return true;
  if (!exif) return false;
  const tiff = exif.subarray(exif.toString('latin1', 0, 4) === 'Exif' ? 6 : 0);
  const little = tiff.toString('latin1', 0, 2) === 'II';
  const short = (i) => (little ? tiff.readUInt16LE(i) : tiff.readUInt16BE(i));
  const table = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  return Array.from({ length: short(table) }, (_, i) => short(table + 2 + i * 12)).includes(0x8825);
};
