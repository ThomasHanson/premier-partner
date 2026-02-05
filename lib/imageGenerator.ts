import { toast } from "sonner";
import lenovoLogo from "@/assets/email-header/rotated_lenovo_logo.svg";

/**
 * Defines the options required for generating the header image.
 */
export interface GenerateHeaderOptions {
  baseImageUrl: string;
  topText: string;
  bottomText: string;
}

/**
 * A helper function that loads an image from a URL and returns it as an HTMLImageElement.
 * It handles the Promise-based nature of image loading.
 * @param src The URL of the image to load.
 * @param crossOrigin Sets the crossOrigin property for loading images from other domains.
 * @returns A Promise that resolves with the loaded image.
 */
const loadImage = (src: string, crossOrigin?: string): Promise<HTMLImageElement> => (
  new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous'; // Necessary for loading cross-domain images onto a canvas
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}. Check CORS policy on the remote server.`));
    img.src = src;
  })
);

/**
 * Creates a composite email header image by drawing text over a base image and adding a logo.
 * This implementation precisely mirrors the layout logic from the Lenovo reference code.
 * @param options - The options object containing URLs and text for the header.
 * @returns A Promise that resolves with the base64 data URL of the new image.
 */
export const generateHeaderImage = async (options: GenerateHeaderOptions): Promise<string> => {
  const { baseImageUrl, topText, bottomText } = options;

  // --- Setup: Canvas and Image Loader ---
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    console.error("Could not get canvas context.");
    throw new Error('Could not get canvas context');
  }

  // --- Layout Constants (derived DIRECTLY from Lenovo's logic) ---
  const CANVAS_BASE_WIDTH = 515;
    const LOGO_WIDTH = 85;
    const CANVAS_HEIGHT = 255;
    const CANVAS_TOTAL_WIDTH = CANVAS_BASE_WIDTH + LOGO_WIDTH;

    const PADDING_X = 50;
    const TEXT_MAX_WIDTH = 420;

    const BASE_TOP_TEXT_Y = 91 + 43; // Equivalent to Lenovo's initial 'y'
    const TOP_TEXT_MAX_FONT_SIZE = 43; // Derived from Lenovo's code
    const TOP_TEXT_FONT = "600 38px Arial"; // Our current font size
    const TOP_TEXT_LINE_HEIGHT = 38;

    const SPACE_BETWEEN_BLOCKS = 53;
    const BOTTOM_TEXT_FONT = "400 20px Arial";
    const BOTTOM_TEXT_LINE_HEIGHT = 20;

  try {
        const [baseImage, logoImage] = await Promise.all([
            loadImage(baseImageUrl),
            loadImage(lenovoLogo)
        ]);

        canvas.width = CANVAS_TOTAL_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        ctx.textBaseline = 'top';
        ctx.fillStyle = "white";

        ctx.drawImage(baseImage, 0, 0, CANVAS_BASE_WIDTH, CANVAS_HEIGHT);
        ctx.drawImage(logoImage, CANVAS_BASE_WIDTH, 0, LOGO_WIDTH, CANVAS_HEIGHT);

        const drawWrappedText = (
            text: string, x: number, initialY: number,
            maxWidth: number, lineHeight: number, font: string,
            maxFontSize?: number // Optional: for font size adjustments
        ): number => {
            ctx.font = font;
            const words = text.split(' ');
            let line = '';
            let currentY = initialY;

            // Apply font size adjustment if maxFontSize is provided
            let effectiveY = initialY;
            if (maxFontSize) {
                const currentFontSize = parseInt(font.split(' ')[1].replace('px', ''), 10);
                const diffFontSize = maxFontSize - currentFontSize;
                effectiveY += diffFontSize * 0.7;
            }

            for (const word of words) {
                const testLine = line + word + ' ';
                if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
                    ctx.fillText(line.trim(), x, effectiveY);
                    line = word + ' ';
                    effectiveY += lineHeight;
                } else {
                    line = testLine;
                }
            }
            ctx.fillText(line.trim(), x, effectiveY);
            return effectiveY + lineHeight;
        };

        // 1. Draw the top text with the initial Y and font size adjustment
        const topTextEndPosition = drawWrappedText(
            topText, PADDING_X, BASE_TOP_TEXT_Y, TEXT_MAX_WIDTH, TOP_TEXT_LINE_HEIGHT, TOP_TEXT_FONT, TOP_TEXT_MAX_FONT_SIZE
        );

        // 2. Calculate the starting position for the bottom text based on where the top text ended
        // We subtract the line height of the top text to get the baseline of the last line,
        // then add the spacing.
        const bottomTextStartPosition = (topTextEndPosition - TOP_TEXT_LINE_HEIGHT) + SPACE_BETWEEN_BLOCKS;

        // 3. Draw the bottom text
        drawWrappedText(
            bottomText, PADDING_X, bottomTextStartPosition, TEXT_MAX_WIDTH, BOTTOM_TEXT_LINE_HEIGHT, BOTTOM_TEXT_FONT
        );

    return canvas.toDataURL('image/png');

  } catch (error) {
    console.error("Canvas image processing failed:", error);
    toast.error("Failed to generate preview. The remote image may have loading restrictions.");
    // Return a transparent pixel on error to prevent broken image icons
    return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  }
};