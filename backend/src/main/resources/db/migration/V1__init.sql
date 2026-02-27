CREATE TABLE app_user (
    id                      UUID PRIMARY KEY,
    email                   VARCHAR(255) NOT NULL UNIQUE,
    password_hash           VARCHAR(255) NOT NULL,
    name                    VARCHAR(255),
    time_zone               VARCHAR(64),
    preferred_focus_minutes INT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE goal (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    title       VARCHAR(255) NOT NULL,
    description TEXT,
    category    VARCHAR(32) NOT NULL,
    status      VARCHAR(32) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE quest (
    id               UUID PRIMARY KEY,
    goal_id          UUID NOT NULL REFERENCES goal (id) ON DELETE CASCADE,
    user_id          UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    title            VARCHAR(255) NOT NULL,
    description      TEXT,
    estimated_minutes INT,
    difficulty       INT,
    deadline_at      TIMESTAMPTZ,
    status           VARCHAR(32) NOT NULL,
    base_xp          INT NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE session (
    id             UUID PRIMARY KEY,
    user_id        UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    quest_id       UUID NOT NULL REFERENCES quest (id) ON DELETE CASCADE,
    started_at     TIMESTAMPTZ NOT NULL,
    ended_at       TIMESTAMPTZ,
    planned_minutes INT,
    actual_minutes  INT,
    outcome        VARCHAR(32) NOT NULL,
    awarded_xp     INT NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reflection (
    id           UUID PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    session_id   UUID NOT NULL REFERENCES session (id) ON DELETE CASCADE,
    mood_score   INT,
    focus_score  INT,
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE learning_topic (
    id             UUID PRIMARY KEY,
    slug           VARCHAR(255) NOT NULL UNIQUE,
    title          VARCHAR(255) NOT NULL,
    description    TEXT,
    parent_topic_id UUID REFERENCES learning_topic (id) ON DELETE SET NULL,
    difficulty     INT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

