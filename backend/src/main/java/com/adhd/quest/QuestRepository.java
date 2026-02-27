package com.adhd.quest;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface QuestRepository extends JpaRepository<Quest, UUID> {

    List<Quest> findByUserId(UUID userId);

    List<Quest> findByUserIdAndGoalId(UUID userId, UUID goalId);
}

