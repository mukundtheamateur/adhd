package com.adhd.plan;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

@RestController
@RequestMapping("/api/calendar")
public class CalendarController {

    private final PlanningService planningService;

    public CalendarController(PlanningService planningService) {
        this.planningService = planningService;
    }

    @GetMapping("/ics")
    public ResponseEntity<String> ics(Authentication authentication) {
        String email = authentication.getName();
        var items = planningService.upcoming(email, 7);
        StringBuilder sb = new StringBuilder();
        sb.append("BEGIN:VCALENDAR\r\n");
        sb.append("VERSION:2.0\r\n");
        sb.append("PRODID:-//adhd-focus-companion//EN\r\n");

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'", Locale.ROOT);

        for (var item : items) {
            if (item.getPlannedStartAt() == null || item.getStatus() != PlanStatus.PLANNED) {
                continue;
            }
            var start = item.getPlannedStartAt().toInstant();
            var end = (item.getPlannedEndAt() != null ? item.getPlannedEndAt().toInstant() : item.getPlannedStartAt().plusMinutes(30).toInstant());
            sb.append("BEGIN:VEVENT\r\n");
            sb.append("UID:").append(item.getId()).append("@adhd\r\n");
            sb.append("DTSTAMP:").append(fmt.format(start)).append("\r\n");
            sb.append("DTSTART:").append(fmt.format(start)).append("\r\n");
            sb.append("DTEND:").append(fmt.format(end)).append("\r\n");
            sb.append("SUMMARY:").append(escapeText(item.getQuest().getTitle())).append("\r\n");
            sb.append("DESCRIPTION:Goal: ").append(escapeText(item.getQuest().getGoal().getTitle())).append("\r\n");
            sb.append("END:VEVENT\r\n");
        }

        sb.append("END:VCALENDAR\r\n");

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, "text/calendar; charset=utf-8")
                .body(sb.toString());
    }

    private String escapeText(String input) {
        return input
                .replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\n", "\\n");
    }
}

