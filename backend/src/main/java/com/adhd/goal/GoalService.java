package com.adhd.goal;

import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class GoalService {

    private final GoalRepository goalRepository;
    private final AppUserRepository userRepository;

    public GoalService(GoalRepository goalRepository, AppUserRepository userRepository) {
        this.goalRepository = goalRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<Goal> listGoalsForUser(String email) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        return goalRepository.findByUserId(user.getId());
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
}

