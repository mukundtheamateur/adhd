package com.adhd.goal;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public List<GoalDtos.GoalResponse> listGoals(Authentication authentication) {
        String email = authentication.getName();
        return goalService.listGoalsForUser(email).stream()
                .map(goal -> new GoalDtos.GoalResponse(
                        goal.getId(),
                        goal.getTitle(),
                        goal.getDescription(),
                        goal.getCategory(),
                        goal.getStatus()
                ))
                .toList();
    }

    @PostMapping
    public GoalDtos.GoalResponse createGoal(
            Authentication authentication,
            @Valid @RequestBody GoalDtos.CreateGoalRequest request
    ) {
        String email = authentication.getName();
        var goal = goalService.createGoal(email, request);
        return new GoalDtos.GoalResponse(
                goal.getId(),
                goal.getTitle(),
                goal.getDescription(),
                goal.getCategory(),
                goal.getStatus()
        );
    }

    @PatchMapping("/{goalId}/status")
    public GoalDtos.GoalResponse updateStatus(
            Authentication authentication,
            @PathVariable("goalId") java.util.UUID goalId,
            @Valid @RequestBody GoalDtos.UpdateGoalStatusRequest request
    ) {
        String email = authentication.getName();
        var goal = goalService.updateGoalStatus(email, goalId, request);
        return new GoalDtos.GoalResponse(
                goal.getId(),
                goal.getTitle(),
                goal.getDescription(),
                goal.getCategory(),
                goal.getStatus()
        );
    }
}

