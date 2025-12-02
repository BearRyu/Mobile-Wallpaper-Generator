import { GoogleGenAI } from "@google/genai";
import { Wallpaper, GenerateResult } from '../types';

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateWallpapers = async (prompt: string): Promise<GenerateResult> => {
  try {
    // Using Imagen 3 or 4 model for high quality generation
    // We request 4 images in portrait (9:16) aspect ratio
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 4,
        aspectRatio: '9:16',
        outputMimeType: 'image/jpeg',
        // Optional safety settings could go here if needed
      },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
      return { success: false, error: "No images were generated." };
    }

    const wallpapers: Wallpaper[] = response.generatedImages.map((img, index) => {
      // The SDK returns imageBytes as a base64 string (without prefix)
      const base64Image = `data:image/jpeg;base64,${img.image.imageBytes}`;
      return {
        id: `${Date.now()}-${index}`,
        url: base64Image,
        prompt: prompt,
      };
    });

    return { success: true, images: wallpapers };

  } catch (error: any) {
    console.error("Generation error:", error);
    let errorMessage = "Failed to generate images.";
    if (error.message) {
        errorMessage = error.message;
    }
    return { success: false, error: errorMessage };
  }
};