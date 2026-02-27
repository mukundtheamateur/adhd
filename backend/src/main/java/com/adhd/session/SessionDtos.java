package com.adhd.session;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public class SessionDtos {

    public static class StartSessionRequest {
        @NotNull
        private UUID questId;

        @Min(5)
        private Integer plannedMinutes;

        public UUID getQuestId() {
            return questId;
        }

        public void setQuestId(UUID questId) {
            this.questId = questId;
        }

        public Integer getPlannedMinutes() {
            return plannedMinutes;
        }

        public void setPlannedMinutes(Integer plannedMinutes) {
            this.plannedMinutes = plannedMinutes;
        }
    }

    public static class CompleteSessionRequest {
        @NotNull
        private SessionOutcome outcome;

        @Min(0)
        private Integer actualMinutes;

        public SessionOutcome getOutcome() {
            return outcome;
        }

        public void setOutcome(SessionOutcome outcome) {
            this.outcome = outcome;
        }

        public Integer getActualMinutes() {
            return actualMinutes;
        }

        public void setActualMinutes(Integer actualMinutes) {
            this.actualMinutes = actualMinutes;
        }
    }

    public record SessionResponse(
            UUID id,
            UUID questId,
            Instant startedAt,
            Instant endedAt,
            Integer plannedMinutes,
            Integer actualMinutes,
            SessionOutcome outcome,
            Integer awardedXp
    ) {
    }

    public record StatsResponse(
            int currentWeekActiveDays,
            LocalDate lastActiveDate,
            int totalXpLast30Days,
            int comebackCountLast30Days
    ) {
    }
}

