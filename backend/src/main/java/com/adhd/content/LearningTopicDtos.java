package com.adhd.content;

import java.util.List;
import java.util.UUID;

public class LearningTopicDtos {

    public record TopicResponse(
            UUID id,
            String slug,
            String title,
            String description,
            Integer difficulty,
            UUID parentId
    ) {
    }

    public record TopicNode(
            UUID id,
            String slug,
            String title,
            String description,
            Integer difficulty,
            List<TopicNode> children
    ) {
    }
}

