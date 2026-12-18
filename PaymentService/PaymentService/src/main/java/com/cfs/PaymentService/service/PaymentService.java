
package com.cfs.PaymentService.service;

import com.cfs.PaymentService.dto.CreateOrderRequest;
import com.cfs.PaymentService.dto.CreateOrderResponse;
import com.cfs.PaymentService.dto.PaymentVerificationRequest;
import com.cfs.PaymentService.model.Course;
import com.cfs.PaymentService.model.EnrollmentNotification;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Service
public class PaymentService {

    private final RazorpayClient razorpayClient;
    private final CourseCatalogService courseCatalogService;
    private final KafkaTemplate<String, EnrollmentNotification> kafkaTemplate;
    private final String key;
    private final String secret;
    private final String kafkaTopic;

    public PaymentService(
            RazorpayClient razorpayClient,
            CourseCatalogService courseCatalogService,
            KafkaTemplate<String, EnrollmentNotification> kafkaTemplate,
            @Value("${app.razorpay.api.key-id}") String key,
            @Value("${app.razorpay.api.key-secret}") String secret,
            @Value("${app.kafka.topic}") String kafkaTopic
    ) {
        this.razorpayClient = razorpayClient;
        this.courseCatalogService = courseCatalogService;
        this.kafkaTemplate = kafkaTemplate;
        this.key = key;
        this.secret = secret;
        this.kafkaTopic = kafkaTopic;
    }

    // CREATE RAZORPAY ORDER
    public CreateOrderResponse createOrder(CreateOrderRequest request)
            throws RazorpayException {

        System.out.println("========== CREATE ORDER ==========");

        Course course = courseCatalogService.findById(request.courseId());

        System.out.println("Course ID: " + course.id());
        System.out.println("Course Title: " + course.title());
        System.out.println("Course Amount: " + course.amountInPaise());

        // Validate amount
        if (course.amountInPaise() < 100) {
            throw new IllegalArgumentException(
                    "Course amount must be at least 100 paise"
            );
        }

        JSONObject notes = new JSONObject();
        notes.put("courseId", course.id());
        notes.put("email", request.email());

        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", course.amountInPaise());
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt",
                "course_" + System.currentTimeMillis());
        orderRequest.put("notes", notes);

        Order order;

        try {
            System.out.println("Sending order request to Razorpay...");

            order = razorpayClient.orders.create(orderRequest);

            System.out.println("ORDER CREATED SUCCESSFULLY");
            System.out.println("Razorpay Order ID: " + order.get("id"));

        } catch (RazorpayException e) {

            System.out.println("========== RAZORPAY ERROR ==========");
            System.out.println("Error message: " + e.getMessage());
            e.printStackTrace();
            System.out.println("====================================");

            throw e;
        }

        System.out.println("===================================");

        return new CreateOrderResponse(
                key,
                order.get("id"),
                course.amountInPaise(),
                "INR",
                course.id(),
                course.title(),
                request.studentName(),
                request.email()
        );
    }

    // VERIFY PAYMENT AND SEND KAFKA NOTIFICATION
    public void verifyAndNotify(PaymentVerificationRequest request) {

        if (!isValidSignature(request)) {
            throw new IllegalArgumentException(
                    "Payment signature verification failed"
            );
        }

        Course course = courseCatalogService.findById(request.courseId());

        EnrollmentNotification notification = new EnrollmentNotification(
                request.studentName(),
                request.email(),
                course.id(),
                course.title(),
                course.amountInPaise(),
                request.razorpayOrderId(),
                request.razorpayPaymentId()
        );

        kafkaTemplate.send(kafkaTopic, request.email(), notification);
    }

    // VERIFY RAZORPAY SIGNATURE
    public boolean isValidSignature(PaymentVerificationRequest request) {

        String payload = request.razorpayOrderId()
                + "|" + request.razorpayPaymentId();

        String expectedSignature = hmacSha256(payload, secret);

        return expectedSignature.equals(request.razorpaySignature());
    }

    // GENERATE HMAC SHA256
    private String hmacSha256(String payload, String secret) {

        try {
            Mac mac = Mac.getInstance("HmacSHA256");

            SecretKeySpec keySpec = new SecretKeySpec(
                    secret.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            );

            mac.init(keySpec);

            return HexFormat.of().formatHex(
                    mac.doFinal(payload.getBytes(StandardCharsets.UTF_8))
            );

        } catch (NoSuchAlgorithmException | InvalidKeyException ex) {

            throw new IllegalStateException(
                    "Unable to verify Razorpay signature", ex
            );
        }
    }
}
