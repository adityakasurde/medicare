package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    final UserRepository users;
    final DoctorRepository doctors;
    final PatientRepository patients;
    final AppointmentRepository appointments;
    final SpecializationRepository specs;

    public AdminController(UserRepository u, DoctorRepository d, PatientRepository p, AppointmentRepository a, SpecializationRepository s) {
        users = u;
        doctors = d;
        patients = p;
        appointments = a;
        specs = s;
    }

    @GetMapping("/dashboard")
    public Map<String, Long> dashboard() {
        return Map.of(
            "totalPatients", users.countByRole(Role.PATIENT),
            "totalDoctors", users.countByRole(Role.DOCTOR),
            "totalAppointments", appointments.count(),
            "pendingAppointments", appointments.countByStatus(AppointmentStatus.PENDING),
            "completedAppointments", appointments.countByStatus(AppointmentStatus.COMPLETED)
        );
    }

    @GetMapping("/doctors")
    public List<Doctor> doctors() {
        return doctors.findAll();
    }

    @GetMapping("/doctors/pending")
    public List<Map<String, Object>> pendingDoctors() {
        return doctors.findByUserStatus(UserStatus.PENDING).stream().map(this::doctorDto).toList();
    }

    @PutMapping("/doctors/{id}/approve")
    public Map<String, Object> approveDoctor(@PathVariable Long id) {
        return changeDoctorStatus(id, UserStatus.ACTIVE, "Doctor approved successfully");
    }

    @PutMapping("/doctors/{id}/reject")
    public Map<String, Object> rejectDoctor(@PathVariable Long id) {
        return changeDoctorStatus(id, UserStatus.REJECTED, "Doctor rejected successfully");
    }

    @GetMapping("/patients")
    public List<Patient> patients() {
        return patients.findAll();
    }

    @GetMapping("/appointments")
    public List<Appointment> appointments() {
        return appointments.findAll();
    }

    @PutMapping("/doctors/{id}/{state}")
    public Doctor state(@PathVariable Long id, @PathVariable String state) {
        if (!state.equals("activate") && !state.equals("deactivate")) {
            throw new IllegalArgumentException("Invalid state: " + state + ". Must be 'activate' or 'deactivate'");
        }
        var d = doctors.findById(id).orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        d.user.status = state.equals("activate") ? UserStatus.ACTIVE : UserStatus.INACTIVE;
        users.save(d.user);
        return d;
    }

    @GetMapping("/specializations")
    public List<Specialization> specs() {
        return specs.findAll();
    }

    @PostMapping("/specializations")
    public Specialization add(@RequestBody Specialization s) {
        if (s.name == null || s.name.trim().isBlank()) {
            throw new IllegalArgumentException("Specialization name is required");
        }
        String trimmedName = s.name.trim();
        if (specs.findByNameIgnoreCase(trimmedName).isPresent()) {
            throw new IllegalStateException("Specialization already exists: " + trimmedName);
        }
        s.id = null;
        s.name = trimmedName;
        return specs.save(s);
    }

    @DeleteMapping("/specializations/{id}")
    public void delete(@PathVariable Long id) {
        var spec = specs.findById(id).orElseThrow(() -> new IllegalArgumentException("Specialization not found"));
        if (doctors.existsBySpecializationId(id)) {
            throw new IllegalStateException("Cannot delete specialization '" + spec.name + "' because it is assigned to existing doctors");
        }
        specs.delete(spec);
    }

    Map<String, Object> doctorDto(Doctor d) {
        return Map.of(
            "id", d.id,
            "name", d.user.name,
            "email", d.user.email,
            "specialization", d.specialization == null ? "General Physician" : d.specialization.name,
            "qualification", d.qualification == null ? "" : d.qualification,
            "experience", d.experience == null ? 0 : d.experience,
            "location", d.location == null ? "" : d.location,
            "status", d.user.status,
            "registeredAt", d.user.createdAt
        );
    }

    Map<String, Object> changeDoctorStatus(Long id, UserStatus status, String message) {
        var d = doctors.findById(id).orElseThrow(() -> new IllegalArgumentException("Doctor not found"));
        d.user.status = status;
        users.save(d.user);
        return Map.of(
            "success", true,
            "message", message,
            "doctor", doctorDto(d)
        );
    }
}
