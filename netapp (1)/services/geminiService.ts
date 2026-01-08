
import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysisResult, AppCategory } from "../types";

// Always initialize the client using a named parameter for the API key, obtained directly from process.env.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeAppMetadata = async (name: string, urlOrCode: string): Promise<AIAnalysisResult> => {
  try {
    const prompt = `
      Analyze the following web application information and generate a short, professional description (max 150 characters), categorize it, and suggest up to 5 relevant tags.
      
      App Name: ${name}
      Context (URL or Code Snippet): ${urlOrCode.substring(0, 500)}...

      Select the category from this list: Utility, Game, Productivity, Finance, Entertainment, Development, Other.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            category: { 
              type: Type.STRING, 
              enum: Object.values(AppCategory) 
            },
            suggestedName: { type: Type.STRING },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["description", "category", "tags"]
        }
      }
    });

    // Directly access the .text property of GenerateContentResponse.
    const text = response.text;
    if (!text) {
      throw new Error("AI returned an empty response. Please check your network or try manual input.");
    }
    
    try {
      const result = JSON.parse(text);
      return {
        description: result.description,
        category: result.category as AppCategory,
        suggestedName: result.suggestedName || name,
        tags: result.tags || []
      };
    } catch (parseError) {
      console.error("Failed to parse Gemini JSON:", text);
      throw new Error("Failed to parse AI response. The generated content might not be valid JSON.");
    }

  } catch (error: any) {
    console.error("Gemini analysis failed:", error);
    
    // Provide specific feedback based on common error types
    if (error.message?.includes('API_KEY')) {
      throw new Error("Invalid API Key. Please ensure your project is properly configured.");
    }
    if (error.message?.includes('fetch') || error.name === 'TypeError') {
      throw new Error("Network error: Could not reach Gemini API. Check your internet connection.");
    }
    if (error.message?.includes('Safety') || error.message?.includes('blocked')) {
      throw new Error("Content blocked: The provided URL or Code triggered safety filters.");
    }
    
    throw error;
  }
};

export const generateAppIcon = async (name: string, description: string, style: string = 'minimalist'): Promise<string> => {
  try {
    const prompt = `Generate a modern, ${style} app icon for a web application named "${name}". Description: ${description}. The icon should be simple, iconic, and professional, centered on a solid light gray background. Avoid any text in the icon image.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      // Pass text prompt directly as a string to the contents parameter.
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      // Find the image part and extract its base64 data.
      if (part.inlineData) {
        const base64EncodeString: string = part.inlineData.data;
        return `data:image/png;base64,${base64EncodeString}`;
      }
    }
    
    throw new Error("No image data returned from Gemini");
  } catch (error: any) {
    console.error("Icon generation failed:", error);
    if (error.message?.includes('fetch')) {
      throw new Error("Network error: Could not connect to image generation service.");
    }
    throw error;
  }
};
