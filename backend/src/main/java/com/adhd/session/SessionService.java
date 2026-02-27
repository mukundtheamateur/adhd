package com.adhd.session;

import com.adhd.quest.Quest;
import com.adhd.quest.QuestRepository;
import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@Service
public class SessionService {

    private final FocusSessionRepository sessionRepository;
    private final QuestRepository questRepository;
    private final AppUserRepository userRepository;

    public SessionService(
            FocusSessionRepository sessionRepository,
            QuestRepository questRepository,
            AppUserRepository userRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.questRepository = questRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public FocusSession startSession(String email, SessionDtos.StartSessionRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Quest quest = questRepository.findById(request.getQuestId()).orElseThrow();
        if (!quest.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Quest does not belong to current user");
        }

        FocusSession session = new FocusSession();
        session.setUser(user);
        session.setQuest(quest);
        session.setStartedAt(Instant.now());
        session.setPlannedMinutes(request.getPlannedMinutes());
        session.setOutcome(SessionOutcome.PARTIAL); // default, will be updated on completion
        session.setAwardedXp(0);

        return sessionRepository.save(session);
    }

    @Transactional
    public FocusSession completeSession(String email, UUID sessionId, SessionDtos.CompleteSessionRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        FocusSession session = sessionRepository.findById(sessionId).orElseThrow();
        if (!session.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Session does not belong to current user");
        }

        session.setEndedAt(Instant.now());
        session.setOutcome(request.getOutcome());
        session.setActualMinutes(request.getActualMinutes());

        Quest quest = session.getQuest();
        int awardedXp = calculateXp(quest, session);
        session.setAwardedXp(awardedXp);

        return sessionRepository.save(session);
    }

    private int calculateXp(Quest quest, FocusSession session) {
        int baseXp = quest.getBaseXp() != null ? quest.getBaseXp() : 10;
        double multiplier;
        switch (session.getOutcome()) {
            case COMPLETED -> multiplier = 1.2;
            case PARTIAL -> multiplier = 0.6;
            case INTERRUPTED -> multiplier = 0.3;
            default -> multiplier = 0.5;
        }
        return (int) Math.round(baseXp * multiplier);
    }

    @Transactional(readOnly = true)
    public SessionDtos.StatsResponse getStats(String email) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Instant now = Instant.now();

        // Last 7 days (current week activity)
        Instant sevenDaysAgo = now.minusSeconds(7 * 24 * 60 * 60L);
        List<FocusSession> lastWeekSessions = sessionRepository.findForUserSince(user.getId(), sevenDaysAgo);

        long activeDaysThisWeek = lastWeekSessions.stream()
                .map(s -> LocalDate.ofInstant(s.getStartedAt(), ZoneOffset.UTC))
                .distinct()
                .count();

        // Last 30 days for XP and comebacks
        Instant thirtyDaysAgo = now.minusSeconds(30 * 24 * 60 * 60L);
        List<FocusSession> last30 = sessionRepository.findForUserSince(user.getId(), thirtyDaysAgo);

        int totalXpLast30 = last30.stream()
                .mapToInt(FocusSession::getAwardedXp)
                .sum();

        LocalDate lastActiveDate = last30.stream()
                .map(s -> LocalDate.ofInstant(s.getStartedAt(), ZoneOffset.UTC))
                .max(LocalDate::compareTo)
                .orElse(null);

        int comebackCount = 0;
        LocalDate prev = null;
        for (LocalDate date : last30.stream()
                .map(s -> LocalDate.ofInstant(s.getStartedAt(), ZoneOffset.UTC))
                .distinct()
                .sorted()
                .toList()) {
            if (prev != null && date.minusDays(3).isAfter(prev)) {
                comebackCount++;
            }
            prev = date;
        }

        return new SessionDtos.StatsResponse(
                (int) activeDaysThisWeek,
                lastActiveDate,
                totalXpLast30,
                comebackCount
        );
    }
}

