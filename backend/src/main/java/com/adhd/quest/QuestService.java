package com.adhd.quest;

import com.adhd.goal.Goal;
import com.adhd.goal.GoalRepository;
import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class QuestService {

    private final QuestRepository questRepository;
    private final GoalRepository goalRepository;
    private final AppUserRepository userRepository;

    public QuestService(
            QuestRepository questRepository,
            GoalRepository goalRepository,
            AppUserRepository userRepository
    ) {
        this.questRepository = questRepository;
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Quest> listQuestsForUser(String email, UUID goalId) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        if (goalId != null) {
            return questRepository.findByUserIdAndGoalId(user.getId(), goalId);
        }
        return questRepository.findByUserId(user.getId());
    }

    @Transactional
    public Quest createQuest(String email, QuestDtos.CreateQuestRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Goal goal = goalRepository.findById(request.getGoalId()).orElseThrow();
        if (!goal.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Goal does not belong to current user");
        }

        Quest quest = new Quest();
        quest.setUser(user);
        quest.setGoal(goal);
        quest.setTitle(request.getTitle());
        quest.setDescription(request.getDescription());
        quest.setEstimatedMinutes(request.getEstimatedMinutes());
        quest.setDifficulty(request.getDifficulty());
        quest.setDeadlineAt(request.getDeadlineAt());
        quest.setBaseXp(request.getBaseXp() != null ? request.getBaseXp() : 10);
        quest.setStatus(QuestStatus.PENDING);

        return questRepository.save(quest);
    }

    @Transactional
    public Quest updateStatus(String email, UUID questId, QuestDtos.UpdateQuestStatusRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Quest quest = questRepository.findById(questId).orElseThrow();
        if (!quest.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Quest does not belong to current user");
        }
        quest.setStatus(request.getStatus());
        return questRepository.save(quest);
    }
}

