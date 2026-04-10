package com.evcharging.dto.response;
import lombok.*; import java.time.LocalDateTime;
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class ReviewResponse {
    private Long id; private Long userId; private String userName;
    private Long stationId; private String stationName;
    private int rating; private String comment; private LocalDateTime createdAt;
}
