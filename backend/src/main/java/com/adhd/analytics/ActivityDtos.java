package com.adhd.analytics;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public class ActivityDtos {

    public static class ActivitySample {
        @NotNull
        private Instant occurredAt;

        private String appName;

        private String windowTitle;

        @NotBlank
        private String eventType;

        private String sessionId;

        public Instant getOccurredAt() {
            return occurredAt;
        }

        public void setOccurredAt(Instant occurredAt) {
            this.occurredAt = occurredAt;
        }

        public String getAppName() {
            return appName;
        }

        public void setAppName(String appName) {
            this.appName = appName;
        }

        public String getWindowTitle() {
            return windowTitle;
        }

        public void setWindowTitle(String windowTitle) {
            this.windowTitle = windowTitle;
        }

        public String getEventType() {
            return eventType;
        }

        public void setEventType(String eventType) {
            this.eventType = eventType;
        }

        public String getSessionId() {
            return sessionId;
        }

        public void setSessionId(String sessionId) {
            this.sessionId = sessionId;
        }
    }

    public static class ActivityBatchRequest {

        @NotNull
        private List<ActivitySample> samples;

        public List<ActivitySample> getSamples() {
            return samples;
        }

        public void setSamples(List<ActivitySample> samples) {
            this.samples = samples;
        }
    }

    /** Single activity event for GET response */
    public static class ActivityEventResponse {
        private String id;
        private Instant occurredAt;
        private String appName;
        private String windowTitle;
        private String eventType;

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public Instant getOccurredAt() { return occurredAt; }
        public void setOccurredAt(Instant occurredAt) { this.occurredAt = occurredAt; }
        public String getAppName() { return appName; }
        public void setAppName(String appName) { this.appName = appName; }
        public String getWindowTitle() { return windowTitle; }
        public void setWindowTitle(String windowTitle) { this.windowTitle = windowTitle; }
        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }
    }
}

