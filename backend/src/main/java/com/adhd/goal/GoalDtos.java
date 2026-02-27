package com.adhd.goal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public class GoalDtos {

    public record GoalResponse(
            UUID id,
            String title,
            String description,
            GoalCategory category,
            GoalStatus status
    ) {
    }

    public static class CreateGoalRequest {
        @NotBlank
        @Size(max = 255)
        private String title;

        @Size(max = 2000)
        private String description;

        @NotNull
        private GoalCategory category;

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

        public GoalCategory getCategory() {
            return category;
        }

        public void setCategory(GoalCategory category) {
            this.category = category;
        }
    }

    public static class UpdateGoalStatusRequest {
        @NotNull
        private GoalStatus status;

        public GoalStatus getStatus() {
            return status;
        }

        public void setStatus(GoalStatus status) {
            this.status = status;
        }
    }
}

