package com.adhd.user;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/me")
public class UserProfileController {

    private final AppUserRepository userRepository;

    public UserProfileController(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public Map<String, Object> getProfile(Authentication authentication) {
        String email = authentication.getName();
        AppUser user = userRepository.findByEmail(email).orElseThrow();

        return Map.of(
                "id", user.getId().toString(),
                "email", user.getEmail(),
                "name", user.getName(),
                "timeZone", user.getTimeZone(),
                "preferredFocusMinutes", user.getPreferredFocusMinutes()
        );
    }

    @PutMapping
    public Map<String, Object> updateProfile(
            Authentication authentication,
            @RequestBody Map<String, Object> payload
    ) {
        String email = authentication.getName();
        AppUser user = userRepository.findByEmail(email).orElseThrow();

        if (payload.containsKey("name")) {
            user.setName((String) payload.get("name"));
        }
        if (payload.containsKey("timeZone")) {
            user.setTimeZone((String) payload.get("timeZone"));
        }
        if (payload.containsKey("preferredFocusMinutes")) {
            Object value = payload.get("preferredFocusMinutes");
            if (value instanceof Number number) {
                user.setPreferredFocusMinutes(number.intValue());
            }
        }

        userRepository.save(user);

        return Map.of(
                "id", user.getId().toString(),
                "email", user.getEmail(),
                "name", user.getName(),
                "timeZone", user.getTimeZone(),
                "preferredFocusMinutes", user.getPreferredFocusMinutes()
        );
    }
}

