package com.medicare.entity; import jakarta.persistence.*; import java.time.*;
@Entity public class Patient { @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id; @OneToOne(optional=false) public User user; public LocalDate dateOfBirth; public String gender; public String address; public String bloodGroup; public String emergencyContact; }
