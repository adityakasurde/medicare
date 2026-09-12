package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {
    final AppointmentRepository appointments;
    final PatientRepository patients;
    final DoctorRepository doctors;
    final UserRepository users;
    final AvailabilityRepository availability;

    public AppointmentController(AppointmentRepository a, PatientRepository p, DoctorRepository d, UserRepository u, AvailabilityRepository v) {
        appointments = a;
        patients = p;
        doctors = d;
        users = u;
        availability = v;
    }

    record Request(
            @NotNull Long doctorId,
            @NotNull @FutureOrPresent LocalDate appointmentDate,
            @NotNull LocalTime appointmentTime,
            @NotBlank @Size(max = 1000) String reason
    ) {}

    record RescheduleRequest(
            @NotNull @FutureOrPresent LocalDate appointmentDate,
            @NotNull LocalTime appointmentTime
    ) {}

    Map<String, Object> dto(Appointment a) {
        return Map.of(
                "id", a.id,
                "doctor", a.doctor.user.name,
                "doctorId", a.doctor.id,
                "patient", a.patient.user.name,
                "patientId", a.patient.id,
                "specialization", a.doctor.specialization == null ? "General Physician" : a.doctor.specialization.name,
                "date", a.appointmentDate,
                "time", a.appointmentTime,
                "reason", a.reason == null ? "" : a.reason,
                "status", a.status
        );
    }

    Patient patient(Authentication auth) {
        var u = users.findByEmail(auth.getName()).orElseThrow(() -> new IllegalArgumentException("User not found"));
        return patients.findByUserId(u.id).orElseThrow(() -> new IllegalArgumentException("Patient profile missing"));
    }

    Doctor doctor(Authentication auth) {
        var u = users.findByEmail(auth.getName()).orElseThrow(() -> new IllegalArgumentException("User not found"));
        return doctors.findByUserId(u.id).orElseThrow(() -> new IllegalArgumentException("Doctor profile missing"));
    }

    boolean available(Doctor doctor, LocalDate date, LocalTime time) {
        return availability.findByDoctorIdAndActiveTrue(doctor.id).stream().anyMatch(slot ->
                slot.dayOfWeek == date.getDayOfWeek() &&
                        !time.isBefore(slot.startTime) &&
                        !time.plusMinutes(slot.slotDuration == null ? 30 : slot.slotDuration).isAfter(slot.endTime)
        );
    }

    boolean reserved(Long doctorId, LocalDate date, LocalTime time) {
        return appointments.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusIn(
                doctorId, date, time,
                List.of(AppointmentStatus.PENDING, AppointmentStatus.APPROVED, AppointmentStatus.RESCHEDULED)
        );
    }

    @PostMapping
    @Transactional
    public Map<String, Object> book(@Valid @RequestBody Request r, Authentication auth) {
        var p = patient(auth);
        var d = doctors.findById(r.doctorId()).orElseThrow(() -> new IllegalArgumentException("Doctor not found"));

        if (d.user.status != UserStatus.ACTIVE) {
            throw new IllegalStateException("Doctor is currently inactive and not accepting appointments");
        }

        LocalDateTime appointmentDateTime = LocalDateTime.of(r.appointmentDate(), r.appointmentTime());
        if (appointmentDateTime.isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Appointment date and time must be in the future");
        }

        if (!available(d, r.appointmentDate(), r.appointmentTime())) {
            throw new IllegalStateException("Doctor is not available for the selected time slot");
        }

        if (reserved(d.id, r.appointmentDate(), r.appointmentTime())) {
            throw new IllegalStateException("This slot is already booked. Please choose another time slot.");
        }

        var a = new Appointment();
        a.patient = p;
        a.doctor = d;
        a.appointmentDate = r.appointmentDate();
        a.appointmentTime = r.appointmentTime();
        a.reason = r.reason();
        return dto(appointments.save(a));
    }

    @GetMapping("/patient")
    public List<Map<String, Object>> mine(Authentication a) {
        return appointments.findByPatientIdOrderByAppointmentDateDesc(patient(a).id).stream().map(this::dto).toList();
    }

    @GetMapping("/doctor")
    public List<Map<String, Object>> doctorList(Authentication a) {
        return appointments.findByDoctorIdOrderByAppointmentDateDesc(doctor(a).id).stream().map(this::dto).toList();
    }

    @PutMapping("/{id}/{action}")
    @Transactional
    public Map<String, Object> action(
            @PathVariable Long id,
            @PathVariable String action,
            @RequestBody(required = false) RescheduleRequest requested,
            Authentication auth
    ) {
        var a = appointments.findById(id).orElseThrow(() -> new IllegalArgumentException("Appointment not found"));
        var isDoctor = auth.getAuthorities().stream().anyMatch(x -> x.getAuthority().equals("ROLE_DOCTOR"));
        var isPatient = auth.getAuthorities().stream().anyMatch(x -> x.getAuthority().equals("ROLE_PATIENT"));
        var isAdmin = auth.getAuthorities().stream().anyMatch(x -> x.getAuthority().equals("ROLE_ADMIN"));

        var owner = isAdmin || (isDoctor ? a.doctor.id.equals(doctor(auth).id) : (isPatient && a.patient.id.equals(patient(auth).id)));
        if (!owner) {
            throw new IllegalStateException("You are not allowed to change this appointment");
        }

        switch (action) {
            case "reschedule" -> {
                if (a.status == AppointmentStatus.COMPLETED) {
                    throw new IllegalStateException("Completed appointments cannot be rescheduled");
                }
                if (a.status == AppointmentStatus.CANCELLED) {
                    throw new IllegalStateException("Cancelled appointments cannot be rescheduled");
                }
                if (a.status == AppointmentStatus.REJECTED) {
                    throw new IllegalStateException("Rejected appointments cannot be rescheduled");
                }
                if (requested == null) {
                    throw new IllegalArgumentException("New appointment date and time are required to reschedule");
                }

                LocalDateTime newDateTime = LocalDateTime.of(requested.appointmentDate(), requested.appointmentTime());
                if (newDateTime.isBefore(LocalDateTime.now())) {
                    throw new IllegalArgumentException("Rescheduled date and time must be in the future");
                }

                if (!available(a.doctor, requested.appointmentDate(), requested.appointmentTime())) {
                    throw new IllegalStateException("Doctor is not available for the selected time slot");
                }
                if (reserved(a.doctor.id, requested.appointmentDate(), requested.appointmentTime())) {
                    throw new IllegalStateException("This slot is already booked");
                }

                a.appointmentDate = requested.appointmentDate();
                a.appointmentTime = requested.appointmentTime();
                a.status = AppointmentStatus.RESCHEDULED;
            }
            case "cancel" -> {
                if (a.status == AppointmentStatus.COMPLETED) {
                    throw new IllegalStateException("Completed appointments cannot be cancelled");
                }
                if (a.status == AppointmentStatus.CANCELLED) {
                    throw new IllegalStateException("Appointment is already cancelled");
                }
                if (a.status == AppointmentStatus.REJECTED) {
                    throw new IllegalStateException("Rejected appointments cannot be cancelled");
                }
                a.status = AppointmentStatus.CANCELLED;
            }
            case "approve" -> {
                if (!isDoctor && !isAdmin) {
                    throw new IllegalStateException("Only doctors can approve appointments");
                }
                if (a.status != AppointmentStatus.PENDING && a.status != AppointmentStatus.RESCHEDULED) {
                    throw new IllegalStateException("Only pending or rescheduled appointments can be approved");
                }
                a.status = AppointmentStatus.APPROVED;
            }
            case "reject" -> {
                if (!isDoctor && !isAdmin) {
                    throw new IllegalStateException("Only doctors can reject appointments");
                }
                if (a.status != AppointmentStatus.PENDING && a.status != AppointmentStatus.RESCHEDULED) {
                    throw new IllegalStateException("Only pending or rescheduled appointments can be rejected");
                }
                a.status = AppointmentStatus.REJECTED;
            }
            case "complete" -> {
                if (!isDoctor && !isAdmin) {
                    throw new IllegalStateException("Only doctors can complete appointments");
                }
                if (a.status != AppointmentStatus.APPROVED) {
                    throw new IllegalStateException("Only approved appointments can be marked as completed");
                }
                a.status = AppointmentStatus.COMPLETED;
            }
            default -> throw new IllegalArgumentException("Unknown appointment action: " + action);
        }

        return dto(appointments.save(a));
    }
}
