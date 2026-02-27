package com.adhd.quest;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/quests")
public class QuestController {

    private final QuestService questService;

    public QuestController(QuestService questService) {
        this.questService = questService;
    }

    @GetMapping
    public List<QuestDtos.QuestResponse> listQuests(
            Authentication authentication,
            @RequestParam(value = "goalId", required = false) UUID goalId
    ) {
        String email = authentication.getName();
        return questService.listQuestsForUser(email, goalId).stream()
                .map(q -> new QuestDtos.QuestResponse(
                        q.getId(),
                        q.getGoal().getId(),
                        q.getTitle(),
                        q.getDescription(),
                        q.getEstimatedMinutes(),
                        q.getDifficulty(),
                        q.getDeadlineAt(),
                        q.getStatus(),
                        q.getBaseXp()
                ))
                .toList();
    }

    @PostMapping
    public QuestDtos.QuestResponse createQuest(
            Authentication authentication,
            @Valid @RequestBody QuestDtos.CreateQuestRequest request
    ) {
        String email = authentication.getName();
        var quest = questService.createQuest(email, request);
        return new QuestDtos.QuestResponse(
                quest.getId(),
                quest.getGoal().getId(),
                quest.getTitle(),
                quest.getDescription(),
                quest.getEstimatedMinutes(),
                quest.getDifficulty(),
                quest.getDeadlineAt(),
                quest.getStatus(),
                quest.getBaseXp()
        );
    }

    @PatchMapping("/{questId}/status")
    public QuestDtos.QuestResponse updateStatus(
            Authentication authentication,
            @PathVariable("questId") UUID questId,
            @Valid @RequestBody QuestDtos.UpdateQuestStatusRequest request
    ) {
        String email = authentication.getName();
        var quest = questService.updateStatus(email, questId, request);
        return new QuestDtos.QuestResponse(
                quest.getId(),
                quest.getGoal().getId(),
                quest.getTitle(),
                quest.getDescription(),
                quest.getEstimatedMinutes(),
                quest.getDifficulty(),
                quest.getDeadlineAt(),
                quest.getStatus(),
                quest.getBaseXp()
        );
    }

    @GetMapping("/suggestions/backend")
    public List<Map<String, Object>> suggestBackendQuests() {
        // Simple static suggestions for MVP; will later be driven by LearningTopic content.
        return List.of(
                Map.of(
                        "title", "Understand HTTP basics",
                        "description", "Read about HTTP methods, status codes, and REST.",
                        "estimatedMinutes", 30,
                        "difficulty", 1,
                        "baseXp", 10
                ),
                Map.of(
                        "title", "Build a simple Spring Boot REST endpoint",
                        "description", "Create a /hello endpoint returning a JSON greeting.",
                        "estimatedMinutes", 45,
                        "difficulty", 2,
                        "baseXp", 15
                )
        );
    }
}

