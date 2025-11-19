/**
 * Process input image: Resize to FullHD max dimension and compress to 80% quality.
 */
export const processInputImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Resize logic: Max 1920px on longest side (Full HD approximation)
        const MAX_DIMENSION = 1920;
        if (width > height) {
          if (width > MAX_DIMENSION) {
            height *= MAX_DIMENSION / width;
            width = MAX_DIMENSION;
          }
        } else {
          if (height > MAX_DIMENSION) {
            width *= MAX_DIMENSION / height;
            height = MAX_DIMENSION;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Output as JPEG with 80% quality
        // Returns Data URL (base64)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Format output image: Force exact 1280x1920 resolution (2:3).
 * This ensures the download meets the strict requirement.
 */
export const formatOutputImage = (base64Data: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = base64Data;
    img.crossOrigin = "anonymous"; // Handle potential CORS if strictly needed, though base64 usually avoids this
    img.onload = () => {
      const TARGET_WIDTH = 1280;
      const TARGET_HEIGHT = 1920;
      
      const canvas = document.createElement('canvas');
      canvas.width = TARGET_WIDTH;
      canvas.height = TARGET_HEIGHT;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Canvas context error'));
        return;
      }

      // White background foundation (Studio setting)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);

      // Use "Contain" logic instead of "Cover".
      // This ensures that if the AI generates a full body image, we don't cut the head or feet 
      // when fitting it into the 1280x1920 rectangle.
      const scale = Math.min(TARGET_WIDTH / img.width, TARGET_HEIGHT / img.height);
      
      // Center the image
      const x = (TARGET_WIDTH / 2) - (img.width / 2) * scale;
      const y = (TARGET_HEIGHT / 2) - (img.height / 2) * scale;
      
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

      // Return high quality JPG
      resolve(canvas.toDataURL('image/jpeg', 0.95));
    };
    img.onerror = (err) => reject(err);
  });
};

// Helper to trigger download
export const triggerDownload = (dataUrl: string, filename: string) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};