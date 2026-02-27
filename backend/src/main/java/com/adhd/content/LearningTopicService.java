package com.adhd.content;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class LearningTopicService {

    private final LearningTopicRepository repository;

    public LearningTopicService(LearningTopicRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<LearningTopicDtos.TopicResponse> listAllFlat() {
        return repository.findAll().stream()
                .map(t -> new LearningTopicDtos.TopicResponse(
                        t.getId(),
                        t.getSlug(),
                        t.getTitle(),
                        t.getDescription(),
                        t.getDifficulty(),
                        t.getParent() != null ? t.getParent().getId() : null
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LearningTopicDtos.TopicNode> tree() {
        List<LearningTopic> all = repository.findAll();
        Map<UUID, LearningTopicDtos.TopicNode> nodeById = all.stream()
                .collect(Collectors.toMap(
                        LearningTopic::getId,
                        t -> new LearningTopicDtos.TopicNode(
                                t.getId(),
                                t.getSlug(),
                                t.getTitle(),
                                t.getDescription(),
                                t.getDifficulty(),
                                new ArrayList<>()
                        )
                ));

        List<LearningTopicDtos.TopicNode> roots = new ArrayList<>();
        for (LearningTopic t : all) {
            LearningTopicDtos.TopicNode node = nodeById.get(t.getId());
            if (t.getParent() == null) {
                roots.add(node);
            } else {
                LearningTopicDtos.TopicNode parentNode = nodeById.get(t.getParent().getId());
                if (parentNode != null) {
                    parentNode.children().add(node);
                } else {
                    roots.add(node);
                }
            }
        }

        return roots;
    }
}

