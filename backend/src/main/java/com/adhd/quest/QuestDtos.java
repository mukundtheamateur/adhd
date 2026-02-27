package com.adhd.quest;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public class QuestDtos {

    public record QuestResponse(
            UUID id,
            UUID goalId,
            String title,
            String description,
            Integer estimatedMinutes,
            Integer difficulty,
            OffsetDateTime deadlineAt,
            QuestStatus status,
            Integer baseXp
    ) {
    }

    public static class CreateQuestRequest {
        @NotNull
        private UUID goalId;

        @NotBlank
        @Size(max = 255)
        private String title;

        @Size(max = 2000)
        private String description;

        private Integer estimatedMinutes;
        private Integer difficulty;
        private OffsetDateTime deadlineAt;
        private Integer baseXp;

        public UUID getGoalId() {
            return goalId;
        }

        public void setGoalId(UUID goalId) {
            this.goalId = goalId;
        }

        public String getTitle() {
            return title;
        }

        public void setTitle(String title) {
            this.title = title;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public Integer getEstimatedMinutes() {
            return estimatedMinutes;
        }

        public void setEstimatedMinutes(Integer estimatedMinutes) {
            this.estimatedMinutes = estimatedMinutes;
        }

        public Integer getDifficulty() {
            return difficulty;
        }

        public void setDifficulty(Integer difficulty) {
            this.difficulty = difficulty;
        }

        public OffsetDateTime getDeadlineAt() {
            return deadlineAt;
        }

        public void setDeadlineAt(OffsetDateTime deadlineAt) {
            this.deadlineAt = deadlineAt;
        }

        public Integer getBaseXp() {
            return baseXp;
        }

        public void setBaseXp(Integer baseXp) {
            this.baseXp = baseXp;
        }
    }

    public static class UpdateQuestStatusRequest {
        @NotNull
        private QuestStatus status;

        public QuestStatus getStatus() {
            return status;
        }

        public void setStatus(QuestStatus status) {
            this.status = status;
        }
    }
}

