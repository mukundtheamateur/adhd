package com.adhd.plan;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface DailyPlanItemRepository extends JpaRepository<DailyPlanItem, UUID> {

    List<DailyPlanItem> findByUserIdAndPlanDateOrderByPlannedStartAtAsc(UUID userId, LocalDate planDate);

    List<DailyPlanItem> findByUserIdAndPlanDateGreaterThanEqualOrderByPlannedStartAtAsc(UUID userId, LocalDate planDate);
}

