// Shared by the tutor and mastery prompts

// The lesson as plain text, so the model can quote and build on it
export function lessonText(lesson: LessonBlock[]) {
    return lesson
        .map((b) => {
            switch (b.type) {
                case "heading":
                    return `## ${b.text}`
                case "paragraph":
                    return b.text
                case "tip":
                    return `Tip: ${b.title}. ${b.text}`
                case "code":
                    return "```" + b.language + "\n" + b.code + "\n```"
            }
        })
        .join("\n\n")
}
