package org.hcl.backend.service;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ResumeTextSanitizer {

    public static final int MAX_LENGTH = 15_000;

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}");

    private static final Pattern URL_PATTERN =
            Pattern.compile("(?i)(?:https?://|www\\.)\\S+");

    private static final Pattern BARE_PROFILE_URL_PATTERN =
            Pattern.compile("(?i)\\b(?:linkedin\\.com|github\\.com|gitlab\\.com|bitbucket\\.org)/\\S+");

    private static final Pattern PHONE_PATTERN =
            Pattern.compile("(?<!\\d)(?:\\+\\d{1,3}[\\s.-]?)?(?:\\(\\d{2,5}\\)[\\s.-]?)?\\d[\\d\\s().-]{6,18}\\d(?!\\d)");

    private ResumeTextSanitizer() {
    }

    public static String sanitize(String rawText, String candidateName, String candidateEmail) {
        if (rawText == null || rawText.isBlank()) {
            return "";
        }

        String text = rawText;

        if (candidateEmail != null && !candidateEmail.isBlank()) {
            text = text.replaceAll("(?i)" + Pattern.quote(candidateEmail.trim()), "[EMAIL]");
        }

        text = EMAIL_PATTERN.matcher(text).replaceAll("[EMAIL]");
        text = URL_PATTERN.matcher(text).replaceAll("[URL]");
        text = BARE_PROFILE_URL_PATTERN.matcher(text).replaceAll("[URL]");
        text = maskPhones(text);
        text = maskName(text, candidateName);

        if (text.length() > MAX_LENGTH) {
            return text.substring(0, MAX_LENGTH);
        }
        return text;
    }

    private static String maskPhones(String text) {
        Matcher matcher = PHONE_PATTERN.matcher(text);
        StringBuilder result = new StringBuilder();
        while (matcher.find()) {
            String candidate = matcher.group();
            int digits = countDigits(candidate);
            boolean hasExplicitPhoneMarker = candidate.startsWith("+")
                    || (candidate.contains("(") && candidate.contains(")"));
            boolean looksLikePhone = (digits >= 10 && digits <= 15)
                    || (hasExplicitPhoneMarker && digits >= 7 && digits <= 15);
            String replacement = looksLikePhone ? "[PHONE]" : candidate;
            matcher.appendReplacement(result, Matcher.quoteReplacement(replacement));
        }
        matcher.appendTail(result);
        return result.toString();
    }

    private static String maskName(String text, String candidateName) {
        if (candidateName == null || candidateName.isBlank()) {
            return text;
        }

        String trimmed = candidateName.trim();
        String[] parts = trimmed.split("\\s+");

        // Mask the full name first (allowing flexible whitespace between parts)
        if (parts.length > 0) {
            StringBuilder fullNameRegex = new StringBuilder("(?i)\\b");
            for (int i = 0; i < parts.length; i++) {
                if (i > 0) {
                    fullNameRegex.append("\\s+");
                }
                fullNameRegex.append(Pattern.quote(parts[i]));
            }
            fullNameRegex.append("\\b");
            text = text.replaceAll(fullNameRegex.toString(), "[NAME]");
        }

        // Also mask individual name tokens of length >= 3
        for (String part : parts) {
            if (part.length() >= 3) {
                text = text.replaceAll("(?i)\\b" + Pattern.quote(part) + "\\b", "[NAME]");
            }
        }
        return text;
    }

    private static int countDigits(String value) {
        int count = 0;
        for (int i = 0; i < value.length(); i++) {
            if (Character.isDigit(value.charAt(i))) {
                count++;
            }
        }
        return count;
    }
}
