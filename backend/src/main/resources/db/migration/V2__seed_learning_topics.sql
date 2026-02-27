INSERT INTO learning_topic (id, slug, title, description, parent_topic_id, difficulty)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'java-backend-overview', 'Java Backend Overview',
     'Big-picture view of Java backend development and typical architectures.', NULL, 1),
    ('22222222-2222-2222-2222-222222222222', 'http-basics', 'HTTP Basics',
     'Requests, responses, methods, status codes, and REST principles.', '11111111-1111-1111-1111-111111111111', 1),
    ('33333333-3333-3333-3333-333333333333', 'spring-boot-intro', 'Spring Boot Intro',
     'Create a simple Spring Boot application and understand auto-configuration.', '11111111-1111-1111-1111-111111111111', 1),
    ('44444444-4444-4444-4444-444444444444', 'rest-controllers', 'REST Controllers',
     'Design and implement RESTful controllers in Spring Boot.', '33333333-3333-3333-3333-333333333333', 2),
    ('55555555-5555-5555-5555-555555555555', 'services-and-business-logic', 'Services & Business Logic',
     'Service layer patterns, validation, and transaction boundaries.', '33333333-3333-3333-3333-333333333333', 2),
    ('66666666-6666-6666-6666-666666666666', 'jpa-and-repositories', 'JPA & Repositories',
     'Entity modeling, repositories, and querying with Spring Data JPA.', '33333333-3333-3333-3333-333333333333', 2),
    ('77777777-7777-7777-7777-777777777777', 'security-and-jwt', 'Security & JWT',
     'Fundamentals of securing APIs with Spring Security and JWT.', '33333333-3333-3333-3333-333333333333', 3),
    ('88888888-8888-8888-8888-888888888888', 'testing-apis', 'Testing APIs',
     'Unit and integration testing strategies for Spring Boot REST APIs.', '33333333-3333-3333-3333-333333333333', 2);

