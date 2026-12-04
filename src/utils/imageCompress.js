// Photos are stored as text inside the venue record, so phone-camera photos
// (often 5-10MB each) are shrunk in the browser before they are sent.

const readAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
});

const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image'));
    img.src = src;
});

export const isImageFile = (file) => Boolean(file && /^image\//.test(file.type));

/**
 * Resize a photo so its longest side is at most maxSize pixels and save it as a JPEG.
 * Small photos that are already light are sent as they are.
 * Resolves to a data URL.
 */
export const compressImage = async (file, { maxSize = 1600, quality = 0.8, maxBytes = 700 * 1024 } = {}) => {
    if (!isImageFile(file)) throw new Error('Only image files can be uploaded');

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await loadImage(objectUrl);
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) return readAsDataUrl(file);

        if (file.size <= 300 * 1024 && Math.max(width, height) <= maxSize) {
            return readAsDataUrl(file);
        }

        const scale = Math.min(1, maxSize / Math.max(width, height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        // JPEG has no transparency: put see-through areas on white instead of black
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let q = quality;
        let out = canvas.toDataURL('image/jpeg', q);
        // A data URL is about 4/3 the size of the file it holds
        while (out.length * 0.75 > maxBytes && q > 0.45) {
            q -= 0.1;
            out = canvas.toDataURL('image/jpeg', q);
        }
        return out;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
};

export const compressImages = (files, options) => Promise.all(files.map(f => compressImage(f, options)));
