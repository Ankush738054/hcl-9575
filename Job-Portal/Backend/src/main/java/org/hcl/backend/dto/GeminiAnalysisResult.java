package org.hcl.backend.dto;

public record GeminiAnalysisResult(
        int score,
        String strengths,
        String missingSkills,
        String suggestions
) {
}
