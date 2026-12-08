// Example goals offered when you have no plans. Each is sent as your first intake message.
// Forms send only the id; the text is looked up here, so the URL can't carry an arbitrary prompt.
export const STARTER_GOALS = [
    { id: "typescript", label: "TypeScript for React", prompt: "I want to learn TypeScript well enough to use it confidently in my React projects." },
    { id: "sql", label: "SQL from scratch", prompt: "I want to learn SQL so I can query and analyze data on my own." },
    { id: "python-data", label: "Python for data analysis", prompt: "I want to learn Python for data analysis, mainly with pandas." },
    { id: "system-design", label: "System design interviews", prompt: "I want to prepare for system design interviews." },
    { id: "spanish", label: "Conversational Spanish", prompt: "I want to learn enough Spanish to hold basic conversations when I travel." },
    { id: "music-theory", label: "Music theory basics", prompt: "I want to learn the basics of music theory so I understand what I'm playing." },
] as const

export type StarterId = (typeof STARTER_GOALS)[number]["id"]

export const starterIds = STARTER_GOALS.map((s) => s.id) as [StarterId, ...StarterId[]]

export function starterPrompt(id: StarterId) {
    return STARTER_GOALS.find((s) => s.id === id)!.prompt
}
