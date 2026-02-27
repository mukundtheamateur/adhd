package com.adhd.plan;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/plan")
public class PlanningController {

    private final PlanningService planningService;

    public PlanningController(PlanningService planningService) {
        this.planningService = planningService;
    }

    @GetMapping("/today")
    public List<PlanningDtos.PlanItemResponse> today(Authentication authentication) {
        String email = authentication.getName();
        return planningService.getOrGenerateTodayPlan(email).stream()
                .map(item -> new PlanningDtos.PlanItemResponse(
                        item.getId(),
                        item.getQuest().getId(),
                        item.getQuest().getTitle(),
                        item.getQuest().getGoal().getTitle(),
                        item.getPlannedStartAt(),
                        item.getPlannedEndAt(),
                        item.getStatus(),
                        item.getQuest().getEstimatedMinutes(),
                        item.getQuest().getBaseXp()
                ))
                .toList();
    }

    @PatchMapping("/items/{itemId}")
    public PlanningDtos.PlanItemResponse updateStatus(
            Authentication authentication,
            @PathVariable("itemId") UUID itemId,
            @RequestBody PlanningDtos.UpdatePlanStatusRequest request
    ) {
        String email = authentication.getName();
        var item = planningService.updateStatus(email, itemId, request.getStatus());
        return new PlanningDtos.PlanItemResponse(
                item.getId(),
                item.getQuest().getId(),
                item.getQuest().getTitle(),
                item.getQuest().getGoal().getTitle(),
                item.getPlannedStartAt(),
                item.getPlannedEndAt(),
                item.getStatus(),
                item.getQuest().getEstimatedMinutes(),
                item.getQuest().getBaseXp()
        );
    }
}

