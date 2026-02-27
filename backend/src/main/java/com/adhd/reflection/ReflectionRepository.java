package com.adhd.reflection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ReflectionRepository extends JpaRepository<ReflectionEntry, UUID> {

    @Query("select r from ReflectionEntry r where r.user.id = :userId and r.createdAt >= :since order by r.createdAt asc")
    List<ReflectionEntry> findForUserSince(@Param("userId") UUID userId, @Param("since") Instant since);
}

