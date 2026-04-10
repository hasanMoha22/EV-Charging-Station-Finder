package com.evcharging.service;

import com.evcharging.dto.request.ReviewRequest;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.dto.response.ReviewResponse;
import com.evcharging.entity.Review;
import com.evcharging.entity.Station;
import com.evcharging.entity.User;
import com.evcharging.exception.BadRequestException;
import com.evcharging.exception.ConflictException;
import com.evcharging.exception.ResourceNotFoundException;
import com.evcharging.repository.BookingRepository;
import com.evcharging.repository.ReviewRepository;
import com.evcharging.repository.StationRepository;
import com.evcharging.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final StationRepository stationRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    @Transactional
    public ReviewResponse createReview(Long userId, ReviewRequest request) {
        if (reviewRepository.existsByUserIdAndStationId(userId, request.getStationId())) {
            throw new ConflictException("You have already reviewed this station");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        Station station = stationRepository.findById(request.getStationId())
                .orElseThrow(() -> new ResourceNotFoundException("Station", request.getStationId()));

        Review review = Review.builder()
                .user(user).station(station)
                .rating(request.getRating())
                .comment(request.getComment())
                .build();

        reviewRepository.save(review);
        updateStationRating(station);

        return toResponse(review);
    }

    @Transactional
    public ReviewResponse updateReview(Long reviewId, Long userId, ReviewRequest request) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));
        if (!review.getUser().getId().equals(userId)) {
            throw new BadRequestException("You can only edit your own reviews");
        }
        review.setRating(request.getRating());
        review.setComment(request.getComment());
        reviewRepository.save(review);
        updateStationRating(review.getStation());
        return toResponse(review);
    }

    @Transactional
    public void deleteReview(Long reviewId, Long userId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review", reviewId));
        if (!review.getUser().getId().equals(userId)) {
            throw new BadRequestException("You can only delete your own reviews");
        }
        reviewRepository.delete(review);
        updateStationRating(review.getStation());
    }

    public PageResponse<ReviewResponse> getStationReviews(Long stationId, int page, int size) {
        Page<Review> reviewPage = reviewRepository.findByStationIdOrderByCreatedAtDesc(
                stationId, PageRequest.of(page, size));
        List<ReviewResponse> content = reviewPage.getContent().stream()
                .map(this::toResponse).collect(Collectors.toList());
        return buildPage(content, reviewPage);
    }

    public PageResponse<ReviewResponse> getUserReviews(Long userId, int page, int size) {
        Page<Review> reviewPage = reviewRepository.findByUserIdOrderByCreatedAtDesc(
                userId, PageRequest.of(page, size));
        List<ReviewResponse> content = reviewPage.getContent().stream()
                .map(this::toResponse).collect(Collectors.toList());
        return buildPage(content, reviewPage);
    }

    private void updateStationRating(Station station) {
        Double avg = reviewRepository.calculateAverageRating(station.getId());
        long count = reviewRepository.countByStationId(station.getId());
        station.setAverageRating(avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0);
        station.setTotalReviews((int) count);
        stationRepository.save(station);
    }

    public ReviewResponse toResponse(Review r) {
        return ReviewResponse.builder()
                .id(r.getId())
                .userId(r.getUser().getId())
                .userName(r.getUser().getFullName())
                .stationId(r.getStation().getId())
                .stationName(r.getStation().getName())
                .rating(r.getRating())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private <T> PageResponse<T> buildPage(List<T> content, Page<?> page) {
        return PageResponse.<T>builder()
                .content(content).pageNumber(page.getNumber()).pageSize(page.getSize())
                .totalElements(page.getTotalElements()).totalPages(page.getTotalPages())
                .last(page.isLast()).build();
    }
}
