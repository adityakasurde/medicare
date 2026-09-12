package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/patients")
public class PatientController {
    final PatientRepository patients;
    final UserRepository users;
    final MedicalRecordRepository records;

    public PatientController(PatientRepository p, UserRepository u, MedicalRecordRepository r) {
        patients = p;
        users = u;
        records = r;
    }

    Patient me(Authentication a) {
        var u = users.findByEmail(a.getName()).orElseThrow(() -> new IllegalArgumentException("User not found"));
        return patients.findByUserId(u.id).orElseThrow(() -> new IllegalArgumentException("Patient profile missing"));
    }

    @GetMapping("/profile")
    public Patient profile(Authentication a) {
        return me(a);
    }

    @PutMapping("/profile")
    public Patient update(@RequestBody Patient incoming, Authentication a) {
        var p = me(a);
        if (incoming.dateOfBirth != null && incoming.dateOfBirth.isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Date of birth cannot be in the future");
        }
        p.gender = incoming.gender;
        p.address = incoming.address;
        p.bloodGroup = incoming.bloodGroup;
        p.emergencyContact = incoming.emergencyContact;
        p.dateOfBirth = incoming.dateOfBirth;
        return patients.save(p);
    }

    @GetMapping("/medical-history")
    public List<MedicalRecord> history(Authentication a) {
        return records.findByPatientIdOrderByCreatedAtDesc(me(a).id);
    }
}

