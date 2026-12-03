import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const colors = {
    background: [6, 78, 59, 255],
    plate: [236, 253, 245, 255],
    plateShade: [209, 250, 229, 255],
    bowl: [4, 120, 87, 255],
    oats: [245, 158, 11, 255],
    berry: [239, 68, 68, 255],
    berry2: [124, 58, 237, 255],
    leaf: [16, 185, 129, 255]
};

function colorAt(x, y, size) {
    const px = (x + 0.5) * 512 / size;
    const py = (y + 0.5) * 512 / size;
    const distance = Math.hypot(px - 256, py - 256);
    if (distance > 208) return colors.background;
    if (distance > 186) return colors.plate;
    if (distance > 164) return colors.plateShade;

    if (py >= 270 && py <= 350) {
        const halfWidth = 100 - (py - 270) * 0.34;
        if (Math.abs(px - 256) <= halfWidth) return colors.bowl;
    }
    if ((px - 226) ** 2 + (py - 251) ** 2 <= 11 ** 2) return colors.berry;
    if ((px - 270) ** 2 + (py - 246) ** 2 <= 10 ** 2) return colors.berry2;
    if ((px - 298) ** 2 + (py - 258) ** 2 <= 9 ** 2) return colors.berry;
    if ((px - 251) ** 2 + (py - 261) ** 2 <= 7 ** 2) return colors.leaf;
    if (((px - 256) / 88) ** 2 + ((py - 258) / 22) ** 2 <= 1) return colors.oats;
    return colors.plate;
}

function crc32(buffer) {
    let crc = 0xffffffff;
    for (const byte of buffer) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) {
            crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320);
        }
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
    const typeBuffer = Buffer.from(type, 'ascii');
    const chunk = Buffer.alloc(12 + data.length);
    chunk.writeUInt32BE(data.length, 0);
    typeBuffer.copy(chunk, 4);
    data.copy(chunk, 8);
    chunk.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 8 + data.length);
    return chunk;
}

function createPng(size) {
    const rows = Buffer.alloc(size * (size * 4 + 1));
    for (let y = 0; y < size; y++) {
        const rowStart = y * (size * 4 + 1);
        for (let x = 0; x < size; x++) {
            const offset = rowStart + 1 + x * 4;
            colorAt(x, y, size).forEach((channel, index) => {
                rows[offset + index] = channel;
            });
        }
    }

    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8;
    header[9] = 6;

    return Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        pngChunk('IHDR', header),
        pngChunk('IDAT', deflateSync(rows)),
        pngChunk('IEND', Buffer.alloc(0))
    ]);
}

export function generatePwaIcons(directory) {
    for (const size of [180, 192, 512]) {
        writeFileSync(`${directory}/icon-${size}.png`, createPng(size));
    }
}
