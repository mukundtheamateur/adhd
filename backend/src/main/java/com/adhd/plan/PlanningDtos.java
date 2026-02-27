package com.adhd.plan;

import java.time.OffsetDateTime;
import java.util.UUID;

public class PlanningDtos {

    public record PlanItemResponse(
            UUID id,
            UUID questId,
            String questTitle,
            String goalTitle,
            OffsetDateTime plannedStartAt,
            OffsetDateTime plannedEndAt,
            PlanStatus status,
            Integer estimatedMinutes,
            Integer baseXp
    ) {
    }

    public static class UpdatePlanStatusRequest {
        private PlanStatus status;

        public PlanStatus getStatus() {
            return status;
        }

        public void setStatus(PlanStatus status) {
            this.status = status;
        }
    }
}

