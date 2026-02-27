package com.adhd.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LearningTopicRepository extends JpaRepository<LearningTopic, UUID> {

    List<LearningTopic> findByParentIsNullOrderByDifficultyAscTitleAsc();

    List<LearningTopic> findByParentIdOrderByDifficultyAscTitleAsc(UUID parentId);
}

