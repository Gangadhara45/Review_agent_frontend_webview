import { ELEVENLABS_CONFIG } from "@/config/api";

/**
 * Converts text to speech using ElevenLabs API.
 * @param text The text to convert.
 * @param voiceId The ElevenLabs voice ID to use.
 * @returns A promise that resolves to a local URL (Blob URL) of the generated mp3 file.
 */
export async function convertTextToSpeech(text: string, voiceId: string): Promise<string> {
    if ((ELEVENLABS_CONFIG as any).USE_ELEVENLABS === false) {
        throw new Error("ELEVENLABS_DISABLED");
    }

    if (!ELEVENLABS_CONFIG.API_KEY) {
        console.warn("ElevenLabs API Key is missing. Falling back to browser TTS if possible.");
        throw new Error("ELEVENLABS_API_KEY_MISSING");
    }

    const response = await fetch(`${ELEVENLABS_CONFIG.BASE_URL}/${voiceId}?output_format=${ELEVENLABS_CONFIG.OUTPUT_FORMAT}`, {
        method: "POST",
        headers: {
            "xi-api-key": ELEVENLABS_CONFIG.API_KEY,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            text: text,
            model_id: ELEVENLABS_CONFIG.MODEL_ID,
            voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75,
            },
        }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("ElevenLabs API Error:", errorData);
        throw new Error(`ELEVENLABS_API_ERROR: ${response.status}`);
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);

    return audioUrl;
}
