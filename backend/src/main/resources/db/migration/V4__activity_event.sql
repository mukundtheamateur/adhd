CREATE TABLE activity_event (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    occurred_at TIMESTAMPTZ NOT NULL,
    app_name    VARCHAR(255),
    window_title TEXT,
    event_type  VARCHAR(32) NOT NULL,
    session_id  UUID,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_event_user_time
    ON activity_event (user_id, occurred_at);

