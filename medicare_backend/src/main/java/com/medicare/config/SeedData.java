package com.medicare.config;

import com.medicare.entity.Doctor;
import com.medicare.entity.Availability;
import com.medicare.entity.Role;
import com.medicare.entity.Specialization;
import com.medicare.entity.User;
import com.medicare.repository.DoctorRepository;
import com.medicare.repository.AvailabilityRepository;
import com.medicare.repository.SpecializationRepository;
import com.medicare.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.List;

@Configuration
public class SeedData {

    @Bean
    CommandLineRunner seed(
            UserRepository users,
            SpecializationRepository specs,
            DoctorRepository doctors,
            AvailabilityRepository availability,
            PasswordEncoder encoder
    ) {
        return args -> {

            // Create default admin user
            if (users.findByEmail("admin@medicare.local").isEmpty()) {

                User admin = new User();
                admin.name = "MediCare Admin";
                admin.email = "admin@medicare.local";
                admin.password = encoder.encode("Admin@123");
                admin.role = Role.ADMIN;

                users.save(admin);
            }

            // Create default specializations
            if (specs.count() == 0) {

                for (String name : List.of(
                        "Cardiology",
                        "Dermatology",
                        "Neurology",
                        "Pediatrics",
                        "Orthopedics",
                        "Dentistry"
                )) {
                    Specialization specialization = new Specialization();
                    specialization.name = name;

                    specs.save(specialization);
                }
            }

            // Create default doctor
            if (doctors.count() == 0) {

                Specialization specialization = specs
                        .findByNameIgnoreCase("Cardiology")
                        .orElseThrow();

                User doctorUser = new User();
                doctorUser.name = "Dr. Ananya Rao";
                doctorUser.email = "ananya@medicare.local";
                doctorUser.password = encoder.encode("Doctor@123");
                doctorUser.role = Role.DOCTOR;

                users.save(doctorUser);

                Doctor doctor = new Doctor();
                doctor.user = doctorUser;
                doctor.specialization = specialization;
                doctor.qualification = "MD, DM Cardiology";
                doctor.experience = 12;
                doctor.consultationFee = new BigDecimal("700");
                doctor.location = "Bengaluru";
                doctor.about = "Patient-first heart care with clarity and compassion.";

                doctors.save(doctor);
            }

            Doctor seededDoctor = doctors.findByUserId(
                    users.findByEmail("ananya@medicare.local").orElseThrow().id
            ).orElseThrow();

            if (availability.findByDoctorIdAndActiveTrue(seededDoctor.id).isEmpty()) {
                for (DayOfWeek day : DayOfWeek.values()) {
                    Availability slot = new Availability();
                    slot.doctor = seededDoctor;
                    slot.dayOfWeek = day;
                    slot.startTime = LocalTime.of(9, 0);
                    slot.endTime = LocalTime.of(17, 0);
                    slot.slotDuration = 30;
                    slot.active = true;
                    availability.save(slot);
                }
            }
        };
    }
}
