export const compressImageToDataUrl = (
  file: File,
  maxDimension = 1000,
  initialQuality = 0.78,
  maxChars = 175000
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не вдалося прочитати файл зображення.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Некоректний формат зображення.'));
      img.onload = () => {
        let currentMaxDim = maxDimension;
        let currentQuality = initialQuality;

        for (let attempt = 0; attempt < 6; attempt++) {
          let { width, height } = img;
          if (width > currentMaxDim || height > currentMaxDim) {
            if (width >= height) {
              height = Math.round((height * currentMaxDim) / width);
              width = currentMaxDim;
            } else {
              width = Math.round((width * currentMaxDim) / height);
              height = currentMaxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(reader.result as string);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', currentQuality);
          if (compressed.length <= maxChars || attempt === 5) {
            resolve(compressed);
            return;
          }
          currentQuality = Math.max(0.42, currentQuality - 0.12);
          currentMaxDim = Math.round(currentMaxDim * 0.8);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
};
