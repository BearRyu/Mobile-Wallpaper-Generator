import { GoogleGenAI } from "@google/genai";
import { Wallpaper, GenerateResult } from '../types';

// Helper to create a client with the provided key
const createClient = (apiKey: string) => new GoogleGenAI({ apiKey });

export const generateWallpapers = async (prompt: string, apiKey: string): Promise<GenerateResult> => {
  if (!apiKey) {
    return { success: false, error: "API Key가 설정되지 않았습니다." };
  }

  try {
    const ai = createClient(apiKey);
    
    // Using Imagen 3 or 4 model for high quality generation
    // We request 4 images in portrait (9:16) aspect ratio
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: prompt,
      config: {
        numberOfImages: 4,
        aspectRatio: '9:16',
        outputMimeType: 'image/jpeg',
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
        // Clearer error messages for common API issues
        if (error.message.includes("API key")) errorMessage = "유효하지 않은 API Key입니다.";
        else errorMessage = error.message;
    }
    return { success: false, error: errorMessage };
  }
};

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    const ai = createClient(apiKey);
    // Use a cheap model to test connection
    await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Hello',
    });
    return true;
  } catch (error) {
    console.error("Validation error:", error);
    return false;
  }
};