const startsWith = (buf: Buffer, sig: number[]) =>
  sig.every((byte, idx) => buf[idx] === byte);

export const isPdfBuffer = (buffer: Buffer) => {
  if (!buffer || buffer.length < 5) return false;
  // %PDF-
  return startsWith(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d]);
};

export const isSupportedImageBuffer = (buffer: Buffer) => {
  if (!buffer || buffer.length < 12) return false;
  // JPEG
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return true;
  // PNG
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47])) return true;
  // GIF
  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) return true;
  // WEBP: RIFF....WEBP
  if (
    startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true;
  }
  return false;
};
