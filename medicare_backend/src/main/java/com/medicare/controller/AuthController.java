package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import com.medicare.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    final UserRepository users;
    final PatientRepository patients;
    final DoctorRepository doctors;
    final SpecializationRepository specs;
    final PasswordEncoder encoder;
    final JwtService jwt;

    public AuthController(
            UserRepository u,
            PatientRepository p,
            DoctorRepository d,
            SpecializationRepository s,
            PasswordEncoder e,
            JwtService j
    ) {
        users = u;
        patients = p;
        doctors = d;
        specs = s;
        encoder = e;
        jwt = j;
    }

    public record Register(
            @NotBlank String name,
            @Email String email,
            @NotBlank @Size(min = 8) String password,
            String phone,
            Role role,
            String gender,
            String dateOfBirth,
            String specialization,
            String qualification,
            Integer experience
    ) {}

    public record Login(
            @Email String email,
            @NotBlank String password
    ) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody Register r) {
        if (r.role() == null || r.role() == Role.ADMIN) {
            throw new IllegalArgumentException("Choose patient or doctor");
        }

        String email = r.email() == null ? "" : r.email().trim().toLowerCase();
        if (email.isBlank()) {
            throw new IllegalArgumentException("Email cannot be blank");
        }

        if (users.findByEmail(email).isPresent()) {
            throw new IllegalArgumentException("Email already registered: " + email);
        }

        var u = new User();
        u.name = r.name() == null ? "" : r.name().trim();
        u.email = email;
        u.password = encoder.encode(r.password());
        u.phone = r.phone() == null ? "" : r.phone().trim();
        u.role = r.role();
        u.status = r.role() == Role.DOCTOR ? UserStatus.PENDING : UserStatus.ACTIVE;
        users.save(u);

        if (r.role() == Role.PATIENT) {
            var p = new Patient();
            p.user = u;
            p.gender = r.gender();
            if (r.dateOfBirth() != null && !r.dateOfBirth().isBlank()) {
                try {
                    LocalDate dob = LocalDate.parse(r.dateOfBirth().trim());
                    if (dob.isAfter(LocalDate.now())) {
                        throw new IllegalArgumentException("Date of birth cannot be in the future");
                    }
                    p.dateOfBirth = dob;
                } catch (DateTimeParseException ex) {
                    throw new IllegalArgumentException("Invalid date of birth format. Use YYYY-MM-DD");
                }
            }
            patients.save(p);
        } else {
            if (r.experience() != null && r.experience() < 0) {
                throw new IllegalArgumentException("Experience cannot be negative");
            }
            var d = new Doctor();
            d.user = u;
            d.qualification = r.qualification() == null ? "" : r.qualification().trim();
            d.experience = r.experience() == null ? 0 : r.experience();
            String specName = (r.specialization() == null || r.specialization().trim().isBlank())
                    ? "General Physician"
                    : r.specialization().trim();
            d.specialization = specs.findByNameIgnoreCase(specName).orElseGet(() -> {
                var s = new Specialization();
                s.name = specName;
                return specs.save(s);
            });
            doctors.save(d);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "success", true,
                "message", "Registration successful"
        ));
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody Login r) {
        String email = r.email() == null ? "" : r.email().trim().toLowerCase();
        var u = users.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!encoder.matches(r.password(), u.password)) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        if (u.status == UserStatus.PENDING) {
            throw new IllegalStateException("Doctor account is waiting for admin approval.");
        }
        if (u.status == UserStatus.REJECTED) {
            throw new IllegalStateException("Doctor account has been rejected by admin.");
        }
        if (u.status != UserStatus.ACTIVE) {
            throw new IllegalStateException("Your account is inactive.");
        }

        return Map.of(
                "success", true,
                "token", jwt.create(u.email, u.role.name()),
                "user", Map.of(
                        "id", u.id,
                        "name", u.name,
                        "email", u.email,
                        "role", u.role,
                        "status", u.status
                )
        );
    }
}
