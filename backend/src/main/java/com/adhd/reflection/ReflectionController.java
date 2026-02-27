package com.adhd.reflection;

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
@RequestMapping("/api/reflections")
public class ReflectionController {

    private final ReflectionService reflectionService;

    public ReflectionController(ReflectionService reflectionService) {
        this.reflectionService = reflectionService;
    }

    @PostMapping("/sessions/{sessionId}")
    public ReflectionDtos.ReflectionResponse create(
            Authentication authentication,
            @PathVariable("sessionId") UUID sessionId,
            @Valid @RequestBody ReflectionDtos.CreateReflectionRequest request
    ) {
        String email = authentication.getName();
        var entry = reflectionService.createReflection(email, sessionId, request);
        return new ReflectionDtos.ReflectionResponse(
                entry.getId(),
                entry.getSession().getId(),
                entry.getMoodScore(),
                entry.getFocusScore(),
                entry.getNotes(),
                entry.getCreatedAt()
        );
    }

    @GetMapping("/stats/me")
    public ReflectionDtos.ReflectionStatsResponse stats(Authentication authentication) {
        String email = authentication.getName();
        return reflectionService.getStats(email);
    }
}

