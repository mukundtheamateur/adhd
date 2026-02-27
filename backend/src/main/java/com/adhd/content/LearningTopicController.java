package com.adhd.content;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/content/topics")
public class LearningTopicController {

    private final LearningTopicService service;

    public LearningTopicController(LearningTopicService service) {
        this.service = service;
    }

    @GetMapping
    public List<LearningTopicDtos.TopicResponse> listFlat() {
        return service.listAllFlat();
    }

    @GetMapping("/tree")
    public List<LearningTopicDtos.TopicNode> tree() {
        return service.tree();
    }
}

