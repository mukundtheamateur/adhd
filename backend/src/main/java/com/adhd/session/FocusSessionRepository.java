package com.adhd.session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface FocusSessionRepository extends JpaRepository<FocusSession, UUID> {

    List<FocusSession> findByUserIdOrderByStartedAtAsc(UUID userId);

    @Query("select s from FocusSession s where s.user.id = :userId and s.startedAt >= :since order by s.startedAt asc")
    List<FocusSession> findForUserSince(@Param("userId") UUID userId, @Param("since") Instant since);
}

