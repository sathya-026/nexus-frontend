const LLM_MODELS: Record<string, { label: string; value: string }[]> = {
    openai: [
        { label: "GPT-4o", value: "gpt-4o" },
        { label: "GPT-4o Mini", value: "gpt-4o-mini" },
        { label: "GPT-4.1", value: "gpt-4.1" },
        { label: "GPT-4.1 Mini", value: "gpt-4.1-mini" },
    ],
    anthropic: [
        { label: "Claude Sonnet 4.5", value: "claude-sonnet-4-5" },
        { label: "Claude Haiku 4.5", value: "claude-haiku-4-5" },
        { label: "Claude Opus 4", value: "claude-opus-4-0" },
    ],
    google: [
        { label: "Gemini 2.5 Flash", value: "gemini-2.5-flash" },
        { label: "Gemini 2.5 Pro", value: "gemini-2.5-pro" },
    ],
};

export { LLM_MODELS };