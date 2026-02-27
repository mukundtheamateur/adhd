CREATE TABLE daily_plan_item (
    id               UUID PRIMARY KEY,
    user_id          UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    quest_id         UUID NOT NULL REFERENCES quest (id) ON DELETE CASCADE,
    plan_date        DATE NOT NULL,
    planned_start_at TIMESTAMPTZ,
    planned_end_at   TIMESTAMPTZ,
    status           VARCHAR(32) NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_daily_plan_item_user_date
    ON daily_plan_item (user_id, plan_date);

