package com.adhd.session;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping("/start")
    public SessionDtos.SessionResponse start(
            Authentication authentication,
            @Valid @RequestBody SessionDtos.StartSessionRequest request
    ) {
        String email = authentication.getName();
        var session = sessionService.startSession(email, request);
        return new SessionDtos.SessionResponse(
                session.getId(),
                session.getQuest().getId(),
                session.getStartedAt(),
                session.getEndedAt(),
                session.getPlannedMinutes(),
                session.getActualMinutes(),
                session.getOutcome(),
                session.getAwardedXp()
        );
    }

    @PostMapping("/{sessionId}/complete")
    public SessionDtos.SessionResponse complete(
            Authentication authentication,
            @PathVariable("sessionId") UUID sessionId,
            @Valid @RequestBody SessionDtos.CompleteSessionRequest request
    ) {
        String email = authentication.getName();
        var session = sessionService.completeSession(email, sessionId, request);
        return new SessionDtos.SessionResponse(
            session.getId(),
            session.getQuest().getId(),
            session.getStartedAt(),
            session.getEndedAt(),
            session.getPlannedMinutes(),
            session.getActualMinutes(),
            session.getOutcome(),
            session.getAwardedXp()
        );
    }

    @GetMapping("/stats/me")
    public SessionDtos.StatsResponse stats(Authentication authentication) {
        String email = authentication.getName();
        return sessionService.getStats(email);
    }
}

