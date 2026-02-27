package com.adhd.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ActivityEventRepository extends JpaRepository<ActivityEvent, UUID> {

    List<ActivityEvent> findByUserIdAndOccurredAtBetweenOrderByOccurredAtAsc(UUID userId, Instant from, Instant to);

    @Query(value = "SELECT * FROM activity_event WHERE user_id = :userId ORDER BY occurred_at DESC LIMIT 100", nativeQuery = true)
    List<ActivityEvent> findTop100ByUserIdOrderByOccurredAtDesc(@Param("userId") UUID userId);
}

