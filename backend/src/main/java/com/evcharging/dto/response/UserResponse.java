package com.evcharging.dto.response;
import lombok.*; import java.time.LocalDateTime;
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class UserResponse {
    private Long id; private String firstName; private String lastName;
    private String email; private String phoneNumber; private String role;
    private LocalDateTime createdAt;
}
