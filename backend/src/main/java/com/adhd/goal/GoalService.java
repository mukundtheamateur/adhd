package com.adhd.goal;

import com.adhd.content.LearningTopic;
import com.adhd.content.LearningTopicRepository;
import com.adhd.quest.Quest;
import com.adhd.quest.QuestRepository;
import com.adhd.quest.QuestStatus;
import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final AppUserRepository userRepository;
    private final LearningTopicRepository learningTopicRepository;
    private final QuestRepository questRepository;

    public GoalService(
            GoalRepository goalRepository,
            AppUserRepository userRepository,
            LearningTopicRepository learningTopicRepository,
            QuestRepository questRepository
    ) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
        this.learningTopicRepository = learningTopicRepository;
        this.questRepository = questRepository;
    }

    @Transactional(readOnly = true)
    public List<Goal> listGoalsForUser(String email) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        List<Goal> goals = goalRepository.findByUserId(user.getId());
        if (goals.isEmpty()) {
            seedDefaultBackendGoal(user);
            goals = goalRepository.findByUserId(user.getId());
        }
        return goals;
    }

    @Transactional
    public Goal createGoal(String email, GoalDtos.CreateGoalRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Goal goal = new Goal();
        goal.setUser(user);
        goal.setTitle(request.getTitle());
        goal.setDescription(request.getDescription());
        goal.setCategory(request.getCategory());
        goal.setStatus(GoalStatus.ACTIVE);
        return goalRepository.save(goal);
    }

    @Transactional
    public Goal updateGoalStatus(String email, UUID goalId, GoalDtos.UpdateGoalStatusRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Goal goal = goalRepository.findById(goalId).orElseThrow();
        if (!goal.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Goal does not belong to current user");
        }
        goal.setStatus(request.getStatus());
        return goalRepository.save(goal);
    }

    @Transactional
    protected void seedDefaultBackendGoal(AppUser user) {
        Goal goal = new Goal();
        goal.setUser(user);
        goal.setTitle("Get started with backend journey");
        goal.setDescription("A gentle starting path through HTTP, Spring Boot, and your first REST API.");
        goal.setCategory(GoalCategory.BACKEND);
        goal.setStatus(GoalStatus.ACTIVE);
        goal = goalRepository.save(goal);

        createQuest(user, goal,
                "Understand HTTP basics",
                "Read about HTTP methods, status codes, and REST using any resource you like.",
                25,
                1,
                10);

        createQuest(user, goal,
                "Spin up a Spring Boot project",
                "Create a minimal Spring Boot app that starts successfully.",
                30,
                1,
                15);

        createQuest(user, goal,
                "Build a /hello REST endpoint",
                "Expose a simple JSON endpoint in Spring Boot returning a greeting.",
                35,
                2,
                20);
    }

    private void createQuest(
            AppUser user,
            Goal goal,
            String title,
            String description,
            Integer estimatedMinutes,
            Integer difficulty,
            Integer baseXp
    ) {
        Quest quest = new Quest();
        quest.setUser(user);
        quest.setGoal(goal);
        quest.setTitle(title);
        quest.setDescription(description);
        quest.setEstimatedMinutes(estimatedMinutes);
        quest.setDifficulty(difficulty);
        quest.setBaseXp(baseXp);
        quest.setStatus(QuestStatus.PENDING);
        quest.setUpdatedAt(Instant.now());
        questRepository.save(quest);
    }
}

