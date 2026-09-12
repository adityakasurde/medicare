package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/medical-records")
public class MedicalRecordController {
    final MedicalRecordRepository records;
    final AppointmentRepository appointments;
    final DoctorRepository doctors;
    final UserRepository users;

    public MedicalRecordController(MedicalRecordRepository r, AppointmentRepository a, DoctorRepository d, UserRepository u) {
        records = r;
        appointments = a;
        doctors = d;
        users = u;
    }

    @PostMapping
    public MedicalRecord add(@RequestBody MedicalRecord input, Authentication auth) {
        if (input.appointment == null || input.appointment.id == null) {
            throw new IllegalArgumentException("Appointment ID is required to create a medical record");
        }
        var u = users.findByEmail(auth.getName()).orElseThrow(() -> new IllegalArgumentException("User not found"));
        var d = doctors.findByUserId(u.id).orElseThrow(() -> new IllegalArgumentException("Doctor profile missing"));
        var a = appointments.findById(input.appointment.id).orElseThrow(() -> new IllegalArgumentException("Appointment not found"));

        if (!a.doctor.id.equals(d.id) || a.status != AppointmentStatus.COMPLETED) {
            throw new IllegalStateException("Only the assigned doctor can add a record for a completed appointment");
        }

        if (records.findByAppointmentId(a.id).isPresent()) {
            throw new IllegalStateException("A medical record already exists for this appointment");
        }

        input.id = null;
        input.doctor = d;
        input.patient = a.patient;
        input.appointment = a;
        return records.save(input);
    }

    @GetMapping("/appointment/{id}")
    public MedicalRecord byAppointment(@PathVariable Long id, Authentication auth) {
        var rec = records.findByAppointmentId(id).orElseThrow(() -> new NoSuchElementException("Medical record not found for appointment " + id));
        if (auth != null) {
            var u = users.findByEmail(auth.getName()).orElse(null);
            if (u != null && u.role != Role.ADMIN) {
                boolean isPatientOwner = rec.patient.user.id.equals(u.id);
                boolean isDoctorOwner = rec.doctor.user.id.equals(u.id);
                if (!isPatientOwner && !isDoctorOwner) {
                    throw new IllegalStateException("You are not authorized to view this medical record");
                }
            }
        }
        return rec;
    }
}

