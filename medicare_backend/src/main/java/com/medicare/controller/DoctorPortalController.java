package com.medicare.controller;

import com.medicare.entity.*;
import com.medicare.repository.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/doctor")
public class DoctorPortalController {
    final DoctorRepository doctors;
    final UserRepository users;
    final AvailabilityRepository availability;

    public DoctorPortalController(DoctorRepository d, UserRepository u, AvailabilityRepository a) {
        doctors = d;
        users = u;
        availability = a;
    }

    Doctor me(Authentication a) {
        var u = users.findByEmail(a.getName()).orElseThrow(() -> new IllegalArgumentException("User not found"));
        return doctors.findByUserId(u.id).orElseThrow(() -> new IllegalArgumentException("Doctor profile missing"));
    }

    @GetMapping("/profile")
    public Doctor profile(Authentication a) {
        return me(a);
    }

    @PutMapping("/profile")
    public Doctor update(@RequestBody Doctor input, Authentication a) {
        var d = me(a);
        if (input.experience != null && input.experience < 0) {
            throw new IllegalArgumentException("Experience cannot be negative");
        }
        if (input.consultationFee != null && input.consultationFee.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Consultation fee cannot be negative");
        }
        d.qualification = input.qualification;
        d.experience = input.experience;
        d.consultationFee = input.consultationFee;
        d.location = input.location;
        d.about = input.about;
        return doctors.save(d);
    }

    @GetMapping("/availability")
    public List<Availability> slots(Authentication a) {
        return availability.findByDoctorIdAndActiveTrue(me(a).id);
    }

    @PostMapping("/availability")
    public Availability add(@RequestBody Availability x, Authentication a) {
        if (x.dayOfWeek == null) {
            throw new IllegalArgumentException("Day of week is required");
        }
        if (x.startTime == null || x.endTime == null) {
            throw new IllegalArgumentException("Start time and end time are required");
        }
        if (!x.startTime.isBefore(x.endTime)) {
            throw new IllegalArgumentException("Start time must be strictly before end time");
        }
        if (x.slotDuration != null && (x.slotDuration < 10 || x.slotDuration > 240)) {
            throw new IllegalArgumentException("Slot duration must be between 10 and 240 minutes");
        }
        if (x.slotDuration == null) {
            x.slotDuration = 30;
        }
        var doc = me(a);

        // Check for overlapping active slots on the same day for this doctor
        var existing = availability.findByDoctorIdAndActiveTrue(doc.id);
        boolean overlaps = existing.stream().anyMatch(s ->
            s.dayOfWeek == x.dayOfWeek &&
            x.startTime.isBefore(s.endTime) &&
            s.startTime.isBefore(x.endTime)
        );
        if (overlaps) {
            throw new IllegalStateException("An availability slot already overlaps with the specified time range for " + x.dayOfWeek);
        }

        x.id = null;
        x.doctor = doc;
        x.active = true;
        return availability.save(x);
    }

    @DeleteMapping("/availability/{id}")
    public void remove(@PathVariable Long id, Authentication a) {
        var x = availability.findById(id).orElseThrow(() -> new IllegalArgumentException("Availability slot not found"));
        if (!x.doctor.id.equals(me(a).id)) {
            throw new IllegalStateException("Not your availability");
        }
        availability.delete(x);
    }
}
