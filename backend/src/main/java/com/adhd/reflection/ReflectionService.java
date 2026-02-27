package com.adhd.reflection;

import com.adhd.session.FocusSession;
import com.adhd.session.FocusSessionRepository;
import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ReflectionService {

    private final ReflectionRepository reflectionRepository;
    private final FocusSessionRepository sessionRepository;
    private final AppUserRepository userRepository;

    public ReflectionService(
            ReflectionRepository reflectionRepository,
            FocusSessionRepository sessionRepository,
            AppUserRepository userRepository
    ) {
        this.reflectionRepository = reflectionRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ReflectionEntry createReflection(String email, UUID sessionId, ReflectionDtos.CreateReflectionRequest request) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        FocusSession session = sessionRepository.findById(sessionId).orElseThrow();
        if (!session.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("Session does not belong to current user");
        }

        ReflectionEntry entry = new ReflectionEntry();
        entry.setUser(user);
        entry.setSession(session);
        entry.setMoodScore(request.getMoodScore());
        entry.setFocusScore(request.getFocusScore());
        entry.setNotes(request.getNotes());

        return reflectionRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public ReflectionDtos.ReflectionStatsResponse getStats(String email) {
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        Instant thirtyDaysAgo = Instant.now().minusSeconds(30 * 24 * 60 * 60L);
        List<ReflectionEntry> list = reflectionRepository.findForUserSince(user.getId(), thirtyDaysAgo);

        int count = list.size();
        if (count == 0) {
            return new ReflectionDtos.ReflectionStatsResponse(null, null, 0);
        }

        double moodSum = 0;
        double focusSum = 0;
        int moodCount = 0;
        int focusCount = 0;

        for (ReflectionEntry r : list) {
            if (r.getMoodScore() != null) {
                moodSum += r.getMoodScore();
                moodCount++;
            }
            if (r.getFocusScore() != null) {
                focusSum += r.getFocusScore();
                focusCount++;
            }
        }

        Double avgMood = moodCount > 0 ? moodSum / moodCount : null;
        Double avgFocus = focusCount > 0 ? focusSum / focusCount : null;

        return new ReflectionDtos.ReflectionStatsResponse(avgMood, avgFocus, count);
    }
}

