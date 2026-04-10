package com.evcharging.service;

import com.evcharging.entity.Booking;
import com.evcharging.entity.Station;
import com.evcharging.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm");

    @Async
    public void sendWelcomeEmail(User user) {
        String subject = "Welcome to EV Charging Finder!";
        String body = buildWelcomeHtml(user);
        sendEmail(user.getEmail(), subject, body);
    }

    @Async
    public void sendBookingConfirmation(User user, Booking booking, Station station) {
        String subject = "Booking Confirmed - " + booking.getConfirmationCode();
        String body = buildBookingConfirmationHtml(user, booking, station);
        sendEmail(user.getEmail(), subject, body);
    }

    @Async
    public void sendBookingCancellation(User user, Booking booking, Station station) {
        String subject = "Booking Cancelled - " + booking.getConfirmationCode();
        String body = buildCancellationHtml(user, booking, station);
        sendEmail(user.getEmail(), subject, body);
    }

    private void sendEmail(String to, String subject, String htmlBody) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            mailSender.send(message);
            log.info("Email sent to {}: {}", to, subject);
        } catch (Exception e) {
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        }
    }

    private String buildWelcomeHtml(User user) {
        return """
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
              <div style="background:#10b981;padding:30px;text-align:center">
                <h1 style="color:white;margin:0">⚡ EV Charging Finder</h1>
              </div>
              <div style="padding:30px">
                <h2>Welcome, %s!</h2>
                <p>Thank you for joining EV Charging Finder. You can now:</p>
                <ul>
                  <li>Find charging stations near you</li>
                  <li>Book slots in advance</li>
                  <li>Track real-time availability</li>
                </ul>
                <a href="%s" style="background:#10b981;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block">
                  Start Exploring
                </a>
              </div>
            </div>
            """.formatted(user.getFirstName(), frontendUrl);
    }

    private String buildBookingConfirmationHtml(User user, Booking booking, Station station) {
        return """
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
              <div style="background:#10b981;padding:30px;text-align:center">
                <h1 style="color:white;margin:0">⚡ Booking Confirmed!</h1>
              </div>
              <div style="padding:30px">
                <h2>Hi %s,</h2>
                <p>Your charging slot has been booked successfully.</p>
                <div style="background:#f3f4f6;padding:20px;border-radius:8px;margin:20px 0">
                  <h3 style="margin-top:0">Booking Details</h3>
                  <p><strong>Confirmation Code:</strong> %s</p>
                  <p><strong>Station:</strong> %s</p>
                  <p><strong>Address:</strong> %s</p>
                  <p><strong>Start:</strong> %s</p>
                  <p><strong>End:</strong> %s</p>
                  <p><strong>Charger Type:</strong> %s</p>
                  %s
                </div>
                <a href="%s/bookings/%s" style="background:#10b981;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block">
                  View Booking
                </a>
              </div>
            </div>
            """.formatted(
                user.getFirstName(),
                booking.getConfirmationCode(),
                station.getName(),
                station.getAddress(),
                booking.getStartTime().format(FMT),
                booking.getEndTime().format(FMT),
                booking.getChargerType(),
                booking.getEstimatedCost() != null
                    ? "<p><strong>Estimated Cost:</strong> $" + booking.getEstimatedCost() + "</p>" : "",
                frontendUrl, booking.getId()
        );
    }

    private String buildCancellationHtml(User user, Booking booking, Station station) {
        return """
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto">
              <div style="background:#ef4444;padding:30px;text-align:center">
                <h1 style="color:white;margin:0">Booking Cancelled</h1>
              </div>
              <div style="padding:30px">
                <h2>Hi %s,</h2>
                <p>Your booking <strong>%s</strong> at <strong>%s</strong> has been cancelled.</p>
                <a href="%s/stations" style="background:#10b981;color:white;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block">
                  Book Another Slot
                </a>
              </div>
            </div>
            """.formatted(user.getFirstName(), booking.getConfirmationCode(), station.getName(), frontendUrl);
    }
}
