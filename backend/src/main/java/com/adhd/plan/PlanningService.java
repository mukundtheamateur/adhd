package com.adhd.plan;

import com.adhd.quest.Quest;
import com.adhd.quest.QuestRepository;
import com.adhd.quest.QuestStatus;
import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class PlanningService {

    private final DailyPlanItemRepository dailyPlanItemRepository;
    private final AppUserRepository userRepository;
    private final QuestRepository questRepository;

    public PlanningService(
            DailyPlanItemRepository dailyPlanItemRepository,
            AppUserRepository userRepository,
            QuestRepository questRepository
    ) {
        this.dailyPlanItemRepository = dailyPlanItemRepository;
        this.userRepository = userRepository;
        this.questRepository = questRepository;
    }

    @Transactional
    public List<DailyPlanItem> getOrGenerateTodayPlan(String email) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        ZoneId zoneId = resolveZone(user.getTimeZone());
        LocalDate today = LocalDate.now(zoneId);

        List<DailyPlanItem> existing = dailyPlanItemRepository
                .findByUserIdAndPlanDateOrderByPlannedStartAtAsc(user.getId(), today);
        if (!existing.isEmpty()) {
            return existing;
        }

        // Pick up to 3 pending quests, preferring ones with deadlines or older ones
        List<Quest> pending = questRepository.findByUserId(user.getId()).stream()
                .filter(q -> q.getStatus() == QuestStatus.PENDING || q.getStatus() == QuestStatus.IN_PROGRESS)
                .sorted(Comparator
                        .comparing((Quest q) -> q.getDeadlineAt() != null ? q.getDeadlineAt().toInstant() : null,
                                Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Quest::getCreatedAt))
                .limit(3)
                .toList();

        if (pending.isEmpty()) {
            return List.of();
        }

        LocalTime[] defaultSlots = new LocalTime[] {
                LocalTime.of(10, 0),
                LocalTime.of(14, 0),
                LocalTime.of(20, 0)
        };

        int index = 0;
        for (Quest quest : pending) {
            DailyPlanItem item = new DailyPlanItem();
            item.setUser(user);
            item.setQuest(quest);
            item.setPlanDate(today);
            LocalTime slot = defaultSlots[Math.min(index, defaultSlots.length - 1)];
            OffsetDateTime start = OffsetDateTime.of(today, slot, zoneId.getRules().getOffset(Instant.now()));
            item.setPlannedStartAt(start);
            item.setPlannedEndAt(start.plusMinutes(quest.getEstimatedMinutes() != null ? quest.getEstimatedMinutes() : 30));
            item.setStatus(PlanStatus.PLANNED);
            dailyPlanItemRepository.save(item);
            index++;
        }

        return dailyPlanItemRepository
                .findByUserIdAndPlanDateOrderByPlannedStartAtAsc(user.getId(), today);
    }

    @Transactional
    public DailyPlanItem updateStatus(String email, UUID itemId, PlanStatus status) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        DailyPlanItem item = dailyPlanItemRepository.findById(itemId).orElseThrow();
        if (!item.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Plan item does not belong to current user");
        }
        item.setStatus(status);
        item.setUpdatedAt(Instant.now());
        return dailyPlanItemRepository.save(item);
    }

    @Transactional(readOnly = true)
    public List<DailyPlanItem> upcoming(String email, int daysAhead) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        ZoneId zoneId = resolveZone(user.getTimeZone());
        LocalDate today = LocalDate.now(zoneId);
        LocalDate end = today.plusDays(daysAhead);
        // repository returns items >= today; we'll filter client-side for end
        return dailyPlanItemRepository.findByUserIdAndPlanDateGreaterThanEqualOrderByPlannedStartAtAsc(
                        user.getId(), today)
                .stream()
                .filter(item -> !item.getPlanDate().isAfter(end))
                .toList();
    }

    private ZoneId resolveZone(String timeZone) {
        try {
            if (timeZone != null && !timeZone.isBlank()) {
                return ZoneId.of(timeZone);
            }
        } catch (Exception ignored) {
        }
        return ZoneId.of("UTC");
    }
}

