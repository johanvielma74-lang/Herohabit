import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateWeeklyChallenge(goals: string[], habits: string[]) {
  const prompt = `
    Eres un coach de vida experto en formación de hábitos. 
    Basado en los siguientes objetivos del usuario: ${goals.join(", ")}
    Y sus hábitos actuales: ${habits.join(", ")}
    
    Genera un "Micro-Reto Semanal" que sea específico, medible y alcanzable. 
    Debe ser algo pequeño que ayude a avanzar hacia sus objetivos.
    
    Responde en formato JSON con los campos:
    - title: Un título corto y motivador.
    - description: Una explicación clara de qué hacer esta semana.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-exp",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["title", "description"],
        },
      },
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error generating challenge:", error);
    return {
      title: "Pequeño paso, gran cambio",
      description: "Dedica 5 minutos hoy a reflexionar sobre tu progreso y planificar tu día de mañana."
    };
  }
}
