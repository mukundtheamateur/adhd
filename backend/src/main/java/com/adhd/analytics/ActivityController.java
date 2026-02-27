package com.adhd.analytics;

import com.adhd.user.AppUser;
import com.adhd.user.AppUserRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
public class ActivityController {

    private final ActivityEventRepository repository;
    private final AppUserRepository userRepository;

    public ActivityController(ActivityEventRepository repository, AppUserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @PostMapping("/activity")
    public ResponseEntity<Void> recordActivity(
            Authentication authentication,
            @Valid @RequestBody ActivityDtos.ActivityBatchRequest request
    ) {
        String email = authentication.getName();
        AppUser user = userRepository.findByEmail(email).orElseThrow();

        for (ActivityDtos.ActivitySample sample : request.getSamples()) {
            ActivityEvent event = new ActivityEvent();
            event.setUser(user);
            event.setOccurredAt(sample.getOccurredAt() != null ? sample.getOccurredAt() : Instant.now());
            event.setAppName(sample.getAppName());
            event.setWindowTitle(sample.getWindowTitle());
            event.setEventType(ActivityEventType.valueOf(sample.getEventType()));
            if (sample.getSessionId() != null) {
                event.setSessionId(java.util.UUID.fromString(sample.getSessionId()));
            }
            repository.save(event);
        }

        return ResponseEntity.accepted().build();
    }

    @GetMapping("/activity")
    public ResponseEntity<List<ActivityDtos.ActivityEventResponse>> getMyActivity(Authentication authentication) {
        String email = authentication.getName();
        AppUser user = userRepository.findByEmail(email).orElseThrow();
        List<ActivityEvent> events = repository.findTop100ByUserIdOrderByOccurredAtDesc(user.getId());
        List<ActivityDtos.ActivityEventResponse> list = events.stream().map(e -> {
            ActivityDtos.ActivityEventResponse r = new ActivityDtos.ActivityEventResponse();
            r.setId(e.getId().toString());
            r.setOccurredAt(e.getOccurredAt());
            r.setAppName(e.getAppName());
            r.setWindowTitle(e.getWindowTitle());
            r.setEventType(e.getEventType().name());
            return r;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }
}

