package com.adhd.auth;

public class AuthResponse {

    private String token;
    private UserSummary user;

    public AuthResponse(String token, UserSummary user) {
        this.token = token;
        this.user = user;
    }

    public String getToken() {
        return token;
    }

    public UserSummary getUser() {
        return user;
    }

    public static class UserSummary {
        private String id;
        private String email;
        private String name;

        public UserSummary(String id, String email, String name) {
            this.id = id;
            this.email = email;
            this.name = name;
        }

        public String getId() {
            return id;
        }

        public String getEmail() {
            return email;
        }

        public String getName() {
            return name;
        }
    }
}

