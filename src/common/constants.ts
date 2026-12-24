const LLM_MODELS: Record<string, { label: string; value: string }[]> = {
    openai: [
        { label: "GPT-6.3 Astra", value: "gpt-6.3-astra" },
        { label: "GPT-6.2 Sol", value: "gpt-6.2-sol" },
        { label: "GPT-6.1 Terra", value: "gpt-6.1-terra" },
        { label: "GPT-6 Luna", value: "gpt-6-luna" },
    ],
    anthropic: [
        { label: "Claude Opus 5.6", value: "claude-opus-5-6" },
        { label: "Claude Sonnet 5.6", value: "claude-sonnet-5-6" },
        { label: "Claude Haiku 5.5", value: "claude-haiku-5-5" },
    ],
    gemini: [
        { label: "Gemini 4 Carbon", value: "gemini-4-carbon" },
        { label: "Gemini 4 Neon", value: "gemini-4-neon" },
        { label: "Gemini Helium", value: "gemini-helium" },
        { label: "Gemini 3.5 Flash-Lite", value: "gemini-3.5-flash-lite" },
    ],
};

export { LLM_MODELS };
