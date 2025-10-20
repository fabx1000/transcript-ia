// Ficheiro: api/summarize.js

// Esta função irá receber o pedido do nosso front-end
export default async function handler(request, response) {
    // Apenas permite pedidos do tipo POST
    if (request.method !== 'POST') {
        return response.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { videoUrl } = request.body;
        if (!videoUrl) {
            return response.status(400).json({ error: 'videoUrl is required' });
        }

        // As chaves de API são acedidas de forma segura através de "Environment Variables"
        const TRANSCRIPT_API_KEY = process.env.TRANSCRIPT_API_KEY;
        const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

        // --- Passo 1: Obter a transcrição ---
        const transcriptApiUrl = `https://transcriptapi.com/api/v2/youtube/transcript?video_url=${encodeURIComponent(videoUrl)}`;
        const transcriptResponse = await fetch(transcriptApiUrl, {
            headers: { 'Authorization': `Bearer ${TRANSCRIPT_API_KEY}` }
        });
        if (!transcriptResponse.ok) {
            throw new Error(`Transcript API error! Status: ${transcriptResponse.status}`);
        }
        const transcriptData = await transcriptResponse.json();
        const plainTranscript = transcriptData.transcript.map(s => s.text).join(' ');

        // --- Passo 2: Obter o resumo ---
        const openRouterResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": "openai/gpt-4o-mini",
                "messages": [
                    { "role": "system", "content": "Você é um assistente especialista em criar resumos claros e concisos em português. Use formatação Markdown para melhorar a legibilidade." },
                    { "role": "user", "content": `Faça um resumo dos pontos principais da seguinte transcrição de vídeo:\n\n---\n\n${plainTranscript}` }
                ]
            })
        });
        if (!openRouterResponse.ok) {
            throw new Error(`OpenRouter API error! Status: ${openRouterResponse.status}`);
        }
        const summaryData = await openRouterResponse.json();
        const summaryMarkdown = summaryData.choices[0].message.content;

        // --- Passo 3: Enviar o resultado de volta para o front-end ---
        return response.status(200).json({ summary: summaryMarkdown });

    } catch (error) {
        console.error(error);
        return response.status(500).json({ error: error.message });
    }
}