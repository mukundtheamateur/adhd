package com.adhd.reflection;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public class ReflectionDtos {

    public static class CreateReflectionRequest {
        @Min(1)
        @Max(5)
        private Integer moodScore;

        @Min(1)
        @Max(5)
        private Integer focusScore;

        @Size(max = 2000)
        private String notes;

        public Integer getMoodScore() {
            return moodScore;
        }

        public void setMoodScore(Integer moodScore) {
            this.moodScore = moodScore;
        }

        public Integer getFocusScore() {
            return focusScore;
        }

        public void setFocusScore(Integer focusScore) {
            this.focusScore = focusScore;
        }

        public String getNotes() {
            return notes;
        }

        public void setNotes(String notes) {
            this.notes = notes;
        }
    }

    public record ReflectionResponse(
            UUID id,
            UUID sessionId,
            Integer moodScore,
            Integer focusScore,
            String notes,
            Instant createdAt
    ) {
    }

    public record ReflectionStatsResponse(
            Double averageMoodLast30Days,
            Double averageFocusLast30Days,
            int reflectionCountLast30Days
    ) {
    }
}

